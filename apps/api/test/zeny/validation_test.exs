defmodule Zeny.ValidationTest do
  use ExUnit.Case, async: true
  use ExUnitProperties

  alias Zeny.Validation

  # ===========================================================================
  # Unit tests — 54.6
  # Requirements: 61.5, 61.6, 61.7
  # ===========================================================================

  describe "validate_email/1" do
    test "accepts valid emails" do
      assert Validation.validate_email("user@example.com") == :ok
      assert Validation.validate_email("user+tag@sub.domain.co") == :ok
      assert Validation.validate_email("user.name@example.org") == :ok
    end

    test "rejects invalid emails" do
      assert {:error, _} = Validation.validate_email("notanemail")
      assert {:error, _} = Validation.validate_email("@nodomain")
      assert {:error, _} = Validation.validate_email("noatsign")
      assert {:error, _} = Validation.validate_email("user@")
      assert {:error, _} = Validation.validate_email("")
    end
  end

  describe "validate_phone/1" do
    test "accepts valid E.164 phones" do
      assert Validation.validate_phone("+34612345678") == :ok
      assert Validation.validate_phone("+1234567890") == :ok
      assert Validation.validate_phone("+447911123456") == :ok
    end

    test "rejects invalid phones" do
      assert {:error, _} = Validation.validate_phone("612345678")
      assert {:error, _} = Validation.validate_phone("+123")
      assert {:error, _} = Validation.validate_phone("not-a-phone")
      assert {:error, _} = Validation.validate_phone("")
    end
  end

  describe "validate_url/1" do
    test "accepts valid URLs" do
      assert Validation.validate_url("https://example.com") == :ok
      assert Validation.validate_url("http://sub.domain.org/path?q=1") == :ok
    end

    test "rejects invalid URLs" do
      assert {:error, _} = Validation.validate_url("ftp://example.com")
      assert {:error, _} = Validation.validate_url("not-a-url")
      assert {:error, _} = Validation.validate_url("example.com")
      assert {:error, _} = Validation.validate_url("")
    end
  end

  describe "validate_password_strength/1" do
    test "accepts strong passwords" do
      assert Validation.validate_password_strength("Password1") == :ok
      assert Validation.validate_password_strength("Str0ngPass!") == :ok
    end

    test "rejects password with no uppercase and no digit" do
      assert {:error, msgs} = Validation.validate_password_strength("password")
      assert "must contain at least one uppercase letter" in msgs
      assert "must contain at least one digit" in msgs
    end

    test "rejects password with no lowercase" do
      assert {:error, msgs} = Validation.validate_password_strength("PASSWORD1")
      assert "must contain at least one lowercase letter" in msgs
    end

    test "rejects password that is too short" do
      assert {:error, msgs} = Validation.validate_password_strength("Pass")
      assert "must be at least 8 characters" in msgs
    end
  end

  # ===========================================================================
  # Property tests — 54.5
  # Requirements: 61.5, 61.6, 69.3
  # ===========================================================================

  # ---------------------------------------------------------------------------
  # Property 16: Email format validation
  # Validates: Requirements 61.5
  # ---------------------------------------------------------------------------

  @tag :property
  test "Property 16: valid emails are accepted, strings without @ are rejected" do
    # Generator for valid-looking emails: local@domain.tld
    valid_email_gen =
      gen all(
            local <- string(:alphanumeric, min_length: 1, max_length: 20),
            domain <- string(:alphanumeric, min_length: 2, max_length: 15),
            tld <- string(:alphanumeric, min_length: 2, max_length: 5)
          ) do
        "#{local}@#{domain}.#{tld}"
      end

    # Generator for strings that definitely have no @
    no_at_gen =
      gen all(s <- string(:alphanumeric, min_length: 1, max_length: 30)) do
        s
      end

    check all(email <- valid_email_gen) do
      assert Validation.validate_email(email) == :ok,
             "Expected valid email #{inspect(email)} to be accepted"
    end

    check all(s <- no_at_gen) do
      assert {:error, _} = Validation.validate_email(s),
             "Expected string without @ #{inspect(s)} to be rejected"
    end
  end

  # ---------------------------------------------------------------------------
  # Property 17: Phone format validation
  # Validates: Requirements 61.6
  # ---------------------------------------------------------------------------

  @tag :property
  test "Property 17: valid E.164 phones are accepted, strings without + prefix are rejected" do
    # Generator for valid E.164 phones: + followed by 7–15 digits
    valid_phone_gen =
      gen all(
            digits <- string(?0..?9, min_length: 7, max_length: 15)
          ) do
        "+" <> digits
      end

    # Generator for strings that do NOT start with +
    no_plus_gen =
      gen all(
            digits <- string(?0..?9, min_length: 7, max_length: 15)
          ) do
        digits
      end

    check all(phone <- valid_phone_gen) do
      assert Validation.validate_phone(phone) == :ok,
             "Expected valid E.164 phone #{inspect(phone)} to be accepted"
    end

    check all(s <- no_plus_gen) do
      assert {:error, _} = Validation.validate_phone(s),
             "Expected phone without + #{inspect(s)} to be rejected"
    end
  end

  # ---------------------------------------------------------------------------
  # Property 20: Request body size limit
  # Validates: Requirements 69.3
  # ---------------------------------------------------------------------------

  @tag :property
  test "Property 20: RequestValidator rejects bodies larger than 10 MB" do
    import Plug.Test
    import Plug.Conn

    alias ZenyWeb.Plugs.RequestValidator

    max_size = 10 * 1024 * 1024

    # Generate sizes just above the limit (10MB + 1 to 10MB + 1024 bytes)
    over_limit_gen =
      gen all(extra <- integer(1..1024)) do
        max_size + extra
      end

    check all(size <- over_limit_gen) do
      # Build a conn with a raw_body of `size` bytes
      conn =
        conn(:post, "/graphql", "")
        |> put_req_header("content-type", "application/json")
        |> assign(:raw_body, :binary.copy("x", size))

      result = RequestValidator.call(conn, RequestValidator.init([]))

      assert result.halted,
             "Expected request with body size #{size} to be rejected (halted)"

      assert result.status == 413,
             "Expected 413 status for oversized body, got #{result.status}"
    end
  end
end
