ExUnit.start()
Ecto.Adapters.SQL.Sandbox.mode(Zeny.Repo, :manual)

# Detect libvips availability at test startup.
# Tests tagged with :libvips require the native libvips library (via vix).
# When libvips is not installed, these tests are automatically excluded.
libvips_available =
  try do
    # Attempt to call a basic vix operation to verify the native library is loaded
    Vix.Vips.Operation.black!(1, 1, bands: 3)
    true
  rescue
    UndefinedFunctionError -> false
    _ -> false
  catch
    :error, _ -> false
  end

unless libvips_available do
  ExUnit.configure(exclude: [:libvips])
end
