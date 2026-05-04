alias Zeny.{Repo, Accounts}
alias Zeny.Accounts.User

case Repo.get_by(User, email: "admin@zeny.es") do
  nil ->
    {:ok, user} = Accounts.register_user(%{
      email: "admin@zeny.es",
      username: "admin",
      password: "Admin1234!",
      password_confirmation: "Admin1234!"
    })

    user
    |> Ecto.Changeset.change(%{global_role: "SUPERADMIN", verified_at: DateTime.utc_now() |> DateTime.truncate(:second)})
    |> Repo.update!()

    IO.puts("✅ Usuario admin@zeny.es creado con rol SUPERADMIN")

  existing ->
    existing
    |> Ecto.Changeset.change(%{global_role: "SUPERADMIN", verified_at: DateTime.utc_now() |> DateTime.truncate(:second)})
    |> Repo.update!()

    IO.puts("✅ Usuario admin@zeny.es ya existia, rol actualizado a SUPERADMIN")
end
