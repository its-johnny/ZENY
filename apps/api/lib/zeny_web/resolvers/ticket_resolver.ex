defmodule ZenyWeb.Resolvers.TicketResolver do
  @moduledoc """
  GraphQL resolvers for ticket, order, and scanner token operations.

  Requirements: 12.1, 35.2
  """

  alias Zeny.Authorization
  alias Zeny.Events
  alias Zeny.Repo
  alias Zeny.Tickets
  alias ZenyWeb.Schema

  # ===========================================================================
  # Queries
  # ===========================================================================

  def event_ticket_types(_parent, %{event_id: event_id}, _resolution) do
    {:ok, Tickets.list_ticket_types(event_id)}
  end

  def get_ticket(_parent, %{id: id}, %{context: %{current_user: user}}) do
    with {:ok, ticket_id} <- resolve_ticket_id(id),
         ticket when not is_nil(ticket) <- Tickets.get_ticket(ticket_id) do
      # #region agent log
      debug_agent_log(%{
        hypothesisId: "H1",
        location: "ticket_resolver.ex:get_ticket",
        message: "ticket lookup",
        data: %{input_id_prefix: String.slice(id, 0, 24), resolved_id: ticket_id, owner_match: ticket.user_id == user.id}
      })
      # #endregion

      case ticket do
        %{user_id: uid} when uid == user.id ->
          {:ok, Repo.preload(ticket, ticket_type: :event)}

        _ ->
          {:error, :unauthorized}
      end
    else
      nil -> {:error, :not_found}
      {:error, reason} -> {:error, reason}
    end
  end

  def get_ticket(_parent, _args, _resolution), do: {:error, :unauthenticated}

  def current_qr_payload(%{user_id: user_id} = ticket, _args, %{
        context: %{current_user: %{id: user_id}}
      }) do
    case Tickets.current_qr_payload(ticket) do
      {:ok, payload} -> {:ok, payload}
      {:error, _reason} -> {:ok, nil}
    end
  end

  def current_qr_payload(_ticket, _args, _resolution), do: {:error, :unauthorized}

  def my_tickets(_parent, args, %{context: %{current_user: user}}) do
    opts = [
      limit: Map.get(args, :limit, 50),
      offset: Map.get(args, :offset, 0)
    ]

    {:ok, Tickets.list_user_tickets(user.id, opts)}
  end

  def my_tickets(_parent, _args, _resolution), do: {:error, :unauthenticated}

  def my_orders(_parent, args, %{context: %{current_user: user}}) do
    opts = [
      limit: Map.get(args, :limit, 50),
      offset: Map.get(args, :offset, 0)
    ]

    orders = Tickets.list_user_orders(user.id, opts) |> Repo.preload(:tickets)
    {:ok, orders}
  end

  def my_orders(_parent, _args, _resolution), do: {:error, :unauthenticated}

  def get_order(_parent, %{id: id}, %{context: %{current_user: user}}) do
    case Tickets.get_order(id) do
      nil -> {:error, :not_found}
      %{user_id: uid} = order when uid == user.id -> {:ok, Repo.preload(order, :tickets)}
      _order -> {:error, :unauthorized}
    end
  end

  def get_order(_parent, _args, _resolution), do: {:error, :unauthenticated}

  def event_orders(_parent, %{event_id: event_id} = args, %{context: %{current_user: user}}) do
    case Events.get_event(event_id) do
      nil ->
        {:error, :not_found}

      event ->
        if Authorization.has_permission?(user, event.company_id, "MANAGER") do
          opts = %{
            first: Map.get(args, :first, 20),
            after: Map.get(args, :after)
          }

          {orders, has_next} = Tickets.list_event_orders(event_id, opts)

          orders =
            Repo.preload(orders, [:user, tickets: :ticket_type])

          edges =
            Enum.map(orders, fn order ->
              %{node: order, cursor: Base.encode64(order.id)}
            end)

          {:ok,
           %{
             edges: edges,
             page_info: %{
               has_next_page: has_next,
               end_cursor:
                 case List.last(edges) do
                   nil -> nil
                   edge -> edge.cursor
                 end
             }
           }}
        else
          {:error, :unauthorized}
        end
    end
  end

  def event_orders(_parent, _args, _resolution), do: {:error, :unauthenticated}

  def scanner_tokens(_parent, %{event_id: event_id}, %{context: %{current_user: user}}) do
    case Events.get_event(event_id) do
      nil ->
        {:error, :not_found}

      event ->
        if Authorization.has_permission?(user, event.company_id, "MANAGER") do
          {:ok, Tickets.list_scanner_tokens(event_id)}
        else
          {:error, :unauthorized}
        end
    end
  end

  def scanner_tokens(_parent, _args, _resolution), do: {:error, :unauthenticated}

  def scan_logs(_parent, %{event_id: event_id} = args, %{context: %{current_user: user}}) do
    case Events.get_event(event_id) do
      nil ->
        {:error, :not_found}

      event ->
        if Authorization.has_permission?(user, event.company_id, "MANAGER") do
          opts = [
            limit: Map.get(args, :limit, 100),
            offset: Map.get(args, :offset, 0)
          ]

          {:ok, Tickets.list_scan_logs(event_id, opts)}
        else
          {:error, :unauthorized}
        end
    end
  end

  def scan_logs(_parent, _args, _resolution), do: {:error, :unauthenticated}

  # ===========================================================================
  # Mutations
  # ===========================================================================

  def create_ticket_type(_parent, %{event_id: event_id, input: input}, %{
        context: %{current_user: user}
      }) do
    case Tickets.create_ticket_type(user, event_id, input) do
      {:ok, ticket_type} -> {:ok, ticket_type}
      {:error, :not_found} -> {:error, "Event not found"}
      {:error, :unauthorized} -> {:error, :unauthorized}
      {:error, changeset} -> {:error, changeset}
    end
  end

  def create_ticket_type(_parent, _args, _resolution), do: {:error, :unauthenticated}

  def update_ticket_type(_parent, %{id: id, input: input}, %{context: %{current_user: user}}) do
    case Tickets.update_ticket_type(user, id, input) do
      {:ok, ticket_type} -> {:ok, ticket_type}
      {:error, :not_found} -> {:error, "Ticket type not found"}
      {:error, :unauthorized} -> {:error, :unauthorized}
      {:error, changeset} -> {:error, changeset}
    end
  end

  def update_ticket_type(_parent, _args, _resolution), do: {:error, :unauthenticated}

  def delete_ticket_type(_parent, %{id: id}, %{context: %{current_user: user}}) do
    case Tickets.delete_ticket_type(user, id) do
      {:ok, ticket_type} -> {:ok, ticket_type}
      {:error, :not_found} -> {:error, "Ticket type not found"}
      {:error, :unauthorized} -> {:error, :unauthorized}
      {:error, :has_tickets} -> {:error, "Cannot delete ticket type with sold tickets"}
    end
  end

  def delete_ticket_type(_parent, _args, _resolution), do: {:error, :unauthenticated}

  def purchase_tickets(_parent, %{input: input}, %{context: %{current_user: user}}) do
    items = Enum.map(input.items, fn item -> {item.ticket_type_id, item.quantity} end)

    user
    |> Tickets.purchase_tickets(input.event_id, items)
    |> map_purchase_result()
  end

  def purchase_tickets(_parent, _args, _resolution), do: {:error, :unauthenticated}

  defp map_purchase_result({:ok, order}), do: {:ok, order}
  defp map_purchase_result({:error, :event_not_found}), do: {:error, "Event not found"}

  defp map_purchase_result({:error, :event_not_published}),
    do: {:error, "Event is not available for purchase"}

  defp map_purchase_result({:error, {:ticket_type_not_found, id}}),
    do: {:error, "Ticket type #{id} not found"}

  defp map_purchase_result({:error, {:ticket_type_event_mismatch, id}}),
    do: {:error, "Ticket type #{id} does not belong to this event"}

  defp map_purchase_result({:error, {:not_enough_tickets, name}}),
    do: {:error, "Not enough tickets available for #{name}"}

  defp map_purchase_result({:error, {:invalid_quantity, _id}}),
    do: {:error, "Quantity must be a positive integer"}

  defp map_purchase_result({:error, reason}) when is_atom(reason),
    do: {:error, to_string(reason)}

  defp map_purchase_result({:error, %Ecto.Changeset{} = changeset}), do: {:error, changeset}

  def cancel_ticket(_parent, %{id: id}, %{context: %{current_user: user}}) do
    case Tickets.cancel_ticket(user, id) do
      {:ok, ticket} -> {:ok, ticket}
      {:error, :not_found} -> {:error, "Ticket not found"}
      {:error, :unauthorized} -> {:error, :unauthorized}
      {:error, :already_used} -> {:error, "Cannot cancel a used ticket"}
    end
  end

  def cancel_ticket(_parent, _args, _resolution), do: {:error, :unauthenticated}

  def confirm_demo_order(_parent, %{order_id: order_id}, %{context: %{current_user: user}}) do
    case Tickets.confirm_demo_order(user, order_id) do
      {:ok, order} -> {:ok, Repo.preload(order, :tickets)}
      {:error, :demo_disabled} -> {:error, "Demo checkout is disabled"}
      {:error, :not_found} -> {:error, "Order not found"}
      {:error, :unauthorized} -> {:error, :unauthorized}
      {:error, :already_paid} -> {:error, "Order is already paid"}
      {:error, :not_pending} -> {:error, "Order can no longer be paid"}
      {:error, :expired} -> {:error, "Order reservation expired"}
      {:error, %Ecto.Changeset{} = changeset} -> {:error, changeset}
    end
  end

  def confirm_demo_order(_parent, _args, _resolution), do: {:error, :unauthenticated}

  def create_scanner_token(_parent, %{event_id: event_id, input: input}, %{
        context: %{current_user: user}
      }) do
    case Tickets.create_scanner_token(user, event_id, input) do
      {:ok, scanner_token, raw_token} ->
        {:ok, %{scanner_token: scanner_token, raw_token: raw_token}}

      {:error, :not_found} ->
        {:error, "Event not found"}

      {:error, :unauthorized} ->
        {:error, :unauthorized}

      {:error, changeset} ->
        {:error, changeset}
    end
  end

  def create_scanner_token(_parent, _args, _resolution), do: {:error, :unauthenticated}

  def revoke_scanner_token(_parent, %{id: id}, %{context: %{current_user: user}}) do
    case Tickets.revoke_scanner_token(user, id) do
      {:ok, scanner_token} -> {:ok, scanner_token}
      {:error, :not_found} -> {:error, "Scanner token not found"}
      {:error, :unauthorized} -> {:error, :unauthorized}
    end
  end

  def revoke_scanner_token(_parent, _args, _resolution), do: {:error, :unauthenticated}

  defp resolve_ticket_id(id) do
    case Absinthe.Relay.Node.from_global_id(id, Schema) do
      {:ok, %{type: :ticket, id: internal_id}} -> {:ok, internal_id}
      _ -> {:ok, id}
    end
  end

  defp debug_agent_log(payload) do
    path = Path.expand("../../../../debug-474749.log", __DIR__)

    line =
      payload
      |> Map.put(:timestamp, System.system_time(:millisecond))
      |> Map.put(:sessionId, "474749")
      |> Jason.encode!()

    File.write!(path, line <> "\n", [:append])
  rescue
    _ -> :ok
  end
end
