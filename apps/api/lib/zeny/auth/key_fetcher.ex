defmodule Zeny.Auth.KeyFetcher do
  @moduledoc """
  Guardian secret fetcher that loads RSA keys for RS256 JWT signing.

  In production: reads JWT_PRIVATE_KEY and JWT_PUBLIC_KEY env vars (PEM format).
  In dev/test: loads a persisted key pair from `priv/keys/dev_jwt_private.pem`,
  generating and caching it on first use. Persisting the dev key pair means JWTs
  survive an API restart, so logged-in web/mobile sessions are not invalidated
  every time the server is restarted between a rehearsal and the live demo.
  """

  @behaviour Guardian.Token.Jwt.SecretFetcher

  use Agent

  require Logger

  @dev_key_relative_path ["keys", "dev_jwt_private.pem"]

  def start_link(_opts) do
    Agent.start_link(fn -> load_or_generate_key_pair() end, name: __MODULE__)
  end

  @impl Guardian.Token.Jwt.SecretFetcher
  def fetch_signing_secret(_module, _opts) do
    case System.get_env("JWT_PRIVATE_KEY") do
      nil -> {:ok, Agent.get(__MODULE__, & &1.private)}
      pem -> {:ok, JOSE.JWK.from_pem(pem)}
    end
  end

  @impl Guardian.Token.Jwt.SecretFetcher
  def fetch_verifying_secret(_module, _headers, _opts) do
    case System.get_env("JWT_PUBLIC_KEY") do
      nil -> {:ok, Agent.get(__MODULE__, & &1.public)}
      pem -> {:ok, JOSE.JWK.from_pem(pem)}
    end
  end

  # Loads the persisted dev/test key pair if present, otherwise generates one and
  # tries to persist it. Any filesystem issue falls back to an in-memory pair so
  # the auth system always boots.
  defp load_or_generate_key_pair do
    path = dev_key_path()

    case path && File.read(path) do
      {:ok, pem} ->
        private_jwk = JOSE.JWK.from_pem(pem)
        %{private: private_jwk, public: JOSE.JWK.to_public(private_jwk)}

      _ ->
        pair = generate_key_pair()
        maybe_persist_key_pair(path, pair.private)
        pair
    end
  rescue
    error ->
      Logger.warning("Could not load persisted JWT key pair, using in-memory: #{inspect(error)}")
      generate_key_pair()
  end

  defp generate_key_pair do
    private_jwk = JOSE.JWK.generate_key({:rsa, 2048})
    public_jwk = JOSE.JWK.to_public(private_jwk)
    %{private: private_jwk, public: public_jwk}
  end

  defp dev_key_path do
    case :code.priv_dir(:zeny) do
      {:error, _} -> nil
      priv_dir -> Path.join([priv_dir | @dev_key_relative_path])
    end
  end

  defp maybe_persist_key_pair(nil, _private_jwk), do: :ok

  defp maybe_persist_key_pair(path, private_jwk) do
    File.mkdir_p!(Path.dirname(path))
    {_kty, pem} = JOSE.JWK.to_pem(private_jwk)
    File.write!(path, pem)
    :ok
  rescue
    error ->
      Logger.warning("Could not persist dev JWT key pair: #{inspect(error)}")
      :ok
  end
end
