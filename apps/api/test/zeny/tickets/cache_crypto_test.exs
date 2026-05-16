defmodule Zeny.Tickets.CacheCryptoTest do
  @moduledoc """
  Unit tests for AES-256-GCM hash cache encryption.
  """

  use ExUnit.Case, async: true

  alias Zeny.Tickets.CacheCrypto

  describe "encrypt/2 + decrypt/2 round-trip" do
    test "round-trips arbitrary binaries" do
      key = :crypto.strong_rand_bytes(32)
      plaintext = "hello scanner"

      assert {:ok, envelope} = CacheCrypto.encrypt(plaintext, key)
      assert {:ok, ^plaintext} = CacheCrypto.decrypt(envelope, key)
    end

    test "round-trips JSON payloads" do
      key = :crypto.strong_rand_bytes(32)
      payload = Jason.encode!(%{eventId: "abc", entries: [%{hash: "h1"}], pepper: "secret"})

      assert {:ok, envelope} = CacheCrypto.encrypt(payload, key)
      assert {:ok, decrypted} = CacheCrypto.decrypt(envelope, key)
      assert Jason.decode!(decrypted)["eventId"] == "abc"
    end

    test "produces different ciphertext on repeated encrypt (random IV)" do
      key = :crypto.strong_rand_bytes(32)
      plaintext = "deterministic plaintext"

      {:ok, e1} = CacheCrypto.encrypt(plaintext, key)
      {:ok, e2} = CacheCrypto.encrypt(plaintext, key)

      refute e1 == e2
    end
  end

  describe "decrypt/2 authentication" do
    test "fails with wrong key" do
      key1 = :crypto.strong_rand_bytes(32)
      key2 = :crypto.strong_rand_bytes(32)

      {:ok, envelope} = CacheCrypto.encrypt("secret", key1)
      assert {:error, :decrypt_failed} = CacheCrypto.decrypt(envelope, key2)
    end

    test "fails with tampered ciphertext" do
      key = :crypto.strong_rand_bytes(32)
      {:ok, envelope} = CacheCrypto.encrypt("payload", key)

      tampered =
        envelope
        |> Jason.decode!()
        |> Map.update!("ct", fn ct ->
          ct
          |> Base.decode64!()
          |> :binary.bin_to_list()
          |> Enum.map(fn byte -> Bitwise.bxor(byte, 0xFF) end)
          |> :binary.list_to_bin()
          |> Base.encode64()
        end)
        |> Jason.encode!()

      assert {:error, :decrypt_failed} = CacheCrypto.decrypt(tampered, key)
    end

    test "fails with malformed envelope" do
      key = :crypto.strong_rand_bytes(32)
      assert {:error, :decrypt_failed} = CacheCrypto.decrypt("not-json", key)
      assert {:error, :decrypt_failed} = CacheCrypto.decrypt(~s({"v":"1"}), key)
    end
  end

  describe "key handling" do
    test "rejects non-32-byte keys" do
      assert {:error, :invalid_key_size} = CacheCrypto.encrypt("x", "short")
      assert {:error, :invalid_key_size} = CacheCrypto.decrypt("{}", "short")
    end
  end

  describe "derive_cache_key/2" do
    test "is deterministic for the same token + master key" do
      master = :crypto.strong_rand_bytes(32)

      k1 = CacheCrypto.derive_cache_key("DOOR1", master)
      k2 = CacheCrypto.derive_cache_key("DOOR1", master)
      assert k1 == k2
      assert byte_size(k1) == 32
    end

    test "is case-insensitive and trims whitespace" do
      master = :crypto.strong_rand_bytes(32)
      assert CacheCrypto.derive_cache_key("door1", master) ==
               CacheCrypto.derive_cache_key(" DOOR1 ", master)
    end

    test "different tokens produce different keys" do
      master = :crypto.strong_rand_bytes(32)
      assert CacheCrypto.derive_cache_key("DOOR1", master) !=
               CacheCrypto.derive_cache_key("DOOR2", master)
    end

    test "different master keys produce different derived keys" do
      m1 = :crypto.strong_rand_bytes(32)
      m2 = :crypto.strong_rand_bytes(32)
      assert CacheCrypto.derive_cache_key("DOOR1", m1) !=
               CacheCrypto.derive_cache_key("DOOR1", m2)
    end
  end
end
