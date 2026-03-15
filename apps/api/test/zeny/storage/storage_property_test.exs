defmodule Zeny.Storage.StoragePropertyTest do
  use ExUnit.Case, async: true

  @moduledoc """
  Property-based tests for file validation in Zeny.Storage.

  Property 18: File type validation — invalid MIME types are always rejected.
  Property 19: File size validation — files exceeding the limit are always rejected.

  Validates: Requirements 8.3, 42.2, 42.3
  """

  use ExUnitProperties

  alias Zeny.Storage

  @allowed_avatar_types ~w(image/jpeg image/png image/webp)
  @max_avatar_bytes 5 * 1024 * 1024

  # ---------------------------------------------------------------------------
  # Property 18: File type validation
  # ---------------------------------------------------------------------------

  describe "Property 18: File type validation" do
    property "valid avatar MIME types are always accepted" do
      check all content_type <- member_of(@allowed_avatar_types) do
        assert :ok = Storage.validate_avatar_type(content_type)
      end
    end

    property "invalid MIME types are always rejected for avatars" do
      invalid_types = [
        "application/pdf",
        "text/plain",
        "image/gif",
        "image/bmp",
        "image/tiff",
        "application/octet-stream",
        "video/mp4",
        "audio/mpeg"
      ]

      check all content_type <- member_of(invalid_types) do
        assert {:error, :invalid_file_type} = Storage.validate_avatar_type(content_type)
      end
    end

    property "arbitrary non-image strings are rejected for avatars" do
      check all content_type <- string(:printable, min_length: 1, max_length: 50),
                content_type not in @allowed_avatar_types do
        assert {:error, :invalid_file_type} = Storage.validate_avatar_type(content_type)
      end
    end
  end

  # ---------------------------------------------------------------------------
  # Property 19: File size validation
  # ---------------------------------------------------------------------------

  describe "Property 19: File size validation" do
    @tag :property
    property "files within the 5 MB limit are always accepted" do
      check all size <- integer(0..@max_avatar_bytes) do
        binary = :crypto.strong_rand_bytes(size)
        assert :ok = Storage.validate_avatar_size(binary)
      end
    end

    @tag :property
    property "files exceeding the 5 MB limit are always rejected" do
      check all extra <- integer(1..1024) do
        binary = :crypto.strong_rand_bytes(@max_avatar_bytes + extra)
        assert {:error, :file_too_large} = Storage.validate_avatar_size(binary)
      end
    end

    test "exactly 5 MB is accepted" do
      binary = :crypto.strong_rand_bytes(@max_avatar_bytes)
      assert :ok = Storage.validate_avatar_size(binary)
    end
  end
end
