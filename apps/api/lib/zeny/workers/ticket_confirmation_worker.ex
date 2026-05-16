defmodule Zeny.Workers.TicketConfirmationWorker do
  @moduledoc """
  Oban worker that sends ticket confirmation emails after successful purchase.

  Requirements: 41.3
  """

  use Oban.Worker, queue: :email, max_attempts: 3

  alias Zeny.Accounts
  alias Zeny.Repo
  alias Zeny.Tickets

  require Logger

  @impl Oban.Worker
  def perform(%Oban.Job{args: %{"order_id" => order_id}}) do
    order = Tickets.get_order(order_id) |> Repo.preload([:tickets, :event])

    if is_nil(order) do
      Logger.warning("TicketConfirmationWorker: order #{order_id} not found")
      :ok
    else
      user = Accounts.get_user(order.user_id)

      if user do
        send_confirmation_email(user, order)
      else
        Logger.warning("TicketConfirmationWorker: user #{order.user_id} not found")
      end

      :ok
    end
  end

  @doc "Creates a new job for sending ticket confirmation."
  def new_confirmation(order_id) do
    new(%{"order_id" => order_id})
  end

  defp send_confirmation_email(user, order) do
    import Swoosh.Email

    email =
      new()
      |> to({user.username, user.email})
      |> from(Zeny.Mailer.from_address())
      |> subject("Your ZENY tickets are confirmed! 🎫")
      |> text_body("""
      Hi #{user.username},

      Your ticket purchase is confirmed!

      Event: #{order.event.title}
      Tickets: #{length(order.tickets)}
      Total: #{format_amount(order.total_amount, order.currency)}
      Order ID: #{order.id}

      You can view your tickets in the ZENY app.

      — The ZENY Team
      """)

    case Zeny.Mailer.deliver(email) do
      {:ok, _} ->
        Logger.info("Ticket confirmation email sent to #{user.email} for order #{order.id}")

      {:error, reason} ->
        Logger.error("Failed to send ticket confirmation: #{inspect(reason)}")
        {:error, reason}
    end
  end

  defp format_amount(amount_cents, currency) do
    amount = amount_cents / 100
    "#{:erlang.float_to_binary(amount, decimals: 2)} #{currency}"
  end
end
