# =============================================================================
# ZENY API — Multi-stage Elixir release Dockerfile
# Requirement: 32.1 — Production-like local build
# =============================================================================

# Stage 1: Build
# Compiles the Elixir application and creates a release
FROM hexpm/elixir:1.18.3-erlang-27.3.4-debian-bookworm-20250407-slim AS build

ENV MIX_ENV=prod

# Install build dependencies
RUN apt-get update -y && \
    apt-get install -y build-essential git curl && \
    apt-get clean && rm -rf /var/lib/apt/lists/*

WORKDIR /app

# Install hex and rebar
RUN mix local.hex --force && \
    mix local.rebar --force

# Copy dependency files first for better layer caching
COPY apps/api/mix.exs apps/api/mix.lock ./

# Fetch and compile dependencies
RUN mix deps.get --only prod && \
    mix deps.compile

# Copy application source
COPY apps/api/config ./config/
COPY apps/api/lib ./lib/
COPY apps/api/priv ./priv/

# Compile the application
RUN mix compile

# Build the release
RUN mix release

# =============================================================================
# Stage 2: Runtime
# Minimal image with only the compiled release
FROM debian:bookworm-slim AS runtime

ENV LANG=C.UTF-8 \
    LC_ALL=C.UTF-8 \
    MIX_ENV=prod \
    PHX_SERVER=true

# Install runtime dependencies (OpenSSL, ncurses for BEAM, curl for healthcheck)
RUN apt-get update -y && \
    apt-get install -y --no-install-recommends \
      libstdc++6 \
      openssl \
      libncurses5 \
      locales \
      curl \
      ca-certificates && \
    apt-get clean && rm -rf /var/lib/apt/lists/*

WORKDIR /app

# Create non-root user
RUN groupadd -r zeny && useradd -r -g zeny -d /app -s /bin/sh zeny

# Copy the release from the build stage
COPY --from=build --chown=zeny:zeny /app/_build/prod/rel/zeny ./

USER zeny

EXPOSE 4000

# Health check
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD curl -f http://localhost:4000/health || exit 1

ENTRYPOINT ["bin/zeny"]
CMD ["start"]
