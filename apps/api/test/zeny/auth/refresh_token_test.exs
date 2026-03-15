defmodule Zeny.Auth.RefreshTokenTest do
  use Zeny.DataCase, async: true

  @moduledoc "Unit tests for the refresh token flow."

  alias Zeny.Accounts
  alias Zeny.Auth.Tokens
  import Zeny.AccountsFixtures

  describe "refresh_tokens/2" do
    test "valid refresh token returns new token pair" do
      user = user_fixture()
      {:ok, %{refresh_token: refresh_token}} = Tokens.generate_token_pair(user)

      assert {:ok, %{access_token: new_access, refresh_token: new_refresh}} =
               Accounts.refresh_tokens(refresh_token)

      assert is_binary(new_access)
      assert is_binary(new_refresh)
    end

    test "new tokens are different from the original" do
      user = user_fixture()
      {:ok, %{access_token: old_access, refresh_token: old_refresh}} =
        Tokens.generate_token_pair(user)

      {:ok, %{access_token: new_access, refresh_token: new_refresh}} =
        Accounts.refresh_tokens(old_refresh)

      assert new_access != old_access
      assert new_refresh != old_refresh
    end

    test "old refresh token is invalidated after use" do
      user = user_fixture()
      {:ok, %{refresh_token: refresh_token}} = Tokens.generate_token_pair(user)

      {:ok, _} = Accounts.refresh_tokens(refresh_token)

      # Using the same token again must fail
      assert {:error, :invalid_token} = Accounts.refresh_tokens(refresh_token)
    end

    test "expired refresh token is rejected" do
      user = user_fixture()
      {:ok, %{refresh_token: token}} = Tokens.generate_token_pair(user)

      # Manually expire the stored record
      expired_at =
        DateTime.utc_now()
        |> DateTime.add(-1, :second)
        |> DateTime.truncate(:second)

      import Ecto.Query

      Zeny.Repo.update_all(
        from(rt in Zeny.Auth.RefreshToken, where: rt.user_id == ^user.id),
        set: [expires_at: expired_at]
      )

      assert {:error, :invalid_token} = Accounts.refresh_tokens(token)
    end

    test "completely invalid token string is rejected" do
      assert {:error, :invalid_token} = Accounts.refresh_tokens("not.a.valid.token")
    end

    test "random JWT-shaped but unsigned token is rejected" do
      assert {:error, :invalid_token} =
               Accounts.refresh_tokens(
                 "eyJhbGciOiJSUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiJmYWtlIn0.invalidsig"
               )
    end

    test "session last_active_at is updated after successful refresh" do
      user = user_fixture()
      {:ok, session} = Accounts.create_session(user.id)
      original_active_at = session.last_active_at

      # Small sleep so the timestamp differs
      Process.sleep(1_100)

      {:ok, %{refresh_token: refresh_token}} = Tokens.generate_token_pair(user)
      {:ok, _} = Accounts.refresh_tokens(refresh_token)

      [updated_session] = Accounts.list_sessions(user.id)
      assert DateTime.compare(updated_session.last_active_at, original_active_at) == :gt
    end
  end
end
