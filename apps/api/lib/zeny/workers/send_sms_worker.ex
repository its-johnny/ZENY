defmodule Zeny.Workers.SendSMSWorker do
  use Oban.Worker,
    queue: :sms,
    max_attempts: 5,
    priority: 1

  @moduledoc """
  General-purpose Oban worker for sending SMS messages via Twilio.

  Supports the following SMS types (via the `"type"` arg):
  - `"phone_verification"` — OTP verification code
  - `"custom"`             — arbitrary body text

  Phone numbers must be in E.164 format (e.g. `+34612345678`).

  Falls back to `Logger.info` in dev/test when Twilio credentials are not set.

  Exponential backoff: `2^attempt * 15` seconds.

  Requirements: 6.6, 6.7, 40.5
  """

  require Logger

  # ---------------------------------------------------------------------------
  # Oban callbacks
  # ---------------------------------------------------------------------------

  @impl Oban.Worker
  def backoff(%Oban.Job{attempt: attempt}) do
    trunc(:math.pow(2, attempt) * 15)
  end

  @impl Oban.Worker
  def perform(%Oban.Job{
        args: %{"type" => "phone_verification", "phone" => phone, "code" => code}
      }) do
    body = "Your ZENY verification code is: #{code}. It expires in 10 minutes."
    send_sms(phone, body)
  end

  def perform(%Oban.Job{args: %{"type" => "custom", "phone" => phone, "body" => body}}) do
    send_sms(phone, body)
  end

  def perform(%Oban.Job{args: %{"type" => type}}) do
    {:error, "Unknown SMS type: #{type}"}
  end

  # ---------------------------------------------------------------------------
  # Private helpers
  # ---------------------------------------------------------------------------

  defp send_sms(to_phone, body) do
    with :ok <- validate_e164(to_phone) do
      do_send(to_phone, body)
    end
  end

  defp validate_e164(phone) do
    if Regex.match?(~r/^\+[1-9]\d{6,14}$/, phone) do
      :ok
    else
      {:error,
       "Invalid phone number format. Expected E.164 (e.g. +34612345678), got: #{phone}"}
    end
  end

  defp do_send(to_phone, body) do
    config = Application.get_env(:zeny, :twilio, [])
    account_sid = Keyword.get(config, :account_sid)
    auth_token = Keyword.get(config, :auth_token)
    from_number = Keyword.get(config, :from_number, "+15005550006")

    if is_nil(account_sid) or is_nil(auth_token) do
      Logger.info("[SMS] To: #{to_phone} | Body: #{body}")
      :ok
    else
      call_twilio(account_sid, auth_token, from_number, to_phone, body)
    end
  end

  defp call_twilio(account_sid, auth_token, from_number, to_phone, body) do
    url = "https://api.twilio.com/2010-04-01/Accounts/#{account_sid}/Messages.json"

    request_body =
      URI.encode_query(%{
        "To" => to_phone,
        "From" => from_number,
        "Body" => body
      })

    credentials = Base.encode64("#{account_sid}:#{auth_token}")

    request =
      Finch.build(
        :post,
        url,
        [
          {"Content-Type", "application/x-www-form-urlencoded"},
          {"Authorization", "Basic #{credentials}"}
        ],
        request_body
      )

    case Finch.request(request, Zeny.Finch) do
      {:ok, %Finch.Response{status: status}} when status in 200..299 ->
        :ok

      {:ok, %Finch.Response{status: status, body: resp_body}} ->
        {:error, "Twilio error #{status}: #{resp_body}"}

      {:error, reason} ->
        {:error, inspect(reason)}
    end
  end
end
