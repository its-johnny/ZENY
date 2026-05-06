defmodule ZenyWeb.SecurityHelpers do
  @moduledoc """
  Helper functions shared across security audit tests.

  Provides utilities for building test connections with specific security
  characteristics, asserting on security headers, and simulating attack
  scenarios against the API's security plugs.

  Used by: test/zeny_web/security/security_audit_test.exs
  """

  import Plug.Conn
  import Plug.Test

  alias Zeny.Auth.Tokens

  # ---------------------------------------------------------------------------
  # Connection builders
  # ---------------------------------------------------------------------------

  @doc """
  Builds a basic test connection with a given method and path.
  """
  def build_conn(method \\ :get, path \\ "/") do
    conn(method, path)
    |> Map.put(:remote_ip, {127, 0, 0, 1})
  end

  @doc """
  Builds a connection with a specific remote IP address.
  """
  def build_conn_with_ip(ip_tuple, method \\ :get, path \\ "/") do
    conn(method, path)
    |> Map.put(:remote_ip, ip_tuple)
  end

  @doc """
  Builds a connection with a Bearer token in the Authorization header.
  """
  def build_conn_with_token(token, method \\ :get, path \\ "/") do
    conn(method, path)
    |> Map.put(:remote_ip, {127, 0, 0, 1})
    |> put_req_header("authorization", "Bearer #{token}")
  end

  @doc """
  Builds a connection with a specific User-Agent header.
  """
  def build_conn_with_user_agent(user_agent, method \\ :get, path \\ "/") do
    conn(method, path)
    |> Map.put(:remote_ip, {127, 0, 0, 1})
    |> put_req_header("user-agent", user_agent)
  end

  @doc """
  Builds a connection with a Content-Type header.
  """
  def build_conn_with_content_type(content_type, method \\ :post, path \\ "/graphql") do
    conn(method, path)
    |> Map.put(:remote_ip, {127, 0, 0, 1})
    |> put_req_header("content-type", content_type)
  end

  # ---------------------------------------------------------------------------
  # Security header assertions
  # ---------------------------------------------------------------------------

  @doc """
  Asserts that all required security headers are present on the connection.

  Returns :ok if all headers are present, raises ExUnit.AssertionError otherwise.
  """
  def assert_security_headers(conn) do
    required_headers = [
      {"content-security-policy", "CSP header"},
      {"x-content-type-options", "X-Content-Type-Options header"},
      {"x-frame-options", "X-Frame-Options header"},
      {"x-xss-protection", "X-XSS-Protection header"},
      {"referrer-policy", "Referrer-Policy header"}
    ]

    for {header, description} <- required_headers do
      values = get_resp_header(conn, header)

      if values == [] do
        raise ExUnit.AssertionError,
          message: "Expected #{description} to be present but it was missing"
      end
    end

    :ok
  end

  @doc """
  Asserts that the CSP header contains a specific directive.
  """
  def assert_csp_directive(conn, directive) do
    case get_resp_header(conn, "content-security-policy") do
      [] ->
        raise ExUnit.AssertionError,
          message: "Expected CSP header to be present but it was missing"

      [csp] ->
        unless String.contains?(csp, directive) do
          raise ExUnit.AssertionError,
            message: "Expected CSP to contain '#{directive}' but got: #{csp}"
        end
    end

    :ok
  end

  @doc """
  Asserts that the HSTS header has the correct max-age value.
  """
  def assert_hsts_header(conn, expected_max_age \\ 31_536_000) do
    case get_resp_header(conn, "strict-transport-security") do
      [] ->
        raise ExUnit.AssertionError,
          message: "Expected HSTS header to be present but it was missing"

      [hsts] ->
        unless String.contains?(hsts, "max-age=#{expected_max_age}") do
          raise ExUnit.AssertionError,
            message: "Expected HSTS max-age=#{expected_max_age} but got: #{hsts}"
        end
    end

    :ok
  end

  # ---------------------------------------------------------------------------
  # Rate limiting helpers
  # ---------------------------------------------------------------------------

  @doc """
  Exhausts a rate limit by making `count` requests through the given plug.
  Returns the list of connection results.
  """
  def exhaust_rate_limit(conn, plug_module, opts, count) do
    for _ <- 1..count do
      plug_module.call(conn, plug_module.init(opts))
    end
  end

  @doc """
  Asserts that a connection was rate-limited (429 status, halted, retry-after header).
  """
  def assert_rate_limited(conn) do
    unless conn.halted do
      raise ExUnit.AssertionError,
        message: "Expected connection to be halted (rate limited) but it was not"
    end

    unless conn.status == 429 do
      raise ExUnit.AssertionError,
        message: "Expected status 429 but got #{conn.status}"
    end

    retry_after = get_resp_header(conn, "retry-after")

    if retry_after == [] do
      raise ExUnit.AssertionError,
        message: "Expected Retry-After header to be present but it was missing"
    end

    :ok
  end

  @doc """
  Asserts that a connection was NOT rate-limited.
  """
  def assert_not_rate_limited(conn) do
    if conn.halted && conn.status == 429 do
      raise ExUnit.AssertionError,
        message: "Expected connection to NOT be rate limited but it was (429)"
    end

    :ok
  end

  # ---------------------------------------------------------------------------
  # Bot detection helpers
  # ---------------------------------------------------------------------------

  @doc """
  Returns a list of known bot/scraper User-Agent strings that should be blocked.
  """
  def bot_user_agents do
    [
      "curl/7.68.0",
      "Wget/1.20.3",
      "python-requests/2.28.0",
      "Scrapy/2.7.0",
      "Go-http-client/1.1",
      "Java/11.0.2",
      "libwww-perl/6.52",
      "HTTPie/3.2.1",
      "okhttp/4.10.0"
    ]
  end

  @doc """
  Returns a list of legitimate browser User-Agent strings that should be allowed.
  """
  def legitimate_user_agents do
    [
      "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
      "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Safari/605.1.15",
      "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1",
      "ZENY/1.0 (iOS 17.0; iPhone)",
      "ZENY/1.0 (Android 14; Pixel 8)"
    ]
  end

  # ---------------------------------------------------------------------------
  # File security helpers
  # ---------------------------------------------------------------------------

  @doc """
  Returns a valid JPEG binary (magic bytes only, not a real image).
  """
  def jpeg_binary, do: <<0xFF, 0xD8, 0xFF, 0xE0>> <> :binary.copy(<<0>>, 16)

  @doc """
  Returns a valid PNG binary (magic bytes only).
  """
  def png_binary, do: <<0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A>> <> :binary.copy(<<0>>, 16)

  @doc """
  Returns a valid WebP binary (magic bytes only).
  """
  def webp_binary, do: <<0x52, 0x49, 0x46, 0x46, 0x00, 0x00, 0x00, 0x00>> <> "WEBP"

  @doc """
  Returns an ELF executable binary (magic bytes).
  """
  def elf_binary, do: <<0x7F, 0x45, 0x4C, 0x46, 0x02, 0x01, 0x01, 0x00>> <> :binary.copy(<<0>>, 8)

  @doc """
  Returns a Windows PE executable binary (magic bytes).
  """
  def pe_binary, do: <<0x4D, 0x5A, 0x90, 0x00>> <> :binary.copy(<<0>>, 12)

  @doc """
  Returns a shell script binary.
  """
  def shell_script_binary, do: "#!/bin/bash\nrm -rf /\n"

  @doc """
  Returns the EICAR anti-malware test string.
  """
  def eicar_binary,
    do: "X5O!P%@AP[4\\PZX54(P^)7CC)7}$EICAR-STANDARD-ANTIVIRUS-TEST-FILE!$H+H*"

  # ---------------------------------------------------------------------------
  # Input sanitization helpers
  # ---------------------------------------------------------------------------

  @doc """
  Returns a list of strings containing control characters and null bytes
  that should be sanitized.
  """
  def malicious_input_strings do
    [
      "hello\x00world",
      "test\x01\x02\x03string",
      "\x00\x00\x00",
      "normal\x1Ftext",
      "data\x7Fhere",
      "input\x00with\x01multiple\x02control\x03chars"
    ]
  end

  @doc """
  Returns a list of XSS payload strings.
  """
  def xss_payloads do
    [
      "<script>alert('xss')</script>",
      "<img src=x onerror=alert(1)>",
      "javascript:alert(1)",
      "<svg onload=alert(1)>",
      "';alert('xss');//"
    ]
  end

  # ---------------------------------------------------------------------------
  # Secret exposure helpers
  # ---------------------------------------------------------------------------

  @doc """
  Returns a list of patterns that should never appear in API responses.
  These represent secret values that must be redacted.
  """
  def secret_patterns do
    [
      ~r/password["\s]*[:=]["\s]*[^\s"',}]+/i,
      ~r/secret["\s]*[:=]["\s]*[^\s"',}]+/i,
      ~r/api_key["\s]*[:=]["\s]*[^\s"',}]+/i,
      ~r/private_key["\s]*[:=]["\s]*[^\s"',}]+/i,
      ~r/-----BEGIN (RSA |EC )?PRIVATE KEY-----/,
      ~r/AKIA[0-9A-Z]{16}/
    ]
  end

  @doc """
  Checks whether a response body contains any secret patterns.
  Returns {:ok} if clean, {:error, pattern} if a secret pattern is found.
  """
  def check_no_secrets_exposed(body) when is_binary(body) do
    case Enum.find(secret_patterns(), fn pattern -> Regex.match?(pattern, body) end) do
      nil -> :ok
      pattern -> {:error, "Response body contains secret pattern: #{inspect(pattern)}"}
    end
  end

  def check_no_secrets_exposed(_), do: :ok

  # ---------------------------------------------------------------------------
  # Token generation helpers (requires DB)
  # ---------------------------------------------------------------------------

  @doc """
  Generates a valid access token for a user struct.
  Returns the token string or raises on error.
  """
  def generate_token_for(user) do
    {:ok, token, _claims} = Tokens.generate_access_token(user)
    token
  end
end
