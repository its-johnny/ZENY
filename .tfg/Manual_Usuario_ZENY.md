# Manual de usuario de ZENY

**Proyecto:** ZENY - Plataforma SaaS de ticketing para eventos en vivo  
**Documento:** Manual de usuario, instalacion, funcionamiento y mantenimiento  
**Curso:** 2025-2026  
**Formato recomendado de exportacion:** Arial 11 pt, interlineado 1,5, margenes 2,5 cm / izquierdo 3 cm, texto justificado, paginas numeradas.

---

## Indice

> El indice paginado debe generarse automaticamente al exportar este Markdown a PDF.

1. Introduccion  
2. Requisitos previos  
3. Instalacion y puesta en marcha  
4. Conceptos basicos de ZENY  
5. Guia del usuario comprador  
6. Guia del gestor de eventos  
7. Guia del personal de acceso y escaner  
8. Guia del administrador de backoffice  
9. Mantenimiento basico  
10. Solucion de problemas  
11. Buenas practicas de seguridad  
12. Glosario operativo  

---

# 1. Introduccion

ZENY es una plataforma de ticketing para eventos en vivo. Permite publicar eventos, vender entradas, generar tickets digitales con QR dinamico y validar el acceso al recinto mediante una aplicacion movil de escaner. El sistema esta disenado para funcionar tanto con conexion a internet como en escenarios donde el escaner pierde conectividad durante el evento.

Este manual esta dirigido a usuarios finales, gestores, personal de acceso y administradores. No es un manual de codigo. Explica como instalar, arrancar, utilizar y mantener la plataforma en un entorno de demostracion o entrega academica.

# 2. Requisitos previos

## 2.1 Requisitos de hardware

Para una demo local se recomienda:

| Componente | Requisito recomendado |
|---|---|
| CPU | 4 nucleos o superior |
| RAM | 16 GB recomendados |
| Disco | 20 GB libres |
| Red | Wi-Fi estable para dispositivos moviles |
| Movil gestor | Android con camara funcional |
| Movil usuario | Android o emulador compatible |

Para un despliegue en NAS:

| Componente | Requisito recomendado |
|---|---|
| RAM | 4-8 GB |
| Docker | Compatible con Compose |
| Almacenamiento | Volumen persistente para PostgreSQL, Redis y uploads |
| Red | Acceso local o dominio con HTTPS |

## 2.2 Requisitos de software

- Git.
- Docker Desktop o Docker Engine.
- Node.js y pnpm.
- WSL2 si se trabaja desde Windows con backend Elixir.
- Android Studio o dispositivo Android si se prueban apps moviles.
- Navegador moderno para web y backoffice.

# 3. Instalacion y puesta en marcha

## 3.1 Obtener el proyecto

El proyecto se entrega como repositorio local o privado. Una vez disponible en el equipo:

```bash
cd ZENY
pnpm install
```

## 3.2 Arranque rapido de la demo TFG (recomendado)

Un solo comando levanta Docker, API, web (con backoffice en `/backoffice/*`) y Expo `mobile-demo`, ejecuta migraciones y seed demo, e imprime las cuentas de prueba:

```powershell
.\scripts\start_demo.ps1
```

```bash
./scripts/start_demo.sh
```

Documentacion detallada: `docs/DEMO_START.md` y `docs/MOBILE_DEMO_CHEATSHEET.md`.

## 3.3 Arrancar servicios de infraestructura (manual)

Los servicios principales son PostgreSQL, Redis, Meilisearch, Mailhog y herramientas de observabilidad. Se levantan con Docker Compose:

```bash
docker compose -f infrastructure/docker/docker-compose.yml up -d
```

Comprobar que los contenedores estan activos antes de arrancar backend y web.

## 3.4 Preparar base de datos

En Windows, los comandos Elixir deben ejecutarse a traves del helper WSL:

```bash
bash run_in_api.sh mix ecto.setup
```

Para datos de demostracion:

```bash
bash run_in_api.sh mix seed.demo
```

## 3.5 Arrancar API

```bash
bash run_in_api.sh mix phx.server
```

La API queda disponible en:

- API: `http://localhost:4000`
- GraphiQL: `http://localhost:4000/graphiql`
- Health: `http://localhost:4000/health`

## 3.6 Arrancar web

```bash
pnpm exec nx run web:dev
```

La web queda disponible en:

- Web publica: `http://localhost:3000`
- Dashboard: `http://localhost:3000/dashboard`
- Backoffice: `http://localhost:3000/backoffice`

## 3.7 Arrancar aplicaciones moviles

Para la demo del TFG, usar la app unificada:

```bash
pnpm exec nx run mobile-demo:start -- --dev-client --host lan
```

Apps de producto (opcional):

```bash
pnpm exec nx run mobile-user:start
pnpm exec nx run mobile-manager:start
```

Si se usa un dispositivo real, debe estar en la misma red que el equipo que ejecuta la API. En algunos entornos Windows/WSL puede ser necesario configurar la IP de la API mediante variables de entorno.

## 3.8 Comprobaciones iniciales

Antes de entregar el entorno a un usuario de demo, realizar estas comprobaciones:

| Comprobacion | Resultado esperado |
|---|---|
| API | `http://localhost:4000/health` responde correctamente |
| GraphiQL | `http://localhost:4000/graphiql` abre en entorno de desarrollo |
| Web | `http://localhost:3000` muestra la plataforma |
| Backoffice | `http://localhost:3000/backoffice` redirige o muestra login segun sesion |
| Mailhog | `http://localhost:8025` permite revisar correos en local |
| Meilisearch | `http://localhost:7700` esta activo |
| Jaeger | `http://localhost:16686` disponible si tracing esta arrancado |

Si alguna comprobacion falla, no avanzar a pruebas de compra o scanner. Primero revisar servicios, variables de entorno y logs. En una demo de TFG es preferible detectar el fallo en preparacion que descubrirlo durante la defensa.

## 3.8 Datos de demo recomendados

Para una demostracion ordenada conviene preparar:

- Un usuario comprador con sesion limpia.
- Un usuario gestor con compania asignada.
- Un usuario administrador o superadmin para `/backoffice/*`.
- Una compania con logo y datos completos.
- Un venue con capacidad suficiente.
- Un evento publicado.
- Al menos dos tipos de entrada: general y premium.
- Una compra pagada en modo test.
- Un ticket activo con QR dinamico.
- Un token de scanner activo para el evento.

No se recomienda improvisar estos datos durante la defensa. La demo debe centrarse en explicar el producto, no en rellenar formularios.

## 3.9 Variables y credenciales de entorno

ZENY usa variables de entorno para claves de JWT, secretos Phoenix, proveedores externos, base de datos, Redis, Meilisearch, Stripe y configuracion movil. En demo se pueden usar credenciales de prueba, pero no deben publicarse capturas con secretos reales.

Buenas practicas:

- Usar claves de prueba para Stripe.
- No compartir `.env` en documentacion publica.
- Separar credenciales de usuario y tokens de scanner.
- Revocar tokens tras una demo publica.
- No reutilizar contrasenas personales.

# 4. Conceptos basicos de ZENY

## 4.1 Roles

| Rol | Uso |
|---|---|
| Usuario comprador | Compra entradas y presenta QR |
| Gestor | Administra eventos y usa escaner |
| Company Admin | Gestiona compania y managers |
| Support | Accede a tareas de soporte |
| Superadmin | Administra toda la plataforma |

## 4.2 Superficies de uso

| Superficie | URL/app | Usuario objetivo |
|---|---|---|
| Web publica | `http://localhost:3000` | Compradores y visitantes |
| Dashboard | `/dashboard` | Usuarios autenticados y gestores |
| Backoffice | `/backoffice/*` | Administradores y soporte |
| App demo TFG | `mobile-demo` | Demo unificada consumidor + manager/scanner |
| App consumidor | `mobile-user` | Compradores en movil (producto) |
| App gestor | `mobile-manager` | Gestores, personal de puerta y scanner (producto) |

La administracion no usa ya una aplicacion separada en `localhost:3001`. Todo el backoffice vive dentro de la web unificada en `http://localhost:3000/backoffice`. Si aparece documentacion antigua indicando otro puerto, debe considerarse obsoleta para la entrega actual.

## 4.3 Estados importantes

| Entidad | Estados habituales | Significado operativo |
|---|---|---|
| Evento | borrador, publicado, archivado | Controla si el evento se muestra y si se vende |
| Orden | pendiente, pagada, fallida, expirada | Controla el resultado de compra |
| Ticket | pendiente, activo, usado, cancelado, reembolsado | Controla acceso al recinto |
| Scanner token | creado, activo, revocado | Controla si un dispositivo puede escanear |
| Scan log | valido, invalido, duplicado, conflicto, pendiente | Registra cada intento de acceso |

Cuando haya una incidencia, identificar primero el estado de la entidad afectada. Muchos problemas se resuelven comprobando si el evento esta publicado, si la orden esta pagada o si el ticket esta activo.

## 4.4 Estados de evento

| Estado | Significado |
|---|---|
| Draft | Evento en borrador, no visible publicamente |
| Published | Evento visible y comprable |
| Archived | Evento cerrado o historico |

## 4.5 Estados de ticket

| Estado | Significado |
|---|---|
| Reserved | Entrada reservada durante pago |
| Active | Entrada valida y lista para presentar |
| Used | Entrada ya validada |
| Cancelled | Entrada cancelada o revocada |

# 5. Guia del usuario comprador

## 5.1 Registro

1. Abrir la web o app movil.
2. Entrar en registro.
3. Introducir nombre, email y contrasena.
4. Confirmar la cuenta si el entorno tiene email habilitado.
5. Iniciar sesion.

Recomendacion: usar una contrasena unica y activar 2FA si esta disponible.

## 5.2 Buscar eventos

El usuario puede navegar por eventos publicados, usar buscador y filtrar por fecha, categoria o ubicacion. La busqueda se apoya en Meilisearch, por lo que tolera errores de escritura y permite respuestas rapidas.

## 5.3 Comprar entradas

1. Abrir el detalle de un evento.
2. Seleccionar tipo de entrada y cantidad.
3. Confirmar datos.
4. Introducir datos de pago en modo test o entorno configurado.
5. Esperar confirmacion.
6. Acceder a "Mis entradas".

## 5.4 Presentar QR dinamico

Cada entrada muestra un QR que cambia cada 30 segundos. El usuario debe presentar la pantalla activa al personal de acceso. No se recomienda usar capturas de pantalla, porque el codigo caduca rapidamente.

## 5.5 Gestionar perfil

El usuario puede:

- Editar datos personales.
- Cambiar contrasena.
- Revisar sesiones activas.
- Configurar notificaciones.
- Solicitar exportacion de datos.
- Eliminar cuenta si el flujo esta habilitado.

# 6. Guia del gestor de eventos

## 6.1 Acceso al dashboard

El gestor inicia sesion y accede al dashboard. Solo vera companias y eventos sobre los que tenga permisos.

## 6.2 Crear compania

1. Entrar en area de compania.
2. Crear o aceptar invitacion.
3. Completar nombre, slug y datos basicos.
4. Guardar.

## 6.3 Crear evento

1. Acceder a eventos.
2. Seleccionar "Crear evento".
3. Introducir titulo, descripcion, fechas, recinto, categoria e imagen.
4. Guardar como borrador.
5. Configurar tipos de entrada.
6. Publicar cuando este listo.

## 6.4 Gestionar tipos de entrada

Los tipos de entrada definen precio, cantidad, disponibilidad y condiciones. Es importante revisar stock antes de publicar, porque la venta se basa en ese inventario.

## 6.5 Invitar managers

Un administrador de compania puede invitar gestores. Cada invitacion tiene ciclo de vida propio y queda registrada para auditoria.

# 7. Guia del personal de acceso y escaner

## 7.1 Activar escaner

1. Abrir app `mobile-manager`.
2. Iniciar sesion como gestor autorizado.
3. Entrar en modo escaner.
4. Introducir o escanear token de activacion.
5. Descargar cache del evento.
6. Confirmar que el dispositivo queda listo.

## 7.2 Escaneo online

Con conexion a internet:

1. Apuntar la camara al QR del usuario.
2. Esperar respuesta del servidor.
3. Permitir acceso si aparece resultado valido.
4. Denegar o revisar manualmente si aparece invalido, usado o revocado.

## 7.3 Escaneo offline

Sin conexion:

1. Verificar que la cache se descargo antes del evento.
2. Activar modo offline.
3. Escanear QR.
4. La app validara contra la cache cifrada local.
5. Los resultados se guardan como pendientes.
6. Al recuperar conexion, sincronizar.

## 7.4 Interpretacion de resultados

| Resultado | Accion recomendada |
|---|---|
| Valido | Permitir entrada |
| Ya usado | Denegar y derivar a soporte |
| Invalido | Revisar identidad o taquilla |
| Revocado | Denegar |
| No cache | Usar verificacion online si vuelve la red |
| Conflicto | Resolver con supervisor |

## 7.5 Buenas practicas en puerta

- Descargar cache antes de abrir puertas.
- Mantener bateria del dispositivo por encima del 50%.
- Probar conectividad y camara antes del evento.
- Tener un dispositivo de respaldo.
- No compartir tokens de escaner.
- Sincronizar al finalizar el evento.

## 7.6 Preparacion antes de abrir puertas

El responsable de acceso debe realizar una preparacion operativa antes de que empiece el evento:

1. Confirmar que el evento esta publicado y no archivado.
2. Confirmar que los tickets de prueba aparecen como activos.
3. Activar el scanner token del dispositivo.
4. Descargar cache offline del evento.
5. Activar modo avion durante un minuto y validar que el modo offline aparece disponible.
6. Volver a conectar y comprobar que la sincronizacion no deja escaneos pendientes.
7. Probar un QR valido y un QR invalido.
8. Revisar que el brillo de pantalla del comprador permite leer el QR.

Si el paso offline no funciona antes de abrir puertas, no se debe confiar en la red como unica proteccion. En ese caso, preparar un dispositivo alternativo o reactivar cache desde un punto con conectividad.

## 7.7 Protocolo durante una incidencia

| Incidencia | Accion inmediata | Accion posterior |
|---|---|---|
| QR no lee | Subir brillo, limpiar camara, reintentar | Si persiste, derivar a taquilla |
| Ticket ya usado | No permitir entrada automaticamente | Revisar scan log y documento del usuario |
| Red caida | Cambiar a modo offline | Sincronizar al recuperar red |
| Dispositivo perdido | Avisar a administrador | Revocar scanner token |
| Cache no disponible | Usar otro dispositivo con cache | Descargar cache al recuperar red |
| Conflicto offline | No tomar decision sin supervisor | Resolver por auditoria first-scan-wins |

El personal de puerta no debe modificar estados manualmente desde la base de datos. Toda accion debe quedar registrada por API, backoffice o scanner.

## 7.8 Cierre del evento

Al finalizar el acceso:

1. Sincronizar todos los dispositivos.
2. Revisar cola pendiente en la app manager.
3. Comprobar scan logs en backoffice.
4. Revocar scanner tokens temporales si no se volveran a usar.
5. Exportar o anotar incidencias relevantes.
6. Archivar el evento cuando corresponda.

Este cierre es importante porque un evento puede parecer terminado en puerta, pero todavia tener escaneos offline pendientes. La informacion definitiva debe quedar en el servidor.

# 8. Guia del administrador de backoffice

## 8.1 Acceso

El backoffice esta integrado en la web:

```text
http://localhost:3000/backoffice
```

Solo roles autorizados pueden entrar.

## 8.2 Gestion de usuarios

El administrador puede:

- Buscar usuarios.
- Consultar detalle.
- Bloquear o desbloquear cuentas.
- Revisar actividad.
- Cambiar roles globales si tiene permisos.

## 8.3 Gestion de companias

Permite revisar companias, gestores asociados, eventos publicados y posibles incidencias.

## 8.4 Auditoria

El visor de logs muestra acciones relevantes del sistema. Sirve para investigar cambios de rol, operaciones administrativas, escaneos y eventos de seguridad.

## 8.5 Salud del sistema

El panel de salud permite comprobar API, PostgreSQL, Redis, Meilisearch y otros servicios. Si un servicio aparece caido, se debe revisar Docker, logs o conectividad.

# 9. Mantenimiento basico

## 9.1 Parar servicios

```bash
docker compose -f infrastructure/docker/docker-compose.yml down
```

## 9.2 Ver logs

Para revisar incidencias:

```bash
docker compose -f infrastructure/docker/docker-compose.yml logs
```

En el backend Phoenix, revisar consola de `mix phx.server`.

## 9.3 Copias de seguridad

En demo local no es obligatorio, pero en NAS o produccion se recomienda:

- Backup periodico de PostgreSQL.
- Backup de volumenes de uploads.
- Exportacion de variables de entorno.
- Verificacion de restauracion.

## 9.4 Actualizaciones

Antes de actualizar:

1. Guardar backup.
2. Revisar changelog.
3. Ejecutar migraciones.
4. Ejecutar tests o gates principales.
5. Verificar login, compra, QR y escaner.

## 9.5 Runbook de despliegue local

Para una demo local reproducible, seguir este orden:

1. Arrancar Docker.
2. Levantar PostgreSQL, Redis, Meilisearch, Mailhog y observabilidad.
3. Ejecutar setup de base de datos si es la primera vez.
4. Arrancar API Phoenix.
5. Arrancar web Next.js.
6. Arrancar apps Expo si forman parte de la demo.
7. Cargar o confirmar seed de demo.
8. Probar login, evento, compra y scanner.

No cambiar varias cosas a la vez si algo falla. Primero confirmar infraestructura, despues backend, despues web y finalmente movil.

## 9.6 Runbook de backup y restauracion

Antes de una demo importante:

- Exportar base de datos si contiene datos preparados.
- Guardar variables de entorno de demo en ubicacion segura.
- Confirmar que las imagenes o ficheros usados por la demo estan disponibles.
- Documentar usuario, rol y contrasena de prueba en un documento privado.

Restauracion recomendada:

1. Parar API y web.
2. Restaurar base de datos.
3. Arrancar servicios.
4. Ejecutar migraciones pendientes.
5. Validar `/health`.
6. Comprobar un flujo minimo de login y lectura de eventos.

## 9.7 Mantenimiento del scanner

Los dispositivos de scanner requieren mantenimiento operativo:

- Actualizar la app antes del evento, no durante el acceso.
- Mantener bateria, camara y conectividad revisadas.
- Descargar cache con tiempo.
- Evitar instalar la app en dispositivos no controlados.
- Revocar tokens de dispositivos perdidos o prestados.
- Sincronizar logs tras cada evento.

# 10. Solucion de problemas

## 10.1 La API no responde

Comprobar:

- Docker esta arrancado.
- PostgreSQL esta sano.
- `bash run_in_api.sh mix phx.server` sigue activo.
- Puerto 4000 no esta ocupado.
- En Windows/WSL, revisar port forwarding.

## 10.2 La web no carga

Comprobar:

- `pnpm install` ejecutado.
- `pnpm exec nx run web:dev` activo.
- Variables `NEXT_PUBLIC_API_URL` y GraphQL correctas.
- API accesible en `http://localhost:4000`.

## 10.3 Login falla

Posibles causas:

- Usuario no sembrado.
- Contrasena incorrecta.
- Cuenta bloqueada por intentos fallidos.
- Refresh token caducado.
- API no puede acceder a base de datos.

## 10.4 El escaner no valida offline

Comprobar:

- El escaner fue activado antes de perder conexion.
- La cache offline se descargo correctamente.
- El ticket pertenece al evento correcto.
- La hora del dispositivo es correcta.
- El QR no esta caducado o fuera de ventana.

## 10.5 Meilisearch no devuelve resultados

Comprobar:

- Servicio Meilisearch activo.
- Eventos publicados.
- Jobs de indexacion ejecutados.
- Fallback a base de datos disponible.

## 10.6 El backoffice no deja entrar

Comprobar:

- El usuario tiene rol `SUPERADMIN` o `SUPPORT`.
- La sesion no esta caducada.
- La cookie `zeny_refresh_token` existe en entorno web.
- La API responde y puede refrescar sesion.
- La ruta usada es `http://localhost:3000/backoffice`, no `localhost:3001`.

Si el usuario es gestor de compania pero no administrador global, debe usar dashboard o app manager, no backoffice.

## 10.7 La compra queda pendiente

Comprobar:

- Stripe esta en modo test.
- El webhook de pago llega a la API.
- La orden no ha expirado.
- El proveedor no rechazo la tarjeta de prueba.
- Oban esta procesando jobs pendientes.

Si el pago fue confirmado pero la orden sigue pendiente, revisar idempotency key y logs de webhook antes de repetir manualmente la operacion.

## 10.8 El QR dinamico no cambia

Comprobar:

- La hora del dispositivo es correcta.
- El ticket esta activo.
- El secreto TOTP esta disponible.
- La pantalla de ticket no esta congelada por falta de estado.
- No se esta mostrando una captura antigua.

Un QR estatico no debe considerarse valido para demo de antifraude. La rotacion es parte esencial del proyecto.

## 10.9 Hay escaneos pendientes tras recuperar red

Comprobar:

- La app manager detecta conectividad.
- El scanner token sigue activo.
- La API permite `sync`.
- No existe error de reloj del dispositivo.
- No se han generado conflictos first-scan-wins.

Si hay conflictos, no borrarlos localmente. Deben sincronizarse para que el servidor registre la incidencia.

## 10.10 Problemas frecuentes en Windows/WSL

| Sintoma | Causa probable | Solucion |
|---|---|---|
| `mix` falla en PowerShell | Entorno incorrecto | Usar `bash run_in_api.sh mix ...` |
| bcrypt no compila | Dependencia nativa | Recompilar desde WSL/helper |
| API tarda en responder | Red WSL2 lenta | Revisar IP, timeout y Docker |
| App movil no conecta | Dispositivo en otra red | Usar IP LAN del equipo |
| Puertos ocupados | Servicios previos activos | Cerrar proceso o cambiar puerto |

# 11. Buenas practicas de seguridad

- No compartir credenciales.
- No almacenar tokens en capturas.
- Usar HTTPS en despliegues reales.
- Activar 2FA para gestores y administradores.
- Descargar cache del escaner solo en dispositivos autorizados.
- Revocar tokens de escaner si se pierde un dispositivo.
- Revisar auditoria tras eventos importantes.
- No compartir capturas donde aparezcan QR activos.
- No usar datos personales reales en demo publica.
- No ejecutar consultas SQL manuales para modificar estados de ticket.
- Usar cuentas separadas para comprador, gestor y superadmin.
- Activar HTTPS y HSTS en despliegues reales.

## 11.1 Responsabilidades por rol

| Rol | Debe hacer | No debe hacer |
|---|---|---|
| Comprador | Custodiar su cuenta y QR | Compartir capturas de ticket |
| Gestor | Revisar eventos, scanner y ventas | Acceder a datos de otras companias |
| Personal de puerta | Escanear y reportar incidencias | Cambiar estados manualmente |
| Support | Investigar con auditoria | Saltarse RBAC |
| Superadmin | Gestionar plataforma y seguridad | Usar credenciales compartidas |
- Mantener dependencias actualizadas.

# 12. Glosario operativo

| Termino | Definicion |
|---|---|
| Backoffice | Area administrativa de soporte y supervision |
| Cache offline | Datos cifrados para validar entradas sin internet |
| Dashboard | Panel de gestion del usuario o compania |
| Escaner | Modo de la app gestor para validar tickets |
| QR dinamico | Codigo que cambia cada 30 segundos |
| Revocacion | Invalidacion de ticket o token |
| Scan log | Registro de intento de escaneo |
| TOTP | Codigo temporal basado en secreto y tiempo |

---

## Checklist antes de la defensa

- [ ] Docker services arrancan.
- [ ] API responde en `/health`.
- [ ] Web abre en `localhost:3000`.
- [ ] Backoffice abre en `/backoffice`.
- [ ] Seed demo cargado.
- [ ] Usuario comprador puede ver ticket.
- [ ] QR rota correctamente.
- [ ] App gestor activa escaner.
- [ ] Validacion online demostrable.
- [ ] Validacion offline demostrable.
- [ ] Presentacion PDF disponible.
- [ ] Video de contingencia disponible.
