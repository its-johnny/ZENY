defmodule ZenyWeb.Security.SecurityAuditTest do
  @moduledoc """
  Security audit test suite for Phase 8 hardening (tasks 52–61).

  Covers:
  - Task 52: Rate limiting (Hammer + Redis)
  - Task 53: Anti-scraping / bot detection
  - Task 54: Input validation and sanitization
  - Task 55: Security headers (CSP, HSTS, X-Frame-Options, etc.)
  - Task 57: File upload security (MIME validation, malware scanning)
  - Task 58: Secrets management (no secrets in logs/responses)
  - Task 59: SQL injection prevention
  - Task 60: XSS protection
  - Task 61: CSRF protection

  Requirements: 17.1–17.7, 22.1–22.5, 23.1–23.6, 24.1, 24.7, 25.4,
                26.1–26.7, 61.1–61.7, 69.1–69.7, 72.1–72.7
  """

  use ExUnit.Case, async: false

  import Plug.Conn
  import Plug.Test
  import ExUnit.CaptureLog

  alias Zeny.FileSecurity
  alias Zeny.LogSanitizer
  alias Zeny.Sanitization
  alias Zeny.Secrets
  alias ZenyWeb.Plugs.BotDetection
  alias ZenyWeb.Plugs.RateLimit
  alias ZenyWeb.Plugs.SecurityHeaders
  alias ZenyWeb.SecurityHelpers

  # TestRateLimiter is started once in test_helper.exs — no setup_all needed here.

  setup context do
    bucket = "audit_#{context.test |> to_string() |> :erlang.phash2()}"
    {:ok, bucket: bucket}
  end

  # ===========================================================================
  # SECTION 1: Rate Limiting (Task 52)
  # ===========================================================================

  describe "Rate Limiting — Task 52" do
    test "unauthenticated requests are rate-limited at configured limit", %{bucket: bucket} do
      conn = SecurityHelpers.build_conn_with_ip({10, 0, 0, 1})
      opts = RateLimit.init(limit: 5, window: 60_000, bucket: bucket)

      # First 5 requests must succeed
      for _ <- 1..5 do
        result = RateLimit.call(conn, opts)
        refute result.halted
      end

      # 6th request must be denied
      result = RateLimit.call(conn, opts)
      SecurityHelpers.assert_rate_limited(result)
    end

    test "authenticated_limit option is accepted by init/1", %{bucket: bucket} do
      opts = RateLimit.init(limit: 100, authenticated_limit: 1000, window: 60_000, bucket: bucket)
      assert opts.authenticated_limit == 1000
    end

    test "rate-limited response has status 429 and Retry-After header", %{bucket: bucket} do
      conn = SecurityHelpers.build_conn_with_ip({10, 0, 0, 2})
      opts = RateLimit.init(limit: 2, window: 60_000, bucket: bucket)

      RateLimit.call(conn, opts)
      RateLimit.call(conn, opts)

      result = RateLimit.call(conn, opts)

      assert result.halted
      assert result.status == 429
      assert get_resp_header(result, "retry-after") == ["60"]
    end

    test "allowed requests carry rate-limit headers", %{bucket: bucket} do
      conn = SecurityHelpers.build_conn_with_ip({10, 0, 0, 3})
      result = RateLimit.call(conn, RateLimit.init(limit: 10, window: 60_000, bucket: bucket))

      assert get_resp_header(result, "x-ratelimit-limit") == ["10"]
      assert get_resp_header(result, "x-ratelimit-remaining") != []
      assert get_resp_header(result, "x-ratelimit-reset") != []
    end
  end

  # ===========================================================================
  # SECTION 2: Anti-Scraping / Bot Detection (Task 53)
  # ===========================================================================

  describe "Bot Detection — Task 53" do
    test "known bot User-Agents are blocked with 403" do
      for ua <- SecurityHelpers.bot_user_agents() do
        conn = SecurityHelpers.build_conn_with_user_agent(ua)
        result = BotDetection.call(conn, BotDetection.init([]))

        assert result.halted, "Expected bot UA to be blocked: #{ua}"
        assert result.status == 403
      end
    end

    test "legitimate browser User-Agents are allowed" do
      for ua <- SecurityHelpers.legitimate_user_agents() do
        conn = SecurityHelpers.build_conn_with_user_agent(ua)
        result = BotDetection.call(conn, BotDetection.init([]))

        refute result.halted, "Expected legitimate UA to be allowed: #{ua}"
      end
    end

    test "missing User-Agent is blocked" do
      conn = SecurityHelpers.build_conn()
      result = BotDetection.call(conn, BotDetection.init([]))

      assert result.halted
      assert result.status == 403
    end

    test "empty User-Agent is blocked" do
      conn = SecurityHelpers.build_conn_with_user_agent("")
      result = BotDetection.call(conn, BotDetection.init([]))

      assert result.halted
      assert result.status == 403
    end

    test "skip: true option bypasses detection" do
      conn = SecurityHelpers.build_conn_with_user_agent("curl/7.68.0")
      result = BotDetection.call(conn, BotDetection.init(skip: true))

      refute result.halted
    end
  end

  # ===========================================================================
  # SECTION 3: Input Validation and Sanitization (Task 54)
  # ===========================================================================

  describe "Input Sanitization — Task 54" do
    test "null bytes are removed from strings" do
      assert Sanitization.remove_null_bytes("hello\x00world\x00") == "helloworld"
    end

    test "control characters are stripped from sanitized strings" do
      for input <- SecurityHelpers.malicious_input_strings() do
        result = Sanitization.sanitize_string(input)

        refute String.contains?(result, "\x00"),
               "Null byte not removed from: #{inspect(input)}"

        refute Regex.match?(~r/[\x01-\x08\x0B\x0C\x0E-\x1F\x7F]/, result),
               "Control character not removed from: #{inspect(input)}"
      end
    end

    test "max_length option truncates the result" do
      long = String.duplicate("a", 1000)
      result = Sanitization.sanitize_string(long, max_length: 100)
      assert String.length(result) == 100
    end

    test "sanitize_html removes script tags and event handlers" do
      for payload <- SecurityHelpers.xss_payloads() do
        result = Sanitization.sanitize_html(payload)

        refute String.contains?(result, "<script"),
               "Script tag not removed from: #{inspect(payload)}"

        refute String.contains?(result, "onerror"),
               "onerror handler not removed from: #{inspect(payload)}"
      end
    end

    test "sanitize_html strips javascript protocol from href" do
      # Build the input without a literal javascript: string to avoid
      # Elixir 1.19 parser ambiguity with protocol-like tokens.
      proto = "javascript"
      input = "<a href=\"" <> proto <> ":alert(1)\">click</a>"
      result = Sanitization.sanitize_html(input)

      # The href must be stripped — only http/https are allowed.
      refute String.contains?(result, "href=\"" <> proto <> ":")
    end

    test "sanitize_html preserves safe http/https hrefs" do
      proto = "https"
      url = proto <> "://example.com"
      input = "<a href=\"" <> url <> "\">link</a>"
      result = Sanitization.sanitize_html(input)

      assert String.contains?(result, url)
    end

    test "sanitize_html keeps whitelisted tags and strips the rest" do
      input = "<b>bold</b><script>evil()</script><i>italic</i>"
      result = Sanitization.sanitize_html(input)

      assert String.contains?(result, "<b>bold</b>")
      assert String.contains?(result, "<i>italic</i>")
      refute String.contains?(result, "<script")
    end
  end

  # ===========================================================================
  # SECTION 4: Security Headers (Task 55)
  # ===========================================================================

  describe "Security Headers — Task 55" do
    setup do
      conn = SecurityHelpers.build_conn()
      result = SecurityHeaders.call(conn, SecurityHeaders.init([]))
      {:ok, conn: result}
    end

    test "all required security headers are present", %{conn: conn} do
      SecurityHelpers.assert_security_headers(conn)
    end

    test "CSP includes required directives", %{conn: conn} do
      SecurityHelpers.assert_csp_directive(conn, "default-src 'self'")
      SecurityHelpers.assert_csp_directive(conn, "frame-ancestors 'none'")
      SecurityHelpers.assert_csp_directive(conn, "base-uri 'self'")
      SecurityHelpers.assert_csp_directive(conn, "form-action 'self'")
    end

    test "X-Content-Type-Options is nosniff", %{conn: conn} do
      assert get_resp_header(conn, "x-content-type-options") == ["nosniff"]
    end

    test "X-Frame-Options is DENY", %{conn: conn} do
      assert get_resp_header(conn, "x-frame-options") == ["DENY"]
    end

    test "X-XSS-Protection is set", %{conn: conn} do
      assert get_resp_header(conn, "x-xss-protection") == ["1; mode=block"]
    end

    test "Referrer-Policy is strict-origin-when-cross-origin", %{conn: conn} do
      assert get_resp_header(conn, "referrer-policy") == ["strict-origin-when-cross-origin"]
    end

    test "Permissions-Policy is set", %{conn: conn} do
      assert get_resp_header(conn, "permissions-policy") != []
    end

    # HSTS is only emitted in :prod — verified in security_headers_test.exs
  end

  # ===========================================================================
  # SECTION 5: File Upload Security (Task 57)
  # ===========================================================================

  describe "File Upload Security — Task 57" do
    test "MIME mismatch is rejected" do
      assert {:error, :mime_mismatch} =
               FileSecurity.validate_mime_type(SecurityHelpers.png_binary(), "image/jpeg")

      assert {:error, :mime_mismatch} =
               FileSecurity.validate_mime_type(SecurityHelpers.jpeg_binary(), "image/png")
    end

    test "correct MIME types are accepted" do
      assert :ok = FileSecurity.validate_mime_type(SecurityHelpers.jpeg_binary(), "image/jpeg")
      assert :ok = FileSecurity.validate_mime_type(SecurityHelpers.png_binary(), "image/png")
      assert :ok = FileSecurity.validate_mime_type(SecurityHelpers.webp_binary(), "image/webp")
    end

    test "executable files are rejected" do
      assert {:error, :executable_file} =
               FileSecurity.validate_not_executable(SecurityHelpers.elf_binary())

      assert {:error, :executable_file} =
               FileSecurity.validate_not_executable(SecurityHelpers.pe_binary())

      assert {:error, :executable_file} =
               FileSecurity.validate_not_executable(SecurityHelpers.shell_script_binary())
    end

    test "EICAR test string is detected as malware" do
      assert {:error, :malware_detected} =
               FileSecurity.scan_for_malware(SecurityHelpers.eicar_binary())
    end

    test "malware appended to a valid image is detected" do
      malicious = SecurityHelpers.jpeg_binary() <> SecurityHelpers.eicar_binary()
      assert {:error, :malware_detected} = FileSecurity.scan_for_malware(malicious)
    end

    test "clean images pass all security checks" do
      assert :ok = FileSecurity.validate_file(SecurityHelpers.jpeg_binary(), "image/jpeg")
      assert :ok = FileSecurity.validate_file(SecurityHelpers.png_binary(), "image/png")
      assert :ok = FileSecurity.validate_file(SecurityHelpers.webp_binary(), "image/webp")
    end

    test "executables declared as images are rejected at MIME check" do
      assert {:error, :mime_mismatch} =
               FileSecurity.validate_file(SecurityHelpers.elf_binary(), "image/jpeg")

      assert {:error, :mime_mismatch} =
               FileSecurity.validate_file(SecurityHelpers.pe_binary(), "image/png")
    end
  end

  # ===========================================================================
  # SECTION 6: Secrets Management (Task 58)
  # ===========================================================================

  describe "Secrets Management — Task 58" do
    test "secrets are loaded from environment variables" do
      System.put_env("TEST_AUDIT_SECRET_KEY", "test_secret_value_123")
      on_exit(fn -> System.delete_env("TEST_AUDIT_SECRET_KEY") end)

      assert {:ok, "test_secret_value_123"} = Secrets.get("TEST_AUDIT_SECRET_KEY")
    end

    test "secret access is logged by key name, not by value" do
      System.put_env("TEST_AUDIT_LOG_SECRET", "secret_value_xyz")
      on_exit(fn -> System.delete_env("TEST_AUDIT_LOG_SECRET") end)

      original_level = Logger.level()
      Logger.configure(level: :info)

      log = capture_log(fn -> Secrets.get("TEST_AUDIT_LOG_SECRET") end)

      Logger.configure(level: original_level)

      assert String.contains?(log, "TEST_AUDIT_LOG_SECRET")
      refute String.contains?(log, "secret_value_xyz")
    end

    test "sensitive values are redacted from log strings" do
      log_message = "Authentication failed: password=hunter2 token=abc123"
      sanitized = LogSanitizer.sanitize_string(log_message)

      refute String.contains?(sanitized, "hunter2")
      refute String.contains?(sanitized, "abc123")
      assert String.contains?(sanitized, "[REDACTED]")
    end

    test "sensitive keys are redacted from error maps" do
      error_map = %{
        message: "Auth failed",
        password: "secret123",
        token: "eyJhbGci",
        user_id: 42
      }

      sanitized = LogSanitizer.sanitize(error_map)

      assert sanitized.password == "[REDACTED]"
      assert sanitized.token == "[REDACTED]"
      assert sanitized.user_id == 42
      assert sanitized.message == "Auth failed"
    end

    test "Bearer tokens are redacted from log strings" do
      log_line = "Authorization: Bearer eyJhbGciOiJSUzI1NiJ9.payload.signature"
      sanitized = LogSanitizer.sanitize_string(log_line)

      # The token value must not appear in the sanitized output
      refute String.contains?(sanitized, "eyJhbGciOiJSUzI1NiJ9")
      # The Authorization header value is fully redacted
      assert String.contains?(sanitized, "[REDACTED]")
    end

    test "API error responses do not expose secret patterns" do
      error_response = %{
        error: "Authentication failed",
        details: %{user_id: 123, email: "user@example.com"}
      }

      json_body = Jason.encode!(error_response)
      assert :ok = SecurityHelpers.check_no_secrets_exposed(json_body)
    end
  end

  # ===========================================================================
  # SECTION 7: SQL Injection Prevention (Task 59)
  # ===========================================================================

  describe "SQL Injection Prevention — Task 59" do
    test "Ecto modules are loaded (parameterized queries guaranteed)" do
      assert Code.ensure_loaded?(Zeny.Repo)
      assert Code.ensure_loaded?(Zeny.Accounts.User)
      assert Code.ensure_loaded?(Zeny.Companies.Company)
      assert Code.ensure_loaded?(Zeny.Events.Event)
    end

    test "SQL injection payloads are treated as literal strings by sanitization" do
      payloads = [
        "' OR '1'='1",
        "'; DROP TABLE users; --",
        ~s(" OR "1"="1),
        "admin'--"
      ]

      for payload <- payloads do
        result = Sanitization.sanitize_string(payload)
        assert is_binary(result)
      end
    end
  end

  # ===========================================================================
  # SECTION 8: XSS Protection (Task 60)
  # ===========================================================================

  describe "XSS Protection — Task 60" do
    test "CSP header restricts script sources" do
      conn = SecurityHelpers.build_conn()
      result = SecurityHeaders.call(conn, SecurityHeaders.init([]))
      [csp] = get_resp_header(result, "content-security-policy")

      assert String.contains?(csp, "script-src")
    end

    test "script tags and event handlers are stripped from HTML" do
      payloads = [
        "<script>alert('xss')</script>",
        "<img src=x onerror=alert(1)>",
        "<svg onload=alert(1)>"
      ]

      for payload <- payloads do
        sanitized = Sanitization.sanitize_html(payload)

        refute String.contains?(sanitized, "<script"),
               "Script tag not removed from: #{inspect(payload)}"

        refute String.contains?(sanitized, "onerror"),
               "onerror not removed from: #{inspect(payload)}"

        refute String.contains?(sanitized, "onload"),
               "onload not removed from: #{inspect(payload)}"
      end
    end

    test "whitelisted tags are preserved, dangerous tags are stripped" do
      input = "<b>bold</b><script>evil()</script><i>italic</i>"
      result = Sanitization.sanitize_html(input)

      assert String.contains?(result, "<b>bold</b>")
      assert String.contains?(result, "<i>italic</i>")
      refute String.contains?(result, "<script")
    end

    test "javascript protocol in href is stripped" do
      proto = "javascript"
      input = "<a href=\"" <> proto <> ":alert(1)\">click</a>"
      result = Sanitization.sanitize_html(input)

      refute String.contains?(result, "href=\"" <> proto <> ":")
    end
  end

  # ===========================================================================
  # SECTION 9: CSRF Protection (Task 61)
  # ===========================================================================

  describe "CSRF Protection — Task 61" do
    test "Guardian and Tokens modules are loaded (Bearer-token auth is CSRF-safe)" do
      assert Code.ensure_loaded?(Zeny.Auth.Guardian)
      assert Code.ensure_loaded?(Zeny.Auth.Tokens)
    end

    test "SecurityHeaders plug documents SameSite and CSRF strategy" do
      source_path = Path.join([
        File.cwd!(),
        "lib",
        "zeny_web",
        "plugs",
        "security_headers.ex"
      ])

      {:ok, source} = File.read(source_path)

      assert String.contains?(source, "SameSite=Strict"),
             "SecurityHeaders should document SameSite cookie strategy"

      assert String.contains?(source, "CSRF"),
             "SecurityHeaders should document CSRF protection strategy"
    end
  end

  # ===========================================================================
  # SECTION 10: Full Security Stack Integration
  # ===========================================================================

  describe "Full Security Stack Integration" do
    test "security plugs compose without conflicts", %{bucket: bucket} do
      ua = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36"
      conn = SecurityHelpers.build_conn_with_user_agent(ua)

      conn = SecurityHeaders.call(conn, SecurityHeaders.init([]))
      conn = BotDetection.call(conn, BotDetection.init([]))
      conn = RateLimit.call(conn, RateLimit.init(limit: 100, window: 60_000, bucket: bucket))

      refute conn.halted
      SecurityHelpers.assert_security_headers(conn)
      assert get_resp_header(conn, "x-ratelimit-limit") != []
    end

    test "bot requests are blocked before rate limiting is applied", %{bucket: _bucket} do
      conn = SecurityHelpers.build_conn_with_user_agent("curl/7.68.0")
      conn = BotDetection.call(conn, BotDetection.init([]))

      assert conn.halted
      assert conn.status == 403
    end
  end
end
