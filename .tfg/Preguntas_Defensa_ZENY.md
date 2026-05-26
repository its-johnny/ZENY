# Preguntas frecuentes en la defensa del TFG — ZENY

Respuestas orientativas para el turno de preguntas. Adapta el tono a tu estilo.

---

## Producto y alcance

**¿Qué problema resuelve ZENY?**  
Centraliza la venta de entradas y evita el fraude en la puerta: QR dinámico (cambia cada 30 s), validación online rápida y **modo offline** para venues con mala cobertura.

**¿En qué se diferencia de Ticketmaster o similar?**  
El foco del TFG es el **escáner resistente a fraude y offline**, no solo la ticketera web. La arquitectura prioriza validación criptográfica y caché cifrada en el dispositivo del personal de acceso.

**¿Qué has entregado realmente?**  
Monorepo funcional: API Phoenix, web Next.js unificada (público + dashboard + backoffice), app `mobile-demo` (comprador + manager/escáner), seeds de demo, tests y documentación de especificación (`.kiro/`).

---

## Arquitectura y tecnología

**¿Por qué Elixir y no Node o Java?**  
Por el modelo de concurrencia del BEAM (miles de procesos ligeros), Phoenix Channels para tiempo real y Oban para trabajos en background — encaja con picos en compra y en la puerta.

**¿Por qué GraphQL y también REST?**  
GraphQL para web y apps de usuario (un contrato flexible). REST para el escáner y webhooks de pago: rutas simples, predecibles y fáciles de auditar.

**¿Cómo evitas vender la misma entrada dos veces?**  
Transacciones en PostgreSQL, estado del ticket (`active` → `used`) y validación atómica en el servidor; en offline, sincronización con regla **first timestamp wins**.

**¿Funciona sin internet en la puerta?**  
Sí. Tras activar el token de escáner, el móvil descarga una caché cifrada de hashes y valida localmente; luego sincroniza con el API.

---

## Seguridad

**¿Es seguro un QR que cambia cada 30 segundos?**  
Reduce el riesgo de captura de pantalla o foto. El secreto TOTP no sale del servidor; el escáner valida ventana de tiempo con margen de reloj.

**¿Qué pasa si roban el móvil del escáner?**  
El token de puerta es corto y revocable; la caché está cifrada en SecureStore; no es una sesión de usuario con permisos amplios.

**¿Cómo tratáis contraseñas y sesiones?**  
Bcrypt (coste ≥ 12), JWT RS256 de acceso corto, refresh rotado; tokens de escáner separados del login de usuario.

---

## Pruebas y calidad

**¿Cómo habéis probado el sistema?**  
Tests en Elixir (incl. propiedades en TOTP/tickets), lint (Credo), tests frontend (Nx), E2E Playwright en web/backoffice, y guiones de demo manual documentados.

**¿Qué haríais con más tiempo?**  
Canal en tiempo real usuario↔escaneo (hoy polling ~3 s en el ticket), búsqueda Meilisearch nativa en `mobile-demo`, despliegue cloud automatizado y endurecimiento de release Elixir en Docker.

---

## Metodología: Spec-Driven Development (SDD)

**¿Qué es SDD?**  
**Spec-Driven Development**: desarrollo guiado por especificaciones. Antes de codificar una feature, se escriben **requisitos** (qué debe cumplir), **diseño** (cómo) y **tareas** (pasos verificables). El código implementa la spec, no al revés.

**¿Cómo lo habéis aplicado en ZENY?**  
En `.kiro/specs/` (p. ej. `core-platform-foundation`):

1. `requirements.md` — criterios de aceptación.
2. `design.md` — arquitectura, modelos, contratos.
3. `tasks.md` — checklist de implementación (estado marcado).

Reglas transversales en `.kiro/steering/` (seguridad, GraphQL, convenciones Elixir, escáner). `AGENTS.md` obliga a leer spec + `CONTEXT.md` antes de tocar código.

**¿Qué ventaja os ha dado?**  
Trazabilidad requisito → código, menos deriva en un monorepo grande, y contexto estable para revisión humana y para asistentes de IA sin inventar APIs.

---

## Uso de inteligencia artificial

**¿Qué porcentaje del proyecto es IA?**  
No hay un porcentaje oficial medido línea a línea. En la práctica:

- **Especificación y arquitectura** — definidas por el equipo (SDD + decisiones en `STACK.md`).
- **Implementación** — asistida con herramientas (Kiro, Cursor, Claude) usando las specs como contexto.
- **Revisión y verificación** — humana: tests, demo en vivo, alineación con `.kiro/` y steering.

Una respuesta honesta para el tribunal: *“La IA ha acelerado boilerplate, consultas y refactors; las decisiones de producto, seguridad y contratos del escáner las hemos fijado nosotros en las specs y las hemos validado con pruebas y demo.”*

**¿La IA ha escrito código sin supervisión?**  
No como política de trabajo: las reglas del repo exigen leer steering, no saltarse seguridad (bcrypt, JWT, caché cifrada), y actualizar `CONTEXT.md` / tasks cuando cambia el comportamiento.

**¿Riesgo de que la IA introduzca bugs?**  
Sí, como cualquier desarrollador junior rápido. Mitigación: SDD (criterios claros), tests, Credo, typecheck en frontend, y demo reproducible con `mix seed.demo`.

---

## Demo en vivo

**¿Qué vais a enseñar?**  
App móvil: login `user@zeny.es` → buscar evento → comprar (modo demo) → ticket con QR rotativo y bloqueo de captura. Segundo dispositivo o misma app: `manager@zeny.es` → token `FEST01` → escanear → entrada marcada como usada.

**¿Y si falla la red?**  
Mostrar escaneo offline (modo avión) si está ensayado; plan B: QR en `docs/demo-qr-codes/` o vídeo de respaldo.

**Credenciales rápidas**  
Ver `docs/DEMO_CUENTAS_Y_COMANDOS.md`.

---

## Trabajo futuro y despliegue

**¿Está en producción?**  
El TFG se defiende con **entorno local** (Docker + API + web + móvil). Hay documentación para NAS y AWS (EC2/EKS) como evolución, no como requisito de la nota.

**¿Cómo monetizáis?**  
Integración Stripe (y adaptadores Redsys/PayPal previstos); en demo, `DEMO_MODE` evita cobro real.

---

*Preparado para la defensa ZENY — junio 2026.*
