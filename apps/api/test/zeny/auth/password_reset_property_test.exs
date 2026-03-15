defmodule Zeny.Auth.PasswordResetPropertyTest do
  use Zeny.DataCase, async: false
  use ExUnitProperties

  @moduledoc """
  Property-based tests for the password reset flow.

  Property 13: Password reset invalidates sessions
  Validates: Requirements 4.5
  """

  alias Zeny.Accounts
  alias Zeny.Auth.PasswordReset
  alias Zeny.Auth.PasswordResetToken
  alias Zeny.Auth.Tokens
  alias Zeny.Repo

  # ---------------------------------------------------------------------------
  # Generators
  # ---------------------------------------------------------------------------

  defp valid_email_gen do
    gen all local <- string(:alphanumeric, min_length: 3, max_length: 20),
            domain <- string(:alphanumeric, min_length: 3, max_length: 10),
            suffix <- positive_integer() do
      "#{local}#{suffix}@#{domain}.com"
    end
  end

  defp valid_username_gen do
    gen all base <- string(:alphanumeric, min_length: 3, max_length: 20),
            suffix <- positive_integer() do
      "#{base}#{suffix}"
    end
  end

  defp valid_password_gen do
    gen all base <- string(:alphanumeric, min_length: 6, max_length: 20) do
      "A1" <> String.downcase(base)
    end
  end

  # ---------------------------------------------------------------------------
  # Property 13: Password reset invalidates all refresh tokens
  # ---------------------------------------------------------------------------

  # Bcrypt at cost 12 is intentionally slow (~200ms/hash). Each iteration does
  # one register_user hash, so we cap at 10 runs to stay well under the timeout
  # while still exercising the property across varied inputs.
  @tag :property
  @tag timeout: 120_000
  property "password reset invalidates all existing refresh tokens" do
    check all email <- valid_email_gen(),
              username <- valid_username_gen(),
              password <- valid_password_gen(),
              new_password <- valid_password_gen(),
              new_password != password,
              max_runs: 10 do
      {:ok, user} = Accounts.register_user(%{email: email, username: username, password: password})

      # Issue multiple refresh token pairs to simulate multiple active sessions
      {:ok, %{refresh_token: rt1}} = Tokens.generate_token_pair(user)
      {:ok, %{refresh_token: rt2}} = Tokens.generate_token_pair(user)

      # Both tokens should be valid before reset
      assert {:ok, _} = Tokens.verify_refresh_token(rt1)
      assert {:ok, _} = Tokens.verify_refresh_token(rt2)

      # Perform password reset
      {:ok, plain_token, _record} = issue_reset_token(user)
      assert {:ok, _updated_user} = PasswordReset.confirm_reset(plain_token, new_password)

      # All refresh tokens must be invalidated after reset
      assert {:error, _} = Tokens.verify_refresh_token(rt1)
      assert {:error, _} = Tokens.verify_refresh_token(rt2)
    end
  end

  # ---------------------------------------------------------------------------
  # Helper: directly insert a reset token bypassing rate limiting
  # ---------------------------------------------------------------------------

  defp issue_reset_token(user) do
    plain_token = :crypto.strong_rand_bytes(32) |> Base.url_encode64(padding: false)
    token_hash = :crypto.hash(:sha256, plain_token) |> Base.encode16(case: :lower)

    expires_at =
      DateTime.utc_now()
      |> DateTime.add(3600, :second)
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

    {:ok, plain_token, record}
  end
end
