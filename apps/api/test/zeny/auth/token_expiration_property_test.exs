defmodule Zeny.Auth.TokenExpirationPropertyTest do
  @moduledoc """
  Property 8: Token expiration is enforced.

  Validates Requirements 2.5 and 2.6:
  - Access tokens expire after 15 minutes
  - Refresh tokens expire after 7 days

  These tests verify that the expiration claims embedded in generated tokens
  match the expected TTLs, and that tokens with a past expiry are rejected
  by the verification layer.
  """

  use Zeny.DataCase, async: true
  use ExUnitProperties

  alias Zeny.Auth.Guardian
  alias Zeny.Auth.Tokens

  import Zeny.AccountsFixtures

  @access_ttl_seconds 15 * 60
  @refresh_ttl_seconds 7 * 24 * 60 * 60

  # Allow 5-second clock skew tolerance in assertions
  @tolerance_seconds 5

  # ---------------------------------------------------------------------------
  # Helpers
  # ---------------------------------------------------------------------------

  # Creates a fresh user with a globally unique email/username so that
  # repeated check-all iterations never collide on the unique constraint.
  # Uses :monotonic to guarantee uniqueness even under async test concurrency.
  defp unique_user do
    n = System.unique_integer([:positive, :monotonic])

    user_fixture(%{
      email: "prop_exp_#{n}@example.com",
      username: "prop_exp_#{n}"
    })
  end

  # ---------------------------------------------------------------------------
  # Property 8a: access token expiry is always ~15 minutes from issuance
  # ---------------------------------------------------------------------------

  describe "Property 8a: access token expiration (Requirement 2.5)" do
    property "exp claim is always 15 minutes after iat for any user" do
      check all(
              # Drive multiple runs; user uniqueness is handled by unique_user/0.
              _run <- StreamData.constant(:ok),
              max_runs: 20
            ) do
        user = unique_user()

        {:ok, token, _claims} = Tokens.generate_access_token(user)
        {:ok, claims} = Guardian.decode_and_verify(token)

        iat = claims["iat"]
        exp = claims["exp"]

        assert is_integer(iat), "iat claim must be an integer"
        assert is_integer(exp), "exp claim must be an integer"

        actual_ttl = exp - iat

        assert actual_ttl >= @access_ttl_seconds - @tolerance_seconds,
               "Access token TTL #{actual_ttl}s is less than expected #{@access_ttl_seconds}s"

        assert actual_ttl <= @access_ttl_seconds + @tolerance_seconds,
               "Access token TTL #{actual_ttl}s exceeds expected #{@access_ttl_seconds}s"
      end
    end

    property "access token typ claim is always 'access'" do
      check all(
              _run <- StreamData.constant(:ok),
              max_runs: 20
            ) do
        user = unique_user()

        {:ok, token, _claims} = Tokens.generate_access_token(user)
        {:ok, claims} = Guardian.decode_and_verify(token)

        assert claims["typ"] == "access",
               "Expected typ='access', got '#{claims["typ"]}'"
      end
    end
  end

  # ---------------------------------------------------------------------------
  # Property 8b: refresh token expiry is always ~7 days from issuance
  # ---------------------------------------------------------------------------

  describe "Property 8b: refresh token expiration (Requirement 2.6)" do
    property "exp claim is always 7 days after iat for any user" do
      check all(
              _run <- StreamData.constant(:ok),
              max_runs: 20
            ) do
        user = unique_user()

        {:ok, %{refresh_token: refresh_token}} = Tokens.generate_token_pair(user)
        {:ok, claims} = Guardian.decode_and_verify(refresh_token)

        iat = claims["iat"]
        exp = claims["exp"]

        assert is_integer(iat), "iat claim must be an integer"
        assert is_integer(exp), "exp claim must be an integer"

        actual_ttl = exp - iat

        assert actual_ttl >= @refresh_ttl_seconds - @tolerance_seconds,
               "Refresh token TTL #{actual_ttl}s is less than expected #{@refresh_ttl_seconds}s"

        assert actual_ttl <= @refresh_ttl_seconds + @tolerance_seconds,
               "Refresh token TTL #{actual_ttl}s exceeds expected #{@refresh_ttl_seconds}s"
      end
    end

    property "refresh token typ claim is always 'refresh'" do
      check all(
              _run <- StreamData.constant(:ok),
              max_runs: 20
            ) do
        user = unique_user()

        {:ok, %{refresh_token: refresh_token}} = Tokens.generate_token_pair(user)
        {:ok, claims} = Guardian.decode_and_verify(refresh_token)

        assert claims["typ"] == "refresh",
               "Expected typ='refresh', got '#{claims["typ"]}'"
      end
    end
  end

  # ---------------------------------------------------------------------------
  # Property 8c: access TTL is always strictly shorter than refresh TTL
  # ---------------------------------------------------------------------------

  describe "Property 8c: access TTL < refresh TTL invariant" do
    property "access token always expires before refresh token for the same user" do
      check all(
              _run <- StreamData.constant(:ok),
              max_runs: 20
            ) do
        user = unique_user()

        {:ok, access_token, _} = Tokens.generate_access_token(user)
        {:ok, %{refresh_token: refresh_token}} = Tokens.generate_token_pair(user)

        {:ok, access_claims} = Guardian.decode_and_verify(access_token)
        {:ok, refresh_claims} = Guardian.decode_and_verify(refresh_token)

        assert access_claims["exp"] < refresh_claims["exp"],
               "Access token must expire before refresh token"
      end
    end
  end

  # ---------------------------------------------------------------------------
  # Expired token rejection
  # A negative TTL produces exp < now, which Guardian treats as expired.
  # ---------------------------------------------------------------------------

  describe "expired token rejection" do
    @tag :property
    test "Guardian rejects a token whose exp is in the past" do
      user = unique_user()

      {:ok, expired_token, _claims} =
        Guardian.encode_and_sign(user, %{}, token_type: "access", ttl: {-1, :seconds})

      assert {:error, _reason} = Guardian.decode_and_verify(expired_token),
             "Expected Guardian to reject a token with exp in the past"
    end

    @tag :property
    test "verify_access_token/1 rejects a token whose exp is in the past" do
      user = unique_user()

      {:ok, expired_token, _claims} =
        Guardian.encode_and_sign(user, %{}, token_type: "access", ttl: {-1, :seconds})

      assert {:error, _reason} = Tokens.verify_access_token(expired_token),
             "Expected verify_access_token/1 to reject an expired token"
    end
  end
end
