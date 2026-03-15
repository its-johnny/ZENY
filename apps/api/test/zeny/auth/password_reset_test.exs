defmodule Zeny.Auth.PasswordResetTest do
  use Zeny.DataCase, async: true

  @moduledoc """
  Unit tests for the password reset flow.
  Requirements: 4.2, 4.4, 4.6
  """

  alias Zeny.Accounts
  alias Zeny.Auth.PasswordReset
  alias Zeny.Auth.PasswordResetToken
  alias Zeny.Auth.Tokens
  alias Zeny.Repo

  import Zeny.AccountsFixtures

  # ---------------------------------------------------------------------------
  # request_reset/1
  # ---------------------------------------------------------------------------

  describe "request_reset/1" do
    test "returns :ok for a known email" do
      user = user_fixture()
      assert :ok = PasswordReset.request_reset(user.email)
    end

    test "returns :ok for an unknown email (no enumeration)" do
      rand = :crypto.strong_rand_bytes(6) |> Base.encode16(case: :lower)
      assert :ok = PasswordReset.request_reset("nobody-#{rand}@example.com")
    end

    test "stores a hashed token in the database for a known user" do
      user = user_fixture()
      :ok = PasswordReset.request_reset(user.email)

      tokens = Repo.all(PasswordResetToken)
      assert length(tokens) == 1
      [token] = tokens
      assert token.user_id == user.id
      assert token.used_at == nil
      assert DateTime.compare(token.expires_at, DateTime.utc_now()) == :gt
    end

    test "does not store a token for an unknown email" do
      rand = :crypto.strong_rand_bytes(6) |> Base.encode16(case: :lower)
      :ok = PasswordReset.request_reset("ghost-#{rand}@example.com")
      assert Repo.all(PasswordResetToken) == []
    end

    test "token expires approximately 1 hour from now" do
      user = user_fixture()
      :ok = PasswordReset.request_reset(user.email)

      [token] = Repo.all(PasswordResetToken)
      diff = DateTime.diff(token.expires_at, DateTime.utc_now(), :second)
      assert diff >= 3590
      assert diff <= 3605
    end
  end

  # ---------------------------------------------------------------------------
  # confirm_reset/2
  # ---------------------------------------------------------------------------

  describe "confirm_reset/2" do
    test "valid token updates the password" do
      user = user_fixture()
      {plain_token, _record} = insert_reset_token(user)

      assert {:ok, updated} = PasswordReset.confirm_reset(plain_token, "NewPass1!")
      assert updated.id == user.id

      assert {:ok, _} = Accounts.authenticate_user(user.email, "NewPass1!")
    end

    test "valid token invalidates all refresh tokens" do
      user = user_fixture()
      {:ok, %{refresh_token: rt1}} = Tokens.generate_token_pair(user)
      {:ok, %{refresh_token: rt2}} = Tokens.generate_token_pair(user)

      {plain_token, _record} = insert_reset_token(user)
      assert {:ok, _} = PasswordReset.confirm_reset(plain_token, "NewPass1!")

      assert {:error, _} = Tokens.verify_refresh_token(rt1)
      assert {:error, _} = Tokens.verify_refresh_token(rt2)
    end

    test "valid token is marked as used after confirmation" do
      user = user_fixture()
      {plain_token, record} = insert_reset_token(user)

      assert {:ok, _} = PasswordReset.confirm_reset(plain_token, "NewPass1!")

      updated = Repo.get!(PasswordResetToken, record.id)
      assert updated.used_at != nil
    end

    test "returns error for invalid token" do
      assert {:error, :invalid_token} = PasswordReset.confirm_reset("bogus_token", "NewPass1!")
    end

    test "returns error for expired token" do
      user = user_fixture()
      {plain_token, _record} = insert_reset_token(user, expires_in: -1)

      assert {:error, :expired_token} = PasswordReset.confirm_reset(plain_token, "NewPass1!")
    end

    test "returns error when token has already been used" do
      user = user_fixture()
      {plain_token, _record} = insert_reset_token(user)

      assert {:ok, _} = PasswordReset.confirm_reset(plain_token, "NewPass1!")
      assert {:error, :already_used} = PasswordReset.confirm_reset(plain_token, "AnotherPass1!")
    end

    test "returns error for weak new password" do
      user = user_fixture()
      {plain_token, _record} = insert_reset_token(user)

      assert {:error, :invalid_password} = PasswordReset.confirm_reset(plain_token, "weak")
    end

    test "old password no longer works after reset" do
      user = user_fixture()
      {plain_token, _record} = insert_reset_token(user)

      assert {:ok, _} = PasswordReset.confirm_reset(plain_token, "NewPass1!")
      assert {:error, :invalid_credentials} = Accounts.authenticate_user(user.email, "Password1!")
    end
  end

  # ---------------------------------------------------------------------------
  # Rate limiting (Requirement 4.6)
  # ---------------------------------------------------------------------------

  describe "rate limiting" do
    test "allows up to 3 requests per hour" do
      user = user_fixture()

      assert :ok = PasswordReset.request_reset(user.email)
      assert :ok = PasswordReset.request_reset(user.email)
      assert :ok = PasswordReset.request_reset(user.email)
    end

    test "blocks the 4th request within the same window" do
      user = user_fixture()

      PasswordReset.request_reset(user.email)
      PasswordReset.request_reset(user.email)
      PasswordReset.request_reset(user.email)

      assert {:error, :rate_limited} = PasswordReset.request_reset(user.email)
    end
  end

  # ---------------------------------------------------------------------------
  # Helpers
  # ---------------------------------------------------------------------------

  defp insert_reset_token(user, opts \\ []) do
    expires_in = Keyword.get(opts, :expires_in, 3600)
    plain_token = :crypto.strong_rand_bytes(32) |> Base.url_encode64(padding: false)
    token_hash = :crypto.hash(:sha256, plain_token) |> Base.encode16(case: :lower)

    expires_at =
      DateTime.utc_now()
      |> DateTime.add(expires_in, :second)
      |> DateTime.truncate(:second)

    created_at = DateTime.utc_now() |> DateTime.truncate(:second)

    record =
      %PasswordResetToken{}
      |> PasswordResetToken.changeset(%{
        user_id: user.id,
        token_hash: token_hash,
        expires_at: expires_at,
        created_at: created_at
      })
      |> Repo.insert!()

    {plain_token, record}
  end
end
