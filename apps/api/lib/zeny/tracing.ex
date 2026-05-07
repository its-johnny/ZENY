defmodule Zeny.Tracing do
  @moduledoc """
  Distributed tracing helpers using OpenTelemetry.

  Provides convenience functions for creating spans and adding attributes to
  the current span. Use these helpers to instrument business-level operations
  that are not automatically covered by the Phoenix/Ecto/Finch integrations.

  ## Usage

      alias Zeny.Tracing

      def process_payment(order) do
        Tracing.with_span("payment.process", %{"order.id" => order.id}) do
          # ... payment logic ...
        end
      end

  Requirements: 53.5, 74.7
  """

  require OpenTelemetry.Tracer, as: Tracer

  @doc """
  Executes `fun` inside a new span named `name`.

  Attributes in `attrs` (a string-keyed map) are set on the span before
  calling `fun`. The span is ended automatically when `fun` returns or raises.

  ## Examples

      Zeny.Tracing.with_span("user.register", %{"user.email" => email}, fn ->
        Accounts.create_user(params)
      end)
  """
  @spec with_span(String.t(), map(), (-> result)) :: result when result: any()
  def with_span(name, attrs \\ %{}, fun) do
    Tracer.with_span name, %{attributes: attrs} do
      fun.()
    end
  end

  @doc """
  Adds attributes to the current active span.

  Accepts a string-keyed map of attribute values. No-ops when there is no
  active span.

  ## Examples

      Zeny.Tracing.set_attributes(%{"user.id" => user_id, "company.id" => company_id})
  """
  @spec set_attributes(map()) :: :ok
  def set_attributes(attrs) when is_map(attrs) do
    Tracer.set_attributes(attrs)
  end

  @doc """
  Records an exception on the current span and marks the span status as error.

  Should be called from a `rescue` block to capture exception details in the
  trace. The span is not ended by this call.

  ## Examples

      rescue
        e ->
          Zeny.Tracing.record_exception(e, __STACKTRACE__)
          reraise e, __STACKTRACE__
  """
  @spec record_exception(Exception.t(), list()) :: :ok
  def record_exception(exception, stacktrace \\ []) do
    Tracer.record_exception(exception, stacktrace)
    Tracer.set_status(:error, Exception.message(exception))
  end
end
