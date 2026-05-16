# PROBLEMS.md

Reporte detallado de problemas, mejoras, QoL y tareas pendientes para la demo del TFG.
Generado tras una auditoría completa del monorepo el 2026-05-16.

Cada sección incluye contexto suficiente para que un LLM pueda implementar la solución sin ambigüedad.

---

## 🔴 Prioridad Alta — Bloqueantes para Demo

### P1: Backoffice dashboard usa datos hardcoded

**Archivo:** `apps/backoffice/app/(admin)/dashboard/page.tsx`

**Problema:** Las stat cards muestran valores fijos (`"1,247"` users, `"384"` events, `"56"` companies) y los charts usan `Math.random()`. Con el demo seed (10 users, 19 events, 4 companies) esto es visiblemente falso.

**Solución:**
1. Crear un query GraphQL `platformStats` en el backend que devuelva `{ totalUsers, totalEvents, totalCompanies, totalTicketsSold }`.
2. Añadir el resolver en `apps/api/lib/zeny_web/schema/admin_queries.ex` — requiere rol SUPERADMIN o SUPPORT.
3. En el backoffice dashboard, reemplazar los valores hardcoded por el resultado del query.
4. Para los charts: usar datos estáticos coherentes con el seed (o mejor, un query de "events created per day last 7 days").

**Archivos a modificar:**
- `apps/api/lib/zeny_web/schema/admin_queries.ex` — añadir query
- `apps/api/lib/zeny_web/resolvers/admin_resolver.ex` — añadir resolver
- `packages/api-client/src/operations/admin.ts` — añadir PLATFORM_STATS_QUERY
- `apps/backoffice/app/(admin)/dashboard/page.tsx` — consumir query real

---

### P2: Stripe test key no configurada

**Archivo:** `apps/web/components/features/purchase/purchase-flow.tsx` (línea ~50)

**Problema:** `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` no está en `.env`. Sin esto, el purchase flow muestra "Stripe not configured" y no se puede demostrar la compra de tickets.

**Solución:**
1. Crear cuenta Stripe test mode (si no existe).
2. Añadir a `.env`:
   ```
   NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_test_XXXXXXX
   STRIPE_SECRET_KEY=sk_test_XXXXXXX
   STRIPE_WEBHOOK_SECRET=whsec_XXXXXXX
   ```
3. En el backend, verificar que `Zeny.Payments.Stripe` lee `STRIPE_SECRET_KEY` del env.
4. Para la demo sin Stripe real: considerar un modo "mock" que auto-confirme el pago.

**Archivos a modificar:**
- `.env` y `.env.example` — añadir keys
- `apps/api/config/dev.exs` — verificar config de Stripe
- Opcionalmente: `apps/api/lib/zeny/payments/stripe.ex` — añadir modo mock para demo

---

### P3: WSL2 port forwarding se pierde al reiniciar Windows

**Problema:** Phoenix corre en WSL2 con su propia IP. El browser en Windows no puede alcanzar `localhost:4000` sin `netsh portproxy`. Esta regla desaparece tras cada reinicio.

**Solución:**
1. Añadir al script `scripts/start-local.ps1` un bloque que detecte la IP de WSL y configure el port forwarding automáticamente.
2. Alternativamente, crear un script separado `scripts/fix-wsl-ports.ps1`.

**Implementación:**
```powershell
# Añadir a start-local.ps1 después de "WSL is available"
$wslIp = (wsl hostname -I).Trim().Split(' ')[0]
if ($wslIp) {
  netsh interface portproxy delete v4tov4 listenport=4000 listenaddress=127.0.0.1 2>$null
  netsh interface portproxy add v4tov4 listenport=4000 listenaddress=127.0.0.1 connectport=4000 connectaddress=$wslIp
  Write-Ok "Port forwarding configured: localhost:4000 → $wslIp:4000"
}
```

**Nota:** Requiere ejecutar PowerShell como Administrador.

**Archivos a modificar:**
- `scripts/start-local.ps1` — añadir bloque de port forwarding

---

### P4: No existe script de reset completo para demo

**Problema:** Para preparar la demo hay que ejecutar 4-5 comandos manuales. Un error en el orden puede dejar la DB en estado inconsistente.

**Solución:** Crear `scripts/demo-reset.ps1` que:
1. Para todos los servicios (si están corriendo)
2. Hace `docker compose down -v` (limpia volúmenes)
3. Hace `docker compose up -d`
4. Espera health checks
5. Ejecuta `mix ecto.reset` via WSL
6. Ejecuta `mix seed.demo` via WSL
7. Muestra resumen con credenciales

**Archivos a crear:**
- `scripts/demo-reset.ps1`

---

### P5: Demo seed no incluye ticket types ni órdenes

**Archivo:** `apps/api/priv/repo/seeds/demo.exs`

**Problema:** El seed crea users, companies, venues y events, pero NO crea `ticket_types` para los eventos. Sin ticket types, el purchase flow muestra "No tickets available" y el scanner no tiene nada que escanear.

**Solución:** Añadir al demo seed:
1. Ticket types para cada evento publicado (ej: "General", "VIP", "Early Bird") con precios y disponibilidad.
2. Al menos 2-3 órdenes completadas (para tener tickets con QR que escanear).
3. Al menos 1 scanner token activado para el evento principal.
4. Generar los QR codes de los tickets y guardarlos como archivos PNG en `docs/demo-qr-codes/` para poder escanearlos en la demo.

**Archivos a modificar:**
- `apps/api/priv/repo/seeds/demo.exs` — añadir ticket types, orders, tickets, scanner tokens

---

## 🟡 Prioridad Media — Mejoran significativamente la demo

### P6: Botón de compra deshabilitado en mobile-user

**Archivo:** `apps/mobile-user/app/event/[id]/index.tsx`

**Problema:** El botón "Comprar entradas" tiene `disabled={true}`. El purchase flow existe en `event/[id]/purchase` pero no es accesible desde la UI.

**Solución:** Cambiar `disabled={true}` a `disabled={false}` o condicionarlo a que existan ticket types para el evento.

**Archivos a modificar:**
- `apps/mobile-user/app/event/[id]/index.tsx` — quitar disabled del botón de compra

---

### P7: venueId en create event del manager es un input de texto libre

**Archivo:** `apps/mobile-manager/app/(manager)/create-event/` o `apps/mobile-manager/app/event/create.tsx`

**Problema:** El formulario de crear evento pide un UUID de venue como texto libre. Nadie sabe el UUID de memoria.

**Solución:** Reemplazar el TextInput por un picker/dropdown que liste los venues de la company del usuario. Usar el query `venues(companyId)` que ya existe en el schema.

**Archivos a modificar:**
- `apps/mobile-manager/app/event/create.tsx` — reemplazar input por picker
- Posiblemente crear un componente `VenuePicker` en `apps/mobile-manager/components/`

---

### P8: Queries guardadas para GraphiQL

**Problema:** Durante la demo, mostrar el API en GraphiQL es impresionante pero requiere escribir queries en vivo (riesgo de typos).

**Solución:** Crear un archivo `docs/demo-queries.md` con queries listas para copiar-pegar:
- Register + Login flow
- Listar eventos públicos
- Crear evento (como manager)
- Comprar tickets
- Admin: listar usuarios, audit logs
- Scanner: activar token, verificar ticket

**Archivos a crear:**
- `docs/demo-queries.md`

---

### P9: Video backup de la demo

**Problema:** Si algo falla el día de la presentación (Docker no arranca, WSL se cuelga, etc.), no hay plan B.

**Solución:** Grabar un video de 5-10 minutos mostrando:
1. Arranque del sistema (`start-local.ps1`)
2. Landing page web con eventos
3. Login como admin en backoffice
4. Crear un evento como manager
5. Comprar un ticket como usuario
6. Escanear el ticket con la app manager
7. Mostrar Jaeger traces y Grafana dashboards

**Archivos a crear:**
- `docs/DEMO_SCRIPT.md` — guión paso a paso para la demo (y para grabar el video)

---

### P10: Meilisearch puede no tener índice tras fresh seed

**Problema:** Los eventos se indexan en Meilisearch cuando se publican via `Events.publish_event/2`. Si el worker de Oban no procesa los jobs (ej: Oban no está corriendo), la búsqueda no devuelve resultados.

**Solución:**
1. Verificar que el demo seed dispara el indexado (ya lo hace via `Events.publish_event`).
2. Añadir un paso al `demo-reset.ps1` que espere 5 segundos tras el seed y verifique que Meilisearch tiene documentos: `curl http://localhost:7700/indexes/events/stats`.
3. Si no hay documentos, ejecutar un reindex manual: `bash run_in_api.sh mix run -e "Zeny.Search.reindex_all()"`.

**Archivos a modificar:**
- `scripts/demo-reset.ps1` — añadir verificación de Meilisearch
- Posiblemente crear `apps/api/lib/mix/tasks/search_reindex.ex` si no existe

---

## 🟢 Prioridad Baja — Nice-to-have / QoL

### P11: Loading states en mobile usan ActivityIndicator genérico

**Archivos:** Múltiples screens en `apps/mobile-user/` y `apps/mobile-manager/`

**Problema:** Todos los loading states muestran un spinner genérico. Skeleton placeholders dan mejor percepción de velocidad.

**Solución:** Crear un componente `SkeletonCard` y `SkeletonList` en cada app y usarlos en las pantallas principales (home, events list, tickets).

---

### P12: Infinite scroll incompleto en mobile-user

**Archivos:** `apps/mobile-user/app/(tabs)/index.tsx`, `apps/mobile-user/app/(tabs)/tickets.tsx`

**Problema:** Las listas usan limit/offset pero no implementan `onEndReached` para cargar más.

**Solución:** Añadir `onEndReached` a los FlatList con `fetchMore` usando el `endCursor` de la paginación.

---

### P13: Dark mode toggle no visible en web

**Problema:** Tailwind dark mode funciona pero no hay un botón/toggle en el header para cambiar entre light/dark.

**Solución:** Añadir un `ThemeToggle` component en el header de la web app que use `next-themes` o un simple toggle de clase `dark` en el `<html>`.

**Archivos a modificar:**
- `apps/web/app/(public)/header.tsx` — añadir toggle
- Posiblemente crear `apps/web/components/theme-toggle.tsx`

---

### P14: i18n incompleto (Phase 13 pendiente)

**Problema:** `next-intl` está instalado y configurado en web y backoffice, `react-i18next` en mobile. Pero no todos los strings están traducidos y no hay language switcher visible.

**Solución para la demo:** No es crítico si la demo es en español. Si quieres impresionar, añadir un language switcher en el header que cambie entre ES/EN.

---

### P15: OAuth no funciona en mobile apps

**Problema:** Google/Apple Sign-In necesita `expo-auth-session` configurado con client IDs reales.

**Solución:** Para la demo, no es crítico — el login con email/password funciona. Si quieres mostrarlo, necesitas:
1. Crear OAuth credentials en Google Cloud Console y Apple Developer.
2. Configurar `expo-auth-session` con los client IDs.
3. Wiring en `apps/mobile-user/app/auth/login.tsx`.

---

### P16: Módulos vacíos en el API (loyalty, marketplace, social)

**Archivos:** `apps/api/lib/zeny/loyalty/`, `apps/api/lib/zeny/marketplace/`, `apps/api/lib/zeny/social/`

**Problema:** Estos directorios existen pero probablemente son stubs de Phase 19 (Future Features). Si un evaluador del TFG mira el código, puede preguntar por qué están vacíos.

**Solución:** Añadir un `README.md` en cada uno explicando que son placeholders para futuras fases, o eliminarlos si no aportan nada.

---

### P17: ROADMAP.md desactualizado

**Archivo:** `ROADMAP.md`

**Problema:** La sección "Later Phases" marca Phase 12-16 como "pending" pero según CONTEXT.md ya están completadas.

**Solución:** Actualizar ROADMAP.md para reflejar el estado real:
- Phase 12: completed
- Phase 13: in progress
- Phase 14: completed
- Phase 15: completed
- Phase 16: completed

---

### P18: Backoffice charts generan datos diferentes en cada render

**Archivo:** `apps/backoffice/app/(admin)/dashboard/page.tsx`

**Problema:** `Math.random()` se ejecuta en cada render, produciendo charts que cambian al navegar. Esto es confuso.

**Solución:** Usar `useMemo` con un seed fijo, o mejor, datos estáticos que coincidan con el demo seed.

---

### P19: ForceSSL test failures en suite completa

**Problema:** 38 tests fallan cuando ForceSSL está habilitado en la suite completa. Pasan individualmente.

**Solución:** Ya está mitigado con `force_ssl: false` en `config/test.exs`. No es bloqueante pero debería documentarse en la memoria del TFG como "known limitation in test environment".

---

### P20: API coverage por debajo del target (68.8% vs 80%)

**Problema:** El target es 80% pero la medición actual es 68.8%. Para la memoria del TFG esto puede ser un punto débil.

**Solución:**
1. Ejecutar `bash run_in_api.sh mix coveralls.html` para ver qué módulos tienen baja cobertura.
2. Priorizar tests para: `Zeny.Tickets`, `Zeny.Payments.Stripe`, `ZenyWeb.ScannerController`.
3. Documentar en la memoria que el 68.8% incluye módulos de infraestructura (telemetry, graceful degradation) que son difíciles de testear unitariamente.

---

## 📋 Resumen de Archivos a Crear/Modificar

### Crear:
- `scripts/demo-reset.ps1`
- `docs/demo-queries.md`
- `docs/DEMO_SCRIPT.md`
- `docs/demo-qr-codes/` (directorio con QR codes de tickets de test)

### Modificar:
- `apps/api/lib/zeny_web/schema/admin_queries.ex` — platformStats query
- `apps/api/lib/zeny_web/resolvers/admin_resolver.ex` — platformStats resolver
- `apps/api/priv/repo/seeds/demo.exs` — ticket types, orders, tickets, scanner tokens
- `apps/backoffice/app/(admin)/dashboard/page.tsx` — stats reales + charts coherentes
- `apps/mobile-user/app/event/[id]/index.tsx` — habilitar botón compra
- `apps/mobile-manager/app/event/create.tsx` — venue picker
- `scripts/start-local.ps1` — WSL port forwarding automático
- `.env` y `.env.example` — Stripe test keys
- `ROADMAP.md` — actualizar estados de fases
- `packages/api-client/src/operations/admin.ts` — PLATFORM_STATS_QUERY

---

## 🎯 Orden de Ejecución Recomendado

1. P4 (demo-reset script) — 15 min
2. P3 (WSL port forwarding) — 10 min
3. P5 (seed ticket types + orders) — 45 min
4. P1 (backoffice stats reales) — 1-2h
5. P2 (Stripe test key) — 30 min
6. P6 (habilitar botón compra mobile) — 5 min
7. P8 (demo queries doc) — 30 min
8. P9 (demo script doc) — 30 min
9. P17 (actualizar ROADMAP) — 10 min
10. P7 (venue picker) — 1h
11. P10 (verificar Meilisearch) — 15 min

**Tiempo total estimado: ~5-6 horas de trabajo.**
