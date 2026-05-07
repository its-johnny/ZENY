defmodule ZenyWeb.Resolvers.AuthResolverTest do
  @moduledoc """
  Unit tests for ZenyWeb.Resolvers.AuthResolver.

  Focuses on: auth guards, error string mapping, and auth payload shape.
  Business logic correctness is covered by context tests (auth/*, accounts/*).

  Requirements: 35.1, 35.2, 35.3
  """

  use Zeny.DataCase, async: true

  alias Zeny.Accounts
  alias ZenyWeb.Resolvers.AuthResolver

  defp create_user(overrides \\ %{}) do
    n = System.unique_integer([:positive])

    attrs =
      Map.merge(
        %{
          email: "user#{n}@example.com",
          username: "user#{n}",
          password: "Password1"
        },
        overrides
      )

    {:ok, user} = Accounts.register_user(attrs)
    user
  end

  defp auth_ctx(user), do: %{context: %{current_user: user}}

  # ---------------------------------------------------------------------------
  # login/3
  # ---------------------------------------------------------------------------

  describe "login/3" do
    test "returns auth payload with tokens and user on valid credentials" do
      n = System.unique_integer([:positive])
      email = "login#{n}@example.com"
      _user = create_user(%{email: email, password: "Password1"})

      assert {:ok, payload} =
               AuthResolver.login(nil, %{input: %{email: email, password: "Password1"}}, %{})

      assert is_binary(payload.access_token)
      assert is_binary(payload.refresh_token)
      assert is_map(payload.user)
      assert Map.has_key?(payload.user, :id)
    end

    test "auth payload user has company_roles and verified fields" do
      n = System.unique_integer([:positive])
      email = "login_enriched#{n}@example.com"
      _user = create_user(%{email: email, password: "Password1"})

      assert {:ok, payload} =
               AuthResolver.login(nil, %{input: %{email: email, password: "Password1"}}, %{})

      assert Map.has_key?(payload.user, :company_roles)
      assert Map.has_key?(payload.user, :verified)
      assert is_list(payload.user.company_roles)
    end

    test "returns invalid_credentials for wrong password" do
      user = create_user()

      assert {:error, "invalid_credentials"} =
               AuthResolver.login(nil, %{input: %{email: user.email, password: "WrongPass1"}}, %{})
    end

    test "returns invalid_credentials for non-existent email" do
      assert {:error, "invalid_credentials"} =
               AuthResolver.login(
                 nil,
                 %{input: %{email: "ghost_#{System.unique_integer()}@x.com", password: "Password1"}},
                 %{}
               )
    end
  end

  # ---------------------------------------------------------------------------
  # logout/3
  # ---------------------------------------------------------------------------

  describe "logout/3" do
    test "returns true when authenticated" do
      user = create_user()
      assert {:ok, true} = AuthResolver.logout(nil, %{}, auth_ctx(user))
    end

    test "returns unauthenticated when no user in context" do
      assert {:error, "unauthenticated"} = AuthResolver.logout(nil, %{}, %{})
    end
  end

  # ---------------------------------------------------------------------------
  # refresh_token/3
  # ---------------------------------------------------------------------------

  describe "refresh_token/3" do
    test "returns invalid_token for a garbage refresh token" do
      assert {:error, "invalid_token"} =
               AuthResolver.refresh_token(nil, %{refresh_token: "not-a-real-token"}, %{})
    end
  end

  # ---------------------------------------------------------------------------
  # request_password_reset/3
  # ---------------------------------------------------------------------------

  describe "request_password_reset/3" do
    test "returns true for a registered email (no enumeration)" do
      user = create_user()
      assert {:ok, true} = AuthResolver.request_password_reset(nil, %{email: user.email}, %{})
    end

    test "returns true even for an unregistered email" do
      assert {:ok, true} =
               AuthResolver.request_password_reset(
                 nil,
                 %{email: "nobody_#{System.unique_integer()}@x.com"},
                 %{}
               )
    end
  end

  # ---------------------------------------------------------------------------
  # reset_password/3
  # ---------------------------------------------------------------------------

  describe "reset_password/3" do
    test "returns error for an invalid reset token" do
      assert {:error, _} =
               AuthResolver.reset_password(
                 nil,
                 %{token: "bad-token", new_password: "NewPass1!"},
                 %{}
               )
    end
  end

  # ---------------------------------------------------------------------------
  # enable_two_factor/3
  # ---------------------------------------------------------------------------

  describe "enable_two_factor/3" do
    test "returns unauthenticated when no user in context" do
      assert {:error, "unauthenticated"} = AuthResolver.enable_two_factor(nil, %{}, %{})
    end

    test "returns 2FA setup payload when authenticated" do
      user = create_user()
      assert {:ok, setup} = AuthResolver.enable_two_factor(nil, %{}, auth_ctx(user))
      assert Map.has_key?(setup, :secret)
    end

  end

  # ---------------------------------------------------------------------------
  # verify_two_factor/3
  # ---------------------------------------------------------------------------

  describe "verify_two_factor/3" do
    test "returns unauthenticated when no user in context" do
      assert {:error, "unauthenticated"} =
               AuthResolver.verify_two_factor(nil, %{totp_code: "000000"}, %{})
    end

    test "returns invalid_totp_code for wrong code when 2FA setup exists" do
      user = create_user()
      {:ok, _setup} = Accounts.setup_two_factor(user)

      assert {:error, "invalid_totp_code"} =
               AuthResolver.verify_two_factor(nil, %{totp_code: "000000"}, auth_ctx(user))
    end
  end

  # ---------------------------------------------------------------------------
  # disable_two_factor/3
  # ---------------------------------------------------------------------------

  describe "disable_two_factor/3" do
    test "returns unauthenticated when no user in context" do
      assert {:error, "unauthenticated"} =
               AuthResolver.disable_two_factor(nil, %{current_password: "Password1"}, %{})
    end

    test "returns two_factor_not_enabled when 2FA is not set up" do
      user = create_user()

      assert {:error, "two_factor_not_enabled"} =
               AuthResolver.disable_two_factor(nil, %{current_password: "Password1"}, auth_ctx(user))
    end
  end

  # ---------------------------------------------------------------------------
  # verify_phone/3
  # ---------------------------------------------------------------------------

  describe "verify_phone/3" do
    test "returns unauthenticated when no user in context" do
      assert {:error, "unauthenticated"} =
               AuthResolver.verify_phone(nil, %{code: "123456"}, %{})
    end
  end
end
