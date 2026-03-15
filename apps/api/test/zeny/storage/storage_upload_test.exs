defmodule Zeny.Storage.StorageUploadTest do
  use ExUnit.Case, async: true

  @moduledoc """
  Unit tests for Zeny.Storage upload helpers.

  Tests CDN URL generation, key extraction, and validation logic that does
  not require a live S3 connection.

  Requirements: 42.4, 42.6, 42.7
  """

  alias Zeny.Storage

  # ---------------------------------------------------------------------------
  # CDN URL generation — Requirement 42.7
  # ---------------------------------------------------------------------------

  describe "public_url/1" do
    test "builds a URL from the configured CDN base and the given key" do
      url = Storage.public_url("avatars/user-123/original.jpg")
      cdn = Storage.cdn_base_url()
      assert url == "#{cdn}/avatars/user-123/original.jpg"
    end

    test "URL starts with https scheme" do
      url = Storage.public_url("some/key.webp")
      assert String.starts_with?(url, "https://")
    end

    test "key is appended verbatim after the base URL" do
      key = "logos/company-abc/logo.png"
      url = Storage.public_url(key)
      assert String.ends_with?(url, key)
    end
  end

  # ---------------------------------------------------------------------------
  # Key extraction from URL — Requirement 42.6
  # ---------------------------------------------------------------------------

  describe "key_from_url/1" do
    test "extracts the key from a full CDN URL" do
      key = "avatars/user-123/thumbnail.webp"
      url = Storage.public_url(key)
      assert Storage.key_from_url(url) == key
    end

    test "returns nil for nil input" do
      assert Storage.key_from_url(nil) == nil
    end

    test "returns nil for a URL from a different host" do
      assert Storage.key_from_url("https://other.cdn.example.com/avatars/foo.jpg") == nil
    end

    test "round-trips: key_from_url(public_url(key)) == key" do
      key = "logos/company-xyz/medium.webp"
      assert Storage.key_from_url(Storage.public_url(key)) == key
    end
  end

  # ---------------------------------------------------------------------------
  # bucket_name/0 and cdn_base_url/0 — configuration
  # ---------------------------------------------------------------------------

  describe "bucket_name/0" do
    test "returns a non-empty string" do
      assert is_binary(Storage.bucket_name())
      assert String.length(Storage.bucket_name()) > 0
    end
  end

  describe "cdn_base_url/0" do
    test "returns a non-empty string" do
      assert is_binary(Storage.cdn_base_url())
      assert String.length(Storage.cdn_base_url()) > 0
    end

    test "does not have a trailing slash" do
      refute String.ends_with?(Storage.cdn_base_url(), "/")
    end
  end

  # ---------------------------------------------------------------------------
  # Avatar type validation — Requirement 42.2, 8.3
  # ---------------------------------------------------------------------------

  describe "validate_avatar_type/1" do
    test "accepts image/jpeg" do
      assert :ok = Storage.validate_avatar_type("image/jpeg")
    end

    test "accepts image/png" do
      assert :ok = Storage.validate_avatar_type("image/png")
    end

    test "accepts image/webp" do
      assert :ok = Storage.validate_avatar_type("image/webp")
    end

    test "rejects image/gif" do
      assert {:error, :invalid_file_type} = Storage.validate_avatar_type("image/gif")
    end

    test "rejects application/pdf" do
      assert {:error, :invalid_file_type} = Storage.validate_avatar_type("application/pdf")
    end

    test "rejects image/svg+xml (not allowed for avatars)" do
      assert {:error, :invalid_file_type} = Storage.validate_avatar_type("image/svg+xml")
    end
  end

  # ---------------------------------------------------------------------------
  # Avatar size validation — Requirement 42.3, 8.3
  # ---------------------------------------------------------------------------

  describe "validate_avatar_size/1" do
    @max_bytes 5 * 1024 * 1024

    test "accepts empty binary" do
      assert :ok = Storage.validate_avatar_size(<<>>)
    end

    test "accepts binary exactly at the 5 MB limit" do
      binary = :binary.copy(<<0>>, @max_bytes)
      assert :ok = Storage.validate_avatar_size(binary)
    end

    test "rejects binary one byte over the limit" do
      binary = :binary.copy(<<0>>, @max_bytes + 1)
      assert {:error, :file_too_large} = Storage.validate_avatar_size(binary)
    end

    test "rejects a 10 MB binary" do
      binary = :binary.copy(<<0>>, 10 * 1024 * 1024)
      assert {:error, :file_too_large} = Storage.validate_avatar_size(binary)
    end
  end

  # ---------------------------------------------------------------------------
  # Logo type validation — Requirement 10.5
  # ---------------------------------------------------------------------------

  describe "validate_logo_type/1" do
    test "accepts image/jpeg" do
      assert :ok = Storage.validate_logo_type("image/jpeg")
    end

    test "accepts image/png" do
      assert :ok = Storage.validate_logo_type("image/png")
    end

    test "accepts image/webp" do
      assert :ok = Storage.validate_logo_type("image/webp")
    end

    test "accepts image/svg+xml" do
      assert :ok = Storage.validate_logo_type("image/svg+xml")
    end

    test "rejects application/pdf" do
      assert {:error, :invalid_file_type} = Storage.validate_logo_type("application/pdf")
    end

    test "rejects image/gif" do
      assert {:error, :invalid_file_type} = Storage.validate_logo_type("image/gif")
    end
  end

  # ---------------------------------------------------------------------------
  # Logo size validation — Requirement 10.5
  # ---------------------------------------------------------------------------

  describe "validate_logo_size/1" do
    @max_logo_bytes 10 * 1024 * 1024

    test "accepts binary exactly at the 10 MB limit" do
      binary = :binary.copy(<<0>>, @max_logo_bytes)
      assert :ok = Storage.validate_logo_size(binary)
    end

    test "rejects binary one byte over the 10 MB limit" do
      binary = :binary.copy(<<0>>, @max_logo_bytes + 1)
      assert {:error, :file_too_large} = Storage.validate_logo_size(binary)
    end
  end
end
