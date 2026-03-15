defmodule Zeny.Accounts.UserTest do
  use Zeny.DataCase, async: true

  alias Zeny.Accounts.User

  describe "registration_changeset/2" do
    test "valid attrs produce a valid changeset" do
      attrs = %{email: "test@example.com", username: "testuser", password: "Password1"}
      changeset = User.registration_changeset(%User{}, attrs)
      assert changeset.valid?
    end

    test "password is hashed and virtual field cleared" do
      attrs = %{email: "test@example.com", username: "testuser", password: "Password1"}
      changeset = User.registration_changeset(%User{}, attrs)
      assert get_change(changeset, :password_hash) != nil
      refute get_change(changeset, :password)
    end

    test "invalid email returns error" do
      attrs = %{email: "not-an-email", username: "testuser", password: "Password1"}
      changeset = User.registration_changeset(%User{}, attrs)
      refute changeset.valid?
      assert {:email, _} = hd(changeset.errors)
    end

    test "short password returns error" do
      attrs = %{email: "test@example.com", username: "testuser", password: "Ab1"}
      changeset = User.registration_changeset(%User{}, attrs)
      refute changeset.valid?
    end

    test "password without uppercase returns error" do
      attrs = %{email: "test@example.com", username: "testuser", password: "password1"}
      changeset = User.registration_changeset(%User{}, attrs)
      refute changeset.valid?
    end

    test "password without number returns error" do
      attrs = %{email: "test@example.com", username: "testuser", password: "Password"}
      changeset = User.registration_changeset(%User{}, attrs)
      refute changeset.valid?
    end

    test "missing required fields returns errors" do
      changeset = User.registration_changeset(%User{}, %{})
      refute changeset.valid?
      assert length(changeset.errors) >= 3
    end
  end
end
