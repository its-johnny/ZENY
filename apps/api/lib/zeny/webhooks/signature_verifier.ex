defmodule Zeny.Webhooks.SignatureVerifier do
  @moduledoc """
  Provider-specific webhook signature verification.

  Each payment provider signs its webhook payloads with an HMAC-SHA256
  signature derived from the raw request body and a shared secret.  This
  module verifies those signatures using constant-time comparison to prevent
  timing attacks.

  Supported providers:
  - Stripe        — `Stripe-Signature` header (format: `t=timestamp,v1=sig`)
  - Redsys        — `X-Redsys-Signature` header
  - PayPal        — `Paypal-Transmission-Sig` header
  - Revolut       — `Revolut-Signature` header
  - Google Pay    — `X-Google-Signature` header
  - Apple Pay     — `X-Apple-Signature` header

  All comparisons use `Plug.Crypto.secure_compare/2` to prevent timing attacks.

  Returns `{:ok, payload}` on success, `{:error, :invalid_signature}` on failure.

  Requirements: 19.2, 19.3
  """

  @stripe_tolerance_seconds 300

  # ---------------------------------------------------------------------------
  # Public API
  # ---------------------------------------------------------------------------

  @doc """
  Verify the webhook signature for the given provider.

  ## Parameters
  - `provider` — atom: `:stripe`, `:redsys`, `:paypal`, `:revolut`,
    `:google_pay`, or `:apple_pay`
  - `raw_body` — the raw request body binary
  - `headers`  — the request headers as a list of `{name, value}` tuples
    (as returned by `Plug.Conn.req_headers`)

  ## Returns
  - `{:ok, raw_body}` when the signature is valid
  - `{:error, :invalid_signature}` when the signature is missing or invalid
  """
  @spec verify(atom(), binary(), list()) :: {:ok, binary()} | {:error, :invalid_signature}

  def verify(:stripe, raw_body, headers) do
    secret = System.get_env("STRIPE_WEBHOOK_SECRET", "test_stripe_secret")
    header_value = get_header(headers, "stripe-signature")
    verify_stripe(raw_body, header_value, secret)
  end

  def verify(:redsys, raw_body, headers) do
    secret = System.get_env("REDSYS_SECRET_KEY", "test_redsys_secret")
    header_value = get_header(headers, "x-redsys-signature")
    verify_hmac(raw_body, header_value, secret)
  end

  def verify(:paypal, raw_body, headers) do
    secret = System.get_env("PAYPAL_WEBHOOK_SECRET", "test_paypal_secret")
    header_value = get_header(headers, "paypal-transmission-sig")
    verify_hmac(raw_body, header_value, secret)
  end

  def verify(:revolut, raw_body, headers) do
    secret = System.get_env("REVOLUT_WEBHOOK_SECRET", "test_revolut_secret")
    header_value = get_header(headers, "revolut-signature")
    verify_hmac(raw_body, header_value, secret)
  end

  def verify(:google_pay, raw_body, headers) do
    secret = System.get_env("GOOGLE_PAY_WEBHOOK_SECRET", "test_google_pay_secret")
    header_value = get_header(headers, "x-google-signature")
    verify_hmac(raw_body, header_value, secret)
  end

  def verify(:apple_pay, raw_body, headers) do
    secret = System.get_env("APPLE_PAY_WEBHOOK_SECRET", "test_apple_pay_secret")
    header_value = get_header(headers, "x-apple-signature")
    verify_hmac(raw_body, header_value, secret)
  end

  # ---------------------------------------------------------------------------
  # Private helpers
  # ---------------------------------------------------------------------------

  # Stripe uses a compound header: "t=<timestamp>,v1=<signature>"
  # We must also verify the timestamp is within the tolerance window to
  # prevent replay attacks.
  defp verify_stripe(_raw_body, nil, _secret), do: {:error, :invalid_signature}

  defp verify_stripe(raw_body, header_value, secret) do
    with {:ok, timestamp, v1_sig} <- parse_stripe_header(header_value),
         :ok <- check_stripe_timestamp(timestamp),
         signed_payload = "#{timestamp}.#{raw_body}",
         expected = compute_hmac(signed_payload, secret),
         true <- Plug.Crypto.secure_compare(expected, v1_sig) do
      {:ok, raw_body}
    else
      _ -> {:error, :invalid_signature}
    end
  end

  defp parse_stripe_header(header) do
    parts =
      header
      |> String.split(",")
      |> Enum.map(&String.split(&1, "=", parts: 2))
      |> Enum.filter(&match?([_, _], &1))
      |> Map.new(fn [k, v] -> {k, v} end)

    case {Map.get(parts, "t"), Map.get(parts, "v1")} do
      {nil, _} -> {:error, :invalid_signature}
      {_, nil} -> {:error, :invalid_signature}
      {t, v1} -> {:ok, t, v1}
    end
  end

  defp check_stripe_timestamp(timestamp_str) do
    case Integer.parse(timestamp_str) do
      {ts, ""} ->
        now = System.system_time(:second)

        if abs(now - ts) <= @stripe_tolerance_seconds do
          :ok
        else
          {:error, :timestamp_too_old}
        end

      _ ->
        {:error, :invalid_timestamp}
    end
  end

  # Generic HMAC-SHA256 verification for providers that use a plain hex digest.
  defp verify_hmac(_raw_body, nil, _secret), do: {:error, :invalid_signature}

  defp verify_hmac(raw_body, header_value, secret) do
    expected = compute_hmac(raw_body, secret)

    if Plug.Crypto.secure_compare(expected, header_value) do
      {:ok, raw_body}
    else
      {:error, :invalid_signature}
    end
  end

  # Compute HMAC-SHA256 and return lowercase hex string.
  defp compute_hmac(data, secret) do
    :crypto.mac(:hmac, :sha256, secret, data)
    |> Base.encode16(case: :lower)
  end

  # Case-insensitive header lookup.
  defp get_header(headers, name) do
    name_lower = String.downcase(name)

    Enum.find_value(headers, fn {k, v} ->
      if String.downcase(k) == name_lower, do: v
    end)
  end
end
