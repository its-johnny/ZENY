defmodule ZenyWeb.ChannelCase do
  @moduledoc """
  Test case for Phoenix Channel tests.

  Brings in `Phoenix.ChannelTest` helpers (`subscribe_and_join`, `assert_broadcast`,
  etc.) and configures the SQL sandbox.
  """

  use ExUnit.CaseTemplate

  using do
    quote do
      import Phoenix.ChannelTest
      import ZenyWeb.ChannelCase

      @endpoint ZenyWeb.Endpoint
    end
  end

  setup tags do
    Zeny.DataCase.setup_sandbox(tags)
    :ok
  end
end
