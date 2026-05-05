defmodule ZenyWeb.Plugs.RequestValidator do
  @moduledoc """
  Plug that validates incoming requests to the GraphQL endpoint.

  Performs the following checks in order:

  1. **Content-Type validation** — POST/PUT/PATCH requests to `/graphql` must
     declare `application/json` or `multipart/form-data`. Returns 415 otherwise.

  2. **Body size validation** — Rejects bodies larger than 10 MB (10 × 1024 × 1024
     bytes). Reads the cached raw body from `conn.assigns[:raw_body]`. Returns 413.

  3. **JSON validation** — When Content-Type is `application/json`, attempts to
     decode the body with `Jason.decode/1`. Returns 400 on invalid JSON.

  4. **GraphQL query structure** — If the parsed body contains a `"query"` key,
     verifies it is a non-empty string. Returns 400 otherwise.

  5. **Null byte rejection** — Recursively scans all string values in the parsed
     JSON body and rejects the request if any contain null bytes (`\\0`). Returns 400.

  Requirements: 69.1, 69.2, 69.3, 69.4
  """

  @behaviour Plug

  import Plug.Conn

  @max_body_size 10 * 1024 * 1024

  @impl Plug
  def init(opts), do: opts

  @impl Plug
  def call(conn, _opts) do
    conn
    |> validate_content_type()
    |> validate_body_size()
    |> validate_json_and_query()
  end

  # ---------------------------------------------------------------------------
  # Step 1: Content-Type validation
  # ---------------------------------------------------------------------------

  defp validate_content_type(%Plug.Conn{halted: true} = conn), do: conn

  defp validate_content_type(conn) do
    method = conn.method

    if method in ["POST", "PUT", "PATCH"] do
      content_type = get_content_type(conn)

      if valid_content_type?(content_type) do
        conn
      else
        json_error(conn, 415, "Unsupported Media Type",
          "Content-Type must be application/json or multipart/form-data"
        )
      end
    else
      conn
    end
  end

  defp get_content_type(conn) do
    conn
    |> get_req_header("content-type")
    |> List.first()
    |> case do
      nil -> nil
      ct -> ct |> String.split(";") |> List.first() |> String.trim() |> String.downcase()
    end
  end

  defp valid_content_type?(nil), do: false

  defp valid_content_type?(ct) do
    String.starts_with?(ct, "application/json") or
      String.starts_with?(ct, "multipart/form-data")
  end

  # ---------------------------------------------------------------------------
  # Step 2: Body size validation
  # ---------------------------------------------------------------------------

  defp validate_body_size(%Plug.Conn{halted: true} = conn), do: conn

  defp validate_body_size(conn) do
    raw_body = conn.assigns[:raw_body] || ""
    body_size = byte_size(raw_body)

    if body_size > @max_body_size do
      json_error(conn, 413, "Request Entity Too Large",
        "Request body exceeds the 10 MB limit"
      )
    else
      conn
    end
  end

  # ---------------------------------------------------------------------------
  # Step 3 + 4 + 5: JSON validation, query structure, null bytes
  # ---------------------------------------------------------------------------

  defp validate_json_and_query(%Plug.Conn{halted: true} = conn), do: conn

  defp validate_json_and_query(conn) do
    content_type = get_content_type(conn)

    if content_type == "application/json" do
      raw_body = conn.assigns[:raw_body] || ""

      case Jason.decode(raw_body) do
        {:ok, parsed} ->
          conn
          |> validate_query_field(parsed)
          |> validate_no_null_bytes(parsed)

        {:error, _reason} ->
          json_error(conn, 400, "Bad Request", "Invalid JSON in request body")
      end
    else
      conn
    end
  end

  defp validate_query_field(%Plug.Conn{halted: true} = conn, _parsed), do: conn

  defp validate_query_field(conn, parsed) when is_map(parsed) do
    case Map.get(parsed, "query") do
      nil ->
        conn

      query when is_binary(query) and byte_size(query) > 0 ->
        conn

      _ ->
        json_error(conn, 400, "Bad Request",
          "The 'query' field must be a non-empty string"
        )
    end
  end

  defp validate_query_field(conn, _parsed), do: conn

  defp validate_no_null_bytes(%Plug.Conn{halted: true} = conn, _parsed), do: conn

  defp validate_no_null_bytes(conn, parsed) do
    if contains_null_bytes?(parsed) do
      json_error(conn, 400, "Bad Request", "Request body contains null bytes")
    else
      conn
    end
  end

  # Recursively scan for null bytes in string values.
  @spec contains_null_bytes?(term()) :: boolean()
  def contains_null_bytes?(value) when is_binary(value) do
    String.contains?(value, "\0")
  end

  def contains_null_bytes?(value) when is_map(value) do
    Enum.any?(value, fn {_k, v} -> contains_null_bytes?(v) end)
  end

  def contains_null_bytes?(value) when is_list(value) do
    Enum.any?(value, &contains_null_bytes?/1)
  end

  def contains_null_bytes?(_), do: false

  # ---------------------------------------------------------------------------
  # Helpers
  # ---------------------------------------------------------------------------

  defp json_error(conn, status, error, message) do
    body = Jason.encode!(%{error: error, message: message})

    conn
    |> put_resp_content_type("application/json")
    |> send_resp(status, body)
    |> halt()
  end
end
