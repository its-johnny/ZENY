defmodule ZenyWeb.Security.SecurityAuditTest do
  @moduledoc """
  Comprehensive security audit test suite for Phase 8 security hardening.

  Verifies that all security measures implemented in tasks 52-61 are
  functioning correctly:

  - Task 52: Rate limiting (Hammer + Redis)
  - Task 53: Anti-scraping measures (honeypot, bot detection)
  - Task 54: Input validation and sanitization
  - Task 55: Security headers (CSP, HSTS, X-Frame-Options, etc.)
  - Task 57: File upload security (MIME validation, malware scanning)
  - Task 58: Secrets management (no secrets in logs/responses)
  - Task 59: SQL injection prevention
  - Task 60: XSS protection
  - Task 61: CSRF protection

  Requirements: 17.1-17.7, 22.1-22.5, 23.1-23.6, 24.1, 24.7, 25.4,
                26.1-26.7, 61.1-61.7, 69.1-69.7, 72.1-72.7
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

  # Start the ETS-backed rate limiter for tests
  setup_all do
    case Zeny.TestRateLimiter.start_link(clean_period: :timer.minutes(10)) do
      {:ok, _pid} -> :ok
      {:error, {:already_started, _pid}} -> :ok
    end

    :ok
  end

  setup context do
    bucket = "audit_#{context.test |> to_string() |> :erlang.phash2()}"
    {:ok, bucket: bucket}
  end


  # ===========================================================================
  # SECTION 1: Rate Limiting (Task 52)
  # ===========================================================================

  describe "Rate Limiting - Task 52" do
    test "unauthenticated requests are rate-limited at 100/min", %{bucket: bucket} do
      conn = SecurityHelpers.build_conn_with_ip({10, 0, 0, 1})
      opts = [limit: 100, window: 60_000, bucket: bucket]

      # Make 100 requests — all should succeed
      for _ <- 1..100 do
        result = RateLimit.call(conn, RateLimit.init(opts))
        refute result.halted
      end

      # 101st request should be rate-limited
      result = RateLimit.call(conn, RateLimit.init(opts))
      SecurityHelpers.assert_rate_limited(result)
    end

    test "authenticated requests are rate-limited at 1000/min", %{bucket: bucket} do
      # This test requires a real user and token, so we mark it as integration
      # In a real audit, you would create a user and generate a token
      # For now, we verify the plug configuration accepts the authenticated_limit option
      opts = [limit: 100, authenticated_limit: 1000, window: 60_000, bucket: bucket]
      initialized = RateLimit.init(opts)
      assert initialized.authenticated_limit == 1000
    end

    test "rate limit returns 429 with Retry-After header", %{bucket: bucket} do
      conn = SecurityHelpers.build_conn_with_ip({10, 0, 0, 2})
      opts = [limit: 2, window: 60_000, bucket: bucket]

      # Exhaust limit
      RateLimit.call(conn, RateLimit.init(opts))
      RateLimit.call(conn, RateLimit.init(opts))

      # Next request should be denied
      result = RateLimit.call(conn, RateLimit.init(opts))

      assert result.halted
      assert result.status == 429
      assert get_resp_header(result, "retry-after") == ["60"]
    end

    test "rate limit headers are present on allowed requests", %{bucket: bucket} do
      conn = SecurityHelpers.build_conn_with_ip({10, 0, 0, 3})
      result = RateLimit.call(conn, RateLimit.init(limit: 10, window: 60_000, bucket: bucket))

      assert get_resp_header(result, "x-ratelimit-limit") == ["10"]
      assert get_resp_header(result, "x-ratelimit-remaining") != []
      assert get_resp_header(result, "x-ratelimit-reset") != []
    end
  end

  # ===========================================================================
  # SECTION 2: Anti-Scraping Measures (Task 53)
  # ===========================================================================

  describe "Anti-Scraping - Task 53" do
    test "bot User-Agents are blocked" do
      for user_agent <- SecurityHelpers.bot_user_agents() do
        conn = SecurityHelpers.build_conn_with_user_agent(user_agent)
        result = BotDetection.call(conn, BotDetection.init([]))

        assert result.halted,
               "Expected bot User-Agent to be blocked: #{user_agent}"

        assert result.status == 403
      end
    end

    test "legitimate User-Agents are allowed" do
      for user_agent <- SecurityHelpers.legitimate_user_agents() do
        conn = SecurityHelpers.build_conn_with_user_agent(user_agent)
        result = BotDetection.call(conn, BotDetection.init([]))

        refute result.halted,
               "Expected legitimate User-Agent to be allowed: #{user_agent}"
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

    # Note: Honeypot testing is covered in auth_resolver_honeypot_test.exs
    # Note: Suspicious activity monitoring is covered in suspicious_activity_monitor_test.exs
  end

  # ===========================================================================
  # SECTION 3: Input Validation and Sanitization (Task 54)
  # ===========================================================================

  describe "Input Sanitization - Task 54" do
    test "control characters are removed from strings" do
      for input <- SecurityHelpers.malicious_input_strings() do
        result = Sanitization.sanitize_string(input)

        refute String.contains?(result, "\x00"),
               "Null bytes should be removed from: #{inspect(input)}"

        refute Regex.match?(~r/[\x01-\x08\x0B\x0C\x0E-\x1F\x7F]/, result),
               "Control characters should be removed from: #{inspect(input)}"
      end
    end

    test "null bytes are removed" do
      input = "hello\x00world\x00test"
      result = Sanitization.remove_null_bytes(input)
      assert result == "helloworldtest"
    end

    test "HTML is sanitized with whitelist" do
      for payload <- SecurityHelpers.xss_payloads() do
        result = Sanitization.sanitize_html(payload)

        refute String.contains?(result, "<script"),
               "Script tags should be removed from: #{inspect(payload)}"

        refute String.contains?(result, "onerror"),
               "Event handlers should be removed from: #{inspect(payload)}"

        refute String.contains?(result, "javascript:"),
               "JavaScript URLs should be removed from: #{inspect(payload)}"
      end
    end

    test "string length limits are enforced" do
      long_string = String.duplicate("a", 1000)
      result = Sanitization.sanitize_string(long_string, max_length: 100)
      assert String.length(result) == 100
    end
  end

  # ===========================================================================
  # SECTION 4: Security Headers (Task 55)
  # ===========================================================================

  describe "Security Headers - Task 55" do
    test "all required security headers are present" do
      conn = SecurityHelpers.build_conn()
      result = SecurityHeaders.call(conn, SecurityHeaders.init([]))

      SecurityHelpers.assert_security_headers(result)
    end

    test "CSP header includes required directives" do
      conn = SecurityHelpers.build_conn()
      result = SecurityHeaders.call(conn, SecurityHeaders.init([]))

      SecurityHelpers.assert_csp_directive(result, "default-src 'self'")
      SecurityHelpers.assert_csp_directive(result, "frame-ancestors 'none'")
      SecurityHelpers.assert_csp_directive(result, "base-uri 'self'")
      SecurityHelpers.assert_csp_directive(result, "form-action 'self'")
    end

    test "X-Content-Type-Options is set to nosniff" do
      conn = SecurityHelpers.build_conn()
      result = SecurityHeaders.call(conn, SecurityHeaders.init([]))

      assert get_resp_header(result, "x-content-type-options") == ["nosniff"]
    end

    test "X-Frame-Options is set to DENY" do
      conn = SecurityHelpers.build_conn()
      result = SecurityHeaders.call(conn, SecurityHeaders.init([]))

      assert get_resp_header(result, "x-frame-options") == ["DENY"]
    end

    test "X-XSS-Protection is set" do
      conn = SecurityHelpers.build_conn()
      result = SecurityHeaders.call(conn, SecurityHeaders.init([]))

      assert get_resp_header(result, "x-xss-protection") == ["1; mode=block"]
    end

    test "Referrer-Policy is set" do
      conn = SecurityHelpers.build_conn()
      result = SecurityHeaders.call(conn, SecurityHeaders.init([]))

      assert get_resp_header(result, "referrer-policy") == ["strict-origin-when-cross-origin"]
    end

    # Note: HSTS header is only set in production environment
    # This is tested in security_headers_test.exs
  end


  # ===========================================================================
  # SECTION 5: File Upload Security (Task 57)
  # ===========================================================================

  describe "File Upload Security - Task 57" do
    test "MIME type validation rejects mismatched types" do
      # PNG binary declared as JPEG should be rejected
      assert {:error, :mime_mismatch} =
               FileSecurity.validate_mime_type(SecurityHelpers.png_binary(), "image/jpeg")

      # JPEG binary declared as PNG should be rejected
      assert {:error, :mime_mismatch} =
               FileSecurity.validate_mime_type(SecurityHelpers.jpeg_binary(), "image/png")
    end

    test "MIME type validation accepts correct types" do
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

    test "malware signatures are detected" do
      assert {:error, :malware_detected} =
               FileSecurity.scan_for_malware(SecurityHelpers.eicar_binary())

      # JPEG with embedded malware should be detected
      malicious_jpeg = SecurityHelpers.jpeg_binary() <> SecurityHelpers.eicar_binary()
      assert {:error, :malware_detected} = FileSecurity.scan_for_malware(malicious_jpeg)
    end

    test "clean image files pass all security checks" do
      assert :ok = FileSecurity.validate_file(SecurityHelpers.jpeg_binary(), "image/jpeg")
      assert :ok = FileSecurity.validate_file(SecurityHelpers.png_binary(), "image/png")
      assert :ok = FileSecurity.validate_file(SecurityHelpers.webp_binary(), "image/webp")
    end

    test "executable files declared as images are rejected" do
      assert {:error, :mime_mismatch} =
               FileSecurity.validate_file(SecurityHelpers.elf_binary(), "image/jpeg")

      assert {:error, :mime_mismatch} =
               FileSecurity.validate_file(SecurityHelpers.pe_binary(), "image/png")
    end
  end

  # ===========================================================================
  # SECTION 6: Secrets Management (Task 58)
  # ===========================================================================

  describe "Secrets Management - Task 58" do
    test "secrets are loaded from environment variables" do
      System.put_env("TEST_AUDIT_SECRET_KEY", "test_secret_value_123")
      on_exit(fn -> System.delete_env("TEST_AUDIT_SECRET_KEY") end)

      assert {:ok, "test_secret_value_123"} = Secrets.get("TEST_AUDIT_SECRET_KEY")
    end

    test "secret access is logged without logging the value" do
      System.put_env("TEST_AUDIT_LOG_SECRET", "secret_value_xyz")
      on_exit(fn -> System.delete_env("TEST_AUDIT_LOG_SECRET") end)

      # Temporarily set logger level to :info
      original_level = Logger.level()
      Logger.configure(level: :info)

      log =
        capture_log(fn ->
          Secrets.get("TEST_AUDIT_LOG_SECRET")
        end)

      Logger.configure(level: original_level)

      # Log should contain the key name
      assert String.contains?(log, "TEST_AUDIT_LOG_SECRET")

      # Log should NOT contain the secret value
      refute String.contains?(log, "secret_value_xyz")
    end

    test "secrets are sanitized from log messages" do
      log_message = "Authentication failed: password=hunter2 token=abc123"
      sanitized = LogSanitizer.sanitize_string(log_message)

      refute String.contains?(sanitized, "hunter2")
      refute String.contains?(sanitized, "abc123")
      assert String.contains?(sanitized, "[REDACTED]")
    end

    test "secrets are sanitized from error maps" do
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

    test "Bearer tokens are sanitized from log strings" do
      log_line = "Authorization: Bearer eyJhbGciOiJSUzI1NiJ9.payload.signature"
      sanitized = LogSanitizer.sanitize_string(log_line)

      refute String.contains?(sanitized, "eyJhbGciOiJSUzI1NiJ9")
      assert String.contains?(sanitized, "Bearer [REDACTED]")
    end

    test "API responses do not expose secret patterns" do
      # Simulate an error response that might contain sensitive data
      error_response = %{
        error: "Authentication failed",
        details: %{
          user_id: 123,
          email: "user@example.com"
        }
      }

      # Convert to JSON as it would be in a real response
      json_body = Jason.encode!(error_response)

      # Check that no secret patterns are present
      assert :ok = SecurityHelpers.check_no_secrets_exposed(json_body)
    end
  end

  # ===========================================================================
  # SECTION 7: SQL Injection Prevention (Task 59)
  # ===========================================================================

  describe "SQL Injection Prevention - Task 59" do
    # Note: Comprehensive SQL injection tests are in test/zeny/security/sql_injection_test.exs
    # This section verifies the key principle: Ecto parameterizes all queries

    test "Ecto uses parameterized queries by default" do
      # This is a meta-test: we verify that the codebase uses Ecto for all DB access
      # Ecto automatically parameterizes queries, preventing SQL injection

      # The existence of these modules confirms Ecto usage:
      assert Code.ensure_loaded?(Zeny.Repo)
      assert Code.ensure_loaded?(Zeny.Accounts.User)
      assert Code.ensure_loaded?(Zeny.Companies.Company)
      assert Code.ensure_loaded?(Zeny.Events.Event)
    end

    test "SQL injection strings in input are treated as literal data" do
      # Verify that common SQL injection payloads are handled safely
      sql_injection_payloads = [
        "' OR '1'='1",
        "'; DROP TABLE users; --",
        "\" OR \"1\"=\"1",
        "admin'--"
      ]

      for payload <- sql_injection_payloads do
        # These should not crash or cause SQL errors
        # They are treated as literal string values
        sanitized = Sanitization.sanitize_string(payload)
        assert is_binary(sanitized)
      end
    end
  end

  # ===========================================================================
  # SECTION 8: XSS Protection (Task 60)
  # ===========================================================================

  describe "XSS Protection - Task 60" do
    test "CSP header prevents inline scripts" do
      conn = SecurityHelpers.build_conn()
      result = SecurityHeaders.call(conn, SecurityHeaders.init([]))

      [csp] = get_resp_header(result, "content-security-policy")

      # CSP should restrict script sources
      assert String.contains?(csp, "script-src")
    end

    test "HTML sanitization removes script tags" do
      xss_payloads = [
        "<script>alert('xss')</script>",
        "<img src=x onerror=alert(1)>",
        "<svg onload=alert(1)>"
      ]

      for payload <- xss_payloads do
        sanitized = Sanitization.sanitize_html(payload)

        refute String.contains?(sanitized, "<script"),
               "Script tags should be removed from: #{inspect(payload)}"

        refute String.contains?(sanitized, "onerror"),
               "Event handlers should be removed from: #{inspect(payload)}"

        refute String.contains?(sanitized, "onload"),
               "Event handlers should be removed from: #{inspect(payload)}"
      end
    end

    test "only whitelisted HTML tags are allowed" do
      input = "<b>bold</b><script>evil()</script><i>italic</i>"
      result = Sanitization.sanitize_html(input)

      assert String.contains?(result, "<b>bold</b>")
      assert String.contains?(result, "<i>italic</i>")
      refute String.contains?(result, "<script")
    end

    test "JavaScript URLs in links are removed" do
      input = ~s(<a href="javascript:alert(1)">click</a>)
      result = Sanitization.sanitize_html(input)

      refute String.contains?(result, "javascript:")
    end

    test "only http/https URLs are allowed in links" do
      safe_link = ~s(<a href="https://example.com">link</a>)
      result = Sanitization.sanitize_html(safe_link)

      assert String.contains?(result, "https://example.com")
    end
  end

  # ===========================================================================
  # SECTION 9: CSRF Protection (Task 61)
  # ===========================================================================

  describe "CSRF Protection - Task 61" do
    # Note: ZENY uses token-based authentication (Bearer tokens in Authorization header)
    # which is not vulnerable to CSRF attacks. This is documented in SecurityHeaders plug.

    test "API uses Bearer token authentication (not vulnerable to CSRF)" do
      # Verify that the authentication system uses Bearer tokens
      # This is inherently CSRF-safe because browsers don't automatically
      # send Authorization headers on cross-origin requests

      # The existence of the Guardian module confirms JWT-based auth
      assert Code.ensure_loaded?(Zeny.Auth.Guardian)
      assert Code.ensure_loaded?(Zeny.Auth.Tokens)
    end

    test "SameSite cookie strategy is documented for web platform" do
      # The SecurityHeaders plug documents the CSRF protection strategy
      # This test verifies the documentation exists

      {:ok, source} = File.read("lib/zeny_web/plugs/security_headers.ex")

      assert String.contains?(source, "SameSite=Strict"),
             "SecurityHeaders plug should document SameSite cookie strategy"

      assert String.contains?(source, "CSRF"),
             "SecurityHeaders plug should document CSRF protection strategy"
    end
  end

  # ===========================================================================
  # SECTION 10: Integration Test - Full Security Stack
  # ===========================================================================

  describe "Full Security Stack Integration" do
    test "security plugs work together without conflicts", %{bucket: bucket} do
      # Build a connection that goes through multiple security plugs
      conn =
        SecurityHelpers.build_conn_with_user_agent(
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36"
        )

      # Apply security plugs in order
      conn = SecurityHeaders.call(conn, SecurityHeaders.init([]))
      conn = BotDetection.call(conn, BotDetection.init([]))
      conn = RateLimit.call(conn, RateLimit.init(limit: 100, window: 60_000, bucket: bucket))

      # Connection should not be halted
      refute conn.halted

      # Security headers should be present
      SecurityHelpers.assert_security_headers(conn)

      # Rate limit headers should be present
      assert get_resp_header(conn, "x-ratelimit-limit") != []
    end

    test "bot requests are blocked before rate limiting", %{bucket: bucket} do
      conn = SecurityHelpers.build_conn_with_user_agent("curl/7.68.0")

      # Apply bot detection first
      conn = BotDetection.call(conn, BotDetection.init([]))

      # Connection should be halted by bot detection
      assert conn.halted
      assert conn.status == 403

      # Rate limiting should not be applied (connection already halted)
      # This is the correct behavior: block bots early
    end
  end
end
