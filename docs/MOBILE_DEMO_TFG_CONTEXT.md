# Contexto Para Reescritura TFG: App Movil Demo Unificada

Este documento resume el cambio funcional que debe tener en cuenta cualquier LLM o persona que reescriba la documentacion tecnica, memoria del TFG, manuales y guiones de demo de ZENY.

## Decision Principal

ZENY mantiene la arquitectura principal: API Phoenix/GraphQL, web/backoffice Next.js en `apps/web`, paquetes compartidos y dos apps moviles historicas (`apps/mobile-user` y `apps/mobile-manager`). Para la entrega demo final se introduce una tercera app movil nueva, `apps/mobile-demo`, que unifica consumer y manager en una sola experiencia.

Las apps antiguas no se eliminan ni se consideran fuente principal de la demo. Quedan como archivo tecnico y referencia de implementacion.

## Alcance De La App Demo

`apps/mobile-demo` cubre:

- Registro e inicio de sesion contra la API local.
- Listado y detalle de eventos.
- Compra demo de entradas.
- Visualizacion de tickets y QR dinamico.
- Aviso global cuando la API Phoenix local no responde a `/health`.
- Acceso manager condicionado por `currentUser.companyRoles`.
- Activacion de scanner con token separado.
- Validacion online/offline de tickets.
- Viewfinder de escaneo (linea animada) y rechazo claro de QRs ajenos (no ZENY).
- Sync posterior de scans pendientes.

La compra no usa Stripe en `mobile-demo`. Con `DEMO_MODE=true` en el API, la app crea la orden con `PURCHASE_TICKETS_MUTATION` y confirma con `confirmDemoOrder` (GraphQL). Comprobar `GET /health` → `capabilities.demo_checkout: true`.

## Seguridad Y Arquitectura

El scanner conserva las garantias importantes del diseno original:

- El token de scanner es independiente del JWT de usuario.
- La activacion usa `/api/scanner/activate`.
- La validacion online usa `/api/scanner/verify`.
- La cola offline sincroniza con `/api/scanner/sync`.
- La cache offline se descifra con AES-256-GCM y clave derivada.
- Phoenix Channels usa `scanner:EVENT_ID` para revocaciones en tiempo real.
- La regla de conflictos sigue siendo first timestamp wins.

No deben documentarse secretos reales en variables `EXPO_PUBLIC_*`. Esas variables solo aceptan URLs publicas, flags demo y claves locales no productivas.

## Implicaciones Para El TFG

Actualizar diagramas y texto donde antes se describian dos apps moviles separadas como parte central de la demo. La version correcta para la entrega es:

- Una app movil demo unificada para usuario y manager.
- Guardas visibles en web y mobile cuando el backend local esta apagado.
- Roles de empresa desbloquean funciones manager.
- Las apps historicas siguen existiendo en el monorepo como legado/archivo.

Secciones a revisar:

- Arquitectura logica y diagrama de contenedores.
- Manual de usuario.
- Manual tecnico.
- Guia de despliegue.
- Guion de demo.
- Objetivos relacionados con app consumer, app manager y scanner.
- Limitaciones y trabajo futuro.

## Limitaciones Explicitas

- La demo prioriza localhost/LAN/dev client, no publicacion en stores.
- La compra es mock Stripe server-backed, no pago real.
- El agente no ejecuta builds finales.
- El despliegue movil EAS queda documentado como comando operativo, no como artefacto generado en esta sesion.

## Cuentas Y Flujo Demo Recomendado

1. Levantar API, web y seeds demo (`.\scripts\start_demo.ps1`).
2. Configurar movil: `.\scripts\mobile-wifi.ps1` o USB + adb reverse (ver `DEMO_CUENTAS_Y_COMANDOS.md`).
3. Entrar como `user@zeny.es` / `User123!`.
4. Comprar una entrada demo.
5. Abrir el ticket y mostrar QR (TOTP ~30 s).
6. Entrar como `manager@zeny.es` / `Manager123!`.
7. Activar scanner con `FEST01`.
8. Escanear el QR del ticket comprado (viewfinder verde/cyan).
9. Probar QR ajeno (opcional): mensaje "NO ES ENTRADA ZENY".
10. Cortar red para modo offline y cola de sync.
