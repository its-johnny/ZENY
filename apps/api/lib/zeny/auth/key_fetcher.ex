defmodule Zeny.Auth.KeyFetcher do
  @moduledoc """
  Guardian secret fetcher that loads RSA keys for RS256 JWT signing.

  In production: reads JWT_PRIVATE_KEY and JWT_PUBLIC_KEY env vars (PEM format).
  In dev/test: auto-generates a key pair on first use and caches it in memory.
  """

  @behaviour Guardian.Token.Jwt.SecretFetcher

  use Agent

  def start_link(_opts) do
    Agent.start_link(fn -> generate_key_pair() end, name: __MODULE__)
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

  defp generate_key_pair do
    private_jwk = JOSE.JWK.generate_key({:rsa, 2048})
    public_jwk = JOSE.JWK.to_public(private_jwk)
    %{private: private_jwk, public: public_jwk}
  end
end
