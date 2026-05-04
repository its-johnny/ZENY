defmodule Zeny.Emails.TemplatesTest do
  @moduledoc """
  Unit tests for Zeny.Emails.Templates.

  Verifies that each template function returns a correctly structured
  Swoosh.Email with the expected from, to, subject, text_body, and html_body.

  Requirements: 41.3
  """

  use Zeny.DataCase, async: true

  import Zeny.AccountsFixtures

  alias Zeny.Emails.Templates

  # ---------------------------------------------------------------------------
  # Helpers
  # ---------------------------------------------------------------------------

  defp plain_user do
    %{email: "test@example.com", username: "testuser"}
  end

  # ---------------------------------------------------------------------------
  # welcome/1
  # ---------------------------------------------------------------------------

  describe "welcome/1" do
    test "returns a Swoosh.Email struct" do
      user = user_fixture()
      email = Templates.welcome(user)
      assert %Swoosh.Email{} = email
    end

    test "from is ZENY noreply address" do
      user = user_fixture()
      email = Templates.welcome(user)
      assert email.from == {"ZENY", "noreply@zeny.es"}
    end

    test "to contains the user's email address" do
      user = user_fixture()
      email = Templates.welcome(user)
      assert Enum.any?(email.to, fn {_name, addr} -> addr == user.email end)
    end

    test "subject contains 'Welcome to ZENY'" do
      user = user_fixture()
      email = Templates.welcome(user)
      assert String.contains?(email.subject, "Welcome to ZENY")
    end

    test "text_body is not nil and contains username" do
      user = user_fixture()
      email = Templates.welcome(user)
      assert email.text_body != nil
      assert String.contains?(email.text_body, user.username)
    end

    test "html_body is not nil and contains username" do
      user = user_fixture()
      email = Templates.welcome(user)
      assert email.html_body != nil
      assert String.contains?(email.html_body, user.username)
    end

    test "html_body contains ZENY branding" do
      user = user_fixture()
      email = Templates.welcome(user)
      assert String.contains?(email.html_body, "ZENY")
    end

    test "html_body contains an unsubscribe link for a real user" do
      # user_fixture creates a DB record so unsubscribe_url_for can generate a token
      user = user_fixture()
      email = Templates.welcome(user)
      assert String.contains?(email.html_body, "Unsubscribe")
    end
  end

  # ---------------------------------------------------------------------------
  # password_reset/2
  # ---------------------------------------------------------------------------

  describe "password_reset/2" do
    test "returns a Swoosh.Email struct" do
      email = Templates.password_reset(plain_user(), "tok123")
      assert %Swoosh.Email{} = email
    end

    test "from is ZENY noreply address" do
      email = Templates.password_reset(plain_user(), "tok123")
      assert email.from == {"ZENY", "noreply@zeny.es"}
    end

    test "to contains the user's email address" do
      user = plain_user()
      email = Templates.password_reset(user, "tok123")
      assert Enum.any?(email.to, fn {_name, addr} -> addr == user.email end)
    end

    test "subject matches expected string" do
      email = Templates.password_reset(plain_user(), "tok123")
      assert email.subject == "Reset your ZENY password"
    end

    test "text_body is not nil and contains the reset token URL" do
      token = "unique_reset_token_abc"
      email = Templates.password_reset(plain_user(), token)
      assert email.text_body != nil
      assert String.contains?(email.text_body, token)
    end

    test "html_body is not nil and contains the reset token URL" do
      token = "unique_reset_token_abc"
      email = Templates.password_reset(plain_user(), token)
      assert email.html_body != nil
      assert String.contains?(email.html_body, token)
    end

    test "html_body contains ZENY branding" do
      email = Templates.password_reset(plain_user(), "tok123")
      assert String.contains?(email.html_body, "ZENY")
    end

    test "html_body does NOT contain an Unsubscribe link" do
      email = Templates.password_reset(plain_user(), "tok123")
      refute String.contains?(email.html_body, "Unsubscribe")
    end
  end

  # ---------------------------------------------------------------------------
  # invitation/4
  # ---------------------------------------------------------------------------

  describe "invitation/4" do
    test "returns a Swoosh.Email struct" do
      email = Templates.invitation("inv@example.com", "Acme Corp", "manager", "inv_tok")
      assert %Swoosh.Email{} = email
    end

    test "from is ZENY noreply address" do
      email = Templates.invitation("inv@example.com", "Acme Corp", "manager", "inv_tok")
      assert email.from == {"ZENY", "noreply@zeny.es"}
    end

    test "to contains the recipient email address" do
      email = Templates.invitation("inv@example.com", "Acme Corp", "manager", "inv_tok")
      assert Enum.any?(email.to, fn {_name, addr} -> addr == "inv@example.com" end)
    end

    test "subject contains the company name" do
      email = Templates.invitation("inv@example.com", "Acme Corp", "manager", "inv_tok")
      assert String.contains?(email.subject, "Acme Corp")
    end

    test "subject contains 'invited'" do
      email = Templates.invitation("inv@example.com", "Acme Corp", "manager", "inv_tok")
      assert String.contains?(String.downcase(email.subject), "invited")
    end

    test "text_body is not nil and contains company name and role" do
      email = Templates.invitation("inv@example.com", "Acme Corp", "manager", "inv_tok")
      assert email.text_body != nil
      assert String.contains?(email.text_body, "Acme Corp")
      assert String.contains?(email.text_body, "Manager")
    end

    test "html_body is not nil and contains company name" do
      email = Templates.invitation("inv@example.com", "Acme Corp", "manager", "inv_tok")
      assert email.html_body != nil
      assert String.contains?(email.html_body, "Acme Corp")
    end

    test "html_body contains ZENY branding" do
      email = Templates.invitation("inv@example.com", "Acme Corp", "manager", "inv_tok")
      assert String.contains?(email.html_body, "ZENY")
    end

    test "html_body does NOT contain an Unsubscribe link" do
      email = Templates.invitation("inv@example.com", "Acme Corp", "manager", "inv_tok")
      refute String.contains?(email.html_body, "Unsubscribe")
    end
  end

  # ---------------------------------------------------------------------------
  # account_deletion/1
  # ---------------------------------------------------------------------------

  describe "account_deletion/1" do
    test "returns a Swoosh.Email struct" do
      email = Templates.account_deletion(plain_user())
      assert %Swoosh.Email{} = email
    end

    test "from is ZENY noreply address" do
      email = Templates.account_deletion(plain_user())
      assert email.from == {"ZENY", "noreply@zeny.es"}
    end

    test "to contains the user's email address" do
      user = plain_user()
      email = Templates.account_deletion(user)
      assert Enum.any?(email.to, fn {_name, addr} -> addr == user.email end)
    end

    test "subject matches expected string" do
      email = Templates.account_deletion(plain_user())
      assert email.subject == "Your ZENY account has been deleted"
    end

    test "text_body is not nil and contains username" do
      user = plain_user()
      email = Templates.account_deletion(user)
      assert email.text_body != nil
      assert String.contains?(email.text_body, user.username)
    end

    test "html_body is not nil and contains username" do
      user = plain_user()
      email = Templates.account_deletion(user)
      assert email.html_body != nil
      assert String.contains?(email.html_body, user.username)
    end

    test "html_body contains ZENY branding" do
      email = Templates.account_deletion(plain_user())
      assert String.contains?(email.html_body, "ZENY")
    end

    test "html_body does NOT contain an Unsubscribe link" do
      email = Templates.account_deletion(plain_user())
      refute String.contains?(email.html_body, "Unsubscribe")
    end
  end
end
