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
        case enqueue_job(provider_string, payload) do
          :ok ->
            conn
            |> put_status(200)
            |> json(%{received: true})

          :error ->
            # The signature was valid but we could not persist the job (e.g. DB
            # or Oban unavailable). Respond 503 so the provider retries instead
            # of silently dropping the payment confirmation.
            conn
            |> put_status(503)
            |> json(%{error: "Webhook accepted but could not be queued; please retry"})
        end

      {:error, :invalid_signature} ->
        Logger.warning("Webhook signature verification failed", provider: provider_string)

        conn
        |> put_status(401)
        |> json(%{error: "Invalid signature"})
    end
  end

  @spec enqueue_job(String.t(), map()) :: :ok | :error
  defp enqueue_job(provider, payload) do
    args = %{
      "provider" => provider,
      "payload" => payload,
      "received_at" => DateTime.utc_now() |> DateTime.to_iso8601()
    }

    case ProcessWebhookWorker.new(args) |> Oban.insert() do
      {:ok, _job} ->
        Logger.info("Webhook job enqueued", provider: provider)
        :ok

      {:error, reason} ->
        Logger.error("Failed to enqueue webhook job",
          provider: provider,
          reason: inspect(reason)
        )

        :error
    end
  end
end
