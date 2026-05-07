defmodule ZenyWeb.Integration.GraphQLIntegrationTest do
  @moduledoc """
  Integration tests for the GraphQL HTTP endpoint.

  These tests exercise complete flows through the full stack:
  HTTP → plugs (BotDetection, RateLimit, GraphQLContext) →
  Absinthe schema → resolvers → context modules → database.

  Unlike resolver unit tests (which call resolver functions directly),
  these tests verify that Bearer token auth, middleware wiring, and
  resolver dispatch all cooperate end-to-end.

  Requirements: 50.1
  """

  use ZenyWeb.ConnCase, async: true

  @user_agent "ZenyIntegrationTest/1.0"

  # ---------------------------------------------------------------------------
  # Shared helpers
  # ---------------------------------------------------------------------------

  defp gql(conn, query, variables \\ %{}, token \\ nil) do
    conn =
      conn
      |> put_req_header("content-type", "application/json")
      |> put_req_header("user-agent", @user_agent)

    conn =
      if token, do: put_req_header(conn, "authorization", "Bearer #{token}"), else: conn

    resp = post(conn, "/graphql", Jason.encode!(%{query: query, variables: variables}))
    json_response(resp, 200)
  end

  defp at(result, keys) when is_list(keys), do: get_in(result, ["data" | keys])
  defp at(result, key), do: get_in(result, ["data", key])

  defp has_error?(result, substring) do
    case result["errors"] do
      nil -> false
      errs -> Enum.any?(errs, &String.contains?(&1["message"], substring))
    end
  end

  # Absinthe `node object` types return Relay global IDs (Base64 "Type:uuid").
  # Mutation args typed as plain :id expect raw UUIDs because there is no
  # ParseIDs middleware applied globally. Decode before passing to mutations.
  defp decode_relay_id(global_id) do
    {:ok, decoded} = Base.decode64(global_id)
    decoded |> String.split(":") |> List.last()
  end

  defp future_dt(offset_seconds \\ 3600) do
    DateTime.utc_now()
    |> DateTime.add(offset_seconds, :second)
    |> DateTime.to_iso8601()
  end

  defp register_user(conn) do
    n = System.unique_integer([:positive])
    email = "int#{n}@zeny.test"
    username = "usr#{n}"
    password = "Password1"

    result =
      gql(
        conn,
        """
        mutation Register($email: String!, $username: String!, $password: String!) {
          register(input: {email: $email, username: $username, password: $password}) {
            access_token
            refresh_token
            user { id email username }
          }
        }
        """,
        %{email: email, username: username, password: password}
      )

    payload = at(result, "register")

    %{
      user: payload["user"],
      access_token: payload["access_token"],
      refresh_token: payload["refresh_token"],
      email: email,
      password: password
    }
  end

  # ---------------------------------------------------------------------------
  # Auth flow
  # ---------------------------------------------------------------------------

  describe "auth flow" do
    test "complete register → login → me → refresh_token → logout", %{conn: conn} do
      # 1. Register — new user receives tokens immediately
      %{
        user: user,
        access_token: token,
        refresh_token: refresh_token,
        email: email
      } = register_user(conn)

      assert is_binary(token)
      assert is_binary(refresh_token)
      assert user["email"] == email

      # 2. Login with email/password
      login_result =
        gql(
          conn,
          """
          mutation Login($email: String!, $password: String!) {
            login(input: {email: $email, password: $password}) {
              access_token
              refresh_token
              user { id email }
            }
          }
          """,
          %{email: email, password: "Password1"}
        )

      login_payload = at(login_result, "login")
      assert is_binary(login_payload["access_token"])
      assert login_payload["user"]["email"] == email
      refute login_result["errors"]

      # 3. Access protected `me` query with Bearer token
      me_result = gql(conn, "{ me { id email username } }", %{}, token)
      assert at(me_result, "me") != nil
      assert at(me_result, ["me", "email"]) == email
      refute me_result["errors"]

      # 4. Exchange refresh token for a new token pair
      refresh_result =
        gql(
          conn,
          """
          mutation Refresh($token: String!) {
            refresh_token(refresh_token: $token) { access_token }
          }
          """,
          %{token: refresh_token}
        )

      new_token = at(refresh_result, ["refresh_token", "access_token"])
      assert is_binary(new_token)
      refute refresh_result["errors"]

      # 5. Logout revokes all refresh tokens for the session
      logout_result = gql(conn, "mutation { logout }", %{}, new_token)
      assert at(logout_result, "logout") == true
      refute logout_result["errors"]
    end

    test "login with wrong password returns error", %{conn: conn} do
      %{email: email} = register_user(conn)

      result =
        gql(
          conn,
          """
          mutation Login($email: String!, $password: String!) {
            login(input: {email: $email, password: $password}) {
              access_token
            }
          }
          """,
          %{email: email, password: "WrongPassword1"}
        )

      assert at(result, "login") == nil
      assert has_error?(result, "invalid_credentials")
    end

    test "login with non-existent email returns error", %{conn: conn} do
      result =
        gql(
          conn,
          """
          mutation Login($email: String!, $password: String!) {
            login(input: {email: $email, password: $password}) {
              access_token
            }
          }
          """,
          %{email: "nobody_#{System.unique_integer([:positive])}@zeny.test", password: "Password1"}
        )

      assert at(result, "login") == nil
      assert has_error?(result, "invalid_credentials")
    end

    test "me query without auth token returns null", %{conn: conn} do
      result = gql(conn, "{ me { id email } }")
      assert at(result, "me") == nil
    end

    test "refresh_token with invalid token returns error", %{conn: conn} do
      result =
        gql(
          conn,
          """
          mutation {
            refresh_token(refresh_token: "invalid.token.value") { access_token }
          }
          """
        )

      assert at(result, "refresh_token") == nil
      refute is_nil(result["errors"])
    end
  end

  # ---------------------------------------------------------------------------
  # Event management flow
  # ---------------------------------------------------------------------------

  describe "event management flow" do
    test "create company → create event → publish → query → archive", %{conn: conn} do
      %{access_token: token} = register_user(conn)
      n = System.unique_integer([:positive])

      # 1. Create company — authenticated user becomes COMPANY_ADMIN
      company_result =
        gql(
          conn,
          """
          mutation CreateCompany($input: CreateCompanyInput!) {
            create_company(input: $input) {
              company { id name }
              role
            }
          }
          """,
          %{
            input: %{
              name: "Company #{n}",
              contact_email: "co#{n}@zeny.test"
            }
          },
          token
        )

      company = at(company_result, ["create_company", "company"])
      assert company["name"] == "Company #{n}"
      assert at(company_result, ["create_company", "role"]) == "COMPANY_ADMIN"
      refute company_result["errors"]

      company_id = company["id"]

      # 2. Create event in draft state
      create_result =
        gql(
          conn,
          """
          mutation CreateEvent($companyId: ID!, $input: CreateEventInput!) {
            create_event(company_id: $companyId, input: $input) {
              id
              title
              visibility
            }
          }
          """,
          %{
            companyId: company_id,
            input: %{
              title: "Integration Event #{n}",
              description: "Test event from integration tests",
              start_date: future_dt(3600),
              end_date: future_dt(7200)
            }
          },
          token
        )

      event = at(create_result, "create_event")
      assert event["title"] == "Integration Event #{n}"
      assert event["visibility"] == "DRAFT"
      refute create_result["errors"]

      # Relay node IDs are Base64-encoded "Event:uuid" — decode to raw UUID
      # for mutation args that expect plain :id scalars (no ParseIDs middleware)
      event_id = decode_relay_id(event["id"])

      # 3. Publish event (draft → published)
      publish_result =
        gql(
          conn,
          """
          mutation PublishEvent($eventId: ID!) {
            publish_event(event_id: $eventId) {
              id
              visibility
            }
          }
          """,
          %{eventId: event_id},
          token
        )

      published = at(publish_result, "publish_event")
      assert published["visibility"] == "PUBLISHED"
      refute publish_result["errors"]

      # 4. Query event by ID — should be publicly visible now
      query_result =
        gql(
          conn,
          """
          query GetEvent($id: ID!) {
            event(id: $id) {
              id
              title
              visibility
            }
          }
          """,
          %{id: event_id}
        )

      queried = at(query_result, "event")
      assert queried["title"] == "Integration Event #{n}"
      assert queried["visibility"] == "PUBLISHED"
      refute query_result["errors"]

      # 5. Archive event (published → archived)
      archive_result =
        gql(
          conn,
          """
          mutation ArchiveEvent($eventId: ID!) {
            archive_event(event_id: $eventId) {
              id
              visibility
            }
          }
          """,
          %{eventId: event_id},
          token
        )

      archived = at(archive_result, "archive_event")
      assert archived["visibility"] == "ARCHIVED"
      refute archive_result["errors"]
    end

    test "create event without authentication returns unauthorized error", %{conn: conn} do
      result =
        gql(
          conn,
          """
          mutation {
            create_event(
              company_id: "00000000-0000-0000-0000-000000000001",
              input: {title: "Unauthorized", start_date: "2030-01-01T10:00:00Z", end_date: "2030-01-01T12:00:00Z"}
            ) {
              id
            }
          }
          """
        )

      assert at(result, "create_event") == nil
      assert has_error?(result, "unauthenticated")
    end

    test "publish event belonging to another company returns error", %{conn: conn} do
      # User A creates an event
      %{access_token: token_a} = register_user(conn)
      %{access_token: token_b} = register_user(conn)
      n = System.unique_integer([:positive])

      company_result =
        gql(
          conn,
          "mutation CreateCompany($input: CreateCompanyInput!) { create_company(input: $input) { company { id } } }",
          %{input: %{name: "Co #{n}", contact_email: "co#{n}@zeny.test"}},
          token_a
        )

      company_id = at(company_result, ["create_company", "company", "id"])

      create_result =
        gql(
          conn,
          "mutation CreateEvent($cid: ID!, $input: CreateEventInput!) { create_event(company_id: $cid, input: $input) { id } }",
          %{
            cid: company_id,
            input: %{title: "Private #{n}", start_date: future_dt(3600), end_date: future_dt(7200)}
          },
          token_a
        )

      event_relay_id = at(create_result, ["create_event", "id"])
      event_id = decode_relay_id(event_relay_id)

      # User B tries to publish user A's event — should be unauthorized
      result =
        gql(
          conn,
          "mutation PublishEvent($eid: ID!) { publish_event(event_id: $eid) { id } }",
          %{eid: event_id},
          token_b
        )

      assert at(result, "publish_event") == nil
      assert has_error?(result, "unauthorized")
    end
  end

  # ---------------------------------------------------------------------------
  # Company management flow
  # ---------------------------------------------------------------------------

  describe "company management flow" do
    test "create company → query → update → my_companies list", %{conn: conn} do
      %{access_token: token} = register_user(conn)
      n = System.unique_integer([:positive])

      # 1. Create company
      create_result =
        gql(
          conn,
          """
          mutation CreateCompany($input: CreateCompanyInput!) {
            create_company(input: $input) {
              company { id name contact_email }
              role
            }
          }
          """,
          %{input: %{name: "Evento Corp #{n}", contact_email: "corp#{n}@zeny.test"}},
          token
        )

      company = at(create_result, ["create_company", "company"])
      assert company["name"] == "Evento Corp #{n}"
      refute create_result["errors"]

      company_id = company["id"]

      # 2. Query single company by ID
      query_result =
        gql(
          conn,
          "query GetCompany($id: ID!) { company(id: $id) { id name contact_email } }",
          %{id: company_id},
          token
        )

      fetched = at(query_result, "company")
      assert fetched["id"] == company_id
      assert fetched["name"] == "Evento Corp #{n}"
      refute query_result["errors"]

      # 3. Update company name
      update_result =
        gql(
          conn,
          """
          mutation UpdateCompany($companyId: ID!, $input: UpdateCompanyInput!) {
            update_company(company_id: $companyId, input: $input) { id name }
          }
          """,
          %{companyId: company_id, input: %{name: "Updated Corp #{n}"}},
          token
        )

      updated = at(update_result, "update_company")
      assert updated["name"] == "Updated Corp #{n}"
      refute update_result["errors"]

      # 4. my_companies lists all companies the user belongs to
      list_result = gql(conn, "{ my_companies { id name } }", %{}, token)
      companies = at(list_result, "my_companies")
      assert is_list(companies)
      assert Enum.any?(companies, &(&1["id"] == company_id))
      refute list_result["errors"]
    end

    test "invite manager returns true for a valid email", %{conn: conn} do
      %{access_token: token_admin} = register_user(conn)
      %{email: manager_email} = register_user(conn)
      n = System.unique_integer([:positive])

      company_result =
        gql(
          conn,
          "mutation CreateCompany($input: CreateCompanyInput!) { create_company(input: $input) { company { id } } }",
          %{input: %{name: "Invite Co #{n}", contact_email: "inv#{n}@zeny.test"}},
          token_admin
        )

      company_id = at(company_result, ["create_company", "company", "id"])

      invite_result =
        gql(
          conn,
          """
          mutation InviteManager($input: InviteManagerInput!) {
            invite_manager(input: $input)
          }
          """,
          %{input: %{company_id: company_id, email: manager_email, role: "MANAGER"}},
          token_admin
        )

      assert at(invite_result, "invite_manager") == true
      refute invite_result["errors"]
    end

    test "non-admin cannot invite manager", %{conn: conn} do
      %{access_token: token_admin} = register_user(conn)
      %{access_token: token_other, email: other_email} = register_user(conn)
      n = System.unique_integer([:positive])

      company_result =
        gql(
          conn,
          "mutation CreateCompany($input: CreateCompanyInput!) { create_company(input: $input) { company { id } } }",
          %{input: %{name: "Restricted Co #{n}", contact_email: "res#{n}@zeny.test"}},
          token_admin
        )

      company_id = at(company_result, ["create_company", "company", "id"])

      result =
        gql(
          conn,
          "mutation InviteManager($input: InviteManagerInput!) { invite_manager(input: $input) }",
          %{input: %{company_id: company_id, email: other_email, role: "MANAGER"}},
          token_other
        )

      assert at(result, "invite_manager") == nil
      assert has_error?(result, "unauthorized")
    end
  end

  # ---------------------------------------------------------------------------
  # Error handling
  # ---------------------------------------------------------------------------

  describe "error handling" do
    test "query non-existent event returns null", %{conn: conn} do
      result =
        gql(
          conn,
          "query { event(id: \"00000000-0000-0000-0000-000000000000\") { id title } }"
        )

      assert at(result, "event") == nil
    end

    test "malformed GraphQL query returns errors array", %{conn: conn} do
      result = gql(conn, "{ this_is_not_a_valid_field_name }")
      assert is_list(result["errors"])
      refute Enum.empty?(result["errors"])
    end

    test "protected mutation without token returns unauthorized", %{conn: conn} do
      result =
        gql(
          conn,
          "mutation { create_company(input: {name: \"X\", contact_email: \"x@x.com\"}) { company { id } } }"
        )

      assert at(result, "create_company") == nil
      assert has_error?(result, "unauthenticated")
    end

    test "health query works without authentication", %{conn: conn} do
      result = gql(conn, "{ health }")
      assert at(result, "health") == "API is running"
      refute result["errors"]
    end
  end
end
