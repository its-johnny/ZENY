# ZENY — Arquitectura y backend (guion de exposición)

Documento para la defensa del TFG. **Tecnicismo justo**: que lo entienda cualquiera del tribunal sin perder el rigor.

---

## Bloque A — Arquitectura, stack y por qué (1–2 minutos)

### Qué es ZENY en una frase

ZENY es una plataforma de venta y validación de entradas para eventos en vivo. El comprador recibe un **código QR que cambia cada 30 segundos**; en la puerta, el personal escanea con una app que **también funciona sin internet**.

### Cómo está montado el proyecto

```text
┌─────────────┐   ┌─────────────┐   ┌──────────────────┐
│  Web        │   │  App móvil  │   │  App demo TFG    │
│  Next.js    │   │  (Expo)     │   │  (consumidor +   │
│  :3000      │   │             │   │   escáner)       │
└──────┬──────┘   └──────┬──────┘   └────────┬─────────┘
       │                 │                    │
       └─────────────────┼────────────────────┘
                         │ GraphQL + REST + WebSocket
                    ┌────▼────┐
                    │  API    │  Elixir / Phoenix
                    │  :4000  │
                    └────┬────┘
         ┌───────────────┼───────────────┐
    PostgreSQL      Redis          Meilisearch
    (datos)         (caché/colas)  (búsqueda)
```

Todo vive en un **monorepo Nx**: un solo repositorio con API, web, apps móviles y paquetes compartidos (tipos, cliente GraphQL, criptografía del escáner). Ventaja: un cambio en el contrato se propaga de forma controlada a todas las apps.

### Stack elegido y por qué

| Pieza | Tecnología | Por qué |
|-------|------------|---------|
| **Backend** | Elixir + Phoenix | Pensado para **mucha concurrencia** (miles de personas comprando o entrando a la vez) y **tiempo real** nativo (WebSockets) sin montar infra extra. |
| **API principal** | GraphQL (Absinthe) | Un solo punto de entrada flexible para web y móvil; el cliente pide solo los datos que necesita. |
| **API operativa** | REST (escáner, pagos) | Rutas simples y rápidas para el flujo de puerta y webhooks de pago. |
| **Web** | Next.js | SEO, rendimiento y una sola app para público, dashboard de empresa y **backoffice** de administración. |
| **Móvil** | Expo / React Native | Entrega rápida, acceso a cámara y almacenamiento seguro del dispositivo. |
| **Base de datos** | PostgreSQL | Transacciones fiables: no vender la misma entrada dos veces. |
| **Búsqueda** | Meilisearch | Buscar eventos por nombre en milisegundos (como en la web pública). |
| **Colas** | Oban | Tareas en segundo plano (emails, indexación) con reintentos automáticos. |

**Mensaje clave para el tribunal:** no es “moda de lenguajes”, es encajar **picos de tráfico**, **seguridad en la entrada** y **experiencia en tiempo real** en un solo producto.

---

## Bloque B — El backend explicado (2–4 minutos)

### Qué hace el servidor

El backend es el **árbitro de confianza**:

1. Registra usuarios y empresas organizadoras.
2. Publica eventos y tipos de entrada.
3. Crea pedidos y **tickets** con un identificador único.
4. Genera el **QR dinámico** (cambia cada 30 s).
5. Valida escaneos en puerta (online u offline).
6. Deja **auditoría** de cada intento de entrada.

Si el móvil o la web mienten, el servidor no lo acepta.

### El ticket antifraude: QR que rota (TOTP)

Imagina el QR como un **código de un solo uso que se renueva solo**:

- Cada ~30 segundos el servidor calcula un nuevo valor (estándar **TOTP**, el mismo concepto que Google Authenticator).
- El comprador ve el QR en la app; si alguien hace una foto, en medio minuto ya no sirve.
- El **secreto** nunca sale del servidor: la app solo muestra el resultado, no la fórmula.

En la puerta, el escáner comprueba: “¿este QR encaja con este ticket y con esta ventana de tiempo?”.

### El escáner: online y sin internet

**Modo online:** el móvil del personal envía el QR al API → respuesta en menos de 100 ms (objetivo de diseño): válido, ya usado o inválido.

**Modo offline (diferenciador del TFG):**

1. Al activar el token de puerta (`FEST01`, etc.), el servidor envía una **lista cifrada** de hashes de entradas válidas para ese evento.
2. Esa lista se guarda en el móvil con **AES-256-GCM** (almacenamiento seguro del sistema).
3. Sin red, el escáner valida contra esa lista + la ventana TOTP.
4. Los escaneos se **encolan** y se sincronizan al recuperar conexión; si hay conflicto, gana el **primer timestamp** en el servidor.

Así la cola del festival no se para si cae la WiFi del recinto.

### Tiempo real

Phoenix **Channels** (WebSockets) avisan al escáner si una entrada se revoca o hay cambios en la caché. El objetivo es propagar revocaciones en menos de un segundo cuando hay red.

### Multi-empresa y roles

Varias empresas usan la misma plataforma sin mezclar datos:

- **Usuario** — compra entradas.
- **Manager** — opera escáner y gestión de evento.
- **Company admin** — configura eventos y tokens de puerta.
- **Superadmin** — backoffice global (usuarios, auditoría).

### Seguridad (sin tecnicismos vacíos)

- Contraseñas con **bcrypt** (coste alto).
- Tokens de sesión **JWT** de corta duración + renovación.
- Tokens de escáner **separados** de la cuenta de usuario (el de puerta no es “login de Facebook”).
- Consultas a base de datos **parametrizadas** (evita inyección SQL).
- En producción: introspection GraphQL limitada, rate limiting en login.

### Demo del TFG

En entorno de demostración, `DEMO_MODE=true` permite **confirmar la compra sin pasar por Stripe** (`confirmDemoOrder`), para enseñar el flujo completo en vivo sin tarjeta de prueba.

---

## Cierre (15 segundos)

“ZENY une venta online, entrada digital antifraude y validación en puerta —incluso offline— sobre un backend Elixir pensado para concurrencia y tiempo real, con un monorepo que mantiene web, móvil y API alineados.”

---

*Referencias técnicas en el repo: `STACK.md`, `SCANNER_BEHAVIOUR.md`, `CONTEXT.md`.*
