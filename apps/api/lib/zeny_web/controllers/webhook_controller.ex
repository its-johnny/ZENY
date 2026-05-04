defmodule ZenyWeb.WebhookController do
  use ZenyWeb, :controller

  @moduledoc """
  REST endpoints for receiving webhook events from payment providers.

  Each action:
  1. Reads the raw request body (cached by `ZenyWeb.Plugs.CacheRawBody` via
     the endpoint's `Plug.Parsers` body_reader configuration)
  2. Verifies the provider-specific HMAC signature
  3. On valid signature: enqueues a `ProcessWebhookWorker` job and returns 200
  4. On invalid signature: returns 401

  Requirements: 19.1, 38.10
  """

  require Logger

  alias Zeny.Webhooks.SignatureVerifier
  alias Zeny.Workers.ProcessWebhookWorker

  # ---------------------------------------------------------------------------
  # Actions
  # ---------------------------------------------------------------------------

  def stripe(conn, _params) do
    handle_webhook(conn, :stripe, "stripe")
  end

  def redsys(conn, _params) do
    handle_webhook(conn, :redsys, "redsys")
  end

  def paypal(conn, _params) do
    handle_webhook(conn, :paypal, "paypal")
  end

  def revolut(conn, _params) do
    handle_webhook(conn, :revolut, "revolut")
  end

  def google_pay(conn, _params) do
    handle_webhook(conn, :google_pay, "google_pay")
  end

  def apple_pay(conn, _params) do
    handle_webhook(conn, :apple_pay, "apple_pay")
  end

  # ---------------------------------------------------------------------------
  # Private helpers
  # ---------------------------------------------------------------------------

  defp handle_webhook(conn, provider_atom, provider_string) do
    raw_body = conn.assigns[:raw_body] || ""

    Logger.info("Webhook received", provider: provider_string)

    case SignatureVerifier.verify(provider_atom, raw_body, conn.req_headers) do
      {:ok, payload} ->
        enqueue_job(provider_string, payload)

        conn
        |> put_status(200)
        |> json(%{received: true})

      {:error, :invalid_signature} ->
        Logger.warning("Webhook signature verification failed", provider: provider_string)

        conn
        |> put_status(401)
        |> json(%{error: "Invalid signature"})
    end
  end

  defp enqueue_job(provider, payload) do
    args = %{
      "provider" => provider,
      "payload" => payload,
      "received_at" => DateTime.utc_now() |> DateTime.to_iso8601()
    }

    case ProcessWebhookWorker.new(args) |> Oban.insert() do
      {:ok, _job} ->
        Logger.info("Webhook job enqueued", provider: provider)

      {:error, reason} ->
        Logger.error("Failed to enqueue webhook job",
          provider: provider,
          reason: inspect(reason)
        )
    end
  end
end
