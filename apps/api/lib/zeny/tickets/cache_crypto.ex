defmodule Zeny.Tickets.CacheCrypto do
  @moduledoc """
  AES-256-GCM authenticated encryption for the scanner hash cache.

  See SCANNER_BEHAVIOUR.md §10:

      Hash cache: AES-256-GCM encrypted in SecureStore — unreadable outside app
      Server pepper: never transmitted directly — embedded inside encrypted cache blob

  Wire format (Base64-encoded JSON):

      {
        "v":   "1",                        # schema version
        "iv":  base64(12-byte nonce),
        "ct":  base64(ciphertext),
        "tag": base64(16-byte auth tag)
      }

  The plaintext is the JSON-encoded cache map, which contains the pepper
  alongside the hash entries. Decrypting requires the symmetric key that
  is shared between the API and the scanner device through a separate
  channel (the activation response includes the key derived from the
  scanner token + a server-side master key).
  """

  @aad "zeny-scanner-cache-v1"

  @doc """
  Encrypts a plaintext payload (binary) with AES-256-GCM.

  Returns a JSON-encoded string suitable for transport.
  """
  @spec encrypt(binary(), binary()) :: {:ok, String.t()} | {:error, :encrypt_failed}
  def encrypt(plaintext, key) when byte_size(key) == 32 do
    iv = :crypto.strong_rand_bytes(12)

    case :crypto.crypto_one_time_aead(:aes_256_gcm, key, iv, plaintext, @aad, true) do
      {ciphertext, tag} ->
        envelope = %{
          "v" => "1",
          "iv" => Base.encode64(iv),
          "ct" => Base.encode64(ciphertext),
          "tag" => Base.encode64(tag)
        }

        {:ok, Jason.encode!(envelope)}
    end
  rescue
    _ -> {:error, :encrypt_failed}
  end

  def encrypt(_plaintext, _key), do: {:error, :invalid_key_size}

  @doc """
  Decrypts an envelope produced by `encrypt/2`. Returns plaintext on success
  or `{:error, :decrypt_failed}` if the tag does not authenticate.
  """
  @spec decrypt(String.t(), binary()) :: {:ok, binary()} | {:error, :decrypt_failed}
  def decrypt(envelope_json, key) when byte_size(key) == 32 do
    with {:ok, %{"iv" => iv64, "ct" => ct64, "tag" => tag64}} <- Jason.decode(envelope_json),
         {:ok, iv} <- Base.decode64(iv64),
         {:ok, ct} <- Base.decode64(ct64),
         {:ok, tag} <- Base.decode64(tag64) do
      case :crypto.crypto_one_time_aead(:aes_256_gcm, key, iv, ct, @aad, tag, false) do
        plaintext when is_binary(plaintext) -> {:ok, plaintext}
        _ -> {:error, :decrypt_failed}
      end
    else
      _ -> {:error, :decrypt_failed}
    end
  rescue
    _ -> {:error, :decrypt_failed}
  end

  def decrypt(_envelope, _key), do: {:error, :invalid_key_size}

  @doc """
  Derives a 256-bit symmetric cache key from a raw scanner token and the
  server-side master key. Uses HKDF-SHA256 with the scanner token as info.

  Both server and scanner derive the same key independently, so the key
  itself is never transmitted over the wire.
  """
  @spec derive_cache_key(binary(), binary()) :: binary()
  def derive_cache_key(raw_token, master_key) when is_binary(raw_token) and is_binary(master_key) do
    salt = "zeny-scanner-cache-salt"

    # HKDF-Extract: PRK = HMAC-SHA256(salt, master_key)
    prk = :crypto.mac(:hmac, :sha256, salt, master_key)

    # HKDF-Expand: 32 bytes with info=normalized_token
    info = String.upcase(String.trim(raw_token))
    expand(prk, info, 32)
  end

  defp expand(prk, info, length) do
    n = ceil(length / 32)

    {output, _} =
      Enum.reduce(1..n, {<<>>, <<>>}, fn i, {acc, t_prev} ->
        block = :crypto.mac(:hmac, :sha256, prk, <<t_prev::binary, info::binary, i>>)
        {acc <> block, block}
      end)

    binary_part(output, 0, length)
  end

  @doc """
  Returns the configured master key as a 32-byte binary, deriving from the
  configured value if necessary. Raises in production if not set.
  """
  @spec master_key() :: binary()
  def master_key do
    case Application.get_env(:zeny, :scanner_cache_master_key) do
      nil ->
        if function_exported?(Mix, :env, 0) and Mix.env() == :prod do
          raise "scanner_cache_master_key is not configured. Set SCANNER_CACHE_MASTER_KEY in production."
        end

        # Derive a deterministic dev key from the dev pepper so tests are reproducible
        :crypto.hash(:sha256, "zeny-dev-cache-master-key-only-not-for-prod")

      value when is_binary(value) and byte_size(value) == 32 ->
        value

      value when is_binary(value) ->
        :crypto.hash(:sha256, value)
    end
  end
end
