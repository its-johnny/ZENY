defmodule Mix.Tasks.GenDemoQrCodes do
  @moduledoc """
  Generates QR code PNG files for demo tickets.

  Reads active tickets from the database (created by the demo seed) and
  generates QR code PNGs in `docs/demo-qr-codes/`. Each file is named
  with the ticket holder and event for easy identification during demos.

  ## Usage

      mix gen_demo_qr_codes

  Or via the WSL helper:

      bash run_in_api.sh mix gen_demo_qr_codes

  ## Prerequisites

  Run the demo seed first:

      bash run_in_api.sh mix run priv/repo/seeds/demo.exs
  """

  use Mix.Task

  @shortdoc "Generate QR code PNGs for demo tickets"

  @impl Mix.Task
  def run(_args) do
    Mix.Task.run("app.start")

    alias Zeny.Accounts.User
    alias Zeny.Events.Event
    alias Zeny.Repo
    alias Zeny.Tickets.Ticket
    alias Zeny.Tickets.TicketType

    import Ecto.Query

    # Output directory: project_root/docs/demo-qr-codes
    # Since mix tasks run from apps/api, go up two levels to reach monorepo root
    output_dir =
      File.cwd!()
      |> Path.join("../../docs/demo-qr-codes")
      |> Path.expand()

    # Ensure output directory exists
    File.mkdir_p!(output_dir)

    # Query all active demo tickets with their associations
    tickets =
      from(t in Ticket,
        where: t.status == "active",
        join: tt in TicketType, on: tt.id == t.ticket_type_id,
        join: e in Event, on: e.id == tt.event_id,
        join: u in User, on: u.id == t.user_id,
        select: %{
          qr_code_hash: t.qr_code_hash,
          ticket_type_name: tt.name,
          event_title: e.title,
          username: u.username,
          email: u.email
        },
        order_by: [asc: u.username, asc: e.title]
      )
      |> Repo.all()

    if tickets == [] do
      Mix.shell().error("""
      No active tickets found in the database.
      Run the demo seed first:

          bash run_in_api.sh mix run priv/repo/seeds/demo.exs
      """)

      exit({:shutdown, 1})
    end

    Mix.shell().info("🎫 Generating #{length(tickets)} QR code PNGs...")

    # Generate QR codes
    generated =
      tickets
      |> Enum.with_index(1)
      |> Enum.map(fn {ticket, index} ->
        filename = build_filename(ticket, index)
        filepath = Path.join(output_dir, filename)

        # The QR code encodes the qr_code_hash — this is what the scanner reads
        {:ok, png_binary} =
          ticket.qr_code_hash
          |> QRCode.create(:medium)
          |> QRCode.render(:png)

        File.write!(filepath, png_binary)

        {filename, ticket}
      end)

    # Generate a README with ticket details
    readme_content = build_readme(generated)
    File.write!(Path.join(output_dir, "README.md"), readme_content)

    Mix.shell().info("""

    ✅ Generated #{length(generated)} QR code PNGs in docs/demo-qr-codes/

    Files:
    #{generated |> Enum.map_join("\n", fn {filename, t} -> "  • #{filename} — #{t.username} @ #{short_title(t.event_title)}" end)}

    📖 See docs/demo-qr-codes/README.md for scanning instructions.
    """)
  end

  defp build_filename(ticket, index) do
    # Sanitize names for filesystem
    user = ticket.username |> String.replace(~r/[^a-zA-Z0-9_-]/, "")
    event = ticket.event_title |> sanitize_for_filename() |> String.slice(0, 30)

    "#{String.pad_leading(Integer.to_string(index), 2, "0")}_#{user}_#{event}.png"
  end

  defp sanitize_for_filename(str) do
    str
    |> String.downcase()
    |> String.replace(~r/[áàä]/, "a")
    |> String.replace(~r/[éèë]/, "e")
    |> String.replace(~r/[íìï]/, "i")
    |> String.replace(~r/[óòö]/, "o")
    |> String.replace(~r/[úùü]/, "u")
    |> String.replace(~r/[ñ]/, "n")
    |> String.replace(~r/[^a-z0-9]/, "_")
    |> String.replace(~r/_+/, "_")
    |> String.trim_leading("_")
    |> String.trim_trailing("_")
  end

  defp short_title(title) do
    if String.length(title) > 35 do
      String.slice(title, 0, 32) <> "..."
    else
      title
    end
  end

  defp build_readme(generated) do
    ticket_rows =
      generated
      |> Enum.map_join("\n", fn {filename, t} ->
        "| `#{filename}` | #{t.username} | #{t.event_title} | #{t.ticket_type_name} |"
      end)

    """
    # Demo QR Codes

    Generated QR code PNGs for live scanning demos. Each QR encodes the
    ticket's `qr_code_hash` — the SHA-256 hex string that the scanner app
    validates against the database.

    ## How to Use

    1. **Run the demo seed** (if not already done):
       ```bash
       bash run_in_api.sh mix run priv/repo/seeds/demo.exs
       ```

    2. **Open the scanner** in the mobile-manager app

    3. **Authenticate** with a scanner token:
       - Festival Main: `FEST01`
       - Festival VIP: `FEST02`
       - Teatro: `TEAT01`
       - NEON Club: `NEON01`
       - WiZink: `WIZK01`

    4. **Scan any QR code** from this folder — display on screen or print

    ## Regenerating

    ```bash
    bash run_in_api.sh mix gen_demo_qr_codes
    ```

    ## Tickets

    | File | User | Event | Ticket Type |
    |------|------|-------|-------------|
    #{ticket_rows}

    ## Notes

    - QR codes encode the `qr_code_hash` field (64-char hex string)
    - The scanner validates this hash against the tickets table
    - Each ticket can only be scanned once (first-scan-wins)
    - Scanner tokens are event-scoped — use the correct token for each event

    ---
    *Generated by `mix gen_demo_qr_codes`*
    """
  end
end
