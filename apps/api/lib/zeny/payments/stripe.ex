defmodule Zeny.Payments.Stripe do
  @moduledoc """
  Stripe payment integration for ticket purchases.

  Creates PaymentIntents for orders and handles webhook confirmations.
  Uses Stripe API directly via Finch HTTP client (no stripe-elixir dependency).

  Requirements: 19.7
  """

  require Logger

  @stripe_api_base "https://api.stripe.com/v1"

  @doc """
  Creates a Stripe PaymentIntent for an order.

  Returns `{:ok, %{client_secret: ..., payment_intent_id: ...}}` on success.

  In test mode (`STRIPE_SECRET_KEY` unset or a placeholder), returns a
  deterministic fake intent so unit tests don't require network access.
  """
  @spec create_payment_intent(integer(), String.t(), map()) ::
          {:ok, map()} | {:error, term()}
  def create_payment_intent(amount, currency, metadata \\ %{}) do
    if test_mode?() do
      fake_payment_intent(amount, currency, metadata)
    else
      do_create_payment_intent(amount, currency, metadata)
    end
  end

  defp do_create_payment_intent(amount, currency, metadata) do
    body =
      URI.encode_query(%{
        "amount" => amount,
        "currency" => String.downcase(currency),
        "automatic_payment_methods[enabled]" => "true",
        "metadata[order_id]" => Map.get(metadata, :order_id, ""),
        "metadata[event_id]" => Map.get(metadata, :event_id, "")
      })

    case post("/payment_intents", body) do
      {:ok, %{"id" => id, "client_secret" => client_secret}} ->
        {:ok, %{payment_intent_id: id, client_secret: client_secret}}

      {:ok, %{"error" => error}} ->
        Logger.error("Stripe PaymentIntent creation failed: #{inspect(error)}")
        {:error, :stripe_error}

      {:error, reason} ->
        Logger.error("Stripe API request failed: #{inspect(reason)}")
        {:error, :stripe_unavailable}
    end
  end

  defp test_mode? do
    secret = secret_key()
    secret == "sk_test_placeholder" or secret == "" or is_nil(secret)
  end

  defp fake_payment_intent(_amount, _currency, _metadata) do
    intent_id = "pi_test_" <> (:crypto.strong_rand_bytes(8) |> Base.encode16(case: :lower))
    secret = intent_id <> "_secret_" <> (:crypto.strong_rand_bytes(8) |> Base.encode16(case: :lower))
    {:ok, %{payment_intent_id: intent_id, client_secret: secret}}
  end

  @doc """
  Retrieves a PaymentIntent by ID.
  """
  @spec get_payment_intent(String.t()) :: {:ok, map()} | {:error, term()}
  def get_payment_intent(payment_intent_id) do
    case get("/payment_intents/#{payment_intent_id}") do
      {:ok, %{"id" => _} = intent} -> {:ok, intent}
      {:ok, %{"error" => error}} -> {:error, error}
      {:error, reason} -> {:error, reason}
    end
  end

  @doc """
  Verifies a Stripe webhook signature.
  """
  @spec verify_webhook_signature(String.t(), String.t()) :: {:ok, map()} | {:error, :invalid_signature}
  def verify_webhook_signature(payload, signature_header) do
    secret = webhook_secret()

    with {:ok, timestamp, signatures} <- parse_signature(signature_header),
         true <- verify_signatures(payload, timestamp, signatures, secret),
         {:ok, event} <- Jason.decode(payload) do
      {:ok, event}
    else
      _ -> {:error, :invalid_signature}
    end
  end

  defp verify_signatures(payload, timestamp, signatures, secret) do
    signed_payload = "#{timestamp}.#{payload}"
    expected = :crypto.mac(:hmac, :sha256, secret, signed_payload) |> Base.encode16(case: :lower)
    Enum.any?(signatures, &Plug.Crypto.secure_compare(&1, expected))
  end

  # ===========================================================================
  # Private
  # ===========================================================================

  defp post(path, body) do
    url = @stripe_api_base <> path

    headers = [
      {"authorization", "Bearer #{secret_key()}"},
      {"content-type", "application/x-www-form-urlencoded"}
    ]

    request = Finch.build(:post, url, headers, body)

    case Finch.request(request, Zeny.Finch) do
      {:ok, %{status: status, body: response_body}} when status in 200..299 ->
        Jason.decode(response_body)

      {:ok, %{body: response_body}} ->
        Jason.decode(response_body)

      {:error, reason} ->
        {:error, reason}
    end
  end

  defp get(path) do
    url = @stripe_api_base <> path

    headers = [
      {"authorization", "Bearer #{secret_key()}"}
    ]

    request = Finch.build(:get, url, headers)

    case Finch.request(request, Zeny.Finch) do
      {:ok, %{status: status, body: response_body}} when status in 200..299 ->
        Jason.decode(response_body)

      {:ok, %{body: response_body}} ->
        Jason.decode(response_body)

      {:error, reason} ->
        {:error, reason}
    end
  end

  defp secret_key do
    Application.get_env(:zeny, :stripe_secret_key, "sk_test_placeholder")
  end

  defp webhook_secret do
    Application.get_env(:zeny, :stripe_webhook_secret, "whsec_placeholder")
  end

  defp parse_signature(header) do
    parts =
      header
      |> String.split(",")
      |> Enum.map(&String.trim/1)
      |> Enum.reduce(%{}, fn part, acc ->
        case String.split(part, "=", parts: 2) do
          ["t", value] -> Map.put(acc, :timestamp, value)
          ["v1", value] -> Map.update(acc, :signatures, [value], &[value | &1])
          _ -> acc
        end
      end)

    case parts do
      %{timestamp: t, signatures: sigs} -> {:ok, t, sigs}
      _ -> :error
    end
  end
end
