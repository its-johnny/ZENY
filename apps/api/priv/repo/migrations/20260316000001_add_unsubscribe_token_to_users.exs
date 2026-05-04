defmodule Zeny.Repo.Migrations.AddUnsubscribeTokenToUsers do
  use Ecto.Migration

  def up do
    alter table(:users) do
      add :unsubscribe_token, :string, size: 64
    end

    create unique_index(:users, [:unsubscribe_token],
             where: "unsubscribe_token IS NOT NULL",
             name: :users_unsubscribe_token_index
           )
  end

  def down do
    drop_if_exists index(:users, [:unsubscribe_token], name: :users_unsubscribe_token_index)

    alter table(:users) do
      remove :unsubscribe_token
    end
  end
end
