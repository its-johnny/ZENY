defmodule ZenyWeb.Middleware.Locale do
  @moduledoc """
  Absinthe middleware that wraps resolver execution in `Gettext.with_locale/3`
  so all Gettext calls within resolvers use the locale resolved by
  `ZenyWeb.Plugs.Locale`.

  The locale is read from the Absinthe resolution context (`:locale` key),
  which is injected by the Locale plug via the GraphQL context.

  ## Usage

  This middleware is automatically prepended to all fields via the schema's
  `middleware/3` callback. It does not need to be added manually to individual
  fields.

  Requirements: 29.2, 29.3, 29.7
  """

  @behaviour Absinthe.Middleware

  @default_locale "es"

  @impl Absinthe.Middleware
  def call(%Absinthe.Resolution{context: context} = resolution, _config) do
    locale = Map.get(context, :locale, @default_locale)
    Gettext.put_locale(ZenyWeb.Gettext, locale)
    resolution
  end
end
