defmodule Zeny.LogSanitizer do
  @moduledoc """
  Sanitizes sensitive data from log messages, metadata, and error terms.

  Prevents passwords, tokens, API keys, and other secrets from appearing in
  log output or error messages.

  Requirements: 20.7, 72.7
  """

  @redacted "[REDACTED]"

  # Field names (downcased) whose values must always be redacted.
  @sensitive_fields ~w(
    password
    token
    secret
    api_key
    auth_token
    private_key
    access_key
    client_secret
    auth
    credential
    credentials
    passwd
    pwd
    authorization
    x-api-key
    x-auth-token
    bearer
    jwt
    otp
    pin
    cvv
    card_number
    account_number
    ssn
    encryption_key
    secret_key
    secret_key_base
    webhook_secret
    signing_secret
  )

  # ---------------------------------------------------------------------------
  # Public API
  # ---------------------------------------------------------------------------

  @doc """
  Sanitizes a map or keyword list by replacing values of sensitive keys with
  `"[REDACTED]"`.

  Handles nested maps and keyword lists recursively.

  ## Examples

      iex> Zeny.LogSanitizer.sanitize(%{password: "secret123", name: "Alice"})
      %{password: "[REDACTED]", name: "Alice"}

      iex> Zeny.LogSanitizer.sanitize(%{"token" => "abc", "user" => "bob"})
      %{"token" => "[REDACTED]", "user" => "bob"}
  """
  @spec sanitize(map() | keyword()) :: map() | keyword()
  def sanitize(%_{} = struct), do: struct

  def sanitize(data) when is_map(data) do
    Map.new(data, fn {k, v} ->
      if sensitive_key?(k) do
        {k, @redacted}
      else
        {k, sanitize_value(v)}
      end
    end)
  end

  def sanitize(data) when is_list(data) do
    if Keyword.keyword?(data) do
      sanitize_keyword(data)
    else
      Enum.map(data, &sanitize_value/1)
    end
  end

  def sanitize(other), do: other

  defp sanitize_keyword(data) do
    Enum.map(data, fn {k, v} ->
      if sensitive_key?(k) do
        {k, @redacted}
      else
        {k, sanitize_value(v)}
      end
    end)
  end

  @doc """
  Redacts sensitive patterns from a string.

  Handles common patterns like `Bearer <token>`, `password=<value>`,
  JSON key-value pairs with sensitive keys, and Authorization headers.

  ## Examples

      iex> Zeny.LogSanitizer.sanitize_string("Bearer eyJhbGciOiJSUzI1NiJ9.xxx")
      "Bearer [REDACTED]"

      iex> Zeny.LogSanitizer.sanitize_string("password=hunter2&user=alice")
      "password=[REDACTED]&user=alice"
  """
  @spec sanitize_string(String.t()) :: String.t()
  def sanitize_string(input) when is_binary(input) do
    Enum.reduce(string_patterns(), input, fn pattern, acc ->
      Regex.replace(pattern, acc, &redact_match/1)
    end)
  end

  def sanitize_string(other), do: other

  @doc """
  Sanitizes an error term before logging.

  Handles strings, maps, keyword lists, and arbitrary terms. Converts the
  term to a string representation and applies `sanitize_string/1`.

  ## Examples

      iex> Zeny.LogSanitizer.sanitize_error("password=secret failed")
      "password=[REDACTED] failed"

      iex> Zeny.LogSanitizer.sanitize_error(%{message: "auth failed", token: "abc"})
      %{message: "auth failed", token: "[REDACTED]"}
  """
  @spec sanitize_error(term()) :: term()
  def sanitize_error(error) when is_binary(error) do
    sanitize_string(error)
  end

  def sanitize_error(error) when is_map(error) do
    sanitize(error)
  end

  def sanitize_error(error) when is_list(error) do
    sanitize(error)
  end

  def sanitize_error({:error, message}) when is_binary(message) do
    {:error, sanitize_string(message)}
  end

  def sanitize_error({:error, details}) when is_map(details) do
    {:error, sanitize(details)}
  end

  def sanitize_error(error) do
    # For arbitrary terms, inspect and sanitize the string representation
    error
    |> inspect()
    |> sanitize_string()
  end

  # ---------------------------------------------------------------------------
  # Private helpers
  # ---------------------------------------------------------------------------

  # Returns the list of regex patterns for redacting secrets embedded in strings.
  # Defined as a function (not a module attribute) because compiled regexes
  # are references and cannot be stored as compile-time module attributes.
  defp string_patterns do
    [
      # Bearer tokens: "Bearer <token>"
      ~r/\bBearer\s+[A-Za-z0-9\-._~+\/]+=*/i,
      # password=<value> in query strings or log lines
      ~r/\bpassword=[^\s&"']+/i,
      # token=<value>
      ~r/\btoken=[^\s&"']+/i,
      # api_key=<value>
      ~r/\bapi_key=[^\s&"']+/i,
      # secret=<value>
      ~r/\bsecret=[^\s&"']+/i,
      # access_key=<value>
      ~r/\baccess_key=[^\s&"']+/i,
      # client_secret=<value>
      ~r/\bclient_secret=[^\s&"']+/i,
      # Authorization header value
      ~r/\bAuthorization:\s*[^\r\n]+/i,
      # "password": "value" in JSON-like strings
      ~r/"(?:password|token|secret|api_key|auth_token|private_key|access_key|client_secret|passwd|pwd|credential|authorization|encryption_key|secret_key|webhook_secret)"\s*:\s*"[^"]*"/i,
      # 'password': 'value' in JSON-like strings
      ~r/'(?:password|token|secret|api_key|auth_token|private_key|access_key|client_secret|passwd|pwd|credential|authorization|encryption_key|secret_key|webhook_secret)'\s*:\s*'[^']*'/i
    ]
  end

  # Checks if a key name is considered sensitive.
  defp sensitive_key?(key) when is_atom(key) do
    key |> Atom.to_string() |> String.downcase() |> sensitive_field?()
  end

  defp sensitive_key?(key) when is_binary(key) do
    key |> String.downcase() |> sensitive_field?()
  end

  defp sensitive_key?(_), do: false

  defp sensitive_field?(downcased_key) do
    Enum.any?(@sensitive_fields, fn field ->
      downcased_key == field or String.contains?(downcased_key, field)
    end)
  end

  # Recursively sanitize nested values.
  defp sanitize_value(v) when is_map(v), do: sanitize(v)
  defp sanitize_value(v) when is_list(v), do: sanitize(v)
  defp sanitize_value(v) when is_binary(v), do: sanitize_string(v)
  defp sanitize_value(v) when is_tuple(v), do: v
  defp sanitize_value(v) when is_pid(v), do: v
  defp sanitize_value(v) when is_reference(v), do: v
  defp sanitize_value(v) when is_function(v), do: v
  defp sanitize_value(v), do: v

  # Redact a regex match, preserving the key prefix for key=value patterns.
  defp redact_match(full_match) do
    cond do
      # Bearer token: keep "Bearer " prefix
      String.match?(full_match, ~r/^Bearer\s+/i) ->
        "Bearer #{@redacted}"

      # Authorization header: keep "Authorization: " prefix
      String.match?(full_match, ~r/^Authorization:\s*/i) ->
        "Authorization: #{@redacted}"

      # key=value pattern: keep "key=" prefix
      String.match?(full_match, ~r/^[a-zA-Z_]+=/) ->
        [key | _] = String.split(full_match, "=", parts: 2)
        "#{key}=#{@redacted}"

      # JSON "key": "value" pattern: keep key
      String.match?(full_match, ~r/^"[^"]+"\s*:\s*"/) ->
        [key_part | _] = String.split(full_match, ":", parts: 2)
        "#{key_part}: \"#{@redacted}\""

      true ->
        @redacted
    end
  end
end
