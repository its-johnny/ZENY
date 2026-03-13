defmodule Zeny.Repo do
  use Ecto.Repo,
    otp_app: :zeny,
    adapter: Ecto.Adapters.Postgres
end
