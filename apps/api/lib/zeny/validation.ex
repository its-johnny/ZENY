defmodule Zeny.Validation do
  @moduledoc """
  Reusable validation functions for common data formats.

  Provides standalone validators that return `:ok` or `{:error, message}`,
  as well as Ecto changeset helpers that wrap `Ecto.Changeset.validate_format/4`.

  Requirements: 61.1, 61.2, 61.5, 61.6, 61.7
  """

  import Ecto.Changeset

  # ---------------------------------------------------------------------------
  # Standalone validators
  # ---------------------------------------------------------------------------

  @doc """
  Validates an email address against an RFC 5322-compatible regex.

  Returns `:ok` for valid emails, `{:error, message}` otherwise.

  ## Examples

      iex> Zeny.Validation.validate_email("user@example.com")
      :ok

      iex> Zeny.Validation.validate_email("notanemail")
      {:error, "must be a valid email address"}
  """
  @spec validate_email(String.t()) :: :ok | {:error, String.t()}
  def validate_email(email) when is_binary(email) do
    # RFC 5322-compatible regex: allows alphanumeric + special chars in local part,
    # alphanumeric + hyphens in domain, and 2+ alphanumeric chars in TLD
    if Regex.match?(~r/^[A-Za-z0-9._%+\-]+@[A-Za-z0-9.\-]+\.[A-Za-z0-9]{2,}$/, email) do
      :ok
    else
      {:error, "must be a valid email address"}
    end
  end

  def validate_email(_), do: {:error, "must be a valid email address"}

  @doc """
  Validates a phone number in E.164 format (`+` followed by 7–15 digits).

  Returns `:ok` for valid phones, `{:error, message}` otherwise.

  ## Examples

      iex> Zeny.Validation.validate_phone("+34612345678")
      :ok

      iex> Zeny.Validation.validate_phone("612345678")
      {:error, "must be a valid E.164 phone number (e.g. +34612345678)"}
  """
  @spec validate_phone(String.t()) :: :ok | {:error, String.t()}
  def validate_phone(phone) when is_binary(phone) do
    if Regex.match?(~r/^\+[0-9]{7,15}$/, phone) do
      :ok
    else
      {:error, "must be a valid E.164 phone number (e.g. +34612345678)"}
    end
  end

  def validate_phone(_), do: {:error, "must be a valid E.164 phone number (e.g. +34612345678)"}

  @doc """
  Validates a URL — must start with `http://` or `https://` and have a valid host.

  Returns `:ok` for valid URLs, `{:error, message}` otherwise.

  ## Examples

      iex> Zeny.Validation.validate_url("https://example.com")
      :ok

      iex> Zeny.Validation.validate_url("ftp://example.com")
      {:error, "must be a valid URL starting with http:// or https://"}
  """
  @spec validate_url(String.t()) :: :ok | {:error, String.t()}
  def validate_url(url) when is_binary(url) do
    if Regex.match?(~r/^https?:\/\/[^\s\/$.?#].[^\s]*$/, url) do
      :ok
    else
      {:error, "must be a valid URL starting with http:// or https://"}
    end
  end

  def validate_url(_), do: {:error, "must be a valid URL starting with http:// or https://"}

  @doc """
  Validates password strength.

  Requirements:
  - Minimum 8 characters
  - At least one uppercase letter
  - At least one lowercase letter
  - At least one digit

  Returns `:ok` when all rules pass, `{:error, [messages]}` with a list of
  failure messages otherwise.

  ## Examples

      iex> Zeny.Validation.validate_password_strength("Password1")
      :ok

      iex> Zeny.Validation.validate_password_strength("password")
      {:error, ["must contain at least one uppercase letter", "must contain at least one digit"]}
  """
  @spec validate_password_strength(String.t()) :: :ok | {:error, [String.t()]}
  def validate_password_strength(password) when is_binary(password) do
    errors =
      []
      |> maybe_add_error(String.length(password) < 8, "must be at least 8 characters")
      |> maybe_add_error(
        not Regex.match?(~r/[A-Z]/, password),
        "must contain at least one uppercase letter"
      )
      |> maybe_add_error(
        not Regex.match?(~r/[a-z]/, password),
        "must contain at least one lowercase letter"
      )
      |> maybe_add_error(
        not Regex.match?(~r/[0-9]/, password),
        "must contain at least one digit"
      )

    case errors do
      [] -> :ok
      msgs -> {:error, msgs}
    end
  end

  def validate_password_strength(_) do
    {:error,
     [
       "must be at least 8 characters",
       "must contain at least one uppercase letter",
       "must contain at least one lowercase letter",
       "must contain at least one digit"
     ]}
  end

  # ---------------------------------------------------------------------------
  # Ecto changeset helpers
  # ---------------------------------------------------------------------------

  @doc """
  Ecto changeset helper: validates that `field` contains a valid email address.

  Wraps `Ecto.Changeset.validate_format/4` with the RFC 5322 regex.
  """
  @spec validate_email_format(Ecto.Changeset.t(), atom()) :: Ecto.Changeset.t()
  def validate_email_format(changeset, field) do
    validate_format(changeset, field, ~r/^[A-Za-z0-9._%+\-]+@[A-Za-z0-9.\-]+\.[A-Za-z0-9]{2,}$/,
      message: "must be a valid email address"
    )
  end

  @doc """
  Ecto changeset helper: validates that `field` contains a valid E.164 phone number.

  Wraps `Ecto.Changeset.validate_format/4` with the E.164 regex.
  """
  @spec validate_phone_format(Ecto.Changeset.t(), atom()) :: Ecto.Changeset.t()
  def validate_phone_format(changeset, field) do
    validate_format(changeset, field, ~r/^\+[0-9]{7,15}$/,
      message: "must be a valid E.164 phone number (e.g. +34612345678)"
    )
  end

  @doc """
  Ecto changeset helper: validates that `field` contains a valid URL.

  Wraps `Ecto.Changeset.validate_format/4` with the URL regex.
  """
  @spec validate_url_format(Ecto.Changeset.t(), atom()) :: Ecto.Changeset.t()
  def validate_url_format(changeset, field) do
    validate_format(changeset, field, ~r/^https?:\/\/[^\s\/$.?#].[^\s]*$/,
      message: "must be a valid URL starting with http:// or https://"
    )
  end

  # ---------------------------------------------------------------------------
  # Private helpers
  # ---------------------------------------------------------------------------

  defp maybe_add_error(errors, true, message), do: errors ++ [message]
  defp maybe_add_error(errors, false, _message), do: errors
end
