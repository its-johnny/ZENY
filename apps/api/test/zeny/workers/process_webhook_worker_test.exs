defmodule Zeny.Workers.ProcessWebhookWorkerTest do
  @moduledoc """
  Unit tests for ProcessWebhookWorker.

  Verifies that:
  - perform/1 with a known provider logs and returns :ok
  - perform/1 with an unknown provider returns {:error, _}
  - backoff/1 returns increasing values for each attempt

  Requirements: 19.4, 19.5, 19.6
  """

  use Zeny.DataCase, async: true

  alias Zeny.Workers.ProcessWebhookWorker

  # ---------------------------------------------------------------------------
  # perform/1 — known providers
  # ---------------------------------------------------------------------------

  describe "perform/1 - known providers" do
    for provider <- ~w(stripe redsys paypal revolut google_pay apple_pay) do
      test "returns :ok for provider #{provider}" do
        provider = unquote(provider)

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
  end

  # ---------------------------------------------------------------------------
  # perform/1 — unknown provider
  # ---------------------------------------------------------------------------

  describe "perform/1 - unknown provider" do
    test "returns {:error, _} for unrecognized provider" do
      job = %Oban.Job{
        args: %{
          "provider" => "unknown_provider",
          "payload" => ~s({"event":"test"}),
          "received_at" => DateTime.utc_now() |> DateTime.to_iso8601()
        },
        attempt: 1
      }

      assert {:error, "Unknown provider: unknown_provider"} =
               ProcessWebhookWorker.perform(job)
    end
  end

  # ---------------------------------------------------------------------------
  # backoff/1
  # ---------------------------------------------------------------------------

  describe "backoff/1" do
    test "returns 60 seconds for attempt 1" do
      # trunc(2^1 * 30) = 60
      assert ProcessWebhookWorker.backoff(%Oban.Job{attempt: 1}) == 60
    end

    test "returns 120 seconds for attempt 2" do
      # trunc(2^2 * 30) = 120
      assert ProcessWebhookWorker.backoff(%Oban.Job{attempt: 2}) == 120
    end

    test "returns 240 seconds for attempt 3" do
      # trunc(2^3 * 30) = 240
      assert ProcessWebhookWorker.backoff(%Oban.Job{attempt: 3}) == 240
    end

    test "returns 480 seconds for attempt 4" do
      # trunc(2^4 * 30) = 480
      assert ProcessWebhookWorker.backoff(%Oban.Job{attempt: 4}) == 480
    end

    test "backoff values increase with each attempt" do
      values =
        for attempt <- 1..5 do
          ProcessWebhookWorker.backoff(%Oban.Job{attempt: attempt})
        end

      assert values == Enum.sort(values)
    end
  end

  # ---------------------------------------------------------------------------
  # Oban job enqueueing
  # ---------------------------------------------------------------------------

  describe "Oban job enqueueing" do
    test "enqueues job in the :webhooks queue" do
      args = %{
        "provider" => "stripe",
        "payload" => ~s({"type":"test"}),
        "received_at" => DateTime.utc_now() |> DateTime.to_iso8601()
      }

      {:ok, _job} = ProcessWebhookWorker.new(args) |> Oban.insert()

      assert_enqueued(worker: ProcessWebhookWorker, queue: :webhooks)
    end
  end
end
