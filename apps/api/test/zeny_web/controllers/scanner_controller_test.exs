defmodule ZenyWeb.ScannerControllerTest do
  @moduledoc """
  Integration tests for the Scanner REST API.

  Covers SCANNER_BEHAVIOUR.md §11:
    POST /api/scanner/activate
    POST /api/scanner/verify
    POST /api/scanner/sync
    GET  /api/scanner/cache/refresh
  """

  use ZenyWeb.ConnCase, async: false

  import Zeny.TicketsFixtures

  alias Zeny.Tickets
  alias Zeny.Tickets.CacheCrypto

  setup %{conn: conn} do
    user = create_user()
    company = create_company_for(user)
    event = create_published_event(user, company)
    tt = create_ticket_type(user, event.id, %{price: 0})
    buyer = create_user()
    {:ok, order} = Tickets.purchase_tickets(buyer, event.id, [{tt.id, 1}])
    [ticket] = order.tickets
    {token, raw_token} = create_scanner_token(user, event.id)

    # Phoenix.ConnTest doesn't set a User-Agent. BotDetection rejects with
    # 403, so we add a realistic UA for every request in this module.
    conn = put_req_header(conn, "user-agent", "ZENY-Manager/1.0 (iPhone; iOS 18.0)")

    %{conn: conn, user: user, event: event, ticket: ticket, token: token, raw_token: raw_token}
  end

  describe "POST /api/scanner/activate" do
    test "returns encrypted cache for a valid token", %{
      conn: conn,
      raw_token: raw_token,
      event: event
    } do
      conn = post(conn, ~p"/api/scanner/activate", %{token: raw_token, deviceId: "device-1"})

      assert %{
               "encryptedCache" => envelope,
               "channelToken" => channel_token,
               "eventMeta" => meta
             } = json_response(conn, 200)

      assert is_binary(envelope)
      assert is_binary(channel_token)
      assert meta["eventId"] == event.id

      key = CacheCrypto.derive_cache_key(raw_token, CacheCrypto.master_key())
      assert {:ok, plaintext} = CacheCrypto.decrypt(envelope, key)
      assert {:ok, decoded} = Jason.decode(plaintext)
      assert decoded["eventId"] == event.id
      assert is_binary(decoded["pepper"])
      assert [%{"totpSecret" => totp_secret}] = decoded["entries"]
      assert is_binary(totp_secret)
      assert totp_secret != ""
    end

    test "rejects unknown token", %{conn: conn} do
      conn = post(conn, ~p"/api/scanner/activate", %{token: "BOGUS", deviceId: "d"})
      assert %{"error" => _} = json_response(conn, 401)
    end

    test "rejects revoked token", %{conn: conn, raw_token: raw_token, token: token, user: user} do
      {:ok, _} = Tickets.revoke_scanner_token(user, token.id)
      conn = post(conn, ~p"/api/scanner/activate", %{token: raw_token, deviceId: "d"})
      assert %{"error" => _} = json_response(conn, 401)
    end

    test "rejects token before valid_from", %{conn: conn, user: user, event: event} do
      future_from =
        DateTime.utc_now() |> DateTime.add(3600, :second) |> DateTime.truncate(:second)

      future_until =
        DateTime.utc_now() |> DateTime.add(7200, :second) |> DateTime.truncate(:second)

      {_token, raw_token} =
        create_scanner_token(user, event.id, %{
          valid_from: future_from,
          valid_until: future_until
        })

      conn = post(conn, ~p"/api/scanner/activate", %{token: raw_token, deviceId: "d"})
      assert %{"error" => "This token is not active yet"} = json_response(conn, 401)
    end

    test "rejects requests missing required fields", %{conn: conn} do
      conn = post(conn, ~p"/api/scanner/activate", %{})
      assert json_response(conn, 400)
    end
  end

  describe "POST /api/scanner/verify" do
    test "validates an active ticket", %{
      conn: conn,
      raw_token: raw_token,
      ticket: ticket,
      event: event
    } do
      payload = qr_payload(ticket, event)

      conn =
        conn
        |> put_req_header("x-scanner-token", raw_token)
        |> post(~p"/api/scanner/verify", %{qrPayload: payload})

      assert %{"result" => "valid", "ticket" => %{"id" => id}} = json_response(conn, 200)
      assert id == ticket.id
    end

    test "second scan returns already_used", %{
      conn: conn,
      raw_token: raw_token,
      ticket: ticket,
      event: event
    } do
      payload = qr_payload(ticket, event)

      _ =
        conn
        |> put_req_header("x-scanner-token", raw_token)
        |> post(~p"/api/scanner/verify", %{qrPayload: payload})

      conn2 =
        conn
        |> put_req_header("x-scanner-token", raw_token)
        |> post(~p"/api/scanner/verify", %{qrPayload: payload})

      assert %{"result" => "already_used"} = json_response(conn2, 200)
    end

    test "wrong TOTP is rejected without consuming the ticket", %{
      conn: conn,
      raw_token: raw_token,
      ticket: ticket,
      event: event
    } do
      payload = Jason.encode!(%{ticketId: ticket.id, eventId: event.id, totp: "000000"})

      conn =
        conn
        |> put_req_header("x-scanner-token", raw_token)
        |> post(~p"/api/scanner/verify", %{qrPayload: payload})

      assert %{"result" => "invalid"} = json_response(conn, 200)
      assert Tickets.get_ticket(ticket.id).status == "active"
    end

    test "stale TOTP is rejected without consuming the ticket", %{
      conn: conn,
      raw_token: raw_token,
      ticket: ticket,
      event: event
    } do
      payload = qr_payload(ticket, event, time_offset_seconds: -90)

      conn =
        conn
        |> put_req_header("x-scanner-token", raw_token)
        |> post(~p"/api/scanner/verify", %{qrPayload: payload})

      assert %{"result" => "invalid"} = json_response(conn, 200)
      assert Tickets.get_ticket(ticket.id).status == "active"
    end

    test "missing TOTP is rejected without consuming the ticket", %{
      conn: conn,
      raw_token: raw_token,
      ticket: ticket,
      event: event
    } do
      payload = Jason.encode!(%{ticketId: ticket.id, eventId: event.id})

      conn =
        conn
        |> put_req_header("x-scanner-token", raw_token)
        |> post(~p"/api/scanner/verify", %{qrPayload: payload})

      assert %{"result" => "invalid"} = json_response(conn, 200)
      assert Tickets.get_ticket(ticket.id).status == "active"
    end

    test "missing X-Scanner-Token header returns 401", %{conn: conn, ticket: ticket, event: event} do
      payload = qr_payload(ticket, event)
      conn = post(conn, ~p"/api/scanner/verify", %{qrPayload: payload})
      assert json_response(conn, 401)
    end

    test "invalid QR payload returns 400", %{conn: conn, raw_token: raw_token} do
      conn =
        conn
        |> put_req_header("x-scanner-token", raw_token)
        |> post(~p"/api/scanner/verify", %{qrPayload: "not-json"})

      assert json_response(conn, 400)
    end

    test "malformed UUID payload returns 400 instead of crashing", %{
      conn: conn,
      raw_token: raw_token,
      event: event
    } do
      payload = Jason.encode!(%{ticketId: "not-a-uuid", eventId: event.id, totp: "000000"})

      conn =
        conn
        |> put_req_header("x-scanner-token", raw_token)
        |> post(~p"/api/scanner/verify", %{qrPayload: payload})

      assert %{"error" => "Invalid QR payload"} = json_response(conn, 400)
    end
  end

  describe "POST /api/scanner/sync" do
    test "processes offline scans and reports per-scan results", %{
      conn: conn,
      raw_token: raw_token,
      ticket: ticket,
      event: event
    } do
      scans = [
        %{
          id: "local-1",
          ticketId: ticket.id,
          eventId: event.id,
          deviceId: "device-1",
          scannedAt: DateTime.utc_now() |> DateTime.to_iso8601(),
          result: "valid"
        }
      ]

      conn =
        conn
        |> put_req_header("x-scanner-token", raw_token)
        |> post(~p"/api/scanner/sync", %{scans: scans})

      assert %{"results" => [%{"id" => "local-1", "result" => result}]} = json_response(conn, 200)
      assert result in ["valid", "conflict"]
    end
  end

  describe "GET /api/scanner/cache/refresh" do
    test "returns an encrypted refreshed cache", %{conn: conn, raw_token: raw_token} do
      conn =
        conn
        |> put_req_header("x-scanner-token", raw_token)
        |> get(~p"/api/scanner/cache/refresh")

      assert %{"encryptedCache" => envelope} = json_response(conn, 200)
      assert is_binary(envelope)

      key = CacheCrypto.derive_cache_key(raw_token, CacheCrypto.master_key())
      assert {:ok, _} = CacheCrypto.decrypt(envelope, key)
    end

    test "returns 401 without scanner token", %{conn: conn} do
      conn = get(conn, ~p"/api/scanner/cache/refresh")
      assert json_response(conn, 401)
    end
  end

  defp qr_payload(ticket, event, opts \\ []) do
    time = System.os_time(:second) + Keyword.get(opts, :time_offset_seconds, 0)
    secret = Base.decode32!(ticket.totp_secret_encrypted, padding: false)
    totp = NimbleTOTP.verification_code(secret, time: time)

    Jason.encode!(%{ticketId: ticket.id, eventId: event.id, totp: totp})
  end
end
