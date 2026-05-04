defmodule Zeny.Workers.ProcessWebhookWorker do
  use Oban.Worker, queue: :webhooks, max_attempts: 15

  @moduledoc """
  Oban worker for asynchronous webhook event processing.

  Receives webhook payloads from payment providers and dispatches them to
  provider-specific handlers.  Each handler logs the event and returns `:ok`;
  full payment processing will be implemented in a future phase.

  Job args:
  - `"provider"`    — string identifying the payment provider
  - `"payload"`     — raw webhook body string
  - `"received_at"` — ISO 8601 timestamp of when the webhook was received

  Exponential backoff: `trunc(:math.pow(2, attempt) * 30)` seconds
  (30s, 1m, 2m, 4m, 8m, …)

  Requirements: 19.4, 19.5, 19.6
  """

  require Logger

  # ---------------------------------------------------------------------------
  # Backoff
  # ---------------------------------------------------------------------------

  @impl Oban.Worker
  def backoff(%Oban.Job{attempt: attempt}) do
    trunc(:math.pow(2, attempt) * 30)
  end

  # ---------------------------------------------------------------------------
  # perform/1
  # ---------------------------------------------------------------------------

  @impl Oban.Worker
  def perform(%Oban.Job{
        args: %{"provider" => provider, "payload" => payload} = args,
        attempt: attempt
      }) do
    received_at = Map.get(args, "received_at", "unknown")

    Logger.info("Webhook processing started",
      provider: provider,
      attempt: attempt,
      received_at: received_at
    )

    result = dispatch(provider, payload)

    case result do
      :ok ->
        Logger.info("Webhook processing completed",
          provider: provider,
          attempt: attempt
        )

        :ok

      {:error, reason} ->
        Logger.error("Webhook processing failed",
          provider: provider,
          attempt: attempt,
          reason: inspect(reason)
        )

        {:error, reason}
    end
  end

  # ---------------------------------------------------------------------------
  # Provider dispatch
  # ---------------------------------------------------------------------------

  defp dispatch("stripe", payload) do
    Logger.info("Processing Stripe webhook event", payload_size: byte_size(payload))
    :ok
  end

  defp dispatch("redsys", payload) do
    Logger.info("Processing Redsys webhook event", payload_size: byte_size(payload))
    :ok
  end

  defp dispatch("paypal", payload) do
    Logger.info("Processing PayPal webhook event", payload_size: byte_size(payload))
    :ok
  end

  defp dispatch("revolut", payload) do
    Logger.info("Processing Revolut webhook event", payload_size: byte_size(payload))
    :ok
  end

  defp dispatch("google_pay", payload) do
    Logger.info("Processing Google Pay webhook event", payload_size: byte_size(payload))
    :ok
  end

  defp dispatch("apple_pay", payload) do
    Logger.info("Processing Apple Pay webhook event", payload_size: byte_size(payload))
    :ok
  end

  defp dispatch(provider, _payload) do
    {:error, "Unknown provider: #{provider}"}
  end
end
