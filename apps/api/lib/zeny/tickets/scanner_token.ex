defmodule Zeny.Tickets.ScannerToken do
  @moduledoc """
  Ecto schema and changesets for the scanner_tokens table.

  A scanner token is a short, human-readable credential issued to door staff
  for validating tickets at event entrances. Tokens are scoped to an event
  and time window, stored hashed (SHA-256 + salt), and revocable instantly.

  See SCANNER_BEHAVIOUR.md §1 for full specification.
  """

  use Ecto.Schema
  import Ecto.Changeset

  @primary_key {:id, :binary_id, autogenerate: true}
  @foreign_key_type :binary_id

  @valid_zones ~w(main vip backstage)

  schema "scanner_tokens" do
    field :label, :string
    field :token_hash, :string
    field :entrance_zone, :string
    field :valid_from, :utc_datetime
    field :valid_until, :utc_datetime
    field :revoked_at, :utc_datetime
    field :scan_count, :integer, default: 0
    field :last_used_at, :utc_datetime

    belongs_to :event, Zeny.Events.Event
    belongs_to :created_by, Zeny.Accounts.User, foreign_key: :created_by_id

    timestamps(type: :utc_datetime)
  end

  @doc "Changeset for creating a new scanner token."
  def creation_changeset(scanner_token, attrs) do
    scanner_token
    |> cast(attrs, [
      :event_id,
      :label,
      :token_hash,
      :entrance_zone,
      :valid_from,
      :valid_until,
      :created_by_id
    ])
    |> validate_required([:event_id, :label, :token_hash, :valid_from, :valid_until])
    |> validate_length(:label, min: 1, max: 100)
    |> validate_inclusion(:entrance_zone, @valid_zones)
    |> validate_validity_window()
    |> unique_constraint(:token_hash)
    |> foreign_key_constraint(:event_id)
  end

  @doc "Changeset for revoking a scanner token."
  def revoke_changeset(scanner_token) do
    scanner_token
    |> change(%{revoked_at: DateTime.utc_now() |> DateTime.truncate(:second)})
  end

  @doc "Changeset for incrementing scan count."
  def scan_changeset(scanner_token) do
    scanner_token
    |> change(%{
      scan_count: scanner_token.scan_count + 1,
      last_used_at: DateTime.utc_now() |> DateTime.truncate(:second)
    })
  end

  # ---------------------------------------------------------------------------
  # Helpers
  # ---------------------------------------------------------------------------

  defp validate_validity_window(changeset) do
    valid_from = get_field(changeset, :valid_from)
    valid_until = get_field(changeset, :valid_until)

    if valid_from && valid_until && DateTime.compare(valid_from, valid_until) != :lt do
      add_error(changeset, :valid_until, "must be after valid_from")
    else
      changeset
    end
  end
end
