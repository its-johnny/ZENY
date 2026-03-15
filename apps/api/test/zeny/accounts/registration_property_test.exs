defmodule Zeny.Accounts.RegistrationPropertyTest do
  use Zeny.DataCase, async: true
  use ExUnitProperties

  alias Zeny.Accounts
  alias Zeny.Accounts.User

  @moduledoc "Property-based tests for user registration."

  # These properties call register_user which runs bcrypt — give them more time
  @moduletag timeout: 300_000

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
      # Ensure uppercase, lowercase, and digit are present
      "A1" <> String.downcase(base)
    end
  end

  # Property 1: Registration creates account with hashed password
  # Validates: Requirements 1.1, 1.7
  @tag :property
  property "valid registration attrs produce a valid changeset with hashed password" do
    check all email <- valid_email_gen(),
              username <- valid_username_gen(),
              password <- valid_password_gen(),
              max_runs: 5 do
      attrs = %{email: email, username: username, password: password}
      changeset = User.registration_changeset(%User{}, attrs)

      assert changeset.valid?,
             "Expected valid changeset for #{inspect(attrs)}, got errors: #{inspect(changeset.errors)}"

      assert get_change(changeset, :password_hash) != nil
      refute get_change(changeset, :password)
    end
  end

  # Property 3: Uniqueness constraints are enforced
  # Validates: Requirements 1.3, 1.4
  @tag :property
  property "duplicate email is rejected" do
    check all email <- valid_email_gen(),
              username1 <- valid_username_gen(),
              username2 <- valid_username_gen(),
              username1 != username2,
              password <- valid_password_gen(),
              max_runs: 5 do
      {:ok, _} =
        Accounts.register_user(%{email: email, username: username1, password: password})

      assert {:error, changeset} =
               Accounts.register_user(%{email: email, username: username2, password: password})

      assert errors_on(changeset)[:email]
    end
  end

  @tag :property
  property "duplicate username is rejected" do
    check all email1 <- valid_email_gen(),
              email2 <- valid_email_gen(),
              email1 != email2,
              username <- valid_username_gen(),
              password <- valid_password_gen(),
              max_runs: 5 do
      {:ok, _} =
        Accounts.register_user(%{email: email1, username: username, password: password})

      assert {:error, changeset} =
               Accounts.register_user(%{email: email2, username: username, password: password})

      assert errors_on(changeset)[:username]
    end
  end
end
