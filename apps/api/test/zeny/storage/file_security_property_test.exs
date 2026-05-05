defmodule Zeny.Storage.FileSecurityPropertyTest do
  use ExUnit.Case, async: true
  use ExUnitProperties

  @moduledoc """
  Property-based tests for MIME type validation in Zeny.FileSecurity.

  Property 21: MIME type validation
  Validates: Requirements 69.6

  For any uploaded file where the actual content doesn't match the declared
  MIME type, the upload should be rejected.
  """

  alias Zeny.FileSecurity

  @moduletag timeout: 120_000

  # ---------------------------------------------------------------------------
  # Magic-byte helpers — produce valid binary prefixes for each type
  # ---------------------------------------------------------------------------

  # JPEG: starts with FF D8 FF
  defp jpeg_binary_gen do
    gen all suffix <- binary(min_length: 0, max_length: 64) do
      <<0xFF, 0xD8, 0xFF>> <> suffix
    end
  end

  # PNG: starts with the 8-byte PNG signature
  defp png_binary_gen do
    gen all suffix <- binary(min_length: 0, max_length: 64) do
      <<0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A>> <> suffix
    end
  end

  # WebP: starts with RIFF (4 bytes) — the full signature is RIFF????WEBP but
  # the magic-byte check only inspects the first 4 bytes.
  defp webp_binary_gen do
    gen all suffix <- binary(min_length: 0, max_length: 64) do
      <<0x52, 0x49, 0x46, 0x46>> <> suffix
    end
  end

  # SVG: starts with one of the valid XML/SVG prefixes
  defp svg_binary_gen do
    prefixes = ["<?xml", "<svg", "<SVG"]

    gen all prefix <- member_of(prefixes),
            suffix <- string(:printable, min_length: 0, max_length: 64) do
      prefix <> suffix
    end
  end

  # Generates a binary that does NOT start with any known magic bytes for the
  # given content type.  We use random bytes that are unlikely to collide.
  defp mismatched_binary_gen(content_type) do
    # Prefixes that are definitely wrong for every supported type
    wrong_prefixes = [
      # ELF
      <<0x7F, 0x45, 0x4C, 0x46>>,
      # PE
      <<0x4D, 0x5A>>,
      # PDF
      <<0x25, 0x50, 0x44, 0x46>>,
      # ZIP
      <<0x50, 0x4B, 0x03, 0x04>>,
      # GIF
      <<0x47, 0x49, 0x46, 0x38>>
    ]

    # Filter out any prefix that would accidentally match the declared type
    valid_wrong =
      Enum.reject(wrong_prefixes, fn prefix ->
        case content_type do
          "image/jpeg" -> String.starts_with?(prefix, <<0xFF, 0xD8, 0xFF>>)
          "image/png" -> String.starts_with?(prefix, <<0x89, 0x50, 0x4E, 0x47>>)
          "image/webp" -> String.starts_with?(prefix, <<0x52, 0x49, 0x46, 0x46>>)
          "image/svg+xml" -> String.starts_with?(prefix, "<?xml") or String.starts_with?(prefix, "<svg")
          _ -> false
        end
      end)

    gen all prefix <- member_of(valid_wrong),
            suffix <- binary(min_length: 0, max_length: 32) do
      prefix <> suffix
    end
  end

  # ---------------------------------------------------------------------------
  # Property 21: MIME type validation
  # Validates: Requirements 69.6
  # ---------------------------------------------------------------------------

  describe "Property 21: MIME type validation" do
    @tag :property
    property "valid JPEG magic bytes are accepted for image/jpeg" do
      check all binary <- jpeg_binary_gen(), max_runs: 50 do
        assert :ok = FileSecurity.validate_mime_type(binary, "image/jpeg"),
               "Expected valid JPEG binary to be accepted"
      end
    end

    @tag :property
    property "valid PNG magic bytes are accepted for image/png" do
      check all binary <- png_binary_gen(), max_runs: 50 do
        assert :ok = FileSecurity.validate_mime_type(binary, "image/png"),
               "Expected valid PNG binary to be accepted"
      end
    end

    @tag :property
    property "valid WebP magic bytes are accepted for image/webp" do
      check all binary <- webp_binary_gen(), max_runs: 50 do
        assert :ok = FileSecurity.validate_mime_type(binary, "image/webp"),
               "Expected valid WebP binary to be accepted"
      end
    end

    @tag :property
    property "valid SVG prefixes are accepted for image/svg+xml" do
      check all binary <- svg_binary_gen(), max_runs: 50 do
        assert :ok = FileSecurity.validate_mime_type(binary, "image/svg+xml"),
               "Expected valid SVG binary to be accepted"
      end
    end

    @tag :property
    property "mismatched content for image/jpeg is rejected" do
      check all binary <- mismatched_binary_gen("image/jpeg"), max_runs: 30 do
        assert {:error, :mime_mismatch} = FileSecurity.validate_mime_type(binary, "image/jpeg"),
               "Expected mismatched binary to be rejected for image/jpeg"
      end
    end

    @tag :property
    property "mismatched content for image/png is rejected" do
      check all binary <- mismatched_binary_gen("image/png"), max_runs: 30 do
        assert {:error, :mime_mismatch} = FileSecurity.validate_mime_type(binary, "image/png"),
               "Expected mismatched binary to be rejected for image/png"
      end
    end

    @tag :property
    property "mismatched content for image/webp is rejected" do
      check all binary <- mismatched_binary_gen("image/webp"), max_runs: 30 do
        assert {:error, :mime_mismatch} = FileSecurity.validate_mime_type(binary, "image/webp"),
               "Expected mismatched binary to be rejected for image/webp"
      end
    end

    @tag :property
    property "arbitrary unknown content types are always rejected" do
      known_types = ~w(image/jpeg image/png image/webp image/svg+xml)

      check all content_type <- string(:printable, min_length: 1, max_length: 50),
                content_type not in known_types,
                binary <- binary(min_length: 4, max_length: 64),
                max_runs: 50 do
        assert {:error, :mime_mismatch} = FileSecurity.validate_mime_type(binary, content_type),
               "Expected unknown content type #{inspect(content_type)} to be rejected"
      end
    end

    @tag :property
    property "JPEG binary is rejected when declared as image/png" do
      check all binary <- jpeg_binary_gen(), max_runs: 30 do
        assert {:error, :mime_mismatch} = FileSecurity.validate_mime_type(binary, "image/png"),
               "Expected JPEG binary to be rejected when declared as image/png"
      end
    end

    @tag :property
    property "PNG binary is rejected when declared as image/jpeg" do
      check all binary <- png_binary_gen(), max_runs: 30 do
        assert {:error, :mime_mismatch} = FileSecurity.validate_mime_type(binary, "image/jpeg"),
               "Expected PNG binary to be rejected when declared as image/jpeg"
      end
    end
  end
end
