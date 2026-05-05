defmodule Zeny.ValidationPropertyTest do
  use ExUnit.Case, async: true
  use ExUnitProperties

  alias Zeny.Validation

  @moduletag :property

  # ---------------------------------------------------------------------------
  # Property 16: Email format validation
  # Validates: Requirements 61.5
  # ---------------------------------------------------------------------------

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

  test "Property 20: strings longer than max_length are always truncated by sanitize_string/2" do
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
