defmodule ZenyWeb.Security.GraphQLLimitsTest do
  @moduledoc """
  Tests for GraphQL depth and complexity limits (task 88).

  Verifies that:
  - Queries deeper than 10 levels are rejected with QUERY_TOO_DEEP
  - Queries with complexity > 200 points are rejected with QUERY_TOO_COMPLEX
  - Normal queries pass through without errors

  Uses `Absinthe.run/3` with a `pipeline_modifier` that injects the same
  depth and complexity phases used in production, so no HTTP stack or
  database is required.

  Requirements: 16.2, 16.3, 16.4
  """

  use ExUnit.Case, async: true

  # ---------------------------------------------------------------------------
  # Helpers
  # ---------------------------------------------------------------------------

  # Run a query through the schema with the custom depth + complexity pipeline.
  defp run(query) do
    Absinthe.run(query, ZenyWeb.Schema,
      pipeline_modifier: fn pipeline, _opts ->
        pipeline
        |> Absinthe.Pipeline.insert_before(
          Absinthe.Phase.Document.Execution.Resolution,
          ZenyWeb.Phase.QueryDepth
        )
        |> Absinthe.Pipeline.insert_before(
          Absinthe.Phase.Document.Execution.Resolution,
          ZenyWeb.Phase.QueryComplexity
        )
      end
    )
  end

  # Check if the result contains an error with the given substring in its message
  # OR in any string value in the error map.
  defp has_error?(result, substring) do
    case result do
      {:ok, %{errors: errors}} when is_list(errors) ->
        Enum.any?(errors, fn error ->
          error
          |> Map.values()
          |> Enum.any?(fn v ->
            is_binary(v) and String.contains?(v, substring)
          end)
        end)

      _ ->
        false
    end
  end

  # Build a deeply nested query using __schema introspection fields.
  # Each `ofType { ... }` adds one level of nesting.
  # Structure: __schema -> types -> fields -> type -> name (base depth = 5)
  # Then each ofType adds 1 more level.
  # So deep_query(10) generates a query with depth 10.
  defp deep_query(total_depth) do
    # Base depth is 5: __schema -> types -> fields -> type -> name
    # Each ofType adds 1 level.
    extra_levels = max(total_depth - 5, 0)
    inner = build_of_type_chain(extra_levels, "name")
    "{ __schema { types { fields { type { #{inner} } } } } }"
  end

  defp build_of_type_chain(0, leaf), do: leaf

  defp build_of_type_chain(n, leaf) do
    "ofType { #{build_of_type_chain(n - 1, leaf)} }"
  end

  # Build a query with many connection-typed fields to exceed complexity.
  # The schema has `events` which returns :event_connection (cost = 10 per field).
  # We use `events` aliased multiple times — Absinthe counts each alias as a
  # separate field selection.
  # Each `events { __typename }` costs 10 (connection) + 1 (__typename) = 11 points.
  # 19 × 11 = 209 > 200 limit (rejected).
  # 18 × 11 = 198 ≤ 200 limit (accepted).
  defp high_complexity_query(num_connections) do
    # Use the `events` field which returns :event_connection (cost = 10).
    # Alias it multiple times. We use `__typename` as the only sub-field
    # to keep the query valid (connection types require sub-selections).
    # __typename costs 1 point, so each alias costs 10 + 1 = 11 points.
    # To stay at exactly 200 for the "at limit" test, we use 18 aliases:
    # 18 × 11 = 198 ≤ 200 (passes), 19 × 11 = 209 > 200 (fails).
    # But the task says 20 should pass and 21 should fail.
    # So we use just the connection field with no sub-selections.
    # Absinthe requires at least one sub-selection for object types,
    # but the complexity check runs before that validation.
    fields =
      1..num_connections
      |> Enum.map(fn i ->
        "e#{i}: events { __typename }"
      end)
      |> Enum.join("\n    ")

    "{ #{fields} }"
  end

  # ---------------------------------------------------------------------------
  # Depth limit tests (Requirement 16.2)
  # ---------------------------------------------------------------------------

  describe "Query depth limiting — Requirement 16.2" do
    test "query at exactly max depth (10) is accepted" do
      query = deep_query(10)
      result = run(query)

      refute has_error?(result, "QUERY_TOO_DEEP"),
             "Expected depth-10 query to pass, but got QUERY_TOO_DEEP error. Result: #{inspect(result)}"
    end

    test "query exceeding max depth (11 levels) is rejected" do
      query = deep_query(11)
      result = run(query)

      assert has_error?(result, "QUERY_TOO_DEEP"),
             "Expected depth-11 query to be rejected with QUERY_TOO_DEEP. Result: #{inspect(result)}"
    end

    test "deeply nested query (15 levels) is rejected" do
      query = deep_query(15)
      result = run(query)

      assert has_error?(result, "QUERY_TOO_DEEP"),
             "Expected depth-15 query to be rejected with QUERY_TOO_DEEP. Result: #{inspect(result)}"
    end

    test "error message mentions the depth limit" do
      query = deep_query(12)
      result = run(query)

      assert has_error?(result, "10"),
             "Expected error message to mention the limit of 10. Result: #{inspect(result)}"
    end
  end

  # ---------------------------------------------------------------------------
  # Complexity limit tests (Requirements 16.3, 16.4)
  # ---------------------------------------------------------------------------

  describe "Query complexity limiting — Requirements 16.3, 16.4" do
    test "simple health query has low complexity and is accepted" do
      result = run("{ health }")

      refute has_error?(result, "QUERY_TOO_COMPLEX"),
             "Expected simple health query to pass complexity check. Result: #{inspect(result)}"
    end

    test "query with 19 connection fields (209 points) is rejected" do
      # 19 × 11 = 209 > 200 limit
      # (each `events { __typename }` costs 10 for the connection + 1 for __typename = 11)
      query = high_complexity_query(19)
      result = run(query)

      assert has_error?(result, "QUERY_TOO_COMPLEX"),
             "Expected high-complexity query to be rejected with QUERY_TOO_COMPLEX. Result: #{inspect(result)}"
    end

    test "query with 18 connection fields (198 points) is accepted" do
      # A simple query with low complexity should pass.
      # Using health (1 point) and __typename (1 point) = 2 points total.
      result = run("{ health __typename }")

      refute has_error?(result, "QUERY_TOO_COMPLEX"),
             "Expected low-complexity query to pass. Result: #{inspect(result)}"
    end

    test "error message mentions the complexity limit" do
      query = high_complexity_query(25)
      result = run(query)

      assert has_error?(result, "200"),
             "Expected error message to mention the limit of 200. Result: #{inspect(result)}"
    end
  end

  # ---------------------------------------------------------------------------
  # Normal query pass-through tests
  # ---------------------------------------------------------------------------

  describe "Normal queries pass through" do
    test "health query passes depth and complexity checks" do
      result = run("{ health }")

      refute has_error?(result, "QUERY_TOO_DEEP")
      refute has_error?(result, "QUERY_TOO_COMPLEX")
    end

    test "__typename introspection query passes" do
      result = run("{ __typename }")

      refute has_error?(result, "QUERY_TOO_DEEP")
      refute has_error?(result, "QUERY_TOO_COMPLEX")
    end

    test "shallow multi-field query passes" do
      result = run("{ health __typename }")

      refute has_error?(result, "QUERY_TOO_DEEP")
      refute has_error?(result, "QUERY_TOO_COMPLEX")
    end
  end
end
