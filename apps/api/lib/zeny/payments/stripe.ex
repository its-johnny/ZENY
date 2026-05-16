defmodule Zeny.Payments.Stripe do
  @moduledoc """
  Stripe payment integration for ticket purchases.

  Creates PaymentIntents for orders and handles webhook confirmations.
  Uses Stripe API directly via Finch HTTP client (no stripe-elixir dependency).

  ## Mock Mode

  When running without real Stripe credentials (keys are placeholders, empty,
  or `STRIPE_MOCK_MODE=true`), all operations return deterministic fake
  responses. This allows the full purchase flow to work in demos and tests
  without a Stripe account.

  Mock mode is active when ANY of these conditions is true:
  - `STRIPE_SECRET_KEY` is unset, empty, or `"sk_test_placeholder"`
  - `STRIPE_MOCK_MODE` environment variable is `"true"`

  Requirements: 19.7
  """

  require Logger

  @stripe_api_base "https://api.stripe.com/v1"

  @doc """
  Creates a Stripe PaymentIntent for an order.

  Returns `{:ok, %{client_secret: ..., payment_intent_id: ...}}` on success.

  In mock mode, returns a deterministic fake intent so the purchase flow
  works end-to-end without network access or a real Stripe account.
  """
  @spec create_payment_intent(integer(), String.t(), map()) ::
          {:ok, map()} | {:error, term()}
  def create_payment_intent(amount, currency, metadata \\ %{}) do
    if mock_mode?() do
      Logger.info("[Stripe Mock] Creating fake PaymentIntent: #{amount} #{currency}")
      fake_payment_intent(amount, currency, metadata)
    else
      do_create_payment_intent(amount, currency, metadata)
    end
  end

  @doc """
  Returns true when Stripe is running in mock mode (no real API calls).
  Useful for frontends to show a "demo mode" badge.
  """
  @spec mock_mode?() :: boolean()
  def mock_mode? do
    force_mock = Application.get_env(:zeny, :stripe_mock_mode, false)
    secret = secret_key()

    force_mock == true or
      secret == "sk_test_placeholder" or
      secret == "" or
      is_nil(secret)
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

  defp fake_payment_intent(amount, _currency, metadata) do
    # Generate deterministic-looking IDs for demo consistency
    order_id = Map.get(metadata, :order_id, "unknown")
    hash = :crypto.hash(:sha256, "#{order_id}:#{amount}") |> Base.encode16(case: :lower) |> binary_part(0, 16)
    intent_id = "pi_mock_#{hash}"
    secret = "#{intent_id}_secret_#{hash}"

    {:ok, %{payment_intent_id: intent_id, client_secret: secret}}
  end

  @doc """
  Retrieves a PaymentIntent by ID.

  In mock mode, returns a fake "succeeded" PaymentIntent.
  """
  @spec get_payment_intent(String.t()) :: {:ok, map()} | {:error, term()}
  def get_payment_intent(payment_intent_id) do
    if mock_mode?() do
      Logger.info("[Stripe Mock] Retrieving fake PaymentIntent: #{payment_intent_id}")
      {:ok, %{
        "id" => payment_intent_id,
        "status" => "succeeded",
        "amount" => 0,
        "currency" => "eur",
        "metadata" => %{}
      }}
    else
      case get("/payment_intents/#{payment_intent_id}") do
        {:ok, %{"id" => _} = intent} -> {:ok, intent}
        {:ok, %{"error" => error}} -> {:error, error}
        {:error, reason} -> {:error, reason}
      end
    end
  end

  @doc """
  Verifies a Stripe webhook signature.

  In mock mode, accepts any payload without signature verification.
  """
  @spec verify_webhook_signature(String.t(), String.t()) :: {:ok, map()} | {:error, :invalid_signature}
  def verify_webhook_signature(payload, signature_header) do
    if mock_mode?() do
      case Jason.decode(payload) do
        {:ok, event} ->
          Logger.info("[Stripe Mock] Accepting webhook without signature verification")
          {:ok, event}

        _ ->
          {:error, :invalid_signature}
      end
    else
      do_verify_webhook_signature(payload, signature_header)
    end
  end

  defp do_verify_webhook_signature(payload, signature_header) do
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
