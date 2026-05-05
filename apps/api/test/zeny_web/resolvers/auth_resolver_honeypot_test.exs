defmodule ZenyWeb.Resolvers.AuthResolverHoneypotTest do
  @moduledoc """
  Unit tests for the honeypot logic in ZenyWeb.Resolvers.AuthResolver.register/3.

  Requirements: 26.1, 26.2
  """

  use ExUnit.Case, async: true

  alias ZenyWeb.Resolvers.AuthResolver

  # ---------------------------------------------------------------------------
  # 1. Honeypot filled returns fake success
  # ---------------------------------------------------------------------------

  test "honeypot filled returns fake success with honeypot tokens" do
    input = %{
      email: "bot@example.com",
      username: "botuser",
      password: "Password1",
      website: "http://spam.example.com"
    }

    result = AuthResolver.register(nil, %{input: input}, %{})

    assert {:ok, payload} = result
    assert payload.access_token == "honeypot"
    assert payload.refresh_token == "honeypot"
  end

  # ---------------------------------------------------------------------------
  # 2. Honeypot filled does not create a real user
  # ---------------------------------------------------------------------------

  test "honeypot filled returns fake user with no company roles and unverified" do
    input = %{
      email: "bot@example.com",
      username: "botuser",
      password: "Password1",
      website: "http://spam.example.com"
    }

    {:ok, payload} = AuthResolver.register(nil, %{input: input}, %{})

    assert payload.user.company_roles == []
    assert payload.user.verified == false
  end

  # ---------------------------------------------------------------------------
  # 3. Honeypot filled returns user with correct email
  # ---------------------------------------------------------------------------

  test "honeypot filled returns fake user with the input email" do
    email = "bot_unique@example.com"

    input = %{
      email: email,
      username: "botuser",
      password: "Password1",
      website: "not empty"
    }

    {:ok, payload} = AuthResolver.register(nil, %{input: input}, %{})

    assert payload.user.email == email
  end

  # ---------------------------------------------------------------------------
  # 4. Honeypot empty string does not trigger
  # ---------------------------------------------------------------------------

  test "honeypot empty string does not trigger fake success" do
    input = %{
      email: "real@example.com",
      username: "realuser",
      password: "Password1",
      website: ""
    }

    result = AuthResolver.register(nil, %{input: input}, %{})

    # Should NOT be a honeypot response (will be an error since no DB)
    assert result != {:ok, %{access_token: "honeypot"}}
    # The result should be an error tuple (DB not available in unit test)
    assert match?({:error, _}, result)
  end

  # ---------------------------------------------------------------------------
  # 5. Honeypot absent does not trigger
  # ---------------------------------------------------------------------------

  test "honeypot absent does not trigger fake success" do
    input = %{
      email: "real@example.com",
      username: "realuser",
      password: "Password1"
    }

    result = AuthResolver.register(nil, %{input: input}, %{})

    # Should NOT be a honeypot response (will be an error since no DB)
    assert result != {:ok, %{access_token: "honeypot"}}
    # The result should be an error tuple (DB not available in unit test)
    assert match?({:error, _}, result)
  end
end
