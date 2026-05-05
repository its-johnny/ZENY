defmodule Zeny.Storage.FileSecurityTest do
  use ExUnit.Case, async: true

  alias Zeny.FileSecurity

  defp jpeg_binary, do: <<0xFF, 0xD8, 0xFF, 0xE0, 0x00, 0x10>> <> :binary.copy(<<0>>, 10)
  defp png_binary, do: <<0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A>> <> :binary.copy(<<0>>, 10)
  defp webp_binary, do: <<0x52, 0x49, 0x46, 0x46, 0x00, 0x00, 0x00, 0x00>> <> "WEBP"
  defp svg_binary, do: "<?xml version=\"1.0\"?><svg></svg>"
  defp elf_binary, do: <<0x7F, 0x45, 0x4C, 0x46, 0x02, 0x01, 0x01, 0x00>> <> :binary.copy(<<0>>, 8)
  defp pe_binary, do: <<0x4D, 0x5A, 0x90, 0x00>> <> :binary.copy(<<0>>, 12)
  defp macho_binary, do: <<0xCF, 0xFA, 0xED, 0xFE>> <> :binary.copy(<<0>>, 12)
  defp shell_script_binary, do: "#!/bin/bash\necho hello\n"
  defp php_binary, do: "<?php echo 1; ?>"
  defp eicar_binary, do: "X5O!P%@AP[4\\PZX54(P^)7CC)7}$EICAR-STANDARD-ANTIVIRUS-TEST-FILE!$H+H*"
  defp benign_text_binary, do: "Hello, this is a safe text file."

  describe "validate_mime_type/2 - JPEG" do
    test "accepts a valid JPEG binary" do
      assert :ok = FileSecurity.validate_mime_type(jpeg_binary(), "image/jpeg")
    end

    test "rejects a PNG binary declared as image/jpeg" do
      assert {:error, :mime_mismatch} = FileSecurity.validate_mime_type(png_binary(), "image/jpeg")
    end

    test "rejects a WebP binary declared as image/jpeg" do
      assert {:error, :mime_mismatch} = FileSecurity.validate_mime_type(webp_binary(), "image/jpeg")
    end

    test "rejects an ELF binary declared as image/jpeg" do
      assert {:error, :mime_mismatch} = FileSecurity.validate_mime_type(elf_binary(), "image/jpeg")
    end

    test "rejects a PE binary declared as image/jpeg" do
      assert {:error, :mime_mismatch} = FileSecurity.validate_mime_type(pe_binary(), "image/jpeg")
    end

    test "rejects a shell script declared as image/jpeg" do
      assert {:error, :mime_mismatch} = FileSecurity.validate_mime_type(shell_script_binary(), "image/jpeg")
    end
  end

  describe "validate_mime_type/2 - PNG" do
    test "accepts a valid PNG binary" do
      assert :ok = FileSecurity.validate_mime_type(png_binary(), "image/png")
    end

    test "rejects a JPEG binary declared as image/png" do
      assert {:error, :mime_mismatch} = FileSecurity.validate_mime_type(jpeg_binary(), "image/png")
    end

    test "rejects an ELF binary declared as image/png" do
      assert {:error, :mime_mismatch} = FileSecurity.validate_mime_type(elf_binary(), "image/png")
    end
  end

  describe "validate_mime_type/2 - WebP" do
    test "accepts a valid WebP binary" do
      assert :ok = FileSecurity.validate_mime_type(webp_binary(), "image/webp")
    end

    test "rejects a JPEG binary declared as image/webp" do
      assert {:error, :mime_mismatch} = FileSecurity.validate_mime_type(jpeg_binary(), "image/webp")
    end

    test "rejects a PNG binary declared as image/webp" do
      assert {:error, :mime_mismatch} = FileSecurity.validate_mime_type(png_binary(), "image/webp")
    end
  end

  describe "validate_mime_type/2 - SVG" do
    test "accepts an SVG binary starting with xml declaration" do
      assert :ok = FileSecurity.validate_mime_type(svg_binary(), "image/svg+xml")
    end

    test "accepts an SVG binary starting with svg tag" do
      assert :ok = FileSecurity.validate_mime_type("<svg></svg>", "image/svg+xml")
    end

    test "accepts an SVG binary starting with SVG uppercase tag" do
      assert :ok = FileSecurity.validate_mime_type("<SVG></SVG>", "image/svg+xml")
    end

    test "rejects a JPEG binary declared as image/svg+xml" do
      assert {:error, :mime_mismatch} = FileSecurity.validate_mime_type(jpeg_binary(), "image/svg+xml")
    end

    test "rejects a PE binary declared as image/svg+xml" do
      assert {:error, :mime_mismatch} = FileSecurity.validate_mime_type(pe_binary(), "image/svg+xml")
    end
  end

  describe "validate_mime_type/2 - unknown types" do
    test "rejects application/pdf" do
      pdf = <<0x25, 0x50, 0x44, 0x46>> <> " content"
      assert {:error, :mime_mismatch} = FileSecurity.validate_mime_type(pdf, "application/pdf")
    end

    test "rejects text/plain" do
      assert {:error, :mime_mismatch} = FileSecurity.validate_mime_type("hello world", "text/plain")
    end

    test "rejects application/octet-stream" do
      assert {:error, :mime_mismatch} = FileSecurity.validate_mime_type(<<0x00, 0x01, 0x02>>, "application/octet-stream")
    end

    test "rejects empty string content type" do
      assert {:error, :mime_mismatch} = FileSecurity.validate_mime_type(jpeg_binary(), "")
    end
  end

  describe "validate_not_executable/1" do
    test "accepts a valid JPEG binary" do
      assert :ok = FileSecurity.validate_not_executable(jpeg_binary())
    end

    test "accepts a valid PNG binary" do
      assert :ok = FileSecurity.validate_not_executable(png_binary())
    end

    test "accepts a valid WebP binary" do
      assert :ok = FileSecurity.validate_not_executable(webp_binary())
    end

    test "accepts a valid SVG binary" do
      assert :ok = FileSecurity.validate_not_executable(svg_binary())
    end

    test "rejects an ELF binary" do
      assert {:error, :executable_file} = FileSecurity.validate_not_executable(elf_binary())
    end

    test "rejects a PE binary" do
      assert {:error, :executable_file} = FileSecurity.validate_not_executable(pe_binary())
    end

    test "rejects a Mach-O binary" do
      assert {:error, :executable_file} = FileSecurity.validate_not_executable(macho_binary())
    end

    test "rejects a shell script" do
      assert {:error, :executable_file} = FileSecurity.validate_not_executable(shell_script_binary())
    end

    test "rejects a PHP script" do
      assert {:error, :executable_file} = FileSecurity.validate_not_executable(php_binary())
    end

    test "rejects a binary containing script tag" do
      binary = jpeg_binary() <> "<script>alert(1)</script>"
      assert {:error, :executable_file} = FileSecurity.validate_not_executable(binary)
    end
  end

  describe "scan_for_malware/1" do
    test "accepts a benign text binary" do
      assert :ok = FileSecurity.scan_for_malware(benign_text_binary())
    end

    test "accepts a valid JPEG binary" do
      assert :ok = FileSecurity.scan_for_malware(jpeg_binary())
    end

    test "accepts a valid PNG binary" do
      assert :ok = FileSecurity.scan_for_malware(png_binary())
    end

    test "rejects the EICAR test string" do
      assert {:error, :malware_detected} = FileSecurity.scan_for_malware(eicar_binary())
    end

    test "rejects eval base64_decode pattern" do
      binary = jpeg_binary() <> "eval(base64_decode(dGVzdA==))"
      assert {:error, :malware_detected} = FileSecurity.scan_for_malware(binary)
    end

    test "rejects PowerShell download cradle" do
      binary = "IEX(New-Object Net.WebClient).DownloadString(url)"
      assert {:error, :malware_detected} = FileSecurity.scan_for_malware(binary)
    end

    test "rejects document write unescape pattern" do
      binary = jpeg_binary() <> "document.write(unescape(x))"
      assert {:error, :malware_detected} = FileSecurity.scan_for_malware(binary)
    end

    test "rejects PHP webshell pattern" do
      binary = jpeg_binary() <> "passthru($_GET)"
      assert {:error, :malware_detected} = FileSecurity.scan_for_malware(binary)
    end

    test "rejects JSP webshell pattern" do
      binary = jpeg_binary() <> "Runtime.getRuntime().exec(cmd)"
      assert {:error, :malware_detected} = FileSecurity.scan_for_malware(binary)
    end

    test "rejects msfvenom marker" do
      binary = jpeg_binary() <> " generated by msfvenom "
      assert {:error, :malware_detected} = FileSecurity.scan_for_malware(binary)
    end
  end

  describe "validate_file/2 - combined pipeline" do
    test "accepts a clean JPEG binary" do
      assert :ok = FileSecurity.validate_file(jpeg_binary(), "image/jpeg")
    end

    test "accepts a clean PNG binary" do
      assert :ok = FileSecurity.validate_file(png_binary(), "image/png")
    end

    test "accepts a clean WebP binary" do
      assert :ok = FileSecurity.validate_file(webp_binary(), "image/webp")
    end

    test "accepts a clean SVG binary" do
      assert :ok = FileSecurity.validate_file(svg_binary(), "image/svg+xml")
    end

    test "rejects a PNG binary declared as image/jpeg" do
      assert {:error, :mime_mismatch} = FileSecurity.validate_file(png_binary(), "image/jpeg")
    end

    test "rejects an ELF binary declared as image/jpeg" do
      assert {:error, :mime_mismatch} = FileSecurity.validate_file(elf_binary(), "image/jpeg")
    end

    test "rejects a PE binary declared as image/jpeg" do
      assert {:error, :mime_mismatch} = FileSecurity.validate_file(pe_binary(), "image/jpeg")
    end

    test "rejects a shell script declared as image/jpeg" do
      assert {:error, :mime_mismatch} = FileSecurity.validate_file(shell_script_binary(), "image/jpeg")
    end

    test "rejects a JPEG binary containing EICAR malware signature" do
      binary = jpeg_binary() <> eicar_binary()
      assert {:error, :malware_detected} = FileSecurity.validate_file(binary, "image/jpeg")
    end

    test "rejects a PNG binary containing eval base64_decode payload" do
      binary = png_binary() <> "eval(base64_decode(dGVzdA==))"
      assert {:error, :malware_detected} = FileSecurity.validate_file(binary, "image/png")
    end

    test "rejects a WebP binary containing PHP webshell" do
      binary = webp_binary() <> "passthru($_GET)"
      assert {:error, :malware_detected} = FileSecurity.validate_file(binary, "image/webp")
    end

    test "returns mime_mismatch before executable check when both would fail" do
      result = FileSecurity.validate_file(pe_binary(), "image/png")
      assert {:error, :mime_mismatch} = result
    end
  end
end
