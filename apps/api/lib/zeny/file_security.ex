defmodule Zeny.FileSecurity do
  @moduledoc """
  File upload security validation.

  Provides two layers of protection for uploaded files:

  1. **MIME type validation** — inspects the file's magic bytes (binary
     signature) and verifies they match the declared `content_type`.  This
     prevents attackers from disguising a dangerous file as an image by
     simply changing the extension or the `Content-Type` header.

  2. **Malware signature scanning** — checks the binary against a set of
     known-bad byte patterns (EICAR test string, common executable headers,
     script injection markers).  This is a lightweight, dependency-free
     first-pass filter; a production deployment should complement it with a
     dedicated AV service (e.g. ClamAV via a sidecar).

  Requirements: 23.4, 69.6, 69.7
  """

  require Logger

  # ---------------------------------------------------------------------------
  # Magic-byte signatures
  # ---------------------------------------------------------------------------

  # Each entry: {content_type, list_of_magic_byte_prefixes}
  # A file is considered valid when its binary starts with *any* of the listed
  # prefixes for the declared content type.
  @magic_bytes %{
    "image/jpeg" => [
      # Standard JFIF / EXIF JPEG
      <<0xFF, 0xD8, 0xFF>>,
      # JPEG 2000 (rare but valid)
      <<0x00, 0x00, 0x00, 0x0C, 0x6A, 0x50, 0x20, 0x20>>
    ],
    "image/png" => [
      <<0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A>>
    ],
    "image/webp" => [
      # RIFF....WEBP
      <<0x52, 0x49, 0x46, 0x46>>
    ],
    "image/svg+xml" => [
      # UTF-8 BOM + SVG
      <<0xEF, 0xBB, 0xBF>>,
      # Plain XML declaration
      "<?xml",
      # Direct SVG tag
      "<svg",
      # SVG with namespace
      "<SVG"
    ]
  }

  # ---------------------------------------------------------------------------
  # Executable / dangerous file signatures
  # ---------------------------------------------------------------------------

  # Patterns that indicate an executable or script regardless of declared type.
  @executable_signatures [
    # ELF (Linux/Unix executables)
    <<0x7F, 0x45, 0x4C, 0x46>>,
    # PE (Windows .exe / .dll)
    <<0x4D, 0x5A>>,
    # Mach-O 32-bit (macOS)
    <<0xCE, 0xFA, 0xED, 0xFE>>,
    # Mach-O 64-bit (macOS)
    <<0xCF, 0xFA, 0xED, 0xFE>>,
    # Mach-O fat binary
    <<0xCA, 0xFE, 0xBA, 0xBE>>,
    # Java class file
    <<0xCA, 0xFE, 0xBA, 0xBE>>,
    # Python compiled bytecode (.pyc)
    <<0x0D, 0x0A, 0x0D, 0x0A>>,
    # Shell script shebang
    "#!/",
    # PHP opening tag
    "<?php",
    # ASP/ASPX
    "<%@",
    # HTML with script
    "<script"
  ]

  # ---------------------------------------------------------------------------
  # Malware signatures
  # ---------------------------------------------------------------------------

  # Lightweight signature list.  The EICAR test string is the canonical
  # "safe" malware test file; the others are common dropper / exploit markers.
  @malware_signatures [
    # EICAR anti-malware test string
    "X5O!P%@AP[4\\PZX54(P^)7CC)7}$EICAR-STANDARD-ANTIVIRUS-TEST-FILE!$H+H*",
    # Common exploit kit marker
    "eval(base64_decode(",
    # PowerShell download cradle
    "IEX(New-Object Net.WebClient)",
    # JavaScript obfuscation marker
    "document.write(unescape(",
    # VBScript dropper
    "CreateObject(\"WScript.Shell\")",
    # Metasploit payload marker
    "msfvenom",
    # Common webshell marker
    "passthru($_",
    # PHP webshell
    "system($_GET",
    # JSP webshell
    "Runtime.getRuntime().exec("
  ]

  # ---------------------------------------------------------------------------
  # Public API
  # ---------------------------------------------------------------------------

  @doc """
  Validates that the file's actual content (magic bytes) matches the declared
  `content_type`.

  Returns `:ok` when the content matches, or `{:error, :mime_mismatch}` when
  the binary signature does not correspond to the declared type.

  For SVG files the check is relaxed to a text-based prefix scan because SVG
  is XML and has no fixed binary magic bytes.

  Requirements: 23.4, 69.6
  """
  @spec validate_mime_type(binary(), String.t()) :: :ok | {:error, :mime_mismatch}
  def validate_mime_type(binary, content_type) when is_binary(binary) and is_binary(content_type) do
    case Map.get(@magic_bytes, content_type) do
      nil ->
        # Unknown / unsupported content type — reject
        {:error, :mime_mismatch}

      signatures ->
        if any_prefix_matches?(binary, signatures) do
          :ok
        else
          Logger.warning(
            "[FileSecurity] MIME mismatch: declared=#{content_type}, " <>
              "actual_header=#{inspect(:binary.part(binary, 0, min(byte_size(binary), 16)))}"
          )

          {:error, :mime_mismatch}
        end
    end
  end

  @doc """
  Checks whether the binary contains any executable file signatures.

  Returns `:ok` when no executable signatures are found, or
  `{:error, :executable_file}` when a known executable header is detected.

  Requirements: 23.4, 69.6
  """
  @spec validate_not_executable(binary()) :: :ok | {:error, :executable_file}
  def validate_not_executable(binary) when is_binary(binary) do
    if any_signature_present?(binary, @executable_signatures) do
      Logger.warning("[FileSecurity] Executable file signature detected in upload")
      {:error, :executable_file}
    else
      :ok
    end
  end

  @doc """
  Scans the binary for known malware signatures.

  Returns `:ok` when no malware signatures are found, or
  `{:error, :malware_detected}` when a suspicious pattern is detected.

  This is a lightweight first-pass filter.  Production deployments should
  complement this with a dedicated AV service.

  Requirements: 69.7
  """
  @spec scan_for_malware(binary()) :: :ok | {:error, :malware_detected}
  def scan_for_malware(binary) when is_binary(binary) do
    if any_signature_present?(binary, @malware_signatures) do
      Logger.warning("[FileSecurity] Malware signature detected in upload")
      {:error, :malware_detected}
    else
      :ok
    end
  end

  @doc """
  Runs all security checks in sequence: MIME validation, executable check,
  and malware scan.

  Returns `:ok` only when all checks pass.  Returns the first error
  encountered otherwise.

  Requirements: 23.4, 69.6, 69.7
  """
  @spec validate_file(binary(), String.t()) ::
          :ok | {:error, :mime_mismatch | :executable_file | :malware_detected}
  def validate_file(binary, content_type) when is_binary(binary) and is_binary(content_type) do
    with :ok <- validate_mime_type(binary, content_type),
         :ok <- validate_not_executable(binary),
         :ok <- scan_for_malware(binary) do
      :ok
    end
  end

  # ---------------------------------------------------------------------------
  # Private helpers
  # ---------------------------------------------------------------------------

  # Returns true if the binary starts with any of the given prefix patterns.
  defp any_prefix_matches?(binary, prefixes) do
    Enum.any?(prefixes, fn prefix ->
      prefix_size = byte_size(prefix)

      if byte_size(binary) >= prefix_size do
        :binary.part(binary, 0, prefix_size) == prefix
      else
        false
      end
    end)
  end

  # Returns true if any of the given signatures appear anywhere in the binary.
  # Uses :binary.match/2 for efficient Boyer-Moore search.
  defp any_signature_present?(binary, signatures) do
    Enum.any?(signatures, fn sig ->
      :binary.match(binary, sig) != :nomatch
    end)
  end
end
