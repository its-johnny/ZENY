defmodule Zeny.Auth.RefreshTokenPropertyTest do
  use Zeny.DataCase, async: false
  use ExUnitProperties

  @moduledoc "Property-based tests for the refresh token round-trip."

  alias Zeny.Accounts
  alias Zeny.Auth.Tokens

  # Generators

  defp valid_email_gen do
    gen all local <- string(:alphanumeric, min_length: 3, max_length: 20),
            domain <- string(:alphanumeric, min_length: 3, max_length: 10) do
      "#{local}@#{domain}.com"
    end
  end

  defp valid_username_gen do
    string(:alphanumeric, min_length: 3, max_length: 30)
  end

  defp valid_password_gen do
    gen all base <- string(:alphanumeric, min_length: 6, max_length: 20) do
      "A1" <> String.downcase(base)
    end
  end

  # Property 11: Token refresh round-trip
  # Validates: Requirements 3.1, 3.4
  @tag :property
  property "refresh issues new tokens and invalidates the old refresh token" do
    check all email <- valid_email_gen(),
              username <- valid_username_gen(),
              password <- valid_password_gen(),
              max_runs: 5 do
      {:ok, user} = Accounts.register_user(%{email: email, username: username, password: password})

      # Obtain an initial token pair
      {:ok, %{access_token: old_access, refresh_token: old_refresh}} =
        Tokens.generate_token_pair(user)

      # Perform the refresh
      assert {:ok, %{access_token: new_access, refresh_token: new_refresh}} =
               Accounts.refresh_tokens(old_refresh)

      # New tokens must be issued
      assert is_binary(new_access)
      assert is_binary(new_refresh)

      # New tokens must differ from the originals
      assert new_access != old_access
      assert new_refresh != old_refresh

      # Old refresh token must be invalidated (single-use)
      assert {:error, :invalid_token} = Accounts.refresh_tokens(old_refresh)

      # New refresh token must itself be valid (can be used once more)
      assert {:ok, _} = Accounts.refresh_tokens(new_refresh)
    end
  end
end
