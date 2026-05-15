defmodule Zeny.Emails.TemplatesTest do
  @moduledoc """
  Unit tests for Zeny.Emails.Templates.

  Verifies that each template function returns a correctly structured
  Swoosh.Email with the expected from, to, subject, text_body, and html_body.

  Tests run with locale set to "en" to verify English translations, and
  include locale-switching tests to verify Spanish translations work.

  Requirements: 29.3, 41.3
  """

  use Zeny.DataCase, async: true

  import Zeny.AccountsFixtures

  alias Zeny.Emails.Templates

  # ---------------------------------------------------------------------------
  # Helpers
  # ---------------------------------------------------------------------------

  defp plain_user do
    %{email: "test@example.com", username: "testuser", language: "EN"}
  end

  defp plain_user_es do
    %{email: "test@example.com", username: "testuser", language: "ES"}
  end

  setup do
    # Default to English locale for most tests
    Gettext.put_locale(ZenyWeb.Gettext, "en")
    :ok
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

    test "subject contains English welcome text" do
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
      user = user_fixture()
      email = Templates.welcome(user)
      # The unsubscribe footer text is localized
      assert String.contains?(email.html_body, "unsubscribe") or
               String.contains?(email.html_body, "Unsubscribe") or
               String.contains?(email.html_body, "baja")
    end

    test "Spanish locale renders Spanish subject" do
      Gettext.put_locale(ZenyWeb.Gettext, "es")
      user = user_fixture()
      email = Templates.welcome(user)
      assert String.contains?(email.subject, "Bienvenido")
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

    test "subject matches expected English string" do
      email = Templates.password_reset(plain_user(), "tok123")
      assert email.subject == "Reset your password"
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

    test "Spanish locale renders Spanish subject" do
      Gettext.put_locale(ZenyWeb.Gettext, "es")
      email = Templates.password_reset(plain_user_es(), "tok123")
      assert String.contains?(email.subject, "Restablecer")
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

    test "Spanish locale renders Spanish subject" do
      Gettext.put_locale(ZenyWeb.Gettext, "es")
      email = Templates.invitation("inv@example.com", "Acme Corp", "manager", "inv_tok")
      assert String.contains?(String.downcase(email.subject), "invitado")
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

    test "subject matches expected English string" do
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

    test "Spanish locale renders Spanish subject" do
      Gettext.put_locale(ZenyWeb.Gettext, "es")
      email = Templates.account_deletion(plain_user_es())
      assert String.contains?(email.subject, "eliminada")
    end
  end

  # ---------------------------------------------------------------------------
  # data_export_ready/2
  # ---------------------------------------------------------------------------

  describe "data_export_ready/2" do
    test "returns a Swoosh.Email struct" do
      email = Templates.data_export_ready("user@example.com", "https://example.com/download")
      assert %Swoosh.Email{} = email
    end

    test "from is ZENY noreply address" do
      email = Templates.data_export_ready("user@example.com", "https://example.com/download")
      assert email.from == {"ZENY", "noreply@zeny.es"}
    end

    test "to contains the recipient email" do
      email = Templates.data_export_ready("user@example.com", "https://example.com/download")
      assert Enum.any?(email.to, fn {_name, addr} -> addr == "user@example.com" end)
    end

    test "subject matches expected English string" do
      email = Templates.data_export_ready("user@example.com", "https://example.com/download")
      assert email.subject == "Your data export is ready"
    end

    test "text_body contains the download URL" do
      url = "https://example.com/download/my-export"
      email = Templates.data_export_ready("user@example.com", url)
      assert String.contains?(email.text_body, url)
    end

    test "html_body contains the download URL" do
      url = "https://example.com/download/my-export"
      email = Templates.data_export_ready("user@example.com", url)
      assert String.contains?(email.html_body, url)
    end

    test "Spanish locale renders Spanish subject" do
      Gettext.put_locale(ZenyWeb.Gettext, "es")
      email = Templates.data_export_ready("user@example.com", "https://example.com/download")
      assert String.contains?(email.subject, "exportación")
    end
  end

  # ---------------------------------------------------------------------------
  # with_locale/2
  # ---------------------------------------------------------------------------

  describe "with_locale/2" do
    test "sets locale to 'en' for user with language 'EN'" do
      user = %{email: "test@example.com", username: "test", language: "EN"}

      Templates.with_locale(user, fn ->
        assert Gettext.get_locale(ZenyWeb.Gettext) == "en"
      end)
    end

    test "sets locale to 'es' for user with language 'ES'" do
      user = %{email: "test@example.com", username: "test", language: "ES"}

      Templates.with_locale(user, fn ->
        assert Gettext.get_locale(ZenyWeb.Gettext) == "es"
      end)
    end

    test "defaults to 'es' when language is nil" do
      user = %{email: "test@example.com", username: "test", language: nil}

      Templates.with_locale(user, fn ->
        assert Gettext.get_locale(ZenyWeb.Gettext) == "es"
      end)
    end

    test "returns the result of the function" do
      user = %{email: "test@example.com", username: "test", language: "EN"}

      result = Templates.with_locale(user, fn -> :hello end)
      assert result == :hello
    end
  end

  # ---------------------------------------------------------------------------
  # user_locale/1
  # ---------------------------------------------------------------------------

  describe "user_locale/1" do
    test "normalizes 'EN' to 'en'" do
      assert Templates.user_locale(%{language: "EN"}) == "en"
    end

    test "normalizes 'ES' to 'es'" do
      assert Templates.user_locale(%{language: "ES"}) == "es"
    end

    test "defaults to 'es' when language is nil" do
      assert Templates.user_locale(%{language: nil}) == "es"
    end

    test "defaults to 'es' when language key is missing" do
      assert Templates.user_locale(%{}) == "es"
    end
  end
end
