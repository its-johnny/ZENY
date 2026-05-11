defmodule ZenyWeb.Phase.QueryDepth do
  @moduledoc """
  Absinthe pipeline phase that enforces a maximum query depth limit.

  Walks the parsed GraphQL document AST and rejects any query whose
  selection-set nesting exceeds `@max_depth` levels.  The check runs
  before execution so no resolver work is done for over-deep queries.

  When the limit is exceeded the phase jumps directly to
  `Absinthe.Phase.Document.Result`, skipping resolver execution.  The
  error is placed in `blueprint.execution.validation_errors` so it is
  rendered as a standard GraphQL error response.

  Requirements: 16.2
  """

  use Absinthe.Phase

  alias Absinthe.{Blueprint, Phase}

  @max_depth 10

  @impl Phase
  def run(blueprint, _opts) do
    depth = blueprint_depth(blueprint)

    if depth > @max_depth do
      error = %Phase.Error{
        message: "Query depth exceeds maximum allowed depth of #{@max_depth}",
        phase: __MODULE__,
        extra: %{code: "QUERY_TOO_DEEP"}
      }

      updated_execution = %{blueprint.execution | validation_errors: [error]}
      {:jump, %{blueprint | execution: updated_execution}, Phase.Document.Result}
    else
      {:ok, blueprint}
    end
  end

  # ---------------------------------------------------------------------------
  # Private helpers
  # ---------------------------------------------------------------------------

  defp blueprint_depth(%Blueprint{operations: operations}) do
    operations
    |> Enum.map(&operation_depth/1)
    |> Enum.max(fn -> 0 end)
  end

  defp operation_depth(%Blueprint.Document.Operation{selections: selections}) do
    selections_depth(selections, 0)
  end

  defp selections_depth([], _current), do: 0

  defp selections_depth(selections, current) do
    selections
    |> Enum.map(&selection_depth(&1, current))
    |> Enum.max(fn -> current end)
  end

  defp selection_depth(%Blueprint.Document.Field{selections: []}, current) do
    current + 1
  end

  defp selection_depth(%Blueprint.Document.Field{selections: children}, current) do
    selections_depth(children, current + 1)
  end

  defp selection_depth(%Blueprint.Document.Fragment.Inline{selections: children}, current) do
    selections_depth(children, current)
  end

  defp selection_depth(%Blueprint.Document.Fragment.Spread{}, current) do
    # Fragment spreads are resolved later; conservatively count as 1 level
    current + 1
  end

  defp selection_depth(_other, current), do: current
end
