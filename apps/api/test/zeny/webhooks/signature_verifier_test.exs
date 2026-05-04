defmodule Zeny.Webhooks.SignatureVerifierTest do
  @moduledoc """
  Unit tests for Zeny.Webhooks.SignatureVerifier.

  Verifies that:
  - Valid HMAC signatures are accepted for each provider
  - Tampered bodies are rejected
  - Wrong secrets are rejected
  - Missing headers are rejected
  - Stripe-specific: timestamps older than 300 seconds are rejected

  Requirements: 19.2, 19.3
  """

  use ExUnit.Case, async: true

  alias Zeny.Webhooks.SignatureVerifier

  # ---------------------------------------------------------------------------
  # Helpers
  # ---------------------------------------------------------------------------

  defp hmac_hex(body, secret) do
    :crypto.mac(:hmac, :sha256, secret, body)
    |> Base.encode16(case: :lower)
  end

  defp stripe_sig(body, secret, timestamp \\ nil) do
    ts = timestamp || System.system_time(:second)
    signed = "#{ts}.#{body}"
    sig = hmac_hex(signed, secret)
    {"stripe-signature", "t=#{ts},v1=#{sig}"}
  end

  # ---------------------------------------------------------------------------
  # Stripe
  # ---------------------------------------------------------------------------

  describe "verify/3 - Stripe" do
    @stripe_secret "test_stripe_secret"

    test "accepts valid HMAC signature" do
      body = ~s({"type":"payment_intent.succeeded"})
      {header_name, header_value} = stripe_sig(body, @stripe_secret)

      assert {:ok, ^body} =
               SignatureVerifier.verify(:stripe, body, [{header_name, header_value}])
    end

    test "rejects tampered body" do
      body = ~s({"type":"payment_intent.succeeded"})
      {header_name, header_value} = stripe_sig(body, @stripe_secret)
      tampered = ~s({"type":"payment_intent.failed"})

      assert {:error, :invalid_signature} =
               SignatureVerifier.verify(:stripe, tampered, [{header_name, header_value}])
    end

    test "rejects wrong secret" do
      body = ~s({"type":"payment_intent.succeeded"})
      {header_name, header_value} = stripe_sig(body, "wrong_secret")

      assert {:error, :invalid_signature} =
               SignatureVerifier.verify(:stripe, body, [{header_name, header_value}])
    end

    test "rejects missing header" do
      body = ~s({"type":"payment_intent.succeeded"})

      assert {:error, :invalid_signature} =
               SignatureVerifier.verify(:stripe, body, [])
    end

    test "rejects timestamp older than 300 seconds" do
      body = ~s({"type":"payment_intent.succeeded"})
      old_ts = System.system_time(:second) - 301
      {header_name, header_value} = stripe_sig(body, @stripe_secret, old_ts)

      assert {:error, :invalid_signature} =
               SignatureVerifier.verify(:stripe, body, [{header_name, header_value}])
    end

    test "accepts timestamp exactly at 300 seconds boundary" do
      body = ~s({"type":"payment_intent.succeeded"})
      ts = System.system_time(:second) - 300
      {header_name, header_value} = stripe_sig(body, @stripe_secret, ts)

      assert {:ok, ^body} =
               SignatureVerifier.verify(:stripe, body, [{header_name, header_value}])
    end
  end

  # ---------------------------------------------------------------------------
  # Redsys
  # ---------------------------------------------------------------------------

  describe "verify/3 - Redsys" do
    @redsys_secret "test_redsys_secret"

    test "accepts valid HMAC signature" do
      body = ~s({"Ds_SignatureVersion":"HMAC_SHA256_V1"})
      sig = hmac_hex(body, @redsys_secret)

      assert {:ok, ^body} =
               SignatureVerifier.verify(:redsys, body, [{"x-redsys-signature", sig}])
    end

    test "rejects tampered body" do
      body = ~s({"Ds_SignatureVersion":"HMAC_SHA256_V1"})
      sig = hmac_hex(body, @redsys_secret)
      tampered = ~s({"Ds_SignatureVersion":"TAMPERED"})

      assert {:error, :invalid_signature} =
               SignatureVerifier.verify(:redsys, tampered, [{"x-redsys-signature", sig}])
    end

    test "rejects wrong secret" do
      body = ~s({"Ds_SignatureVersion":"HMAC_SHA256_V1"})
      sig = hmac_hex(body, "wrong_secret")

      assert {:error, :invalid_signature} =
               SignatureVerifier.verify(:redsys, body, [{"x-redsys-signature", sig}])
    end

    test "rejects missing header" do
      body = ~s({"Ds_SignatureVersion":"HMAC_SHA256_V1"})

      assert {:error, :invalid_signature} =
               SignatureVerifier.verify(:redsys, body, [])
    end
  end

  # ---------------------------------------------------------------------------
  # PayPal
  # ---------------------------------------------------------------------------

  describe "verify/3 - PayPal" do
    @paypal_secret "test_paypal_secret"

    test "accepts valid HMAC signature" do
      body = ~s({"event_type":"PAYMENT.CAPTURE.COMPLETED"})
      sig = hmac_hex(body, @paypal_secret)

      assert {:ok, ^body} =
               SignatureVerifier.verify(:paypal, body, [{"paypal-transmission-sig", sig}])
    end

    test "rejects tampered body" do
      body = ~s({"event_type":"PAYMENT.CAPTURE.COMPLETED"})
      sig = hmac_hex(body, @paypal_secret)
      tampered = ~s({"event_type":"TAMPERED"})

      assert {:error, :invalid_signature} =
               SignatureVerifier.verify(:paypal, tampered, [{"paypal-transmission-sig", sig}])
    end

    test "rejects wrong secret" do
      body = ~s({"event_type":"PAYMENT.CAPTURE.COMPLETED"})
      sig = hmac_hex(body, "wrong_secret")

      assert {:error, :invalid_signature} =
               SignatureVerifier.verify(:paypal, body, [{"paypal-transmission-sig", sig}])
    end

    test "rejects missing header" do
      body = ~s({"event_type":"PAYMENT.CAPTURE.COMPLETED"})

      assert {:error, :invalid_signature} =
               SignatureVerifier.verify(:paypal, body, [])
    end
  end

  # ---------------------------------------------------------------------------
  # Revolut
  # ---------------------------------------------------------------------------

  describe "verify/3 - Revolut" do
    @revolut_secret "test_revolut_secret"

    test "accepts valid HMAC signature" do
      body = ~s({"event":"ORDER_COMPLETED"})
      sig = hmac_hex(body, @revolut_secret)

      assert {:ok, ^body} =
               SignatureVerifier.verify(:revolut, body, [{"revolut-signature", sig}])
    end

    test "rejects tampered body" do
      body = ~s({"event":"ORDER_COMPLETED"})
      sig = hmac_hex(body, @revolut_secret)
      tampered = ~s({"event":"TAMPERED"})

      assert {:error, :invalid_signature} =
               SignatureVerifier.verify(:revolut, tampered, [{"revolut-signature", sig}])
    end

    test "rejects wrong secret" do
      body = ~s({"event":"ORDER_COMPLETED"})
      sig = hmac_hex(body, "wrong_secret")

      assert {:error, :invalid_signature} =
               SignatureVerifier.verify(:revolut, body, [{"revolut-signature", sig}])
    end

    test "rejects missing header" do
      body = ~s({"event":"ORDER_COMPLETED"})

      assert {:error, :invalid_signature} =
               SignatureVerifier.verify(:revolut, body, [])
    end
  end

  # ---------------------------------------------------------------------------
  # Google Pay
  # ---------------------------------------------------------------------------

  describe "verify/3 - Google Pay" do
    @google_pay_secret "test_google_pay_secret"

    test "accepts valid HMAC signature" do
      body = ~s({"type":"payment.completed"})
      sig = hmac_hex(body, @google_pay_secret)

      assert {:ok, ^body} =
               SignatureVerifier.verify(:google_pay, body, [{"x-google-signature", sig}])
    end

    test "rejects tampered body" do
      body = ~s({"type":"payment.completed"})
      sig = hmac_hex(body, @google_pay_secret)
      tampered = ~s({"type":"TAMPERED"})

      assert {:error, :invalid_signature} =
               SignatureVerifier.verify(:google_pay, tampered, [{"x-google-signature", sig}])
    end

    test "rejects wrong secret" do
      body = ~s({"type":"payment.completed"})
      sig = hmac_hex(body, "wrong_secret")

      assert {:error, :invalid_signature} =
               SignatureVerifier.verify(:google_pay, body, [{"x-google-signature", sig}])
    end

    test "rejects missing header" do
      body = ~s({"type":"payment.completed"})

      assert {:error, :invalid_signature} =
               SignatureVerifier.verify(:google_pay, body, [])
    end
  end

  # ---------------------------------------------------------------------------
  # Apple Pay
  # ---------------------------------------------------------------------------

  describe "verify/3 - Apple Pay" do
    @apple_pay_secret "test_apple_pay_secret"

    test "accepts valid HMAC signature" do
      body = ~s({"type":"payment.authorized"})
      sig = hmac_hex(body, @apple_pay_secret)

      assert {:ok, ^body} =
               SignatureVerifier.verify(:apple_pay, body, [{"x-apple-signature", sig}])
    end

    test "rejects tampered body" do
      body = ~s({"type":"payment.authorized"})
      sig = hmac_hex(body, @apple_pay_secret)
      tampered = ~s({"type":"TAMPERED"})

      assert {:error, :invalid_signature} =
               SignatureVerifier.verify(:apple_pay, tampered, [{"x-apple-signature", sig}])
    end

    test "rejects wrong secret" do
      body = ~s({"type":"payment.authorized"})
      sig = hmac_hex(body, "wrong_secret")

      assert {:error, :invalid_signature} =
               SignatureVerifier.verify(:apple_pay, body, [{"x-apple-signature", sig}])
    end

    test "rejects missing header" do
      body = ~s({"type":"payment.authorized"})

      assert {:error, :invalid_signature} =
               SignatureVerifier.verify(:apple_pay, body, [])
    end
  end
end
