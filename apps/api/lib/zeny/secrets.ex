defmodule Zeny.Secrets do
  @moduledoc """
  Unified secrets management service.

  Provides a single interface for fetching application secrets regardless of
  the underlying backend (environment variables, AWS Secrets Manager, or
  HashiCorp Vault).

  ## Backends

  Controlled by the `SECRETS_BACKEND` environment variable:

  - `"env"` (default) — reads directly from environment variables.
  - `"aws_secrets_manager"` — fetches from AWS Secrets Manager via ExAws,
    falling back to environment variables on error.
  - `"vault"` — fetches from HashiCorp Vault KV v2 API via Finch,
    falling back to environment variables on error.

  ## Caching

  Secrets fetched from remote backends are cached in an ETS table for
  `SECRETS_CACHE_TTL` seconds (default 300). Cached values are encrypted
  with AES-256-GCM using the application's `ENCRYPTION_KEY` to protect
  against memory inspection.

  ## Auditing

  Every `get/1` and `get!/1` call logs the key name (never the value) via
  `Logger.info/2` with structured metadata.

  Requirements: 72.1, 72.2, 72.3, 72.4, 72.5
  """

  use GenServer

  require Logger

  @table :zeny_secrets_cache

  # ---------------------------------------------------------------------------
  # Public API
  # ---------------------------------------------------------------------------

  @doc """
  Fetches a secret by key name.

  Returns `{:ok, value}` on success or `{:error, reason}` if the secret is
  not found in any backend.

  The key name is logged; the value is never logged.
  """
  @spec get(String.t(), keyword()) :: {:ok, String.t()} | {:error, term()}
  def get(key, opts \\ []) do
    caller = Keyword.get(opts, :caller)
    log_access(key, caller)

    case fetch_from_cache(key) do
      {:ok, value} ->
        {:ok, value}

      :miss ->
        fetch_from_backend_with_fallback(key)
    end
  end

  defp fetch_from_backend_with_fallback(key) do
    case fetch_from_backend(key) do
      {:ok, value} ->
        store_in_cache(key, value)
        {:ok, value}

      {:error, _reason} ->
        fetch_from_env(key)
    end
  end

  defp fetch_from_env(key) do
    case System.get_env(key) do
      nil ->
        {:error, :not_found}

      value ->
        store_in_cache(key, value)
        {:ok, value}
    end
  end

  @doc """
  Fetches a secret by key name, raising if not found.

  Raises `RuntimeError` if the secret cannot be found in any backend.
  The error message never includes the secret value.
  """
  @spec get!(String.t(), keyword()) :: String.t()
  def get!(key, opts \\ []) do
    case get(key, opts) do
      {:ok, value} -> value
      {:error, _} -> raise "Secret not found: #{key}"
    end
  end

  @doc """
  Clears the cached value for `key` and re-fetches from the backend.

  Use this to support secret rotation without restarting the application.
  """
  @spec refresh(String.t()) :: {:ok, String.t()} | {:error, term()}
  def refresh(key) do
    Logger.info("secrets_refresh", key: key)
    evict_from_cache(key)
    get(key)
  end

  # ---------------------------------------------------------------------------
  # GenServer lifecycle
  # ---------------------------------------------------------------------------

  @doc false
  def start_link(opts \\ []) do
    GenServer.start_link(__MODULE__, opts, name: __MODULE__)
  end

  @impl true
  def init(_opts) do
    :ets.new(@table, [:named_table, :public, :set, read_concurrency: true])
    {:ok, %{}}
  end

  # ---------------------------------------------------------------------------
  # Cache helpers
  # ---------------------------------------------------------------------------

  defp fetch_from_cache(key) do
    ttl = cache_ttl()

    case :ets.lookup(@table, key) do
      [{^key, {:plaintext, value}, inserted_at}] ->
        check_cache_ttl(key, value, inserted_at, ttl)

      [{^key, encrypted, inserted_at}] ->
        check_encrypted_cache_ttl(key, encrypted, inserted_at, ttl)

      [] ->
        :miss
    end
  end

  defp check_cache_ttl(key, value, inserted_at, ttl) do
    age = System.system_time(:second) - inserted_at

    if age < ttl do
      {:ok, value}
    else
      :ets.delete(@table, key)
      :miss
    end
  end

  defp check_encrypted_cache_ttl(key, encrypted, inserted_at, ttl) do
    age = System.system_time(:second) - inserted_at

    if age < ttl do
      case decrypt_value(encrypted) do
        {:ok, value} -> {:ok, value}
        {:error, _} -> :miss
      end
    else
      :ets.delete(@table, key)
      :miss
    end
  end

  defp store_in_cache(key, value) do
    case encrypt_value(value) do
      {:ok, encrypted} ->
        now = System.system_time(:second)
        :ets.insert(@table, {key, encrypted, now})

      {:error, :no_encryption_key} ->
        # No encryption key configured — store with a plaintext marker.
        # This is acceptable in dev/test; production should always set ENCRYPTION_KEY.
        Logger.warning("secrets_cache_no_encryption_key key=#{key} storing_plaintext=true")
        now = System.system_time(:second)
        :ets.insert(@table, {key, {:plaintext, value}, now})

      {:error, reason} ->
        Logger.warning("secrets_cache_encrypt_failed key=#{key} reason=#{inspect(reason)}")
    end
  end

  defp evict_from_cache(key) do
    :ets.delete(@table, key)
  end

  # ---------------------------------------------------------------------------
  # Backend dispatch
  # ---------------------------------------------------------------------------

  defp fetch_from_backend(key) do
    backend = secrets_config(:backend, "env")

    case backend do
      "aws_secrets_manager" -> fetch_from_aws(key)
      "vault" -> fetch_from_vault(key)
      _ -> {:error, :env_backend}
    end
  end

  # ---------------------------------------------------------------------------
  # AWS Secrets Manager backend
  # ---------------------------------------------------------------------------

  defp fetch_from_aws(key) do
    region = secrets_config(:aws_region, "eu-west-1")
    prefix = secrets_config(:aws_secrets_prefix, "zeny/")
    secret_id = prefix <> key

    operation = %ExAws.Operation.JSON{
      http_method: :post,
      service: :secretsmanager,
      headers: [
        {"x-amz-target", "secretsmanager.GetSecretValue"},
        {"content-type", "application/x-amz-json-1.1"}
      ],
      path: "/",
      data: %{"SecretId" => secret_id},
      parser: &ExAws.Utils.identity/2
    }

    case ExAws.request(operation, region: region) do
      {:ok, %{"SecretString" => secret_string}} ->
        extract_aws_secret(key, secret_string)

      {:ok, _other} ->
        {:error, :no_secret_string}

      {:error, reason} ->
        Logger.warning("secrets_aws_fetch_failed key=#{key} reason=#{inspect(reason)}")
        {:error, reason}
    end
  rescue
    error ->
      Logger.warning("secrets_aws_fetch_error key=#{key} error=#{inspect(error)}")
      {:error, :aws_error}
  end

  defp extract_aws_secret(key, secret_string) do
    case Jason.decode(secret_string) do
      {:ok, map} when is_map(map) ->
        case Map.get(map, key) do
          nil -> {:ok, secret_string}
          value -> {:ok, to_string(value)}
        end

      _ ->
        {:ok, secret_string}
    end
  end

  # ---------------------------------------------------------------------------
  # HashiCorp Vault backend
  # ---------------------------------------------------------------------------

  defp fetch_from_vault(key) do
    vault_url = secrets_config(:vault_url)
    vault_token = secrets_config(:vault_token)
    vault_path = secrets_config(:vault_path, "secret/zeny")

    if is_nil(vault_url) or is_nil(vault_token) do
      Logger.warning("secrets_vault_not_configured key=#{key}")
      {:error, :vault_not_configured}
    else
      do_vault_request(key, vault_url, vault_token, vault_path)
    end
  rescue
    error ->
      Logger.warning("secrets_vault_fetch_error key=#{key} error=#{inspect(error)}")
      {:error, :vault_error}
  end

  defp do_vault_request(key, vault_url, vault_token, vault_path) do
    url = "#{vault_url}/v1/#{vault_path}/data/#{key}"

    request =
      Finch.build(
        :get,
        url,
        [
          {"x-vault-token", vault_token},
          {"content-type", "application/json"}
        ]
      )

    case Finch.request(request, Zeny.Finch) do
      {:ok, %Finch.Response{status: 200, body: body}} ->
        parse_vault_response(key, body)

      {:ok, %Finch.Response{status: 404}} ->
        {:error, :not_found}

      {:ok, %Finch.Response{status: status}} ->
        Logger.warning("secrets_vault_fetch_failed key=#{key} status=#{status}")
        {:error, {:vault_http_error, status}}

      {:error, reason} ->
        Logger.warning("secrets_vault_request_failed key=#{key} reason=#{inspect(reason)}")
        {:error, reason}
    end
  end

  defp parse_vault_response(key, body) do
    case Jason.decode(body) do
      {:ok, %{"data" => %{"data" => data}}} when is_map(data) ->
        extract_vault_value(key, data)

      _ ->
        {:error, :unexpected_vault_response}
    end
  end

  defp extract_vault_value(key, data) do
    case Map.get(data, key) do
      nil ->
        case Map.values(data) do
          [value | _] -> {:ok, to_string(value)}
          [] -> {:error, :not_found}
        end

      value ->
        {:ok, to_string(value)}
    end
  end

  # ---------------------------------------------------------------------------
  # Encryption helpers (AES-256-GCM)
  # ---------------------------------------------------------------------------

  defp encrypt_value(plaintext) when is_binary(plaintext) do
    case encryption_key() do
      {:ok, key} ->
        iv = :crypto.strong_rand_bytes(12)
        {ciphertext, tag} = :crypto.crypto_one_time_aead(:aes_256_gcm, key, iv, plaintext, "", true)
        {:ok, iv <> tag <> ciphertext}

      {:error, reason} ->
        {:error, reason}
    end
  end

  defp decrypt_value(<<iv::binary-12, tag::binary-16, ciphertext::binary>>) do
    case encryption_key() do
      {:ok, key} ->
        case :crypto.crypto_one_time_aead(:aes_256_gcm, key, iv, ciphertext, "", tag, false) do
          :error -> {:error, :decryption_failed}
          plaintext -> {:ok, plaintext}
        end

      {:error, reason} ->
        {:error, reason}
    end
  end

  defp decrypt_value(_), do: {:error, :invalid_ciphertext}

  defp encryption_key do
    case System.get_env("ENCRYPTION_KEY") do
      nil ->
        {:error, :no_encryption_key}

      b64 ->
        case Base.decode64(b64) do
          {:ok, key} when byte_size(key) == 32 -> {:ok, key}
          {:ok, key} -> {:ok, :crypto.hash(:sha256, key)}
          :error -> {:ok, :crypto.hash(:sha256, b64)}
        end
    end
  end

  # ---------------------------------------------------------------------------
  # Audit logging
  # ---------------------------------------------------------------------------

  defp log_access(key, nil) do
    Logger.info("secret_accessed", key: key)
  end

  defp log_access(key, caller) do
    Logger.info("secret_accessed", key: key, caller: caller)
  end

  # ---------------------------------------------------------------------------
  # Config helpers
  # ---------------------------------------------------------------------------

  defp secrets_config(key, default \\ nil) do
    :zeny
    |> Application.get_env(:secrets, [])
    |> Keyword.get(key, default)
  end

  defp cache_ttl do
    secrets_config(:cache_ttl_seconds, 300)
  end
end
