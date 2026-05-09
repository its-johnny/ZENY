defmodule ZenyWeb.ApiDocs do
  @moduledoc """
  Development API documentation payloads for GraphQL and REST integrations.
  """

  @doc """
  Return the HTML documentation index shown at `/docs`.
  """
  @spec html() :: String.t()
  def html do
    """
    <!doctype html>
    <html lang="en">
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1">
        <title>ZENY API Docs</title>
        <style>
          body { color: #17202a; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; line-height: 1.55; margin: 0; }
          main { max-width: 980px; margin: 0 auto; padding: 40px 24px 64px; }
          h1 { font-size: 34px; line-height: 1.15; margin: 0 0 8px; }
          h2 { border-top: 1px solid #d9e2ec; margin-top: 36px; padding-top: 28px; }
          h3 { margin-top: 24px; }
          code, pre { background: #f4f7fb; border-radius: 6px; font-family: ui-monospace, SFMono-Regular, Menlo, monospace; }
          code { padding: 2px 5px; }
          pre { overflow-x: auto; padding: 14px 16px; }
          table { border-collapse: collapse; width: 100%; }
          th, td { border-bottom: 1px solid #d9e2ec; padding: 10px; text-align: left; vertical-align: top; }
          th { background: #f4f7fb; }
          a { color: #075985; }
          .lead { color: #52616f; font-size: 18px; margin-top: 0; }
          .pill { background: #e8f4ff; border-radius: 999px; display: inline-block; font-size: 13px; margin: 4px 6px 4px 0; padding: 4px 10px; }
        </style>
      </head>
      <body>
        <main>
          <h1>ZENY API Docs</h1>
          <p class="lead">Development documentation for GraphQL, webhook REST endpoints, authentication, rate limits, and standard error codes.</p>

          <p>
            <a href="/graphiql">Open GraphiQL</a> |
            <a href="/docs/graphql.json">GraphQL introspection JSON</a> |
            <a href="/docs/graphql.sdl">GraphQL SDL</a> |
            <a href="/docs/openapi.json">OpenAPI JSON</a>
          </p>

          <h2>GraphQL</h2>
          <p>The primary API is served at <code>POST /graphql</code>. The schema documentation is generated from Absinthe introspection, so types, fields, arguments, enum values, and descriptions stay aligned with <code>ZenyWeb.Schema</code>.</p>
          <pre><code>{
    "query": "query CurrentUser { currentUser { id email username globalRole } }"
    }</code></pre>

          <h2>Authentication</h2>
          <p>Protected GraphQL operations require an RS256 access token in the <code>Authorization</code> header. Access tokens last 15 minutes. Refresh tokens last 7 days and are rotated by the refresh flow.</p>
          <pre><code>Authorization: Bearer &lt;access_token&gt;</code></pre>
          <h3>JWT flow</h3>
          <p>Use <code>register</code> or <code>login</code> to obtain an access token and refresh token. Use <code>refreshToken</code> before the access token expires. Use <code>logout</code> to revoke refresh tokens.</p>
          <h3>OAuth2</h3>
          <p>Browser/mobile OAuth starts at <code>GET /auth/google</code> or <code>GET /auth/apple</code>. Provider callbacks are handled at <code>/auth/:provider/callback</code>. GraphQL clients may exchange provider authorization codes with <code>loginWithOAuth(input: { provider, code })</code>.</p>
          <h3>Two-factor authentication</h3>
          <p>Authenticated users call <code>enableTwoFactor</code> to receive a TOTP secret, QR code, and backup codes, then <code>verifyTwoFactor(totpCode)</code> to activate it. Login accepts <code>totpCode</code> when 2FA is enabled, and <code>disableTwoFactor(currentPassword)</code> turns it off.</p>
          <p>Scanner tokens are a separate auth lane and must not be sent as user JWTs.</p>

          <h2>REST Webhooks</h2>
          <p>Payment providers call REST webhook endpoints under <code>/api/v1/webhooks</code>. Each request must include the provider signature header documented in OpenAPI. Valid webhooks return <code>{"received": true}</code> and enqueue processing in Oban.</p>
          <span class="pill">POST /api/v1/webhooks/stripe</span>
          <span class="pill">POST /api/v1/webhooks/redsys</span>
          <span class="pill">POST /api/v1/webhooks/paypal</span>
          <span class="pill">POST /api/v1/webhooks/revolut</span>
          <span class="pill">POST /api/v1/webhooks/google-pay</span>
          <span class="pill">POST /api/v1/webhooks/apple-pay</span>

          <h2>Rate Limits</h2>
          <table>
            <thead><tr><th>Area</th><th>Limit</th><th>Window</th></tr></thead>
            <tbody>
              <tr><td>GraphQL unauthenticated</td><td>100 requests</td><td>60 seconds</td></tr>
              <tr><td>GraphQL authenticated</td><td>1000 requests</td><td>60 seconds</td></tr>
              <tr><td>GraphQL superadmin</td><td>5000 requests</td><td>60 seconds</td></tr>
              <tr><td>OAuth/auth endpoints</td><td>5 requests</td><td>15 minutes</td></tr>
            </tbody>
          </table>

          <h2>Error Codes</h2>
          <table>
            <thead><tr><th>Code</th><th>Meaning</th><th>Typical HTTP status</th></tr></thead>
            <tbody>
              <tr><td><code>AUTHENTICATION_FAILED</code></td><td>Credentials, access token, refresh token, or signature could not be verified.</td><td>401</td></tr>
              <tr><td><code>AUTHORIZATION_FAILED</code></td><td>The authenticated actor lacks the required role or company permission.</td><td>403</td></tr>
              <tr><td><code>VALIDATION_ERROR</code></td><td>Input failed schema, changeset, or field-level validation.</td><td>400 or 422</td></tr>
              <tr><td><code>NOT_FOUND</code></td><td>The requested resource does not exist or is not visible to the actor.</td><td>404</td></tr>
              <tr><td><code>RATE_LIMITED</code></td><td>The request exceeded the configured bucket limit.</td><td>429</td></tr>
              <tr><td><code>INTERNAL_ERROR</code></td><td>An unexpected server error occurred without exposing internals.</td><td>500</td></tr>
            </tbody>
          </table>

          <h2>Consistent Error Shape</h2>
          <pre><code>{
    "errors": [
    {
      "message": "Human-readable error message",
      "extensions": {
        "code": "VALIDATION_ERROR",
        "fields": { "email": ["has invalid format"] }
      }
    }
    ]
    }</code></pre>
        </main>
      </body>
    </html>
    """
  end

  @doc """
  Generate the GraphQL introspection JSON from the live Absinthe schema.
  """
  @spec graphql_introspection() :: {:ok, map()} | {:error, term()}
  def graphql_introspection do
    Absinthe.Schema.introspect(ZenyWeb.Schema)
  end

  @doc """
  Generate GraphQL SDL from the live Absinthe schema.
  """
  @spec graphql_sdl() :: String.t()
  def graphql_sdl do
    Absinthe.Schema.to_sdl(ZenyWeb.Schema)
  end

  @doc """
  Return OpenAPI documentation for REST webhook endpoints.
  """
  @spec openapi() :: map()
  def openapi do
    %{
      "openapi" => "3.1.0",
      "info" => %{
        "title" => "ZENY REST API",
        "version" => "0.1.0",
        "description" =>
          "REST documentation for ZENY webhook endpoints. GraphQL remains the primary API at /graphql."
      },
      "servers" => [
        %{"url" => "http://localhost:4000", "description" => "Local development API"}
      ],
      "tags" => [
        %{"name" => "Webhooks", "description" => "Payment provider webhook receivers"}
      ],
      "paths" => webhook_paths(),
      "components" => components(),
      "x-authentication" => authentication_docs(),
      "x-rate-limits" => rate_limit_docs(),
      "x-error-codes" => error_code_docs()
    }
  end

  defp webhook_paths do
    providers()
    |> Map.new(fn provider ->
      {provider.path,
       %{
         "post" => %{
           "tags" => ["Webhooks"],
           "summary" => "#{provider.name} webhook",
           "description" =>
             "Receives a signed #{provider.name} webhook, verifies the signature, and enqueues asynchronous processing.",
           "parameters" => [
             %{
               "name" => provider.signature_header,
               "in" => "header",
               "required" => true,
               "schema" => %{"type" => "string"},
               "description" => provider.signature_description
             }
           ],
           "requestBody" => %{
             "required" => true,
             "content" => %{
               "application/json" => %{
                 "schema" => %{"type" => "object", "additionalProperties" => true},
                 "examples" => %{provider.example_name => %{"value" => provider.example}}
               }
             }
           },
           "responses" => webhook_responses()
         }
       }}
    end)
  end

  defp webhook_responses do
    %{
      "200" => %{
        "description" => "Webhook accepted and queued",
        "content" => %{
          "application/json" => %{
            "schema" => %{"$ref" => "#/components/schemas/WebhookAccepted"},
            "examples" => %{"accepted" => %{"value" => %{"received" => true}}}
          }
        }
      },
      "401" => %{
        "description" => "Invalid or missing provider signature",
        "content" => %{
          "application/json" => %{
            "schema" => %{"$ref" => "#/components/schemas/ErrorResponse"},
            "examples" => %{
              "invalidSignature" => %{
                "value" => %{
                  "error" => "Invalid signature",
                  "code" => "AUTHENTICATION_FAILED"
                }
              }
            }
          }
        }
      },
      "429" => %{"$ref" => "#/components/responses/RateLimited"},
      "500" => %{"$ref" => "#/components/responses/InternalError"}
    }
  end

  defp components do
    %{
      "securitySchemes" => %{
        "bearerAuth" => %{
          "type" => "http",
          "scheme" => "bearer",
          "bearerFormat" => "JWT",
          "description" => "RS256 user access token for protected GraphQL operations."
        },
        "webhookSignature" => %{
          "type" => "apiKey",
          "in" => "header",
          "name" => "provider signature header"
        }
      },
      "schemas" => %{
        "WebhookAccepted" => %{
          "type" => "object",
          "required" => ["received"],
          "properties" => %{"received" => %{"type" => "boolean", "example" => true}}
        },
        "ErrorResponse" => %{
          "type" => "object",
          "properties" => %{
            "error" => %{"type" => "string"},
            "code" => %{
              "type" => "string",
              "enum" => Enum.map(error_code_docs(), & &1.code)
            },
            "fields" => %{
              "type" => "object",
              "additionalProperties" => %{
                "type" => "array",
                "items" => %{"type" => "string"}
              }
            }
          }
        }
      },
      "responses" => %{
        "RateLimited" => %{
          "description" => "Rate limit exceeded",
          "content" => %{
            "application/json" => %{
              "schema" => %{"$ref" => "#/components/schemas/ErrorResponse"},
              "examples" => %{
                "rateLimited" => %{
                  "value" => %{
                    "error" => "Rate limit exceeded",
                    "code" => "RATE_LIMITED"
                  }
                }
              }
            }
          }
        },
        "InternalError" => %{
          "description" => "Unexpected server error",
          "content" => %{
            "application/json" => %{
              "schema" => %{"$ref" => "#/components/schemas/ErrorResponse"},
              "examples" => %{
                "internal" => %{
                  "value" => %{
                    "error" => "Internal server error",
                    "code" => "INTERNAL_ERROR"
                  }
                }
              }
            }
          }
        }
      }
    }
  end

  defp authentication_docs do
    %{
      "graphql" => %{
        "scheme" => "Bearer JWT",
        "access_token_ttl" => "15 minutes",
        "refresh_token_ttl" => "7 days",
        "header" => "Authorization: Bearer <access_token>",
        "token_flow" => [
          "register or login returns an access token and refresh token",
          "refreshToken rotates the refresh token and returns a new pair",
          "logout revokes refresh tokens for the current user"
        ]
      },
      "oauth2" => %{
        "providers" => ["google", "apple"],
        "browser_start_paths" => ["/auth/google", "/auth/apple"],
        "callbacks" => ["/auth/:provider/callback"],
        "graphql_exchange" => "loginWithOAuth(input: { provider, code })"
      },
      "two_factor_authentication" => %{
        "setup" => "enableTwoFactor returns TOTP secret, QR code, and backup codes",
        "activation" => "verifyTwoFactor(totpCode) enables 2FA",
        "login" =>
          "login(input: { email, password, totpCode }) accepts TOTP or backup code when enabled",
        "disable" => "disableTwoFactor(currentPassword) disables 2FA"
      },
      "webhooks" => %{
        "scheme" => "Provider HMAC signature headers",
        "note" => "Webhook endpoints do not use user JWTs."
      }
    }
  end

  defp rate_limit_docs do
    [
      %{area: "GraphQL unauthenticated", limit: 100, window: "60 seconds"},
      %{area: "GraphQL authenticated", limit: 1000, window: "60 seconds"},
      %{area: "GraphQL superadmin", limit: 5000, window: "60 seconds"},
      %{area: "OAuth/auth endpoints", limit: 5, window: "15 minutes"}
    ]
  end

  defp error_code_docs do
    [
      %{
        code: "AUTHENTICATION_FAILED",
        meaning: "Credentials, token, or webhook signature verification failed."
      },
      %{
        code: "AUTHORIZATION_FAILED",
        meaning: "The actor lacks the required role or permission."
      },
      %{
        code: "VALIDATION_ERROR",
        meaning: "Input failed validation; field details may be included."
      },
      %{code: "NOT_FOUND", meaning: "The requested resource does not exist or is not visible."},
      %{code: "RATE_LIMITED", meaning: "The request exceeded a configured rate-limit bucket."},
      %{code: "INTERNAL_ERROR", meaning: "Unexpected server error without leaking internals."}
    ]
  end

  defp providers do
    [
      %{
        name: "Stripe",
        path: "/api/v1/webhooks/stripe",
        signature_header: "stripe-signature",
        signature_description: "Stripe HMAC signature header, e.g. t=<timestamp>,v1=<signature>.",
        example_name: "paymentIntentSucceeded",
        example: %{"type" => "payment_intent.succeeded"}
      },
      %{
        name: "Redsys",
        path: "/api/v1/webhooks/redsys",
        signature_header: "x-redsys-signature",
        signature_description: "Redsys HMAC-SHA256 signature of the raw request body.",
        example_name: "redsysPayment",
        example: %{"Ds_SignatureVersion" => "HMAC_SHA256_V1"}
      },
      %{
        name: "PayPal",
        path: "/api/v1/webhooks/paypal",
        signature_header: "paypal-transmission-sig",
        signature_description: "PayPal transmission signature header.",
        example_name: "captureCompleted",
        example: %{"event_type" => "PAYMENT.CAPTURE.COMPLETED"}
      },
      %{
        name: "Revolut",
        path: "/api/v1/webhooks/revolut",
        signature_header: "revolut-signature",
        signature_description: "Revolut webhook signature header.",
        example_name: "orderCompleted",
        example: %{"event" => "ORDER_COMPLETED"}
      },
      %{
        name: "Google Pay",
        path: "/api/v1/webhooks/google-pay",
        signature_header: "x-google-signature",
        signature_description: "Google Pay webhook HMAC signature header.",
        example_name: "paymentCompleted",
        example: %{"type" => "payment.completed"}
      },
      %{
        name: "Apple Pay",
        path: "/api/v1/webhooks/apple-pay",
        signature_header: "x-apple-signature",
        signature_description: "Apple Pay webhook HMAC signature header.",
        example_name: "paymentAuthorized",
        example: %{"type" => "payment.authorized"}
      }
    ]
  end
end
