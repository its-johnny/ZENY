defmodule Zeny.Storage do
  @moduledoc """
  Context module for file upload and storage operations.

  Wraps ExAws S3 operations with validation, CDN URL generation,
  and cleanup helpers.

  Requirements: 42.4, 42.6
  """

  require Logger

  alias Zeny.FileSecurity

  @allowed_image_types ~w(image/jpeg image/png image/webp)
  @allowed_logo_types ~w(image/jpeg image/png image/webp image/svg+xml)
  @max_avatar_bytes 5 * 1024 * 1024
  @max_logo_bytes 10 * 1024 * 1024

  @doc """
  Uploads a binary to S3 at the given key with the given content type.

  Returns `{:ok, url}` where `url` is the CDN/public URL, or `{:error, reason}`.

  Requirements: 42.4
  """
  def upload(key, binary, content_type, opts \\ []) do
    bucket = bucket_name()
    acl = Keyword.get(opts, :acl, "public-read")

    request =
      ExAws.S3.put_object(bucket, key, binary,
        content_type: content_type,
        acl: acl
      )

    case ExAws.request(request) do
      {:ok, _response} ->
        {:ok, public_url(key)}

      {:error, reason} ->
        Logger.error("[Storage] Upload failed for key=#{key}: #{inspect(reason)}")
        {:error, :upload_failed}
    end
  end

  @doc """
  Deletes an object from S3 by its key.

  Returns `:ok` or `{:error, reason}`.

  Requirements: 42.6
  """
  def delete(key) when is_binary(key) do
    bucket = bucket_name()

    case ExAws.request(ExAws.S3.delete_object(bucket, key)) do
      {:ok, _} ->
        :ok

      {:error, reason} ->
        Logger.error("[Storage] Delete failed for key=#{key}: #{inspect(reason)}")
        {:error, :delete_failed}
    end
  end

  def delete(nil), do: :ok

  @doc """
  Extracts the S3 key from a full CDN/S3 URL.

  Returns the key string or `nil` if the URL doesn't match the configured host.
  """
  def key_from_url(nil), do: nil

  def key_from_url(url) when is_binary(url) do
    base = cdn_base_url()

    if String.starts_with?(url, base) do
      String.replace_prefix(url, base <> "/", "")
    else
      nil
    end
  end

  @doc """
  Validates that a file's content type is an allowed image type for avatars.

  Returns `:ok` or `{:error, :invalid_file_type}`.

  Requirements: 42.2, 8.3
  """
  def validate_avatar_type(content_type) do
    if content_type in @allowed_image_types do
      :ok
    else
      {:error, :invalid_file_type}
    end
  end

  @doc """
  Validates that a file's content type is an allowed type for company logos.

  Returns `:ok` or `{:error, :invalid_file_type}`.

  Requirements: 10.5
  """
  def validate_logo_type(content_type) do
    if content_type in @allowed_logo_types do
      :ok
    else
      {:error, :invalid_file_type}
    end
  end

  @doc """
  Validates that a binary does not exceed the avatar size limit (5 MB).

  Returns `:ok` or `{:error, :file_too_large}`.

  Requirements: 42.3, 8.3
  """
  def validate_avatar_size(binary) when is_binary(binary) do
    if byte_size(binary) <= @max_avatar_bytes do
      :ok
    else
      {:error, :file_too_large}
    end
  end

  @doc """
  Validates that a binary does not exceed the logo size limit (10 MB).

  Returns `:ok` or `{:error, :file_too_large}`.

  Requirements: 10.5
  """
  def validate_logo_size(binary) when is_binary(binary) do
    if byte_size(binary) <= @max_logo_bytes do
      :ok
    else
      {:error, :file_too_large}
    end
  end

  @doc """
  Runs full security validation on an uploaded file binary.

  Checks:
  1. MIME type — magic bytes must match the declared `content_type`
  2. Executable detection — rejects ELF, PE, Mach-O, scripts, etc.
  3. Malware scan — rejects files containing known malware signatures

  Returns `:ok` or the first `{:error, reason}` encountered.

  Requirements: 23.4, 69.6, 69.7
  """
  @spec validate_file_security(binary(), String.t()) ::
          :ok | {:error, :mime_mismatch | :executable_file | :malware_detected}
  def validate_file_security(binary, content_type) do
    FileSecurity.validate_file(binary, content_type)
  end

  @doc "Returns the configured S3 bucket name."
  def bucket_name do
    Application.get_env(:zeny, :storage, [])
    |> Keyword.get(:bucket, System.get_env("S3_BUCKET") || "zeny-uploads")
  end

  @doc "Returns the public CDN base URL (no trailing slash)."
  def cdn_base_url do
    Application.get_env(:zeny, :storage, [])
    |> Keyword.get(:cdn_url, System.get_env("CDN_URL") || default_cdn_url())
  end

  @doc "Builds the full public URL for a given S3 key."
  def public_url(key), do: "#{cdn_base_url()}/#{key}"

  # ---------------------------------------------------------------------------
  # Private
  # ---------------------------------------------------------------------------

  defp default_cdn_url do
    bucket = bucket_name()
    region = Application.get_env(:ex_aws, :region, "eu-west-1")
    "https://#{bucket}.s3.#{region}.amazonaws.com"
  end
end
