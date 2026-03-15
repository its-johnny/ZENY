defmodule Zeny.Accounts.SessionRevocationPropertyTest do
  use Zeny.DataCase, async: false
  use ExUnitProperties

  @moduledoc "Property-based tests for session revocation."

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

  defp device_info_gen do
    gen all device_type <- member_of(["mobile", "desktop", "tablet"]),
            device_name <- string(:alphanumeric, min_length: 3, max_length: 20) do
      %{device_type: device_type, device_name: device_name}
    end
  end

  # Property 14: Session revocation invalidates tokens
  # Validates: Requirements 37.4
  @tag :property
  property "revoking a session invalidates the associated refresh token" do
    check all email <- valid_email_gen(),
              username <- valid_username_gen(),
              password <- valid_password_gen(),
              device_info <- device_info_gen(),
              max_runs: 5 do
      {:ok, user} = Accounts.register_user(%{email: email, username: username, password: password})

      # Create a session and a refresh token with matching device info
      {:ok, session} = Accounts.create_session(user.id, device_info)

      string_device_info = %{
        "device_type" => device_info.device_type,
        "device_name" => device_info.device_name
      }

      {:ok, %{refresh_token: refresh_token}} =
        Tokens.generate_token_pair(user, string_device_info)

      # Verify the refresh token is valid before revocation
      assert {:ok, _record} = Tokens.verify_refresh_token(refresh_token)

      # Revoke the session
      assert {:ok, _result} = Accounts.revoke_session(session.id, user.id)

      # The refresh token must now be invalid
      assert {:error, :not_found} = Tokens.verify_refresh_token(refresh_token)
    end
  end
end
