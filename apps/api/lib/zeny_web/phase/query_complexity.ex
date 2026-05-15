defmodule ZenyWeb.Phase.QueryComplexity do
  @moduledoc """
  Absinthe pipeline phase that enforces a maximum query complexity limit.

  Uses a cost-based model:
  - Connection fields (return type name ends in `connection`) cost 10 points each
  - All other fields (scalars, objects) cost 1 point each

  The total cost is compared against the configured max complexity (default 200).
  The limit can be overridden per environment via:

      config :zeny, :graphql_limits, max_complexity: 300

  The check runs before execution so no resolver work is done for over-complex
  queries.

  When the limit is exceeded the phase jumps directly to
  `Absinthe.Phase.Document.Result`, skipping resolver execution.  The
  error is placed in `blueprint.execution.validation_errors` so it is
  rendered as a standard GraphQL error response.

  Requirements: 16.2, 16.3, 16.4
  """

  use Absinthe.Phase

  alias Absinthe.{Blueprint, Phase}

  @default_max_complexity 200

  @impl Phase
  def run(blueprint, _opts) do
    max_complexity = get_max_complexity()
    complexity = blueprint_complexity(blueprint)

    if complexity > max_complexity do
      error = %Phase.Error{
        message: "Query complexity exceeds maximum allowed complexity of #{max_complexity}",
        phase: __MODULE__,
        extra: %{code: "QUERY_TOO_COMPLEX"}
      }

      updated_execution = %{blueprint.execution | validation_errors: [error]}
      {:jump, %{blueprint | execution: updated_execution}, Phase.Document.Result}
    else
      {:ok, blueprint}
    end
  end

  @doc false
  def get_max_complexity do
    Application.get_env(:zeny, :graphql_limits, [])
    |> Keyword.get(:max_complexity, @default_max_complexity)
  end

  # ---------------------------------------------------------------------------
  # Private helpers
  # ---------------------------------------------------------------------------

  defp blueprint_complexity(%Blueprint{operations: operations}) do
    Enum.reduce(operations, 0, fn op, acc ->
      acc + operation_complexity(op)
    end)
  end

  defp operation_complexity(%Blueprint.Document.Operation{selections: selections}) do
    selections_complexity(selections)
  end

  defp selections_complexity(selections) do
    Enum.reduce(selections, 0, fn sel, acc ->
      acc + selection_complexity(sel)
    end)
  end

  defp selection_complexity(%Blueprint.Document.Field{} = field) do
    field_cost(field) + selections_complexity(field.selections)
  end

  defp selection_complexity(%Blueprint.Document.Fragment.Inline{selections: children}) do
    selections_complexity(children)
  end

  defp selection_complexity(%Blueprint.Document.Fragment.Spread{}) do
    # Fragment spreads are resolved later; count as 1 point conservatively
    1
  end

  defp selection_complexity(_other), do: 0

  # Determine the cost of a field.
  # Connection fields (return type name ends in "connection") cost 10 points.
  # All other fields cost 1 point.
  defp field_cost(%Blueprint.Document.Field{schema_node: schema_node, name: name}) do
    cond do
      connection_by_schema_node?(schema_node) -> 10
      connection_by_name?(name) -> 10
      true -> 1
    end
  end

  # Check if the schema node's type is a connection type (type name ends in "connection")
  defp connection_by_schema_node?(nil), do: false

  defp connection_by_schema_node?(schema_node) do
    type_name = extract_type_name(schema_node.type)
    connection_by_name?(type_name)
  end

  # Check if a name ends in "connection" (case-insensitive)
  defp connection_by_name?(nil), do: false

  defp connection_by_name?(name) when is_binary(name) do
    lower = String.downcase(name)
    String.ends_with?(lower, "connection")
  end

  defp connection_by_name?(_), do: false

  # Extract the base type name from a type reference (unwrap NonNull and List wrappers)
  defp extract_type_name(%{of_type: inner}) when not is_nil(inner) do
    extract_type_name(inner)
  end

  defp extract_type_name(%{name: name}) when is_binary(name), do: name
  defp extract_type_name(%Absinthe.Type.NonNull{of_type: inner}), do: extract_type_name(inner)
  defp extract_type_name(%Absinthe.Type.List{of_type: inner}), do: extract_type_name(inner)
  defp extract_type_name(atom) when is_atom(atom), do: Atom.to_string(atom)
  defp extract_type_name(_), do: nil
end
