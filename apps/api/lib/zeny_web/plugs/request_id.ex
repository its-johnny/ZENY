defmodule ZenyWeb.Plugs.RequestId do
  @moduledoc """
  Plug that ensures every request carries a unique request ID.

  Behaviour:
  1. Reads the `X-Request-ID` header from the incoming request.
  2. If present and valid (≤ 200 printable ASCII chars), reuses it.
  3. Otherwise generates a new UUID v4.
  4. Stores the ID in `conn.assigns[:request_id]` and in Logger metadata
     so that every log line emitted during the request automatically
     includes `request_id`.
  5. Adds `X-Request-ID` to the response headers so clients can correlate
     logs with their own traces.

  ## Usage

  Add to the endpoint **before** `Plug.Telemetry` so the request ID is
  available in all downstream log calls:

      plug ZenyWeb.Plugs.RequestId

  Requirements: 53.2
  """

  @behaviour Plug

  import Plug.Conn

  @header "x-request-id"
  # RFC 7230 limits header values; we cap at 200 to be safe.
  @max_length 200

  @impl Plug
  def init(opts), do: opts

  @impl Plug
  def call(conn, _opts) do
    request_id = get_or_generate_request_id(conn)

    # Make the ID available to downstream plugs and controllers.
    conn = assign(conn, :request_id, request_id)

    # Inject into Logger metadata so every log line in this process
    # automatically includes request_id (picked up by LogFormatter).
    Logger.metadata(request_id: request_id)

    # Echo the ID back in the response so clients can correlate.
    put_resp_header(conn, @header, request_id)
  end

  # ---------------------------------------------------------------------------
  # Private helpers
  # ---------------------------------------------------------------------------

  defp get_or_generate_request_id(conn) do
    case get_req_header(conn, @header) do
      [id | _] when is_binary(id) and byte_size(id) > 0 and byte_size(id) <= @max_length ->
        if printable_ascii?(id), do: id, else: generate_id()

      _ ->
        generate_id()
    end
  end

  defp generate_id do
    # 16 random bytes → 32-char lowercase hex string (UUID-like, no dashes)
    :crypto.strong_rand_bytes(16) |> Base.encode16(case: :lower)
  end

  # Accepts only printable ASCII (0x20–0x7E) to prevent header injection.
  defp printable_ascii?(string) do
    string
    |> :binary.bin_to_list()
    |> Enum.all?(fn byte -> byte >= 0x20 and byte <= 0x7E end)
  end
end
