defmodule Zeny.Mailer do
  use Swoosh.Mailer, otp_app: :zeny

  @doc """
  Returns the default `{name, address}` tuple used as the From header in all
  outgoing emails.  The values are read from the `:email` application config
  key so they can be overridden per environment without touching email workers.

  ## Example

      iex> Zeny.Mailer.from_address()
      {"ZENY", "noreply@zeny.es"}
  """
  @spec from_address() :: {String.t(), String.t()}
  def from_address do
    email_config = Application.get_env(:zeny, :email, [])
    name = Keyword.get(email_config, :from_name, "ZENY")
    address = Keyword.get(email_config, :from_address, "noreply@zeny.es")
    {name, address}
  end
end
