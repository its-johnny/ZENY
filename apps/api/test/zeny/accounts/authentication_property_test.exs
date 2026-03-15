defmodule Zeny.Accounts.AuthenticationPropertyTest do
  use Zeny.DataCase, async: false
  use ExUnitProperties

  @moduledoc "Property-based tests for user authentication."

  alias Zeny.Accounts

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

  # Property 5: Valid credentials authenticate successfully
  # Validates: Requirements 2.1
  @tag :property
  property "valid credentials return the authenticated user" do
    check all email <- valid_email_gen(),
              username <- valid_username_gen(),
              password <- valid_password_gen(),
              max_runs: 5 do
      {:ok, _user} = Accounts.register_user(%{email: email, username: username, password: password})

      assert {:ok, authenticated_user} = Accounts.authenticate_user(email, password)
      assert authenticated_user.email == email
    end
  end

  # Property 6: Invalid credentials are rejected
  # Validates: Requirements 2.2
  @tag :property
  property "wrong password returns generic invalid_credentials error" do
    check all email <- valid_email_gen(),
              username <- valid_username_gen(),
              password <- valid_password_gen(),
              wrong_password <- valid_password_gen(),
              password != wrong_password,
              max_runs: 5 do
      {:ok, _user} = Accounts.register_user(%{email: email, username: username, password: password})

      assert {:error, :invalid_credentials} = Accounts.authenticate_user(email, wrong_password)
    end
  end

  @tag :property
  property "non-existent email returns generic invalid_credentials error" do
    check all email <- valid_email_gen(),
              password <- valid_password_gen(),
              max_runs: 5 do
      # Ensure user does not exist — use a unique suffix to avoid collisions
      unique_email = "nonexistent_#{System.unique_integer([:positive])}_#{email}"
      assert {:error, :invalid_credentials} = Accounts.authenticate_user(unique_email, password)
    end
  end
end
