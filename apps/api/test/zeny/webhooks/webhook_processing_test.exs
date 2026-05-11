defmodule Zeny.Webhooks.WebhookProcessingTest do
  @moduledoc """
  Additional tests for webhook processing pipeline.

  Covers:
  - Replay attack prevention (timestamp tolerance) for all providers
  - Webhook processing timeout handling via Oban worker
  - Worker retry behaviour on failure

  Requirements: 50.2, 19.2
  """

  use Zeny.DataCase, async: true

  alias Zeny.Webhooks.SignatureVerifier
  alias Zeny.Workers.ProcessWebhookWorker

  # ---------------------------------------------------------------------------
  # Helpers
  # ---------------------------------------------------------------------------

  defp hmac_hex(body, secret) do
    :crypto.mac(:hmac, :sha256, secret, body)
    |> Base.encode16(case: :lower)
  end

  defp stripe_sig(body, secret, timestamp) do
    signed = "#{timestamp}.#{body}"
    sig = hmac_hex(signed, secret)
    {"stripe-signature", "t=#{timestamp},v1=#{sig}"}
  end

  # ---------------------------------------------------------------------------
  # Replay attack prevention — Stripe timestamp tolerance
  # ---------------------------------------------------------------------------

  describe "Stripe replay attack prevention" do
    @stripe_secret "test_stripe_secret"

    test "rejects timestamp older than 300 seconds (replay attack)" do
      body = ~s({"type":"payment_intent.succeeded"})
      old_ts = System.system_time(:second) - 301
      {header_name, header_value} = stripe_sig(body, @stripe_secret, old_ts)

      assert {:error, :invalid_signature} =
               SignatureVerifier.verify(:stripe, body, [{header_name, header_value}])
    end

    test "rejects timestamp 1 hour in the past" do
      body = ~s({"type":"payment_intent.succeeded"})
      old_ts = System.system_time(:second) - 3600
      {header_name, header_value} = stripe_sig(body, @stripe_secret, old_ts)

      assert {:error, :invalid_signature} =
               SignatureVerifier.verify(:stripe, body, [{header_name, header_value}])
    end

    test "rejects timestamp far in the future (clock skew attack)" do
      body = ~s({"type":"payment_intent.succeeded"})
      future_ts = System.system_time(:second) + 3600
      {header_name, header_value} = stripe_sig(body, @stripe_secret, future_ts)

      assert {:error, :invalid_signature} =
               SignatureVerifier.verify(:stripe, body, [{header_name, header_value}])
    end

    test "accepts timestamp exactly at 300 second boundary" do
      body = ~s({"type":"payment_intent.succeeded"})
      ts = System.system_time(:second) - 300
      {header_name, header_value} = stripe_sig(body, @stripe_secret, ts)

      assert {:ok, ^body} =
               SignatureVerifier.verify(:stripe, body, [{header_name, header_value}])
    end

    test "accepts timestamp 1 second ago (fresh webhook)" do
      body = ~s({"type":"payment_intent.succeeded"})
      ts = System.system_time(:second) - 1
      {header_name, header_value} = stripe_sig(body, @stripe_secret, ts)

      assert {:ok, ^body} =
               SignatureVerifier.verify(:stripe, body, [{header_name, header_value}])
    end

    test "rejects malformed timestamp in Stripe header" do
      body = ~s({"type":"payment_intent.succeeded"})
      sig = hmac_hex("not_a_number.#{body}", @stripe_secret)

      assert {:error, :invalid_signature} =
               SignatureVerifier.verify(:stripe, body, [
                 {"stripe-signature", "t=not_a_number,v1=#{sig}"}
               ])
    end

    test "rejects Stripe header missing timestamp field" do
      body = ~s({"type":"payment_intent.succeeded"})
      sig = hmac_hex(body, @stripe_secret)

      assert {:error, :invalid_signature} =
               SignatureVerifier.verify(:stripe, body, [
                 {"stripe-signature", "v1=#{sig}"}
               ])
    end

    test "rejects Stripe header missing v1 signature field" do
      body = ~s({"type":"payment_intent.succeeded"})
      ts = System.system_time(:second)

      assert {:error, :invalid_signature} =
               SignatureVerifier.verify(:stripe, body, [
                 {"stripe-signature", "t=#{ts}"}
               ])
    end
  end

  # ---------------------------------------------------------------------------
  # Replay attack prevention — non-Stripe providers (no timestamp)
  # ---------------------------------------------------------------------------

  describe "Non-Stripe providers — tampered body rejection (replay prevention)" do
    # Non-Stripe providers don't have timestamp-based replay prevention,
    # but they do reject tampered bodies, which prevents replaying modified payloads.

    for {provider, header, secret} <- [
          {:redsys, "x-redsys-signature", "test_redsys_secret"},
          {:paypal, "paypal-transmission-sig", "test_paypal_secret"},
          {:revolut, "revolut-signature", "test_revolut_secret"},
          {:google_pay, "x-google-signature", "test_google_pay_secret"},
          {:apple_pay, "x-apple-signature", "test_apple_pay_secret"}
        ] do
      test "#{provider} rejects replayed webhook with tampered body" do
        provider = unquote(provider)
        header = unquote(header)
        secret = unquote(secret)

        original_body = ~s({"event":"payment.completed","amount":100})
        sig = :crypto.mac(:hmac, :sha256, secret, original_body) |> Base.encode16(case: :lower)

        # Attacker replays with modified amount
        tampered_body = ~s({"event":"payment.completed","amount":999})

        assert {:error, :invalid_signature} =
                 SignatureVerifier.verify(provider, tampered_body, [{header, sig}])
      end
    end
  end

  # ---------------------------------------------------------------------------
  # Webhook processing timeout handling
  # ---------------------------------------------------------------------------

  describe "ProcessWebhookWorker — timeout and retry behaviour" do
    test "worker returns :ok for all known providers (no timeout in unit test)" do
      for provider <- ~w(stripe redsys paypal revolut google_pay apple_pay) do
        job = %Oban.Job{
          args: %{
            "provider" => provider,
            "payload" => ~s({"event":"test"}),
            "received_at" => DateTime.utc_now() |> DateTime.to_iso8601()
          },
          attempt: 1
        }

        assert :ok = ProcessWebhookWorker.perform(job)
      end
    end

    test "worker returns {:error, _} for unknown provider (triggers retry)" do
      job = %Oban.Job{
        args: %{
          "provider" => "unknown_provider",
          "payload" => ~s({"event":"test"}),
          "received_at" => DateTime.utc_now() |> DateTime.to_iso8601()
        },
        attempt: 1
      }

      assert {:error, _reason} = ProcessWebhookWorker.perform(job)
    end

    test "worker handles missing received_at gracefully" do
      job = %Oban.Job{
        args: %{
          "provider" => "stripe",
          "payload" => ~s({"type":"payment_intent.succeeded"})
          # No "received_at" key
        },
        attempt: 1
      }

      assert :ok = ProcessWebhookWorker.perform(job)
    end

    test "worker handles empty payload string" do
      job = %Oban.Job{
        args: %{
          "provider" => "stripe",
          "payload" => "",
          "received_at" => DateTime.utc_now() |> DateTime.to_iso8601()
        },
        attempt: 1
      }

      assert :ok = ProcessWebhookWorker.perform(job)
    end

    test "worker handles large payload without crashing" do
      large_payload = String.duplicate(~s({"key":"value"}), 1_000)

      job = %Oban.Job{
        args: %{
          "provider" => "stripe",
          "payload" => large_payload,
          "received_at" => DateTime.utc_now() |> DateTime.to_iso8601()
        },
        attempt: 1
      }

      assert :ok = ProcessWebhookWorker.perform(job)
    end

    test "backoff increases exponentially to prevent thundering herd" do
      # Verify backoff grows fast enough to avoid overwhelming the provider
      backoffs = for attempt <- 1..6, do: ProcessWebhookWorker.backoff(%Oban.Job{attempt: attempt})

      # Each backoff should be strictly greater than the previous
      Enum.zip(backoffs, tl(backoffs))
      |> Enum.each(fn {prev, next} ->
        assert next > prev, "Expected backoff to increase: #{prev} -> #{next}"
      end)

      # Minimum backoff at attempt 1 should be at least 30 seconds
      assert hd(backoffs) >= 30
    end

    test "max_attempts is set to 15 for resilient retry" do
      # Verify the worker is configured for 15 max attempts
      # This is encoded in the module attribute, verified via Oban job enqueueing
      args = %{
        "provider" => "stripe",
        "payload" => ~s({"type":"test"}),
        "received_at" => DateTime.utc_now() |> DateTime.to_iso8601()
      }

      {:ok, job} = ProcessWebhookWorker.new(args) |> Oban.insert()
      assert job.max_attempts == 15
    end
  end

  # ---------------------------------------------------------------------------
  # Webhook job enqueueing — all providers
  # ---------------------------------------------------------------------------

  describe "Oban job enqueueing for all providers" do
    for provider <- ~w(stripe redsys paypal revolut google_pay apple_pay) do
      test "enqueues job in :webhooks queue for provider #{provider}" do
        provider = unquote(provider)

        args = %{
          "provider" => provider,
          "payload" => ~s({"event":"test"}),
          "received_at" => DateTime.utc_now() |> DateTime.to_iso8601()
        }

        {:ok, _job} = ProcessWebhookWorker.new(args) |> Oban.insert()

        assert_enqueued(
          worker: ProcessWebhookWorker,
          queue: :webhooks,
          args: %{"provider" => provider}
        )
      end
    end
  end
end
