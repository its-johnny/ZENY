defmodule Zeny.TestRateLimiter do
  @moduledoc """
  In-memory ETS-backed rate limiter for tests.

  Uses Hammer's ETS backend so tests don't require a running Redis instance.
  Started automatically by the test suite via the application config.

  Requirements: 17.6
  """

  use Hammer, backend: :ets
end
