---
inclusion: manual
---

# Test Patterns for ZENY

## Property-Based Testing (StreamData)

Use `StreamData` for critical correctness properties. The spec tasks mark
optional PBT tasks with `*` — implement them for auth, payments, and scanner paths.

### Pattern: round-trip property

```elixir
property "token generation and validation round-trip" do
  check all user_id <- StreamData.binary(length: 16) do
    {:ok, token} = Auth.generate_access_token(user_id)
    {:ok, claims} = Auth.verify_token(token)
    assert claims["sub"] == user_id
  end
end
```

### Pattern: uniqueness constraint

```elixir
property "duplicate emails are rejected" do
  check all email <- StreamData.string(:alphanumeric, min_length: 5) do
    email = email <> "@test.com"
    {:ok, _} = Accounts.register(%{email: email, ...})
    {:error, changeset} = Accounts.register(%{email: email, ...})
    assert "has already been taken" in errors_on(changeset).email
  end
end
```

## Unit Tests

Structure mirrors `lib/`:

```
test/zeny/accounts/accounts_test.exs
test/zeny/companies/companies_test.exs
test/zeny_web/resolvers/auth_resolver_test.exs
```

## Factories (ExMachina)

Define factories in `test/support/factory.ex`:

```elixir
def user_factory do
  %Zeny.Accounts.User{
    email: sequence(:email, &"user#{&1}@test.com"),
    username: sequence(:username, &"user#{&1}"),
    password_hash: Bcrypt.hash_pwd_salt("Password123!")
  }
end
```

## Test Coverage Targets

- Overall: 80%+
- Auth flows: 90%+
- Scanner paths: 90%+
- Payment webhooks: 90%+

## Running Tests

```bash
cd apps/api
mix test                          # all tests
mix test test/zeny/accounts/      # specific domain
mix test --only property          # property tests only
mix test --cover                  # with coverage report
```
