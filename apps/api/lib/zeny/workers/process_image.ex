defmodule Zeny.Workers.ProcessImage do
  use Oban.Worker, queue: :images, max_attempts: 3

  @moduledoc """
  Oban worker that processes an uploaded image into multiple size variants.

  Supports two resource types:

  **User avatar** (default):
  Given a source S3 key and a user ID, this worker:
  1. Downloads the original image from S3
  2. Generates three variants: thumbnail (100x100), small (200x200), medium (400x400)
  3. Converts each variant to WebP format
  4. Strips EXIF metadata
  5. Uploads all variants to S3
  6. Updates the user's avatar_url to the medium variant

  Job args:
  - `"user_id"` — UUID of the user whose avatar is being processed
  - `"source_key"` — S3 key of the original uploaded image

  **Company logo** (`"resource_type" => "company_logo"`):
  Given a source S3 key and a company ID, this worker:
  1. Downloads the original image from S3
  2. Generates three variants: small (200x200), medium (400x400), large (800x800)
  3. Converts each variant to WebP format
  4. Strips EXIF metadata
  5. Uploads all variants to S3 at `logos/<company_id>/<size>.webp`
  6. Updates the company's logo_url to the large variant

  Job args:
  - `"resource_type"` — `"company_logo"`
  - `"company_id"` — UUID of the company whose logo is being processed
  - `"source_key"` — S3 key of the original uploaded image

  Requirements: 64.1, 64.2, 64.4, 64.5, 64.7
  """

  require Logger

  alias Zeny.Accounts.User
  alias Zeny.Companies.Company
  alias Zeny.Repo
  alias Zeny.Storage

  @avatar_variants [
    {:thumbnail, 100},
    {:small, 200},
    {:medium, 400}
  ]

  @logo_variants [
    {:small, 200},
    {:medium, 400},
    {:large, 800}
  ]

  # Keep @variants as an alias for the avatar variants for backward compatibility
  # with generate_variants/1 which is used in unit tests.
  @variants @avatar_variants

  @doc """
  Generates all size variants from a `Vix.Vips.Image` without uploading to S3.

  Returns `{:ok, %{thumbnail: binary, small: binary, medium: binary}}` where
  each binary is a WebP-encoded image, or `{:error, reason}` on failure.

  This function is public to allow unit testing of the image processing logic
  independently of S3 connectivity.

  Requirements: 64.1, 64.2, 64.4, 64.5
  """
  def generate_variants(image) do
    Enum.reduce_while(@variants, {:ok, %{}}, fn {name, size}, {:ok, acc} ->
      case encode_variant(image, size) do
        {:ok, binary} -> {:cont, {:ok, Map.put(acc, name, binary)}}
        {:error, reason} -> {:halt, {:error, reason}}
      end
    end)
  end

  @impl Oban.Worker
  def perform(%Oban.Job{args: %{"user_id" => user_id, "source_key" => source_key}}) do
    with {:ok, binary} <- download(source_key),
         {:ok, image} <- image_from_binary(binary),
         {:ok, variant_urls} <- process_and_upload_avatar_variants(image, user_id) do
      medium_url = Map.get(variant_urls, :medium)

      if medium_url do
        update_user_avatar(user_id, medium_url)
      end

      :ok
    else
      {:error, reason} ->
        Logger.error("[ProcessImage] Failed for user=#{user_id}: #{inspect(reason)}")
        {:error, reason}
    end
  end

  @impl Oban.Worker
  def perform(%Oban.Job{
        args: %{
          "resource_type" => "company_logo",
          "company_id" => company_id,
          "source_key" => source_key
        }
      }) do
    with {:ok, binary} <- download(source_key),
         {:ok, image} <- image_from_binary(binary),
         {:ok, variant_urls} <- process_and_upload_logo_variants(image, company_id) do
      large_url = Map.get(variant_urls, :large)

      if large_url do
        update_company_logo(company_id, large_url)
      end

      :ok
    else
      {:error, reason} ->
        Logger.error("[ProcessImage] Failed for company=#{company_id}: #{inspect(reason)}")
        {:error, reason}
    end
  end

  # ---------------------------------------------------------------------------
  # Private
  # ---------------------------------------------------------------------------

  defp download(key) do
    bucket = Storage.bucket_name()

    case ExAws.request(ExAws.S3.get_object(bucket, key)) do
      {:ok, %{body: body}} -> {:ok, body}
      {:error, reason} -> {:error, {:download_failed, reason}}
    end
  end

  defp process_and_upload_avatar_variants(image, user_id) do
    Enum.reduce_while(@avatar_variants, {:ok, %{}}, fn {name, size}, {:ok, acc} ->
      case process_avatar_variant(image, user_id, name, size) do
        {:ok, url} -> {:cont, {:ok, Map.put(acc, name, url)}}
        {:error, reason} -> {:halt, {:error, reason}}
      end
    end)
  end

  defp process_and_upload_logo_variants(image, company_id) do
    Enum.reduce_while(@logo_variants, {:ok, %{}}, fn {name, size}, {:ok, acc} ->
      case process_logo_variant(image, company_id, name, size) do
        {:ok, url} -> {:cont, {:ok, Map.put(acc, name, url)}}
        {:error, reason} -> {:halt, {:error, reason}}
      end
    end)
  end

  defp process_avatar_variant(image, user_id, name, size) do
    with {:ok, webp_binary} <- encode_variant(image, size) do
      key = "avatars/#{user_id}/#{name}.webp"
      Storage.upload(key, webp_binary, "image/webp")
    end
  end

  defp process_logo_variant(image, company_id, name, size) do
    with {:ok, webp_binary} <- encode_variant(image, size) do
      key = "logos/#{company_id}/#{name}.webp"
      Storage.upload(key, webp_binary, "image/webp")
    end
  end

  defp encode_variant(image, size) do
    image_mod = image_module()

    with {:ok, resized} <- image_mod.thumbnail(image, size, fit: :cover) do
      image_mod.write(resized, :memory, suffix: ".webp", strip_metadata: true)
    end
  end

  # ---------------------------------------------------------------------------
  # Image library wrappers (runtime dispatch to avoid compile-time NIF dependency)
  # ---------------------------------------------------------------------------

  defp image_from_binary(binary) do
    image_module().from_binary(binary)
  end

  # Returns the Image module if available, raises otherwise.
  # Using a function instead of a module attribute so it's resolved at runtime.
  defp image_module do
    if Code.ensure_loaded?(Image) do
      Image
    else
      raise "Image library (vix/libvips) is not available on this platform"
    end
  end

  defp update_user_avatar(user_id, url) do
    case Repo.get(User, user_id) do
      nil ->
        Logger.warning("[ProcessImage] User #{user_id} not found, skipping avatar update")

      user ->
        user
        |> User.avatar_changeset(%{avatar_url: url})
        |> Repo.update()
    end
  end

  defp update_company_logo(company_id, url) do
    case Repo.get(Company, company_id) do
      nil ->
        Logger.warning("[ProcessImage] Company #{company_id} not found, skipping logo update")

      company ->
        company
        |> Company.logo_changeset(%{logo_url: url})
        |> Repo.update()
    end
  end
end
