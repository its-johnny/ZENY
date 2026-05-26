defmodule ZenyWeb.Plugs.BotDetectionTest do
  @moduledoc """
  Unit tests for the ZenyWeb.Plugs.BotDetection plug.

  Requirements: 26.3
  """

  use ExUnit.Case, async: true

  import Plug.Conn
  import Plug.Test

  alias ZenyWeb.Plugs.BotDetection

  defp call_plug(conn) do
    BotDetection.call(conn, BotDetection.init([]))
  end

  # ---------------------------------------------------------------------------
  # 1. Missing User-Agent is blocked
  # ---------------------------------------------------------------------------

  test "missing User-Agent is blocked" do
    conn = conn(:get, "/")

    result = call_plug(conn)

    assert result.halted
    assert result.status == 403
  end

  # ---------------------------------------------------------------------------
  # 2. Empty User-Agent is blocked
  # ---------------------------------------------------------------------------

  test "empty User-Agent is blocked" do
    conn =
      conn(:get, "/")
      |> put_req_header("user-agent", "")

    result = call_plug(conn)

    assert result.halted
    assert result.status == 403
  end

  # ---------------------------------------------------------------------------
  # 3. Known bot User-Agents are blocked
  # ---------------------------------------------------------------------------

  test "curl User-Agent is blocked" do
    conn =
      conn(:get, "/")
      |> put_req_header("user-agent", "curl/7.68.0")

    result = call_plug(conn)

    assert result.halted
    assert result.status == 403
  end

  test "wget User-Agent is blocked" do
    conn =
      conn(:get, "/")
      |> put_req_header("user-agent", "Wget/1.20.3")

    result = call_plug(conn)

    assert result.halted
    assert result.status == 403
  end

  test "python-requests User-Agent is blocked" do
    conn =
      conn(:get, "/")
      |> put_req_header("user-agent", "python-requests/2.28.0")

    result = call_plug(conn)

    assert result.halted
    assert result.status == 403
  end

  test "Scrapy User-Agent is blocked" do
    conn =
      conn(:get, "/")
      |> put_req_header("user-agent", "Scrapy/2.7.0")

    result = call_plug(conn)

    assert result.halted
    assert result.status == 403
  end

  test "Go-http-client User-Agent is blocked" do
    conn =
      conn(:get, "/")
      |> put_req_header("user-agent", "Go-http-client/1.1")

    result = call_plug(conn)

    assert result.halted
    assert result.status == 403
  end

  test "Java/ User-Agent is blocked" do
    conn =
      conn(:get, "/")
      |> put_req_header("user-agent", "Java/11.0.2")

    result = call_plug(conn)

    assert result.halted
    assert result.status == 403
  end

  test "libwww-perl User-Agent is blocked" do
    conn =
      conn(:get, "/")
      |> put_req_header("user-agent", "libwww-perl/6.52")

    result = call_plug(conn)

    assert result.halted
    assert result.status == 403
  end

  test "HTTPie User-Agent is blocked" do
    conn =
      conn(:get, "/")
      |> put_req_header("user-agent", "HTTPie/3.2.1")

    result = call_plug(conn)

    assert result.halted
    assert result.status == 403
  end

  test "okhttp User-Agent is blocked" do
    conn =
      conn(:get, "/")
      |> put_req_header("user-agent", "okhttp/4.10.0")

    result = call_plug(conn)

    assert result.halted
    assert result.status == 403
  end

  test "okhttp User-Agent with X-ZENY-Client passes through" do
    conn =
      conn(:get, "/")
      |> put_req_header("user-agent", "okhttp/4.10.0")
      |> put_req_header("x-zeny-client", "ZENY-Mobile-Demo/1.0 (React Native)")

    result = call_plug(conn)

    refute result.halted
  end

  # ---------------------------------------------------------------------------
  # 4. Legitimate User-Agents pass through
  # ---------------------------------------------------------------------------

  test "legitimate browser User-Agent passes through" do
    conn =
      conn(:get, "/")
      |> put_req_header("user-agent", "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36")

    result = call_plug(conn)

    refute result.halted
  end

  test "mobile app User-Agent passes through" do
    conn =
      conn(:get, "/")
      |> put_req_header("user-agent", "ZENY/1.0 (iOS 16.0)")

    result = call_plug(conn)

    refute result.halted
  end

  # ---------------------------------------------------------------------------
  # 5. skip: true bypasses the plug
  # ---------------------------------------------------------------------------

  test "skip: true bypasses the plug even with a bot User-Agent" do
    conn =
      conn(:get, "/")
      |> put_req_header("user-agent", "curl/7.68.0")

    result = BotDetection.call(conn, BotDetection.init(skip: true))

    refute result.halted
  end

  # ---------------------------------------------------------------------------
  # 6. Case-insensitive matching
  # ---------------------------------------------------------------------------

  test "uppercase CURL User-Agent is blocked (case-insensitive)" do
    conn =
      conn(:get, "/")
      |> put_req_header("user-agent", "CURL/7.68.0")

    result = call_plug(conn)

    assert result.halted
    assert result.status == 403
  end
end
