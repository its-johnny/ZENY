defmodule ZenyWeb.Endpoint do
  use Phoenix.Endpoint, otp_app: :zeny

  alias ZenyWeb.Plugs.CORS

  # The session will be stored in the cookie and signed,
  # this means its contents can be read but not tampered with.
  # Set :encryption_salt if you would also like to encrypt it.
  #
  # CSRF Protection (Requirement 24.1):
  # same_site: "Strict" ensures the browser never sends this session cookie
  # on cross-site requests, preventing CSRF attacks on any session-protected
  # route (e.g. LiveDashboard in development).
  #
  # The GraphQL API and all REST endpoints use Bearer token authentication
  # (Authorization header), which is not vulnerable to CSRF regardless of
  # cookie settings. Mobile apps also use Bearer tokens (Requirement 24.7).
  @session_options [
    store: :cookie,
    key: "_zeny_key",
    signing_salt: "zeny_signing_salt",
    same_site: "Strict"
  ]

  socket "/live", Phoenix.LiveView.Socket, websocket: [connect_info: [session: @session_options]]

  # Scanner WebSocket for real-time ticket validation updates
  socket "/scanner/websocket", ZenyWeb.ScannerSocket,
    websocket: [timeout: :infinity],
    longpoll: false

  # Serve at "/" the static files from "priv/static" directory.
  #
  # You should set gzip to true if you are running phx.digest
  # when deploying your static files in production.
  plug Plug.Static,
    at: "/",
    from: :zeny,
    gzip: false,
    only: ZenyWeb.static_paths()

  # Code reloading can be explicitly enabled under the
  # :code_reloader configuration of your endpoint.
  if code_reloading? do
    plug Phoenix.CodeReloader
    plug Phoenix.Ecto.CheckRepoStatus, otp_app: :zeny
  end

  plug Phoenix.LiveDashboard.RequestLogger,
    param_key: "request_logger",
    cookie_key: "request_logger"

  # Custom request ID plug: generates/propagates X-Request-ID and injects
  # request_id into Logger metadata for structured log correlation (Req 53.2).
  plug ZenyWeb.Plugs.RequestId
  plug Plug.Telemetry, event_prefix: [:phoenix, :endpoint]

  # Distributed tracing: extract W3C TraceContext from incoming headers and
  # inject trace_id into Logger metadata for correlated log/trace lookup.
  # Requirements: 53.5
  plug ZenyWeb.Plugs.TraceContextPlug

  # HTTP→HTTPS redirect (Requirement 25.1, 25.2)
  # Only active in production when :force_ssl is true.
  # The /health path is excluded for load balancer health checks.
  plug ZenyWeb.Plugs.ForceSSL

  plug Plug.Parsers,
    parsers: [:urlencoded, :multipart, :json],
    pass: ["*/*"],
    json_decoder: Phoenix.json_library(),
    body_reader: {ZenyWeb.Plugs.CacheRawBody, :read_body, []},
    length: 10_485_760

  plug Plug.MethodOverride
  plug Plug.Head
  plug Plug.Session, @session_options

  # Security headers
  plug ZenyWeb.Plugs.SecurityHeaders

  # CORS configuration
  plug CORSPlug,
    origin: &CORS.allowed_origins/0,
    max_age: 86_400,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    headers: ["Authorization", "Content-Type", "Accept", "Origin", "User-Agent", "DNT", "Cache-Control", "X-Mx-ReqToken", "Keep-Alive", "X-Requested-With", "If-Modified-Since", "X-CSRF-Token"]

  plug ZenyWeb.Router
end
