defmodule ZenyWeb.Schema do
  use Absinthe.Schema
  use Absinthe.Relay.Schema, :modern

  @moduledoc """
  GraphQL schema definition for ZENY API.
  This is the main entry point for all GraphQL queries and mutations.
  """

  import_types ZenyWeb.Schema.Types.AuthTypes
  import_types ZenyWeb.Schema.Types.UserTypes
  import_types ZenyWeb.Schema.Types.CompanyTypes
  import_types ZenyWeb.Schema.Types.AuditTypes
  import_types ZenyWeb.Schema.Types.EventTypes
  import_types ZenyWeb.Schema.Types.TicketTypes
  import_types ZenyWeb.Schema.Types.AdminTypes
  import_types ZenyWeb.Schema.Types.EventConnection
  import_types ZenyWeb.Schema.Types.VenueConnection
  import_types ZenyWeb.Schema.Types.TicketConnection
  import_types ZenyWeb.Schema.Types.ConnectionTypes
  import_types ZenyWeb.Schema.Queries.AuthQueries
  import_types ZenyWeb.Schema.Queries.UserQueries
  import_types ZenyWeb.Schema.Queries.CompanyQueries
  import_types ZenyWeb.Schema.Queries.AuditQueries
  import_types ZenyWeb.Schema.Queries.EventQueries
  import_types ZenyWeb.Schema.Queries.TicketQueries
  import_types ZenyWeb.Schema.Queries.AdminQueries
  import_types ZenyWeb.Schema.Mutations.AuthMutations
  import_types ZenyWeb.Schema.Mutations.UserMutations
  import_types ZenyWeb.Schema.Mutations.CompanyMutations
  import_types ZenyWeb.Schema.Mutations.EventMutations
  import_types ZenyWeb.Schema.Mutations.TicketMutations

  alias Zeny.Events
  alias Zeny.Venues

  # ---------------------------------------------------------------------------
  # Dataloader
  # ---------------------------------------------------------------------------

  def context(ctx) do
    loader =
      Dataloader.new()
      |> Dataloader.add_source(:companies, Zeny.Companies.data())

    Map.put(ctx, :loader, loader)
  end

  def plugins do
    [Absinthe.Middleware.Dataloader | Absinthe.Plugin.defaults()]
  end

  node interface do
    resolve_type fn
      %Events.Event{}, _ -> :event
      %Venues.Venue{}, _ -> :venue
      _, _ -> nil
    end
  end

  query do
    @desc "Health check query"
    field :health, :string do
      resolve fn _, _ ->
        {:ok, "API is running"}
      end
    end

    node field do
      resolve fn %{type: type, id: id}, _ ->
        case type do
          :event ->
            {:ok, Events.get_event(id)}

          :venue ->
            {:ok, Venues.get_venue(id)}

          _ ->
            {:error, "Unknown node type"}
        end
      end
    end

    import_fields :auth_queries
    import_fields :user_queries
    import_fields :company_queries
    import_fields :audit_queries
    import_fields :event_queries
    import_fields :ticket_queries
    import_fields :admin_queries
  end

  mutation do
    import_fields :auth_mutations
    import_fields :user_mutations
    import_fields :company_mutations
    import_fields :event_mutations
    import_fields :ticket_mutations
  end

  # Prepend Locale middleware so resolvers execute with the correct Gettext locale,
  # and append ErrorTracker after every resolver so resolution errors emit telemetry
  # that feeds the Prometheus `zeny_graphql_error_count` counter.
  def middleware(middleware, _field, _object) do
    [ZenyWeb.Middleware.Locale | middleware] ++ [ZenyWeb.Middleware.ErrorTracker]
  end

  @doc """
  Custom Absinthe pipeline that injects depth and complexity validation phases
  before query execution.

  Injected phases (in order, before Resolution):
  - `ZenyWeb.Phase.QueryDepth`      — rejects queries deeper than 10 levels
  - `ZenyWeb.Phase.QueryComplexity` — rejects queries with cost > 200 points

  Requirements: 16.2, 16.3, 16.4
  """
  def pipeline(config, pipeline_opts) do
    config
    |> Absinthe.Plug.default_pipeline(pipeline_opts)
    |> Absinthe.Pipeline.insert_before(
      Absinthe.Phase.Document.Execution.Resolution,
      ZenyWeb.Phase.QueryDepth
    )
    |> Absinthe.Pipeline.insert_before(
      Absinthe.Phase.Document.Execution.Resolution,
      ZenyWeb.Phase.QueryComplexity
    )
  end

  # Subscription support (for future real-time features)
  # subscription do
  # end
end
