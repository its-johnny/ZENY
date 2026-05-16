defmodule Zeny.Tickets.ScanLog do
  @moduledoc """
  Ecto schema for the scan_logs table.

  Every scan attempt (online or offline) produces an immutable audit record.
  Offline scans are synced later and recorded with their original scanned_at
  timestamp.

  See SCANNER_BEHAVIOUR.md §6 for sync queue specification.
  """

  use Ecto.Schema
  import Ecto.Changeset

  @primary_key {:id, :binary_id, autogenerate: true}
  @foreign_key_type :binary_id

  @valid_results ~w(valid already_used invalid not_in_cache conflict)
  @valid_methods ~w(qr manual nfc)

  schema "scan_logs" do
    field :device_id, :string
    field :result, :string
    field :method, :string, default: "qr"
    field :scanned_at, :utc_datetime
    field :synced_at, :utc_datetime
    field :metadata, :map, default: %{}

    belongs_to :ticket, Zeny.Tickets.Ticket
    belongs_to :event, Zeny.Events.Event
    belongs_to :scanner_token, Zeny.Tickets.ScannerToken

    timestamps(type: :utc_datetime)
  end

  @doc "Changeset for creating a scan log entry."
  def creation_changeset(scan_log, attrs) do
    scan_log
    |> cast(attrs, [
      :ticket_id,
      :event_id,
      :scanner_token_id,
      :device_id,
      :result,
      :method,
      :scanned_at,
      :synced_at,
      :metadata
    ])
    |> validate_required([:event_id, :result, :scanned_at])
    |> validate_inclusion(:result, @valid_results)
    |> validate_inclusion(:method, @valid_methods)
    |> foreign_key_constraint(:ticket_id)
    |> foreign_key_constraint(:event_id)
    |> foreign_key_constraint(:scanner_token_id)
    |> check_constraint(:scan_result_valid, name: :scan_result_valid)
    |> check_constraint(:scan_method_valid, name: :scan_method_valid)
  end
end
