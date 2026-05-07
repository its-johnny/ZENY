defmodule ZenyWeb.WebhookControllerTest do
  @moduledoc """
  Tests for WebhookController.

  Verifies that:
  - Valid signatures return 200 and enqueue a ProcessWebhookWorker job
  - Invalid/missing signatures return 401 and do not enqueue jobs

  Requirements: 19.1, 19.2, 19.3, 38.10
  """

  use ZenyWeb.ConnCase, async: true
  use Oban.Testing, repo: Zeny.Repo

  alias Zeny.Workers.ProcessWebhookWorker

  # ---------------------------------------------------------------------------
  # Helpers
  # ---------------------------------------------------------------------------

  defp hmac_hex(body, secret) do
    :crypto.mac(:hmac, :sha256, secret, body)
    |> Base.encode16(case: :lower)
  end

  defp stripe_sig_header(body, secret) do
    ts = System.system_time(:second)
    signed = "#{ts}.#{body}"
    sig = hmac_hex(signed, secret)
    "t=#{ts},v1=#{sig}"
  end

  defp post_webhook(conn, path, body, headers) do
    conn =
      Enum.reduce(headers, conn, fn {k, v}, c -> put_req_header(c, k, v) end)

    conn
    |> put_req_header("content-type", "application/json")
    |> put_req_header("user-agent", "WebhookTest/1.0")
    |> post(path, body)
  end

  # ---------------------------------------------------------------------------
  # Stripe
  # ---------------------------------------------------------------------------

  describe "POST /api/v1/webhooks/stripe" do
    @stripe_secret "test_stripe_secret"

    test "returns 200 and enqueues job with valid signature", %{conn: conn} do
      body = ~s({"type":"payment_intent.succeeded"})
      sig = stripe_sig_header(body, @stripe_secret)

      conn = post_webhook(conn, "/api/v1/webhooks/stripe", body, [{"stripe-signature", sig}])

      assert json_response(conn, 200)["received"] == true
      assert_enqueued(worker: ProcessWebhookWorker, args: %{"provider" => "stripe"})
    end

    test "returns 401 with invalid signature", %{conn: conn} do
      body = ~s({"type":"payment_intent.succeeded"})

      conn =
        post_webhook(conn, "/api/v1/webhooks/stripe", body, [
          {"stripe-signature", "t=12345,v1=invalidsig"}
        ])

      assert json_response(conn, 401)
      refute_enqueued(worker: ProcessWebhookWorker)
    end

    test "returns 401 with missing signature header", %{conn: conn} do
      body = ~s({"type":"payment_intent.succeeded"})
      conn = post_webhook(conn, "/api/v1/webhooks/stripe", body, [])

      assert json_response(conn, 401)
      refute_enqueued(worker: ProcessWebhookWorker)
    end
  end

  # ---------------------------------------------------------------------------
  # Redsys
  # ---------------------------------------------------------------------------

  describe "POST /api/v1/webhooks/redsys" do
    @redsys_secret "test_redsys_secret"

    test "returns 200 and enqueues job with valid signature", %{conn: conn} do
      body = ~s({"Ds_SignatureVersion":"HMAC_SHA256_V1"})
      sig = hmac_hex(body, @redsys_secret)

      conn =
        post_webhook(conn, "/api/v1/webhooks/redsys", body, [{"x-redsys-signature", sig}])

      assert json_response(conn, 200)["received"] == true
      assert_enqueued(worker: ProcessWebhookWorker, args: %{"provider" => "redsys"})
    end

    test "returns 401 with invalid signature", %{conn: conn} do
      body = ~s({"Ds_SignatureVersion":"HMAC_SHA256_V1"})

      conn =
        post_webhook(conn, "/api/v1/webhooks/redsys", body, [
          {"x-redsys-signature", "invalidsig"}
        ])

      assert json_response(conn, 401)
      refute_enqueued(worker: ProcessWebhookWorker)
    end

    test "returns 401 with missing signature header", %{conn: conn} do
      body = ~s({"Ds_SignatureVersion":"HMAC_SHA256_V1"})
      conn = post_webhook(conn, "/api/v1/webhooks/redsys", body, [])

      assert json_response(conn, 401)
      refute_enqueued(worker: ProcessWebhookWorker)
    end
  end

  # ---------------------------------------------------------------------------
  # PayPal
  # ---------------------------------------------------------------------------

  describe "POST /api/v1/webhooks/paypal" do
    @paypal_secret "test_paypal_secret"

    test "returns 200 and enqueues job with valid signature", %{conn: conn} do
      body = ~s({"event_type":"PAYMENT.CAPTURE.COMPLETED"})
      sig = hmac_hex(body, @paypal_secret)

      conn =
        post_webhook(conn, "/api/v1/webhooks/paypal", body, [
          {"paypal-transmission-sig", sig}
        ])

      assert json_response(conn, 200)["received"] == true
      assert_enqueued(worker: ProcessWebhookWorker, args: %{"provider" => "paypal"})
    end

    test "returns 401 with invalid signature", %{conn: conn} do
      body = ~s({"event_type":"PAYMENT.CAPTURE.COMPLETED"})

      conn =
        post_webhook(conn, "/api/v1/webhooks/paypal", body, [
          {"paypal-transmission-sig", "invalidsig"}
        ])

      assert json_response(conn, 401)
      refute_enqueued(worker: ProcessWebhookWorker)
    end

    test "returns 401 with missing signature header", %{conn: conn} do
      body = ~s({"event_type":"PAYMENT.CAPTURE.COMPLETED"})
      conn = post_webhook(conn, "/api/v1/webhooks/paypal", body, [])

      assert json_response(conn, 401)
      refute_enqueued(worker: ProcessWebhookWorker)
    end
  end

  # ---------------------------------------------------------------------------
  # Revolut
  # ---------------------------------------------------------------------------

  describe "POST /api/v1/webhooks/revolut" do
    @revolut_secret "test_revolut_secret"

    test "returns 200 and enqueues job with valid signature", %{conn: conn} do
      body = ~s({"event":"ORDER_COMPLETED"})
      sig = hmac_hex(body, @revolut_secret)

      conn =
        post_webhook(conn, "/api/v1/webhooks/revolut", body, [{"revolut-signature", sig}])

      assert json_response(conn, 200)["received"] == true
      assert_enqueued(worker: ProcessWebhookWorker, args: %{"provider" => "revolut"})
    end

    test "returns 401 with invalid signature", %{conn: conn} do
      body = ~s({"event":"ORDER_COMPLETED"})

      conn =
        post_webhook(conn, "/api/v1/webhooks/revolut", body, [
          {"revolut-signature", "invalidsig"}
        ])

      assert json_response(conn, 401)
      refute_enqueued(worker: ProcessWebhookWorker)
    end

    test "returns 401 with missing signature header", %{conn: conn} do
      body = ~s({"event":"ORDER_COMPLETED"})
      conn = post_webhook(conn, "/api/v1/webhooks/revolut", body, [])

      assert json_response(conn, 401)
      refute_enqueued(worker: ProcessWebhookWorker)
    end
  end

  # ---------------------------------------------------------------------------
  # Google Pay
  # ---------------------------------------------------------------------------

  describe "POST /api/v1/webhooks/google-pay" do
    @google_pay_secret "test_google_pay_secret"

    test "returns 200 and enqueues job with valid signature", %{conn: conn} do
      body = ~s({"type":"payment.completed"})
      sig = hmac_hex(body, @google_pay_secret)

      conn =
        post_webhook(conn, "/api/v1/webhooks/google-pay", body, [{"x-google-signature", sig}])

      assert json_response(conn, 200)["received"] == true
      assert_enqueued(worker: ProcessWebhookWorker, args: %{"provider" => "google_pay"})
    end

    test "returns 401 with invalid signature", %{conn: conn} do
      body = ~s({"type":"payment.completed"})

      conn =
        post_webhook(conn, "/api/v1/webhooks/google-pay", body, [
          {"x-google-signature", "invalidsig"}
        ])

      assert json_response(conn, 401)
      refute_enqueued(worker: ProcessWebhookWorker)
    end

    test "returns 401 with missing signature header", %{conn: conn} do
      body = ~s({"type":"payment.completed"})
      conn = post_webhook(conn, "/api/v1/webhooks/google-pay", body, [])

      assert json_response(conn, 401)
      refute_enqueued(worker: ProcessWebhookWorker)
    end
  end

  # ---------------------------------------------------------------------------
  # Apple Pay
  # ---------------------------------------------------------------------------

  describe "POST /api/v1/webhooks/apple-pay" do
    @apple_pay_secret "test_apple_pay_secret"

    test "returns 200 and enqueues job with valid signature", %{conn: conn} do
      body = ~s({"type":"payment.authorized"})
      sig = hmac_hex(body, @apple_pay_secret)

      conn =
        post_webhook(conn, "/api/v1/webhooks/apple-pay", body, [{"x-apple-signature", sig}])

      assert json_response(conn, 200)["received"] == true
      assert_enqueued(worker: ProcessWebhookWorker, args: %{"provider" => "apple_pay"})
    end

    test "returns 401 with invalid signature", %{conn: conn} do
      body = ~s({"type":"payment.authorized"})

      conn =
        post_webhook(conn, "/api/v1/webhooks/apple-pay", body, [
          {"x-apple-signature", "invalidsig"}
        ])

      assert json_response(conn, 401)
      refute_enqueued(worker: ProcessWebhookWorker)
    end

    test "returns 401 with missing signature header", %{conn: conn} do
      body = ~s({"type":"payment.authorized"})
      conn = post_webhook(conn, "/api/v1/webhooks/apple-pay", body, [])

      assert json_response(conn, 401)
      refute_enqueued(worker: ProcessWebhookWorker)
    end
  end
end
