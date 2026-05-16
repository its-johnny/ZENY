defmodule Zeny.Workers.ProcessWebhookWorker do
  use Oban.Worker, queue: :webhooks, max_attempts: 15

  @moduledoc """
  Oban worker for asynchronous webhook event processing.

  Receives webhook payloads from payment providers and dispatches them to
  provider-specific handlers. Stripe events drive ticket order state
  transitions (confirm/fail) via `Zeny.Tickets`; other providers currently
  log and acknowledge.

  Job args:
  - `"provider"`    — string identifying the payment provider
  - `"payload"`     — raw webhook body string
  - `"received_at"` — ISO 8601 timestamp of when the webhook was received

  Exponential backoff: `trunc(:math.pow(2, attempt) * 30)` seconds
  (30s, 1m, 2m, 4m, 8m, …)

  Requirements: 19.4, 19.5, 19.6, 19.7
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

  defp dispatch("stripe", payload), do: handle_stripe(payload)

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

  # ---------------------------------------------------------------------------
  # Stripe handler
  # ---------------------------------------------------------------------------

  defp handle_stripe(payload) do
    Logger.info("Processing Stripe webhook event", payload_size: byte_size(payload))

    with {:ok, event} <- Jason.decode(payload),
         %{"type" => event_type} <- event do
      handle_stripe_event(event_type, event)
    else
      _ ->
        Logger.warning("Stripe webhook: invalid or unparseable payload")
        :ok
    end
  end

  defp handle_stripe_event("payment_intent.succeeded", event) do
    case extract_order_id(event) do
      {:ok, order_id, intent_id} ->
        confirm_stripe_order(order_id, intent_id)

      :error ->
        Logger.warning("Stripe webhook: payment_intent.succeeded missing order_id metadata")
        :ok
    end
  end

  defp handle_stripe_event(event_type, event)
       when event_type in ["payment_intent.payment_failed", "payment_intent.canceled"] do
    case extract_order_id(event) do
      {:ok, order_id, intent_id} -> fail_stripe_order(order_id, intent_id, event_type)
      :error -> :ok
    end
  end

  defp handle_stripe_event(event_type, _event) do
    Logger.debug("Stripe webhook: ignoring event type #{event_type}")
    :ok
  end

  defp confirm_stripe_order(order_id, intent_id) do
    case Zeny.Tickets.confirm_payment(order_id, %{
           payment_id: intent_id,
           payment_provider: "stripe"
         }) do
      {:ok, _order} ->
        Logger.info("Stripe payment confirmed", order_id: order_id, payment_intent: intent_id)
        :ok

      {:error, :not_found} ->
        Logger.warning("Stripe webhook for unknown order", order_id: order_id)
        :ok

      {:error, :already_paid} ->
        # Idempotent: replays of the same event are safe.
        :ok

      {:error, reason} ->
        Logger.error("Stripe payment confirmation failed",
          order_id: order_id,
          reason: inspect(reason)
        )

        {:error, :confirmation_failed}
    end
  end

  defp fail_stripe_order(order_id, intent_id, event_type) do
    case Zeny.Tickets.fail_order(order_id, %{
           payment_id: intent_id,
           payment_provider: "stripe"
         }) do
      {:ok, _order} ->
        Logger.info("Stripe payment failed: order marked failed",
          order_id: order_id,
          type: event_type
        )

        :ok

      {:error, :not_found} ->
        :ok

      {:error, reason} ->
        Logger.error("Stripe failure handling errored",
          order_id: order_id,
          reason: inspect(reason)
        )

        :ok
    end
  end

  defp extract_order_id(%{"data" => %{"object" => %{"id" => intent_id, "metadata" => metadata}}})
       when is_map(metadata) do
    case Map.get(metadata, "order_id") do
      nil -> :error
      "" -> :error
      order_id -> {:ok, order_id, intent_id}
    end
  end

  defp extract_order_id(_event), do: :error
end
