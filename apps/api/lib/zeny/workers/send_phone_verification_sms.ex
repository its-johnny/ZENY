defmodule Zeny.Workers.SendPhoneVerificationSms do
  use Oban.Worker, queue: :sms, max_attempts: 3

  @moduledoc """
  Oban worker that sends a phone verification OTP via SMS.

  Uses the Twilio REST API via Finch. Credentials are read from application
  config at runtime so no secrets are hardcoded.

  Requirements: 6.1, 6.6
  """

  @impl Oban.Worker
  def perform(%Oban.Job{args: %{"phone" => phone, "code" => code}}) do
    case send_sms(phone, code) do
      :ok -> :ok
      {:error, reason} -> {:error, reason}
    end
  end

  # ---------------------------------------------------------------------------
  # Private
  # ---------------------------------------------------------------------------

  defp send_sms(to_phone, code) do
    config = Application.get_env(:zeny, :twilio, [])
    account_sid = Keyword.get(config, :account_sid)
    auth_token = Keyword.get(config, :auth_token)
    from_number = Keyword.get(config, :from_number, "+15005550006")

    if is_nil(account_sid) or is_nil(auth_token) do
      # In dev/test, log instead of sending
      require Logger
      Logger.info("[SMS] To: #{to_phone} | Code: #{code}")
      :ok
    else
      do_send(account_sid, auth_token, from_number, to_phone, code)
    end
  end

  defp do_send(account_sid, auth_token, from_number, to_phone, code) do
    url = "https://api.twilio.com/2010-04-01/Accounts/#{account_sid}/Messages.json"

    body =
      URI.encode_query(%{
        "To" => to_phone,
        "From" => from_number,
        "Body" => "Your ZENY verification code is: #{code}. It expires in 10 minutes."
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
        body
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
