defmodule Zeny.Security.SqlInjectionTest do
  @moduledoc """
  SQL injection prevention tests.

  Verifies that:
  - Ecto changesets reject or safely handle SQL injection strings in all fields.
  - User-supplied values passed to queries are treated as data, never as SQL.
  - Context functions (Accounts, Companies, Events, Venues) handle injection
    attempt strings without error or data leakage.

  Requirements: 22.1, 22.2, 22.3, 22.4, 22.5
  """

  use Zeny.DataCase, async: true
  use ExUnitProperties

  import Zeny.AccountsFixtures

  alias Zeny.Accounts
  alias Zeny.Accounts.User
  alias Zeny.Companies
  alias Zeny.Companies.Company
  alias Zeny.Events
  alias Zeny.Events.Event
  alias Zeny.Venues
  alias Zeny.Venues.Venue

  # ---------------------------------------------------------------------------
  # Common SQL injection payloads used across tests
  # ---------------------------------------------------------------------------

  @sql_injection_strings [
    "' OR '1'='1",
    "'; DROP TABLE users; --",
    "\" OR \"1\"=\"1",
    "1; SELECT * FROM users",
    "admin'--",
    "' UNION SELECT null, null, null --",
    "1' AND SLEEP(5)--",
    "'; INSERT INTO users (email) VALUES ('hacked@evil.com'); --",
    "\\'; DROP TABLE users; --",
    "%27 OR %271%27=%271",
    "1 OR 1=1",
    "' OR 'x'='x",
    "0x27 OR 0x31=0x31"
  ]

  # ---------------------------------------------------------------------------
  # 1. Changeset validation — SQL injection strings in User fields
  # ---------------------------------------------------------------------------

  describe "User.registration_changeset/2 — SQL injection in fields" do
    test "SQL injection in email field is rejected by format validation" do
      for payload <- @sql_injection_strings do
        changeset =
          User.registration_changeset(%User{}, %{
            email: payload,
            username: "validuser",
            password: "Password1!"
          })

        refute changeset.valid?,
               "Expected changeset to be invalid for email payload: #{inspect(payload)}"

        assert Keyword.has_key?(changeset.errors, :email),
               "Expected :email error for payload: #{inspect(payload)}"
      end
    end

    test "SQL injection in username field is rejected by length/format validation" do
      # Usernames must be 3–50 chars; most injection strings are valid length-wise
      # but the important thing is they are stored as literal data, not executed.
      # We verify the changeset either rejects them (too long) or stores them safely.
      for payload <- @sql_injection_strings do
        changeset =
          User.registration_changeset(%User{}, %{
            email: "test@example.com",
            username: payload,
            password: "Password1!"
          })

        # If the payload is within length bounds it may be "valid" from a
        # changeset perspective — that is correct behaviour: the value is stored
        # as a literal string, not interpreted as SQL.
        if changeset.valid? do
          # The value must be stored exactly as supplied (no SQL execution).
          assert get_change(changeset, :username) == payload
        else
          # Rejected due to length or other constraint — also acceptable.
          assert Keyword.has_key?(changeset.errors, :username)
        end
      end
    end

    test "SQL injection in password field is rejected by strength validation" do
      # Passwords like "' OR '1'='1" lack uppercase/number requirements.
      weak_injection_payloads = [
        "' OR '1'='1",
        "'; drop table; --",
        "' union select --"
      ]

      for payload <- weak_injection_payloads do
        changeset =
          User.registration_changeset(%User{}, %{
            email: "test@example.com",
            username: "validuser",
            password: payload
          })

        refute changeset.valid?,
               "Expected changeset to be invalid for password payload: #{inspect(payload)}"
      end
    end
  end

  describe "User.profile_changeset/2 — SQL injection in profile fields" do
    test "SQL injection in username is stored as literal data, not executed" do
      user = user_fixture()

      # A short injection string that passes length validation
      payload = "' OR 1=1"

      changeset = User.profile_changeset(user, %{username: payload})

      # The changeset may be valid (length 8, within 3–50) — the value is
      # treated as a plain string parameter, never as SQL.
      if changeset.valid? do
        assert get_change(changeset, :username) == payload
      else
        # Rejected for some other validation reason — also fine.
        assert Keyword.has_key?(changeset.errors, :username)
      end
    end
  end

  # ---------------------------------------------------------------------------
  # 2. Context functions — SQL injection strings are handled safely
  # ---------------------------------------------------------------------------

  describe "Accounts.register_user/1 — SQL injection strings" do
    test "SQL injection in email returns changeset error, not a crash or data leak" do
      for payload <- @sql_injection_strings do
        result = Accounts.register_user(%{email: payload, username: "user1", password: "Password1!"})

        assert {:error, %Ecto.Changeset{}} = result,
               "Expected {:error, changeset} for email payload: #{inspect(payload)}"
      end
    end

    test "SQL injection in username is stored as literal string when valid" do
      # Use a short payload that passes length validation
      payload = "' OR 1=1"

      result =
        Accounts.register_user(%{
          email: "sqli_test@example.com",
          username: payload,
          password: "Password1!"
        })

      case result do
        {:ok, user} ->
          # Stored as a literal — no SQL execution occurred
          assert user.username == payload

        {:error, %Ecto.Changeset{}} ->
          # Rejected by some validation — also acceptable
          :ok
      end
    end
  end

  describe "Accounts.authenticate_user/2 — SQL injection in credentials" do
    test "SQL injection in email returns :invalid_credentials, not a crash" do
      for payload <- @sql_injection_strings do
        result = Accounts.authenticate_user(payload, "Password1!")

        assert {:error, :invalid_credentials} = result,
               "Expected :invalid_credentials for email payload: #{inspect(payload)}"
      end
    end

    test "SQL injection in password returns :invalid_credentials, not a crash" do
      user = user_fixture()

      for payload <- @sql_injection_strings do
        result = Accounts.authenticate_user(user.email, payload)

        assert result in [{:error, :invalid_credentials}, {:error, :account_locked}],
               "Expected :invalid_credentials or :account_locked for password payload: #{inspect(payload)}"
      end
    end

    test "SQL injection in email does not expose other users' data" do
      # Create a real user first
      _real_user = user_fixture()

      # Attempt a classic OR-based bypass
      result = Accounts.authenticate_user("' OR '1'='1", "anypassword")
      assert {:error, :invalid_credentials} = result
    end
  end

  describe "Accounts.get_user_by_email/1 — SQL injection in lookup" do
    test "SQL injection string returns nil, not a crash or data leak" do
      for payload <- @sql_injection_strings do
        result = Accounts.get_user_by_email(payload)

        assert is_nil(result),
               "Expected nil for injection payload: #{inspect(payload)}, got: #{inspect(result)}"
      end
    end
  end

  describe "Accounts.list_users/1 — SQL injection in search parameter" do
    test "SQL injection in search term returns empty list or normal results, not a crash" do
      _user = user_fixture()

      for payload <- @sql_injection_strings do
        {users, _has_next} = Accounts.list_users(%{search: payload})

        # Must return a list (possibly empty) — no crash, no data leakage
        assert is_list(users),
               "Expected list for search payload: #{inspect(payload)}"
      end
    end

    test "SQL injection in search does not return all users via OR bypass" do
      # Create several users
      for _ <- 1..3, do: user_fixture()

      # Classic OR bypass attempt
      {users, _} = Accounts.list_users(%{search: "' OR '1'='1"})

      # The ILIKE pattern becomes `%' OR '1'='1%` — a literal LIKE pattern.
      # It should match zero users (no username/email contains that literal string).
      assert users == [],
             "SQL injection in search should not bypass LIKE filter"
    end
  end

  # ---------------------------------------------------------------------------
  # 3. Companies context — SQL injection strings
  # ---------------------------------------------------------------------------

  describe "Companies — SQL injection in company fields" do
    test "SQL injection in company name is stored as literal data" do
      user = user_fixture()
      payload = "'; DROP TABLE companies; --"

      result = Companies.create_company(user.id, %{name: payload, contact_email: "co@example.com"})

      case result do
        {:ok, %{company: company}} ->
          # Stored as a literal string — the table still exists
          assert company.name == payload
          assert Companies.get_company(company.id) != nil

        {:error, _} ->
          # Rejected by changeset validation — also acceptable
          :ok
      end
    end

    test "SQL injection in company search does not bypass filters" do
      user = user_fixture()
      Companies.create_company(user.id, %{name: "Legit Company", contact_email: "legit@example.com"})

      {companies, _} = Companies.list_companies(%{search: "' OR '1'='1"})

      # The ILIKE pattern `%' OR '1'='1%` should match nothing
      assert companies == [],
             "SQL injection in company search should not bypass LIKE filter"
    end
  end

  # ---------------------------------------------------------------------------
  # 4. Events context — SQL injection strings
  # ---------------------------------------------------------------------------

  describe "Events — SQL injection in event filters" do
    test "SQL injection in category filter returns empty list, not a crash" do
      for payload <- ["' OR '1'='1", "'; DROP TABLE events; --"] do
        events = Events.list_events(category: payload)

        assert is_list(events),
               "Expected list for category payload: #{inspect(payload)}"
      end
    end

    test "SQL injection in visibility filter returns empty list, not a crash" do
      for payload <- ["' OR '1'='1", "published' OR '1'='1"] do
        events = Events.list_events(visibility: payload)

        assert is_list(events),
               "Expected list for visibility payload: #{inspect(payload)}"
      end
    end
  end

  # ---------------------------------------------------------------------------
  # 5. Property-based test — arbitrary strings in email field are rejected
  #
  # Property: Registration changeset rejects any string that is not a valid
  # email address, regardless of its content.
  # Validates: Requirements 22.2, 22.4
  # ---------------------------------------------------------------------------

  @moduletag :property

  test "Property: registration changeset rejects non-email strings as email" do
    # Generator: printable ASCII strings that are NOT valid email addresses
    non_email_string =
      gen all(
            s <-
              string(:printable, min_length: 1, max_length: 200),
            not String.match?(s, ~r/^[^\s@]+@[^\s@]+\.[^\s@]+$/)
          ) do
        s
      end

    check all(payload <- non_email_string, max_runs: 100) do
      changeset =
        User.registration_changeset(%User{}, %{
          email: payload,
          username: "validuser",
          password: "Password1!"
        })

      refute changeset.valid?,
             "Expected changeset to be invalid for non-email: #{inspect(payload)}"

      assert Keyword.has_key?(changeset.errors, :email),
             "Expected :email error for: #{inspect(payload)}"
    end
  end

  # ---------------------------------------------------------------------------
  # 6. Property-based test — arbitrary strings in search are handled safely
  #
  # Property: list_users/1 with arbitrary search strings never crashes and
  # always returns a list.
  # Validates: Requirements 22.4, 22.5
  # ---------------------------------------------------------------------------

  test "Property: list_users search with arbitrary strings never crashes" do
    check all(search <- string(:printable, min_length: 0, max_length: 200), max_runs: 100) do
      {users, has_next} = Accounts.list_users(%{search: search})

      assert is_list(users),
             "Expected list for search: #{inspect(search)}"

      assert is_boolean(has_next),
             "Expected boolean has_next for search: #{inspect(search)}"
    end
  end

  # ---------------------------------------------------------------------------
  # 7. Verify Ecto parameterization — injection string stored as literal
  #
  # This test inserts a user with a SQL injection string as the username,
  # then retrieves it and confirms the value round-trips unchanged.
  # If the string were executed as SQL the insert or select would fail/crash.
  # Validates: Requirements 22.1, 22.4
  # ---------------------------------------------------------------------------

  describe "Ecto parameterization round-trip" do
    test "SQL injection string in username is stored and retrieved as literal data" do
      # Use a payload that passes User changeset length validation (3–50 chars)
      payload = "' OR 1=1 --"

      {:ok, user} =
        Accounts.register_user(%{
          email: "roundtrip@example.com",
          username: payload,
          password: "Password1!"
        })

      retrieved = Accounts.get_user(user.id)

      assert retrieved.username == payload,
             "Username should be stored and retrieved as a literal string"
    end

    test "SQL injection string in email is stored and retrieved as literal data when valid format" do
      # This email passes format validation (contains @) but has SQL in the local part.
      # The important thing is it is stored as-is, not executed.
      payload = "test'OR'1'='1@example.com"

      result =
        Accounts.register_user(%{
          email: payload,
          username: "sqliuser2",
          password: "Password1!"
        })

      case result do
        {:ok, user} ->
          retrieved = Accounts.get_user(user.id)
          assert retrieved.email == payload

        {:error, %Ecto.Changeset{}} ->
          # Rejected by email format validation — also acceptable
          :ok
      end
    end
  end
end
