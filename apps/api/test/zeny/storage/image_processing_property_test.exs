defmodule Zeny.Storage.ImageProcessingPropertyTest do
  use ExUnit.Case, async: true
  use ExUnitProperties

  @moduledoc """
  Property-based tests for image processing in Zeny.Workers.ProcessImage.

  Property 32: Image processing generates all required variants.
  Property 33: Image aspect ratio is preserved (fit: :cover produces square crops).

  Validates: Requirements 64.1, 64.4

  NOTE: These tests require libvips to be installed on the system.
  They are tagged with :libvips and will be skipped when libvips is not available.
  """

  # Skip all tests in this module when libvips is not available
  @moduletag :libvips

  alias Zeny.Workers.ProcessImage

  @variant_sizes %{thumbnail: 100, small: 200, medium: 400}

  # ---------------------------------------------------------------------------
  # Helpers
  # ---------------------------------------------------------------------------

  # Creates a blank RGB image of the given dimensions using libvips via Image.new/3.
  defp make_image(width, height) do
    {:ok, image} = Image.new(width, height, bands: 3, color: 0)
    image
  end

  # ---------------------------------------------------------------------------
  # Property 32: All three variants are always generated
  # ---------------------------------------------------------------------------

  describe "Property 32: Image processing generates variants" do
    @tag :property
    property "all three variants are produced for any valid image size" do
      check all width <- integer(50..800),
                height <- integer(50..800),
                max_runs: 20 do
        image = make_image(width, height)

        assert {:ok, variants} = ProcessImage.generate_variants(image)

        assert Map.has_key?(variants, :thumbnail)
        assert Map.has_key?(variants, :small)
        assert Map.has_key?(variants, :medium)
      end
    end

    @tag :property
    property "all variant binaries are non-empty WebP data" do
      check all width <- integer(50..600),
                height <- integer(50..600),
                max_runs: 20 do
        image = make_image(width, height)

        assert {:ok, variants} = ProcessImage.generate_variants(image)

        for {_name, binary} <- variants do
          assert is_binary(binary)
          assert byte_size(binary) > 0
          # WebP files start with "RIFF" magic bytes
          assert binary_part(binary, 0, 4) == "RIFF"
        end
      end
    end
  end

  # ---------------------------------------------------------------------------
  # Property 33: Aspect ratio — fit: :cover produces square output
  # ---------------------------------------------------------------------------

  describe "Property 33: Image aspect ratio preservation (cover crop)" do
    @tag :property
    property "each variant is square (fit: :cover crops to NxN)" do
      check all width <- integer(50..800),
                height <- integer(50..800),
                max_runs: 20 do
        image = make_image(width, height)

        assert {:ok, variants} = ProcessImage.generate_variants(image)

        for {name, binary} <- variants do
          expected_size = Map.fetch!(@variant_sizes, name)
          {:ok, decoded} = Image.from_binary(binary)
          {out_width, out_height, _bands} = Image.shape(decoded)

          assert out_width == expected_size,
                 "#{name}: expected width #{expected_size}, got #{out_width}"

          assert out_height == expected_size,
                 "#{name}: expected height #{expected_size}, got #{out_height}"
        end
      end
    end

    @tag :property
    property "variants are always smaller than or equal to the target size" do
      check all width <- integer(50..800),
                height <- integer(50..800),
                max_runs: 20 do
        image = make_image(width, height)

        assert {:ok, variants} = ProcessImage.generate_variants(image)

        for {name, binary} <- variants do
          expected_size = Map.fetch!(@variant_sizes, name)
          {:ok, decoded} = Image.from_binary(binary)
          {out_width, out_height, _bands} = Image.shape(decoded)

          assert out_width <= expected_size,
                 "#{name}: width #{out_width} exceeds target #{expected_size}"

          assert out_height <= expected_size,
                 "#{name}: height #{out_height} exceeds target #{expected_size}"
        end
      end
    end
  end

  # ---------------------------------------------------------------------------
  # Deterministic regression tests
  # ---------------------------------------------------------------------------

  describe "variant generation — deterministic cases" do
    test "square image produces all three variants at correct sizes" do
      image = make_image(500, 500)
      assert {:ok, variants} = ProcessImage.generate_variants(image)

      assert map_size(variants) == 3

      for {name, binary} <- variants do
        expected = Map.fetch!(@variant_sizes, name)
        {:ok, decoded} = Image.from_binary(binary)
        {w, h, _} = Image.shape(decoded)
        assert w == expected
        assert h == expected
      end
    end

    test "landscape image produces square variants via cover crop" do
      image = make_image(800, 200)
      assert {:ok, variants} = ProcessImage.generate_variants(image)

      for {name, binary} <- variants do
        expected = Map.fetch!(@variant_sizes, name)
        {:ok, decoded} = Image.from_binary(binary)
        {w, h, _} = Image.shape(decoded)
        assert w == expected
        assert h == expected
      end
    end

    test "portrait image produces square variants via cover crop" do
      image = make_image(200, 800)
      assert {:ok, variants} = ProcessImage.generate_variants(image)

      for {name, binary} <- variants do
        expected = Map.fetch!(@variant_sizes, name)
        {:ok, decoded} = Image.from_binary(binary)
        {w, h, _} = Image.shape(decoded)
        assert w == expected
        assert h == expected
      end
    end

    test "variant keys are exactly :thumbnail, :small, :medium" do
      image = make_image(400, 400)
      assert {:ok, variants} = ProcessImage.generate_variants(image)
      assert MapSet.new(Map.keys(variants)) == MapSet.new([:thumbnail, :small, :medium])
    end
  end
end
