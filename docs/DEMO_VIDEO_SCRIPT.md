# Guión del Vídeo de Demo — ZENY Platform

> **Nota:** La grabación real del vídeo debe realizarse manualmente por el estudiante antes de la entrega del TFG. Este documento sirve como guión a seguir durante la grabación.

---

## 1. Configuración Técnica

| Parámetro | Valor |
|-----------|-------|
| **Software de grabación** | OBS Studio o QuickTime |
| **Resolución** | 1920×1080 (Full HD) |
| **Framerate** | 30 fps |
| **Audio** | Micrófono externo; narrar cada paso en voz alta |
| **Duración objetivo** | 5–10 minutos máximo |
| **Formato de salida** | MP4, códec H.264 |
| **Bitrate recomendado** | 8–12 Mbps (vídeo), 192 kbps (audio) |

### Consejos de grabación

- Usar un fondo de escritorio limpio y sin notificaciones
- Aumentar el zoom del navegador al 110–125% para mejor legibilidad
- Cerrar pestañas y aplicaciones innecesarias
- Verificar que el micrófono no captura ruido ambiente
- Grabar una prueba de 30 segundos antes de empezar

---

## 2. Guión Detallado (con timestamps)

### 00:00 – 00:30 | Introducción

- Mostrar tarjeta de título: **"Demo de ZENY Platform"**
- Subtítulo: "Plataforma SaaS de Ticketing con Validación Resistente al Fraude"
- Narración: presentarse brevemente, explicar qué se va a demostrar
- Mencionar las tecnologías principales: Elixir/Phoenix, Next.js, Expo, PostgreSQL

### 00:30 – 01:30 | Registro de usuario

- Abrir `http://localhost:3000` (Web App)
- Navegar a la página de registro
- Rellenar formulario: nombre, email, contraseña
- Enviar formulario → mostrar mensaje de éxito
- Abrir Mailhog (`http://localhost:8025`) → mostrar email de bienvenida recibido
- Narración: explicar el flujo de registro y la integración con el sistema de emails

### 01:30 – 02:30 | Login, navegación y búsqueda

- Hacer login con las credenciales recién creadas
- Navegar por la lista de eventos publicados
- Usar la barra de búsqueda con un término con error tipográfico (ej: "festval" en vez de "festival")
- Mostrar que Meilisearch devuelve resultados correctos gracias a la tolerancia a typos
- Narración: explicar la integración con Meilisearch y la búsqueda <100ms

### 02:30 – 03:30 | Detalle de evento y compra de entradas

- Seleccionar un evento de la lista
- Mostrar la página de detalle: información, venue, tipos de entrada disponibles
- Seleccionar tipo de entrada y cantidad
- Iniciar flujo de compra → formulario de pago Stripe
- Completar pago con tarjeta de test (`4242 4242 4242 4242`)
- Mostrar confirmación de compra exitosa
- Narración: explicar la integración con Stripe PaymentIntents y el webhook de confirmación

### 03:30 – 04:30 | Ticket TOTP con QR dinámico

- Navegar a "Mis Entradas" / pantalla de tickets
- Abrir el ticket recién comprado
- Mostrar el código QR rotando — señalar el countdown de 30 segundos
- Esperar a que el código cambie (mostrar la transición)
- Narración: explicar RFC 6238 (TOTP), por qué es imposible duplicar el ticket, diferencia con QR estáticos

### 04:30 – 06:00 | Modo escáner — Validación online

- Abrir la app mobile-manager o la interfaz de escáner
- Activar el escáner con el token `FEST01`
- Mostrar que el escáner se conecta correctamente
- Escanear el ticket (QR del paso anterior)
- Mostrar resultado verde: **"VÁLIDO"** con los datos del asistente
- Narración: explicar el flujo de validación online, la verificación TOTP en servidor, y el audit log generado

### 06:00 – 07:30 | Modo escáner — Validación offline

- Desconectar la red (desactivar WiFi o cable de red visiblemente)
- Mostrar indicador de "Sin conexión" en la interfaz del escáner
- Escanear otro ticket (o el mismo si la lógica lo permite en demo)
- Mostrar resultado verde con badge **"Offline"**
- Narración: explicar la caché cifrada AES-256-GCM, la decisión local en <50ms, y por qué funciona sin internet

### 07:30 – 08:30 | Reconexión y sincronización

- Reconectar la red (activar WiFi o cable)
- Mostrar el proceso de sincronización automática
- Verificar que los scan logs offline aparecen sincronizados en el servidor
- Narración: explicar la cola de sincronización diferida, resolución de conflictos (first-scan-wins), y propagación de revocaciones vía Phoenix Channels

### 08:30 – 09:30 | Backoffice — Panel de administración

- Abrir `http://localhost:3000/backoffice` (Backoffice)
- Hacer login con credenciales de SUPERADMIN
- Mostrar el Dashboard con métricas generales
- Navegar a la sección de Usuarios (paginación, búsqueda, filtros por rol)
- Navegar a Audit Logs → mostrar los registros de las acciones realizadas durante la demo
- Narración: explicar RBAC, aislamiento multi-tenant, y la importancia de los audit logs

### 09:30 – 10:00 | Cierre

- Resumen de lo demostrado:
  - ✅ Registro y autenticación completa
  - ✅ Búsqueda tolerante a errores
  - ✅ Compra con Stripe
  - ✅ Tickets TOTP anti-fraude
  - ✅ Validación online y offline
  - ✅ Sincronización diferida
  - ✅ Panel de administración
- Mostrar enlace al repositorio
- Tarjeta final: "ZENY — Plataforma SaaS de Ticketing con Validación Resistente al Fraude"

---

## 3. Pre-requisitos antes de grabar

### Servicios Docker activos

```bash
docker compose -f infrastructure/docker/docker-compose.yml up -d
```

Verificar que están corriendo:
- PostgreSQL (puerto 5432)
- Redis (puerto 6379)
- Meilisearch (puerto 7700)
- Mailhog (puerto 8025)

### API ejecutándose con seed de demo

```bash
bash run_in_api.sh mix ecto.reset
bash run_in_api.sh mix seed.demo
bash run_in_api.sh mix phx.server
```

### Aplicaciones frontend

| App | URL | Comando |
|-----|-----|---------|
| Web | `http://localhost:3000` | `pnpm exec nx run web:dev` |
| Backoffice | `http://localhost:3000/backoffice` | servido por `web:dev` |

### Credenciales preparadas

| Rol | Email | Contraseña |
|-----|-------|------------|
| Nuevo usuario | *(se crea durante la demo)* | *(se define durante la demo)* |
| SUPERADMIN | `admin@zeny.io` | `Admin123!` |
| Manager | `manager@zeny.io` | `Manager123!` |

### Token de escáner

- Token: `FEST01` (pre-creado en el seed de demo)
- Asociado al evento principal del seed

### Verificaciones previas

- [ ] Docker services healthy (`docker compose ps`)
- [ ] API responde en `http://localhost:4000/health`
- [ ] Web carga correctamente en `http://localhost:3000`
- [ ] Backoffice carga correctamente en `http://localhost:3000/backoffice`
- [ ] Mailhog accesible en `http://localhost:8025`
- [ ] Meilisearch indexado (eventos visibles en búsqueda)
- [ ] Stripe CLI configurado (si se usa webhook local): `stripe listen --forward-to http://localhost:4000/api/v1/webhooks/stripe`
- [ ] Micrófono probado y funcionando
- [ ] Resolución de pantalla configurada a 1920×1080

---

## 4. Plan de contingencia

### Durante la grabación

- Si algo falla durante la grabación: **pausar**, corregir el problema, y reanudar
- Se pueden editar las pausas en post-producción (cortar silencios)
- Tener preparada una **segunda toma** por si la primera tiene problemas graves

### Problemas comunes y soluciones

| Problema | Solución |
|----------|----------|
| API no responde | Reiniciar con `bash run_in_api.sh mix phx.server` |
| Meilisearch sin resultados | Re-indexar: `bash run_in_api.sh mix search.reindex` |
| Stripe webhook no llega | Verificar `stripe listen` está activo |
| QR no rota | Verificar que el ticket tiene secreto TOTP asignado |
| Mailhog vacío | Verificar configuración SMTP en `config/dev.exs` |
| Puerto ocupado | `lsof -i :PORT` y matar proceso conflictivo |

### Post-producción

- Recortar silencios y pausas largas
- Añadir transiciones suaves entre secciones si es necesario
- Verificar que el audio es claro y el volumen consistente
- Exportar en MP4 H.264, máximo 500MB para entrega
- Nombre del archivo: `ZENY_Demo_Video.mp4`

---

## 5. Checklist final

- [ ] Vídeo grabado con duración entre 5–10 minutos
- [ ] Audio claro con narración de cada paso
- [ ] Todos los flujos principales demostrados
- [ ] QR dinámico visible rotando (countdown de 30s)
- [ ] Modo offline demostrado con desconexión real de red
- [ ] Sincronización post-reconexión visible
- [ ] Backoffice con audit logs mostrados
- [ ] Exportado en MP4 H.264, 1920×1080
- [ ] Archivo nombrado correctamente: `ZENY_Demo_Video.mp4`
- [ ] Incluido en la entrega del TFG

---

*Referencia: Requisito 90.5 — Vídeo de demostración de la plataforma*
*Spec: `.kiro/specs/core-platform-foundation`*
