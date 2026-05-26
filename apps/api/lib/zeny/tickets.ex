defmodule Zeny.Tickets do
  @moduledoc """
  Context module for ticket, order, and scanner operations.

  Handles ticket type management, ticket purchases, QR code generation,
  scanner token management, and scan validation.

  Requirements: 12.1
  """

  import Ecto.Query

  alias Zeny.Authorization
  alias Zeny.Events
  alias Zeny.Repo
  alias Zeny.Tickets.{Order, ScanLog, ScannerToken, Ticket, TicketType}

  require Logger

  @totp_period_seconds 30
  @totp_drift_steps -1..1

  # ===========================================================================
  # Ticket Types
  # ===========================================================================

  @doc "Gets a ticket type by ID."
  @spec get_ticket_type(binary()) :: TicketType.t() | nil
  def get_ticket_type(id), do: Repo.get(TicketType, id)

  @doc "Lists ticket types for an event."
  @spec list_ticket_types(binary()) :: [TicketType.t()]
  def list_ticket_types(event_id) do
    from(tt in TicketType, where: tt.event_id == ^event_id, order_by: [asc: tt.inserted_at])
    |> Repo.all()
  end

  @doc """
  Creates a ticket type for an event.

  The requesting user must have MANAGER role for the event's company.
  """
  @spec create_ticket_type(struct(), binary(), map()) ::
          {:ok, TicketType.t()} | {:error, :not_found | :unauthorized | Ecto.Changeset.t()}
  def create_ticket_type(user, event_id, attrs) do
    with {:ok, event} <- fetch_event(event_id),
         :ok <- authorize_manager(user, event.company_id) do
      %TicketType{}
      |> TicketType.creation_changeset(Map.put(attrs, :event_id, event_id))
      |> Repo.insert()
    end
  end

  @doc """
  Updates a ticket type.

  The requesting user must have MANAGER role for the event's company.
  """
  @spec update_ticket_type(struct(), binary(), map()) ::
          {:ok, TicketType.t()} | {:error, :not_found | :unauthorized | Ecto.Changeset.t()}
  def update_ticket_type(user, ticket_type_id, attrs) do
    with {:ok, ticket_type} <- fetch_ticket_type_with_event(ticket_type_id),
         :ok <- authorize_manager(user, ticket_type.event.company_id) do
      ticket_type
      |> TicketType.update_changeset(attrs)
      |> Repo.update()
    end
  end

  @doc """
  Deletes a ticket type.

  Only allowed if no tickets have been sold for this type.
  """
  @spec delete_ticket_type(struct(), binary()) ::
          {:ok, TicketType.t()} | {:error, :not_found | :unauthorized | :has_tickets}
  def delete_ticket_type(user, ticket_type_id) do
    with {:ok, ticket_type} <- fetch_ticket_type_with_event(ticket_type_id),
         :ok <- authorize_manager(user, ticket_type.event.company_id),
         :ok <- ensure_no_sold_tickets(ticket_type) do
      Repo.delete(ticket_type)
    end
  end

  # ===========================================================================
  # Orders
  # ===========================================================================

  @doc "Gets an order by ID."
  @spec get_order(binary()) :: Order.t() | nil
  def get_order(id), do: Repo.get(Order, id)

  @doc "Lists orders for a user."
  @spec list_user_orders(binary(), keyword()) :: [Order.t()]
  def list_user_orders(user_id, opts \\ []) do
    limit = Keyword.get(opts, :limit, 50)
    offset = Keyword.get(opts, :offset, 0)

    from(o in Order,
      where: o.user_id == ^user_id,
      order_by: [desc: o.inserted_at],
      limit: ^limit,
      offset: ^offset
    )
    |> Repo.all()
  end

  @doc """
  Lists all orders with optional cursor-based pagination.
  Used by the admin backoffice dashboard.
  """
  @spec list_all_orders(map()) :: {[Order.t()], boolean()}
  def list_all_orders(opts \\ %{}) do
    limit = min(Map.get(opts, :first, 20), 100)
    after_cursor = Map.get(opts, :after)

    paginate_orders(from(o in Order, order_by: [desc: o.id]), after_cursor, limit)
  end

  @doc """
  Lists orders for a single event with cursor-based pagination.
  Used by the backoffice event detail view (`eventOrders` query).
  """
  @spec list_event_orders(binary(), map()) :: {[Order.t()], boolean()}
  def list_event_orders(event_id, opts \\ %{}) do
    limit = min(Map.get(opts, :first, 20), 100)
    after_cursor = Map.get(opts, :after)

    query =
      from o in Order,
        where: o.event_id == ^event_id,
        order_by: [desc: o.id]

    paginate_orders(query, after_cursor, limit)
  end

  defp paginate_orders(query, after_cursor, limit) do
    query =
      case decode_order_cursor(after_cursor) do
        nil -> query
        after_id -> where(query, [o], o.id < ^after_id)
      end

    results = query |> limit(^(limit + 1)) |> Repo.all()
    has_next = length(results) > limit
    {Enum.take(results, limit), has_next}
  end

  defp decode_order_cursor(nil), do: nil

  defp decode_order_cursor(cursor) do
    case Base.decode64(cursor) do
      {:ok, decoded} -> decoded
      :error -> nil
    end
  end

  @doc """
  Creates a purchase order with ticket reservation.

  Atomically decrements available quantity and creates pending tickets.
  Tickets are reserved for 15 minutes (order expires_at).

  Returns `{:ok, order}` with preloaded tickets, or `{:error, reason}`.

  Possible error reasons:
  - `:event_not_found`
  - `:event_not_published`
  - `{:ticket_type_not_found, ticket_type_id}`
  - `{:ticket_type_event_mismatch, ticket_type_id}`
  - `{:not_enough_tickets, ticket_type_name}`
  - `{:invalid_quantity, ticket_type_id}`
  """
  @spec purchase_tickets(struct(), binary(), [{binary(), pos_integer()}]) ::
          {:ok, Order.t()} | {:error, atom() | tuple() | Ecto.Changeset.t()}
  def purchase_tickets(user, event_id, items) do
    Repo.transaction(fn -> do_purchase(user, event_id, items) end)
  end

  defp do_purchase(user, event_id, items) do
    case fetch_published_event(event_id) do
      {:ok, event} -> do_purchase_with_event(user, event, items)
      {:error, reason} -> Repo.rollback(reason)
    end
  end

  defp do_purchase_with_event(user, event, items) do
    case prepare_order_items(items, event.id) do
      {:ok, total_amount, currency, tickets_attrs} ->
        build_order_from_items(user, event.id, total_amount, currency, tickets_attrs)

      {:error, reason} ->
        Repo.rollback(reason)
    end
  end

  defp build_order_from_items(user, event_id, total_amount, currency, tickets_attrs) do
    order = create_order_record(user, event_id, total_amount, currency)
    tickets = create_ticket_records(tickets_attrs, order, user, event_id, total_amount)
    order = maybe_mark_free_order_paid(order, total_amount)
    if total_amount == 0, do: schedule_confirmation_email(order.id)

    # In DEMO mode we never touch Stripe: the order stays pending and the
    # `confirmDemoOrder` mutation confirms it. In normal mode we create a
    # Stripe PaymentIntent (real or mock) so the client can pay.
    order_with_intent =
      if demo_mode?() do
        order
      else
        maybe_create_payment_intent(order, total_amount, currency)
      end

    %{order_with_intent | tickets: tickets}
  end

  @doc false
  @spec demo_mode?() :: boolean()
  def demo_mode?, do: Application.get_env(:zeny, :demo_mode, false) == true

  defp maybe_create_payment_intent(order, 0, _currency), do: order

  defp maybe_create_payment_intent(order, amount, currency) do
    case Zeny.Payments.Stripe.create_payment_intent(amount, currency, %{
           order_id: order.id,
           event_id: order.event_id
         }) do
      {:ok, %{payment_intent_id: intent_id, client_secret: secret}} ->
        # Persist the intent id so we can correlate webhook events back to the order.
        {:ok, persisted} =
          order
          |> Order.payment_changeset(%{
            status: "pending",
            payment_id: intent_id,
            payment_provider: "stripe"
          })
          |> Repo.update()

        # Attach the client_secret to the in-memory struct only.
        Map.put(persisted, :client_secret, secret)

      {:error, reason} ->
        # Abort the whole purchase: without a client_secret the user cannot pay,
        # and we must not leave reserved stock + pending tickets behind. Rolling
        # back releases the atomic reservation made earlier in this transaction.
        Logger.warning(
          "Stripe PaymentIntent creation failed for order #{order.id}: #{inspect(reason)}. " <>
            "Rolling back purchase to release reserved stock."
        )

        Repo.rollback(:payment_intent_failed)
    end
  end

  defp fetch_published_event(event_id) do
    case Events.get_event(event_id) do
      nil -> {:error, :event_not_found}
      %{visibility: "published"} = event -> {:ok, event}
      _event -> {:error, :event_not_published}
    end
  end

  defp create_order_record(user, event_id, total_amount, currency) do
    order_attrs = %{
      user_id: user.id,
      event_id: event_id,
      total_amount: total_amount,
      currency: currency,
      payment_provider: if(total_amount == 0, do: "free", else: nil),
      expires_at:
        DateTime.utc_now() |> DateTime.add(15 * 60, :second) |> DateTime.truncate(:second)
    }

    %Order{}
    |> Order.creation_changeset(order_attrs)
    |> Repo.insert!()
  end

  defp create_ticket_records(tickets_attrs, order, user, event_id, total_amount) do
    Enum.map(tickets_attrs, fn ticket_attrs ->
      %Ticket{}
      |> Ticket.creation_changeset(
        Map.merge(ticket_attrs, %{
          order_id: order.id,
          user_id: user.id,
          status: if(total_amount == 0, do: "active", else: "pending"),
          qr_code_hash: generate_qr_hash(ticket_attrs.ticket_type_id, event_id),
          totp_secret_encrypted: generate_totp_secret()
        })
      )
      |> Repo.insert!()
    end)
  end

  defp maybe_mark_free_order_paid(order, 0) do
    order |> Order.status_changeset("paid") |> Repo.update!()
  end

  defp maybe_mark_free_order_paid(order, _amount), do: order

  @doc """
  Confirms payment for an order (called by webhook or after Stripe confirmation).

  Activates all pending tickets in the order and enqueues a confirmation email.
  """
  @spec confirm_payment(binary(), map()) ::
          {:ok, Order.t()}
          | {:error, :not_found | :already_paid | :not_pending | :expired | Ecto.Changeset.t()}
  def confirm_payment(order_id, payment_attrs) do
    case get_order(order_id) do
      nil ->
        {:error, :not_found}

      %{status: "paid"} ->
        {:error, :already_paid}

      # Only a pending order can be confirmed. A failed/expired/refunded order
      # may have already released its reserved stock (via OrderExpirationWorker),
      # so marking it "paid" would leave the buyer without active tickets.
      %{status: status} when status != "pending" ->
        {:error, :not_pending}

      order ->
        if order_expired?(order) do
          {:error, :expired}
        else
          do_confirm_payment(order, payment_attrs)
        end
    end
  end

  defp do_confirm_payment(order, payment_attrs) do
    result =
      Repo.transaction(fn ->
        updated_order =
          order
          |> Order.payment_changeset(Map.merge(payment_attrs, %{status: "paid"}))
          |> Repo.update!()

        from(t in Ticket, where: t.order_id == ^order.id and t.status == "pending")
        |> Repo.update_all(
          set: [
            status: "active",
            updated_at: DateTime.utc_now() |> DateTime.truncate(:second)
          ]
        )

        updated_order
      end)

    case result do
      {:ok, updated_order} ->
        schedule_confirmation_email(updated_order.id)
        # Push the freshly activated tickets to any connected scanners so their
        # pre-loaded caches recognise them without a manual full refresh.
        broadcast_tickets_added(updated_order)
        {:ok, updated_order}

      error ->
        error
    end
  end

  defp order_expired?(%{expires_at: nil}), do: false

  defp order_expired?(%{expires_at: expires_at}) do
    DateTime.compare(DateTime.utc_now(), expires_at) == :gt
  end

  defp broadcast_tickets_added(order) do
    from(t in Ticket,
      where: t.order_id == ^order.id and t.status == "active",
      preload: [:user, :ticket_type]
    )
    |> Repo.all()
    |> Enum.each(fn ticket ->
      event_id = ticket.ticket_type.event_id

      entry = %{
        hash: compute_ticket_hash(ticket.id, event_id),
        # Sent only to scanners authenticated on the event channel. Scanners
        # need the secret to reject stale QR screenshots while offline.
        totpSecret: ticket.totp_secret_encrypted,
        tierName: ticket.ticket_type.name,
        holderName: truncate_name(ticket.user),
        isTransferred: Map.get(ticket.metadata || %{}, "transferred", false)
      }

      ZenyWeb.ScannerChannel.broadcast_ticket_added(event_id, entry)
    end)

    :ok
  end

  @doc """
  Confirms an order in DEMO mode without going through Stripe.

  Reuses `confirm_payment/2` (marking the order paid and activating tickets)
  but is only available when `config :zeny, :demo_mode` is enabled and the
  order belongs to the requesting user. Used by the web and mobile demo
  checkout so a live demo never depends on Stripe being reachable.
  """
  @spec confirm_demo_order(struct(), binary()) ::
          {:ok, Order.t()}
          | {:error,
             :demo_disabled
             | :not_found
             | :unauthorized
             | :already_paid
             | :not_pending
             | :expired
             | Ecto.Changeset.t()}
  def confirm_demo_order(user, order_id) do
    if demo_mode?() do
      case get_order(order_id) do
        nil ->
          {:error, :not_found}

        %{user_id: uid} when uid != user.id ->
          {:error, :unauthorized}

        _order ->
          confirm_payment(order_id, %{
            payment_provider: "demo",
            payment_id: "demo_#{order_id}"
          })
      end
    else
      {:error, :demo_disabled}
    end
  end

  @doc """
  Marks an order as failed (e.g. payment declined). Releases reserved stock
  by decrementing sold_count for every pending ticket belonging to the order.
  """
  @spec fail_order(binary(), map()) ::
          {:ok, Order.t()} | {:error, :not_found | Ecto.Changeset.t()}
  def fail_order(order_id, attrs \\ %{}) do
    case get_order(order_id) do
      nil -> {:error, :not_found}
      order -> Repo.transaction(fn -> do_fail_order(order, attrs) end)
    end
  end

  defp do_fail_order(order, attrs) do
    release_reserved_stock(order.id)
    {:ok, updated} = update_failed_order(order, attrs)
    updated
  end

  defp update_failed_order(order, attrs) when map_size(attrs) == 0 do
    order |> Order.status_changeset("failed") |> Repo.update()
  end

  defp update_failed_order(order, attrs) do
    order
    |> Order.payment_changeset(Map.merge(attrs, %{status: "failed"}))
    |> Repo.update()
  end

  defp release_reserved_stock(order_id) do
    pending_tickets =
      from(t in Ticket,
        where: t.order_id == ^order_id and t.status == "pending",
        select: t.ticket_type_id
      )
      |> Repo.all()

    pending_tickets
    |> Enum.frequencies()
    |> Enum.each(fn {ticket_type_id, count} ->
      from(tt in TicketType, where: tt.id == ^ticket_type_id)
      |> Repo.update_all(inc: [sold_count: -count])
    end)

    from(t in Ticket, where: t.order_id == ^order_id and t.status == "pending")
    |> Repo.update_all(
      set: [
        status: "cancelled",
        updated_at: DateTime.utc_now() |> DateTime.truncate(:second)
      ]
    )
  end

  defp schedule_confirmation_email(order_id) do
    case Zeny.Workers.TicketConfirmationWorker.new_confirmation(order_id)
         |> Oban.insert() do
      {:ok, _} ->
        :ok

      {:error, reason} ->
        Logger.warning(
          "Failed to enqueue ticket confirmation for order #{order_id}: #{inspect(reason)}"
        )

        :error
    end
  end

  # ===========================================================================
  # Tickets
  # ===========================================================================

  @doc "Gets a ticket by ID."
  @spec get_ticket(binary()) :: Ticket.t() | nil
  def get_ticket(id), do: Repo.get(Ticket, id)

  @doc """
  Builds the current scanner-compatible QR payload for an active ticket.

  The raw TOTP secret never leaves the server. Clients receive only the
  short-lived JSON payload that scanners already validate:
  `{"ticketId":"...","eventId":"...","totp":"123456"}`.
  """
  @spec current_qr_payload(Ticket.t()) ::
          {:ok, map()} | {:error, :invalid_status | :missing_totp_secret}
  def current_qr_payload(%Ticket{status: "active"} = ticket) do
    ticket = Repo.preload(ticket, :ticket_type)
    now = System.os_time(:second)
    expires_at_unix = (div(now, @totp_period_seconds) + 1) * @totp_period_seconds

    with event_id when is_binary(event_id) <- ticket.ticket_type && ticket.ticket_type.event_id,
         secret when is_binary(secret) <- ticket.totp_secret_encrypted,
         {:ok, decoded_secret} <- Base.decode32(secret, padding: false) do
      totp =
        NimbleTOTP.verification_code(
          decoded_secret,
          time: now,
          period: @totp_period_seconds
        )

      payload = %{"ticketId" => ticket.id, "eventId" => event_id, "totp" => totp}

      {:ok,
       %{
         payload: Jason.encode!(payload),
         ticket_id: ticket.id,
         event_id: event_id,
         totp: totp,
         expires_at: DateTime.from_unix!(expires_at_unix)
       }}
    else
      _ -> {:error, :missing_totp_secret}
    end
  end

  def current_qr_payload(%Ticket{}), do: {:error, :invalid_status}

  @doc "Lists tickets for a user."
  @spec list_user_tickets(binary(), keyword()) :: [Ticket.t()]
  def list_user_tickets(user_id, opts \\ []) do
    limit = Keyword.get(opts, :limit, 50)
    offset = Keyword.get(opts, :offset, 0)

    from(t in Ticket,
      where: t.user_id == ^user_id,
      join: tt in assoc(t, :ticket_type),
      preload: [ticket_type: {tt, event: :venue}],
      order_by: [desc: t.inserted_at],
      limit: ^limit,
      offset: ^offset
    )
    |> Repo.all()
  end

  @doc "Lists tickets for an event (for scanner hash cache generation)."
  @spec list_event_tickets(binary(), keyword()) :: [Ticket.t()]
  def list_event_tickets(event_id, opts \\ []) do
    status = Keyword.get(opts, :status, "active")

    from(t in Ticket,
      join: tt in assoc(t, :ticket_type),
      where: tt.event_id == ^event_id and t.status == ^status,
      preload: [ticket_type: tt, user: []]
    )
    |> Repo.all()
  end

  @doc """
  Validates a ticket (marks as used).

  Used by online scanner verification.
  """
  @spec validate_ticket(binary(), binary()) ::
          {:ok, Ticket.t()} | {:error, :not_found | :already_used | :invalid_status}
  def validate_ticket(ticket_id, validated_by) do
    with {:ok, _uuid} <- Ecto.UUID.cast(ticket_id) do
      Repo.transaction(fn ->
        ticket =
          from(t in Ticket, where: t.id == ^ticket_id, lock: "FOR UPDATE")
          |> Repo.one()

        case ticket do
          nil ->
            Repo.rollback(:not_found)

          %{status: "used"} ->
            Repo.rollback(:already_used)

          %{status: "active"} = active_ticket ->
            active_ticket
            |> Ticket.validate_changeset(%{
              status: "used",
              validated_at: DateTime.utc_now() |> DateTime.truncate(:second),
              validated_by: validated_by
            })
            |> Repo.update()
            |> case do
              {:ok, updated_ticket} -> updated_ticket
              {:error, changeset} -> Repo.rollback(changeset)
            end

          _ticket ->
            Repo.rollback(:invalid_status)
        end
      end)
      |> case do
        {:ok, %Ticket{} = ticket} -> {:ok, ticket}
        {:error, reason} -> {:error, reason}
      end
    else
      :error -> {:error, :not_found}
    end
  end

  @doc "Cancels a ticket."
  @spec cancel_ticket(struct(), binary()) ::
          {:ok, Ticket.t()} | {:error, :not_found | :unauthorized | :already_used}
  def cancel_ticket(user, ticket_id) do
    case get_ticket(ticket_id) do
      nil ->
        {:error, :not_found}

      %{user_id: uid} = ticket when uid == user.id ->
        do_cancel_ticket(ticket)

      _ticket ->
        {:error, :unauthorized}
    end
  end

  defp do_cancel_ticket(%{status: "used"}), do: {:error, :already_used}
  defp do_cancel_ticket(%{status: "cancelled"} = ticket), do: {:ok, ticket}

  defp do_cancel_ticket(ticket) do
    case ticket |> Ticket.status_changeset("cancelled") |> Repo.update() do
      {:ok, updated_ticket} ->
        broadcast_ticket_invalidation(updated_ticket)
        {:ok, updated_ticket}

      error ->
        error
    end
  end

  defp broadcast_ticket_invalidation(ticket) do
    ticket_with_type = Repo.preload(ticket, :ticket_type)
    event_id = ticket_with_type.ticket_type.event_id
    hash = compute_ticket_hash(ticket.id, event_id)
    ZenyWeb.ScannerChannel.broadcast_ticket_invalidated(event_id, hash)
  end

  # ===========================================================================
  # Scanner Tokens
  # ===========================================================================

  @doc "Gets a scanner token by ID."
  @spec get_scanner_token(binary()) :: ScannerToken.t() | nil
  def get_scanner_token(id), do: Repo.get(ScannerToken, id)

  @doc "Lists scanner tokens for an event."
  @spec list_scanner_tokens(binary()) :: [ScannerToken.t()]
  def list_scanner_tokens(event_id) do
    from(st in ScannerToken,
      where: st.event_id == ^event_id,
      order_by: [asc: st.inserted_at]
    )
    |> Repo.all()
  end

  @doc """
  Creates a scanner token for an event.

  The raw token is returned only once — it is stored hashed.
  """
  @spec create_scanner_token(struct(), binary(), map()) ::
          {:ok, ScannerToken.t(), String.t()}
          | {:error, :not_found | :unauthorized | Ecto.Changeset.t()}
  def create_scanner_token(user, event_id, attrs) do
    with {:ok, event} <- fetch_event(event_id),
         :ok <- authorize_manager(user, event.company_id) do
      raw_token = Map.get(attrs, :token) || generate_scanner_token_value()
      token_hash = hash_scanner_token(raw_token)

      result =
        %ScannerToken{}
        |> ScannerToken.creation_changeset(
          Map.merge(attrs, %{
            event_id: event_id,
            token_hash: token_hash,
            created_by_id: user.id
          })
        )
        |> Repo.insert()

      case result do
        {:ok, scanner_token} -> {:ok, scanner_token, raw_token}
        {:error, changeset} -> {:error, changeset}
      end
    end
  end

  @doc "Revokes a scanner token."
  @spec revoke_scanner_token(struct(), binary()) ::
          {:ok, ScannerToken.t()} | {:error, :not_found | :unauthorized}
  def revoke_scanner_token(user, scanner_token_id) do
    with {:ok, scanner_token} <- fetch_scanner_token_with_event(scanner_token_id),
         :ok <- authorize_manager(user, scanner_token.event.company_id) do
      case scanner_token |> ScannerToken.revoke_changeset() |> Repo.update() do
        {:ok, revoked_token} ->
          # Broadcast revocation to connected scanners (< 1 second)
          ZenyWeb.ScannerChannel.broadcast_token_revoked(
            scanner_token.event_id,
            scanner_token_id
          )

          {:ok, revoked_token}

        error ->
          error
      end
    end
  end

  @doc """
  Activates a scanner by verifying the raw token.

  Returns the scanner token record if valid, or an error.
  """
  @spec activate_scanner(String.t()) ::
          {:ok, ScannerToken.t()} | {:error, :invalid | :expired | :not_yet_valid | :revoked}
  def activate_scanner(raw_token) do
    token_hash = hash_scanner_token(raw_token)
    now = DateTime.utc_now()

    case Repo.get_by(ScannerToken, token_hash: token_hash) do
      nil ->
        {:error, :invalid}

      %{revoked_at: revoked_at} when not is_nil(revoked_at) ->
        {:error, :revoked}

      %{valid_from: valid_from, valid_until: valid_until} = token ->
        cond do
          DateTime.compare(now, valid_from) == :lt ->
            {:error, :not_yet_valid}

          DateTime.compare(now, valid_until) == :gt ->
            {:error, :expired}

          true ->
            {:ok, Repo.preload(token, :event)}
        end
    end
  end

  # ===========================================================================
  # Scan Logs
  # ===========================================================================

  @doc "Creates a scan log entry."
  @spec create_scan_log(map()) :: {:ok, ScanLog.t()} | {:error, Ecto.Changeset.t()}
  def create_scan_log(attrs) do
    %ScanLog{}
    |> ScanLog.creation_changeset(attrs)
    |> Repo.insert()
  end

  @doc "Lists scan logs for an event."
  @spec list_scan_logs(binary(), keyword()) :: [ScanLog.t()]
  def list_scan_logs(event_id, opts \\ []) do
    limit = Keyword.get(opts, :limit, 100)
    offset = Keyword.get(opts, :offset, 0)

    from(sl in ScanLog,
      where: sl.event_id == ^event_id,
      order_by: [desc: sl.scanned_at],
      limit: ^limit,
      offset: ^offset
    )
    |> Repo.all()
  end

  @doc """
  Syncs offline scans from a scanner device.

  Processes each scan, detects conflicts (duplicate validations),
  and returns results per scan.
  """
  @spec sync_scans([map()]) :: {:ok, [map()]}
  def sync_scans(scans) do
    now = DateTime.utc_now() |> DateTime.truncate(:second)

    results =
      Enum.map(scans, fn scan ->
        result = process_offline_scan(scan, now)
        %{id: scan[:id] || scan["id"], result: result}
      end)

    {:ok, results}
  end

  # ===========================================================================
  # Hash Cache Generation
  # ===========================================================================

  @doc """
  Generates the hash cache for a scanner token's event.

  Returns a plain map of cache entries plus metadata (pre-encryption).
  Use `encrypted_hash_cache/2` for the wire format that includes the pepper.
  """
  @spec generate_hash_cache(ScannerToken.t()) :: map()
  def generate_hash_cache(scanner_token) do
    scanner_token = Repo.preload(scanner_token, event: [:venue])
    tickets = list_event_tickets(scanner_token.event_id, status: "active")

    entries =
      Enum.map(tickets, fn ticket ->
        ticket = Repo.preload(ticket, [:user, :ticket_type])

        %{
          hash: compute_ticket_hash(ticket.id, scanner_token.event_id),
          # This secret is only included inside the AES-256-GCM cache
          # plaintext. Offline scanners use it to validate QR freshness.
          totpSecret: ticket.totp_secret_encrypted,
          tierName: ticket.ticket_type.name,
          holderName: truncate_name(ticket.user),
          isTransferred: Map.get(ticket.metadata, "transferred", false)
        }
      end)

    venue_label =
      if scanner_token.event.venue do
        "#{scanner_token.event.venue.name}"
      else
        ""
      end

    %{
      eventId: scanner_token.event_id,
      eventName: scanner_token.event.title,
      venueLabel: venue_label,
      tokenLabel: scanner_token.label,
      tokenPrefix: String.slice(scanner_token.label, 0, 3),
      entranceZone: scanner_token.entrance_zone,
      entries: entries,
      generatedAt: DateTime.utc_now() |> DateTime.truncate(:second),
      validUntil: DateTime.add(scanner_token.valid_until, 3 * 3600, :second),
      schemaVersion: "1.0"
    }
  end

  @doc """
  Generates the hash cache and returns it AES-256-GCM encrypted.

  The plaintext payload includes the server pepper so the scanner can
  recompute hashes locally for offline validation. The cache key is
  derived from the raw scanner token via HKDF-SHA256 — neither the key
  nor the pepper ever travel in plaintext over the wire.

  Returns `{:ok, ciphertext_envelope_json}` or `{:error, reason}`.
  """
  @spec encrypted_hash_cache(ScannerToken.t(), String.t()) ::
          {:ok, String.t()} | {:error, atom()}
  def encrypted_hash_cache(scanner_token, raw_token) do
    cache = generate_hash_cache(scanner_token)
    pepper = Application.get_env(:zeny, :scanner_pepper, "")

    plaintext_payload =
      cache
      |> Map.put(:pepper, pepper)
      |> Jason.encode!()

    key =
      Zeny.Tickets.CacheCrypto.derive_cache_key(raw_token, Zeny.Tickets.CacheCrypto.master_key())

    Zeny.Tickets.CacheCrypto.encrypt(plaintext_payload, key)
  end

  # ===========================================================================
  # Online Ticket Verification
  # ===========================================================================

  @doc """
  Verifies a ticket scan online.

  Validates the QR payload, checks ticket status, and marks as used.
  Returns the scan result.
  """
  @spec verify_scan(map(), ScannerToken.t()) ::
          {:ok, :valid, Ticket.t()} | {:ok, :already_used} | {:ok, :invalid}
  def verify_scan(%{"ticketId" => ticket_id, "eventId" => event_id} = payload, scanner_token) do
    with :ok <- validate_scan_uuid(ticket_id),
         :ok <- validate_scan_uuid(event_id) do
      case get_ticket(ticket_id) do
        nil ->
          log_scan(nil, event_id, scanner_token, "invalid")
          {:ok, :invalid}

        ticket ->
          do_verify_ticket(ticket, event_id, payload, scanner_token)
      end
    else
      {:error, :invalid_uuid} ->
        log_invalid_scan_payload(event_id, scanner_token)
        {:ok, :invalid}
    end
  end

  def verify_scan(_payload, _scanner_token), do: {:ok, :invalid}

  defp do_verify_ticket(ticket, event_id, payload, scanner_token) do
    ticket = Repo.preload(ticket, :ticket_type)

    cond do
      scanner_token.event_id != event_id ->
        log_scan(ticket.id, event_id, scanner_token, "invalid")
        {:ok, :invalid}

      ticket.ticket_type.event_id != event_id ->
        log_scan(ticket.id, event_id, scanner_token, "invalid")
        {:ok, :invalid}

      not valid_ticket_totp?(ticket, Map.get(payload, "totp")) ->
        log_scan(ticket.id, event_id, scanner_token, "invalid")
        {:ok, :invalid}

      true ->
        verify_ticket_status(ticket, event_id, scanner_token)
    end
  end

  defp verify_ticket_status(%{status: "active"} = ticket, event_id, scanner_token) do
    case validate_ticket(ticket.id, scanner_token.label) do
      {:ok, updated_ticket} ->
        log_scan(ticket.id, event_id, scanner_token, "valid")
        increment_scanner_count(scanner_token)
        {:ok, :valid, updated_ticket}

      {:error, :already_used} ->
        log_scan(ticket.id, event_id, scanner_token, "already_used")
        {:ok, :already_used}

      {:error, _} ->
        log_scan(ticket.id, event_id, scanner_token, "invalid")
        {:ok, :invalid}
    end
  end

  defp verify_ticket_status(%{status: "used"} = ticket, event_id, scanner_token) do
    log_scan(ticket.id, event_id, scanner_token, "already_used")
    {:ok, :already_used}
  end

  defp verify_ticket_status(ticket, event_id, scanner_token) do
    log_scan(ticket.id, event_id, scanner_token, "invalid")
    {:ok, :invalid}
  end

  # ===========================================================================
  # Private Helpers — Authorization & Fetching
  # ===========================================================================

  defp fetch_event(event_id) do
    case Events.get_event(event_id) do
      nil -> {:error, :not_found}
      event -> {:ok, event}
    end
  end

  defp authorize_manager(user, company_id) do
    if Authorization.has_permission?(user, company_id, "MANAGER") do
      :ok
    else
      {:error, :unauthorized}
    end
  end

  defp fetch_ticket_type_with_event(ticket_type_id) do
    case get_ticket_type(ticket_type_id) do
      nil -> {:error, :not_found}
      ticket_type -> {:ok, Repo.preload(ticket_type, :event)}
    end
  end

  defp ensure_no_sold_tickets(%{sold_count: count}) when count > 0, do: {:error, :has_tickets}
  defp ensure_no_sold_tickets(_ticket_type), do: :ok

  defp fetch_scanner_token_with_event(scanner_token_id) do
    case get_scanner_token(scanner_token_id) do
      nil -> {:error, :not_found}
      scanner_token -> {:ok, Repo.preload(scanner_token, event: [])}
    end
  end

  # ===========================================================================
  # Private Helpers — Crypto & Utilities
  # ===========================================================================

  defp prepare_order_items(items, event_id) do
    Enum.reduce_while(items, {:ok, 0, "EUR", []}, fn {ticket_type_id, quantity},
                                                     {:ok, total, _currency, attrs} ->
      case process_purchase_item(ticket_type_id, quantity, event_id) do
        {:ok, ticket_type, new_attrs} ->
          {:cont,
           {:ok, total + ticket_type.price * quantity, ticket_type.currency, attrs ++ new_attrs}}

        {:error, _reason} = error ->
          {:halt, error}
      end
    end)
    |> case do
      {:ok, total, currency, attrs} -> {:ok, total, currency, attrs}
      {:error, _reason} = error -> error
    end
  end

  defp process_purchase_item(ticket_type_id, quantity, event_id) when quantity > 0 do
    with {:ok, ticket_type} <- fetch_ticket_type_for_purchase(ticket_type_id),
         :ok <- ensure_ticket_type_in_event(ticket_type, event_id),
         :ok <- atomic_reserve(ticket_type_id, quantity, ticket_type) do
      new_attrs = for _ <- 1..quantity, do: %{ticket_type_id: ticket_type_id}
      {:ok, ticket_type, new_attrs}
    end
  end

  defp process_purchase_item(ticket_type_id, _quantity, _event_id) do
    {:error, {:invalid_quantity, ticket_type_id}}
  end

  defp fetch_ticket_type_for_purchase(ticket_type_id) do
    case get_ticket_type(ticket_type_id) do
      nil -> {:error, {:ticket_type_not_found, ticket_type_id}}
      ticket_type -> {:ok, ticket_type}
    end
  end

  defp ensure_ticket_type_in_event(%{event_id: event_id}, event_id), do: :ok

  defp ensure_ticket_type_in_event(%{id: id}, _event_id),
    do: {:error, {:ticket_type_event_mismatch, id}}

  # Atomically increments sold_count using a single SQL statement guarded by
  # a `quantity - sold_count >= ?` predicate. This serialises concurrent
  # purchases at the row level: only one transaction can succeed in
  # decrementing remaining stock when supply is tight.
  defp atomic_reserve(ticket_type_id, quantity, ticket_type) do
    {affected, _} =
      from(tt in TicketType,
        where: tt.id == ^ticket_type_id and tt.quantity - tt.sold_count >= ^quantity
      )
      |> Repo.update_all(inc: [sold_count: quantity])

    if affected == 1 do
      :ok
    else
      {:error, {:not_enough_tickets, ticket_type.name}}
    end
  end

  defp generate_qr_hash(ticket_type_id, event_id) do
    data = "#{Ecto.UUID.generate()}:#{ticket_type_id}:#{event_id}"
    :crypto.hash(:sha256, data) |> Base.encode16(case: :lower)
  end

  defp generate_totp_secret do
    :crypto.strong_rand_bytes(20) |> Base.encode32(padding: false)
  end

  defp valid_ticket_totp?(%{totp_secret_encrypted: encoded_secret}, totp)
       when is_binary(encoded_secret) and is_binary(totp) do
    with {:ok, secret} <- Base.decode32(encoded_secret, padding: false) do
      now = System.os_time(:second)
      code = String.trim(totp)

      Enum.any?(@totp_drift_steps, fn drift_step ->
        NimbleTOTP.valid?(
          secret,
          code,
          time: now + drift_step * @totp_period_seconds,
          period: @totp_period_seconds
        )
      end)
    else
      _ -> false
    end
  end

  defp valid_ticket_totp?(_ticket, _totp), do: false

  defp validate_scan_uuid(value) when is_binary(value) do
    case Ecto.UUID.cast(value) do
      {:ok, _uuid} -> :ok
      :error -> {:error, :invalid_uuid}
    end
  end

  defp validate_scan_uuid(_value), do: {:error, :invalid_uuid}

  defp generate_scanner_token_value do
    # Generate a short, human-readable token (6-8 chars, alphanumeric uppercase)
    :crypto.strong_rand_bytes(4)
    |> Base.encode32(padding: false)
    |> String.slice(0, 6)
    |> String.upcase()
  end

  defp hash_scanner_token(raw_token) do
    normalized = raw_token |> String.trim() |> String.upcase()
    salt = Application.get_env(:zeny, :scanner_token_salt, "zeny_scanner_salt")
    :crypto.hash(:sha256, normalized <> salt) |> Base.encode16(case: :lower)
  end

  @doc false
  def compute_ticket_hash(ticket_id, event_id) do
    pepper = Application.get_env(:zeny, :scanner_pepper, "zeny_scanner_pepper")
    :crypto.hash(:sha256, "#{ticket_id}#{event_id}#{pepper}") |> Base.encode16(case: :lower)
  end

  defp truncate_name(%{username: username})
       when is_binary(username) and byte_size(username) > 0 do
    first = String.first(username) |> String.upcase()
    "#{first}. #{String.slice(username, 1, 5)}"
  end

  defp truncate_name(_user), do: "Attendee"

  defp log_scan(ticket_id, event_id, scanner_token, result) do
    create_scan_log(%{
      ticket_id: ticket_id,
      event_id: event_id,
      scanner_token_id: scanner_token.id,
      device_id: nil,
      result: result,
      method: "qr",
      scanned_at: DateTime.utc_now() |> DateTime.truncate(:second)
    })
  end

  defp log_invalid_scan_payload(event_id, scanner_token) do
    log_event_id =
      case Ecto.UUID.cast(event_id) do
        {:ok, _uuid} -> event_id
        :error -> scanner_token.event_id
      end

    log_scan(nil, log_event_id, scanner_token, "invalid")
  end

  defp increment_scanner_count(scanner_token) do
    scanner_token
    |> ScannerToken.scan_changeset()
    |> Repo.update()
  end

  defp process_offline_scan(scan, synced_at) do
    params = extract_scan_params(scan)
    ticket = if params.ticket_id, do: get_ticket(params.ticket_id)
    result = determine_offline_scan_result(ticket, params.device_id)

    create_scan_log(%{
      ticket_id: params.ticket_id,
      event_id: params.event_id,
      scanner_token_id: params.scanner_token_id,
      device_id: params.device_id,
      result: result,
      method: "qr",
      scanned_at: params.scanned_at || synced_at,
      synced_at: synced_at,
      metadata: %{local_result: params.local_result}
    })

    result
  end

  defp extract_scan_params(scan) do
    %{
      ticket_id: scan_field(scan, [:ticket_id, "ticketId", "ticket_id"]),
      event_id: scan_field(scan, [:event_id, "eventId", "event_id"]),
      scanner_token_id: scan_field(scan, [:token_id, "tokenId", "token_id"]),
      device_id: scan_field(scan, [:device_id, "deviceId", "device_id"]),
      scanned_at: parse_datetime(scan_field(scan, [:scanned_at, "scannedAt", "scanned_at"])),
      local_result: scan_field(scan, [:result, "result"])
    }
  end

  defp scan_field(scan, keys) do
    Enum.find_value(keys, fn key -> Map.get(scan, key) end)
  end

  defp determine_offline_scan_result(nil, _device_id), do: "not_in_cache"

  defp determine_offline_scan_result(%{status: "used", validated_by: vb}, device_id)
       when vb == device_id, do: "valid"

  defp determine_offline_scan_result(%{status: "used"}, _device_id), do: "conflict"

  defp determine_offline_scan_result(%{status: "active"} = ticket, device_id) do
    case validate_ticket(ticket.id, device_id || "offline") do
      {:ok, _} -> "valid"
      {:error, :already_used} -> "conflict"
      _ -> "invalid"
    end
  end

  defp determine_offline_scan_result(_ticket, _device_id), do: "invalid"

  defp parse_datetime(nil), do: nil
  defp parse_datetime(%DateTime{} = dt), do: dt

  defp parse_datetime(str) when is_binary(str) do
    case DateTime.from_iso8601(str) do
      {:ok, dt, _} -> dt
      _ -> nil
    end
  end

  defp parse_datetime(_), do: nil
end
