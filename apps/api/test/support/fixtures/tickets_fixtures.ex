defmodule Zeny.TicketsFixtures do
  @moduledoc "Test fixtures for the Tickets context."

  alias Zeny.Accounts
  alias Zeny.Companies
  alias Zeny.Events
  alias Zeny.Tickets

  @doc "Creates a user with valid default attributes."
  def create_user(overrides \\ %{}) do
    attrs =
      Map.merge(
        %{
          email: "user#{System.unique_integer([:positive])}@example.com",
          username: "user#{System.unique_integer([:positive])}",
          password: "Password1"
        },
        overrides
      )

    {:ok, user} = Accounts.register_user(attrs)
    user
  end

  @doc "Creates a company owned by `user` (assigns COMPANY_ADMIN role)."
  def create_company_for(user) do
    {:ok, %{company: company}} =
      Companies.create_company(user.id, %{
        name: "Co #{System.unique_integer([:positive])}",
        contact_email: "co#{System.unique_integer([:positive])}@co.com"
      })

    company
  end

  @doc "Creates and immediately publishes an event for the user/company."
  def create_published_event(user, company, attrs \\ %{}) do
    {:ok, event} =
      Events.create_event(
        user,
        company.id,
        Map.merge(
          %{
            title: "Event #{System.unique_integer([:positive])}",
            start_date: future(3600),
            end_date: future(7200)
          },
          attrs
        )
      )

    {:ok, event} = Events.publish_event(user, event.id)
    event
  end

  @doc "Creates a ticket type for an event with sane defaults."
  def create_ticket_type(user, event_id, attrs \\ %{}) do
    {:ok, ticket_type} =
      Tickets.create_ticket_type(
        user,
        event_id,
        Map.merge(
          %{
            name: "General",
            price: 1000,
            currency: "EUR",
            quantity: 100
          },
          attrs
        )
      )

    ticket_type
  end

  @doc "Creates a scanner token (returns the record + raw token value)."
  def create_scanner_token(user, event_id, attrs \\ %{}) do
    {:ok, scanner_token, raw_token} =
      Tickets.create_scanner_token(
        user,
        event_id,
        Map.merge(
          %{
            label: "Door #{System.unique_integer([:positive])}",
            valid_from: future(-3600),
            valid_until: future(3 * 3600)
          },
          attrs
        )
      )

    {scanner_token, raw_token}
  end

  defp future(offset_seconds) do
    DateTime.utc_now()
    |> DateTime.add(offset_seconds, :second)
    |> DateTime.truncate(:second)
  end
end
