defmodule Zeny.LogSanitizerTest do
  use ExUnit.Case, async: true

  alias Zeny.LogSanitizer

  # ---------------------------------------------------------------------------
  # sanitize/1 — map sanitization
  # ---------------------------------------------------------------------------

  describe "sanitize/1 with maps" do
    test "redacts password key (atom)" do
      result = LogSanitizer.sanitize(%{password: "secret123", name: "Alice"})
      assert result.password == "[REDACTED]"
      assert result.name == "Alice"
    end

    test "redacts password key (string)" do
      result = LogSanitizer.sanitize(%{"password" => "secret123", "name" => "Alice"})
      assert result["password"] == "[REDACTED]"
      assert result["name"] == "Alice"
    end

    test "redacts token key" do
      result = LogSanitizer.sanitize(%{token: "eyJhbGci", user_id: 42})
      assert result.token == "[REDACTED]"
      assert result.user_id == 42
    end

    test "redacts secret key" do
      result = LogSanitizer.sanitize(%{"secret" => "my_secret"})
      assert result["secret"] == "[REDACTED]"
    end

    test "redacts api_key key" do
      result = LogSanitizer.sanitize(%{api_key: "sk_live_xxx"})
      assert result.api_key == "[REDACTED]"
    end

    test "redacts auth_token key" do
      result = LogSanitizer.sanitize(%{auth_token: "Bearer xxx"})
      assert result.auth_token == "[REDACTED]"
    end

    test "redacts private_key key" do
      result = LogSanitizer.sanitize(%{private_key: "-----BEGIN RSA PRIVATE KEY-----"})
      assert result.private_key == "[REDACTED]"
    end

    test "redacts access_key key" do
      result = LogSanitizer.sanitize(%{access_key: "AKIAIOSFODNN7EXAMPLE"})
      assert result.access_key == "[REDACTED]"
    end

    test "redacts client_secret key" do
      result = LogSanitizer.sanitize(%{client_secret: "abc123"})
      assert result.client_secret == "[REDACTED]"
    end

    test "redacts passwd key" do
      result = LogSanitizer.sanitize(%{passwd: "hunter2"})
      assert result.passwd == "[REDACTED]"
    end

    test "redacts pwd key" do
      result = LogSanitizer.sanitize(%{pwd: "hunter2"})
      assert result.pwd == "[REDACTED]"
    end

    test "preserves non-sensitive keys" do
      result = LogSanitizer.sanitize(%{name: "Alice", email: "alice@example.com", age: 30})
      assert result.name == "Alice"
      assert result.email == "alice@example.com"
      assert result.age == 30
    end

    test "handles empty map" do
      assert LogSanitizer.sanitize(%{}) == %{}
    end

    test "recursively sanitizes nested maps" do
      input = %{user: %{password: "secret", name: "Bob"}, action: "login"}
      result = LogSanitizer.sanitize(input)
      assert result.user.password == "[REDACTED]"
      assert result.user.name == "Bob"
      assert result.action == "login"
    end
  end

  describe "sanitize/1 with keyword lists" do
    test "redacts sensitive keys in keyword list" do
      input = [password: "secret", name: "Alice"]
      result = LogSanitizer.sanitize(input)
      assert Keyword.get(result, :password) == "[REDACTED]"
      assert Keyword.get(result, :name) == "Alice"
    end

    test "handles empty keyword list" do
      assert LogSanitizer.sanitize([]) == []
    end
  end

  describe "sanitize/1 with non-map/list input" do
    test "returns non-map/list values unchanged" do
      assert LogSanitizer.sanitize("plain string") == "plain string"
      assert LogSanitizer.sanitize(42) == 42
      assert LogSanitizer.sanitize(nil) == nil
    end
  end

  # ---------------------------------------------------------------------------
  # sanitize_string/1 — string pattern redaction
  # ---------------------------------------------------------------------------

  describe "sanitize_string/1" do
    test "redacts Bearer token" do
      input = "Authorization: Bearer eyJhbGciOiJSUzI1NiJ9.payload.sig"
      result = LogSanitizer.sanitize_string(input)
      refute String.contains?(result, "eyJhbGciOiJSUzI1NiJ9")
      assert String.contains?(result, "[REDACTED]")
    end

    test "redacts password= in query string" do
      input = "user=alice&password=hunter2&action=login"
      result = LogSanitizer.sanitize_string(input)
      refute String.contains?(result, "hunter2")
      assert String.contains?(result, "password=[REDACTED]")
    end

    test "redacts token= in query string" do
      input = "token=abc123&user=bob"
      result = LogSanitizer.sanitize_string(input)
      refute String.contains?(result, "abc123")
      assert String.contains?(result, "token=[REDACTED]")
    end

    test "redacts api_key= in query string" do
      input = "api_key=sk_live_xxx&format=json"
      result = LogSanitizer.sanitize_string(input)
      refute String.contains?(result, "sk_live_xxx")
      assert String.contains?(result, "api_key=[REDACTED]")
    end

    test "redacts secret= in query string" do
      input = "secret=my_secret_value"
      result = LogSanitizer.sanitize_string(input)
      refute String.contains?(result, "my_secret_value")
    end

    test "redacts JSON password field" do
      input = ~s({"password": "hunter2", "user": "alice"})
      result = LogSanitizer.sanitize_string(input)
      refute String.contains?(result, "hunter2")
      assert String.contains?(result, "[REDACTED]")
    end

    test "redacts JSON token field" do
      input = ~s({"token": "eyJhbGci", "status": "ok"})
      result = LogSanitizer.sanitize_string(input)
      refute String.contains?(result, "eyJhbGci")
    end

    test "preserves non-sensitive content" do
      input = "user=alice&action=login&status=ok"
      result = LogSanitizer.sanitize_string(input)
      assert result == input
    end

    test "handles empty string" do
      assert LogSanitizer.sanitize_string("") == ""
    end

    test "handles string with no sensitive data" do
      input = "Hello, world! This is a normal log message."
      assert LogSanitizer.sanitize_string(input) == input
    end

    test "returns non-binary input unchanged" do
      assert LogSanitizer.sanitize_string(42) == 42
      assert LogSanitizer.sanitize_string(nil) == nil
    end
  end

  # ---------------------------------------------------------------------------
  # sanitize_error/1
  # ---------------------------------------------------------------------------

  describe "sanitize_error/1" do
    test "sanitizes error string" do
      input = "Login failed: password=hunter2"
      result = LogSanitizer.sanitize_error(input)
      refute String.contains?(result, "hunter2")
    end

    test "sanitizes error map" do
      input = %{message: "auth failed", token: "abc123"}
      result = LogSanitizer.sanitize_error(input)
      assert result.token == "[REDACTED]"
      assert result.message == "auth failed"
    end

    test "sanitizes {:error, string} tuple" do
      input = {:error, "password=secret failed"}
      {:error, result} = LogSanitizer.sanitize_error(input)
      refute String.contains?(result, "secret")
    end

    test "sanitizes {:error, map} tuple" do
      input = {:error, %{password: "secret", code: 401}}
      {:error, result} = LogSanitizer.sanitize_error(input)
      assert result.password == "[REDACTED]"
      assert result.code == 401
    end

    test "handles arbitrary terms by inspecting them" do
      # Should not raise, just return a sanitized string representation
      result = LogSanitizer.sanitize_error({:some, :tuple, 42})
      assert is_binary(result)
    end
  end
end
