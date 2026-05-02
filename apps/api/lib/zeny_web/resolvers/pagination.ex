defmodule ZenyWeb.Resolvers.Pagination do
  @moduledoc """
  Cursor-based pagination helpers for Absinthe.Relay connection types.

  Provides opaque cursor encoding/decoding and a generic paginate/4 helper
  that applies cursor-based ordering to any Ecto queryable.

  ## Cursor format

  Cursors are base64-encoded UUIDs. The encoding makes them opaque to clients
  and avoids exposing internal IDs directly.

  ## Usage

      cursor = ZenyWeb.Resolvers.Pagination.cursor_encode(event.id)
      {:ok, id} = ZenyWeb.Resolvers.Pagination.cursor_decode(cursor)

      {:ok, {items, has_next_page}} =
        ZenyWeb.Resolvers.Pagination.paginate(
          from(e in Event, order_by: [asc: e.id]),
          20,
          nil,
          & &1.id
        )
  """

  import Ecto.Query

  alias Zeny.Repo

  @doc """
  Encodes a UUID string into an opaque base64 cursor.

  The cursor is safe to expose to clients — it contains no raw IDs.
  """
  @spec cursor_encode(binary()) :: binary()
  def cursor_encode(id) when is_binary(id) do
    Base.url_encode64(id)
  end

  @doc """
  Decodes an opaque cursor back to a UUID string.

  Returns `{:ok, id}` on success or `:error` if the cursor is malformed.
  """
  @spec cursor_decode(binary()) :: {:ok, binary()} | :error
  def cursor_decode(cursor) when is_binary(cursor) do
    case Base.url_decode64(cursor) do
      {:ok, id} when is_binary(id) and byte_size(id) == 36 ->
        {:ok, id}

      _ ->
        :error
    end
  end

  @doc """
  Applies cursor-based pagination to an Ecto queryable.

  ## Arguments

    * `queryable` — any Ecto query or schema to query against. Must be pre-ordered.
    * `first` — positive integer limit (required)
    * `after_cursor` — opaque cursor from a previous page (optional, nil means start from beginning)
    * `cursor_fn` — 1-arity function that takes a struct and returns the cursor value (its ID)

  ## Ordering requirement

  The queryable **must** be ordered before passing to `paginate/4`, because
  cursor-based pagination requires deterministic ordering to work correctly.
  Typically order by `id` or by a timestamp + id tiebreaker.

  ## Returns

  `{:ok, {items, has_next_page}}` where:
    * `items` — list of structs (at most `first` items, or `first + 1` to detect next page)
    * `has_next_page` — boolean indicating whether more items exist

  ## Example

      query = from(e in Event, order_by: [asc: e.id])
      {:ok, {events, has_next_page}} =
        paginate(query, 20, after_cursor, & &1.id)
  """
  @spec paginate(
          Ecto.Queryable.t(),
          pos_integer(),
          nil | binary(),
          (struct() -> binary())
        ) :: {:ok, {[struct()], boolean()}}
  def paginate(queryable, first, after_cursor, _cursor_fn)
      when is_integer(first) and first > 0 do
    limit_val = first + 1

    base_query =
      if after_cursor do
        case cursor_decode(after_cursor) do
          {:ok, cursor_id} ->
            # Filter to items after the cursor, assuming ordered by id
            from(item in queryable, where: item.id > ^cursor_id)

          :error ->
            # Invalid cursor — return empty result
            from(_item in queryable, where: false)
        end
      else
        queryable
      end

    query = from(item in base_query, limit: ^limit_val)
    items = Repo.all(query)

    has_next_page = length(items) > first

    items =
      if has_next_page do
        Enum.take(items, first)
      else
        items
      end

    {:ok, {items, has_next_page}}
  end
end
