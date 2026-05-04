defmodule Zeny.Workers.SendSMSWorkerTest do
  @moduledoc """
  Unit tests for SendSMSWorker.

  Tests cover:
  - Job enqueueing with correct args for each SMS type
  - perform/1 for phone_verification type (dev mode — no real Twilio call)
  - perform/1 for custom type
  - perform/1 for unknown type returns error
  - E.164 phone number validation
  - backoff/1 exponential values
  - Queue assertion (:sms queue)

  Requirements: 6.6, 6.7
  """

  use Zeny.DataCase, async: true

  alias Zeny.Workers.SendSMSWorker

  # ---------------------------------------------------------------------------
  # Job enqueueing
  # ---------------------------------------------------------------------------

  describe "enqueueing phone_verification SMS" do
    test "enqueues job with correct args" do
      Oban.Testing.with_testing_mode(:manual, fn ->
        args = %{
          "type" => "phone_verification",
          "phone" => "+34612345678",
          "code" => "123456"
        }

        {:ok, _job} = args |> SendSMSWorker.new() |> Oban.insert()

        assert_enqueued(
          worker: SendSMSWorker,
          args: %{
            "type" => "phone_verification",
            "phone" => "+34612345678",
            "code" => "123456"
          }
        )
      end)
    end
  end

  describe "enqueueing custom SMS" do
    test "enqueues job with correct args" do
      Oban.Testing.with_testing_mode(:manual, fn ->
        args = %{
          "type" => "custom",
          "phone" => "+15005550006",
          "body" => "Hello from ZENY!"
        }

        {:ok, _job} = args |> SendSMSWorker.new() |> Oban.insert()

        assert_enqueued(
          worker: SendSMSWorker,
          args: %{
            "type" => "custom",
            "phone" => "+15005550006",
            "body" => "Hello from ZENY!"
          }
        )
      end)
    end
  end

  # ---------------------------------------------------------------------------
  # perform/1 — dev/test mode (no Twilio credentials configured)
  # ---------------------------------------------------------------------------

  describe "perform/1 - phone_verification" do
    test "returns :ok in dev/test mode (no credentials)" do
      job = %Oban.Job{
        args: %{
          "type" => "phone_verification",
          "phone" => "+34612345678",
          "code" => "654321"
        }
      }

      assert :ok = SendSMSWorker.perform(job)
    end

    test "returns :ok for US number in dev/test mode" do
      job = %Oban.Job{
        args: %{
          "type" => "phone_verification",
          "phone" => "+15005550006",
          "code" => "000000"
        }
      }

      assert :ok = SendSMSWorker.perform(job)
    end
  end

  describe "perform/1 - custom" do
    test "returns :ok in dev/test mode (no credentials)" do
      job = %Oban.Job{
        args: %{
          "type" => "custom",
          "phone" => "+34612345678",
          "body" => "Your order is ready."
        }
      }

      assert :ok = SendSMSWorker.perform(job)
    end
  end

  describe "perform/1 - unknown type" do
    test "returns error for unknown SMS type" do
      job = %Oban.Job{args: %{"type" => "newsletter"}}

      assert {:error, "Unknown SMS type: newsletter"} = SendSMSWorker.perform(job)
    end
  end

  # ---------------------------------------------------------------------------
  # E.164 phone number validation
  # ---------------------------------------------------------------------------

  describe "E.164 validation" do
    test "valid E.164 numbers are accepted" do
      valid_numbers = [
        "+34612345678",
        "+15005550006",
        "+447911123456",
        "+33612345678",
        "+5511987654321"
      ]

      for phone <- valid_numbers do
        job = %Oban.Job{
          args: %{"type" => "custom", "phone" => phone, "body" => "test"}
        }

        assert :ok = SendSMSWorker.perform(job),
               "Expected :ok for valid E.164 number #{phone}"
      end
    end

    test "number without leading + is rejected" do
      job = %Oban.Job{
        args: %{"type" => "custom", "phone" => "34612345678", "body" => "test"}
      }

      assert {:error, msg} = SendSMSWorker.perform(job)
      assert String.contains?(msg, "Invalid phone number format")
    end

    test "number with letters is rejected" do
      job = %Oban.Job{
        args: %{"type" => "custom", "phone" => "+346abc5678", "body" => "test"}
      }

      assert {:error, msg} = SendSMSWorker.perform(job)
      assert String.contains?(msg, "Invalid phone number format")
    end

    test "empty string is rejected" do
      job = %Oban.Job{
        args: %{"type" => "custom", "phone" => "", "body" => "test"}
      }

      assert {:error, msg} = SendSMSWorker.perform(job)
      assert String.contains?(msg, "Invalid phone number format")
    end

    test "number that is too short is rejected" do
      # E.164 requires at least 7 digits after the country code prefix
      job = %Oban.Job{
        args: %{"type" => "custom", "phone" => "+123456", "body" => "test"}
      }

      assert {:error, msg} = SendSMSWorker.perform(job)
      assert String.contains?(msg, "Invalid phone number format")
    end

    test "number starting with +0 is rejected" do
      job = %Oban.Job{
        args: %{"type" => "custom", "phone" => "+0612345678", "body" => "test"}
      }

      assert {:error, msg} = SendSMSWorker.perform(job)
      assert String.contains?(msg, "Invalid phone number format")
    end
  end

  # ---------------------------------------------------------------------------
  # backoff/1 — exponential backoff
  # ---------------------------------------------------------------------------

  describe "backoff/1" do
    test "attempt 1 → 30 seconds" do
      assert SendSMSWorker.backoff(%Oban.Job{attempt: 1}) == 30
    end

    test "attempt 2 → 60 seconds" do
      assert SendSMSWorker.backoff(%Oban.Job{attempt: 2}) == 60
    end

    test "attempt 3 → 120 seconds" do
      assert SendSMSWorker.backoff(%Oban.Job{attempt: 3}) == 120
    end

    test "attempt 4 → 240 seconds" do
      assert SendSMSWorker.backoff(%Oban.Job{attempt: 4}) == 240
    end

    test "attempt 5 → 480 seconds" do
      assert SendSMSWorker.backoff(%Oban.Job{attempt: 5}) == 480
    end
  end

  # ---------------------------------------------------------------------------
  # Queue assertion
  # ---------------------------------------------------------------------------

  describe "Oban job queue" do
    test "enqueues job in the :sms queue" do
      {:ok, _job} =
        SendSMSWorker.new(%{
          "type" => "custom",
          "phone" => "+34612345678",
          "body" => "test"
        })
        |> Oban.insert()

      assert_enqueued(worker: SendSMSWorker, queue: :sms)
    end
  end
end
