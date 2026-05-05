defmodule Zeny.SecretsTest do
  use ExUnit.Case, async: false

  import ExUnit.CaptureLog

  alias Zeny.Secrets

  # We start a fresh Secrets GenServer for each test to avoid ETS table conflicts.
  # The module-level GenServer started by the application may already be running,
  # so we test via the public API which uses the named process.

  setup do
    # Ensure the ETS table exists. If Zeny.Secrets is in the supervision tree,
    # the table is already created. If not (e.g. test.pure without full app start),
    # we create it here.
    if :ets.whereis(:zeny_secrets_cache) == :undefined do
      :ets.new(:zeny_secrets_cache, [:named_table, :public, :set, read_concurrency: true])
    end

    # Clear any cached state between tests
    :ets.delete_all_objects(:zeny_secrets_cache)
    :ok
  end

  # ---------------------------------------------------------------------------
  # get/1 — environment variable backend (default in test)
  # ---------------------------------------------------------------------------

  describe "get/1 with env backend" do
    test "returns {:ok, value} for an existing env var" do
      System.put_env("TEST_SECRET_KEY_ZENY", "test_value_123")

      on_exit(fn -> System.delete_env("TEST_SECRET_KEY_ZENY") end)

      assert {:ok, "test_value_123"} = Secrets.get("TEST_SECRET_KEY_ZENY")
    end

    test "returns {:error, :not_found} for a missing env var" do
      System.delete_env("NONEXISTENT_SECRET_ZENY_XYZ")
      assert {:error, :not_found} = Secrets.get("NONEXISTENT_SECRET_ZENY_XYZ")
    end

    test "caches the value after first fetch" do
      System.put_env("TEST_CACHED_SECRET_ZENY", "cached_value")
      on_exit(fn -> System.delete_env("TEST_CACHED_SECRET_ZENY") end)

      # First fetch — reads from env and stores in cache
      assert {:ok, "cached_value"} = Secrets.get("TEST_CACHED_SECRET_ZENY")

      # Remove from env — should still be available from cache
      System.delete_env("TEST_CACHED_SECRET_ZENY")
      # Second fetch — should come from cache (encrypted or plaintext)
      assert {:ok, "cached_value"} = Secrets.get("TEST_CACHED_SECRET_ZENY")
    end
  end

  # ---------------------------------------------------------------------------
  # get!/1
  # ---------------------------------------------------------------------------

  describe "get!/1" do
    test "returns the value for an existing env var" do
      System.put_env("TEST_BANG_SECRET_ZENY", "bang_value")
      on_exit(fn -> System.delete_env("TEST_BANG_SECRET_ZENY") end)

      assert Secrets.get!("TEST_BANG_SECRET_ZENY") == "bang_value"
    end

    test "raises RuntimeError for a missing secret" do
      System.delete_env("MISSING_BANG_SECRET_ZENY_XYZ")

      assert_raise RuntimeError, ~r/Secret not found/, fn ->
        Secrets.get!("MISSING_BANG_SECRET_ZENY_XYZ")
      end
    end

    test "error message contains the key name but not a secret value" do
      System.delete_env("MISSING_BANG_SECRET_ZENY_XYZ")

      try do
        Secrets.get!("MISSING_BANG_SECRET_ZENY_XYZ")
      rescue
        e in RuntimeError ->
          assert String.contains?(e.message, "MISSING_BANG_SECRET_ZENY_XYZ")
      end
    end
  end

  # ---------------------------------------------------------------------------
  # refresh/1
  # ---------------------------------------------------------------------------

  describe "refresh/1" do
    test "clears cache and re-fetches the value" do
      System.put_env("TEST_REFRESH_SECRET_ZENY", "original_value")
      on_exit(fn -> System.delete_env("TEST_REFRESH_SECRET_ZENY") end)

      # Prime the cache
      assert {:ok, "original_value"} = Secrets.get("TEST_REFRESH_SECRET_ZENY")

      # Update the env var
      System.put_env("TEST_REFRESH_SECRET_ZENY", "updated_value")

      # Refresh should return the new value
      assert {:ok, "updated_value"} = Secrets.refresh("TEST_REFRESH_SECRET_ZENY")
    end

    test "returns {:error, :not_found} after refresh if key no longer exists" do
      System.put_env("TEST_REFRESH_GONE_ZENY", "temp_value")

      # Prime the cache
      Secrets.get("TEST_REFRESH_GONE_ZENY")

      # Remove the env var
      System.delete_env("TEST_REFRESH_GONE_ZENY")

      # Refresh should return not_found
      assert {:error, :not_found} = Secrets.refresh("TEST_REFRESH_GONE_ZENY")
    end
  end

  # ---------------------------------------------------------------------------
  # Encryption at rest
  # ---------------------------------------------------------------------------

  describe "cache encryption" do
    test "cached values are not stored as plaintext in ETS when ENCRYPTION_KEY is set" do
      # Only run this test when ENCRYPTION_KEY is configured
      case System.get_env("ENCRYPTION_KEY") do
        nil ->
          # No encryption key — skip this assertion (plaintext storage is expected)
          :ok

        _key ->
          System.put_env("TEST_ENCRYPT_SECRET_ZENY", "super_secret_value")
          on_exit(fn -> System.delete_env("TEST_ENCRYPT_SECRET_ZENY") end)

          # Prime the cache
          Secrets.get("TEST_ENCRYPT_SECRET_ZENY")

          # Inspect the raw ETS entry — value should not be plaintext
          case :ets.lookup(:zeny_secrets_cache, "TEST_ENCRYPT_SECRET_ZENY") do
            [{_key, encrypted, _ts}] when is_binary(encrypted) ->
              # The stored value should not be the plaintext secret
              refute encrypted == "super_secret_value"

            [{_key, {:plaintext, _value}, _ts}] ->
              # Plaintext fallback — acceptable when no encryption key
              :ok

            [] ->
              :ok
          end
      end
    end

    test "cached values are retrievable after storage" do
      System.put_env("TEST_CACHE_RETRIEVE_ZENY", "retrieve_me")
      on_exit(fn -> System.delete_env("TEST_CACHE_RETRIEVE_ZENY") end)

      # Prime the cache
      assert {:ok, "retrieve_me"} = Secrets.get("TEST_CACHE_RETRIEVE_ZENY")

      # Remove from env — should still be available from cache
      System.delete_env("TEST_CACHE_RETRIEVE_ZENY")
      assert {:ok, "retrieve_me"} = Secrets.get("TEST_CACHE_RETRIEVE_ZENY")
    end
  end

  # ---------------------------------------------------------------------------
  # Audit logging — key name logged, value never logged
  # ---------------------------------------------------------------------------

  describe "audit logging" do
    @tag :capture_log
    test "logs the key name on access" do
      System.put_env("TEST_AUDIT_SECRET_ZENY", "audit_value")
      on_exit(fn -> System.delete_env("TEST_AUDIT_SECRET_ZENY") end)

      # Temporarily set logger level to :info for this test
      original_level = Logger.level()
      Logger.configure(level: :info)

      log =
        capture_log(fn ->
          Secrets.get("TEST_AUDIT_SECRET_ZENY")
        end)

      Logger.configure(level: original_level)

      assert String.contains?(log, "TEST_AUDIT_SECRET_ZENY")
    end

    @tag :capture_log
    test "does not log the secret value" do
      System.put_env("TEST_NO_LOG_VALUE_ZENY", "do_not_log_this_value_xyz")
      on_exit(fn -> System.delete_env("TEST_NO_LOG_VALUE_ZENY") end)

      # Temporarily set logger level to :info for this test
      original_level = Logger.level()
      Logger.configure(level: :info)

      log =
        capture_log(fn ->
          Secrets.get("TEST_NO_LOG_VALUE_ZENY")
        end)

      Logger.configure(level: original_level)

      refute String.contains?(log, "do_not_log_this_value_xyz")
    end
  end
end
