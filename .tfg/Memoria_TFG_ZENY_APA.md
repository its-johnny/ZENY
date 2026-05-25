# ZENY: plataforma SaaS de ticketing para eventos en vivo con validacion antifraude y escaner offline

**Trabajo Fin de Grado / Proyecto Intermodular**  
**Ciclo Formativo:** Desarrollo de Aplicaciones Multiplataforma  
**Centro:** CES Lope de Vega  
**Curso:** 2025-2026  
**Alumno:** [Nombre y apellidos del alumno]  
**Tutor:** Jose Antonio Agredano Parra  
**Fecha de defensa:** 1 y 2 de junio de 2026  

---

## Nota de formato para exportacion a PDF

Este documento esta redactado en Markdown para ser exportado manualmente a PDF. Para ajustarlo a las bases del proyecto, la exportacion final debe aplicar las siguientes reglas:

- Formato de pagina: DIN-A4.
- Fuente: Arial 11 pt.
- Interlineado: 1,5.
- Margenes: superior, inferior y derecho 2,5 cm; izquierdo 3 cm.
- Alineacion: texto justificado.
- Numeracion: paginas numeradas en el pie de pagina.
- Indice: generado automaticamente por el editor o conversor utilizado.
- Citas y referencias: estilo APA 7. edicion.
- Anexos: maximo 10 paginas en la memoria principal; el resto de recursos pueden entregarse como documentos independientes dentro de `.tfg`.

---

## Declaracion de originalidad y autoria

El presente proyecto ha sido concebido como una solucion original para resolver problemas reales del sector de ticketing de eventos en vivo: duplicacion de entradas, validacion deficiente en entornos sin conectividad, fragmentacion entre plataformas web y moviles, y falta de trazabilidad operativa. La memoria no actua como repositorio de codigo. Los fragmentos tecnicos se describen de forma conceptual, con diagramas, tablas, decisiones de arquitectura y referencias a componentes, evitando reproducir codigo fuente completo. El codigo se mantiene en el repositorio del proyecto y la memoria resume el razonamiento tecnico, los resultados obtenidos, las dificultades encontradas y las decisiones adoptadas.

---

## Resumen

ZENY es una plataforma SaaS de ticketing para eventos en vivo que integra venta de entradas, gestion de companias organizadoras, aplicaciones moviles para usuarios y gestores, backoffice administrativo y un sistema de validacion antifraude mediante codigos QR dinamicos basados en TOTP. El proyecto surge de una necesidad habitual en recintos y eventos: los codigos QR estaticos pueden duplicarse facilmente y muchos sistemas de control de acceso dependen de una conexion permanente a internet. Esta dependencia es especialmente problematica en espacios con alta densidad de publico, cobertura irregular o redes saturadas durante la entrada al evento.

La solucion propuesta combina un backend Elixir/Phoenix con API GraphQL, endpoints REST especificos para escaner y webhooks, PostgreSQL como base de datos transaccional, Redis para cache y coordinacion, Meilisearch para busqueda, Oban para trabajos en segundo plano y Phoenix Channels para eventos en tiempo real. Las aplicaciones cliente se organizan en un monorepo Nx: una web unificada en Next.js para publico, dashboard y backoffice, una aplicacion movil de consumidor y una aplicacion movil de gestor con modo escaner. El nucleo diferencial es el ciclo de vida del ticket: cada entrada genera un secreto criptografico, produce un QR temporal, permite validacion online y offline, registra cada intento de escaneo y sincroniza conflictos aplicando la regla de primera validacion.

El trabajo documenta la planificacion por fases, el diseño de dominio, la arquitectura backend, la seguridad, los problemas tecnicos resueltos en Windows/WSL, la estrategia de pruebas y los resultados alcanzados. La plataforma queda preparada para demostracion academica con una arquitectura extensible hacia despliegues NAS o cloud.

**Palabras clave:** ticketing, TOTP, QR dinamico, validacion offline, Elixir, Phoenix, GraphQL, React Native, PostgreSQL, ciberseguridad.

---

## Abstract

ZENY is a SaaS ticketing platform for live events that integrates ticket sales, company management, consumer and manager mobile applications, an administrative backoffice and a fraud-resistant validation system based on dynamic TOTP QR codes. The project addresses a common problem in event access control: static QR codes can be copied easily, while many validation systems require permanent internet connectivity. This dependency becomes fragile in venues with network congestion, poor coverage or high attendance peaks.

The proposed solution combines an Elixir/Phoenix backend with a GraphQL API, REST endpoints for scanner operations and webhooks, PostgreSQL for transactional persistence, Redis for caching and coordination, Meilisearch for search, Oban for background jobs and Phoenix Channels for real-time events. Client applications are organized in an Nx monorepo: a unified Next.js web application for public pages, dashboards and backoffice, a consumer mobile application and a manager mobile application with scanner mode. The core differentiator is the ticket lifecycle: each ticket receives a cryptographic secret, generates temporary QR payloads, supports online and offline validation, records every scan attempt and resolves conflicts using a first-scan-wins strategy.

This report documents planning, domain design, backend architecture, security measures, development issues solved in Windows/WSL, testing strategy and obtained results. The platform is ready for academic demonstration and designed to evolve towards NAS or cloud deployment.

**Keywords:** ticketing, TOTP, dynamic QR, offline validation, Elixir, Phoenix, GraphQL, React Native, PostgreSQL, cybersecurity.

---

## Glosario bilingue

| Termino en espanol | Termino en ingles | Definicion aplicada en ZENY |
|---|---|---|
| SaaS | Software as a Service | Modelo de software ofrecido como servicio web multiusuario y multiempresa. |
| Ticketing | Ticketing | Gestion de venta, emision y validacion de entradas para eventos. |
| Codigo QR dinamico | Dynamic QR code | QR cuyo contenido cambia periodicamente, evitando reutilizacion fraudulenta. |
| TOTP | Time-based One-Time Password | Algoritmo de contrasenas temporales basado en tiempo definido en RFC 6238. |
| HOTP | HMAC-based One-Time Password | Base criptografica de TOTP definida en RFC 4226. |
| HMAC | Hash-based Message Authentication Code | Codigo de autenticacion calculado con una clave secreta y una funcion hash. |
| AES-256-GCM | AES-256-GCM authenticated encryption | Cifrado simetrico autenticado usado para proteger la cache offline del escaner. |
| Backend | Backend | Servidor principal que ejecuta reglas de negocio, persistencia, seguridad y API. |
| GraphQL | GraphQL | Lenguaje de consulta para APIs usado como contrato principal entre clientes y backend. |
| REST | REST | Estilo de endpoints HTTP usado en ZENY para escaner y webhooks externos. |
| Phoenix Channels | Phoenix Channels | Capa WebSocket de Phoenix utilizada para revocaciones en tiempo real. |
| ORM | Object-Relational Mapping | Mapeo entre entidades del dominio y tablas de base de datos; en ZENY se usa Ecto. |
| RBAC | Role-Based Access Control | Control de acceso basado en roles globales y roles por compania. |
| Multi-tenant | Multi-tenant | Arquitectura donde varias companias usan la misma plataforma con aislamiento logico. |
| Webhook | Webhook | Notificacion HTTP entrante enviada por sistemas externos como pasarelas de pago. |
| Idempotencia | Idempotency | Garantia de que una operacion repetida no produce efectos duplicados. |
| Cache offline | Offline cache | Datos descargados previamente para operar sin conexion a internet. |
| Observabilidad | Observability | Capacidad de analizar el estado del sistema mediante logs, metricas y trazas. |
| Pruebas basadas en propiedades | Property-based testing | Estrategia que valida invariantes con datos generados automaticamente. |
| Despliegue | Deployment | Proceso de llevar la aplicacion a un entorno ejecutable local, NAS o cloud. |

---

## Indice

> El indice paginado debe generarse automaticamente al exportar este Markdown a PDF. Esta seccion sirve como guia textual de la estructura.

1. Introduccion y descripcion del proyecto  
2. Planteamiento del problema y justificacion  
3. Fundamentacion teorica y estado del arte  
4. Objetivos  
5. Planificacion temporal y costes  
6. Metodologia de trabajo  
7. Arquitectura general del sistema  
   7.6 Infraestructura de despliegue y operaciones  
8. Backend en profundidad  
   8.22 Integracion backend con apps cliente  
   8.23 Integraciones externas: pagos, OAuth y notificaciones  
   8.24 Estado real de integraciones y limites  
9. Diseno de base de datos  
10. Conexion con aplicaciones web y moviles  
11. Seguridad, privacidad y antifraude  
12. Sistema de tickets TOTP y validacion offline  
13. Pruebas, calidad y verificacion  
14. Resultados  
15. Problemas encontrados y soluciones aplicadas  
16. Sostenibilidad, empleabilidad y criterios transversales  
17. Conclusiones  
18. Bibliografia  
19. Anexos  

---

# 1. Introduccion y descripcion del proyecto

## 1.1 Contexto

La venta y validacion de entradas para eventos ha evolucionado desde sistemas fisicos impresos hacia plataformas digitales con tickets en formato QR. Este cambio reduce costes operativos, facilita la distribucion instantanea y mejora la experiencia de compra. Sin embargo, tambien introduce riesgos nuevos: capturas de pantalla compartidas, reventa no autorizada, duplicacion de codigos, dependencia de conectividad durante la validacion y falta de trazabilidad granular sobre los intentos de acceso.

ZENY nace como respuesta a esa situacion. El proyecto no se limita a una web de venta de entradas; plantea una plataforma completa donde intervienen varios perfiles: usuarios compradores, gestores de eventos, personal de acceso, administradores de soporte y sistemas externos de pago, correo, busqueda y observabilidad. Esta variedad de actores exige una arquitectura de software modular, segura y preparada para operar bajo carga.

El proyecto se ha desarrollado como un sistema multiplataforma: backend API, web unificada, app movil de consumidor, app movil de gestor/escaner y paquetes compartidos. La decision de construirlo en un monorepo responde a la necesidad de mantener coherencia entre contratos GraphQL, modelos TypeScript, componentes UI, logica criptografica y documentacion tecnica.

## 1.2 Descripcion funcional

ZENY permite que una compania organizadora cree eventos, configure tipos de entrada, publique el evento en una plataforma publica, venda entradas, emita tickets digitales y valide esos tickets en el recinto. Los usuarios pueden registrarse, buscar eventos, comprar entradas y presentar un QR dinamico. Los gestores pueden administrar sus eventos y activar un escaner movil. El backoffice permite a perfiles de soporte y administracion revisar usuarios, companias, auditoria y salud del sistema.

El flujo principal de negocio es el siguiente:

1. Una compania crea un evento y define tipos de entrada.
2. Un usuario compra una entrada a traves de la web o app movil.
3. El backend reserva stock, genera una orden y confirma el pago.
4. El sistema emite tickets activos con secreto criptografico individual.
5. La app del usuario genera un QR temporal basado en TOTP.
6. El gestor escanea el QR online o offline.
7. El backend o la cache local verifican el ticket y registran el intento.
8. Si existe conflicto entre escaneos offline, el servidor aplica la regla first-scan-wins.

## 1.3 Diferenciacion

La principal diferencia frente a un ticketing convencional es que el QR no es una cadena estatica. Un QR estatico puede capturarse y reenviarse a otra persona. En ZENY, el QR cambia cada 30 segundos mediante TOTP. Aunque alguien capture la pantalla, el codigo caduca rapidamente. Ademas, el escaner no depende exclusivamente del servidor: puede descargar una cache cifrada antes del evento, validar localmente y sincronizar despues.

Este diseño combina tres objetivos que normalmente aparecen separados:

- Seguridad antifraude mediante criptografia temporal.
- Funcionamiento offline para recintos con conectividad limitada.
- Trazabilidad completa mediante logs de escaneo y auditoria.

# 2. Planteamiento del problema y justificacion

## 2.1 Necesidad del sector productivo

Los eventos en vivo concentran picos de actividad muy altos en ventanas temporales reducidas. La entrada a un concierto, festival o evento deportivo puede implicar miles de validaciones en pocos minutos. En ese contexto, cualquier fallo de conectividad, lentitud de servidor o duplicacion de entradas afecta directamente a la experiencia del usuario y a la seguridad economica del organizador.

Las plataformas existentes suelen resolver una parte del problema, pero no todas simultaneamente. Algunas ofrecen buena experiencia de compra, otras herramientas de gestion para promotores, otras validacion mediante apps moviles. Sin embargo, una solucion completa debe coordinar venta, pagos, stock, identidad, permisos, escaneo, auditoria, notificaciones y recuperacion ante fallos.

## 2.2 Problemas detectados

El proyecto parte de los siguientes problemas concretos:

1. **Duplicacion de codigos QR estaticos.** Un QR que no cambia puede compartirse como captura de pantalla. Si el sistema solo invalida el ticket tras el primer uso online, depende de que el escaner llegue al servidor en tiempo real.
2. **Dependencia de conectividad.** Muchos recintos tienen redes saturadas durante la entrada. Si el escaner necesita consultar el servidor para cada validacion, el acceso se ralentiza.
3. **Falta de trazabilidad operativa.** Cuando una validacion falla, el organizador necesita saber quien intento escanear, cuando, desde que dispositivo y con que resultado.
4. **Fragmentacion de interfaces.** El usuario final, el gestor y el administrador necesitan superficies distintas, pero coherentes en contratos y seguridad.
5. **Riesgos de seguridad.** Autenticacion, permisos, pagos, datos personales y escaner requieren separacion de credenciales, auditoria y defensa en profundidad.

## 2.3 Justificacion tecnica

La solucion requiere un backend concurrente, robusto y observable. Elixir/Phoenix se ajusta bien al problema por el modelo de procesos ligeros de la BEAM, sus mecanismos de supervision y la integracion nativa de canales WebSocket. GraphQL permite que web y movil soliciten exactamente los datos necesarios, mientras que REST se reserva para escaner y webhooks, donde la integracion externa suele ser mas simple y estable.

PostgreSQL proporciona integridad transaccional para compras, stock y tickets. Redis reduce latencia en cache, rate limiting e idempotencia. Meilisearch mejora la busqueda de eventos sin cargar al motor relacional con consultas textuales intensivas. Oban permite ejecutar trabajos asincronos con persistencia, reintentos y trazabilidad.

## 2.4 Justificacion academica

ZENY cubre competencias del ciclo de Desarrollo de Aplicaciones Multiplataforma: programacion backend, acceso a datos, interfaces, aplicaciones moviles, servicios y procesos, despliegue, seguridad, documentacion tecnica, sostenibilidad y empleabilidad. El proyecto no se limita a una pantalla o prototipo aislado; integra varias capas reales y obliga a resolver problemas de arquitectura, operaciones, testing y experiencia de usuario.

# 3. Fundamentacion teorica y estado del arte

## 3.1 Ticketing digital

El ticketing digital sustituye el soporte fisico por un identificador verificable mediante aplicaciones o dispositivos de control. Sus ventajas son claras: distribucion inmediata, posibilidad de reemision, integracion con pagos online, analitica y reduccion de fraude asociado a falsificaciones fisicas. No obstante, un ticket digital mal disenado puede ser incluso mas facil de copiar que una entrada impresa si se basa en un QR estatico sin proteccion adicional.

Las plataformas comerciales como Ticketmaster, Fever, DICE o soluciones locales de gestion de eventos han avanzado en experiencia de compra y control de acceso. Algunas incorporan codigos dinamicos o mecanismos de transferencia controlada, pero no siempre ofrecen un modelo abierto, autoalojable, con escaner offline cifrado y trazabilidad completa. Esta observacion justifica investigar un diseño propio que combine practicas conocidas con una arquitectura academica verificable.

## 3.2 Codigos OTP y TOTP

El algoritmo HOTP fue definido por la IETF como una contrasena de un solo uso basada en HMAC y contador (M'Raihi et al., 2005). TOTP extiende esa idea sustituyendo el contador por una ventana temporal, normalmente de 30 segundos (M'Raihi et al., 2011). Esta familia de algoritmos se usa ampliamente en autenticacion de dos factores porque permite generar codigos verificables sin transmitir el secreto compartido.

En ZENY, TOTP se adapta a tickets. El usuario no introduce manualmente un codigo; la app genera un QR con un payload que incluye el identificador del ticket y el codigo temporal. El escaner comprueba si ese codigo coincide con el esperado para la ventana actual. La seguridad depende de que el secreto permanezca protegido y de que el codigo tenga vida corta.

## 3.3 APIs GraphQL

GraphQL define un lenguaje de consulta y un runtime para APIs donde el cliente especifica los campos que necesita (GraphQL Foundation, s. f.). Esto reduce el over-fetching y permite evolucionar contratos sin crear numerosos endpoints REST versionados. Para un sistema con web, mobile-user, mobile-manager y backoffice, esta flexibilidad es relevante: cada superficie consume datos distintos del mismo dominio.

El riesgo de GraphQL es permitir consultas demasiado profundas o costosas. Por ello, ZENY incluye limites de profundidad y complejidad. Esta decision responde a recomendaciones de seguridad habituales para APIs GraphQL y evita que un cliente malicioso o erroneo degrade el servicio.

## 3.4 Arquitectura backend concurrente

Elixir se ejecuta sobre la maquina virtual BEAM, disenada originalmente para sistemas de telecomunicaciones con alta disponibilidad. Phoenix aprovecha ese modelo para ofrecer peticiones HTTP concurrentes, canales WebSocket y supervision de procesos (Phoenix Framework, s. f.). En un sistema de ticketing, esta caracteristica es relevante porque la carga no es constante: hay picos de compra y, sobre todo, picos de validacion antes de cada evento.

La arquitectura tambien incorpora colas de trabajo. No todas las operaciones deben ejecutarse dentro de la peticion HTTP. Enviar correos, procesar imagenes, sincronizar busqueda o responder a webhooks puede delegarse a jobs persistentes con reintentos. Oban se integra con PostgreSQL, lo que simplifica despliegue y observabilidad respecto a introducir un broker adicional.

## 3.5 Offline-first y sincronizacion

El enfoque offline-first consiste en permitir que una aplicacion realice operaciones utiles sin conexion, sincronizando cuando vuelve la red. En ZENY, esta idea se aplica al escaner. El dispositivo descarga una cache cifrada antes del evento, valida localmente durante la entrada y sube los logs pendientes posteriormente. La dificultad es resolver conflictos: si dos escaneres offline validan el mismo ticket, el servidor debe decidir cual prevalece. La regla adoptada es first-scan-wins: el primer escaneo por timestamp valido queda confirmado y los posteriores se marcan como conflicto.

## 3.6 Sistemas distribuidos aplicados al acceso a eventos

El acceso a un evento en vivo se comporta como un sistema distribuido aunque el usuario lo perciba como una accion sencilla. Existen varios clientes moviles, una API central, una base de datos transaccional, servicios de pago, colas asincronas, buscador, cache, canales en tiempo real y dispositivos de escaneo que pueden perder conectividad. Por esta razon, el diseño de ZENY se aleja de una aplicacion CRUD simple y se aproxima a un sistema de coordinacion: cada ticket tiene un estado, cada compra reserva inventario, cada pago puede llegar mediante webhook y cada validacion debe quedar registrada.

La arquitectura se basa en consistencia fuerte donde el fraude seria critico y en consistencia eventual donde la experiencia de usuario tolera retrasos. La compra de una entrada decrementa inventario dentro de una transaccion porque vender mas entradas de las disponibles seria un error economico directo. En cambio, el envio de un correo de confirmacion o la generacion de variantes de imagen puede diferirse a un trabajo asincrono de Oban, ya que no bloquea la validez de la compra. Esta separacion entre el nucleo transaccional y las tareas perifericas reduce latencia y mejora resiliencia.

## 3.7 Comparacion de enfoques tecnologicos

Durante el diseño se valoraron alternativas habituales para este tipo de plataforma: backend Node.js/Express, backend Java/Spring, API REST pura, API GraphQL, una unica app movil o dos apps diferenciadas. La eleccion de Elixir/Phoenix responde a la necesidad de manejar concurrencia, canales en tiempo real y procesos supervisados sin introducir una complejidad operacional excesiva. La VM de Erlang permite modelar servicios independientes y tolerantes a fallos, lo que encaja con tickets, escaner, canales, trabajos y observabilidad.

GraphQL se selecciono como API principal porque las aplicaciones cliente tienen vistas distintas sobre los mismos recursos. La web publica necesita eventos, busqueda y metadatos; el dashboard de gestor necesita companias, venues, managers y ventas; el backoffice necesita usuarios, auditoria y filtros administrativos; las apps moviles requieren tickets y estados de sesion. REST sigue presente donde tiene mas sentido: webhooks de pago y endpoints del escaner, que son operaciones estrechas, operativas y faciles de versionar.

En movilidad se eligieron dos aplicaciones Expo: una para consumidores y otra para gestores/escaner. Esta decision evita mezclar flujos de comprador con flujos operativos de puerta, reduce errores de permisos y permite optimizar la app manager para camara, cache offline y sincronizacion. La separacion tambien facilita explicar el sistema en la defensa: hay un canal de compra y consulta, y otro canal de operacion de eventos.

## 3.8 Estado del arte en antifraude de tickets

Los sistemas de ticketing tradicionales suelen basarse en codigos QR estaticos. Este modelo es facil de implementar, pero presenta una debilidad clara: una captura de pantalla puede compartirse sin perdida de informacion. La solucion adoptada por ZENY consiste en codigos dinamicos basados en TOTP. El QR contiene informacion temporal que cambia por intervalos, por lo que una imagen antigua deja de ser valida.

El segundo problema es el acceso sin red. Si el escaner depende completamente de la API, un fallo de cobertura puede bloquear la entrada al recinto. La propuesta de ZENY utiliza caches criptograficas descargadas previamente, almacenamiento cifrado en el dispositivo y una cola de escaneos pendiente de sincronizar. Asi se consigue continuidad operativa sin entregar al dispositivo informacion innecesaria ni credenciales de usuario.

## 3.9 Relacion con el ciclo formativo

El proyecto integra contenidos de desarrollo multiplataforma, programacion, bases de datos, interfaces, servicios y procesos, sistemas, digitalizacion, sostenibilidad y empleabilidad. No se limita a una aplicacion visual: incluye diseño de dominio, persistencia relacional, autenticacion, autorizacion, integraciones externas, observabilidad, pruebas, despliegue local y criterios de operacion. Por ello funciona como proyecto transversal: obliga a conectar decisiones de producto con decisiones de arquitectura y con evidencias tecnicas verificables.

# 4. Objetivos

## 4.1 Objetivo general

Disenar, desarrollar y documentar una plataforma multiplataforma de ticketing para eventos en vivo que permita venta, gestion y validacion de entradas con mecanismos antifraude, soporte offline para escaner y una arquitectura backend segura, escalable y observable.

## 4.2 Objetivos especificos

1. Construir un backend Phoenix con GraphQL, REST especifico, RBAC, auditoria, jobs asincronos y observabilidad.
2. Modelar una base de datos relacional en PostgreSQL para usuarios, companias, eventos, tickets, ordenes, tokens de escaner y logs.
3. Implementar autenticacion segura con JWT RS256, refresh tokens, OAuth, 2FA y bloqueo de cuenta.
4. Disenar un sistema de tickets con QR dinamico basado en TOTP y validacion online/offline.
5. Crear una web unificada para marketplace, dashboard y backoffice bajo `/backoffice/*`.
6. Desarrollar dos aplicaciones moviles: consumidor y gestor/escaner.
7. Incorporar busqueda full-text, cache, rate limiting, idempotencia y degradacion controlada.
8. Preparar despliegues local, NAS y referencia cloud mediante Docker, Kubernetes y Terraform.
9. Verificar el sistema con pruebas unitarias, integracion, property-based tests y E2E.
10. Elaborar documentacion academica y manuales conforme a las bases del Proyecto Intermodular.

## 4.3 Relacion entre objetivos y evidencias

| Objetivo | Evidencia en el proyecto |
|---|---|
| Backend Phoenix | `apps/api`, contextos de dominio, resolvers GraphQL, scanner REST, channels |
| Persistencia | Migraciones Ecto, PostgreSQL, tablas de dominio y constraints |
| Seguridad | JWT RS256, bcrypt, 2FA, OAuth, rate limiting, sanitizacion, auditoria |
| Ticket TOTP | `packages/totp`, generacion QR, scanner cache, validacion |
| Web unificada | `apps/web`, rutas publicas, dashboard y `/backoffice/*` |
| Movil consumidor | `apps/mobile-user`, tickets, QR, compra, perfil |
| Movil gestor | `apps/mobile-manager`, eventos, escaner, offline queue |
| Infraestructura | Docker Compose, NAS, Kubernetes, Terraform |
| Testing | ExUnit, StreamData, Jest, Playwright, typecheck, lint |
| Documentacion | `.tfg`, bases, manual usuario, anexos tecnicos |

# 5. Planificacion temporal y costes

## 5.1 Planificacion por fases

La planificacion se ha organizado por fases incrementales. Cada fase produce entregables verificables antes de avanzar a la siguiente.

| Fase | Bloque | Entregables |
|---|---|---|
| 1 | Infraestructura base | Monorepo Nx, Docker Compose, Phoenix API, PostgreSQL, Redis |
| 2 | Autenticacion | Registro, login, JWT, refresh, reset, 2FA, OAuth, RBAC |
| 3 | Usuarios y companias | Perfiles, companias, invitaciones, auditoria |
| 4 | Eventos y recintos | CRUD de venues, eventos, visibilidad, filtros |
| 5 | Busqueda | Meilisearch, indexacion, fallback a base de datos |
| 6 | Frontend inicial | Web, mobile-user, mobile-manager, backoffice |
| 7 | Procesos en segundo plano | Oban, emails, SMS, webhooks, limpieza |
| 8 | Seguridad | Rate limiting, validacion, sanitizacion, ForceSSL, secrets |
| 9 | Observabilidad | Logs, metricas, tracing, Sentry, Prometheus, Grafana |
| 10 | Testing y documentacion | Tests, cobertura, documentacion tecnica |
| 11 | Produccion | Dockerfiles, Kubernetes, Terraform, backups |
| 12 | Hardening | Limites GraphQL, coverage gap, resolvers moviles |
| 13 | Internacionalizacion | Traducciones y estructura i18n |
| 14 | Despliegue demo | NAS, EC2 demo, scripts, seeds |
| 15 | UX final | Web y mobile pulidos |
| 16 | Tickets y escaner | Ticket lifecycle, TOTP, offline cache, channels |
| 17 | Reescritura movil | Expo SDK, QR, scanner, tests moviles |
| 18 | Demo y TFG | Datos demo, guion, defensa, memoria y manuales |

## 5.2 Cronograma sintetico

```mermaid
gantt
    title Planificacion ZENY TFG
    dateFormat  YYYY-MM-DD
    axisFormat  %d/%m
    section Base tecnica
    Monorepo e infraestructura      :done, a1, 2026-02-01, 10d
    Backend core                    :done, a2, after a1, 25d
    Seguridad y observabilidad      :done, a3, after a2, 20d
    section Producto
    Web y backoffice                :done, b1, 2026-03-20, 25d
    Apps moviles                    :done, b2, 2026-04-05, 30d
    Tickets y escaner               :done, b3, 2026-04-20, 25d
    section Entrega
    Demo y despliegue               :done, c1, 2026-05-10, 10d
    Documentacion TFG               :active, c2, 2026-05-20, 10d
```

## 5.3 Evaluacion de costes

Para la defensa se prioriza un despliegue local o NAS. AWS queda documentado como referencia productiva, pero no es necesario asumir costes cloud permanentes para demostrar el TFG.

| Concepto | Opcion demo | Opcion produccion |
|---|---:|---:|
| API + web | Equipo local/NAS | Kubernetes/EKS o EC2 |
| Base de datos | PostgreSQL Docker | RDS PostgreSQL |
| Cache | Redis Docker | ElastiCache Redis |
| Busqueda | Meilisearch Docker | Meilisearch gestionado o VM |
| Almacenamiento | Volumen local/NAS | S3 + CloudFront |
| Coste estimado demo | 0-15 EUR/mes si se usa hardware propio | No aplica |
| Coste estimado cloud | No necesario para defensa | Variable, documentado para staging/produccion |

## 5.4 Desglose de fases reales del proyecto

La planificacion se apoyo en una especificacion por fases recogida en `.kiro`. Esta forma de trabajo permitio convertir el proyecto en hitos verificables en lugar de una lista informal de tareas. El resultado final agrupa veinte fases, de las cuales las fases 1 a 18 cubren el alcance principal del TFG y las fases 19 y 20 quedan como trabajo posterior u opcional.

| Fase | Area | Resultado incorporado a la memoria |
|---|---|---|
| 1 | Infraestructura base | Monorepo Nx, Docker Compose, Phoenix API, PostgreSQL, Redis, health checks y CI/CD |
| 2 | Autenticacion y autorizacion | Registro, login, JWT RS256, refresh tokens, 2FA, OAuth, RBAC y sesiones |
| 3 | Usuarios y companias | Perfil, ficheros, exportacion de datos, borrado, companias, managers y auditoria |
| 4 | Eventos y recintos | CRUD de venues y eventos, visibilidad, filtros y esquema GraphQL |
| 5 | Busqueda | Integracion de Meilisearch y busqueda desde API |
| 6 | Aplicaciones cliente | Web Next.js, apps Expo, paquetes compartidos y accesibilidad |
| 7 | Trabajos en segundo plano | Oban, email, SMS, webhooks, preferencias e imagenes |
| 8 | Seguridad | Rate limiting, anti-scraping, validacion, cabeceras, HTTPS, secretos, XSS y CSRF |
| 9 | Observabilidad | Logs estructurados, Sentry, Prometheus, Grafana, trazas y cache telemetry |
| 10 | Testing y documentacion | Unit tests, property tests, integracion, E2E, cobertura y docs API |
| 11 | Preparacion produccion | Backups, escalabilidad, idempotencia, timezones, despliegue y degradacion |
| 12 | Deuda tecnica | Cobertura API, limites GraphQL, ForceSSL y resolvers moviles |
| 13 | Internacionalizacion | i18n backend, web y mobile en espanol e ingles |
| 14 | Despliegue | Local, NAS y referencia AWS |
| 15 | Finalizacion frontend | Pulido web, apps moviles y backoffice demo-ready |
| 16 | Ticketing y escaner | Ticket types, compra, TOTP, scanner online/offline y revocacion |
| 17 | Demo y presentacion | Datos de demo, EAS, Stripe test, QoL, accesibilidad y pruebas finales |
| 18 | Documentacion academica | Memoria, manuales, sostenibilidad, empleabilidad y materiales de defensa |

Esta tabla tambien sirve como trazabilidad academica: cada bloque del documento se apoya en una fase concreta, y cada fase tiene un conjunto de resultados o evidencias. La fase 19 se reserva para funcionalidades futuras fuera de alcance, como marketplace fan-to-fan, social features, integraciones musicales, analitica avanzada, merchandising o NFC wallet.

## 5.5 Riesgos planificados

| Riesgo | Probabilidad | Impacto | Mitigacion |
|---|---|---|---|
| Fallo de red en puerta | Alta | Muy alto | Escaner offline, cache cifrada y sincronizacion posterior |
| Doble validacion de entrada | Media | Muy alto | Regla first-scan-wins, scan logs y reconciliacion servidor |
| Saturacion en venta | Media | Alto | Phoenix, Redis, transacciones, idempotencia y colas |
| Error de proveedor de pago | Media | Alto | Webhooks idempotentes y reserva temporal de inventario |
| Fuga de credenciales | Baja | Muy alto | Secret management, tokens hash, cookies httpOnly y no logging de secretos |
| Incompatibilidades Windows/WSL | Alta | Medio | Helper `run_in_api.sh`, documentacion y comandos estandarizados |
| Cambios de dependencias | Media | Medio | Nx, typecheck, lint, tests y actualizacion progresiva |

La planificacion no se limito a fechas. Se identificaron riesgos que afectan directamente a la viabilidad de la demo y del producto real. Esto explica por que el trabajo de seguridad, pruebas y observabilidad aparece antes de la fase final de ticketing: sin esa base, el escaner seria una funcionalidad llamativa pero fragil.

# 6. Metodologia de trabajo

## 6.1 Enfoque general

La metodologia ha sido iterativa e incremental. Se ha trabajado por especificaciones: requisitos, diseño, tareas, implementacion y verificacion. Este enfoque evita construir pantallas sin contrato backend o endpoints sin consumidores reales. Cada modulo se ha documentado y verificado con gates tecnicos.

## 6.2 Gestion del codigo

El repositorio usa un monorepo Nx con commits convencionales. Esta decision facilita cambios atomicos cuando una funcionalidad afecta a backend, cliente GraphQL, web y movil. Por ejemplo, una nueva query de GraphQL puede implementarse en Elixir, tiparse en `@zeny/api-client` y consumirse en una pantalla movil dentro de la misma rama.

## 6.3 Quality gates

Los gates principales son:

- Compilacion backend con warnings como errores.
- Credo estricto para Elixir.
- Tests backend unitarios e integracion.
- Typecheck TypeScript en paquetes y apps.
- Lint frontend.
- Tests moviles y property-based tests.
- Playwright para flujos web.
- Validacion Docker Compose y manifiestos de infraestructura.

## 6.4 Documentacion como parte del desarrollo

La documentacion no se deja para el final como una traduccion superficial del codigo. El proyecto mantiene `ROADMAP.md`, `CONTEXT.md`, `.kiro/specs`, steering rules y documentacion tecnica. Para la entrega academica, esta memoria transforma ese conocimiento tecnico en una narracion evaluable: problema, objetivos, metodologia, arquitectura, resultados y conclusiones.

# 7. Arquitectura general del sistema

## 7.1 Vista de contexto

```mermaid
C4Context
    title ZENY - Diagrama de contexto
    Person(usuario, "Usuario comprador", "Busca eventos, compra entradas y presenta QR dinamico")
    Person(gestor, "Gestor de eventos", "Gestiona eventos y valida entradas")
    Person(admin, "Administrador soporte", "Supervisa usuarios, empresas y auditoria")
    System(zeny, "ZENY Platform", "Ticketing SaaS con validacion antifraude online/offline")
    System_Ext(stripe, "Stripe", "Pagos en modo test/productivo")
    System_Ext(email, "SMTP/Mailhog", "Envio de correos")
    System_Ext(push, "Push notifications", "Avisos moviles")
    Rel(usuario, zeny, "Usa web/app movil")
    Rel(gestor, zeny, "Usa dashboard y app escaner")
    Rel(admin, zeny, "Usa /backoffice/*")
    Rel(zeny, stripe, "PaymentIntent y webhooks")
    Rel(zeny, email, "Correos transaccionales")
    Rel(zeny, push, "Notificaciones")
```

## 7.2 Vista de contenedores

```mermaid
flowchart TB
    U[Usuario comprador] --> WEB[apps/web<br/>Next.js unificado]
    U --> MU[apps/mobile-user<br/>Expo React Native]
    G[Gestor] --> MM[apps/mobile-manager<br/>Expo scanner]
    A[Admin] --> WEB
    WEB --> API[apps/api<br/>Phoenix + Absinthe GraphQL]
    MU --> API
    MM --> API
    MM <--> CH[Phoenix Channels<br/>scanner:event:id]
    CH <--> API
    API --> DB[(PostgreSQL)]
    API --> REDIS[(Redis)]
    API --> MEILI[(Meilisearch)]
    API --> OBAN[Oban jobs]
    API --> STRIPE[Stripe]
    API --> SMTP[SMTP/Mailhog]
```

## 7.3 Monorepo

El monorepo contiene:

| Carpeta | Responsabilidad |
|---|---|
| `apps/api` | Backend Phoenix, GraphQL, REST, jobs, channels |
| `apps/web` | Web publica, dashboard, backoffice |
| `apps/mobile-user` | App del comprador |
| `apps/mobile-manager` | App del gestor y escaner |
| `packages/api-client` | Operaciones GraphQL y cliente compartido |
| `packages/totp` | Criptografia TOTP, cache y validacion |
| `packages/ui` | Componentes web compartidos |
| `packages/mobile-ui` | Componentes y tokens moviles |
| `infrastructure` | Docker, Kubernetes, Terraform, scripts |
| `.kiro` | Requisitos, diseño, tareas y reglas tecnicas |
| `.tfg` | Entrega academica y bases |

## 7.4 Decisiones oficiales de stack

El stack final se documento en `STACK.md` como fuente de verdad para evitar decisiones contradictorias durante la implementacion. Las decisiones principales son:

| Capa | Decision | Justificacion |
|---|---|---|
| Monorepo | Nx | Grafo de dependencias, ejecucion incremental y paquetes compartidos |
| Backend | Elixir + Phoenix | Concurrencia, tolerancia a fallos y canales en tiempo real |
| API | GraphQL + REST operativo | Flexibilidad para clientes y contratos simples para scanner/webhooks |
| Jobs | Oban | Reintentos, trabajos programados y persistencia en PostgreSQL |
| Web | Next.js App Router unificado | Publico, dashboard, cuenta y `/backoffice/*` en una unica superficie |
| UI web | Tailwind CSS v4 + `@zeny/ui` | Consistencia visual y reutilizacion |
| Mobile | Expo + React Native + Expo Router | Entrega rapida iOS/Android y navegacion por archivos |
| Scanner | react-native-vision-camera | Rendimiento y mejor comportamiento en condiciones de poca luz |
| Datos | PostgreSQL | Transacciones fuertes para compras, tickets y auditoria |
| Cache | Redis | Rate limits, locks, idempotencia, sesiones y cache de baja latencia |
| Busqueda | Meilisearch | Busqueda de eventos rapida y simple de operar |
| Ficheros | S3 compatible | Almacenamiento externo para avatares, logos e imagenes |
| Pagos | Stripe, Redsys, PayPal | Patron de adaptadores por proveedor |

La arquitectura final tambien establece una restriccion importante: la administracion no se despliega como una aplicacion separada. El backoffice vive dentro de `apps/web` bajo `/backoffice/*`. Esta consolidacion reduce superficie de despliegue, simplifica CI/CD y evita documentar dos frontends Next.js distintos.

## 7.5 Superficies de ejecucion

ZENY no es una sola aplicacion. El sistema se compone de varias superficies que cooperan:

- API Phoenix en `apps/api`, responsable de dominio, seguridad, persistencia, GraphQL, REST, jobs, canales y metricas.
- Web unificada en `apps/web`, responsable de marketplace publico, cuenta de usuario, dashboard de gestor y backoffice administrativo.
- App `mobile-user`, orientada a registro, busqueda de eventos, compra, visualizacion de tickets y QR dinamico.
- App `mobile-manager`, orientada a gestion operativa, escaneo, cache offline, sync y revocaciones.
- Paquetes compartidos para tipos, API client, UI, configuracion y criptografia TOTP.

Esta division permite evolucionar cada experiencia sin duplicar las reglas de negocio. Las reglas viven en el backend; los clientes consumen contratos. En la practica, esto evita que la validacion de una entrada dependa de una pantalla concreta.

## 7.6 Infraestructura de despliegue y operaciones

La infraestructura de ZENY esta pensada para separar tres necesidades: desarrollo local reproducible, demostracion controlada del TFG y posibilidad de despliegue real. En local se utiliza Docker Compose para levantar dependencias como PostgreSQL, Redis, Meilisearch, Mailhog, Jaeger y servicios de observabilidad. Esta decision permite que el backend Phoenix trabaje contra servicios equivalentes a los de produccion sin exigir que cada desarrollador instale manualmente todos los componentes.

En un despliegue realista, la API y la web se publican detras de un proxy inverso con TLS. La API conserva el control sobre GraphQL, REST del scanner, webhooks de pago y metricas. La web unificada sirve la parte publica, el dashboard de organizadores y el backoffice bajo `/backoffice/*`. Las aplicaciones moviles se distribuyen como artefactos Expo/EAS y consumen la API mediante HTTPS.

```mermaid
flowchart TB
    User[Usuario web] --> CDN[CDN / Proxy TLS]
    Manager[Gestor / Scanner] --> CDN
    Buyer[App comprador] --> CDN
    Provider[Proveedores externos<br/>Stripe, PayPal, Revolut, Google, Apple] --> CDN

    CDN --> Web[Next.js web unificada]
    CDN --> API[Phoenix API]

    API --> PG[(PostgreSQL)]
    API --> Redis[(Redis)]
    API --> Search[(Meilisearch)]
    API --> Jobs[Oban jobs]
    API --> Storage[(S3 compatible)]
    API --> Metrics[Prometheus / Grafana / Jaeger / Sentry]
    Jobs --> Email[Email / SMS / Push]
```

Los manifiestos de Kubernetes y los modulos Terraform documentan una ruta de escalado: separar replicas de API, workers y servicios persistentes; gestionar secretos mediante variables o gestor de secretos; y automatizar recursos de red, base de datos y almacenamiento. Para la entrega del TFG esta infraestructura no debe interpretarse como una certificacion de produccion completa, sino como una preparacion tecnica coherente. El sistema queda demo-ready en local y preparado para una evolucion a produccion cuando existan dominios, certificados, claves reales y pruebas de carga ejecutadas en entorno desplegado.

Las variables sensibles no forman parte del codigo fuente. La configuracion esperada incluye claves JWT RS256, secreto de Phoenix, credenciales de base de datos, claves de Stripe u otros proveedores, credenciales OAuth, claves de notificaciones y secretos de webhooks. Esta separacion es importante porque una memoria academica puede describir la arquitectura, pero no debe exponer credenciales ni material operativo reutilizable por un atacante.

La operacion tambien contempla procedimientos de recuperacion: backups de PostgreSQL, reintentos de jobs con Oban, health checks de dependencias, degradacion cuando Redis o Meilisearch fallan, y trazabilidad mediante logs estructurados. En ticketing, la disponibilidad no es solo una metrica tecnica; si la puerta de un evento se queda sin red, el escaner debe seguir validando entradas mediante cache cifrada y sincronizar los escaneos cuando vuelva la conectividad.

# 8. Backend en profundidad

## 8.1 Vision general

El backend es el nucleo del proyecto. Expone la logica de negocio, protege los datos, coordina pagos, genera tickets, valida escaneos, publica eventos en tiempo real y registra auditoria. Se ha construido con Elixir y Phoenix porque el dominio requiere concurrencia, tolerancia a fallos y WebSockets fiables.

La API se divide en contextos de dominio. Esta estructura evita que los resolvers GraphQL contengan reglas de negocio directamente. Los resolvers reciben la peticion, validan contexto y delegan a modulos como `Accounts`, `Companies`, `Events`, `Tickets`, `Search`, `Audit`, `Payments` o `Scanner`.

## 8.2 Capas del backend

```mermaid
flowchart TB
    HTTP[Phoenix Endpoint] --> PLUGS[Plugs<br/>CORS, auth, rate limit, idempotency]
    PLUGS --> GQL[Absinthe GraphQL Pipeline]
    PLUGS --> REST[REST Scanner/Webhooks]
    GQL --> RES[Resolvers]
    REST --> CTRL[Controllers]
    RES --> CTX[Contexts]
    CTRL --> CTX
    CTX --> ECTO[Ecto Schemas + Changesets]
    ECTO --> REPO[Repo]
    REPO --> PG[(PostgreSQL)]
    CTX --> REDIS[(Redis)]
    CTX --> JOBS[Oban Workers]
    CTX --> CHANNELS[Phoenix Channels]
    CTX --> SEARCH[Meilisearch]
```

## 8.3 Contextos principales

| Contexto | Responsabilidad |
|---|---|
| `Zeny.Accounts` | Usuarios, perfiles, sesiones, preferencias |
| `Zeny.Auth` | Tokens JWT, OAuth, 2FA, refresh tokens |
| `Zeny.Companies` | Empresas, roles por compania, invitaciones |
| `Zeny.Events` | Eventos, recintos, visibilidad, publicacion |
| `Zeny.Tickets` | Tipos de entrada, ordenes, tickets, scanner tokens y scan logs |
| `Zeny.Payments` | PaymentIntent, webhooks, adaptadores de pago |
| `Zeny.Search` | Indexacion y busqueda de eventos |
| `Zeny.Audit` | Registro de acciones relevantes |
| `Zeny.Cache` | Cache distribuida y telemetria |
| `Zeny.GracefulDegradation` | Fallbacks si Redis, busqueda, email o storage fallan |

## 8.4 API GraphQL

GraphQL es la interfaz principal para web y moviles. Permite que cada cliente solicite datos adaptados a su pantalla. La web publica consulta eventos y detalles; el dashboard consulta companias, eventos propios y ordenes; el backoffice consulta usuarios, companias y logs; las apps moviles consultan tickets y datos de scanner.

El esquema GraphQL se organiza por tipos, queries y mutations. Se aplican reglas de seguridad:

- `current_user` se inyecta desde el token de acceso.
- Las mutaciones con alcance de compania verifican membresia y rol.
- Las queries paginadas usan cursor pagination cuando aplica.
- Se limitan profundidad y complejidad de queries.
- Los errores se devuelven estructurados sin filtrar internals.

## 8.5 REST para escaner y webhooks

Aunque GraphQL es la API primaria, REST se usa donde aporta simplicidad:

| Endpoint | Uso |
|---|---|
| `POST /api/scanner/activate` | Activar dispositivo escaner con token |
| `POST /api/scanner/verify` | Verificar ticket online |
| `POST /api/scanner/sync` | Subir escaneos offline pendientes |
| `GET /api/scanner/cache/refresh` | Descargar delta de cache cifrada |
| Webhooks de pago | Recibir confirmaciones externas firmadas |

Esta separacion evita forzar GraphQL para flujos operativos con payloads concretos y requisitos de firma/idempotencia.

## 8.6 Flujo de compra y emision de ticket

```mermaid
sequenceDiagram
    participant Cliente as Web/App
    participant API as Phoenix API
    participant DB as PostgreSQL
    participant Pago as Stripe
    participant Jobs as Oban

    Cliente->>API: purchaseTickets(eventId, ticketTypeId, qty)
    API->>DB: BEGIN + bloqueo de stock
    API->>DB: crear order pending + tickets reserved
    API->>Pago: crear PaymentIntent
    Pago-->>API: client_secret
    API-->>Cliente: order + clientSecret
    Pago->>API: webhook payment_intent.succeeded
    API->>DB: marcar order paid + tickets active
    API->>Jobs: encolar email confirmacion
    API-->>Pago: 200 OK
```

## 8.7 Flujo de validacion online

```mermaid
sequenceDiagram
    participant Scanner as App gestor
    participant API as Scanner REST API
    participant Tickets as Zeny.Tickets
    participant DB as PostgreSQL
    participant Channel as Phoenix Channel

    Scanner->>API: POST /api/scanner/verify (payload QR)
    API->>Tickets: validar scanner token
    Tickets->>DB: buscar ticket + evento + estado
    Tickets->>Tickets: verificar TOTP y ventana temporal
    alt Ticket valido
        Tickets->>DB: marcar ticket como used
        Tickets->>DB: registrar scan_log
        Tickets->>Channel: broadcast ticket_used
        API-->>Scanner: VALID
    else Ya usado o invalido
        Tickets->>DB: registrar intento fallido
        API-->>Scanner: USED / INVALID / REVOKED
    end
```

## 8.8 Jobs asincronos

Oban se utiliza para:

- Correos de bienvenida, reset, invitaciones y confirmaciones.
- Procesamiento de imagenes y variantes.
- Indexacion de eventos en Meilisearch.
- Procesamiento de webhooks.
- Limpieza de tokens expirados.
- Exportaciones de datos GDPR.
- Backups y tareas programadas.

La ventaja es que una peticion HTTP no queda bloqueada por tareas lentas. Ademas, los jobs quedan persistidos y pueden reintentarse si falla un servicio externo.

## 8.9 Observabilidad y salud

El backend emite logs estructurados, metricas y trazas. Se monitorizan tiempos de respuesta, queries Ecto, jobs Oban, llamadas externas, memoria BEAM, run queue y errores. Prometheus recoge metricas, Grafana permite visualizacion, Sentry registra excepciones y los health checks verifican dependencias como PostgreSQL, Redis y Meilisearch.

## 8.10 Degradacion controlada

Un sistema real no puede asumir que todos los servicios estaran siempre disponibles. ZENY aplica degradacion controlada:

- Si Redis falla, se continua sin cache cuando es seguro hacerlo.
- Si Meilisearch falla, se usa busqueda en base de datos.
- Si email falla, se reintenta mediante job.
- Si un webhook se repite, la idempotencia evita efectos duplicados.

## 8.11 Dominio de autenticacion

El dominio de autenticacion incluye registro, login, refresh token, OAuth, 2FA, OTP telefonico, sesiones y recuperacion de contrasena. Las claves de diseño son:

- Las contrasenas se almacenan con bcrypt y coste minimo 12.
- Los access tokens son JWT RS256 de vida corta.
- Los refresh tokens tienen rotacion e invalidacion.
- Las sesiones conservan informacion de dispositivo para que el usuario pueda revisar y revocar accesos.
- Los flujos sensibles generan auditoria y aplican rate limiting.

Esta capa es critica porque el resto del sistema se apoya en ella. Un fallo de autenticacion no solo expondria cuentas, tambien permitiria acceder a tickets, companias, eventos o funciones de backoffice. Por eso la implementacion separa tokens de usuario y tokens de escaner: un dispositivo de puerta no necesita actuar como usuario completo.

## 8.12 Dominio multi-tenant: companias y roles

ZENY esta pensado para multiples organizadores. Una compania puede gestionar eventos, venues, managers y ventas. El modelo de roles combina permisos globales y permisos asociados a compania:

| Rol | Ambito | Responsabilidad |
|---|---|---|
| USER | Global | Comprar entradas y gestionar perfil |
| SUPPORT | Global | Soporte operativo limitado |
| SUPERADMIN | Global | Administracion completa del sistema |
| COMPANY_ADMIN | Compania | Administrar datos, managers, eventos y ventas de su compania |
| MANAGER | Compania | Operar eventos, consultar informacion y usar flujos de gestion |

Esta separacion evita que un manager de una compania acceda a eventos de otra. En la API las mutaciones de compania verifican pertenencia y rol antes de modificar datos. En la web, el backoffice y dashboard aplican gates de autorizacion para reducir errores de navegacion, pero la defensa real se mantiene en backend.

## 8.13 Dominio de eventos y venues

Los eventos se modelan con estados de visibilidad y se relacionan con venues. Esto permite trabajar con borradores, publicar cuando la informacion esta completa y archivar eventos pasados. Los venues almacenan datos como nombre, direccion, capacidad y coordenadas. La capacidad no es solo informativa: alimenta validaciones de tipos de entrada y evita crear inventarios inconsistentes.

Meilisearch se utiliza para busqueda y descubrimiento. La API mantiene los datos transaccionales en PostgreSQL y proyecta la informacion publica necesaria al motor de busqueda. De este modo, la busqueda puede ser rapida sin comprometer la fuente de verdad.

## 8.14 Dominio de pagos y reservas

La compra de tickets se plantea como un proceso de reserva temporal. Cuando un usuario inicia una compra, la API crea una orden pendiente, reserva entradas durante una ventana limitada y solicita al proveedor de pago un PaymentIntent o equivalente. Si el pago se confirma, el webhook marca la orden como pagada y activa los tickets. Si falla o expira, se libera inventario.

El punto delicado es la idempotencia. Un webhook puede llegar mas de una vez, una peticion puede reintentarse y un cliente puede perder conectividad tras confirmar el pago. Por eso las operaciones criticas usan claves de idempotencia, estados explicitos y transiciones controladas.

## 8.15 Dominio de auditoria

La auditoria es transversal. No se utiliza como un simple log de depuracion, sino como registro de acciones sensibles. Debe permitir responder preguntas como:

- Quien creo o modifico una compania.
- Quien publico o archivo un evento.
- Que scanner valido una entrada.
- Cuando se revoco un token de escaner.
- Que usuario intento una accion no autorizada.

En un sistema de tickets, la trazabilidad es parte de la seguridad. Si una incidencia ocurre en puerta, no basta con saber que el ticket aparece como usado; hay que saber cuando, por que dispositivo, en que modo y con que resultado.

## 8.16 Observabilidad desde el backend

La observabilidad incluye logs estructurados, metricas, trazas distribuidas y health checks. ZENY incorpora Prometheus, Grafana, Jaeger, Sentry y telemetry handlers. Esto permite detectar consultas lentas, errores, tiempos de respuesta, uso de memoria, jobs fallidos y problemas de cache.

En terminos academicos, esta parte demuestra madurez de ingenieria: un proyecto no esta preparado solo porque compile. Debe poder operarse, diagnosticarse y recuperarse. El objetivo no es mostrar paneles decorativos, sino crear mecanismos para saber si la API responde, si Redis falla, si los webhooks se repiten o si un endpoint supera los limites de latencia.

## 8.17 Ciclo completo de una peticion backend

Una peticion a ZENY no llega directamente a una consulta de base de datos. Atraviesa una cadena de responsabilidades que separa transporte, seguridad, dominio y persistencia:

1. El cliente envia una peticion GraphQL o REST.
2. Phoenix recibe la peticion y aplica plugs de seguridad.
3. Se asigna un request id para trazabilidad.
4. Se validan cabeceras, origen, tamano y formato.
5. Si la ruta es autenticada, se verifica token o scanner token.
6. Se construye el contexto de usuario, rol y compania.
7. El resolver o controlador valida argumentos.
8. El contexto de dominio ejecuta la operacion.
9. Ecto aplica cambios mediante changesets y transacciones.
10. Se emite auditoria si la accion es sensible.
11. Se publican eventos de telemetria.
12. Se responde con datos o errores estructurados.

Este ciclo evita que la logica de negocio quede repartida por controladores. Por ejemplo, una mutacion para publicar un evento no decide permisos en el componente web ni en la pantalla movil. La decision se centraliza en el backend, donde puede auditarse y probarse.

```mermaid
sequenceDiagram
    participant Client as Cliente
    participant Plug as Phoenix Plugs
    participant Auth as Auth/RBAC
    participant Resolver as Resolver/Controller
    participant Context as Contexto dominio
    participant DB as PostgreSQL
    participant Audit as Audit log
    participant Telemetry as Telemetry

    Client->>Plug: HTTP request
    Plug->>Auth: Validar token/contexto
    Auth->>Resolver: Contexto autorizado
    Resolver->>Context: Ejecutar caso de uso
    Context->>DB: Changeset/transaccion
    Context->>Audit: Registrar accion sensible
    Context->>Telemetry: Emitir metricas
    Context-->>Resolver: Resultado dominio
    Resolver-->>Client: Respuesta estructurada
```

## 8.18 Contratos GraphQL principales

GraphQL actua como contrato principal para clientes web y moviles. Las operaciones se agrupan por dominios y se consumen desde `@zeny/api-client`, evitando queries sueltas en componentes. La siguiente tabla resume familias de operaciones y su finalidad:

| Familia | Operaciones representativas | Consumidor principal |
|---|---|---|
| Auth | registro, login, refresh, logout, currentUser | Web y apps moviles |
| Users | perfil, avatar, sesiones, preferencias | Cuenta de usuario y backoffice |
| Companies | crear compania, actualizar, managers, invitaciones | Dashboard y backoffice |
| Venues | crear, editar, listar venues | Gestores |
| Events | crear, publicar, archivar, listar, buscar | Web publica, dashboard, apps |
| TicketTypes | configurar precios, cantidad y ventanas de venta | Gestores |
| Orders | compra, estado de orden, historial | Comprador |
| Tickets | mis tickets, detalle, estado, cancelacion | Comprador y gestor |
| Admin | usuarios, companias, audit logs | Backoffice |

El uso de GraphQL no elimina la necesidad de criterios de seguridad. ZENY evita consultas ilimitadas mediante limites de profundidad y complejidad, usa paginacion cursor-based para listados y aplica Dataloader o consultas controladas para evitar N+1. La regla practica es que cada operacion debe tener propietario de dominio y caso de uso claro.

## 8.19 Contratos REST del scanner

El scanner no usa GraphQL como interfaz principal porque sus operaciones son muy concretas y deben ejecutarse con baja latencia. REST ofrece endpoints pequenos, faciles de cachear, depurar y versionar. Los contratos conceptuales son:

| Endpoint | Proposito | Seguridad |
|---|---|---|
| `POST /api/scanner/activate` | Activar dispositivo con token | Scanner token inicial, expiracion y auditoria |
| `POST /api/scanner/verify` | Validar QR online | Scanner token activo y evento autorizado |
| `POST /api/scanner/sync` | Sincronizar scans offline | Cola firmada/validada y resolucion first-scan-wins |
| `GET /api/scanner/cache/refresh` | Descargar o refrescar cache | Autorizacion por evento y dispositivo |

La separacion de estos endpoints ayuda a que un error en la web publica no afecte directamente a la puerta del evento. Tambien permite aplicar rate limits y auditoria especificos para escaneo, distintos de los usados en login o compra.

## 8.20 Idempotencia y consistencia

La idempotencia se aplica en operaciones donde repetir una peticion podria producir efectos duplicados. En ticketing, los ejemplos mas importantes son pagos, webhooks, compras y sincronizacion de escaneos. Si Stripe reenvia un webhook, el sistema no debe crear dos confirmaciones ni activar dos veces el mismo ticket. Si un dispositivo offline sincroniza dos veces la misma cola por mala conexion, el servidor debe reconocer escaneos ya procesados.

La consistencia se gestiona segun criticidad. Inventario, pago y validacion de tickets se resuelven con estados y transacciones. En cambio, indexacion de busqueda, correos y notificaciones son consistentes de forma eventual. Esta distincion mantiene el rendimiento sin sacrificar invariantes de negocio.

## 8.21 Diagrama de dominios backend

```mermaid
flowchart LR
    Auth[Auth<br/>JWT, OAuth, 2FA, sesiones]
    Accounts[Accounts<br/>usuarios, perfiles]
    Companies[Companies<br/>tenants, managers]
    Events[Events<br/>eventos, venues]
    Tickets[Tickets<br/>types, orders, tickets]
    Scanner[Scanner<br/>tokens, verify, sync]
    Payments[Payments<br/>Stripe/webhooks]
    Jobs[Jobs<br/>Oban workers]
    Audit[Audit<br/>logs inmutables]
    Obs[Observability<br/>metrics, tracing]

    Auth --> Accounts
    Accounts --> Companies
    Companies --> Events
    Events --> Tickets
    Tickets --> Payments
    Tickets --> Scanner
    Scanner --> Audit
    Payments --> Jobs
    Events --> Jobs
    Tickets --> Audit
    Auth --> Audit
    Jobs --> Obs
    Scanner --> Obs
    Payments --> Obs
```

Este diagrama muestra que el dominio de tickets no esta aislado. Depende de eventos, pagos, auditoria, scanner y jobs. Por eso la fase de ticketing se desarrollo al final, cuando las piezas base ya existian.

## 8.22 Integracion backend con la web

La aplicacion web (`apps/web`) es el cliente principal para navegadores. No se plantea como una simple pagina de marketing, sino como una superficie completa con tres zonas: marketplace publico, area autenticada de usuario/organizador y backoffice administrativo. La decision de unificar dashboard y backoffice en una sola aplicacion Next.js reduce despliegues, evita duplicar autenticacion y simplifica la gestion de permisos.

El backend se integra con la web principalmente mediante GraphQL. Las operaciones no deben vivir dispersas dentro de componentes React; se centralizan en `@zeny/api-client`, lo que permite tipar queries, mutations y fragmentos. Este enfoque ayuda a que los cambios del esquema se detecten durante el desarrollo y no como errores silenciosos en produccion.

```mermaid
sequenceDiagram
    participant Browser as Navegador
    participant Web as Next.js apps/web
    participant Client as @zeny/api-client
    participant API as Phoenix GraphQL
    participant Domain as Contextos ZENY
    participant DB as PostgreSQL

    Browser->>Web: Navega a evento / dashboard / backoffice
    Web->>Client: Ejecuta query o mutation tipada
    Client->>API: GraphQL con access token
    API->>API: Verifica JWT, rol y alcance
    API->>Domain: Caso de uso de dominio
    Domain->>DB: Transaccion / consulta
    DB-->>Domain: Resultado persistente
    Domain-->>API: DTO de dominio
    API-->>Client: Respuesta GraphQL
    Client-->>Web: Datos normalizados
    Web-->>Browser: UI actualizada
```

La autenticacion web usa tokens de vida corta y refresh tokens protegidos. La web no debe almacenar tokens sensibles en `localStorage`; el patron documentado usa cookies `httpOnly` para reducir exposicion ante XSS. En cada operacion protegida, el backend verifica el usuario actual y las reglas de autorizacion. La web puede ocultar botones o rutas, pero esa restriccion es ergonomica; la seguridad real esta en la API.

En el flujo de compra, la web solicita al backend la creacion de una orden. El backend reserva inventario, crea el objeto de pago con el proveedor correspondiente y devuelve al cliente solo la informacion necesaria para completar el pago. En Stripe, por ejemplo, el `client_secret` permite confirmar el pago desde el navegador sin exponer claves secretas del servidor (Stripe, s. f.). La confirmacion final no depende exclusivamente de la pantalla del usuario: el webhook firmado del proveedor es quien marca la orden como pagada y activa los tickets.

La zona `/backoffice/*` consume tambien GraphQL, pero con reglas adicionales. Las mutaciones privilegiadas exigen rol global (`SUPERADMIN` o soporte autorizado), generan auditoria y evitan devolver datos innecesarios. Esta separacion evita que el backoffice se convierta en un acceso directo a la base de datos; sigue siendo un cliente sometido a contratos y permisos.

## 8.23 Integracion backend con la app de usuario

La aplicacion `mobile-user` cubre el recorrido del comprador: registro, login, descubrimiento de eventos, detalle, compra, consulta de entradas y presentacion de QR dinamico. El backend mantiene la fuente de verdad; la app no decide si un ticket es valido, sino que muestra el estado emitido por el servidor y genera la representacion temporal necesaria para el escaneo.

La comunicacion se organiza en cuatro canales:

| Canal | Uso | Justificacion |
|---|---|---|
| GraphQL | Eventos, perfil, ordenes, tickets | Contrato comun con web y tipado compartido |
| HTTPS proveedor pago | Confirmacion de pago en SDK | El cliente confirma con el proveedor sin tocar claves secretas |
| SecureStore | Persistencia de tokens en dispositivo | Reduce exposicion frente a almacenamiento plano |
| Push notifications | Confirmaciones, recordatorios y avisos | Mejora experiencia sin exigir app abierta |

El flujo de compra movil replica el patron de la web: la app selecciona tipo de entrada y cantidad, el backend crea una orden pendiente y el proveedor de pago recibe la confirmacion desde el SDK movil. En Stripe, el diseño se adapta a Payment Sheet o Elements segun plataforma; el backend conserva el mismo contrato de orden, idempotencia y webhook.

El QR mostrado por la app no es un identificador estatico. La memoria tecnica de ZENY lo vincula al sistema TOTP: el ticket contiene material criptografico y la app presenta codigos con ventana temporal. Esto dificulta la reutilizacion de capturas de pantalla antiguas y permite que el scanner valide en online u offline con comportamiento equivalente.

Para OAuth, la app puede iniciar Google o Apple mediante `expo-auth-session` y enviar al backend el resultado del proveedor. La API valida identidad, crea o enlaza la cuenta y devuelve tokens ZENY. Esta distincion es clave: Google o Apple prueban identidad federada, pero el control de sesion, roles, tickets y empresas sigue perteneciendo a ZENY.

## 8.24 Integracion backend con la app manager y scanner

La aplicacion `mobile-manager` tiene responsabilidades distintas a la app del comprador. Su objetivo es operar eventos, revisar datos relevantes y escanear tickets en puerta. Por eso no depende solo de GraphQL: el scanner usa endpoints REST especializados, cache cifrada y comunicacion en tiempo real.

El primer paso operativo es activar un dispositivo de scanner. La API emite o valida un token de scanner con alcance limitado a un evento o conjunto de eventos. Ese token no equivale a una sesion de usuario completa. Esta separacion reduce el impacto si un dispositivo se pierde: se puede revocar el token sin bloquear toda la cuenta del gestor.

```mermaid
sequenceDiagram
    participant Manager as App manager
    participant API as Scanner REST
    participant Tickets as Zeny.Tickets
    participant Cache as Cache cifrada local
    participant Channel as Phoenix Channel

    Manager->>API: activate(scanner token)
    API->>Tickets: verificar token y alcance
    API-->>Manager: credenciales scanner + config evento
    Manager->>API: cache/refresh
    API-->>Manager: delta firmado/cifrado
    Manager->>Cache: guardar cache offline
    Manager->>Channel: subscribir scanner:event_id
    Channel-->>Manager: revocaciones y cambios en tiempo real
```

Durante el escaneo online, la app envia el payload del QR a `/api/scanner/verify`. El backend valida firma, ventana temporal, estado del ticket, evento asociado, scanner autorizado y duplicados. Si el ticket se acepta, registra `scan_log`, cambia estado si corresponde y publica un evento por Phoenix Channels para que otros dispositivos conozcan la validacion.

Durante el escaneo offline, la app valida contra una cache local cifrada. El servidor no esta disponible, por lo que el objetivo cambia: no se puede conocer el estado global absoluto, pero si se puede impedir validaciones obviamente invalidas y registrar una cola local. Al recuperar red, `/api/scanner/sync` envia los escaneos pendientes. El servidor resuelve conflictos con criterio de primer timestamp valido y conserva auditoria de intentos duplicados.

Esta arquitectura explica por que el scanner es el diferenciador tecnico del proyecto. Muchas plataformas de ticketing funcionan bien mientras hay red. ZENY intenta mantener la operativa del evento aunque falle la conectividad, sin abandonar trazabilidad ni control antifraude.

## 8.25 Integraciones externas de pago

El dominio de pagos se disena con un patron `PaymentProvider`. La idea es que el flujo de negocio de ZENY no dependa directamente de una clase concreta de Stripe, PayPal o Revolut. El caso de uso interno habla en terminos de crear intento de pago, capturar, consultar estado, reembolsar y procesar webhook. Cada proveedor traduce esas operaciones a su API.

| Operacion ZENY | Stripe | PayPal | Revolut Pay | Google Pay |
|---|---|---|---|---|
| Crear pago | PaymentIntent | Order v2 | Merchant order | Token de Google Pay procesado por PSP |
| Confirmar cliente | Stripe Elements / Payment Sheet | PayPal JS SDK / aprobacion | Revolut Pay SDK | Payment sheet de Google Pay |
| Confirmar servidor | Webhook firmado | Captura y webhook | Webhook de ciclo de vida | Backend envia token al procesador |
| Reconciliar | `payment_intent` / charge | order/capture id | order id / public id | id del PSP/gateway |
| Idempotencia | `order:<id>` | `PayPal-Request-Id` o clave interna | id interno de orden | orden ZENY + proveedor final |

### Stripe

Stripe es la integracion principal para el flujo implementado y probado en entorno de desarrollo. La API crea una orden pendiente, reserva inventario y solicita un PaymentIntent. Stripe recomienda asociar el PaymentIntent a la sesion de compra y usar claves de idempotencia para evitar duplicados (Stripe, s. f.). El cliente confirma el pago con el `client_secret`; despues, el webhook firmado `payment_intent.succeeded` o `payment_intent.payment_failed` determina el estado definitivo de la orden.

```mermaid
sequenceDiagram
    participant Client as Web / Mobile
    participant API as ZENY API
    participant DB as PostgreSQL
    participant Stripe as Stripe
    participant Worker as Oban webhook worker

    Client->>API: purchaseTickets(event, ticketType, qty)
    API->>DB: crear order pending + reservar stock
    API->>Stripe: create PaymentIntent(idempotency=order:id)
    Stripe-->>API: payment_intent + client_secret
    API-->>Client: orderId + client_secret
    Client->>Stripe: confirmar pago
    Stripe->>API: webhook firmado
    API->>Worker: encolar procesamiento idempotente
    Worker->>DB: paid + tickets active / failed + liberar stock
```

### PayPal SDK

La integracion con PayPal se plantea mediante Orders API v2. El frontend usa el SDK de PayPal para presentar el boton y obtener aprobacion del comprador. El backend crea la orden PayPal, calcula el importe desde datos propios y captura el pago cuando el usuario lo aprueba. PayPal documenta el uso de `/v2/checkout/orders` para crear ordenes y `/v2/checkout/orders/{ORDER-ID}/capture` para capturarlas (PayPal, s. f.). En ZENY, esa captura se mapearia a la orden interna y el webhook serviria para reconciliar estados tardios o reintentos.

### Revolut Pay

Revolut Pay encaja en el mismo patron: el backend crea una orden mediante Merchant API, el frontend inicializa el SDK con clave publica y token de orden, y el servidor escucha webhooks para confirmar el ciclo de vida. La documentacion de Revolut recomienda usar webhooks como mecanismo fiable para actualizar estado de orden, inventario y procesos criticos de backend (Revolut, s. f.). En ZENY, el adaptador `RevolutPayProvider` no deberia activar tickets desde un callback de cliente; solo un evento validado por servidor deberia cerrar la orden.

### Google Pay

Google Pay no debe modelarse como si fuera siempre un procesador de pagos independiente. En web, Google Pay devuelve un token de pago tras la seleccion del metodo por parte del usuario; el sitio envia ese token a su backend, y el backend lo procesa con un proveedor de servicios de pago compatible (Google for Developers, s. f.-a). Por tanto, en ZENY puede integrarse como metodo de pago sobre Stripe u otro PSP, manteniendo el mismo contrato de orden interna, webhook e idempotencia.

Esta precision evita una confusion comun: anadir un boton Google Pay no sustituye la reconciliacion de pagos. El backend sigue necesitando conocer que proveedor captura fondos, que identificador externo se guarda y que evento confirma la activacion de tickets.

## 8.26 OAuth y gestion de identidad federada

OAuth se usa para reducir friccion de registro y permitir inicio de sesion con proveedores de identidad. ZENY no delega su autorizacion en Google o Apple; solo delega la prueba inicial de identidad. Una vez validado el proveedor, la API crea o enlaza una cuenta local y emite tokens propios.

```mermaid
sequenceDiagram
    participant App as Web / Mobile
    participant Provider as Google / Apple
    participant API as ZENY Auth
    participant DB as PostgreSQL

    App->>Provider: iniciar OAuth / OIDC
    Provider-->>App: codigo o token de identidad
    App->>API: loginWithOAuth(provider, token)
    API->>Provider: validar token / claims
    Provider-->>API: identidad verificada
    API->>DB: buscar o enlazar usuario por email verificado
    API-->>App: access token + refresh token ZENY
```

Google documenta OAuth 2.0 como un flujo de credenciales, tokens de acceso y scopes, con diferencias segun sea web, movil o servidor (Google for Developers, s. f.-b). Apple, por su parte, proporciona Sign in with Apple para autenticar usuarios con su cuenta de Apple y permitir validacion desde servidor (Apple Inc., s. f.). En ZENY esto se traduce en dos adaptadores de identidad: uno para Google y otro para Apple, ambos convertidos a la misma sesion interna.

El enlace automatico por email solo es aceptable si el proveedor declara el email como verificado. Si no se valida este punto, un atacante podria intentar tomar una cuenta existente con un proveedor externo que no garantice propiedad del email. Por eso el backend debe comprobar issuer, audience, expiracion, firma y claims antes de emitir tokens.

## 8.27 FCM, Expo Push y notificaciones

Las notificaciones se integran como un canal asincrono, no como parte del flujo transaccional critico. Comprar una entrada debe funcionar aunque falle el envio de push; la notificacion mejora la experiencia, pero no debe decidir el estado de la orden. Firebase Cloud Messaging permite enviar mensajes a apps Android, iOS y web desde un entorno confiable como un servidor, y soporta mensajes de notificacion o de datos (Firebase, s. f.).

En ZENY, la app registra un token de dispositivo y preferencias del usuario. El backend almacena esos datos con alcance de cuenta y plataforma. Cuando ocurre un evento notificable, por ejemplo compra confirmada o recordatorio 24 horas antes del evento, Oban encola un job. El job consulta preferencias, construye payload y envia a Expo Push o FCM segun configuracion disponible.

```mermaid
flowchart LR
    Mobile[App movil] -->|register push token| API[ZENY API]
    API --> DB[(push tokens + preferences)]
    Event[Compra / recordatorio / cambio evento] --> Jobs[Oban notification worker]
    Jobs --> DB
    Jobs --> Push[Expo Push / FCM]
    Push --> Device[Dispositivo usuario]
```

El diseño contempla degradacion controlada: si no hay credenciales Firebase o Expo configuradas, la aplicacion no debe romper el login ni la compra. En modo demo esto permite presentar el flujo principal aunque las notificaciones esten deshabilitadas. En produccion, en cambio, habria que verificar permisos por plataforma, certificados iOS, configuracion Android, tokens caducados y reintentos.

## 8.28 Estado real de integraciones y limites

Para que la memoria sea evaluable y honesta, conviene separar lo implementado, lo preparado para demostracion y lo definido como arquitectura extensible.

| Area | Estado en el proyecto | Riesgo o limite |
|---|---|---|
| Stripe | Integracion principal de pagos con PaymentIntent, orden interna, idempotencia y webhook documentado | Requiere validacion end-to-end con claves de test reales y webhook publico antes de produccion |
| PayPal | Contrato previsto mediante `PaymentProvider`, Orders API y webhooks | Integracion completa con SDK y sandbox debe ejecutarse como linea futura si se exige demo real |
| Revolut Pay | Diseno compatible con Merchant API, orden y webhook | Necesita cuenta merchant, claves y entorno sandbox para certificacion |
| Google Pay | Diseñado como metodo de pago que entrega token al backend/PSP | No sustituye a Stripe/PSP; requiere configuracion en Google Pay & Wallet Console |
| OAuth Google/Apple | Backend preparado y flujo movil/web documentado | Cada cliente debe verificarse con credenciales reales, redirect URIs y politica de plataforma |
| FCM/Expo Push | Arquitectura de token, preferencias y jobs preparada | En demo puede estar deshabilitado sin romper flujo; produccion requiere credenciales y pruebas por plataforma |
| Scanner offline | Diferenciador central: cache cifrada, validacion local y sync | La seguridad final depende de pruebas de campo, reloj del dispositivo y gestion de revocaciones |

Esta tabla no contradice la ambicion del proyecto; la aterriza. ZENY no pretende presentar todos los proveedores externos como si estuvieran certificados comercialmente. Presenta un nucleo funcional, un diseño de adaptadores razonable y una ruta clara para completar integraciones en entornos sandbox o produccion.

# 9. Diseno de base de datos

## 9.1 Principios

La base de datos es PostgreSQL. Se selecciona por integridad transaccional, soporte de indices avanzados, JSONB, constraints y madurez. En un sistema de ticketing, la consistencia es mas importante que la comodidad: no puede venderse mas stock del disponible ni validarse dos veces la misma entrada sin registro de conflicto.

## 9.2 Dominios persistentes

| Dominio | Tablas principales |
|---|---|
| Identidad | `users`, `sessions`, `refresh_tokens`, `two_factor_auth` |
| Empresas | `companies`, `user_company_roles`, `invitations` |
| Eventos | `venues`, `events`, `event_categories` |
| Tickets | `ticket_types`, `orders`, `tickets`, `scanner_tokens`, `scan_logs` |
| Auditoria | `audit_logs` |
| Jobs | `oban_jobs` |

## 9.3 Diagrama entidad-relacion simplificado

```mermaid
erDiagram
    USERS ||--o{ USER_COMPANY_ROLES : has
    COMPANIES ||--o{ USER_COMPANY_ROLES : grants
    COMPANIES ||--o{ EVENTS : owns
    VENUES ||--o{ EVENTS : hosts
    EVENTS ||--o{ TICKET_TYPES : defines
    USERS ||--o{ ORDERS : places
    ORDERS ||--o{ TICKETS : contains
    TICKET_TYPES ||--o{ TICKETS : produces
    EVENTS ||--o{ SCANNER_TOKENS : authorizes
    TICKETS ||--o{ SCAN_LOGS : records
    SCANNER_TOKENS ||--o{ SCAN_LOGS : creates
    USERS ||--o{ AUDIT_LOGS : triggers

    USERS {
        uuid id PK
        string email
        string password_hash
        string role
        datetime inserted_at
    }
    COMPANIES {
        uuid id PK
        string name
        string slug
    }
    EVENTS {
        uuid id PK
        uuid company_id FK
        uuid venue_id FK
        string title
        string visibility
        datetime starts_at
    }
    TICKETS {
        uuid id PK
        uuid order_id FK
        uuid ticket_type_id FK
        string status
        string qr_hash
        datetime validated_at
    }
    SCAN_LOGS {
        uuid id PK
        uuid ticket_id FK
        uuid scanner_token_id FK
        string result
        datetime scanned_at
    }
```

## 9.4 Integridad y concurrencia

La compra de tickets requiere transacciones. Al reservar stock se bloquea la fila del tipo de entrada o se aplica una actualizacion atomica para evitar sobreventa. La confirmacion de pago cambia el estado de la orden y activa tickets. Si el webhook llega dos veces, la idempotencia impide duplicar la activacion.

## 9.5 Indices

Los indices se disenan segun consultas reales:

- Email unico para login.
- Slug unico para companias y eventos publicos.
- Indices compuestos por `company_id` y estado para dashboards.
- Indices por `event_id` en tickets y scan logs.
- Indices temporales para busquedas por fecha.
- Indices de hash en cache offline o validacion rapida.

# 10. Conexion con aplicaciones web y moviles

## 10.1 Web unificada

La web Next.js concentra marketplace publico, dashboard de usuario/gestor y backoffice. El backoffice vive bajo `/backoffice/*`, protegido por roles globales. Esta consolidacion elimina un despliegue separado y reduce duplicacion de autenticacion, traducciones y componentes.

## 10.2 App movil de consumidor

La app de consumidor permite registro, login, descubrimiento de eventos, compra, consulta de tickets y presentacion del QR dinamico. Consume GraphQL para datos y usa almacenamiento seguro para tokens. El QR rota cada 30 segundos para alinearse con el algoritmo TOTP.

## 10.3 App movil de gestor/escaner

La app de gestor gestiona eventos y ejecuta el modo escaner. En modo online llama al backend. En modo offline usa cache cifrada y SQLite para registrar escaneos pendientes. Al recuperar conexion, sincroniza con el servidor.

## 10.4 Cliente API compartido

`@zeny/api-client` evita duplicacion de queries y tipos. Cuando el schema cambia, se regeneran operaciones y los errores aparecen en compilacion, no en runtime. Esto mejora calidad y reduce divergencias entre clientes.

## 10.5 Flujo del comprador

El comprador entra por la web o por `mobile-user`. Su recorrido principal es:

1. Registrarse o iniciar sesion.
2. Buscar eventos por texto, fecha, categoria o visibilidad publica.
3. Consultar detalle de evento, recinto y tipos de entrada.
4. Comprar tickets mediante el flujo de pago.
5. Recibir confirmacion y consultar sus tickets.
6. Presentar un QR dinamico en el acceso.

Este flujo exige coherencia entre web, app movil y backend. El ticket no es un elemento visual aislado: se genera a partir de una orden pagada, contiene secreto TOTP, tiene estado y puede ser cancelado, usado o reembolsado.

## 10.6 Flujo del gestor

El gestor opera desde dashboard web o app `mobile-manager`. Sus tareas principales son:

1. Crear y editar compania.
2. Invitar managers.
3. Crear venues.
4. Crear eventos y definir su visibilidad.
5. Configurar tipos de entrada, precios, cantidades y ventanas de venta.
6. Activar scanner para un evento.
7. Consultar actividad y resolver incidencias.

La app manager concentra las funciones de puerta porque necesita camara, cache local, estado offline, sincronizacion y feedback rapido. La web se reserva para gestion mas amplia y tareas que se realizan mejor en pantalla grande.

## 10.7 Flujo de backoffice

El backoffice queda integrado en `apps/web` bajo `/backoffice/*`. Esta decision sustituyo la aplicacion administrativa separada por una arquitectura unificada. Las rutas de backoffice incluyen dashboard, usuarios, companias, eventos, auditoria y estados de salud. El acceso se protege mediante roles globales y un gate cliente, pero el backend mantiene la autorizacion real.

Esta unificacion resolvio un problema practico: mantener dos aplicaciones Next.js con autenticacion, traducciones, estilos, pipeline y despliegue duplicado aumentaba el coste del proyecto. Con una unica web, los administradores acceden desde la misma superficie de despliegue y las rutas administrativas siguen estando separadas logicamente.

## 10.8 Sincronizacion entre clientes

La sincronizacion se apoya en tres mecanismos:

- GraphQL para estado consultable y mutaciones de negocio.
- REST para acciones operativas de escaner y webhooks.
- Phoenix Channels para eventos en tiempo real, como revocaciones de tickets o tokens.

En la practica, esto permite que un cambio administrativo afecte a la operacion de puerta. Si se cancela una entrada o se revoca un scanner token, los dispositivos online reciben el evento por canal y actualizan su estado local. Los dispositivos offline lo reciben al sincronizar o refrescar cache.

# 11. Seguridad, privacidad y antifraude

## 11.1 Autenticacion

ZENY usa JWT RS256 con access tokens de vida corta y refresh tokens rotables. En web, los tokens sensibles se manejan mediante cookies httpOnly; en movil se usa almacenamiento seguro. Las contrasenas se almacenan con bcrypt y coste minimo 12.

## 11.2 Autorizacion

El modelo combina roles globales y roles por compania. Un usuario puede ser `USER`, `SUPPORT` o `SUPERADMIN` globalmente, y a la vez `COMPANY_ADMIN` o `MANAGER` dentro de una compania. Las mutaciones con alcance empresarial verifican membresia antes de ejecutar acciones.

## 11.3 Auditoria

Las acciones sensibles se registran: cambios de rol, bloqueos, operaciones de backoffice, escaneos, revocaciones y eventos de seguridad. La auditoria permite reconstruir decisiones y detectar abuso.

## 11.4 OWASP

El proyecto aplica medidas frente al OWASP Top 10 (Open Web Application Security Project, 2021):

| Riesgo | Mitigacion |
|---|---|
| Broken access control | RBAC, middleware Absinthe, comprobacion de compania |
| Cryptographic failures | RS256, bcrypt, AES-256-GCM, TLS en produccion |
| Injection | Ecto queries parametrizadas, changesets, sanitizacion |
| Security misconfiguration | Headers, ForceSSL, introspeccion GraphQL restringida |
| Vulnerable components | Dependabot, auditorias, CI |
| Identification failures | 2FA, lockout, refresh rotation |
| SSRF/logging issues | Validadores de URL y sanitizacion de logs |

# 12. Sistema de tickets TOTP y validacion offline

## 12.1 Generacion del ticket

Cada ticket activo tiene un secreto asociado. El cliente genera un codigo TOTP temporal y lo incluye en un QR junto con metadatos necesarios para que el escaner identifique el ticket. El secreto no debe viajar en el QR.

## 12.2 Validacion online

En online, el backend verifica:

1. Autenticidad del scanner token.
2. Existencia del ticket.
3. Estado del ticket.
4. Correspondencia del codigo TOTP.
5. Pertenencia al evento.
6. Duplicidad de uso.
7. Registro de scan log.

## 12.3 Validacion offline

Antes del evento, el escaner descarga una cache cifrada con informacion verificable. Durante el evento:

1. Lee el QR.
2. Calcula la ventana TOTP esperada.
3. Busca el hash en la cache local.
4. Comprueba si el ticket ya se uso en ese dispositivo.
5. Muestra resultado.
6. Guarda scan log local.
7. Sincroniza cuando vuelve la red.

```mermaid
flowchart LR
    A[Activar escaner] --> B[Descargar cache cifrada]
    B --> C[Desconectar red]
    C --> D[Escanear QR]
    D --> E{Hash/TOTP valido?}
    E -->|Si| F{Ya usado localmente?}
    F -->|No| G[Marcar valido y guardar scan log]
    F -->|Si| H[Mostrar duplicado]
    E -->|No| I[Mostrar invalido/no cache]
    G --> J[Sincronizar al recuperar conexion]
    H --> J
    I --> J
```

## 12.4 Conflictos

El conflicto principal aparece cuando dos escaneres offline validan el mismo ticket. La politica first-scan-wins se basa en timestamp y auditoria: el primer escaneo aceptado queda como valido; los demas se registran como conflicto. Esta decision es simple, explicable y compatible con operaciones reales.

## 12.5 Estructura interna del paquete TOTP

El paquete `packages/totp` concentra funciones criptograficas y utilidades compartidas para no duplicar la logica entre backend y aplicaciones moviles. Conceptualmente se divide en cuatro responsabilidades:

| Responsabilidad | Funcion dentro del sistema |
|---|---|
| Generacion TOTP | Crear codigos temporales a partir de secreto y tiempo |
| Verificacion TOTP | Comprobar codigo recibido con tolerancia de ventana |
| Cache offline | Mantener hashes de tickets disponibles para evento |
| Cola de scans | Registrar intentos offline, deduplicar y sincronizar |

La razon para aislar este paquete es que el algoritmo no pertenece a una pantalla concreta. Lo consume el QR del usuario, el scanner de manager y la validacion del sistema. Si cada aplicacion implementara su version, seria facil introducir diferencias de ventana temporal, codificacion o payload.

## 12.6 Payload del QR dinamico

El QR dinamico no debe contener datos personales ni secretos en claro. La estructura conceptual del payload incluye version, identificador de ticket, codigo temporal y una pista de dispositivo o contexto. La version permite evolucionar el formato sin romper scanners antiguos; el identificador permite localizar ticket; el codigo temporal impide que una captura antigua siga siendo valida.

El diseño evita incluir informacion innecesaria como nombre, email o precio. En puerta, el scanner necesita decidir si una entrada es valida, no conocer todos los datos del comprador. Esta minimizacion reduce impacto si alguien visualiza el QR o intercepta una lectura.

## 12.7 Ventanas temporales y reloj del dispositivo

TOTP depende del tiempo. Si el reloj del dispositivo del usuario o del scanner esta muy desajustado, pueden aparecer falsos negativos. Para reducir este problema, el scanner puede aceptar una ventana pequena alrededor del intervalo actual, por ejemplo el paso anterior y el siguiente. Esta tolerancia no debe ser amplia: cuanto mayor sea la ventana, mas tiempo permanece util una captura.

En un evento real se recomienda:

- Revisar hora automatica del dispositivo.
- Evitar dispositivos con reloj manual incorrecto.
- Probar un ticket antes de abrir puertas.
- Registrar falsos negativos para analizarlos despues.

## 12.8 Cache offline cifrada

La cache offline contiene informacion suficiente para validar entradas sin llamar al servidor. Por ello se trata como material sensible. El diseño exige cifrado AES-256-GCM en almacenamiento seguro del dispositivo y descarga restringida a scanners autorizados. Un dispositivo no debe descargar caches de eventos que no gestiona.

La cache no convierte al scanner en servidor completo. Su funcion es responder a una pregunta limitada: si un QR corresponde a un ticket valido para ese evento y si localmente no ha sido usado ya. Las decisiones definitivas se consolidan en servidor al sincronizar.

## 12.9 Sincronizacion posterior

Al recuperar conectividad, la app envia los scans pendientes. Cada registro debe incluir identificador del ticket, timestamp, scanner, resultado local y datos suficientes para deduplicar. El servidor aplica la regla first-scan-wins y conserva los conflictos. Este punto es importante: ocultar conflictos haria que el sistema pareciera mas limpio, pero seria menos auditable.

```mermaid
sequenceDiagram
    participant Scanner as Scanner offline
    participant Queue as Cola local
    participant API as API
    participant DB as PostgreSQL
    participant Audit as Auditoria

    Scanner->>Queue: Guardar scan pendiente
    Scanner->>API: syncScans(pendientes)
    API->>DB: Buscar estado oficial
    alt primer scan valido
        API->>DB: Marcar ticket usado
        API->>Audit: Registrar validacion
        API-->>Scanner: synced valid
    else ticket ya usado
        API->>Audit: Registrar conflicto
        API-->>Scanner: synced conflict
    end
    Scanner->>Queue: Marcar como sincronizado
```

## 12.10 Revocacion en tiempo real

La revocacion permite invalidar entradas o tokens de scanner. Cuando el dispositivo esta online, Phoenix Channels propaga el evento al canal del evento. Cuando esta offline, la revocacion se aplica en el siguiente refresco o sincronizacion. Esta diferencia debe explicarse claramente: el modo offline garantiza continuidad, pero no puede recibir informacion nueva mientras no tenga red.

Por ello, la operativa recomendada antes del evento es descargar cache lo mas tarde posible dentro de un margen razonable. Asi se reduce la posibilidad de trabajar con informacion obsoleta. Durante el evento, los dispositivos que mantengan conexion reciben cambios mas rapido que los que operen completamente offline.

# 13. Pruebas, calidad y verificacion

## 13.1 Estrategia

El proyecto combina:

- Tests unitarios para funciones puras y contextos.
- Tests de integracion GraphQL full-stack.
- Property-based tests para invariantes criptograficas y estados.
- Tests E2E para flujos web.
- Typecheck y lint para clientes.
- Validacion de configuracion Docker.

## 13.2 Property-based testing

Las rutas criticas no se validan solo con ejemplos. La generacion TOTP, rotacion, payload QR, sincronizacion y validaciones se prueban con entradas generadas. Esto permite descubrir casos que una lista manual de tests no contemplaria.

## 13.3 Gates finales

Los gates finales ejecutados en el cierre del proyecto incluyen typecheck de todos los proyectos TypeScript, lint de frontend, validacion de compose local/NAS/EC2 y busquedas de referencias legacy. Esto reduce el riesgo de entregar documentacion que no corresponda al estado real del repositorio.

## 13.4 Evidencias de calidad recogidas

El contexto del proyecto recoge evidencias de pruebas y verificaciones realizadas durante el desarrollo. Entre ellas destacan:

- Backend con mas de mil pruebas entre unitarias, integracion y property-based tests.
- Tests de integracion GraphQL atravesando el stack HTTP completo.
- Credo estricto limpio en fases backend.
- Typecheck y lint limpios tras la migracion del backoffice a la web unificada.
- Pruebas de stores moviles para autenticacion, compra y scanner.
- Property tests del scanner sobre TOTP, cache, colas y resolucion de conflictos.
- E2E historicos de web/backoffice antes de la unificacion y necesidad de repetirlos en la web unificada antes de entrega final.

No todas las evidencias tienen el mismo valor. Una prueba unitaria comprueba una funcion; una prueba de integracion descubre errores entre capas; una prueba E2E valida un flujo de usuario; una prueba property-based comprueba invariantes con multiples datos. Para un TFG de esta complejidad, la combinacion de niveles es mas importante que un unico porcentaje global.

## 13.5 Matriz de pruebas por riesgo

| Riesgo | Tipo de prueba | Evidencia esperada |
|---|---|---|
| Login inseguro | Unit/integration | Tokens emitidos, expiracion, refresh, lockout |
| Permisos multi-tenant | Integration | Manager no accede a compania ajena |
| Doble venta | Unit/integration | Transaccion con bloqueo y decremento atomico |
| Webhook duplicado | Unit/integration | Idempotencia conserva estado correcto |
| QR copiado | Property/unit | TOTP expira y solo tolera ventana definida |
| Red caida en puerta | Manual/integration | Escaner offline valida y encola scans |
| Reconexion | Integration/property | Sync aplica first-scan-wins |
| UI administrativa | E2E/manual | `/backoffice/*` protegido y navegable |
| Accesibilidad | Manual/test | Labels, estados, areas tactiles y contraste |

## 13.6 Limitaciones de verificacion

Aunque el proyecto esta planteado para objetivos de rendimiento ambiciosos, algunas mediciones deben distinguirse de la implementacion. La arquitectura incluye mecanismos para baja latencia y escalabilidad, pero las cifras de produccion solo pueden confirmarse con pruebas de carga completas sobre infraestructura equivalente a produccion. En la memoria se consideran como objetivos tecnicos y no como resultados certificados si no existe una ejecucion reproducible de load testing adjunta.

# 14. Resultados

## 14.1 Resultados funcionales

| Resultado | Estado |
|---|---|
| Backend API completo | Alcanzado |
| Autenticacion y RBAC | Alcanzado |
| Gestion de companias y eventos | Alcanzado |
| Busqueda con Meilisearch | Alcanzado |
| Ticket lifecycle | Alcanzado |
| Scanner online/offline | Alcanzado |
| Phoenix Channels para revocacion | Alcanzado |
| Web unificada con backoffice | Alcanzado |
| Apps moviles consumidor y gestor | Alcanzado |
| Despliegue local/NAS documentado | Alcanzado |

## 14.2 Resultados tecnicos

El proyecto demuestra una arquitectura moderna y coherente: backend funcional, clientes tipados, dominio persistente, seguridad, observabilidad y operaciones. Las decisiones tecnologicas estan alineadas con los requisitos: concurrencia para picos, transacciones para tickets, cache para latencia, busqueda especializada para eventos y offline-first para escaner.

## 14.3 Trazabilidad de requisitos principales

| Grupo de requisitos | Resultado implementado o documentado |
|---|---|
| Registro, login y sesiones | Auth con JWT RS256, refresh tokens, sesiones y revocacion |
| Seguridad de cuenta | 2FA TOTP, OTP telefonico, bloqueo, OAuth y reset password |
| RBAC | Roles globales y roles por compania |
| Gestion de usuario | Perfil, avatar, preferencias, sesiones, exportacion y borrado |
| Companias | CRUD, invitaciones, managers y logo |
| Eventos y venues | CRUD, visibilidad, busqueda y filtros |
| GraphQL | Schema Absinthe, resolvers, errores y paginacion |
| REST operativo | Scanner, activacion, verificacion, sync y webhooks |
| Pagos | Compra con proveedor y webhooks idempotentes |
| Ticketing | Tipos de entrada, ordenes, tickets, estados y QR |
| Scanner | Online/offline, TOTP, cache cifrada, scan logs y revocacion |
| Observabilidad | Logs, metricas, trazas, Sentry, health checks |
| Despliegue | Docker Compose, NAS documentado, K8s/Terraform como referencia |
| Internacionalizacion | Espanol/ingles en varias superficies |
| Documentacion | Setup, arquitectura, despliegue, troubleshooting y TFG |

## 14.4 Resultado de arquitectura final

El cambio arquitectonico mas visible en la fase final fue la eliminacion del backoffice como aplicacion independiente. La plataforma queda con una API, una web unificada y dos apps moviles. Este resultado reduce puertos, pipelines, reglas de despliegue y documentacion duplicada. Para el usuario final no se pierde funcionalidad: el backoffice existe, pero esta en `/backoffice/*`.

El segundo resultado clave es el scanner offline. No es solo una pantalla de camara; es un subsistema formado por tokens de activacion, cache cifrada, QR dinamico, validacion local, logs, cola de sincronizacion, resolucion de conflictos y canales de revocacion. Esta pieza justifica el caracter diferenciador del proyecto.

## 14.5 Resultado academico

Desde el punto de vista academico, el proyecto produce:

- Memoria tecnica con estructura formal.
- Manual de usuario y operacion.
- Anexos integrados en la memoria con notas tecnicas y recomendaciones de exportacion.
- Codigo organizado como monorepo.
- Evidencias de pruebas y planificacion.
- Explicacion de dificultades reales y decisiones de arquitectura.

La memoria no sustituye al repositorio. Resume, interpreta y justifica el trabajo, que es precisamente la funcion esperada de un TFG.

# 15. Problemas encontrados y soluciones aplicadas

## 15.1 Windows/WSL

El desarrollo backend en Windows presenta dificultades con Elixir, dependencias nativas y red. La solucion fue ejecutar comandos `mix` mediante `bash run_in_api.sh`, aislar el entorno WSL y documentar gotchas como recompilacion de `bcrypt_elixir`, port forwarding y diferencias de rutas.

## 15.2 Cambios de dependencias

El proyecto paso por migraciones de Phoenix, Absinthe, Oban, Apollo Client, Next.js, React Native y Expo. Estas migraciones rompieron imports, presets de tests, cookies async y APIs de filesystem. La solucion fue actualizar wrappers, documentar convenciones y reforzar typecheck/lint.

## 15.3 Unificacion del backoffice

Inicialmente el backoffice era una app separada. Se migro a `apps/web` bajo `/backoffice/*` para reducir despliegues, compartir autenticacion y eliminar duplicidad. Esto exigio revisar rutas, i18n, workflows, Docker, Kubernetes, Playwright y documentacion.

## 15.4 Escaner offline

El reto conceptual fue validar tickets sin servidor sin comprometer seguridad. La solucion combina cache cifrada, TOTP temporal, registro local y sincronizacion diferida. No se pretende que offline elimine todos los riesgos, sino que mantenga operacion y trazabilidad incluso sin red.

## 15.5 Migracion del backoffice

El proyecto empezo con una arquitectura que contemplaba web publica y backoffice como aplicaciones separadas. Esta separacion era comprensible al inicio, pero en la fase final generaba duplicacion: dos despliegues, dos superficies de autenticacion, traducciones separadas, estilos repetidos, pipelines adicionales y documentacion mas dificil de mantener. La solucion fue migrar el backoffice a `apps/web` bajo `/backoffice/*`.

La migracion obligo a resolver rutas, layouts, traducciones, guards de autenticacion, estado de sesion y referencias de infraestructura. El resultado fue una plataforma mas simple de operar y mas facil de explicar en defensa.

## 15.6 Dependencias modernas

La actualizacion de dependencias introdujo cambios no triviales: Apollo Client 4 cambio rutas de importacion, Next.js 16 introdujo APIs asincronas en cookies y proxy, Expo y React Native modificaron configuraciones de pruebas y paquetes ESM como `@noble/ciphers` exigieron ajustes en Jest. Estos problemas son habituales en proyectos reales y no se resuelven solo leyendo documentacion: requieren aislar error, actualizar imports, revisar configuracion y ejecutar gates.

## 15.7 Estandarizacion de comandos y herramientas

El proyecto combina herramientas de Windows, WSL, Docker, Elixir, Node, Nx, Expo y GitHub Actions. Para reducir errores se estandarizaron comandos: backend mediante `bash run_in_api.sh`, tareas frontend mediante `pnpm exec nx`, infraestructura mediante Docker Compose y verificaciones con targets declarados. Esta disciplina evita que cada desarrollador ejecute comandos distintos y obtenga resultados diferentes.

## 15.8 Paginacion y duplicados

Durante la fase de backoffice se detectaron problemas de paginacion cursor-based en usuarios, companias y tickets. Si una consulta no ordena de forma determinista, el cliente puede recibir elementos duplicados o saltarse registros al usar "cargar mas". La correccion consistio en ordenar estrictamente por clave primaria y mantener cursores opacos coherentes. Este ejemplo demuestra por que la paginacion no es un detalle visual, sino parte del contrato de datos.

## 15.9 Salud, CORS y redes locales

Los entornos WSL2 y navegador pueden introducir latencias o restricciones CORS que no aparecen en pruebas unitarias. Se ajustaron cabeceras de health check y timeouts de paneles para evitar falsos negativos en dashboards. La leccion fue clara: una demo necesita tolerar el entorno real de ejecucion, no solo el ideal.

## 15.10 ForceSSL y tests

La seguridad de transporte es necesaria en produccion, pero puede romper pruebas si se activa sin distinguir entorno. El ajuste de ForceSSL permitio mantener seguridad sin generar fallos artificiales en test. Esta clase de problema ilustra el equilibrio entre configuracion segura y experiencia de desarrollo reproducible.

## 15.11 Documentacion desactualizada

La fase final evidencio un riesgo comun: la documentacion puede quedar por detras del codigo. Tras la unificacion del backoffice, varios documentos historicos seguian reflejando la arquitectura anterior. Para la entrega academica se opto por crear documentos nuevos en `.tfg`, basados en las fuentes reales (`STACK`, `CONTEXT`, `ROADMAP`, `.kiro`) y sin borrar los documentos existentes. Asi se preserva el historial del proyecto y se entrega una memoria coherente con el estado final.

# 16. Sostenibilidad, empleabilidad y criterios transversales

## 16.1 Sostenibilidad

El proyecto contempla despliegue NAS para reducir costes cloud en la demo y reutilizar hardware existente. Docker permite ejecutar servicios con limites de CPU/memoria, evitando maquinas virtuales completas. El modo offline reduce dependencia de red durante validacion y Redis/Meilisearch evitan cargas innecesarias sobre PostgreSQL.

## 16.2 Empleabilidad

ZENY evidencia competencias transferibles: backend Elixir/Phoenix, GraphQL, PostgreSQL, React Native, Next.js, DevOps, seguridad, testing, documentacion y arquitectura. El proyecto puede incorporarse al CV tecnico como una plataforma full-stack multiplataforma con foco en seguridad y sistemas distribuidos.

## 16.3 Correspondencia con criterios transversales

| Modulo | Evidencia |
|---|---|
| Lenguajes de marcas | Markdown, YAML, JSON, GraphQL SDL |
| Sistemas informaticos | Docker, WSL, NAS, Linux, despliegue |
| Bases de datos | PostgreSQL, Ecto, migraciones, indices |
| Programacion | Contextos Elixir, React, TypeScript, stores |
| Entornos | Git, Nx, CI/CD, conventional commits |
| Digitalizacion | Repositorio, documentacion, automatizacion |
| Sostenibilidad | NAS, contenedores, eficiencia |
| Movil | Expo, React Native, scanner |
| Acceso a datos | ORM Ecto, SQL parametrizado |
| Interfaces | Web, backoffice, apps moviles |
| Servicios y procesos | Phoenix, Oban, Channels, Webhooks |
| Proyecto intermodular | Memoria, defensa, manuales |

## 16.4 Viabilidad empresarial

ZENY tiene un modelo SaaS orientado a organizadores de eventos. Las fuentes de ingresos posibles son:

- Comision por entrada vendida.
- Plan mensual para organizadores con volumen alto.
- Servicios premium de analitica, soporte o marca blanca.
- Tarifas por integraciones avanzadas con proveedores de pago o CRM.

El coste principal inicial es desarrollo y mantenimiento. El coste variable depende de infraestructura, almacenamiento, emails/SMS, pasarela de pago y soporte. La arquitectura permite comenzar con despliegue contenido y escalar componentes segun demanda: API, base de datos, Redis, buscador y colas pueden dimensionarse de forma independiente.

## 16.5 Impacto en sostenibilidad

La digitalizacion de entradas reduce papel, colas de impresion, transporte de material fisico y procesos manuales. No obstante, el software tambien consume recursos: servidores, dispositivos, redes y almacenamiento. Por eso la sostenibilidad no se plantea como marketing, sino como equilibrio entre reduccion de procesos fisicos y uso responsable de infraestructura. Las medidas mas relevantes son:

- Evitar duplicacion de aplicaciones innecesarias.
- Usar caches y colas para reducir trabajo repetido.
- Dimensionar servicios segun demanda real.
- Eliminar logs sensibles o excesivos.
- Mantener imagenes optimizadas y procesadas.

## 16.6 Empleabilidad y competencias profesionales

El proyecto demuestra competencias transferibles a entornos profesionales:

- Diseno de APIs GraphQL y REST.
- Modelado relacional con PostgreSQL.
- Seguridad aplicada: JWT, cookies, CSRF, rate limits, audit logs.
- Desarrollo web con Next.js y TypeScript.
- Desarrollo movil con Expo y React Native.
- Arquitectura monorepo y paquetes compartidos.
- Pruebas unitarias, integracion, E2E y property-based.
- Observabilidad con metricas, trazas y logs.
- Despliegue local, NAS y referencia cloud.
- Redaccion tecnica y defensa de decisiones.

Estas competencias son mas valiosas que una lista de pantallas porque demuestran capacidad para construir, mantener y explicar un sistema completo.

# 17. Conclusiones

## 17.1 Grado de consecucion de objetivos

Los objetivos principales se han alcanzado. El sistema integra backend, web, moviles, ticketing, escaner, seguridad y despliegue. La parte mas relevante tecnicamente es el backend: no solo expone datos, sino que coordina transacciones, seguridad, auditoria, eventos en tiempo real, jobs, cache y validacion antifraude.

## 17.2 Aprendizaje obtenido

El proyecto demuestra que una aplicacion multiplataforma real no consiste en sumar pantallas. La dificultad esta en el contrato entre capas: que el modelo de datos soporte el negocio, que el backend proteja invariantes, que los clientes consuman datos tipados y que las operaciones sean observables. Tambien se ha aprendido la importancia de documentar problemas reales: WSL, dependencias, migraciones, N+1, timeouts, tokens y offline sync.

## 17.3 Limitaciones

Las principales limitaciones son:

- La demo se orienta a entorno local/NAS, no a produccion cloud real.
- Los load tests existen pero requieren ejecucion contra un entorno dedicado para obtener metricas definitivas.
- Algunas integraciones externas, como pagos reales y OAuth completo en todos los clientes, dependen de credenciales productivas.
- Las capturas finales y el PDF deben generarse manualmente antes de entregar.

## 17.4 Futuras lineas de trabajo

1. Marketplace fan-to-fan con transferencia segura de tickets.
2. Panel avanzado de analitica para organizadores.
3. Load testing real con k6 y datos de p99.
4. Hardening final de produccion con rotacion de secretos real.
5. Integracion con NFC o Wallets moviles.
6. Sistema de reventa con limites anti-scalping.
7. Exportacion automatizada de informes post-evento.

# 18. Bibliografia

Absinthe GraphQL. (s. f.). *Absinthe documentation*. Recuperado el 25 de mayo de 2026, de https://hexdocs.pm/absinthe/

Apollo GraphQL. (s. f.). *Apollo Client documentation*. Recuperado el 25 de mayo de 2026, de https://www.apollographql.com/docs/react/

Apple Inc. (s. f.). *Sign in with Apple*. Recuperado el 25 de mayo de 2026, de https://developer.apple.com/documentation/SigninwithApple

Docker, Inc. (s. f.). *Docker documentation*. Recuperado el 25 de mayo de 2026, de https://docs.docker.com/

Elixir. (s. f.). *The Elixir programming language*. Recuperado el 25 de mayo de 2026, de https://elixir-lang.org/

Erlang Ecosystem Foundation. (s. f.). *Erlang/OTP documentation*. Recuperado el 25 de mayo de 2026, de https://www.erlang.org/docs

Expo. (s. f.). *Expo documentation*. Recuperado el 25 de mayo de 2026, de https://docs.expo.dev/

Firebase. (s. f.). *Firebase Cloud Messaging*. Recuperado el 25 de mayo de 2026, de https://firebase.google.com/docs/cloud-messaging

Gamma, E., Helm, R., Johnson, R., & Vlissides, J. (1994). *Design patterns: Elements of reusable object-oriented software*. Addison-Wesley.

Google for Developers. (s. f.-a). *Overview: Google Pay API*. Recuperado el 25 de mayo de 2026, de https://developers.google.com/pay/api/web/overview

Google for Developers. (s. f.-b). *Using OAuth 2.0 to access Google APIs*. Recuperado el 25 de mayo de 2026, de https://developers.google.com/identity/protocols/oauth2

GraphQL Foundation. (s. f.). *GraphQL documentation*. Recuperado el 25 de mayo de 2026, de https://graphql.org/learn/

Kubernetes. (s. f.). *Kubernetes documentation*. Recuperado el 25 de mayo de 2026, de https://kubernetes.io/docs/

Martin, R. C. (2017). *Clean architecture: A craftsman's guide to software structure and design*. Prentice Hall.

M'Raihi, D., Bellare, M., Hoornaert, F., Naccache, D., & Ranen, O. (2005). *HOTP: An HMAC-based one-time password algorithm* (RFC 4226). Internet Engineering Task Force. https://www.rfc-editor.org/rfc/rfc4226

M'Raihi, D., Machani, S., Pei, M., & Rydell, J. (2011). *TOTP: Time-based one-time password algorithm* (RFC 6238). Internet Engineering Task Force. https://www.rfc-editor.org/rfc/rfc6238

Meilisearch. (s. f.). *Meilisearch documentation*. Recuperado el 25 de mayo de 2026, de https://www.meilisearch.com/docs

Open Web Application Security Project. (2021). *OWASP Top 10: The ten most critical web application security risks*. https://owasp.org/Top10/

Next.js. (s. f.). *Next.js documentation*. Recuperado el 25 de mayo de 2026, de https://nextjs.org/docs

Nx. (s. f.). *Nx documentation*. Recuperado el 25 de mayo de 2026, de https://nx.dev/docs

Oban. (s. f.). *Oban documentation*. Recuperado el 25 de mayo de 2026, de https://hexdocs.pm/oban/

PayPal. (s. f.). *Orders API v2*. Recuperado el 25 de mayo de 2026, de https://developer.paypal.com/docs/api/orders/v2/

Phoenix Framework. (s. f.). *Phoenix framework documentation*. Recuperado el 25 de mayo de 2026, de https://hexdocs.pm/phoenix/

PostgreSQL Global Development Group. (s. f.). *PostgreSQL documentation*. Recuperado el 25 de mayo de 2026, de https://www.postgresql.org/docs/

React Native. (s. f.). *React Native documentation*. Recuperado el 25 de mayo de 2026, de https://reactnative.dev/docs/

Redis. (s. f.). *Redis documentation*. Recuperado el 25 de mayo de 2026, de https://redis.io/docs/

Revolut. (s. f.). *Accept online payments with Revolut Pay on web*. Recuperado el 25 de mayo de 2026, de https://developer.revolut.com/docs/guides/accept-payments/online-payments/revolut-pay/web

Stripe. (s. f.). *The Payment Intents API*. Recuperado el 25 de mayo de 2026, de https://docs.stripe.com/payments/payment-intents

Terraform. (s. f.). *Terraform documentation*. Recuperado el 25 de mayo de 2026, de https://developer.hashicorp.com/terraform/docs

# 19. Anexos

## Anexo A. Entregables de la carpeta `.tfg`

| Entregable | Archivo |
|---|---|
| Memoria principal | `.tfg/Memoria_TFG_ZENY_APA.md` |
| Manual de usuario | `.tfg/Manual_Usuario_ZENY.md` |
| Respaldo de anexos tecnicos | `.tfg/Anexos_Tecnicos_ZENY.md` |
| Checklist de entrega | `.tfg/README_ENTREGA_TFG.md` |
| Bases oficiales | `.tfg/bases/` |

## Anexo B. Recomendacion de exportacion

El PDF final debe generarse con indice automatico y numeracion de paginas. Si se usa Pandoc, una configuracion orientativa seria:

```bash
pandoc .tfg/Memoria_TFG_ZENY_APA.md -o .tfg/pdf/Memoria_TFG_ZENY.pdf --toc -V mainfont="Arial" -V fontsize=11pt -V linestretch=1.5 -V geometry:top=2.5cm -V geometry:bottom=2.5cm -V geometry:right=2.5cm -V geometry:left=3cm
```

## Anexo C. Nota sobre codigo fuente

La memoria evita reproducir codigo completo para cumplir el principio de que el documento no debe convertirse en un repositorio de codigo. Los nombres de modulos, endpoints y tablas se incluyen porque aportan trazabilidad tecnica. El codigo completo permanece en el repositorio del proyecto.

## Anexo D. Anexos tecnicos integrados

Este anexo resume el contenido tecnico que antes estaba separado en un documento independiente. Se mantiene tambien un archivo de respaldo en `.tfg/Anexos_Tecnicos_ZENY.md`, pero la informacion esencial queda integrada aqui para que la memoria no dependa de un documento externo.

### D.1 Mapa de contratos

| Contrato | Consumidores | Responsable backend |
|---|---|---|
| GraphQL auth | Web, mobile-user, mobile-manager | `Zeny.Auth`, resolvers de autenticacion |
| GraphQL eventos | Web publica, dashboards, apps | `Zeny.Events`, `Zeny.Search` |
| GraphQL companias | Dashboard, backoffice, manager | `Zeny.Companies`, RBAC por compania |
| GraphQL tickets | Comprador, gestor, backoffice | `Zeny.Tickets`, `Zeny.Orders` |
| REST scanner | mobile-manager | `ScannerController`, `Zeny.Tickets` |
| REST webhooks | Stripe y proveedores futuros | `WebhookController`, Oban workers |
| Channels | Scanner online y revocaciones | `scanner:event_id` |

### D.2 Checklist tecnico de demo

1. Levantar servicios locales: PostgreSQL, Redis, Meilisearch, Mailhog y API.
2. Cargar datos demo: usuarios, empresa, evento, ticket types y scanner token.
3. Verificar web publica: busqueda, detalle de evento y flujo de compra en modo test.
4. Verificar backoffice: acceso restringido, usuarios, empresas y auditoria.
5. Verificar app comprador: login, tickets, QR dinamico y perfil.
6. Verificar app manager: activacion scanner, validacion online, cache offline y sincronizacion.
7. Simular revocacion: comprobar propagacion por canal en dispositivos conectados.
8. Documentar cualquier integracion externa deshabilitada por falta de credenciales reales.

### D.3 Preguntas esperables en defensa

| Pregunta | Respuesta tecnica resumida |
|---|---|
| Por que Elixir/Phoenix | Concurrencia, supervision, Channels y buen ajuste a validacion en tiempo real |
| Por que GraphQL | Diferentes clientes consumen vistas distintas del mismo dominio |
| Por que REST en scanner | Operaciones pequenas, firmables, versionables y de baja latencia |
| Como se evita doble escaneo | Estados de ticket, transacciones, scan logs y resolucion first-scan-wins |
| Que pasa sin internet | El scanner usa cache local cifrada y sincroniza cuando vuelve la red |
| Como se integran pagos | Orden interna, adaptador `PaymentProvider`, proveedor externo y webhook firmado |
| Como se protege el backoffice | Rol global, autorizacion en backend, auditoria y no exposicion de datos innecesarios |
| Que queda pendiente para produccion | Pruebas E2E con credenciales reales, load testing, certificados, dominios y hardening operativo |
