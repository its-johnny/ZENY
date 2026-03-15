defmodule Zeny.Workers.ProcessImage do
  use Oban.Worker, queue: :images, max_attempts: 3

  @moduledoc """
  Oban worker that processes an uploaded image into multiple size variants.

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

  Requirements: 64.1, 64.2, 64.4, 64.5
  """

  require Logger

  alias Zeny.Accounts.User
  alias Zeny.Repo
  alias Zeny.Storage

  @variants [
    {:thumbnail, 100},
    {:small, 200},
    {:medium, 400}
  ]

  @impl Oban.Worker
  def perform(%Oban.Job{args: %{"user_id" => user_id, "source_key" => source_key}}) do
    with {:ok, binary} <- download(source_key),
         {:ok, image} <- Image.from_binary(binary),
         {:ok, variant_urls} <- process_and_upload_variants(image, user_id) do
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

  defp process_and_upload_variants(image, user_id) do
    Enum.reduce_while(@variants, {:ok, %{}}, fn {name, size}, {:ok, acc} ->
      case process_variant(image, user_id, name, size) do
        {:ok, url} -> {:cont, {:ok, Map.put(acc, name, url)}}
        {:error, reason} -> {:halt, {:error, reason}}
      end
    end)
  end

  defp process_variant(image, user_id, name, size) do
    with {:ok, resized} <- Image.thumbnail(image, size, fit: :cover),
         {:ok, webp_binary} <- Image.write(resized, :memory, suffix: ".webp", strip_metadata: true) do
      key = "avatars/#{user_id}/#{name}.webp"
      Storage.upload(key, webp_binary, "image/webp")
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
end
