defmodule Zeny.AccountsFixtures do
  @moduledoc "Test fixtures for the Accounts context."

  alias Zeny.Accounts
  alias Zeny.Repo

  @doc "Creates a user with valid default attributes."
  def user_fixture(attrs \\ %{}) do
    unique = System.unique_integer([:positive])

    attrs =
      Enum.into(attrs, %{
        email: "user#{unique}@example.com",
        username: "user#{unique}",
        password: "Password1!"
      })

    {:ok, user} = Accounts.register_user(attrs)
    user
  end

  @doc """
  Inserts a minimal company row and returns its UUID string.

  Used in tests that need a valid company_id for FK constraints.
  The Company schema is not yet implemented (Phase 3), so we insert directly.
  """
  def company_id_fixture do
    id = Ecto.UUID.generate()
    {:ok, id_bin} = Ecto.UUID.dump(id)
    unique = System.unique_integer([:positive])
    now = DateTime.utc_now() |> DateTime.truncate(:second) |> DateTime.to_naive()

    Repo.insert_all("companies", [
      %{
        id: id_bin,
        name: "Test Company #{unique}",
        contact_email: "company#{unique}@example.com",
        settings: "{}",
        inserted_at: now,
        updated_at: now
      }
    ])

    id
  end
end
