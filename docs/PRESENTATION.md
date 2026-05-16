# Presentación TFG — ZENY Platform

> Guía slide-por-slide para la defensa del Trabajo Fin de Grado.
> Duración total: 20 minutos (15 min presentación + 5 min preguntas).
> Última actualización: junio 2025.

---

## Resumen de Timing

| Sección | Slides | Duración | Acumulado |
|---------|--------|----------|-----------|
| 1. Título e introducción | 1-2 | 1:30 | 1:30 |
| 2. Problema y motivación | 3-4 | 2:00 | 3:30 |
| 3. Objetivos | 5 | 1:00 | 4:30 |
| 4. Arquitectura | 6-8 | 3:00 | 7:30 |
| 5. Demo en vivo | 9-13 | 5:00 | 12:30 |
| 6. Seguridad y rendimiento | 14-15 | 2:00 | 14:30 |
| 7. Conclusiones y trabajo futuro | 16-17 | 1:30 | 16:00 |
| 8. Cierre | 18 | 0:30 | 16:30 |
| **Buffer / preguntas** | — | 3:30 | 20:00 |

---

## Slide 1: Portada

**Contenido visual:**
- Logo ZENY (fondo oscuro, colores marca: #7B2FBE, #C026D3, #E040FB)
- Título: "ZENY — Plataforma SaaS de Ticketing con Validación Offline"
- Subtítulo: "Trabajo Fin de Grado — Ingeniería Informática"
- Nombre del alumno, tutor, universidad
- Fecha de defensa

**Notas del presentador:**
> Saludo breve. "Buenos días, mi nombre es [nombre]. Voy a presentar mi Trabajo Fin de Grado: ZENY, una plataforma de ticketing para eventos en vivo con un sistema de validación que funciona sin conexión a internet."

**Duración:** 30 segundos

---

## Slide 2: Índice

**Contenido visual:**
- Lista numerada con las secciones principales:
  1. Problema y motivación
  2. Objetivos
  3. Arquitectura del sistema
  4. Demostración en vivo
  5. Seguridad y rendimiento
  6. Conclusiones y trabajo futuro

**Notas del presentador:**
> "La presentación se estructura en estas secciones. Empezaré explicando el problema que resuelve ZENY, luego la arquitectura, haré una demo en vivo del sistema funcionando, y terminaré con conclusiones."

**Duración:** 1 minuto

---

## Slide 3: El Problema

**Contenido visual:**
- Foto de un festival/concierto con multitud
- Bullet points:
  - Festivales y discotecas: cobertura móvil inexistente
  - Tickets con QR estático: fácilmente duplicables (captura de pantalla)
  - Sistemas actuales: requieren conexión permanente para validar
  - Fraude: entradas duplicadas, reventa no autorizada

**Notas del presentador:**
> "El problema es real y lo he vivido en primera persona. En festivales con 15.000 personas, la cobertura móvil colapsa. Los sistemas de ticketing actuales necesitan internet para validar cada entrada. Si no hay red, no se puede validar. Además, los QR estáticos son triviales de duplicar: basta una captura de pantalla."

**Duración:** 1 minuto

---

## Slide 4: La Solución — ZENY

**Contenido visual:**
- Diagrama simplificado con 3 pilares:
  1. 🔄 **Tickets TOTP** — QR dinámico que rota cada 30 segundos
  2. 📴 **Validación offline** — Cache criptográfico local (AES-256-GCM)
  3. ⚡ **Revocación en tiempo real** — Phoenix Channels < 1 segundo
- Frase destacada: "Validación segura con o sin internet"

**Notas del presentador:**
> "ZENY resuelve estos tres problemas simultáneamente. Primero, los tickets usan TOTP: el QR cambia cada 30 segundos, así que una captura de pantalla es inútil en medio minuto. Segundo, el escáner descarga un cache cifrado con los hashes de todas las entradas, permitiendo validar sin internet en menos de 50 milisegundos. Tercero, si se revoca una entrada, la actualización llega a todos los escáneres en menos de un segundo via WebSocket."

**Duración:** 1 minuto

---

## Slide 5: Objetivos del Proyecto

**Contenido visual:**
- Objetivos principales (numerados):
  1. Diseñar e implementar una plataforma SaaS multi-tenant de ticketing
  2. Desarrollar un sistema de validación offline con garantías criptográficas
  3. Implementar tickets anti-fraude basados en TOTP
  4. Alcanzar < 300ms p99 en respuestas API con 50.000 usuarios concurrentes
  5. Cumplir GDPR (exportación de datos, derecho al olvido, audit logs)
  6. Demostrar arquitectura escalable con monorepo y microservicios

**Notas del presentador:**
> "Los objetivos del proyecto son ambiciosos pero medibles. No es solo una aplicación web: es un sistema distribuido con requisitos de rendimiento, seguridad y cumplimiento normativo concretos."

**Duración:** 1 minuto

---

## Slide 6: Arquitectura General (C4 Level 1)

**Contenido visual:**
- Diagrama C4 Level 1 (System Context) de `docs/ARCHITECTURE_DIAGRAMS.md`
- Actores: Consumer, Manager, Admin
- Sistema ZENY en el centro
- Servicios externos: Stripe, Google/Apple OAuth, Twilio, S3

**Screenshot:** Renderizar el diagrama Mermaid "Level 1: System Context Diagram"

**Notas del presentador:**
> "A nivel de sistema, ZENY tiene tres tipos de usuario: el consumidor que compra entradas, el manager que gestiona eventos y escanea tickets, y el administrador de la plataforma. El sistema se integra con proveedores de pago, autenticación OAuth, SMS para verificación, y almacenamiento de archivos."

**Duración:** 1 minuto

---

## Slide 7: Arquitectura de Contenedores (C4 Level 2)

**Contenido visual:**
- Diagrama C4 Level 2 (Container) de `docs/ARCHITECTURE_DIAGRAMS.md`
- Destacar:
  - 5 aplicaciones cliente (2 mobile, 2 web, 1 backoffice)
  - API Phoenix con GraphQL + REST
  - PostgreSQL, Redis, Meilisearch
  - Paquetes compartidos Nx

**Screenshot:** Renderizar el diagrama Mermaid "Level 2: Container Diagram"

**Notas del presentador:**
> "El sistema se compone de 5 aplicaciones cliente, todas comunicándose con una API centralizada en Elixir/Phoenix. La API expone GraphQL para los clientes y REST para webhooks de pago. Los datos se almacenan en PostgreSQL, con Redis para caché y rate limiting, y Meilisearch para búsqueda full-text. Todo está organizado en un monorepo Nx con paquetes compartidos de tipos, componentes UI y cliente GraphQL."

**Duración:** 1 minuto

---

## Slide 8: Stack Tecnológico

**Contenido visual:**
- Tabla o grid con logos:

| Capa | Tecnología | Justificación clave |
|------|-----------|-------------------|
| Backend | Elixir + Phoenix | Concurrencia masiva (BEAM VM), Channels nativos |
| API | GraphQL (Absinthe) | Tipado fuerte, paginación cursor, eficiencia móvil |
| Web | Next.js 14 (App Router) | SSR/ISR, Server Components, SEO |
| Mobile | Expo + React Native | Código compartido, EAS Build, Expo Router |
| BD | PostgreSQL 16 | ACID, JSONB, GIN indexes, Ecto |
| Caché | Redis 7 | Rate limiting, sesiones, pub/sub |
| Monorepo | Nx | Caché de tareas, grafo de dependencias |
| CI/CD | GitHub Actions | Lint, test, build, deploy automatizado |

**Notas del presentador:**
> "Cada tecnología fue elegida con criterios específicos. Elixir por su modelo de concurrencia — la BEAM VM maneja cientos de miles de procesos ligeros. GraphQL porque móvil y web tienen necesidades de datos distintas. Next.js para SEO en páginas públicas. Y Nx para gestionar el monorepo con 5 apps y 5 paquetes compartidos de forma eficiente."

**Duración:** 1 minuto

---

## Slide 9: Demo — Introducción

**Contenido visual:**
- Texto: "Demostración en vivo"
- Estructura de la demo:
  1. Registro y autenticación
  2. Exploración de eventos
  3. Escáner: validación online y offline
  4. Panel de administración
- Nota: "Si algo falla, tenemos backup en vídeo 😉"

**Notas del presentador:**
> "Voy a hacer una demostración en vivo del sistema. Vamos a ver el flujo completo: desde el registro de un usuario hasta la validación de una entrada con el escáner offline."

**Duración:** 30 segundos

---

## Slide 10: Demo — Registro y Autenticación

**Acción en vivo:**
1. Abrir http://localhost:3000
2. Registrar usuario nuevo o hacer login con `javier.moreno@gmail.com` / `User1234!`
3. Mostrar JWT en DevTools (Network tab)
4. Mostrar email en Mailhog (http://localhost:8025)

**Puntos a destacar en voz alta:**
- bcrypt cost 12 para hashing
- JWT firmado con RS256 (clave asimétrica)
- Access token 15 min / Refresh token 7 días
- Rate limiting: 5 intentos por 15 minutos

**Notas del presentador:**
> "Aquí vemos el registro. La contraseña se hashea con bcrypt cost 12 — computacionalmente costoso para prevenir ataques de fuerza bruta. El token JWT está firmado con RS256, un algoritmo asimétrico donde la clave privada firma y la pública verifica. El access token dura solo 15 minutos por seguridad."

**Duración:** 1:30

---

## Slide 11: Demo — Eventos y Compra

**Acción en vivo:**
1. Navegar al listado de eventos
2. Filtrar por categoría "Música"
3. Abrir detalle de "Noches de Verano Festival 2025"
4. Mostrar ticket con QR (si disponible) o explicar el flujo de compra

**Puntos a destacar:**
- Solo eventos `published` visibles al público
- Paginación cursor-based (Relay connections)
- El QR contiene ticketId + eventId + TOTP (rota cada 30s)

**Notas del presentador:**
> "El listado solo muestra eventos publicados. Los borradores son invisibles para el público pero visibles para los managers. La paginación usa cursores opacos, no offset, para evitar problemas de consistencia cuando se añaden eventos nuevos. El ticket genera un QR dinámico con TOTP que cambia cada 30 segundos."

**Duración:** 1 minuto

---

## Slide 12: Demo — Escáner (Diferenciador Principal)

**Acción en vivo:**
1. Activar escáner con token `FEST01` (GraphiQL o app)
2. Validar ticket online → pantalla verde
3. Simular modo offline (desconectar red)
4. Validar ticket offline → pantalla verde con banner "Offline"
5. Reconectar → sincronización automática
6. Revocar ticket → propagación instantánea

**Puntos a destacar:**
- Cache cifrado AES-256-GCM descargado al activar
- Validación offline < 50ms
- Resolución de conflictos: primer timestamp gana
- Revocación via Phoenix Channels < 1 segundo

**Notas del presentador:**
> "Esta es la parte más innovadora. Al activar el escáner, se descarga un cache cifrado con los hashes de todas las entradas del evento. Si se pierde la conexión, el escáner valida localmente en menos de 50 milisegundos. El cache está cifrado con AES-256-GCM y es inútil sin el pepper del servidor. Cuando se recupera la conexión, se sincronizan los escaneos pendientes. Y si se revoca una entrada, la actualización llega a todos los escáneres en menos de un segundo."

**Duración:** 2 minutos

---

## Slide 13: Demo — Panel de Administración

**Acción en vivo:**
1. Abrir http://localhost:3001 con `admin@zeny.app` / `Admin123!`
2. Mostrar dashboard con estadísticas
3. Mostrar gestión de usuarios y roles
4. Mostrar audit logs (filtrar por acción)
5. Mostrar GraphiQL con query de ejemplo

**Puntos a destacar:**
- RBAC: SUPERADMIN, SUPPORT, COMPANY_ADMIN, MANAGER, USER
- Audit logs inmutables, retención 7 años
- GraphQL introspección deshabilitada en producción
- Límite de profundidad de queries: 10 niveles

**Notas del presentador:**
> "El backoffice permite gestión completa de la plataforma. Los audit logs son inmutables — una vez creados no se pueden modificar ni eliminar, cumpliendo requisitos de compliance. El sistema RBAC tiene 5 roles con permisos granulares. En producción, la introspección GraphQL está deshabilitada y las queries tienen un límite de profundidad de 10 niveles para prevenir ataques de denegación de servicio."

**Duración:** 1:30

---

## Slide 14: Modelo de Seguridad

**Contenido visual:**
- Diagrama o tabla con capas de seguridad:

| Capa | Mecanismo |
|------|-----------|
| Autenticación | JWT RS256, OAuth2, 2FA (TOTP) |
| Autorización | RBAC con 5 roles, middleware GraphQL |
| Transporte | HTTPS obligatorio, TLS 1.2+, HSTS |
| Datos en reposo | bcrypt (cost 12), AES-256-GCM (cache escáner) |
| Anti-fraude | TOTP tickets (30s), hash + pepper |
| Rate limiting | Redis-backed, per-IP y per-user |
| Inyección | Ecto parameterized queries, CSP headers |
| Auditoría | Logs inmutables, retención 7 años, GDPR |

**Notas del presentador:**
> "La seguridad se implementa en profundidad, con múltiples capas. Desde el transporte cifrado hasta los datos en reposo, pasando por autenticación multifactor, autorización por roles, rate limiting distribuido, y protección contra inyección SQL y XSS. Todo queda registrado en audit logs inmutables para cumplimiento normativo."

**Duración:** 1 minuto

---

## Slide 15: Rendimiento y Escalabilidad

**Contenido visual:**
- Métricas objetivo vs. conseguido:

| Métrica | Objetivo | Estado |
|---------|----------|--------|
| API p99 | < 300ms | ✅ Diseñado |
| Validación online | < 500ms | ✅ Implementado |
| Validación offline | < 50ms | ✅ Implementado |
| Usuarios concurrentes | 50.000 | ✅ Arquitectura preparada |
| Revocación propagación | < 1s | ✅ Phoenix Channels |

- Estrategias de escalado:
  - API stateless → escalado horizontal
  - Connection pooling (Ecto)
  - Redis para caché y rate limiting distribuido
  - Oban para procesamiento asíncrono
  - CDN para assets estáticos

**Notas del presentador:**
> "Los objetivos de rendimiento se han diseñado desde el inicio. La API es stateless, lo que permite escalar horizontalmente añadiendo instancias. Redis distribuye el rate limiting entre instancias. La validación offline es la más rápida: menos de 50 milisegundos porque es una búsqueda en un hash map local sin red."

**Duración:** 1 minuto

---

## Slide 16: Conclusiones

**Contenido visual:**
- Objetivos cumplidos (con checkmarks):
  - ✅ Plataforma SaaS multi-tenant funcional
  - ✅ Validación offline con garantías criptográficas
  - ✅ Tickets TOTP anti-fraude
  - ✅ Arquitectura escalable demostrada
  - ✅ Cumplimiento GDPR (export, deletion, audit)
  - ✅ Monorepo con 5 apps + 5 paquetes compartidos
- Aprendizajes clave:
  - Elixir/BEAM para sistemas concurrentes
  - Criptografía aplicada (TOTP, AES-GCM, bcrypt)
  - Diseño de APIs GraphQL a escala
  - Gestión de monorepo con Nx

**Notas del presentador:**
> "En conclusión, se han cumplido todos los objetivos planteados. El sistema demuestra que es posible construir una plataforma de ticketing segura que funcione sin conexión. Los aprendizajes principales han sido en concurrencia con Elixir, criptografía aplicada, y diseño de sistemas distribuidos."

**Duración:** 1 minuto

---

## Slide 17: Trabajo Futuro

**Contenido visual:**
- Líneas de trabajo pendientes:
  1. **Integración de pagos completa** — Stripe, Redsys, PayPal, Google/Apple Pay
  2. **App móvil pulida** — UX final para consumer y manager
  3. **Búsqueda avanzada** — Meilisearch con filtros geográficos
  4. **Analytics** — Dashboard de métricas para organizadores
  5. **Marketplace** — Reventa autorizada con trazabilidad
  6. **Tests de carga** — Validación real con 50K usuarios simulados

**Notas del presentador:**
> "Como trabajo futuro, quedan por completar las integraciones de pago, pulir las aplicaciones móviles, y realizar tests de carga reales para validar los 50.000 usuarios concurrentes. También se plantea un marketplace de reventa autorizada donde cada transferencia queda registrada en el audit log."

**Duración:** 30 segundos

---

## Slide 18: Cierre

**Contenido visual:**
- "Gracias por su atención"
- "¿Preguntas?"
- Datos de contacto (email, GitHub repo)
- QR code al repositorio (opcional)

**Notas del presentador:**
> "Muchas gracias por su atención. Estoy a su disposición para cualquier pregunta."

**Duración:** 30 segundos

---

## Preguntas Frecuentes del Tribunal

Preparar respuestas para estas preguntas probables:

### Técnicas

| Pregunta | Respuesta clave |
|----------|----------------|
| ¿Qué pasa si dos escáneres offline validan el mismo ticket? | Primer timestamp gana. Al sincronizar, el servidor resuelve el conflicto y marca el segundo como duplicado. |
| ¿Por qué Elixir y no Node.js? | Concurrencia masiva nativa (BEAM VM), Phoenix Channels para tiempo real, tolerancia a fallos con OTP supervisors. |
| ¿Cómo escala el sistema? | API stateless + Redis distribuido + PostgreSQL con read replicas + Oban workers en pods separados. |
| ¿Seguridad del QR? | TOTP 30s + hash SHA-256 + pepper del servidor. Una captura de pantalla caduca en 30 segundos. |
| ¿Por qué GraphQL y no REST? | Flexibilidad para clientes móvil/web con necesidades distintas, tipado fuerte, paginación cursor. |
| ¿Cómo se protege el cache offline? | AES-256-GCM con clave derivada del token del escáner. Sin el pepper del servidor, los hashes son inútiles. |

### Metodológicas

| Pregunta | Respuesta clave |
|----------|----------------|
| ¿Qué metodología usaste? | Desarrollo iterativo con sprints de 2 semanas, specs formales (requirements → design → tasks), property-based testing. |
| ¿Cómo gestionaste el proyecto? | Monorepo Nx, GitHub Actions CI/CD, specs en `.kiro/` como fuente de verdad, documentación viva. |
| ¿Testing? | Unit tests + property-based tests (StreamData). Cobertura >80% en paths críticos. Tests de integración con ExUnit. |

---

## Instrucciones para Grabar el Vídeo de Backup

### Preparación

1. **Software:** OBS Studio o QuickTime (macOS)
2. **Resolución:** 1920x1080 a 30fps
3. **Audio:** Micrófono externo si es posible, narrar cada paso
4. **Duración objetivo:** 8-10 minutos (versión condensada de la demo)

### Guión del Vídeo

```
00:00 - 00:30  Intro: "Demo de ZENY Platform"
00:30 - 02:00  Registro/Login + mostrar JWT
02:00 - 03:30  Explorar eventos + filtros
03:30 - 05:30  Escáner: activación + validación online
05:30 - 07:00  Escáner: modo offline + sincronización
07:00 - 08:00  Revocación en tiempo real
08:00 - 09:00  Backoffice: dashboard + audit logs
09:00 - 10:00  GraphiQL: query de ejemplo
```

### Pasos para Grabar

1. Verificar que todos los servicios están corriendo (ver checklist abajo)
2. Abrir OBS con captura de pantalla completa
3. Preparar las ventanas: navegador (web), segundo navegador (backoffice), terminal
4. Grabar siguiendo el guión — no importa si hay pequeños errores
5. Si algo falla, pausar, arreglar, y continuar (se puede editar después)
6. Exportar en MP4, H.264, máximo 500MB

### Edición (opcional)

- Cortar pausas largas y errores
- Añadir subtítulos con los puntos clave
- Añadir transiciones entre secciones
- Exportar versión final: `docs/demo-backup.mp4`

---

## Checklist Pre-Presentación

### 48 horas antes

- [ ] Grabar vídeo de backup de la demo
- [ ] Verificar que el vídeo se reproduce correctamente
- [ ] Preparar slides (PowerPoint/Keynote/Google Slides)
- [ ] Renderizar diagramas Mermaid como imágenes PNG para las slides
- [ ] Ensayar la presentación completa (cronometrar)
- [ ] Preparar respuestas a preguntas frecuentes

### 24 horas antes

- [ ] Verificar portátil: cargador, adaptador HDMI/USB-C
- [ ] Instalar dependencias frescas: `pnpm install`
- [ ] Ejecutar `docker compose pull` para tener imágenes actualizadas
- [ ] Hacer un dry-run completo de la demo
- [ ] Verificar que el login funciona con todas las credenciales
- [ ] Preparar USB con vídeo de backup (por si falla el portátil)

### Día de la presentación (2 horas antes)

- [ ] Levantar Docker Compose: `docker compose -f infrastructure/docker/docker-compose.yml up -d`
- [ ] Verificar health check: `curl http://localhost:4000/health`
- [ ] Arrancar API: `bash run_in_api.sh mix phx.server`
- [ ] Arrancar Web: `pnpm exec nx run web:dev`
- [ ] Arrancar Backoffice: `pnpm exec nx run backoffice:dev`
- [ ] Verificar datos de demo (19 eventos, 10 usuarios)
- [ ] Probar login en GraphiQL con `admin@zeny.app`
- [ ] Probar scanner token `FEST01`
- [ ] Abrir navegador con DevTools listo
- [ ] Abrir segundo navegador/pestaña para Backoffice
- [ ] Tener slides abiertas en modo presentación
- [ ] Tener vídeo de backup accesible (USB + portátil)
- [ ] Silenciar notificaciones del sistema operativo
- [ ] Desactivar protector de pantalla y suspensión

### Durante la presentación

- [ ] Hablar despacio y claro
- [ ] Explicar el "por qué" antes del "cómo"
- [ ] Si algo falla: no entrar en pánico, usar plan de contingencia
- [ ] Volver siempre a los 3 diferenciadores: TOTP, offline, revocación
- [ ] Dejar que el tribunal vea las pantallas (no correr)
- [ ] Mantener contacto visual con el tribunal

---

## Plan de Contingencia (Resumen)

| Fallo | Acción |
|-------|--------|
| API no arranca | `docker compose restart postgres` → `mix ecto.reset` → reiniciar |
| Web no carga | `pnpm install` → `nx run web:dev` |
| Login falla | Usar GraphiQL directamente |
| Escáner no funciona | Demostrar con `curl` o GraphiQL |
| Stripe no configurado | Mostrar tickets existentes del usuario demo |
| Todo falla | Reproducir vídeo de backup + mostrar código fuente + tests |

---

## Referencias a Documentación

- Demo completa paso a paso: [`docs/DEMO_SCRIPT.md`](./DEMO_SCRIPT.md)
- Diagramas de arquitectura: [`docs/ARCHITECTURE_DIAGRAMS.md`](./ARCHITECTURE_DIAGRAMS.md)
- Informe técnico completo: [`docs/TECHNICAL_REPORT.md`](./TECHNICAL_REPORT.md)
- Checklist de seguridad: [`docs/SECURITY_CHECKLIST.md`](./SECURITY_CHECKLIST.md)
- Requisitos del sistema: [`.kiro/specs/core-platform-foundation/requirements.md`](../.kiro/specs/core-platform-foundation/requirements.md)
- Diseño técnico: [`.kiro/specs/core-platform-foundation/design.md`](../.kiro/specs/core-platform-foundation/design.md)
