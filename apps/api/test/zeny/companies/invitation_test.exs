defmodule Zeny.Companies.InvitationTest do
  use Zeny.DataCase, async: true

  alias Zeny.Accounts
  alias Zeny.Accounts.UserCompanyRole
  alias Zeny.Companies
  alias Zeny.Companies.Invitation
  alias Zeny.Repo

  @moduledoc """
  Unit tests for the manager invitation system.

  Requirements: 11.1, 11.2, 11.3, 11.4, 11.5, 11.7
  """

  # ---------------------------------------------------------------------------
  # Helpers
  # ---------------------------------------------------------------------------

  defp create_user(overrides \\ %{}) do
    attrs =
      Map.merge(
        %{
          email: "user#{System.unique_integer()}@example.com",
          username: "user#{System.unique_integer([:positive])}",
          password: "Password1"
        },
        overrides
      )

    {:ok, user} = Accounts.register_user(attrs)
    user
  end

  defp create_company_for(user, overrides \\ %{}) do
    attrs =
      Map.merge(
        %{
          name: "Company #{System.unique_integer([:positive])}",
          contact_email: "contact#{System.unique_integer()}@example.com"
        },
        overrides
      )

    {:ok, %{company: company}} = Companies.create_company(user.id, attrs)
    company
  end

  # ---------------------------------------------------------------------------
  # invite_manager/4 — Requirements 11.1, 11.2
  # ---------------------------------------------------------------------------

  describe "invite_manager/4" do
    test "COMPANY_ADMIN can invite a manager" do
      admin = create_user()
      company = create_company_for(admin)

      assert {:ok, %{invitation: invitation, token: token}} =
               Companies.invite_manager(admin, company.id, "newmanager@example.com", "MANAGER")

      assert invitation.email == "newmanager@example.com"
      assert invitation.role == "MANAGER"
      assert invitation.company_id == company.id
      assert invitation.invited_by_id == admin.id
      assert invitation.accepted_at == nil
      assert is_binary(token)
      assert String.length(token) > 0
    end

    test "invitation expires in 7 days" do
      admin = create_user()
      company = create_company_for(admin)

      {:ok, %{invitation: invitation}} =
        Companies.invite_manager(admin, company.id, "exp@example.com")

      now = DateTime.utc_now()
      diff = DateTime.diff(invitation.expires_at, now, :second)

      # ~7 days = 604800 seconds, allow ±60s tolerance
      assert diff > 604_800 - 60
      assert diff <= 604_800 + 60
    end

    test "token is stored as bcrypt hash, not plaintext" do
      admin = create_user()
      company = create_company_for(admin)

      {:ok, %{invitation: invitation, token: plain_token}} =
        Companies.invite_manager(admin, company.id, "hash@example.com")

      refute invitation.token_hash == plain_token
      assert Bcrypt.verify_pass(plain_token, invitation.token_hash)
    end

    test "enqueues an invitation email job" do
      admin = create_user()
      company = create_company_for(admin)

      {:ok, _} = Companies.invite_manager(admin, company.id, "email@example.com")

      assert_enqueued(
        worker: Zeny.Workers.SendInvitationEmail,
        args: %{"email" => "email@example.com"}
      )
    end

    test "COMPANY_ADMIN can invite with COMPANY_ADMIN role" do
      admin = create_user()
      company = create_company_for(admin)

      assert {:ok, %{invitation: invitation}} =
               Companies.invite_manager(admin, company.id, "coadmin@example.com", "COMPANY_ADMIN")

      assert invitation.role == "COMPANY_ADMIN"
    end

    test "non-member cannot invite" do
      admin = create_user()
      outsider = create_user()
      company = create_company_for(admin)

      assert {:error, :unauthorized} =
               Companies.invite_manager(outsider, company.id, "x@example.com")
    end

    test "MANAGER role cannot invite (requires COMPANY_ADMIN)" do
      admin = create_user()
      manager = create_user()
      company = create_company_for(admin)
      {:ok, _} = Companies.assign_role(manager.id, company.id, "MANAGER")

      assert {:error, :unauthorized} =
               Companies.invite_manager(manager, company.id, "x@example.com")
    end

    test "returns not_found for unknown company" do
      admin = create_user()
      fake_id = Ecto.UUID.generate()

      assert {:error, :not_found} =
               Companies.invite_manager(admin, fake_id, "x@example.com")
    end

    test "returns error for invalid email" do
      admin = create_user()
      company = create_company_for(admin)

      assert {:error, changeset} =
               Companies.invite_manager(admin, company.id, "not-an-email")

      assert errors_on(changeset)[:email]
    end
  end

  # ---------------------------------------------------------------------------
  # accept_invitation/2 — Requirements 11.3, 11.4, 11.5
  # ---------------------------------------------------------------------------

  describe "accept_invitation/2" do
    test "existing user can accept an invitation" do
      admin = create_user()
      company = create_company_for(admin)
      invitee = create_user()

      {:ok, %{token: token}} =
        Companies.invite_manager(admin, company.id, invitee.email)

      assert {:ok, %{role: role, invitation: inv}} =
               Companies.accept_invitation(invitee, token)

      assert role.user_id == invitee.id
      assert role.company_id == company.id
      assert role.role == "MANAGER"
      assert inv.accepted_at != nil
    end

    test "new user can accept an invitation after registering" do
      admin = create_user()
      company = create_company_for(admin)

      {:ok, %{token: token}} =
        Companies.invite_manager(admin, company.id, "newbie@example.com")

      # Simulate new user registering (different email — invitation is by email,
      # but acceptance is by user record; caller links them)
      new_user = create_user(%{email: "newbie_registered@example.com"})

      assert {:ok, %{role: role}} = Companies.accept_invitation(new_user, token)
      assert role.user_id == new_user.id
    end

    test "acceptance creates user_company_role in the database" do
      admin = create_user()
      company = create_company_for(admin)
      invitee = create_user()

      {:ok, %{token: token}} =
        Companies.invite_manager(admin, company.id, invitee.email)

      {:ok, _} = Companies.accept_invitation(invitee, token)

      db_role = Repo.get_by(UserCompanyRole, user_id: invitee.id, company_id: company.id)
      assert db_role != nil
      assert db_role.role == "MANAGER"
    end

    test "invitation is marked as accepted after use" do
      admin = create_user()
      company = create_company_for(admin)
      invitee = create_user()

      {:ok, %{invitation: invitation, token: token}} =
        Companies.invite_manager(admin, company.id, invitee.email)

      {:ok, _} = Companies.accept_invitation(invitee, token)

      updated = Repo.get(Invitation, invitation.id)
      assert updated.accepted_at != nil
    end

    test "invalid token is rejected" do
      invitee = create_user()

      assert {:error, :invalid_token} =
               Companies.accept_invitation(invitee, "totally-fake-token")
    end

    test "expired invitation is rejected" do
      admin = create_user()
      company = create_company_for(admin)
      invitee = create_user()

      {:ok, %{invitation: invitation, token: token}} =
        Companies.invite_manager(admin, company.id, invitee.email)

      # Manually expire the invitation
      past = DateTime.add(DateTime.utc_now(), -1, :second) |> DateTime.truncate(:second)

      invitation
      |> Ecto.Changeset.change(expires_at: past)
      |> Repo.update!()

      assert {:error, :invalid_token} =
               Companies.accept_invitation(invitee, token)
    end

    test "already-accepted invitation cannot be accepted again" do
      admin = create_user()
      company = create_company_for(admin)
      invitee = create_user()
      second_user = create_user()

      {:ok, %{token: token}} =
        Companies.invite_manager(admin, company.id, invitee.email)

      {:ok, _} = Companies.accept_invitation(invitee, token)

      # Second acceptance attempt should fail — invitation is no longer pending
      assert {:error, :invalid_token} =
               Companies.accept_invitation(second_user, token)
    end
  end

  # ---------------------------------------------------------------------------
  # remove_manager/3 — Requirements 11.7
  # ---------------------------------------------------------------------------

  describe "remove_manager/3" do
    test "COMPANY_ADMIN can remove a manager" do
      admin = create_user()
      manager = create_user()
      company = create_company_for(admin)
      {:ok, _} = Companies.assign_role(manager.id, company.id, "MANAGER")

      assert {:ok, _} = Companies.remove_manager(admin, company.id, manager.id)

      assert Repo.get_by(UserCompanyRole, user_id: manager.id, company_id: company.id) == nil
    end

    test "removal only affects the specified company" do
      admin = create_user()
      manager = create_user()
      company1 = create_company_for(admin)
      company2 = create_company_for(admin)

      {:ok, _} = Companies.assign_role(manager.id, company1.id, "MANAGER")
      {:ok, _} = Companies.assign_role(manager.id, company2.id, "MANAGER")

      {:ok, _} = Companies.remove_manager(admin, company1.id, manager.id)

      assert Repo.get_by(UserCompanyRole, user_id: manager.id, company_id: company1.id) == nil
      assert Repo.get_by(UserCompanyRole, user_id: manager.id, company_id: company2.id) != nil
    end

    test "non-member cannot remove a manager" do
      admin = create_user()
      outsider = create_user()
      manager = create_user()
      company = create_company_for(admin)
      {:ok, _} = Companies.assign_role(manager.id, company.id, "MANAGER")

      assert {:error, :unauthorized} =
               Companies.remove_manager(outsider, company.id, manager.id)
    end

    test "MANAGER role cannot remove another manager" do
      admin = create_user()
      manager1 = create_user()
      manager2 = create_user()
      company = create_company_for(admin)
      {:ok, _} = Companies.assign_role(manager1.id, company.id, "MANAGER")
      {:ok, _} = Companies.assign_role(manager2.id, company.id, "MANAGER")

      assert {:error, :unauthorized} =
               Companies.remove_manager(manager1, company.id, manager2.id)
    end

    test "returns not_found when user has no role in company" do
      admin = create_user()
      non_member = create_user()
      company = create_company_for(admin)

      assert {:error, :not_found} =
               Companies.remove_manager(admin, company.id, non_member.id)
    end
  end

  # ---------------------------------------------------------------------------
  # list_pending_invitations/1
  # ---------------------------------------------------------------------------

  describe "list_pending_invitations/1" do
    test "returns only pending (non-accepted, non-expired) invitations" do
      admin = create_user()
      company = create_company_for(admin)
      invitee = create_user()

      {:ok, %{invitation: pending_inv}} =
        Companies.invite_manager(admin, company.id, "pending@example.com")

      {:ok, %{token: accepted_token}} =
        Companies.invite_manager(admin, company.id, "accepted@example.com")

      Companies.accept_invitation(invitee, accepted_token)

      pending = Companies.list_pending_invitations(company.id)
      ids = Enum.map(pending, & &1.id)

      assert pending_inv.id in ids
      refute Enum.any?(pending, &(&1.accepted_at != nil))
    end
  end

  # ---------------------------------------------------------------------------
  # Invitation schema changeset tests
  # ---------------------------------------------------------------------------

  describe "Invitation.creation_changeset/2" do
    test "valid attrs produce a valid changeset" do
      now = DateTime.utc_now() |> DateTime.truncate(:second)

      attrs = %{
        company_id: Ecto.UUID.generate(),
        email: "test@example.com",
        role: "MANAGER",
        token_hash: "somehash",
        invited_by_id: Ecto.UUID.generate(),
        expires_at: DateTime.add(now, 604_800, :second)
      }

      cs = Invitation.creation_changeset(%Invitation{}, attrs)
      assert cs.valid?
    end

    test "invalid role is rejected" do
      now = DateTime.utc_now() |> DateTime.truncate(:second)

      attrs = %{
        company_id: Ecto.UUID.generate(),
        email: "test@example.com",
        role: "SUPERADMIN",
        token_hash: "somehash",
        invited_by_id: Ecto.UUID.generate(),
        expires_at: DateTime.add(now, 604_800, :second)
      }

      cs = Invitation.creation_changeset(%Invitation{}, attrs)
      refute cs.valid?
      assert cs.errors[:role]
    end

    test "invalid email is rejected" do
      now = DateTime.utc_now() |> DateTime.truncate(:second)

      attrs = %{
        company_id: Ecto.UUID.generate(),
        email: "not-an-email",
        role: "MANAGER",
        token_hash: "somehash",
        invited_by_id: Ecto.UUID.generate(),
        expires_at: DateTime.add(now, 604_800, :second)
      }

      cs = Invitation.creation_changeset(%Invitation{}, attrs)
      refute cs.valid?
      assert cs.errors[:email]
    end
  end
end
