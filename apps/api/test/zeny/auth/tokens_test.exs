defmodule Zeny.Auth.TokensTest do
  use Zeny.DataCase, async: true

  alias Zeny.Auth.Guardian
  alias Zeny.Auth.Tokens

  import Zeny.AccountsFixtures

  describe "generate_access_token/1" do
    test "returns a valid JWT string" do
      user = user_fixture()
      assert {:ok, token, _claims} = Tokens.generate_access_token(user)
      assert is_binary(token)
    end

    test "token contains user id and email claims" do
      user = user_fixture()
      {:ok, token, _} = Tokens.generate_access_token(user)
      {:ok, claims} = Guardian.decode_and_verify(token)
      assert claims["sub"] == user.id
      assert claims["email"] == user.email
    end
  end

  describe "generate_token_pair/1" do
    test "returns access and refresh tokens" do
      user = user_fixture()
      assert {:ok, %{access_token: access, refresh_token: refresh}} =
               Tokens.generate_token_pair(user)

      assert is_binary(access)
      assert is_binary(refresh)
    end

    test "stores refresh token hash in database" do
      user = user_fixture()
      {:ok, %{refresh_token: refresh}} = Tokens.generate_token_pair(user)
      assert {:ok, _record} = Tokens.verify_refresh_token(refresh)
    end

    test "access and refresh tokens are different" do
      user = user_fixture()
      {:ok, %{access_token: access, refresh_token: refresh}} = Tokens.generate_token_pair(user)
      refute access == refresh
    end
  end

  describe "verify_access_token/1" do
    test "valid token returns user" do
      user = user_fixture()
      {:ok, token, _} = Tokens.generate_access_token(user)
      assert {:ok, verified_user, _claims} = Tokens.verify_access_token(token)
      assert verified_user.id == user.id
    end

    test "invalid token returns error" do
      assert {:error, _} = Tokens.verify_access_token("not.a.valid.token")
    end

    test "tampered token returns error" do
      user = user_fixture()
      {:ok, token, _} = Tokens.generate_access_token(user)
      tampered = token <> "tampered"
      assert {:error, _} = Tokens.verify_access_token(tampered)
    end
  end

  describe "verify_refresh_token/1" do
    test "valid refresh token returns record" do
      user = user_fixture()
      {:ok, %{refresh_token: refresh}} = Tokens.generate_token_pair(user)
      assert {:ok, record} = Tokens.verify_refresh_token(refresh)
      assert record.user_id == user.id
    end

    test "invalid refresh token returns error" do
      assert {:error, _} = Tokens.verify_refresh_token("invalid.token.here")
    end
  end

  describe "revoke_refresh_token/1" do
    test "revoked token is no longer valid" do
      user = user_fixture()
      {:ok, %{refresh_token: refresh}} = Tokens.generate_token_pair(user)
      {:ok, record} = Tokens.verify_refresh_token(refresh)
      {:ok, _} = Tokens.revoke_refresh_token(record)
      assert {:error, :not_found} = Tokens.verify_refresh_token(refresh)
    end
  end

  describe "revoke_all_refresh_tokens/1" do
    test "all tokens for user are revoked" do
      user = user_fixture()
      {:ok, %{refresh_token: r1}} = Tokens.generate_token_pair(user)
      {:ok, %{refresh_token: r2}} = Tokens.generate_token_pair(user)
      :ok = Tokens.revoke_all_refresh_tokens(user.id)
      assert {:error, :not_found} = Tokens.verify_refresh_token(r1)
      assert {:error, :not_found} = Tokens.verify_refresh_token(r2)
    end
  end
end
