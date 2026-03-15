defmodule Zeny.RateLimiter do
  @moduledoc """
  Application-wide rate limiter backed by Redis.

  Uses Hammer v7 with the Redis backend for distributed rate limiting
  across multiple API instances.

  Requirements: 17.1, 17.2, 17.4, 17.5
  """

  use Hammer, backend: Hammer.Redis
end
