# SSL Certificate Management

This document describes how SSL/TLS certificates are provisioned and renewed for
the ZENY API. Two approaches are supported depending on the deployment target.

---

## Requirements

- **Requirement 25.6** — Valid SSL certificates from a trusted certificate authority (CA)
- **Requirement 25.7** — Automatic certificate renewal before expiration

### Certificate Standards

| Property | Minimum requirement |
|---|---|
| Key type | RSA 2048-bit or ECDSA 256-bit (P-256) |
| Signature algorithm | SHA-256 or stronger |
| Certificate authority | Publicly trusted CA (Let's Encrypt, DigiCert, etc.) |
| Validity period | ≤ 90 days (Let's Encrypt) or ≤ 398 days (commercial CA) |
| Renewal trigger | ≥ 30 days before expiration |

---

## Approach 1: Kubernetes with cert-manager (Recommended for Production)

In Kubernetes deployments, TLS termination is handled at the ingress layer.
The Phoenix application itself runs HTTP internally; the ingress controller
terminates TLS and forwards plain HTTP to the pods.

### Prerequisites

- Kubernetes cluster with an ingress controller (nginx-ingress or similar)
- [cert-manager](https://cert-manager.io/) installed in the cluster
- A public DNS record pointing to the ingress load balancer IP

### 1. Install cert-manager

```bash
kubectl apply -f https://github.com/cert-manager/cert-manager/releases/latest/download/cert-manager.yaml
```

Verify the installation:

```bash
kubectl get pods -n cert-manager
```

### 2. Create a ClusterIssuer for Let's Encrypt

```yaml
# k8s/cluster-issuer.yaml
apiVersion: cert-manager.io/v1
kind: ClusterIssuer
metadata:
  name: letsencrypt-prod
spec:
  acme:
    server: https://acme-v02.api.letsencrypt.org/directory
    email: ops@zeny.es          # Replace with your ops email
    privateKeySecretRef:
      name: letsencrypt-prod-account-key
    solvers:
      - http01:
          ingress:
            class: nginx
```

Apply it:

```bash
kubectl apply -f k8s/cluster-issuer.yaml
```

For staging/testing, use the Let's Encrypt staging server to avoid rate limits:

```yaml
server: https://acme-staging-v02.api.letsencrypt.org/directory
```

### 3. Annotate the Ingress resource

```yaml
# k8s/ingress.yaml
apiVersion: networking.k8s.io/v1
kind: Ingress
metadata:
  name: zeny-api
  annotations:
    cert-manager.io/cluster-issuer: "letsencrypt-prod"
    nginx.ingress.kubernetes.io/ssl-redirect: "true"
    nginx.ingress.kubernetes.io/force-ssl-redirect: "true"
spec:
  tls:
    - hosts:
        - api.zeny.es
      secretName: zeny-api-tls          # cert-manager creates this Secret
  rules:
    - host: api.zeny.es
      http:
        paths:
          - path: /
            pathType: Prefix
            backend:
              service:
                name: zeny-api
                port:
                  number: 4000
```

### 4. Verify certificate issuance

```bash
# Watch the Certificate resource
kubectl get certificate zeny-api-tls -w

# Check cert-manager logs if issuance fails
kubectl logs -n cert-manager deploy/cert-manager
```

### Automatic Renewal

cert-manager automatically renews certificates when fewer than **30 days**
remain before expiration (configurable via `renewBefore` on the Certificate
resource). No manual intervention is required.

---

## Approach 2: Standalone with site_encrypt

For non-Kubernetes deployments (e.g., a single VM or bare-metal server), the
`site_encrypt` Elixir library handles ACME certificate provisioning and renewal
directly from the Phoenix application.

### 1. Add the dependency

```elixir
# mix.exs
{:site_encrypt, "~> 0.5"}
```

Run `mix deps.get`.

### 2. Configure the certificate manager

```elixir
# config/runtime.exs (inside the `if config_env() == :prod do` block)
config :zeny, Zeny.SSL.CertificateManager,
  enabled: System.get_env("SITE_ENCRYPT_ENABLED") == "true",
  domains: [System.get_env("PHX_HOST") || "api.zeny.es"],
  email: System.get_env("ACME_EMAIL") || "ops@zeny.es",
  directory_url: Zeny.SSL.CertificateManager.acme_directory_url()
```

### 3. Implement the SiteEncrypt.Phoenix behaviour

Extend `Zeny.SSL.CertificateManager` to implement the `SiteEncrypt.Phoenix`
behaviour (requires the `site_encrypt` dependency):

```elixir
defmodule Zeny.SSL.CertificateManager do
  use SiteEncrypt.Phoenix

  @impl SiteEncrypt
  def config do
    %{
      domains: Zeny.SSL.CertificateManager.domains(),
      emails: [Zeny.SSL.CertificateManager.contact_email()],
      db_folder: System.get_env("SITE_ENCRYPT_DB") || "/var/lib/zeny/site_encrypt",
      directory_url: Zeny.SSL.CertificateManager.acme_directory_url(),
      # Renew when fewer than 30 days remain
      days_to_renew: Zeny.SSL.CertificateManager.renewal_threshold_days()
    }
  end
end
```

### 4. Add to the supervision tree

```elixir
# lib/zeny/application.ex
children = [
  # ... other children ...
  {SiteEncrypt.Phoenix, ZenyWeb.Endpoint}
]
```

### 5. Environment variables

| Variable | Description | Example |
|---|---|---|
| `SITE_ENCRYPT_ENABLED` | Enable standalone cert management | `true` |
| `ACME_EMAIL` | Contact email for Let's Encrypt | `ops@zeny.es` |
| `SITE_ENCRYPT_DB` | Path to store ACME account keys and certs | `/var/lib/zeny/site_encrypt` |

---

## Environment Variables (Both Approaches)

When certificates are managed externally (e.g., cert-manager mounts them as
Kubernetes Secrets), provide the paths via environment variables:

| Variable | Description | Example |
|---|---|---|
| `SSL_CERT_PATH` | Path to the PEM-encoded certificate file | `/etc/ssl/certs/tls.crt` |
| `SSL_KEY_PATH` | Path to the PEM-encoded private key file | `/etc/ssl/certs/tls.key` |
| `SSL_CA_CERT_PATH` | Path to the CA certificate chain (optional) | `/etc/ssl/certs/ca.crt` |

These are read in `config/runtime.exs` to configure the Phoenix HTTPS listener.
If the variables are not set, the HTTPS listener is not started (the application
relies on the ingress for TLS termination).

---

## TLS Configuration

The Phoenix HTTPS listener is configured with the following security settings
(see `config/runtime.exs`):

| Setting | Value | Rationale |
|---|---|---|
| TLS versions | 1.2, 1.3 only | Requirement 25.4; disables TLS 1.0 and 1.1 |
| Cipher suites | AEAD only (GCM, CHACHA20) | Requirement 25.5; disables RC4, DES, 3DES, MD5 |
| Cipher order | Server-preferred | Prevents client downgrade attacks |
| Secure renegotiation | Enabled | Prevents renegotiation attacks |

---

## Troubleshooting

### Certificate not issued (cert-manager)

1. Check the `CertificateRequest` and `Order` resources for error messages:
   ```bash
   kubectl describe certificaterequest -n default
   kubectl describe order -n default
   ```
2. Ensure the HTTP-01 challenge is reachable from the internet on port 80.
3. Verify DNS resolves to the correct ingress IP.

### Certificate not renewed (site_encrypt)

1. Check application logs for `site_encrypt` renewal messages.
2. Ensure the ACME HTTP-01 challenge path (`/.well-known/acme-challenge/`) is
   accessible on port 80.
3. Verify the `SITE_ENCRYPT_DB` directory is writable by the application user.
