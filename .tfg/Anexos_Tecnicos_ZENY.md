# Anexos tecnicos de ZENY

> Nota de entrega: este archivo se conserva como respaldo tecnico. El contenido esencial se ha integrado en `Memoria_TFG_ZENY_APA.md`, especialmente en los capitulos 7, 8, 11, 12 y el Anexo D. No sustituye a la memoria principal.

## 1. Arquitectura operativa

ZENY se organiza como un monorepo Nx con un backend Phoenix, una web Next.js unificada y dos aplicaciones Expo/React Native. El backend concentra las reglas de negocio y expone GraphQL para clientes generales, REST para scanner/webhooks y Phoenix Channels para revocaciones en tiempo real.

| Superficie | Carpeta | Responsabilidad |
|---|---|---|
| API | `apps/api` | Dominio, GraphQL, REST, jobs, channels, auditoria |
| Web | `apps/web` | Marketplace, dashboard, cuenta y backoffice |
| App usuario | `apps/mobile-user` | Compra, tickets, QR dinamico, perfil |
| App manager | `apps/mobile-manager` | Gestion operativa, scanner online/offline, sync |
| Tipos/API client | `packages/types`, `packages/api-client` | Contratos compartidos |
| Criptografia scanner | `packages/totp` | Helpers de QR/TOTP y validacion |
| Infraestructura | `infrastructure` | Docker, NAS, Kubernetes, Terraform |

## 2. Contratos principales

| Contrato | Consumidores | Motivo |
|---|---|---|
| GraphQL | Web, mobile-user, mobile-manager | Permite consultar datos adaptados a cada pantalla |
| REST scanner | mobile-manager | Baja latencia y payloads concretos para validar entradas |
| REST webhooks | Proveedores de pago | Compatibilidad con firmas e idempotencia |
| Phoenix Channels | Scanner online | Revocacion y eventos en tiempo real |
| Oban jobs | Backend | Emails, webhooks, push, backups, limpieza y reintentos |

## 3. Backend e integraciones

El backend separa transporte y dominio. Los resolvers GraphQL y controladores REST no deben contener reglas de negocio complejas; delegan a contextos como `Accounts`, `Auth`, `Companies`, `Events`, `Tickets`, `Payments`, `Search` y `Audit`.

El flujo de pago parte de una orden interna. ZENY reserva inventario, crea un objeto de pago externo y espera confirmacion por webhook. Esta decision evita activar tickets solo porque un cliente diga que ha pagado.

| Proveedor | Integracion prevista |
|---|---|
| Stripe | PaymentIntent, `client_secret`, webhook firmado, idempotencia por orden |
| PayPal | Orders API v2, aprobacion con SDK, captura servidor, webhook/reconciliacion |
| Revolut Pay | Merchant order, token para SDK, webhook de ciclo de vida |
| Google Pay | Token de pago enviado al backend y procesado por PSP compatible |
| OAuth Google/Apple | Validacion de identidad federada y emision de tokens ZENY |
| FCM/Expo Push | Tokens de dispositivo, preferencias y envio asincrono por jobs |

## 4. Scanner offline

El scanner es el punto diferencial del proyecto. El modo online valida contra el servidor y propaga cambios mediante Channels. El modo offline valida contra cache local cifrada y registra una cola de escaneos pendientes.

Principios:

1. El scanner token no equivale a una sesion de usuario.
2. Cada escaneo genera trazabilidad.
3. La cache offline debe estar cifrada.
4. La sincronizacion resuelve conflictos con criterio first-scan-wins.
5. La revocacion en tiempo real solo puede llegar a dispositivos online; los offline la aplican al refrescar cache o sincronizar.

## 5. Checklist de demo

1. Levantar Docker Compose de servicios base.
2. Arrancar API Phoenix y web Next.js.
3. Verificar login, refresh y roles.
4. Revisar marketplace y detalle de evento.
5. Ejecutar compra en modo test o flujo demo documentado.
6. Mostrar ticket y QR dinamico en app de usuario.
7. Activar scanner manager.
8. Validar ticket online.
9. Simular modo offline y sincronizacion.
10. Mostrar auditoria, logs o estado persistido.

## 6. Limites honestos para defensa

| Area | Limite |
|---|---|
| Stripe | Para produccion hace falta ejecutar E2E con claves de test reales y webhook publico |
| PayPal/Revolut/Google Pay | El diseno de adaptador esta descrito; la certificacion requiere sandbox y credenciales |
| OAuth | Depende de credenciales, redirect URIs y politicas de cada plataforma |
| Push | Puede estar deshabilitado en demo sin romper compra; produccion requiere credenciales |
| Load testing | La arquitectura define objetivos, pero las cifras finales deben medirse en entorno desplegado |

## 7. Preguntas de defensa

| Pregunta | Respuesta |
|---|---|
| Por que GraphQL y REST | GraphQL para clientes ricos; REST para scanner y webhooks por simplicidad operativa |
| Como se evita el fraude por QR duplicado | QR dinamico TOTP, estado de ticket, logs y sincronizacion first-scan-wins |
| Que pasa si falla internet en puerta | Cache offline cifrada y cola de escaneos pendientes |
| Por que dos apps moviles | Separar comprador y operacion de puerta evita mezclar permisos y flujos |
| Que aporta Elixir/Phoenix | Concurrencia, supervision, Channels y buen rendimiento en eventos en tiempo real |
