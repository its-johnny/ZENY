defmodule Zeny.Venues do
  @moduledoc """
  Context module for venue management operations.

  Requirements: 14.1, 14.2, 14.3, 14.5, 14.6, 35.2
  """

  import Ecto.Query

  alias Zeny.Authorization
  alias Zeny.Repo
  alias Zeny.Venues.Venue

  # ---------------------------------------------------------------------------
  # Queries
  # ---------------------------------------------------------------------------

  @doc "Gets a venue by ID. Returns nil if not found."
  @spec get_venue(binary()) :: Venue.t() | nil
  def get_venue(id), do: Repo.get(Venue, id)

  @doc """
  Lists venues for a company with optional pagination.

  Accepts `opts`:
    - `:limit` — maximum number of results (default 50)
    - `:offset` — number of results to skip (default 0)

  Returns a list of `%Venue{}` structs ordered by name.

  Requirements: 14.6, 35.2
  """
  @spec list_venues(binary(), keyword()) :: [Venue.t()]
  def list_venues(company_id, opts \\ []) do
    limit = Keyword.get(opts, :limit, 50)
    offset = Keyword.get(opts, :offset, 0)

    Repo.all(
      from v in Venue,
        where: v.company_id == ^company_id,
        order_by: [asc: v.name],
        limit: ^limit,
        offset: ^offset
    )
  end

  # ---------------------------------------------------------------------------
  # Venue creation
  # ---------------------------------------------------------------------------

  @doc """
  Creates a new venue for a company.

  The requesting user must have at least MANAGER role for the company.

  Returns `{:ok, venue}`, `{:error, :unauthorized}`, or `{:error, changeset}`.

  Requirements: 14.1, 14.2, 14.3
  """
  @spec create_venue(struct(), binary(), map()) ::
          {:ok, Venue.t()} | {:error, :unauthorized} | {:error, Ecto.Changeset.t()}
  def create_venue(user, company_id, attrs) do
    if Authorization.has_permission?(user, company_id, "MANAGER") do
      %Venue{}
      |> Venue.creation_changeset(Map.put(attrs, :company_id, company_id))
      |> Repo.insert()
    else
      {:error, :unauthorized}
    end
  end

  # ---------------------------------------------------------------------------
  # Venue update
  # ---------------------------------------------------------------------------

  @doc """
  Updates a venue's fields.

  The requesting user must have at least MANAGER role for the venue's company.

  Returns `{:ok, venue}`, `{:error, :not_found}`, `{:error, :unauthorized}`,
  or `{:error, changeset}`.

  Requirements: 14.5
  """
  @spec update_venue(struct(), binary(), map()) ::
          {:ok, Venue.t()}
          | {:error, :not_found}
          | {:error, :unauthorized}
          | {:error, Ecto.Changeset.t()}
  def update_venue(user, venue_id, attrs) do
    case get_venue(venue_id) do
      nil -> {:error, :not_found}
      venue -> do_update_venue(user, venue, attrs)
    end
  end

  defp do_update_venue(user, venue, attrs) do
    if Authorization.has_permission?(user, venue.company_id, "MANAGER") do
      venue
      |> Venue.update_changeset(attrs)
      |> Repo.update()
    else
      {:error, :unauthorized}
    end
  end

  # ---------------------------------------------------------------------------
  # Venue deletion
  # ---------------------------------------------------------------------------

  @doc """
  Deletes a venue.

  The requesting user must have at least MANAGER role for the venue's company.

  Returns `{:ok, venue}`, `{:error, :not_found}`, or `{:error, :unauthorized}`.

  Requirements: 14.5
  """
  @spec delete_venue(struct(), binary()) ::
          {:ok, Venue.t()} | {:error, :not_found} | {:error, :unauthorized}
  def delete_venue(user, venue_id) do
    case get_venue(venue_id) do
      nil -> {:error, :not_found}
      venue -> do_delete_venue(user, venue)
    end
  end

  defp do_delete_venue(user, venue) do
    if Authorization.has_permission?(user, venue.company_id, "MANAGER") do
      Repo.delete(venue)
    else
      {:error, :unauthorized}
    end
  end
end
