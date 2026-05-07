defmodule ZenyWeb.Middleware.ErrorTracker do
  @moduledoc """
  Absinthe middleware that emits telemetry for GraphQL resolution errors.
  Feeds the `zeny_graphql_error_count` Prometheus counter used in the
  ZENY performance dashboard (Grafana panel "GraphQL Errors").

  Must be appended after resolvers via `def middleware/3` in `ZenyWeb.Schema`.
  Requirements: 74.1
  """

  @behaviour Absinthe.Middleware

  @impl Absinthe.Middleware
  def call(%{errors: []} = resolution, _opts), do: resolution

  def call(%{errors: errors} = resolution, _opts) do
    field_name =
      case List.first(resolution.path) do
        %{name: name} -> name
        atom when is_atom(atom) -> Atom.to_string(atom)
        _ -> "unknown"
      end

    :telemetry.execute(
      [:zeny, :graphql, :error],
      %{count: 1},
      %{operation: field_name, error_type: classify_errors(errors)}
    )

    resolution
  end

  defp classify_errors([%Ecto.Changeset{} | _]), do: "validation"
  defp classify_errors([%{message: _} | _]), do: "resolver_error"
  defp classify_errors(_), do: "unknown"
end
