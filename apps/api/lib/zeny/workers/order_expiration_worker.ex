defmodule Zeny.Workers.OrderExpirationWorker do
  use Oban.Worker, queue: :default, max_attempts: 3

  @moduledoc """
  Oban cron worker that expires pending orders older than 15 minutes.

  When an order is created, stock is reserved by incrementing `sold_count`
  on the associated ticket types. If the order is not paid within 15 minutes,
  this worker marks it as "expired" and releases the reserved stock by calling
  `Tickets.fail_order/2`.

  Runs every 5 minutes via Oban cron.

  Requirements: 12.1
  """

  import Ecto.Query

  alias Zeny.Repo
  alias Zeny.Tickets
  alias Zeny.Tickets.Order

  require Logger

  @impl Oban.Worker
  def perform(%Oban.Job{}) do
    expired_orders = fetch_expired_pending_orders()
    count = length(expired_orders)

    if count > 0 do
      Logger.info("OrderExpirationWorker: expiring #{count} pending order(s)")
    end

    Enum.each(expired_orders, &expire_order/1)

    :ok
  end

  # Fetches all orders that are still "pending" and have passed their expires_at
  # timestamp (set to 15 minutes after creation).
  defp fetch_expired_pending_orders do
    now = DateTime.utc_now()

    from(o in Order,
      where: o.status == "pending" and o.expires_at <= ^now
    )
    |> Repo.all()
  end

  defp expire_order(%Order{id: order_id}) do
    case Tickets.fail_order(order_id, %{}) do
      {:ok, order} ->
        # Update status from "failed" to "expired" since this is a timeout, not a payment failure
        order
        |> Order.status_changeset("expired")
        |> Repo.update()

      {:error, reason} ->
        Logger.warning(
          "OrderExpirationWorker: failed to expire order #{order_id}: #{inspect(reason)}"
        )
    end
  end
end
