# ZENY: plataforma SaaS de ticketing para eventos en vivo con validacion antifraude y escaner offline

**Trabajo Fin de Grado / Proyecto Intermodular**  
**Ciclo Formativo:** Desarrollo de Aplicaciones Multiplataforma  
**Centro:** CES Lope de Vega  
**Curso:** 2025-2026  
**Autores:** Jonathan Martinez Pullana y Manuel Cerezo Galisteo  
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

ZENY es una plataforma SaaS de ticketing para eventos en vivo que integra venta de entradas, gestion multi-tenant de companias organizadoras, clientes web y moviles, backoffice administrativo y validacion antifraude mediante codigos QR dinamicos basados en TOTP. El proyecto responde a problemas habituales del sector: duplicacion de QR estaticos, dependencia de conectividad en la puerta del recinto y falta de trazabilidad sobre cada intento de acceso.

El nucleo del sistema es un backend Elixir/Phoenix con GraphQL, REST de escaner, webhooks de pago, PostgreSQL, Redis, Meilisearch, Oban y Phoenix Channels. Sobre el se apoyan una web unificada Next.js (publico, dashboard y `/backoffice/*` en el puerto 3000), las apps moviles de producto `mobile-user` y `mobile-manager`, y la app `mobile-demo` para la defensa del TFG, que demuestra integracion consumer y escaner en una sola experiencia. Cada ticket genera un QR temporal, admite validacion online y offline con cache cifrada y registra conflictos con la regla first-scan-wins.

La calidad se verifica con pruebas unitarias, de integracion, property-based (StreamData), tests Jest en frontends y 27 pruebas E2E con Playwright sobre la web unificada. El arranque de demo (`scripts/start_demo`) levanta API, web y Expo con datos semilla. La memoria documenta arquitectura, seguridad, metodologia spec-driven, criterios transversales del ciclo formativo, limitaciones honestas y resultados alcanzados, con vista a despliegue NAS o cloud.

**Palabras clave:** ticketing, TOTP, QR dinamico, validacion offline, Elixir, Phoenix, GraphQL, React Native, pruebas E2E, PostgreSQL, ciberseguridad.

---

## Abstract

ZENY is a SaaS ticketing platform for live events that integrates ticket sales, multi-tenant company management, web and mobile clients, an administrative backoffice and fraud-resistant validation based on dynamic TOTP QR codes. The project addresses static QR duplication, unreliable venue connectivity and insufficient scan traceability.

The core is an Elixir/Phoenix backend with GraphQL, scanner REST, payment webhooks, PostgreSQL, Redis, Meilisearch, Oban and Phoenix Channels. Clients include a unified Next.js web app (public site, dashboard and `/backoffice/*` on port 3000), production-oriented `mobile-user` and `mobile-manager` apps, and a unified `mobile-demo` for academic defence. Each ticket uses a rotating QR, online/offline validation with encrypted cache and first-scan-wins conflict resolution.

Quality is enforced through unit and integration tests, StreamData property tests, Jest on frontends and 27 Playwright E2E tests on the unified web. A `start_demo` script boots API, web and Expo with seed data. This report documents architecture, security, spec-driven methodology, limitations and results, with paths to NAS or cloud deployment.

**Keywords:** ticketing, TOTP, dynamic QR, offline validation, Elixir, Phoenix, GraphQL, React Native, E2E testing, PostgreSQL, cybersecurity.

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
| Pruebas E2E | End-to-end testing | Pruebas que recorren flujos completos en navegador (Playwright en ZENY). |
| CI/CD | Continuous Integration / Continuous Deployment | Automatizacion de build, test y despliegue en GitHub Actions y Nx. |
| Cobertura de codigo | Code coverage | Porcentaje de lineas ejecutadas por la suite de tests (ExCoveralls, Jest). |
| Despliegue | Deployment | Proceso de llevar la aplicacion a un entorno ejecutable local, NAS o cloud. |

---

## Indice

> El indice paginado debe generarse automaticamente al exportar este Markdown a PDF. Esta seccion sirve como guia textual de la estructura.

### Correspondencia con la estructura oficial del Proyecto Intermodular (bases §2.2)

| Apartado obligatorio | Capitulo(s) de esta memoria |
|---|---|
| a) Portada | Datos iniciales del documento |
| b) Indice | Esta seccion (paginado al exportar) |
| c) Resumen (200-300 palabras) | Resumen y Abstract |
| d) Glosario (max. 2 paginas) | Glosario bilingue |
| e) Planteamiento y justificacion | Capitulos 1 y 2 |
| f) Fundamentacion teorica y estado del arte | Capitulo 3 |
| g) Objetivo/s | Capitulo 4 |
| h) Metodologia | Capitulo 6 (planificacion en cap. 5) |
| i) Resultados | Capitulo 14 (evidencias de pruebas en cap. 13) |
| j) Conclusiones | Capitulo 17 |
| k) Bibliografia APA 7 | Capitulo 18 |
| l) Anexos (max. 10 paginas) | Capitulo 19 |

Los capitulos 5 y 7-12 amplian metodologia, arquitectura, implementacion y seguridad; no sustituyen los apartados obligatorios, sino que los sustentan.

### Estructura detallada

1. Introduccion y descripcion del proyecto  
2. Planteamiento del problema y justificacion  
   2.5 Analisis competitivo del sector (2.5.0 perfiles, 2.5.1-2.5.2 tablas)  
   2.6 Analisis competitivo ampliado y posicionamiento  
   2.7 Cinco innovaciones tecnicas de ZENY
3. Fundamentacion teorica y estado del arte  
   3.12 Sintesis conceptual para defensa
4. Objetivos (OG/OE, trazabilidad fases, tabla requisitos)  
   4.4 Matriz de trazabilidad academica y tecnica
5. Planificacion temporal y costes  
6. Metodologia de trabajo  
   6.5-6.8 Metodologia, IA, herramientas
7. Arquitectura general del sistema  
   7.6-7.9 Infraestructura, C4, stack, alternativas  
   7.10 Arquitectura de demostracion TFG (`start_demo`)
8. Backend en profundidad  
9. Diseno de base de datos  
10. Conexion con aplicaciones web y moviles  
   10.10 App movil de demostracion (`mobile-demo`)  
   10.11 Web: experiencia de defensa (liquid-glass, i18n, salud API)  
   10.12 Flujo de defensa recomendado
11. Seguridad, privacidad y antifraude  
   11.10 Consentimiento de cookies (RGPD)
12. Sistema de tickets TOTP y validacion offline  
13. Pruebas, calidad y verificacion  
   13.4 Piramide de pruebas  
   13.5 Tests E2E con Playwright  
   13.6 Cobertura y verificacion por sistema  
   13.7 Property-based y dominios criticos  
   13.8 CI y quality gates  
   13.9-13.12 Plan demo, rendimiento y limitaciones
14. Resultados  
   14.8 Metricas de calidad y pruebas  
   14.9 Metricas de rendimiento (objetivos vs verificacion)
15. Problemas encontrados y soluciones aplicadas  
   15.19 Pase visual liquid-glass y rendimiento en dev  
   15.20 Estrategia demo frente a apps de producto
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

ZENY permite que una compania organizadora cree eventos, configure tipos de entrada, publique el evento en una plataforma publica, venda entradas, emita tickets digitales y valide esos tickets en el recinto. Los usuarios pueden registrarse, buscar eventos, comprar entradas y presentar un QR dinamico desde la web o las apps moviles. Los gestores administran eventos y activan un escaner movil con validacion online y offline. El backoffice integrado en la web (`/backoffice/*`) permite a soporte y administracion revisar usuarios, companias, auditoria y salud del sistema. Para la defensa academica, `mobile-demo` y `start_demo` concentran el flujo completo sobre el mismo backend.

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

Este diseno combina tres objetivos que normalmente aparecen separados:

- Seguridad antifraude mediante criptografia temporal.
- Funcionamiento offline para recintos con conectividad limitada.
- Trazabilidad completa mediante logs de escaneo y auditoria.

## 1.4 Motivacion personal y enfoque del trabajo

La motivacion del proyecto no parte solo de construir una aplicacion atractiva, sino de resolver un problema tecnico completo. Un sistema de ticketing obliga a combinar producto, seguridad, datos, movilidad, despliegue y experiencia de usuario. Esa combinacion lo convierte en un buen TFG porque evita quedarse en una unica disciplina y exige tomar decisiones reales: que se valida en backend, que se permite hacer offline, como se auditan acciones, como se protege un ticket y que se puede demostrar de forma honesta.

Tambien existe una motivacion de aprendizaje: trabajar con tecnologias modernas sin reducir el proyecto a una acumulacion de frameworks. ZENY utiliza Elixir/Phoenix, Next.js, Expo, PostgreSQL, Redis, Meilisearch, Docker y Nx, pero el valor no esta en nombrarlas. El valor esta en explicar por que se eligieron, que alternativas se consideraron y que trade-offs aparecen cuando una plataforma debe funcionar bajo picos de venta o en la puerta de un evento con conectividad irregular.

Finalmente, el proyecto busca ser defendible. Eso significa que cada decision debe poder justificarse ante un evaluador: el QR dinamico responde al fraude por capturas, el scanner offline responde a la falta de red, GraphQL responde a clientes con necesidades distintas, REST responde a webhooks y scanner, y el monorepo responde a la necesidad de mantener contratos coherentes entre varias aplicaciones.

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

## 2.5 Analisis competitivo del sector

El mercado de ticketing esta dominado por plataformas consolidadas que resuelven bien partes del problema, pero no necesariamente todas las necesidades de un organizador pequeno o mediano. El analisis de ZENY no pretende demostrar que las plataformas existentes sean tecnicamente deficientes en conjunto; pretende identificar huecos concretos donde una solucion academica puede aportar valor: antifraude, validacion offline, transparencia operativa, self-hosting y control del dato.

### 2.5.0 Perfiles breves por plataforma

**DICE FM** prioriza experiencia movil, descubrimiento y control de transferencias en un ecosistema cerrado. Es referencia de producto consumer, pero el organizador no controla arquitectura ni despliegue propio.

**Fever** combina marketplace, marketing y eventos propios con fuerte escala comercial. Resuelve descubrimiento y conversion, no un ciclo tecnico auditable de validacion offline con cache cifrada.

**Ticketmaster** domina venta masiva y acuerdos con recintos. Demuestra que el problema es real y a escala; ZENY no compite en ese segmento, sino que aprende de sus requisitos de seguridad de acceso.

**Fourvenues** se orienta a ocio nocturno, listas y CRM de locales. Cubre operacion comercial del venue, no un nucleo antifraude TOTP con escaner offline documentado.

**Entradium** acerca ticketing online a organizadores pequenos con precios transparentes. Aporta accesibilidad, pero sin API abierta ni scanner offline criptografico equivalente al de ZENY.

Las tablas siguientes (§2.5.1 y §2.5.2) desarrollan la comparacion en dimensiones concretas.

| Plataforma | Fortalezas | Limitaciones observadas desde el enfoque de ZENY |
|---|---|---|
| DICE | Experiencia mobile-first, control de transferencia y enfoque social | Plataforma cerrada, sin orientacion self-hosted y con menos flexibilidad para organizadores que necesiten infraestructura propia |
| Fever | Descubrimiento de experiencias, marketing y eventos propios | No es un SaaS neutral para cualquier organizador; la relacion con cliente y marca queda muy mediada por la plataforma |
| Ticketmaster | Escala global, acuerdos con recintos y capacidad para grandes ventas | Costes y comisiones percibidas como altas, dependencia de ecosistema cerrado y complejidad para organizadores independientes |
| Fourvenues | Herramientas para ocio nocturno, venues, RRPP y reservas | Enfoque sectorial muy concreto y menor generalidad para conciertos, festivales o eventos culturales |
| Entradium | Sencillez y orientacion a eventos locales | Menos foco en antifraude avanzado, scanner offline y arquitectura extensible por API |

ZENY se posiciona como una propuesta distinta: plataforma SaaS de ticketing con control de companias, web publica, apps moviles, backoffice, scanner offline y validacion criptografica. La diferenciacion no consiste en competir en marketing con plataformas consolidadas, sino en demostrar una arquitectura que combina capacidades que suelen aparecer separadas.

| Dimension | Enfoque ZENY |
|---|---|
| Antifraude | QR dinamico basado en TOTP en lugar de QR estatico |
| Operacion en puerta | Scanner online/offline con cache cifrada y sincronizacion posterior |
| Organizaciones | Modelo multi-tenant con roles por compania |
| Extensibilidad | GraphQL para clientes, REST para scanner/webhooks y adaptadores de pago |
| Despliegue | Desarrollo local reproducible y ruta hacia NAS/cloud |
| Auditoria | Registro de acciones sensibles y scan logs |

Una fuente informal que reforzo la eleccion del stack fue una conversacion publica en Hacker News donde un empleado de DICE explicaba que usaban Elixir para ticketing y descubrimiento de eventos, que el trafico de ventas podia llegar en rafagas y que Elixir habia resultado un punto intermedio interesante entre rendimiento y productividad, usando tambien Absinthe, React y Kubernetes (bluehatbrit, 2022). Esta referencia no se usa como evidencia cientifica, pero si como senal industrial: en ticketing real existen cargas de rafaga y equipos que han considerado la BEAM adecuada para ese patron.

### 2.5.1 Tabla comparativa de funcionalidades (seis dimensiones)

La siguiente tabla resume seis dimensiones estrategicas frente a competidores habituales. Los simbolos indican si la capacidad esta presente de forma clara en el producto comercial analizado, no si existe algun equivalente parcial no documentado.

| Plataforma | Anti-fraude | Validacion offline | Multi-tenant | Precios abiertos / self-hosted | Escaner movil | API / integraciones |
|---|---|---|---|---|---|---|
| **ZENY** | TOTP dinamico (30 s), revocacion por Channels | Cache AES-256-GCM, objetivo &lt;50 ms local | Aislamiento por `company_id` y RBAC | Sin vendor lock-in; ruta NAS/local | App manager + demo unificada | GraphQL, REST scanner, webhooks |
| **DICE FM** | Parcial (no transferible, bloqueo capturas) | Requiere conexion | Plataforma cerrada | Comisiones opacas al comprador | Solo app consumidor | Sin API publica |
| **Fever** | Verificacion por email | Requiere conexion | Fever controla relacion | Comisiones variables | Sin escaner dedicado | Sin API publica |
| **Ticketmaster** | SafeTix / Verified Fan (parcial) | Requiere conexion | Monolito cerrado | Comisiones altas | App con funciones limitadas | API para partners |
| **Fourvenues** | Sin antifraude criptografico documentado | Requiere conexion | Multi-venue | Precios claros para organizadores | Sin app movil nativa | Integraciones limitadas |
| **Entradium** | QR estatico duplicable | Requiere conexion | Separacion basica | Comisiones bajas y transparentes | Sin app nativa | Sin API documentada |

**Lectura tecnica:** ZENY es la unica fila que combina antifraude temporal, escaner offline con cifrado, multi-tenant completo y contratos abiertos para integracion. **Lectura sencilla:** muchas plataformas venden bien entradas, pero pocas explican como validar en un recinto sin red ni como evitar que una captura de pantalla sirva durante mucho tiempo.

### 2.5.2 Funcionalidades complementarias

| Funcionalidad | ZENY | DICE | Fever | Ticketmaster | Fourvenues | Entradium |
|---|---|---|---|---|---|---|
| Revocacion en tiempo real (objetivo &lt;1 s) | Si (Channels) | No documentado | No | No | No | No |
| App movil consumidor | Si (`mobile-user` + demo) | Si | Si | Si | No | No |
| Self-hosted / NAS | Documentado | No | No | No | No | No |
| Codigo auditable / despliegue propio | Repositorio completo | No | No | No | No | No |
| Resolucion conflictos offline | first-scan-wins | No | No | No | No | No |

## 2.6 Analisis competitivo ampliado y posicionamiento

Para justificar ZENY no basta con afirmar que "hace ticketing". El mercado ya tiene soluciones maduras y con fuerte presencia comercial. El valor academico del proyecto aparece al comparar necesidades concretas: seguridad del ticket, operacion en puerta, control de datos, independencia tecnica, integracion con aplicaciones moviles y capacidad de explicar el sistema completo. Desde esa perspectiva, la comparacion no se plantea como una descalificacion de plataformas existentes, sino como un analisis de huecos funcionales y arquitectonicos.

DICE representa un enfoque muy orientado a experiencia movil, descubrimiento de eventos y control de transferencia. Su producto muestra que el ticketing moderno no es solo una transaccion economica, sino una relacion continua entre usuario, artista, promotor y recinto. La ventaja de DICE esta en la experiencia cerrada y en la confianza de su ecosistema; la limitacion, desde el punto de vista de ZENY, es que el organizador no controla toda la arquitectura ni puede estudiar, modificar o autoalojar el sistema. Para un TFG, esa opacidad reduce el interes tecnico, porque las decisiones internas de validacion, sincronizacion y antifraude no son observables.

Fever destaca por marketplace, recomendacion, venta y escalabilidad comercial. Es una plataforma fuerte para descubrimiento y conversion. Sin embargo, el problema que ZENY prioriza no es solamente vender mas entradas, sino demostrar un ciclo completo y auditable: emision, pago, QR dinamico, validacion online, validacion offline, sincronizacion y resolucion de conflictos. Fever puede resolver parte de estos puntos como producto comercial, pero ZENY los convierte en objeto de estudio y defensa tecnica.

Ticketmaster es probablemente el referente mas reconocible para venta masiva y operacion de grandes eventos. Su fortaleza esta en la escala, integraciones con recintos, ticketing reservado, soporte empresarial y experiencia acumulada. ZENY no compite con esa escala; seria una comparacion injusta y poco honesta. La comparacion valida es otra: Ticketmaster evidencia que el problema es real, que la seguridad del ticket importa y que las plataformas de acceso son sistemas criticos. ZENY toma ese problema y lo reduce a un producto academico completo, con tecnologias modernas y despliegue controlable.

Fourvenues se orienta a ocio nocturno, relaciones con clientes, listas, reservas y gestion comercial. Su valor esta cerca del CRM y de la operacion de locales. ZENY se diferencia porque pone el peso tecnico en ticketing antifraude, scanner, QR dinamico y arquitectura multiplataforma. En un futuro podria integrar funciones de CRM o analitica avanzada, pero para la memoria se mantiene el foco: entradas, acceso, seguridad y trazabilidad.

Entradium y plataformas similares ofrecen una solucion mas accesible para organizadores pequenos o medianos. Ese enfoque es importante porque acerca la venta online a entidades que no necesitan una infraestructura empresarial compleja. ZENY comparte esa sensibilidad por costes y autonomia, pero anade dos objetivos tecnicos: que el organizador pueda operar en modo demo/local/NAS y que el sistema tenga una explicacion transparente de datos, seguridad, procesos y limitaciones.

| Criterio | DICE | Fever | Ticketmaster | Fourvenues | Entradium | ZENY |
|---|---|---|---|---|---|---|
| Antifraude visible para el usuario | Alto, integrado en app | Medio/alto segun evento | Alto en producto comercial | Variable | Variable | QR dinamico TOTP y auditoria |
| Scanner offline explicado | No transparente | No transparente | Producto cerrado | Depende del servicio | Variable | Cache cifrada, cola y sync documentados |
| Multi-tenant | Si, producto SaaS | Si | Si | Si | Si | Si, modelado en companias y roles |
| API e integraciones | Cerradas o empresariales | Cerradas | Empresariales | Integraciones comerciales | Limitadas | GraphQL, REST scanner y webhooks |
| App scanner | Si o integracion equivalente | Si o integracion equivalente | Si | Orientada a operacion | Segun plan | Mobile-manager con modo scanner |
| Self-hosting | No como norma | No | No | No | No | Ruta local/NAS/cloud documentada |
| Transparencia academica | Baja | Baja | Baja | Baja | Baja | Alta: specs, memoria, codigo y decisiones |

El posicionamiento realista de ZENY es el de una solucion academica demo-ready, no el de una plataforma comercial certificada. Esto es importante porque evita sobreactuar el resultado. La memoria no afirma que ZENY tenga acuerdos con recintos, SLA empresarial, soporte legal completo o certificacion de pasarelas de pago. Afirma que implementa y documenta un nucleo tecnico coherente que permite defender decisiones de arquitectura, seguridad, persistencia y experiencia multiplataforma.

La diferenciacion se resume en cinco ideas. Primera, el ticket no se representa como un QR estatico que puede imprimirse o reenviarse sin control; se representa como un payload temporal basado en TOTP. Segunda, el scanner no depende exclusivamente de internet, porque puede trabajar con cache cifrada y sincronizar posteriormente. Tercera, el sistema entiende el fraude como un problema de ciclo de vida, no como un unico algoritmo: hay auditoria, revocacion, logs, idempotencia y resolucion de conflictos. Cuarta, el modelo multi-tenant permite que varias companias organicen eventos sin mezclar datos. Quinta, la arquitectura se puede estudiar y desplegar en entornos controlados, lo que aumenta su valor academico.

En terminos sencillos, ZENY intenta responder a una pregunta: que tendria que construir un equipo pequeno para entender de verdad como funciona una plataforma de ticketing moderna? La respuesta no es una landing page ni una tabla de eventos. La respuesta incluye seguridad, datos, pagos, moviles, scanner, observabilidad, documentacion y una defensa honesta de lo que esta listo y lo que queda para produccion real.

## 2.7 Cinco innovaciones tecnicas de ZENY

Las tablas competitivas resumen diferencias; esta seccion las agrupa en cinco innovaciones que, combinadas, no aparecen juntas en las plataformas analizadas. El detalle de implementacion esta en los capitulos 8, 11 y 12.

### 2.7.1 Tickets TOTP con rotacion cada 30 segundos

Cada entrada usa un secreto unico y un QR que cambia periodicamente (RFC 6238). Una captura de pantalla caduca en segundos; el secreto no debe abandonar el dispositivo del comprador legitimo. Frente a bloqueos de captura sin criptografia (DICE) o rotacion dependiente de red (SafeTix), ZENY prioriza verificacion temporal local o en servidor con la misma regla.

### 2.7.2 Validacion offline con cache cifrada AES-256-GCM

El escaner descarga hashes o secretos necesarios antes del evento, valida en menos de 50 ms sin red y sincroniza despues con regla first-scan-wins. La cache en reposo usa cifrado autenticado y almacenamiento seguro del dispositivo. Ningun competidor analizado documenta un equivalente con las mismas garantias.

### 2.7.3 Anti-especulacion y ciclo de vida del ticket

El fraude se trata como ciclo de vida: estados, scan logs, revocacion por Channels, idempotencia en pagos. La reventa futura (Fase 19) contempla tope de **precio original sin margen de especulacion**, no reventa lucrativa. La revocacion en tiempo real reduce ventanas de abuso cuando hay conectividad.

### 2.7.4 Arquitectura multi-tenant SaaS

Varias companias comparten plataforma con aislamiento por `company_id`, RBAC global (SUPERADMIN, SUPPORT) y roles por empresa (COMPANY_ADMIN, MANAGER). Las consultas de dominio filtran por tenant en backend, no solo en la interfaz.

### 2.7.5 Codigo auditable y despliegue controlable

El repositorio completo (API, web, moviles, infra) permite demo local, NAS o cloud sin vendor lock-in obligatorio. Docker Compose, scripts `start_demo` y documentacion en `.kiro` facilitan reproducibilidad academica y operativa para organizadores que quieran soberania del dato.

# 3. Fundamentacion teorica y estado del arte

## 3.1 Ticketing digital

El ticketing digital sustituye el soporte fisico por un identificador verificable mediante aplicaciones o dispositivos de control. Sus ventajas son claras: distribucion inmediata, posibilidad de reemision, integracion con pagos online, analitica y reduccion de fraude asociado a falsificaciones fisicas. No obstante, un ticket digital mal disenado puede ser incluso mas facil de copiar que una entrada impresa si se basa en un QR estatico sin proteccion adicional.

Las plataformas comerciales como Ticketmaster, Fever, DICE o soluciones locales de gestion de eventos han avanzado en experiencia de compra y control de acceso. Algunas incorporan codigos dinamicos o mecanismos de transferencia controlada, pero no siempre ofrecen un modelo abierto, autoalojable, con escaner offline cifrado y trazabilidad completa. Esta observacion justifica investigar un diseno propio que combine practicas conocidas con una arquitectura academica verificable.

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

El acceso a un evento en vivo se comporta como un sistema distribuido aunque el usuario lo perciba como una accion sencilla. Existen varios clientes moviles, una API central, una base de datos transaccional, servicios de pago, colas asincronas, buscador, cache, canales en tiempo real y dispositivos de escaneo que pueden perder conectividad. Por esta razon, el diseno de ZENY se aleja de una aplicacion CRUD simple y se aproxima a un sistema de coordinacion: cada ticket tiene un estado, cada compra reserva inventario, cada pago puede llegar mediante webhook y cada validacion debe quedar registrada.

La arquitectura se basa en consistencia fuerte donde el fraude seria critico y en consistencia eventual donde la experiencia de usuario tolera retrasos. La compra de una entrada decrementa inventario dentro de una transaccion porque vender mas entradas de las disponibles seria un error economico directo. En cambio, el envio de un correo de confirmacion o la generacion de variantes de imagen puede diferirse a un trabajo asincrono de Oban, ya que no bloquea la validez de la compra. Esta separacion entre el nucleo transaccional y las tareas perifericas reduce latencia y mejora resiliencia.

## 3.7 Comparacion de enfoques tecnologicos

Durante el diseno se valoraron alternativas habituales para este tipo de plataforma: backend Node.js/Express, backend Java/Spring, API REST pura, API GraphQL, una unica app movil o dos apps diferenciadas. La eleccion de Elixir/Phoenix responde a la necesidad de manejar concurrencia, canales en tiempo real y procesos supervisados sin introducir una complejidad operacional excesiva. La VM de Erlang permite modelar servicios independientes y tolerantes a fallos, lo que encaja con tickets, escaner, canales, trabajos y observabilidad.

GraphQL se selecciono como API principal porque las aplicaciones cliente tienen vistas distintas sobre los mismos recursos. La web publica necesita eventos, busqueda y metadatos; el dashboard de gestor necesita companias, venues, managers y ventas; el backoffice necesita usuarios, auditoria y filtros administrativos; las apps moviles requieren tickets y estados de sesion. REST sigue presente donde tiene mas sentido: webhooks de pago y endpoints del escaner, que son operaciones estrechas, operativas y faciles de versionar.

En movilidad se eligieron dos aplicaciones Expo: una para consumidores y otra para gestores/escaner. Esta decision evita mezclar flujos de comprador con flujos operativos de puerta, reduce errores de permisos y permite optimizar la app manager para camara, cache offline y sincronizacion. La separacion tambien facilita explicar el sistema en la defensa: hay un canal de compra y consulta, y otro canal de operacion de eventos.

## 3.8 Estado del arte en antifraude de tickets

Los sistemas de ticketing tradicionales suelen basarse en codigos QR estaticos. Este modelo es facil de implementar, pero presenta una debilidad clara: una captura de pantalla puede compartirse sin perdida de informacion. La solucion adoptada por ZENY consiste en codigos dinamicos basados en TOTP. El QR contiene informacion temporal que cambia por intervalos, por lo que una imagen antigua deja de ser valida.

El segundo problema es el acceso sin red. Si el escaner depende completamente de la API, un fallo de cobertura puede bloquear la entrada al recinto. La propuesta de ZENY utiliza caches criptograficas descargadas previamente, almacenamiento cifrado en el dispositivo y una cola de escaneos pendiente de sincronizar. Asi se consigue continuidad operativa sin entregar al dispositivo informacion innecesaria ni credenciales de usuario.

## 3.9 Anti-scalping por diseno

El fraude en ticketing no se limita a copiar codigos. Tambien aparece en la reventa abusiva, la compra masiva por bots y la transferencia opaca de entradas. ZENY no implementa un marketplace fan-to-fan completo en esta entrega, pero su arquitectura prepara varias bases para reducir scalping: identidad de usuario, auditoria, trazabilidad del ticket, revocacion, estado de orden, scanner logs y posibilidad de limitar transferencias futuras por politica de negocio.

El QR dinamico aporta una barrera tecnica contra la copia simple. La auditoria aporta una barrera operativa: permite investigar usos duplicados, dispositivos sospechosos y patrones de acceso. La arquitectura multi-tenant aporta una barrera administrativa: cada organizador puede gestionar sus eventos, managers y politicas dentro de un aislamiento claro. En futuras iteraciones (Fase 19), el marketplace fan-to-fan contemplaria reventa con **tope de precio igual al original de la entrada**, sin margen de especulacion, mas trazabilidad de cesiones y nuevo secreto TOTP al comprador legitimo.

## 3.10 Arquitectura auto-desplegable y control del dato

Otra diferencia relevante es la posibilidad de operar el sistema con infraestructura propia. Muchas plataformas comerciales obligan al organizador a aceptar una relacion cerrada: datos, pagos, comisiones y experiencia de usuario quedan controlados por el proveedor. ZENY se ha disenado para poder demostrarse en local o NAS y evolucionar hacia cloud, manteniendo la logica de negocio en componentes conocidos: API, base de datos, cache, buscador, jobs y storage.

Este enfoque no significa que el self-hosting sea siempre mejor. Gestionar infraestructura implica responsabilidad sobre backups, seguridad, actualizaciones y monitorizacion. Sin embargo, para un TFG aporta valor academico porque permite explicar todas las capas del sistema y no depender de que un servicio externo o SaaS oculto resuelva la parte mas interesante del problema.

## 3.11 Relacion con el ciclo formativo

El proyecto integra contenidos de desarrollo multiplataforma, programacion, bases de datos, interfaces, servicios y procesos, sistemas, digitalizacion, sostenibilidad y empleabilidad. No se limita a una aplicacion visual: incluye diseno de dominio, persistencia relacional, autenticacion, autorizacion, integraciones externas, observabilidad, pruebas, despliegue local y criterios de operacion. Por ello funciona como proyecto transversal: obliga a conectar decisiones de producto con decisiones de arquitectura y con evidencias tecnicas verificables.

## 3.12 Sintesis conceptual para defensa

Para defender ZENY conviene separar conceptos que suelen confundirse. Un QR no es seguridad por si mismo; es un soporte de datos. Si el dato que contiene es estatico y suficiente para entrar, una captura puede convertirse en copia funcional. La seguridad aparece cuando ese QR se asocia a un secreto, a una ventana temporal, a un estado en servidor y a un registro de uso. Por eso el proyecto habla de QR dinamico y no simplemente de "codigo QR".

TOTP tampoco es magia. Es una forma de derivar codigos temporales a partir de un secreto compartido y el tiempo. Su utilidad en ZENY es reducir la vida util de una captura. Si alguien guarda una imagen del QR, esa imagen deja de ser valida cuando cambia la ventana. Esto no elimina todos los ataques, pero sube el coste del fraude y permite combinarlo con controles de backend, scanner y auditoria.

Offline-first no significa que cada dispositivo pueda decidir siempre de forma perfecta. Significa que el sistema acepta que la red puede fallar y disena una operacion limitada para continuar. En ZENY, el scanner offline no reemplaza al servidor; actua con una cache autorizada y luego sincroniza. Esta distincion es importante: el servidor sigue siendo autoridad final para reconciliar conflictos.

GraphQL no es una moda para sustituir REST en todos los casos. En ZENY se usa donde el cliente necesita componer datos variados: web, dashboard y apps. REST se mantiene donde el contrato debe ser pequeno y estable: scanner y webhooks. Esta combinacion demuestra criterio: elegir el protocolo por el problema, no por preferencia ideologica.

El monolito modular tampoco es una arquitectura menor. Un monolito mal organizado puede ser una masa dificil de mantener, pero un monolito modular con contextos claros permite evolucionar rapido, probar reglas y desplegar con menos piezas. Para un TFG, esa opcion es mas defendible que microservicios prematuros. Los microservicios solo tienen sentido cuando hay razones medibles.

Por ultimo, seguridad y rendimiento no se presentan como apartados separados del producto. Afectan a todas las decisiones: que datos se meten en el QR, donde se guarda un token, como se indexa una tabla, que ocurre si falla Redis, como se limita una query GraphQL y que ve el operador cuando se cae la red. Esta vision transversal es uno de los aprendizajes mas importantes del proyecto.

La defensa oral puede apoyarse en una analogia sencilla. En una entrada tradicional, el papel y el sello intentan demostrar autenticidad. En ZENY, la autenticidad se reparte entre varios elementos: un ticket registrado, un secreto que no viaja, un codigo temporal, un scanner autorizado, una base de datos que guarda estado y un log que deja constancia. Si uno de esos elementos se estudia de forma aislada, el sistema parece mas simple de lo que es. Si se estudian juntos, aparece la arquitectura real.

Tambien es importante explicar que la innovacion del proyecto no consiste en "hacerlo todo desde cero". Un buen proyecto tecnico usa estandares y herramientas conocidas cuando conviene: RFC 6238 para TOTP, PostgreSQL para integridad, Phoenix para concurrencia, GraphQL para clientes ricos y Docker para reproducibilidad. La aportacion esta en seleccionar, integrar y justificar esas piezas en un dominio exigente. Esa es una competencia profesional: saber cuando reutilizar conocimiento probado y cuando construir una capa propia.

Esa sintesis ayuda a responder preguntas dificiles del tribunal sin perderse en nombres de librerias. Si preguntan por seguridad, se responde con capas. Si preguntan por rendimiento, se responde con escenarios y medicion. Si preguntan por offline, se responde con cache, limites y reconciliacion. Si preguntan por negocio, se responde con posicionamiento academico, costes y alcance real.

En definitiva, el concepto central es coherencia tecnica demostrable, no acumulacion de funcionalidades.

# 4. Objetivos

## 4.1 Objetivo general

Disenar, desarrollar y documentar una plataforma multiplataforma de ticketing para eventos en vivo que permita venta, gestion y validacion de entradas con mecanismos antifraude, soporte offline para escaner y una arquitectura backend segura, escalable y observable.

## 4.2 Objetivos especificos

1. Construir un backend Phoenix con GraphQL, REST especifico, RBAC, auditoria, jobs asincronos y observabilidad.
2. Modelar una base de datos relacional en PostgreSQL para usuarios, companias, eventos, tickets, ordenes, tokens de escaner y logs.
3. Implementar autenticacion segura con JWT RS256, refresh tokens, OAuth, 2FA y bloqueo de cuenta.
4. Disenar un sistema de tickets con QR dinamico basado en TOTP y validacion online/offline.
5. Crear una web unificada para marketplace, dashboard y backoffice bajo `/backoffice/*`.
6. Desarrollar aplicaciones moviles de producto (`mobile-user`, `mobile-manager`) y una app de demostracion unificada (`mobile-demo`) para la defensa.
7. Incorporar busqueda full-text, cache, rate limiting, idempotencia y degradacion controlada.
8. Preparar despliegues local, NAS y referencia cloud mediante Docker, Kubernetes y Terraform.
9. Verificar el sistema con pruebas unitarias, integracion, property-based tests, E2E Playwright y cobertura por superficie, con objetivo global ≥80 % en rutas criticas.
10. Elaborar documentacion academica y manuales conforme a las bases del Proyecto Intermodular, incluyendo arranque reproducible de demo (`start_demo`).

### 4.2.1 Objetivos generales (OG)

| ID | Objetivo general | Descripcion resumida |
|---|---|---|
| OG1 | Plataforma SaaS de ticketing completa | Ciclo venta-gestion-validacion multi-tenant |
| OG2 | Validacion antifraude con TOTP | QR dinamico RFC 6238, sin duplicacion por captura |
| OG3 | Escaner offline con cache cifrada | AES-256-GCM, sync y first-scan-wins |
| OG4 | Dominio full-stack del ciclo de vida | Spec-driven, CI/CD, IaC, pruebas y documentacion TFG |

### 4.2.2 Objetivos especificos formales (OE)

| ID | Objetivo especifico | Metrica de verificacion |
|---|---|---|
| OE1 | Multi-tenant y RBAC | Aislamiento por `company_id`; tests de permisos |
| OE2 | Autenticacion segura | JWT RS256 15 min / refresh 7 d, bcrypt ≥12, 2FA, OAuth |
| OE3 | Apps moviles y demo | `mobile-user`, `mobile-manager`, `mobile-demo`; paquetes compartidos |
| OE4 | Revocacion &lt;1 s | Phoenix Channel `scanner:EVENT_ID` |
| OE5 | IaC multi-entorno | Docker Compose, NAS, Terraform/K8s referencia |
| OE6 | Calidad y cobertura | ExUnit, StreamData, Jest, Playwright 27; objetivo ≥80 % con informe |
| OE7 | API p99 y concurrencia | HPA, k6 preparado; **no ejecutado** en staging (diseno) |
| OE8 | Busqueda &lt;100 ms | Meilisearch + fallback PostgreSQL |

## 4.3 Relacion entre objetivos y evidencias

| Objetivo | Evidencia en el proyecto |
|---|---|
| Backend Phoenix | `apps/api`, contextos de dominio, resolvers GraphQL, scanner REST, channels |
| Persistencia | Migraciones Ecto, PostgreSQL, tablas de dominio y constraints |
| Seguridad | JWT RS256, bcrypt, 2FA, OAuth, rate limiting, sanitizacion, auditoria |
| Ticket TOTP | `packages/totp`, generacion QR, scanner cache, validacion |
| Web unificada | `apps/web`, rutas publicas, dashboard y `/backoffice/*` |
| Movil consumidor (producto) | `apps/mobile-user`, tickets, QR, compra, perfil |
| Movil gestor (producto) | `apps/mobile-manager`, eventos, escaner, offline queue |
| Movil demo (defensa) | `apps/mobile-demo`, flujos consumer + manager segun roles |
| Infraestructura | Docker Compose, NAS, Kubernetes, Terraform, `start_demo` |
| Testing | ExUnit, StreamData, Jest (web 105, user 87, manager 42), Playwright 27 E2E |
| Documentacion | `.tfg`, bases, manual usuario, `docs/DEMO_START.md`, anexos |

### 4.3.1 Trazabilidad objetivos, fases y estado

| Objetivo | Fases `.kiro` | Evidencia principal | Estado |
|---|---|---|---|
| OG1 / OE1–OE3 | 1–6, 14–16 | API, web `/backoffice/*`, moviles, demo | Completo (demo-ready) |
| OG2 / OE4 | 16 | `packages/totp`, Channels, scan logs | Completo |
| OG3 | 16 | Cache offline, sync, mobile-manager/demo | Completo |
| OG4 | 1–18 | Specs, CI, tests, memoria, `start_demo` | Completo |
| OE5 | 12–14 | Docker, NAS, Terraform | Documentado |
| OE6 | 8, 10, 12, 13 | 1235 tests backend (con Docker), Jest, Playwright 27 | Verificado salvo ExCoveralls pendiente |
| OE7 | 9, 11, 14 | k6 en repo, HPA manifests | Diseno; load test no en prod |
| OE8 | 5 | Meilisearch, workers Oban | Completo en local |

## 4.4 Matriz de trazabilidad academica y tecnica

La trazabilidad es fundamental en un TFG tecnico porque permite relacionar lo que se prometio con lo que se ha construido y con la evidencia disponible. Sin esta relacion, la memoria podria convertirse en una descripcion generalista. En ZENY se ha intentado que cada objetivo tenga una correspondencia con una funcionalidad, un conjunto de archivos o una decision documentada.

| Objetivo especifico | Funcionalidad relacionada | Evidencia en proyecto | Limitacion o matiz |
|---|---|---|---|
| Gestionar usuarios y sesiones | Registro, login, refresh, 2FA, OAuth y bloqueo de cuenta | Contextos de autenticacion, requisitos 1-7 y estado de `CONTEXT.md` | OAuth requiere credenciales y redirect URIs reales por entorno |
| Gestionar empresas y roles | Companias, invitaciones, roles por compania y backoffice | `Companies`, `user_company_roles`, RBAC y rutas `/backoffice/*` | La gobernanza empresarial real exigiria terminos legales y soporte |
| Crear y publicar eventos | Venues, eventos, visibilidad, busqueda y marketplace | `Events`, Meilisearch, web publica y apps moviles | La analitica comercial avanzada queda como evolucion |
| Comprar tickets | Tipos de entrada, ordenes, stock, Stripe PaymentIntent | Phase 16, `orders`, `ticket_types`, `tickets` | Pagos en modo test/demo; produccion exige claves y validacion bancaria real |
| Validar entradas | Scanner REST, QR dinamico, scan logs y canales | `POST /api/scanner/verify`, `scan_logs`, `scanner:EVENT_ID` | Las metricas de campo dependen de pruebas en recinto real |
| Trabajar sin conectividad | Cache cifrada, cola local y sync posterior | `packages/totp`, mobile-manager, scanner sync | Offline no recibe revocaciones hasta reconectar |
| Proteger datos | Hash de tokens, cookies httpOnly, sanitizacion y auditoria | Steering de seguridad, requisitos OWASP y ASVS | Cumplimiento legal final requiere documentos y procesos de empresa |
| Operar el sistema | Health checks, metricas, logs, tracing y runbooks | Prometheus, Grafana, Jaeger, Sentry, `CONTEXT.md` | La operacion 24/7 requiere equipo, guardias y SLA |
| Mantener calidad | ExUnit, StreamData, Jest, Playwright, lint, typecheck, CI | Suite documentada en cap. 13; backend requiere Docker para 0 fallos | Cobertura ExCoveralls pendiente de corrida con DB; no inventar porcentajes sin informe |

### 4.4.1 Resumen de requisitos (spec-driven)

Detalle en [`.kiro/specs/core-platform-foundation/requirements.md`](.kiro/specs/core-platform-foundation/requirements.md). Resumen para la memoria:

| Tipo | Requisito | Evidencia en ZENY |
|---|---|---|
| Funcional | Registro, login, refresh, 2FA, OAuth | Contextos auth, resolvers, tests integracion |
| Funcional | Empresas, managers, venues, eventos | GraphQL CRUD, RBAC, dashboard |
| Funcional | Compra, tickets, pago | Ordenes, Stripe test, tickets TOTP |
| Funcional | Validacion online/offline | REST scanner, cache, Channels |
| Funcional | Backoffice administrativo | `/backoffice/*`, auditoria, salud |
| No funcional | Seguridad | JWT, bcrypt, rate limit, CSP, auditoria |
| No funcional | Rendimiento | Objetivos p99; Dataloader; Meilisearch |
| No funcional | Mantenibilidad | Monorepo Nx, CI, documentacion `.kiro` |
| No funcional | Accesibilidad | Labels, contraste, flujos E2E web |

Los requisitos funcionales se agrupan en cinco bloques. El primer bloque es identidad: registro, autenticacion, sesiones, 2FA, OAuth y recuperacion de cuenta. El segundo bloque es organizacion: companias, roles, invitaciones, venues y eventos. El tercero es ticketing: tipos de entrada, ordenes, pago, emision de tickets y gestion de stock. El cuarto es validacion: scanner, QR dinamico, cache offline, sync y revocacion. El quinto es administracion: backoffice, auditoria, soporte, observabilidad y documentacion.

Los requisitos no funcionales son igual de importantes. La seguridad exige autenticacion robusta, autorizacion contextual, no exponer secretos, no almacenar tokens en claro y registrar acciones sensibles. El rendimiento exige evitar N+1, usar cache cuando aporta valor, separar busqueda de la base transaccional y mantener endpoints de scanner ligeros. La disponibilidad exige degradacion controlada: si falla busqueda, debe existir fallback; si falla email, el pedido no debe quedar corrupto; si falla internet en puerta, el scanner debe poder continuar dentro de los limites de la cache. La mantenibilidad exige contextos claros, monorepo, convenciones y pruebas.

La metodologia Spec-Driven Development aporta orden a esta matriz. Primero se definen requisitos; despues se disena la solucion; luego se divide en tareas; posteriormente se implementa; finalmente se verifica y se documenta. Esta secuencia evita un defecto habitual en proyectos academicos: construir pantallas atractivas sin demostrar que el dominio esta bien modelado. En ZENY, el valor no esta solo en que una pantalla muestre un evento, sino en que esa pantalla se apoye en permisos, contratos, datos consistentes y pruebas.

Desde una perspectiva academica, esta matriz tambien ayuda a defender limites. No todo lo disenado tiene el mismo grado de madurez comercial. El nucleo de ticketing y scanner se presenta como demo-ready e implementado segun el estado del proyecto; integraciones externas como OAuth, push y pasarelas adicionales se describen con su condicion de credenciales, sandbox o produccion pendiente. Esta diferencia es sana: una memoria rigurosa no debe esconder lo que queda por hacer, sino explicar por que queda fuera del alcance razonable del TFG.

Explicado de forma sencilla: cada objetivo debe poder contestar tres preguntas. Que problema resuelve? Donde se ve en el proyecto? Que no se puede prometer todavia? Si una funcionalidad no supera esas tres preguntas, no se debe vender como resultado cerrado.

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

Esta tabla tambien sirve como trazabilidad academica: cada bloque del documento se apoya en una fase concreta, y cada fase tiene un conjunto de resultados o evidencias. La fase 19 se reserva para funcionalidades futuras fuera de alcance: reventa fan-to-fan a precio original, social gamificado, colaboraciones con streaming/festivales, Artists Marketplace, zonas de recinto, Wallet NFC/pulseras y analitica avanzada (ver §17.4).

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

La metodologia ha sido iterativa e incremental. Se ha trabajado por especificaciones: requisitos, diseno, tareas, implementacion y verificacion. Este enfoque evita construir pantallas sin contrato backend o endpoints sin consumidores reales. Cada modulo se ha documentado y verificado con gates tecnicos.

## 6.2 Gestion del codigo

El repositorio usa un monorepo Nx con commits convencionales (`feat:`, `fix:`, `docs:`, `test:`, `chore:`). Ejemplo: `feat(scanner): add offline cache sync endpoint`. Esta decision facilita cambios atomicos cuando una funcionalidad afecta a backend, cliente GraphQL, web y movil. Por ejemplo, una nueva query de GraphQL puede implementarse en Elixir, tiparse en `@zeny/api-client` y consumirse en una pantalla movil dentro de la misma rama.

## 6.3 Quality gates

La piramide de pruebas, los 27 tests E2E Playwright, la cobertura por superficie y las limitaciones (sin E2E movil, load tests pendientes) se documentan en el **capitulo 13**.

Los gates principales son:

- Compilacion backend con warnings como errores.
- Credo estricto para Elixir.
- Tests backend unitarios, integracion y property-based (StreamData).
- Tests E2E Playwright sobre web unificada y `/backoffice/*`.
- Typecheck TypeScript en paquetes y apps.
- Lint frontend.
- Tests moviles y property-based tests.
- Playwright para flujos web.
- Validacion Docker Compose y manifiestos de infraestructura.

## 6.4 Documentacion como parte del desarrollo

La documentacion no se deja para el final como una traduccion superficial del codigo. El proyecto mantiene `ROADMAP.md`, `CONTEXT.md`, `.kiro/specs`, steering rules y documentacion tecnica. Para la entrega academica, esta memoria transforma ese conocimiento tecnico en una narracion evaluable: problema, objetivos, metodologia, arquitectura, resultados y conclusiones.

## 6.5 Metodologia detallada de ejecucion

La metodologia real del proyecto combina desarrollo iterativo con especificacion previa. No se ha trabajado como una cascada rigida, pero tampoco como una sucesion improvisada de pantallas. Cada bloque importante parte de una pregunta: que problema resuelve, que contrato expone, que datos modifica, que riesgos introduce y como se verifica. Esta forma de trabajo se aproxima a un enfoque *Spec-Driven Development*: primero se describen requisitos y diseno, despues se implementa y finalmente se verifica contra criterios concretos.

El ciclo aplicado puede resumirse asi:

1. **Exploracion.** Identificar necesidad, contexto y restricciones. Ejemplo: el scanner debe funcionar aunque no haya internet.
2. **Requisito.** Convertir la necesidad en comportamiento verificable. Ejemplo: el scanner debe poder validar contra cache local y sincronizar despues.
3. **Diseno.** Definir arquitectura, tablas, endpoints, eventos, estados y riesgos.
4. **Implementacion.** Construir el cambio en la capa adecuada: contexto backend, schema GraphQL, REST, cliente web, app movil o infraestructura.
5. **Verificacion.** Ejecutar pruebas, typecheck, lint, validaciones de configuracion y revision manual de flujos.
6. **Documentacion.** Actualizar `CONTEXT.md`, `ROADMAP.md`, `.kiro/specs`, manuales o memoria segun el impacto.
7. **Cierre.** Registrar limitaciones, decisiones y elementos pendientes para no vender como completo lo que aun depende de credenciales, entorno o pruebas de campo.

Dentro de cada fase de `.kiro`, las tareas sin dependencias mutuas se agrupan en **olas (waves)** para ejecutarlas en paralelo; las dependientes esperan el checkpoint de la tarea previa. Esto reduce tiempo de desarrollo sin romper integridad del sistema.

```mermaid
flowchart LR
  subgraph fase [Fase N]
    W1[Ola 1: tareas paralelas]
    W2[Ola 2: depende de ola 1]
    W3[Ola 3: integracion]
  end
  W1 --> W2 --> W3
```

| Fase metodologica | Ejemplo en ZENY | Resultado esperado |
|---|---|---|
| Requisitos | Ticketing, OAuth, webhooks, scanner offline | Criterios de aceptacion claros |
| Diseno | Contextos Phoenix, tablas Ecto, contratos GraphQL/REST | Arquitectura antes de codigo |
| Construccion | API, web, mobile-user, mobile-manager | Funcionalidad integrada |
| Verificacion | Tests, typecheck, compose config, revision manual | Menos regresiones |
| Documentacion | Manual, memoria, README entrega, anexos | Entrega defendible |

La principal ventaja de esta metodologia es la trazabilidad. Si una pantalla movil necesita mostrar tickets, se puede rastrear hacia atras: operacion GraphQL, resolver, contexto de dominio, tabla, permisos, pruebas y documentacion. Esto evita que el proyecto sea una suma de piezas inconexas.

## 6.6 Uso responsable de asistencia por IA

Durante el desarrollo se han utilizado herramientas de asistencia para acelerar tareas de documentacion, exploracion y refactor. El uso de IA no sustituye la autoria ni la responsabilidad tecnica. La regla aplicada es que la direccion del proyecto, las decisiones de arquitectura, la validacion de resultados y la seleccion final de contenidos siguen siendo humanas.

En un TFG esto debe explicarse con honestidad. La asistencia puede ayudar a redactar borradores, encontrar inconsistencias, proponer listas de comprobacion o generar esqueletos, pero no puede validar por si sola que un sistema sea seguro, correcto o desplegable. Por eso la memoria se apoya en fuentes del repositorio (`STACK`, `CONTEXT`, `ROADMAP`, `.kiro`) y en verificaciones locales, no solo en texto generado.

| Uso aceptable | Riesgo | Control aplicado |
|---|---|---|
| Resumir contexto tecnico | Alucinacion o error | Verificar contra archivos del repositorio |
| Proponer estructura de memoria | Formato incompleto | Comparar con bases oficiales |
| Generar borradores | Falta de originalidad | Reescritura, revision y seleccion humana |
| Revisar riesgos | Exceso de generalidad | Conectar cada riesgo con ZENY |
| Sugerir alternativas | Stack incoherente | Mantener decisiones documentadas |

## 6.7 Explicacion tecnica y sencilla del metodo

**Explicacion tecnica.** La metodologia usa especificaciones como fuente de verdad. Cada funcionalidad tiene una dependencia entre requisitos, diseno, tareas, implementacion y pruebas. El monorepo permite coordinar cambios transversales; los gates detectan errores; y la documentacion registra decisiones para que la memoria no dependa de recuerdos sueltos.

**Explicacion sencilla.** Antes de construir una pieza, se decide que debe hacer y como se comprobara. Despues se implementa, se prueba y se documenta. Asi, cuando alguien pregunte por que existe una tabla, un endpoint o una app movil separada, la respuesta no es "porque si", sino porque responde a una necesidad concreta del proyecto.

## 6.8 Herramientas de trabajo y control

Nx es la herramienta que permite tratar ZENY como un monorepo organizado y no como una carpeta grande. Su valor esta en el grafo de dependencias: una modificacion en un paquete compartido puede afectar a web, mobile-user, mobile-manager o api-client. En lugar de ejecutar siempre todo, Nx permite razonar sobre proyectos afectados y mantener targets de lint, test, typecheck, build o dev por aplicacion. Para un TFG con varias superficies, esto ayuda a demostrar disciplina de ingenieria.

Docker Compose se utiliza para reproducir dependencias locales: PostgreSQL, Redis, Meilisearch, Mailhog, Jaeger y servicios auxiliares. Esta decision reduce la distancia entre "mi ordenador" y un entorno realista. No convierte la demo local en produccion, pero evita depender de instalaciones manuales y facilita que el tribunal o un evaluador puedan entender que servicios necesita el sistema.

GitHub Actions y la estrategia de CI/CD se documentan como control automatizado. En un proyecto real, cada cambio deberia pasar por lint, typecheck, tests y verificaciones de seguridad. En el TFG, la memoria recoge esa filosofia aunque la ejecucion final concreta dependa del entorno. El objetivo es que la calidad no sea una revision manual al final, sino una red de controles repetibles.

Playwright se usa para flujos de usuario en web y backoffice. Las pruebas unitarias comprueban funciones y dominios; Playwright comprueba que una persona pueda navegar, autenticarse, ver pantallas y ejecutar flujos relevantes. Es especialmente util para detectar errores de integracion: rutas protegidas, formularios, estados de carga, CORS o cambios visuales que no aparecen en tests de dominio.

StreamData y property-based testing tienen un papel especial. En vez de probar solo un ejemplo concreto, generan multiples casos y validan propiedades. Esto encaja con TOTP, QR, sincronizacion, validaciones y estados. Por ejemplo, un codigo valido debe verificarse dentro de su ventana; un codigo fuera de ventana debe rechazarse; una cola de scans no debe duplicar elementos sincronizados; una restriccion de unicidad debe sostenerse con entradas diversas.

Conventional commits y commits pequenos forman parte de la metodologia aunque la memoria no incluya el historial completo. Su utilidad es mantener intencion. Un `fix:` comunica correccion, un `feat:` comunica nueva funcionalidad, un `docs:` comunica documentacion. En proyectos academicos suele ignorarse esta capa, pero ayuda a reconstruir decisiones y separar cambios de producto, infraestructura y documentacion.

Kiro, specs y asistencia IA se emplean como soporte de planificacion y revision. La regla importante es que la IA no sustituye verificacion. Puede proponer estructura, detectar incoherencias o ayudar a redactar, pero el repositorio, las pruebas, los documentos fuente y la revision humana deciden. Esta memoria refleja esa postura: usar herramientas modernas sin abdicar del criterio tecnico.

La combinacion de estas herramientas responde a una idea sencilla: no basta con que el codigo exista. Hay que poder arrancarlo, probarlo, entenderlo, modificarlo y defenderlo. Un sistema que solo funciona en la cabeza de quien lo programo no es mantenible. ZENY intenta que el conocimiento quede distribuido entre codigo, tests, docs, specs y memoria.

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
    U --> MU[apps/mobile-user<br/>producto consumidor]
    U --> MD[apps/mobile-demo<br/>demo TFG]
    G[Gestor] --> MM[apps/mobile-manager<br/>producto escaner]
    G --> MD
    G --> WEB
    A[Admin] --> WEB
    WEB --> API[apps/api<br/>Phoenix + Absinthe GraphQL]
    MU --> API
    MM --> API
    MD --> API
    MM <--> CH[Phoenix Channels<br/>scanner:event:id]
    MD <--> CH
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
| `apps/mobile-demo` | App movil unificada para la demo del TFG (consumidor + manager/scanner) |
| `packages/api-client` | Operaciones GraphQL y cliente compartido |
| `packages/totp` | Criptografia TOTP, cache y validacion |
| `packages/ui` | Componentes web compartidos |
| `packages/mobile-ui` | Componentes y tokens moviles |
| `infrastructure` | Docker, Kubernetes, Terraform, scripts |
| `.kiro` | Requisitos, diseno, tareas y reglas tecnicas |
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
- App `mobile-demo`, superficie unificada para la defensa del TFG; reutiliza contratos del backend y expone flujos de comprador y escaner segun roles de compania.
- Arranque de demostracion: `scripts/start_demo.ps1` y `scripts/start_demo.sh` (documentado en `docs/DEMO_START.md`).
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

## 7.7 Vista C4 de componentes API

La arquitectura puede explicarse con el modelo C4: contexto, contenedores y componentes. La vista de contexto describe actores y sistemas externos; la vista de contenedores separa web, API, apps moviles y datos; la vista de componentes baja al interior del backend. Esta ultima es especialmente importante porque evita presentar Phoenix como una caja negra.

```mermaid
flowchart TB
    Endpoint[Phoenix Endpoint] --> Security[Plugs de seguridad<br/>CORS, CSRF, rate limit, auth]
    Security --> Absinthe[Absinthe Schema<br/>queries y mutations]
    Security --> Rest[REST Controllers<br/>scanner y webhooks]
    Absinthe --> Resolvers[Resolvers por dominio]
    Rest --> Controllers[Controladores operativos]
    Resolvers --> Contexts[Contextos ZENY]
    Controllers --> Contexts
    Contexts --> Repo[Ecto Repo]
    Contexts --> Jobs[Oban Workers]
    Contexts --> Channels[Phoenix Channels]
    Contexts --> External[Adaptadores externos]
    Repo --> Postgres[(PostgreSQL)]
    Jobs --> Postgres
    External --> Stripe[Stripe / pagos]
    External --> Search[Meilisearch]
    External --> Push[Email / SMS / Push]
```

La capa de transporte no contiene el negocio principal. Los resolvers traducen GraphQL a casos de uso, los controladores REST gestionan contratos operativos y los contextos mantienen las reglas de dominio. Esto permite que una regla como "un manager solo puede operar eventos de su compania" no dependa de si la peticion llego desde web, app movil o scanner.

## 7.8 Justificacion tecnologica del stack

La eleccion de Elixir/Phoenix se justifica por concurrencia, tolerancia a fallos y canales en tiempo real. En ticketing existen dos patrones de carga complicados: ventas con rafagas repentinas y validacion en puerta con muchas operaciones pequenas en poco tiempo. El modelo de procesos ligeros de la BEAM encaja con conexiones WebSocket, jobs y peticiones concurrentes. La referencia informal de DICE usando Elixir en ticketing reforzo que este patron no era puramente academico (bluehatbrit, 2022).

Next.js se selecciona para la web porque permite combinar rutas publicas, dashboard y backoffice en una unica aplicacion. El App Router facilita layouts diferenciados y renderizado adecuado segun pagina. La alternativa de mantener un backoffice separado se descarto en la fase final porque duplicaba autenticacion, despliegue, traducciones y estilos.

Expo y React Native permiten desarrollar dos apps moviles multiplataforma sin duplicar toda la logica de producto. La app de usuario prioriza compra, tickets y QR; la app manager prioriza camara, scanner, cache offline y sincronizacion. Separarlas evita que un comprador vea flujos de gestion y que un gestor opere desde una app cargada de funcionalidad irrelevante para puerta.

PostgreSQL es la fuente de verdad porque las compras y validaciones requieren transacciones, constraints, indices y consistencia. Redis se utiliza para cache, rate limiting, locks e idempotencia; no sustituye a PostgreSQL. Meilisearch se usa para busqueda full-text porque buscar eventos por texto y filtros no debe cargar siempre al motor transaccional. Oban se elige frente a colas Redis como Exq porque se integra con PostgreSQL, reduce infraestructura adicional y mantiene jobs durables junto a la misma base operativa; Exq queda como alternativa razonable si en el futuro interesara compatibilidad con ecosistemas tipo Sidekiq/Resque o una cola Redis dedicada (akira, s. f.).

Nx se justifica por el monorepo. Cuando cambia el esquema GraphQL, pueden verse afectados backend, paquete `api-client`, web y apps moviles. Un grafo de dependencias permite ejecutar tareas afectadas y mantener paquetes compartidos sin publicar versiones internas a un registro externo.

## 7.9 Alternativas tecnologicas descartadas

Una arquitectura no se entiende solo por las herramientas elegidas, sino tambien por las herramientas descartadas. En ZENY se priorizo una combinacion capaz de sostener concurrencia, tiempo real, consistencia transaccional, desarrollo multiplataforma y una defensa academica clara. Las alternativas evaluadas no son peores de forma absoluta; simplemente encajaban peor con las restricciones del proyecto.

Node.js con Express, NestJS o Fastify era una alternativa natural por ecosistema, velocidad de desarrollo y cercania con TypeScript. Habria facilitado compartir lenguaje entre frontend y backend. Sin embargo, el proyecto necesitaba explicar concurrencia, canales en tiempo real, jobs, tolerancia a fallos y dominio transaccional con un enfoque robusto. Phoenix aporta una plataforma integrada para HTTP, WebSockets, supervision, telemetria y procesos concurrentes. En un ticketing con rafagas de venta y scanner, esa integracion reduce complejidad accidental.

Java con Spring Boot tambien habria sido una opcion muy solida. Tiene madurez empresarial, seguridad, JPA, observabilidad, integraciones y una comunidad enorme. El motivo para descartarlo no fue falta de capacidad, sino coste de complejidad y expresividad para este TFG. Spring Boot puede ser excelente en equipos grandes, pero para un proyecto individual con varias aplicaciones cliente, el stack Phoenix permitia avanzar mas rapido sin renunciar a arquitectura seria. Ademas, Elixir facilita explicar sistemas concurrentes de una forma muy alineada con el problema.

Go se considero por despliegue simple, rendimiento y concurrencia. Un backend Go podria validar tickets con baja latencia y compilar en binarios pequenos. El coste estaria en construir o seleccionar mas piezas: GraphQL, jobs, WebSockets, validaciones, migraciones, telemetria y estructura de dominios. Para servicios concretos futuros, Go sigue siendo una alternativa atractiva; para el nucleo academico completo, Phoenix ofrecio mas bateria incluida.

Rust con Axum o Actix habria aportado seguridad de memoria y rendimiento. En un componente critico de validacion criptografica seria una opcion interesante. Sin embargo, el objetivo principal no era exprimir microsegundos, sino construir una plataforma completa y mantenible. Rust aumenta la curva de implementacion, especialmente cuando se combinan dominio, GraphQL, base de datos, jobs, integraciones externas y dos apps moviles. Como evolucion futura, un microservicio Rust para validacion masiva podria tener sentido si hubiera mediciones que lo justificaran.

En frontend, SvelteKit o Astro podrian haber reducido peso para paginas publicas. Astro seria especialmente valido para contenido estatico o marketing. Pero ZENY no es solo una web publica: incluye dashboard, backoffice, autenticacion, formularios, estado de compra y consumo de GraphQL. Next.js permite unificar rutas publicas, dashboard y backoffice con un ecosistema amplio, soporte de App Router y despliegue conocido. El coste es mayor complejidad en APIs async, cache y separacion server/client components, pero el beneficio compensa para una aplicacion operativa.

En movilidad, una alternativa seria desarrollar aplicaciones nativas separadas para Android e iOS. Eso daria control maximo de camara, almacenamiento seguro y rendimiento. El coste seria duplicar codigo y elevar mucho el alcance. Expo/React Native permite compartir patrones, acelerar iteracion y mantener una experiencia suficiente para demo tecnica. Para produccion extrema, se podria extraer el scanner a modulos nativos o usar librerias especificas cuando el hardware del recinto lo exigiera.

MongoDB fue descartado como base principal porque el dominio tiene invariantes relacionales fuertes: usuarios, roles por compania, eventos, tipos de entrada, ordenes, tickets, pagos, scan logs y auditoria. Se necesitan claves foraneas, transacciones, constraints e indices compuestos. PostgreSQL protege reglas que no deben depender solo de codigo de aplicacion. MongoDB podria encajar en catalogos flexibles o almacenamiento documental auxiliar, pero no como fuente de verdad del ticketing.

ClickHouse y TimescaleDB aparecen como opciones futuras, no como sustitutos iniciales. ClickHouse seria util para analitica pesada sobre millones de eventos, clicks, compras o scans. TimescaleDB encajaria para series temporales: escaneos por minuto, latencias, metricas de infraestructura o asistencia acumulada. En la fase actual, PostgreSQL mas Meilisearch cubren la necesidad principal. Introducir un motor analitico antes de tener volumen real seria sobredimensionar.

Para jobs, Exq se valoro como alternativa basada en Redis y compatible conceptualmente con colas tipo Sidekiq/Resque. Oban se eligio porque persiste trabajos en PostgreSQL, evita otra dependencia critica para durabilidad y se integra bien con Ecto. En ZENY, los jobs afectan a emails, webhooks, expiracion de ordenes, limpieza de tokens y tareas operativas; que esos jobs vivan cerca de la base transaccional simplifica la demo y la explicacion.

La conclusion arquitectonica es conservadora: el monolito modular Phoenix es correcto para un TFG y para una demo avanzada. Permite separar dominios sin multiplicar despliegues. Los microservicios no se descartan por ideologia; se posponen hasta que existan motivos medibles: equipos independientes, dominios con carga distinta, necesidad de aislamiento operativo o requisitos de latencia imposibles de cumplir dentro del monolito. Cambiar a microservicios sin esos motivos seria arquitectura teatral, no ingenieria.

## 7.10 Arquitectura de demostracion TFG (`start_demo`)

La defensa academica exige un stack reproducible en minutos, no un manual de veinte pasos dispersos. Para ello se documentan los scripts `scripts/start_demo.ps1` (Windows) y `scripts/start_demo.sh` (Linux/macOS/WSL), descritos en `docs/DEMO_START.md`. El flujo levanta, en orden: servicios Docker (PostgreSQL, Redis, Meilisearch, Mailhog, observabilidad), migraciones Ecto, seed de demo (`mix seed.demo`), reindexado de busqueda, servidor Phoenix, desarrollo web (`nx run web:dev` en el puerto 3000) y Expo `mobile-demo` con dev client en LAN.

**Explicacion tecnica:** no existe servidor backoffice en el puerto 3001. La administracion vive en `http://localhost:3000/backoffice`. El despliegue NAS (`scripts/deploy-nas.sh`) construye solo imagenes `zeny-api` y `zeny-web`; el backoffice es routing de la web unificada. El menu `start.ps1` (tecla T) delega en `start_demo` para el guion de defensa.

**Explicacion sencilla:** un solo comando prepara “todo el circo” para enseñar compra, ticket, escaner y panel de admin sin montar cinco terminales a mano.

| Servicio | URL local |
|---|---|
| API Phoenix | http://localhost:4000 |
| GraphiQL | http://localhost:4000/graphiql |
| Web (publico + dashboard + backoffice) | http://localhost:3000 |
| Backoffice | http://localhost:3000/backoffice |
| Mailhog | http://localhost:8025 |

```mermaid
sequenceDiagram
    participant Dev as Desarrollador
    participant Script as start_demo
    participant Docker as Docker Compose
    participant API as Phoenix API
    participant Web as Next.js web
    participant Expo as mobile-demo

    Dev->>Script: Ejecutar script
    Script->>Docker: up -d
    Script->>API: ecto.migrate + seed.demo + phx.server
    Script->>Web: web:dev :3000
    Script->>Expo: mobile-demo start (LAN)
    Note over Dev,Expo: Cuentas demo impresas al finalizar (ver anexo)
```

Las apps `mobile-user` y `mobile-manager` no se arrancan automaticamente en `start_demo`; son el producto ideal documentado en codigo y tests Jest. La demo oral prioriza `mobile-demo` por unificar comprador y escaner con los mismos contratos GraphQL y REST que el backend expone en produccion de laboratorio.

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

El dominio de autenticacion incluye registro, login, refresh token, OAuth, 2FA, OTP telefonico, sesiones y recuperacion de contrasena. Las claves de diseno son:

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

El flujo de compra movil replica el patron de la web: la app selecciona tipo de entrada y cantidad, el backend crea una orden pendiente y el proveedor de pago recibe la confirmacion desde el SDK movil. En Stripe, el diseno se adapta a Payment Sheet o Elements segun plataforma; el backend conserva el mismo contrato de orden, idempotencia y webhook.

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

El diseno contempla degradacion controlada: si no hay credenciales Firebase o Expo configuradas, la aplicacion no debe romper el login ni la compra. En modo demo esto permite presentar el flujo principal aunque las notificaciones esten deshabilitadas. En produccion, en cambio, habria que verificar permisos por plataforma, certificados iOS, configuracion Android, tokens caducados y reintentos.

## 8.28 Estado real de integraciones y limites

Para que la memoria sea evaluable y honesta, conviene separar lo implementado, lo preparado para demostracion y lo definido como arquitectura extensible.

| Area | Estado en el proyecto | Riesgo o limite |
|---|---|---|
| Stripe | Integracion principal de pagos con PaymentIntent, orden interna, idempotencia y webhook documentado | Requiere validacion end-to-end con claves de test reales y webhook publico antes de produccion |
| PayPal | Contrato previsto mediante `PaymentProvider`, Orders API y webhooks | Integracion completa con SDK y sandbox debe ejecutarse como linea futura si se exige demo real |
| Revolut Pay | Diseno compatible con Merchant API, orden y webhook | Necesita cuenta merchant, claves y entorno sandbox para certificacion |
| Google Pay | Disenado como metodo de pago que entrega token al backend/PSP | No sustituye a Stripe/PSP; requiere configuracion en Google Pay & Wallet Console |
| OAuth Google/Apple | Backend preparado y flujo movil/web documentado | Cada cliente debe verificarse con credenciales reales, redirect URIs y politica de plataforma |
| FCM/Expo Push | Arquitectura de token, preferencias y jobs preparada | En demo puede estar deshabilitado sin romper flujo; produccion requiere credenciales y pruebas por plataforma |
| Scanner offline | Diferenciador central: cache cifrada, validacion local y sync | La seguridad final depende de pruebas de campo, reloj del dispositivo y gestion de revocaciones |

Esta tabla no contradice la ambicion del proyecto; la aterriza. ZENY no pretende presentar todos los proveedores externos como si estuvieran certificados comercialmente. Presenta un nucleo funcional, un diseno de adaptadores razonable y una ruta clara para completar integraciones en entornos sandbox o produccion.

## 8.29 Profundizacion operativa del backend

El backend puede explicarse como una secuencia de responsabilidades. Una peticion entra por Phoenix, atraviesa plugs de seguridad y contexto, llega a un controlador REST o a Absinthe, se transforma en una llamada de dominio, ejecuta reglas mediante contextos, persiste datos con Ecto, emite eventos si procede, registra auditoria y devuelve una respuesta estructurada. Esta secuencia parece larga, pero evita mezclar capas. Un resolver GraphQL no decide por si solo si una entrada puede validarse; delega en el dominio de tickets/scanner, que conoce estados, roles, duplicidades y efectos secundarios.

En autenticacion, el backend combina varios mecanismos porque no todos los clientes tienen el mismo riesgo. La web usa cookies `httpOnly` cuando corresponde, las apps moviles trabajan con tokens Bearer y el scanner utiliza tokens especificos que no equivalen a una sesion de usuario completa. Esta separacion es critica. Un dispositivo de puerta no debe poder modificar perfil de usuario, administrar companias o acceder a backoffice. Su identidad operativa sirve para escanear en un evento concreto, sincronizar cache y recibir revocaciones.

El dominio `Accounts/Auth` contiene registro, login, refresh token, password reset, 2FA, OAuth, bloqueo de cuenta y gestion de sesiones. La decision de usar JWT RS256 separa clave privada y publica, lo que facilita validacion sin exponer la clave de firma. Los refresh tokens se tratan como credenciales sensibles: deben almacenarse como hashes, rotarse y revocarse. El objetivo no es que el login "funcione", sino que la sesion tenga un ciclo de vida razonable.

El dominio `Companies` define la capa multi-tenant. En una plataforma de eventos, una misma persona puede ser comprador, manager de una compania y soporte global bajo contextos distintos. Por eso los permisos no pueden ser una unica columna `role` en `users`. Se necesitan roles por compania, comprobacion de membresia y rutas restringidas. El backoffice global se diferencia de la gestion de una compania: soporte puede ver incidencias, pero eso no significa que todos los managers puedan ver datos de otras organizaciones.

El dominio `Events` y `Venues` conecta producto con persistencia. Un evento no es solo titulo y fecha. Incluye compania propietaria, venue, capacidad, visibilidad, estado de publicacion, imagenes, categorias, zona horaria y reglas de venta. La zona horaria importa porque un evento tiene hora local para el usuario, pero la base debe almacenar en UTC para evitar errores en cambios de horario o despliegues multi-region. La visibilidad evita publicar borradores por accidente.

El dominio `Tickets` es el mas delicado. Gestiona tipos de entrada, cantidades, ventanas de venta, ordenes, tickets individuales, secretos TOTP, estados, cancelaciones, scan logs y scanner tokens. Aqui la base de datos y el dominio deben colaborar: el dominio expresa reglas, pero la base protege invariantes como unicidad, relaciones y consistencia. La compra se debe ejecutar de forma atomica para no vender mas entradas de las disponibles; la validacion debe ser idempotente para que reintentos de red no generen estados incoherentes.

El dominio `Payments` se abstrae como adaptador porque las pasarelas tienen contratos distintos. Stripe se trata como integracion principal mediante PaymentIntent y webhooks. PayPal, Revolut, Google Pay o Apple Pay pueden modelarse como proveedores con la misma idea general: crear intencion, recibir confirmacion firmada, validar idempotencia y actualizar orden. Lo que no debe hacerse es acoplar el ciclo de vida interno de la orden a una unica libreria externa. Si el proveedor cambia, ZENY debe conservar su modelo interno.

El dominio `Search` usa Meilisearch para descargar a PostgreSQL de busquedas textuales. La base transaccional no debe convertirse en motor de busqueda si el volumen crece. Aun asi, se documenta fallback a PostgreSQL porque la busqueda no debe tumbar el sistema. Si Meilisearch cae, se puede degradar con filtros basicos. Esta degradacion puede ser menos rica, pero mantiene servicio.

El dominio `Audit` registra operaciones sensibles: cambios de roles, acciones administrativas, validaciones de scanner, eventos de seguridad y mutaciones relevantes. La auditoria no esta para decorar dashboards; esta para responder preguntas cuando algo falla: quien cambio un estado, cuando se valido una entrada, desde que dispositivo, con que resultado y que conflicto aparecio. En un sistema de acceso fisico, esa trazabilidad tiene valor operativo y legal.

GraphQL se utiliza para las aplicaciones web y moviles porque cada pantalla puede necesitar una composicion distinta de datos. Una pantalla de detalle de evento necesita evento, venue, tipos de entrada y estado de compra; un dashboard necesita eventos de una compania y metricas; una vista de tickets necesita entradas activas del usuario. GraphQL permite pedir esa forma de datos sin crear endpoints REST especificos para cada pantalla. El coste es que debe protegerse: paginacion cursor, limites de profundidad/complejidad, Dataloader, errores estructurados e introspeccion controlada.

REST se mantiene donde tiene sentido: scanner y webhooks. Un webhook de Stripe no necesita la flexibilidad de GraphQL; necesita una ruta estable, firma verificable, idempotencia y respuesta clara. Un scanner en puerta necesita endpoints simples, rapidos y predecibles: activar, verificar, sincronizar y refrescar cache. Esta convivencia de GraphQL y REST no es incoherente; es una decision de contrato. GraphQL para clientes ricos, REST para integraciones operativas.

La observabilidad backend cierra el circulo. Health checks indican si el servicio responde; metricas permiten ver latencia, errores, cache hits, jobs y uso de recursos; trazas ayudan a seguir una peticion entre Phoenix, Ecto, Oban y servicios externos; logs estructurados permiten busquedas por request id o evento. Sin observabilidad, un sistema puede funcionar en local y ser imposible de diagnosticar en demo o produccion.

Explicacion sencilla: el backend es la fuente de verdad. Las apps muestran pantallas, pero el backend decide si una persona puede entrar, si un pago activa tickets, si un rol permite administrar un evento y si un scanner debe aceptar o rechazar una entrada. Por eso el backend de ZENY no es un "CRUD grande"; es el lugar donde viven las reglas que protegen dinero, aforo, identidad y seguridad.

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

## 9.6 Dominios, migraciones y rendimiento

La base de datos se organiza por dominios de negocio, no por pantallas. El dominio de identidad contiene usuarios, sesiones, refresh tokens y mecanismos de seguridad. El dominio multi-tenant contiene companias y roles por compania. El dominio de eventos contiene venues, eventos, categorias y estados de publicacion. El dominio de tickets contiene tipos de entrada, ordenes, tickets, scanner tokens y scan logs. La auditoria y los jobs son dominios transversales que permiten reconstruir actividad y ejecutar procesos asincronos.

| Dominio | Decision de modelado | Motivo |
|---|---|---|
| Identidad | `password_hash` nullable para cuentas OAuth-only | Permite usuarios federados sin contrasena local |
| Multi-tenant | Roles asociados a `company_id` | Un usuario puede ser manager en una compania y comprador en otra |
| Eventos | Estados de visibilidad | Permite borrador, publicacion, archivo y control editorial |
| Ordenes | Estado pendiente/pagada/fallida/expirada | Refleja el ciclo real de pago y reserva |
| Tickets | Estado activo/usado/cancelado/revocado | Separa compra, uso y operaciones antifraude |
| Scanner | Tokens separados de usuarios | Un dispositivo de puerta no necesita permisos completos de cuenta |
| Scan logs | Registro de cada intento | Auditoria, soporte y resolucion de conflictos |

Las migraciones de Ecto siguen una regla conservadora: cambios pequenos, reversibles cuando sea razonable y con constraints en base de datos para invariantes criticas. No basta con validar en la aplicacion; la base debe rechazar estados imposibles, como emails duplicados, referencias inexistentes o relaciones que rompan el aislamiento por compania. Esta defensa es especialmente importante porque ZENY tiene multiples clientes: web, apps y endpoints REST.

La estrategia de indices se relaciona con consultas reales: login por email, listados por compania, eventos por estado y fecha, tickets por evento, ordenes por usuario y scan logs por ticket/scanner. En GraphQL, el riesgo de relaciones anidadas se mitiga con Dataloader para evitar N+1. En lugar de ejecutar una consulta por cada entidad hija, Dataloader agrupa identificadores dentro del mismo ciclo de resolucion y reduce el numero de accesos a base de datos.

PostgreSQL tambien permite campos JSONB donde la flexibilidad aporta valor, por ejemplo preferencias, settings de compania o metadatos de proveedor. Esa flexibilidad se usa con cuidado: no se convierte todo en JSON porque se perderian constraints, joins e indices claros. La regla del proyecto es almacenar como relacional lo que forma parte del dominio principal y reservar JSONB para configuracion o metadatos extensibles.

## 9.7 Diseno detallado de tablas e invariantes

La tabla `users` representa la identidad principal. Su responsabilidad es almacenar datos minimos de cuenta, credenciales derivadas y preferencias basicas. No debe almacenar tokens en claro ni mezclar roles globales con roles por compania. Sus invariantes principales son unicidad de email, normalizacion de credenciales y estados coherentes de verificacion. Un riesgo evitado por este diseno es que una cuenta OAuth-only tenga que inventar una contrasena local o que un usuario pueda duplicarse por diferencias de mayusculas/minusculas en email.

`sessions` y `refresh_tokens` modelan continuidad de autenticacion. La sesion describe el dispositivo o contexto; el refresh token permite renovar access tokens de vida corta. El refresh token debe almacenarse como hash, no como valor recuperable. Asi, si la base se filtrara, el atacante no podria usar directamente los tokens. Las relaciones con usuario permiten revocar sesiones por cambio de contrasena, cierre de sesion global o incidente.

`companies` representa organizaciones que publican eventos. Su responsabilidad es aislar datos y permitir multi-tenancy. El slug unico facilita URLs publicas y administracion. `user_company_roles` une usuarios con companias y roles concretos. Esta tabla es mas importante de lo que parece: evita que el permiso sea global cuando en realidad depende del organizador. Un usuario puede ser administrador de una compania y comprador normal en otra.

`venues` describe recintos. Su responsabilidad no es solo guardar una direccion, sino vincular capacidad, ubicacion y contexto fisico al evento. La capacidad del venue puede condicionar tipos de entrada o validaciones futuras. Si se modelara el venue como texto libre dentro del evento, se perderia reutilizacion, consistencia y posibilidad de analitica por recinto.

`events` es el centro editorial y comercial. Incluye compania, venue, titulo, fechas, estado de visibilidad, slug, imagenes y metadatos. Sus invariantes evitan publicar eventos sin informacion minima o mostrar borradores. Indices por compania, estado y fecha permiten dashboards y marketplace. El evento funciona como frontera de permisos para managers, tickets y scanner tokens.

`ticket_types` define productos vendibles: nombre, precio, moneda, cupo, ventanas de venta y estado. Su responsabilidad es separar "que se vende" de "que ticket individual recibe una persona". Esta separacion permite comprar dos entradas del mismo tipo y generar dos tickets distintos. Los invariantes evitan cantidades negativas, ventas fuera de ventana o precios incoherentes.

`orders` representa la intencion de compra. Puede estar pendiente, pagada, expirada, cancelada o fallida segun el ciclo de pago. Debe incluir idempotency key o referencia de proveedor para tolerar reintentos. El riesgo principal que evita es duplicar tickets si el usuario refresca, si Stripe reintenta webhook o si la red falla despues del pago.

`tickets` representa cada derecho individual de acceso. Esta tabla contiene relacion con orden, evento, tipo de ticket, propietario, estado, hash/identificador QR y secreto TOTP o material asociado. La entrada puede estar activa, usada, cancelada, revocada o expirada. Su invariante mas importante es que una misma entrada no puede validarse dos veces como valida sin registrar conflicto.

`scanner_tokens` identifica dispositivos o sesiones de scanner. No es una sesion humana. Debe estar asociado a evento, tener estado, expiracion, hash del token y capacidad de revocacion. Esta separacion limita el dano si un dispositivo de puerta se pierde. Un scanner revocado no debe poder refrescar cache ni enviar validaciones aceptadas.

`scan_logs` guarda cada intento de validacion. Su responsabilidad es historica y forense: ticket, evento, scanner, hora, resultado, modo online/offline, motivo de rechazo y metadatos no sensibles. No se debe registrar informacion innecesaria del usuario en puerta. Estos logs permiten explicar duplicados, conflictos entre scanners offline y errores de operacion.

`audit_logs` registra cambios sensibles de administracion y seguridad. A diferencia de `scan_logs`, no se limita a la puerta de acceso. Puede cubrir roles, backoffice, cambios de evento, configuracion y acciones privilegiadas. La invariabilidad logica de auditoria es fundamental: no debe ser facil borrar una accion incomoda sin dejar rastro.

`oban_jobs` pertenece a la infraestructura de procesos asincronos. Aunque no sea una tabla de negocio directa, sostiene emails, webhooks, expiraciones, limpiezas y tareas de mantenimiento. Que los jobs esten persistidos permite reintentar y diagnosticar. En ticketing, los procesos asincronos no son secundarios: un webhook tardio o una expiracion de orden puede cambiar la experiencia del comprador.

## 9.8 Ciclo de vida persistente del ticket

El ciclo empieza en `ticket_types`. El organizador define cuantos tickets de un tipo existen, precio y ventanas de venta. Cuando el usuario compra, se crea una `order` que reserva cantidad de forma atomica. Si la orden queda pendiente, el stock no debe quedar bloqueado indefinidamente; por eso existe expiracion. Si el pago se confirma, la orden pasa a pagada y se generan entradas individuales en `tickets`.

Cada ticket activo recibe material criptografico para QR dinamico. Ese material no se expone como secreto en el QR. La app de usuario genera o presenta un payload temporal que permite al scanner verificar que el ticket es legitimo en la ventana actual. La persistencia conserva el estado del ticket y permite que un scanner online consulte al backend antes de aceptar entrada.

Cuando una entrada se valida online, el backend comprueba identidad del scanner, evento, estado del ticket, ventana TOTP, duplicidad y revocacion. Si todo es correcto, marca el ticket como usado o registra la validacion segun el modelo de estado, crea `scan_log` y emite eventos por Phoenix Channels. Si la entrada ya estaba usada, no basta con devolver error; hay que registrar intento duplicado para soporte y antifraude.

Cuando se valida offline, el scanner trabaja con una cache autorizada y cifrada. La base de datos no participa en ese instante, pero sigue siendo la fuente de verdad final. El dispositivo guarda una cola local de scans pendientes. Al reconectar, sincroniza esos eventos. Si dos scanners aceptaron el mismo ticket offline, el servidor aplica la regla de primer timestamp y marca el resto como conflicto. Esta regla no elimina el problema fisico si dos personas ya entraron, pero lo hace auditable y permite actuar.

La revocacion interrumpe el ciclo normal. Un ticket o scanner puede invalidarse por devolucion, incidencia, fraude o perdida de dispositivo. Online, la revocacion puede propagarse con Channels. Offline, solo se aplica cuando el dispositivo refresca cache o sincroniza. Esta limitacion es inherente a cualquier sistema offline y debe explicarse: no se puede recibir informacion nueva sin red.

## 9.9 Explicacion sencilla del modelo de datos

La base de datos no es un almacen pasivo. En ZENY actua como una segunda linea de defensa. El codigo intenta hacer lo correcto, pero la base impide que ciertos errores se consoliden: emails duplicados, roles sin compania, tickets sin evento, ordenes sin usuario, logs sin referencia o estados imposibles.

La idea sencilla es esta: una entrada no es una imagen QR; es una cadena de hechos. Alguien creo un evento, definio un tipo de entrada, un usuario hizo una orden, un proveedor confirmo o rechazo pago, el sistema genero un ticket, una app mostro un QR temporal, un scanner intento validarlo y el backend registro el resultado. Si esa cadena se modela bien, se puede auditar. Si se modela mal, solo quedan pantallas bonitas y poca capacidad de explicar incidentes.

Por eso PostgreSQL encaja mejor que una base puramente documental para el nucleo. El dominio tiene relaciones fuertes y consecuencias reales. Vender una entrada de mas, aceptar un ticket revocado o mezclar datos entre companias no son errores esteticos; son fallos de negocio. La base ayuda a que esos fallos sean mas dificiles.

# 10. Conexion con aplicaciones web y moviles

## 10.1 Web unificada

La web Next.js concentra marketplace publico, dashboard de usuario/gestor y backoffice. El backoffice vive bajo `/backoffice/*`, protegido por roles globales. Esta consolidacion elimina un despliegue separado y reduce duplicacion de autenticacion, traducciones y componentes.

## 10.2 App movil de consumidor (`mobile-user`, producto ideal)

`apps/mobile-user` es la aplicacion Expo orientada al comprador en un despliegue real: registro, login, descubrimiento de eventos, compra, consulta de tickets y presentacion del QR dinamico. Consume GraphQL mediante Apollo y `@zeny/api-client`; los tokens viven en almacenamiento seguro del dispositivo. El QR rota cada 30 segundos segun TOTP. En la sesion de verificacion documentada en esta memoria, la suite Jest del proyecto reporto **87 tests en verde** (16 suites), cubriendo pantallas, stores y flujos de autenticacion.

**Explicacion sencilla:** es la app que usaria un asistente para comprar y mostrar su entrada en la puerta, separada del codigo de escaner para no mezclar permisos.

## 10.3 App movil de gestor y escaner (`mobile-manager`, producto ideal)

`apps/mobile-manager` concentra gestion operativa y modo escaner: eventos de la compania, activacion con token de escaner independiente del JWT de usuario, validacion online via REST, cache cifrada offline, cola SQLite y sincronizacion con regla first-scan-wins. Phoenix Channels propagan revocaciones cuando hay red. La verificacion local documento **42 tests Jest en verde** (11 suites), incluyendo property tests de cifrado de cache.

**Explicacion sencilla:** es la app del personal de puerta y del manager que necesita camara, modo sin internet y respuestas inmediatas.

## 10.4 Cliente API compartido

`@zeny/api-client` evita duplicacion de queries y tipos. Cuando el schema cambia, se regeneran operaciones y los errores aparecen en compilacion, no en runtime. Esto mejora calidad y reduce divergencias entre clientes.

## 10.5 Flujo del comprador

El comprador entra por la web, por `mobile-user` o, en la defensa, por `mobile-demo`. Su recorrido principal es:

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

## 10.9 Experiencia de usuario por perfil

La arquitectura de clientes responde a perfiles distintos. El comprador necesita descubrir eventos, entender precio y disponibilidad, completar compra, recibir tickets y mostrar un QR claro en la puerta. Para este perfil, la aplicacion debe minimizar friccion: busqueda, detalle del evento, seleccion de entradas, confirmacion, ticket y soporte basico. La complejidad criptografica queda oculta; el usuario no necesita saber que existe TOTP, solo que su entrada cambia y es mas segura.

El gestor de eventos necesita controlar publicacion, ventas, venues, estadisticas y operacion de puerta. Su experiencia se divide entre escritorio y movil. En web puede gestionar datos con mas espacio: formularios, tablas, filtros, auditoria y configuracion. En mobile-manager necesita acciones rapidas: seleccionar evento, activar scanner, ver estado de conexion, escanear, interpretar resultado y sincronizar. La misma persona puede usar ambos entornos, pero no para las mismas tareas.

El operador de puerta tiene un contexto aun mas exigente. Trabaja con ruido, colas, poca luz, presion y posibles fallos de red. Por eso la pantalla de scanner debe ser inmediata: camara visible, estado online/offline, resultado grande, color claro, haptica, mensaje corto y accesibilidad. Un error tecnico largo no ayuda en puerta; debe guardarse para soporte. La UI operativa debe responder a la pregunta: entra o no entra?

El administrador de backoffice tiene otro objetivo: supervision y soporte. Necesita ver usuarios, companias, auditoria, salud del sistema y posibles incidencias. No deberia tener flujos mezclados con compra. Por eso `/backoffice/*` queda protegido y separado. Aun estando dentro de la misma app Next.js, su modelo mental es distinto: no compra tickets, gobierna la plataforma.

En producto, `mobile-user` y `mobile-manager` permanecen separadas: un comprador no deberia cargar pantallas de escaner ni tokens de puerta; un manager no necesita marketplace como flujo principal durante el evento. Esa separacion reduce superficie de ataque y simplifica permisos. Para la **defensa del TFG**, `mobile-demo` unifica ambos recorridos en una sola app Expo, desbloqueando funciones de manager segun `companyRoles` del usuario autenticado, sin sustituir el diseno de dos apps en un despliegue comercial.

En terminos de accesibilidad, la plataforma contempla textos legibles, estados no dependientes solo del color, touch targets adecuados y `prefers-reduced-motion` en web (ver §15.19). En scanner, la accesibilidad exige feedback inmediato y mensajes cortos. En backoffice, tablas escaneables y filtros razonables.

La experiencia de usuario es parte de la arquitectura: el diseno visual debe comunicar estado online/offline, rotacion del QR y salud de la API sin obligar a leer documentacion interna.

## 10.10 App movil de demostracion (`mobile-demo`)

`apps/mobile-demo` se anadio en la fase final (mayo 2026) como **superficie unica para la defensa**, no como reemplazo de las apps de producto. Reutiliza los mismos contratos: GraphQL para cuenta, eventos, compra y tickets; REST de escaner para activacion, verificacion y sync; Channels para revocaciones. La UI adopta estetica liquid-glass coherente con la landing y el backoffice.

**Alcance funcional:**

- Registro e inicio de sesion contra la API local.
- Listado y detalle de eventos; compra demo con orden real y confirmacion via webhook mock Stripe (`/api/v1/webhooks/stripe` con `payment_intent.succeeded`), sin SDK nativo de Stripe en el movil.
- Visualizacion de ticket y QR dinamico TOTP.
- Banner o aviso cuando `/health` de la API no responde.
- Modo manager condicionado a roles de compania: activacion de escaner con token (`FEST01`, etc.), validacion online/offline y cola de sincronizacion.

**Limitaciones explicitas (no inventar mas):** orientada a localhost/LAN y dev client; no publicacion en stores en esta entrega; no sustituye la cobertura E2E automatizada de las apps de producto.

```mermaid
flowchart LR
    subgraph demo [mobile-demo]
        C[Flujo consumidor]
        M[Flujo manager / scanner]
    end
    API[Phoenix API]
    C -->|GraphQL purchase + webhook mock| API
    M -->|REST scanner + Channels| API
```

**Explicacion sencilla:** una sola app en el movil del tribunal para comprar una entrada y escanearla despues, demostrando que el backend “grande” sostiene todo.

## 10.11 Web: experiencia de defensa (liquid-glass, i18n, salud API)

La web unificada recibio en mayo 2026 un pase visual **liquid-glass** (glassmorphism) en landing (`/`), dashboard y `/backoffice/*`: utilidades CSS (`liquid-glass`, `gradient-border`, `mesh-gradient`), animaciones con Framer Motion bajo `MotionConfig` y politica global de `prefers-reduced-motion`. Se anadio internacionalizacion de secciones de marketing, banner global de salud de API (`/health` con store compartido para evitar doble polling) y banner de **consentimiento de cookies** alineado con RGPD (cap. 11.10).

La landing de marketing expone hero animado, catalogo de eventos y mensajes de confianza; el backoffice comparte layout, sidebar y dashboard con cache `cache-and-network` para reducir latencia percibida en desarrollo. Los detalles de bugs corregidos (secciones invisibles con reduced motion, bucles de refresh, ruido de red en localhost) se documentan en §15.19.

## 10.12 Flujo de defensa recomendado

El guion operativo completo vive en `docs/DEMO_SCRIPT.md` y `docs/MOBILE_DEMO_CHEATSHEET.md`. Resumen para la memoria:

1. Ejecutar `start_demo` con Docker y seeds.
2. Comprobar `http://localhost:3000` y banner de API en verde.
3. Entrar como usuario demo (`javier.moreno@gmail.com`), comprar entrada en web o `mobile-demo`, abrir QR.
4. Entrar como manager (`pablo.ruiz@nochesdeverano.es`), activar escaner con token `FEST01`, escanear QR valido.
5. Opcional: cortar red, escanear en offline, reconectar y mostrar sync.
6. Mostrar `/backoffice` con superadmin para auditoria o salud del sistema.

Las credenciales detalladas se listan en el anexo 19 para no repetir contrasenas en el cuerpo principal.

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

## 11.5 Autenticacion, RBAC, validacion y rate limiting

La autenticacion combina varios mecanismos porque cada superficie tiene riesgos distintos. En web, las cookies `httpOnly` reducen exposicion de tokens frente a XSS. En movil, el almacenamiento seguro del dispositivo evita guardar credenciales en texto plano. En backend, los access tokens tienen vida corta y los refresh tokens se rotan para reducir el impacto de una filtracion. Las contrasenas se almacenan con bcrypt y coste minimo 12, evitando hashes rapidos no adecuados para credenciales humanas.

El modelo RBAC se divide en roles globales y roles por compania. Un `SUPERADMIN` opera a nivel plataforma, mientras que `COMPANY_ADMIN` y `MANAGER` actuan dentro de una compania concreta. Esta separacion es esencial: un gestor puede tener permisos sobre un evento de su empresa sin poder acceder a datos de otros tenants. El control se aplica en backend, no solo en menus de la interfaz.

La validacion de entrada se ejecuta en dos capas. En cliente, zod o validadores equivalentes ayudan a mejorar experiencia y mostrar errores rapidos. En servidor, Ecto changesets son la defensa real: normalizan, validan y rechazan datos invalidos antes de persistir. Las consultas a base de datos se realizan mediante Ecto y parametros, evitando interpolacion SQL manual.

El rate limiting protege login, OTP, webhooks, busquedas y endpoints sensibles. Hammer con backend Redis permite compartir contadores entre procesos y nodos, lo que encaja con despliegues horizontales. El backend Redis de Hammer se describe como un wrapper sobre Redix para usar Redis como almacenamiento de contadores de rate limit, con consideraciones sobre pipelining y conexiones (ExHammer, s. f.). En ZENY esto encaja con la necesidad de limitar intentos sin depender de memoria local de un unico nodo.

La proteccion anti-scraping no se resuelve con una unica tecnica. Combina limites por IP, por usuario, por endpoint, auditoria de patrones sospechosos y degradacion de busqueda cuando hay abuso. En ticketing esto tiene impacto directo: un bot que acapara inventario no solo degrada rendimiento, tambien afecta a la equidad de compra.

## 11.6 Modelo de amenazas y superficie de ataque

La ciberseguridad de ZENY se aborda desde un modelo de amenazas, no como una coleccion de controles aislados. El sistema contiene activos con valor economico y personal: cuentas, sesiones, datos de companias, eventos, ordenes, tickets, secretos TOTP, scanner tokens, logs de escaneo, webhooks de pago, claves de proveedores y configuracion de infraestructura. Proteger solo el login seria insuficiente; un atacante podria buscar abuso en compra, webhooks, GraphQL, scanner offline, backoffice o almacenamiento movil.

| Activo | Riesgo principal | Impacto | Control principal |
|---|---|---|---|
| Cuenta de usuario | Robo de credenciales | Acceso a tickets y datos personales | bcrypt, lockout, 2FA, refresh rotation |
| Cuenta admin/backoffice | Escalada de privilegios | Acceso masivo a datos y operaciones | RBAC global, auditoria, gates backend |
| Compania/tenant | Acceso cruzado | Filtracion entre organizadores | `company_id`, roles por compania, queries filtradas |
| Orden de compra | Manipulacion de estado | Tickets activados sin pago | Webhooks firmados, idempotencia, estados explicitos |
| Ticket | Duplicacion o reventa fraudulenta | Perdida economica y conflicto en puerta | TOTP, scan logs, revocacion, first-scan-wins |
| Scanner token | Dispositivo comprometido | Validaciones indebidas | Token separado, hash en DB, alcance por evento |
| Cache offline | Exfiltracion | Validacion fraudulenta o analisis de tickets | AES-256-GCM, almacenamiento seguro, scope minimo |
| API GraphQL | Query costosa o abuso | Degradacion de servicio | Profundidad/complejidad, rate limit, Dataloader |
| Webhook externo | Evento falso o repetido | Pago duplicado o activacion indebida | Firma, timestamp, idempotencia, workers |
| Secretos | Filtracion de claves | Compromiso transversal | Variables seguras, no logging, rotacion |

Aplicando STRIDE, las amenazas se pueden agrupar asi:

| Categoria STRIDE | Ejemplo en ZENY | Mitigacion |
|---|---|---|
| Spoofing | Suplantar usuario o scanner | JWT RS256, scanner tokens separados, verificacion OAuth |
| Tampering | Manipular payload de QR o webhook | Firmas, TOTP, HMAC de proveedor, validaciones servidor |
| Repudiation | Negar una accion de scan o admin | Audit logs, request id, scan logs inmutables |
| Information disclosure | Filtrar PII, tickets o secretos | Minimizacion, SecureStore, cookies `httpOnly`, no logs sensibles |
| Denial of service | Saturar login, busqueda o GraphQL | Rate limits, query limits, cache, degradacion controlada |
| Elevation of privilege | Manager accede a otra compania | RBAC backend, checks de membresia, aislamiento por tenant |

El proyecto se alinea conceptualmente con OWASP Top 10, OWASP API Security Top 10 y OWASP ASVS. Top 10 ayuda a razonar sobre categorias de riesgo conocidas; API Security Top 10 aterriza amenazas propias de APIs; ASVS sirve como guia de controles verificables para autenticacion, sesion, autorizacion, validacion y configuracion (OWASP Foundation, 2023a, 2023b).

## 11.7 Seguridad API, GraphQL, webhooks y clientes moviles

GraphQL aporta flexibilidad, pero tambien cambia la superficie de ataque. Un endpoint unico puede resolver queries muy distintas, por lo que no basta con proteger rutas. ZENY aplica autenticacion por contexto, autorizacion por resolver/caso de uso, limites de profundidad y complejidad, paginacion cursor-based y Dataloader para evitar N+1. En produccion, la introspeccion debe restringirse o deshabilitarse cuando no sea necesaria. Los errores devueltos al cliente deben ser estructurados, pero no revelar trazas, queries internas ni detalles de infraestructura.

| Riesgo GraphQL | Control |
|---|---|
| Query demasiado profunda | Limite de profundidad antes de ejecutar resolvers |
| Query muy costosa | Analisis de complejidad y coste por conexiones |
| N+1 | Dataloader y consultas agregadas |
| Datos de otro tenant | Checks de `company_id` y membresia en contexto |
| Enumeracion | Errores genericos y rate limit |
| Mutaciones sensibles | Autenticacion, RBAC, auditoria e idempotencia |

Los webhooks de pago son otra superficie critica porque llegan desde sistemas externos. La regla de seguridad es no confiar en el cuerpo de la peticion hasta verificar firma, timestamp, proveedor y repeticion. Despues de aceptar un webhook, el procesamiento debe ser idempotente y asincrono: responder rapido al proveedor y delegar efectos a un worker. Asi se evitan timeouts, duplicados y activaciones dobles de tickets.

```mermaid
sequenceDiagram
    participant Provider as Proveedor pago
    participant API as Webhook REST
    participant Verify as Verificacion firma
    participant Idem as Idempotencia
    participant Job as Oban worker
    participant DB as PostgreSQL

    Provider->>API: evento firmado
    API->>Verify: validar firma, timestamp y proveedor
    Verify-->>API: valido / invalido
    API->>Idem: comprobar event_id
    Idem-->>API: nuevo / repetido
    API->>Job: encolar procesamiento
    API-->>Provider: 200 OK
    Job->>DB: transicion de order/tickets
```

En web, la seguridad se apoya en cookies `httpOnly`, CSRF para acciones sensibles, CSP, sanitizacion de entradas y no uso de `localStorage` para tokens sensibles. En movil, las credenciales deben almacenarse en SecureStore/Keychain/Keystore, y la app debe tolerar refresh token expirado, revocacion de sesion y perdida de conectividad. Para scanner, la app manager usa una via de autenticacion separada: el scanner token no debe poder consultar perfil, cambiar roles ni operar como usuario completo.

Las guias OWASP Mobile Application Security Verification Standard son utiles como referencia para almacenamiento seguro, criptografia local, comunicacion de red y proteccion de secretos en apps moviles (OWASP Foundation, 2024). En ZENY esto se traduce en no guardar secretos en AsyncStorage plano, no registrar tokens en logs, validar certificados TLS en entornos reales y limitar la informacion incluida en el QR.

## 11.8 Privacidad, secretos, auditoria e incident response

ZENY trata datos personales y operativos: nombre, email, sesiones, compras, eventos, tickets y logs de actividad. La estrategia de privacidad se basa en minimizacion y separacion de responsabilidades. El QR no necesita contener nombre, email ni precio; el scanner no necesita actuar como usuario; el backoffice no debe devolver mas datos de los necesarios; y los logs deben eliminar o enmascarar tokens, secretos, emails completos cuando sea posible y payloads sensibles.

La gestion de secretos incluye claves JWT, `SECRET_KEY_BASE`, secretos de webhook, claves OAuth, claves de pago, credenciales SMTP/SMS/push y secretos TOTP. Estos valores no deben aparecer en repositorio, capturas, logs, errores ni documentacion publica. En demo se pueden usar credenciales falsas o de test, pero la memoria debe dejar claro que produccion requiere rotacion, segregacion por entorno y control de acceso.

| Secreto | Riesgo | Practica recomendada |
|---|---|---|
| JWT private key | Emision de tokens falsos | Gestion por entorno, rotacion, permisos minimos |
| Refresh tokens | Secuestro de sesion | Almacenados como hash, rotacion e invalidacion |
| Stripe/webhook secret | Eventos falsos | No logging, rotacion y verificacion de firma |
| OAuth client secret | Suplantacion de app | Variables protegidas y redirect URIs estrictos |
| TOTP ticket secret | Falsificacion de tickets | Cifrado/almacenamiento seguro y acceso restringido |
| Scanner token | Validaciones indebidas | Hash en DB, scope por evento y revocacion |

La auditoria no se limita a depurar. Es un control de seguridad y de soporte. Debe responder quien hizo que, cuando, desde donde, sobre que recurso y con que resultado. ZENY registra cambios de rol, operaciones de backoffice, eventos de autenticacion, acciones sobre companias, revocaciones, escaneos y webhooks. La auditoria debe ser resistente a manipulacion desde la aplicacion: no se debe exponer una mutacion que borre logs sensibles sin procedimiento administrativo y sin dejar rastro.

Un plan minimo de incident response para ZENY incluiria:

1. **Deteccion.** Alertas por errores, intentos de login, picos de scans fallidos, webhooks invalidos o cambios administrativos raros.
2. **Contencion.** Revocar sesiones, scanner tokens, claves de proveedor o acceso de usuarios afectados.
3. **Erradicacion.** Corregir configuracion, cerrar endpoint, parchear dependencia o rotar secreto.
4. **Recuperacion.** Restaurar servicio, comprobar integridad de ordenes/tickets y monitorizar recurrencia.
5. **Lecciones aprendidas.** Documentar causa raiz, impacto, controles fallidos y medidas preventivas.

Este plan es proporcional al TFG. No convierte la plataforma en un sistema certificado, pero demuestra que la seguridad se entiende como ciclo de vida: diseno, implementacion, operacion, respuesta y mejora continua. Las guias de identidad digital de NIST SP 800-63B aportan criterios utiles sobre autenticadores, sesiones y gestion de credenciales (National Institute of Standards and Technology, 2024).

## 11.9 Seguridad por capas y escenarios de abuso

La seguridad de ZENY se plantea como defensa en profundidad. No hay una unica barrera que resuelva todo. Si falla un control, otro debe reducir el impacto. La primera capa es transporte: HTTPS, HSTS y configuracion segura en produccion. La segunda es identidad: contrasenas con bcrypt, JWT RS256, refresh rotation, 2FA y bloqueo ante abuso. La tercera es autorizacion: roles globales, roles por compania, scanner tokens separados y comprobacion de membresia. La cuarta es validacion: Ecto changesets, zod en cliente, sanitizacion y SQL parametrizado. La quinta es operacion: logs, auditoria, metricas, alertas y respuesta a incidentes.

En autenticacion, el riesgo mas obvio es fuerza bruta. Rate limiting por IP, usuario y endpoint reduce intentos automatizados. Account lockout evita que un atacante pruebe credenciales indefinidamente contra una cuenta concreta. 2FA limita el impacto de contrasenas filtradas. OAuth simplifica login, pero introduce otro riesgo: confiar en claims externos sin validar issuer, audience, firma, expiracion y email verificado. Por eso la federacion no debe ser "aceptar lo que diga el proveedor"; debe ser una validacion formal del token.

En autorizacion, el riesgo principal es escalada horizontal. Un manager de una compania podria intentar consultar eventos, ordenes o scan logs de otra. La defensa es comprobar `company_id` y rol en cada caso de uso, no solo ocultar botones en frontend. El frontend mejora experiencia, pero no es frontera de seguridad. La API debe rechazar por si misma operaciones fuera de contexto.

GraphQL aporta un escenario particular de abuso: queries caras. Un atacante puede construir consultas anidadas que fuerzan muchos resolvers. La mitigacion combina limites de profundidad, complejidad, paginacion cursor, Dataloader y timeouts razonables. Ademas, los errores no deben revelar trazas internas. La API puede decir que una operacion no esta autorizada o que el input es invalido, pero no debe filtrar estructura de tablas, secretos ni stack traces.

Los webhooks tienen otro patron de ataque. Como vienen de terceros, pueden ser falsificados o reintentados. La defensa es validar firma, timestamp, proveedor, idempotencia y estado interno. Un webhook de pago no debe activar tickets solo porque su JSON parezca correcto. Debe demostrarse que procede del proveedor esperado y que no ha sido procesado ya.

El scanner exige aislamiento especial. Si alguien obtiene un scanner token, el dano debe limitarse al evento y permisos de ese token. Por eso no debe servir como JWT de usuario completo. La revocacion por Channels ayuda cuando el dispositivo esta online. En offline, la mitigacion es cache con expiracion, descarga lo mas cercana posible al evento, registro local y sincronizacion posterior. El modo offline no elimina todos los riesgos; los hace gestionables.

En privacidad, el QR debe contener lo minimo. No necesita nombre, email, DNI, precio ni datos de pago. Un QR visto por terceros no debe revelar identidad del comprador. La app y el backend deben tratar tokens, secretos TOTP y cache como material sensible. En movil, el almacenamiento seguro es obligatorio para secretos persistentes. En logs, los valores sensibles deben enmascararse.

Respecto a DDoS, el enfoque realista para el TFG es arquitectonico. Un ataque de capa 7 contra login, busqueda, GraphQL o webhooks puede saturar CPU, base de datos o colas. Las mitigaciones son: CDN/proxy cuando exista despliegue publico, rate limiting temprano, cache para lecturas, limites GraphQL, separacion de endpoints de scanner, validacion de firma antes de trabajo caro, colas para procesos no interactivos y degradacion controlada. En la puerta del evento, el scanner offline reduce dependencia del API publica: aunque el marketplace reciba trafico alto, la validacion local puede continuar.

La seguridad no termina al implementar controles. Debe existir una rutina de revision: dependencias actualizadas, auditoria de secretos, pruebas de inyeccion, verificacion de cabeceras, revision de permisos, simulacion de incidentes y documentacion de respuesta. En una empresa real, esto se complementaria con pentesting, bug bounty, DPA, registro de actividades de tratamiento y acuerdos con proveedores. En el alcance del TFG, se documenta la arquitectura y las medidas proporcionadas.

Explicacion sencilla: no se deja una puerta grande con un candado. Se ponen varias puertas: login, permisos, validaciones, limites, logs y respuesta. Si alguien fuerza una, todavia tiene que superar las demas. Esa es la diferencia entre seguridad como adorno y seguridad como diseno.

## 11.10 Consentimiento de cookies y transparencia RGPD en web

En mayo 2026 se incorporo un banner de consentimiento de cookies en la web unificada (`feat(web): add GDPR cookie consent banner`). El componente informa al visitante, permite aceptar o rechazar categorias no esenciales y deja constancia antes de activar scripts de analitica o marketing. Tecnicamente es un control de capa de presentacion: no sustituye la exportacion o borrado de datos personales que el backend ya expone para solicitudes GDPR, pero alinea la experiencia publica con el principio de transparencia del Reglamento (UE) 2016/679.

**Explicacion sencilla:** antes de rastrear al usuario en la web publica, se le pregunta. Los datos sensibles de cuenta y tickets siguen protegidos por login, cifrado y politicas de backend descritas en el capitulo 16.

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

El diseno evita incluir informacion innecesaria como nombre, email o precio. En puerta, el scanner necesita decidir si una entrada es valida, no conocer todos los datos del comprador. Esta minimizacion reduce impacto si alguien visualiza el QR o intercepta una lectura.

## 12.7 Ventanas temporales y reloj del dispositivo

TOTP depende del tiempo. Si el reloj del dispositivo del usuario o del scanner esta muy desajustado, pueden aparecer falsos negativos. Para reducir este problema, el scanner puede aceptar una ventana pequena alrededor del intervalo actual, por ejemplo el paso anterior y el siguiente. Esta tolerancia no debe ser amplia: cuanto mayor sea la ventana, mas tiempo permanece util una captura.

En un evento real se recomienda:

- Revisar hora automatica del dispositivo.
- Evitar dispositivos con reloj manual incorrecto.
- Probar un ticket antes de abrir puertas.
- Registrar falsos negativos para analizarlos despues.

## 12.8 Cache offline cifrada

La cache offline contiene informacion suficiente para validar entradas sin llamar al servidor. Por ello se trata como material sensible. El diseno exige cifrado AES-256-GCM en almacenamiento seguro del dispositivo y descarga restringida a scanners autorizados. Un dispositivo no debe descargar caches de eventos que no gestiona.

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

## 12.11 Fundamento algoritmico y seguridad del TOTP

TOTP deriva de HOTP. HOTP usa HMAC con un secreto compartido y un contador; TOTP sustituye el contador por una fraccion de tiempo. En la practica, el tiempo Unix se divide por un paso, habitualmente 30 segundos, y ese valor se usa como contador temporal. El verificador calcula el codigo esperado para la ventana actual y, si se permite tolerancia, para una o dos ventanas cercanas. Esta tolerancia compensa pequenos desfases de reloj, pero aumenta la vida util de una captura, por lo que debe mantenerse limitada.

En autenticacion tradicional, el usuario lee un codigo de seis digitos y lo introduce manualmente. En ZENY, el patron se adapta: la app genera un payload QR que contiene identificador de ticket, version del formato y codigo temporal. El secreto nunca debe viajar en el QR. El scanner usa el ticket o cache autorizada para comprobar si el codigo temporal es coherente con el secreto o con un hash verificable preparado previamente.

La seguridad depende de varias capas:

| Capa | Riesgo | Mitigacion |
|---|---|---|
| Secreto del ticket | Robo o filtracion | Almacenamiento seguro y no inclusion en QR |
| Payload QR | Captura de pantalla | Caducidad por ventana temporal |
| Reloj del dispositivo | Falsos negativos | Tolerancia pequena y recomendaciones operativas |
| Cache offline | Exfiltracion del dispositivo | AES-256-GCM y alcance por evento/scanner |
| Sync offline | Doble validacion | Cola local, deduplicacion y first-scan-wins |
| Revocacion | Dispositivo sin red | Channels en online y refresco/sync al recuperar conexion |

Esta aproximacion no pretende convertir el dispositivo movil en una autoridad absoluta. La autoridad final sigue siendo el servidor cuando hay conectividad o cuando se sincronizan escaneos. El modo offline es una concesion operativa controlada: mantiene la puerta funcionando, pero conserva evidencia para reconciliar despues.

## 12.12 Operativa completa del scanner online/offline

La operativa del scanner empieza antes del evento. Un manager autorizado genera o activa un scanner token para un evento concreto. Ese token no es una cuenta completa; es una credencial limitada para operar en puerta. Durante la activacion, el dispositivo registra su contexto y descarga la informacion necesaria para validar: datos del evento, ventana de validez, entradas permitidas, hashes o material verificable, configuracion de expiracion y metadatos minimos. Esta descarga debe producirse mediante canal autenticado y almacenarse cifrada en el dispositivo.

La cache offline se disena para equilibrar continuidad y riesgo. Si contiene demasiada informacion, una filtracion seria grave. Si contiene poca, el scanner no podria funcionar sin red. Por eso el payload del QR no incluye datos personales y la cache debe limitarse al evento, al scanner y a una ventana temporal. AES-256-GCM aporta confidencialidad e integridad del blob cifrado: no solo oculta contenido, tambien detecta manipulacion. En movil, la clave o material derivado debe guardarse con mecanismos seguros de plataforma, como Keystore o Keychain mediante las abstracciones disponibles.

En modo online, el flujo es directo. El operador escanea el QR; la app parsea payload, comprueba version y formato; envia peticion al backend con scanner token, ticket id o identificador equivalente, TOTP temporal y contexto; el backend valida token, evento, estado del ticket, ventana TOTP y duplicidad; registra `scan_log`; devuelve resultado; y si procede emite broadcast para otros scanners. Esta ruta permite aplicar revocaciones recientes y detectar duplicados globales en tiempo real.

En modo offline, el flujo cambia. La app no puede preguntar al servidor, asi que valida contra la cache local. Comprueba que la cache no este expirada, que el QR tenga formato valido, calcula el hash con `ticketId`, `eventId` y el pepper protegido dentro de la cache cifrada, verifica que ese hash existe en la cache y confirma que el ticket no se haya usado ya en el propio dispositivo. Si se acepta, crea un registro local pendiente con timestamp, ticket, evento, scanner, resultado y modo offline. Si se rechaza, tambien conviene guardar evidencia minima del intento. La ausencia de red no debe significar ausencia de trazabilidad.

La cola local de sincronizacion es la pieza que convierte el offline en un sistema reconciliable. Cada scan pendiente tiene un identificador local y un estado `synced` o equivalente. Al recuperar conexion, la app envia lotes al backend. El servidor procesa cada scan de forma idempotente: si ya recibio ese scan, no lo duplica; si es nuevo, lo compara con el estado actual; si hay conflicto, lo marca. Esta idempotencia evita errores por reintentos, cortes de red o doble pulsacion.

El conflicto mas importante es doble validacion offline. Imaginemos dos puertas sin internet y dos personas con copia del mismo QR dentro de la ventana temporal. Si ambos scanners aceptan localmente, el servidor no puede evitar el hecho fisico a posteriori. Lo que si puede hacer es ordenar los eventos por timestamp, aceptar el primero como valido y registrar el segundo como conflicto. Esta regla first-scan-wins es sencilla, auditable y defendible. Alternativas como "rechazar ambos" perjudicarian al usuario legitimo; "aceptar ambos" ocultaria fraude.

El reloj del dispositivo es una variable sensible. TOTP depende del tiempo. Si el movil tiene hora desviada, puede producir falsos rechazos. Por eso el sistema permite una tolerancia pequena de ventanas cercanas, pero no demasiado amplia. Aumentar tolerancia mejora usabilidad ante relojes imprecisos, pero aumenta la vida util de capturas. La recomendacion operativa es sincronizar dispositivos antes del evento y monitorizar rechazos por desfase.

El formato del payload QR debe versionarse. Incluir una version permite evolucionar campos sin romper scanners antiguos. El payload puede contener version, ticket id, event id, codigo temporal y contexto no sensible. No debe contener secreto TOTP, nombre del comprador, email, precio, datos de pago ni roles. Cuanto mas contenido tenga el QR, mas informacion revela una captura. La seguridad se basa en que el QR sea util para validar, no para transportar identidad completa.

La revocacion introduce una tension inevitable. Online, el backend puede invalidar ticket o scanner y avisar por Phoenix Channels. Offline, el dispositivo no puede saberlo hasta reconectar. La mitigacion no es negar esta realidad, sino gestionarla: caches con expiracion, refresco antes del evento, scope por evento, logs locales, sync posterior y procedimientos para incidencias. En eventos de alto riesgo, se recomendaria obligar a refrescar cache cada cierto tiempo o mantener al menos un canal de conectividad dedicado en puertas principales.

La app de manager debe presentar resultados de forma clara. Un operador en puerta no puede interpretar mensajes tecnicos largos bajo presion. Necesita estados inmediatos: valido, ya usado, revocado, no pertenece al evento, cache expirada, sin conexion, pendiente de sync o error. Estos estados deben tener color, haptica y accesibilidad, pero el texto tecnico completo queda para logs o soporte. La experiencia de scanner es un ejemplo de interfaz donde velocidad y claridad importan mas que decoracion.

El paquete `packages/totp` actua como nucleo compartido para funciones puras: generacion TOTP, verificacion, payload QR, hash cache y cola offline. Esta separacion permite probar invariantes sin depender de camara, servidor o interfaz. Es una decision importante: la criptografia y reglas de offline deben ser verificables en aislamiento. La app movil integra esas funciones con almacenamiento, conectividad y UI; el backend integra la autoridad final y persistencia.

Explicacion sencilla: el QR cambia cada poco tiempo. Si hay internet, el scanner pregunta al servidor y este decide. Si no hay internet, el scanner usa una lista cifrada descargada antes, apunta todo lo que hace y luego rinde cuentas al servidor. Asi se evita que una mala cobertura pare la entrada al evento, pero sin renunciar a auditoria.

# 13. Pruebas, calidad y verificacion

## 13.1 Estrategia

La calidad en ZENY no se reduce a “hay tests”. Se diseña una **piramide** que combina pruebas rapidas cerca del codigo, pruebas de contrato entre capas y pruebas E2E que simulan un usuario real en navegador. El objetivo es que cada sistema (API, web, moviles, paquete TOTP) tenga evidencia de que su logica critica se comporta como se documenta, sin afirmar certificaciones de produccion que no se hayan medido.

Capas principales:

- **Unitarias:** funciones puras, changesets, stores Zustand, componentes aislados.
- **Integracion:** ConnCase GraphQL HTTP completo, webhooks, scanner REST, Channels.
- **Property-based (StreamData):** invariantes TOTP, colas offline, idempotencia.
- **E2E (Playwright):** flujos web y backoffice sobre stack Docker + API + Next.js.
- **Gates estaticos:** `mix credo --strict`, `mix compile --warnings-as-errors`, `nx affected` lint/typecheck.

**Explicacion sencilla:** primero se comprueba que cada pieza funciona sola; despues que hablan bien entre si; al final, que una persona puede registrarse, entrar y administrar sin romper nada.

## 13.2 Property-based testing y dominios criticos

Las rutas donde un solo ejemplo manual engaña —ventanas TOTP, payloads QR, deduplicacion de sync, rotacion de refresh— se cubren con StreamData en backend y, en movil manager, property tests de cifrado de cache. La documentacion interna del proyecto (`CONTEXT.md`) recoge del orden de **70 property tests** en backend junto a la suite ExUnit mas amplia.

**Explicacion tecnica:** una propiedad dice “para cualquier entrada valida en este rango, el verificador nunca acepta un codigo de la ventana anterior”; el generador busca contraejemplos.

**Explicacion sencilla:** en lugar de probar tres codigos QR a mano, el ordenador prueba miles de combinaciones de tiempo y secreto.

## 13.3 Gates finales y CI

Los gates de merge incluyen compilacion sin warnings, Credo estricto, tests backend, tests Nx en frontends y workflow de calidad para `mobile-demo`. Nx `affected` limita CI a proyectos tocados por un cambio. Esto no garantiza ausencia total de bugs, pero impide integrar regresiones evidentes.

## 13.4 Piramide de pruebas

```mermaid
flowchart TB
    subgraph e2e [E2E - Playwright 27 tests]
        E1[Web publica y dashboard 10]
        E2[Backoffice 17]
    end
    subgraph mid [Integracion y property]
        I1[GraphQL ConnCase]
        I2[Scanner REST]
        P1[StreamData TOTP y sync]
    end
    subgraph base [Unitarias]
        U1[ExUnit contextos]
        U2[Jest web 105]
        U3[Jest mobile-user 87]
        U4[Jest mobile-manager 42]
    end
    base --> mid
    mid --> e2e
```

## 13.5 Tests E2E con Playwright

ZENY usa [Playwright](https://playwright.dev/) contra la **web unificada** en `http://localhost:3000`, incluido el namespace `/backoffice/*` (ya no hay app admin en el puerto 3001). La documentacion operativa `docs/E2E_TESTING.md` describe **27 tests** agrupados asi:

| Suite | Archivos principales | Cantidad | Que valida |
|---|---|---:|---|
| Web publica y dashboard | `e2e/web/auth.spec.ts`, `events.spec.ts`, `profile.spec.ts` | 10 | Registro, login, busqueda/filtros de eventos, perfil, guards de auth |
| Backoffice | `e2e/backoffice/admin-auth.spec.ts`, `audit-logs.spec.ts`, `companies.spec.ts`, `events-manager.spec.ts` | 17 | Login admin, listados, filtros de auditoria, empresas, ciclo publicar/archivar evento |

**Condiciones de ejecucion:** Docker (PostgreSQL, Redis, Meilisearch), API con `ecto.setup` y seeds E2E, web en desarrollo. Playwright usa `workers: 1` para evitar interferencias de rate limiting cuando varios tests autentican desde la misma IP.

**Estado documentado en repositorio:** `CONTEXT.md` y `E2E_TESTING.md` registran **27/27 passing** tras la unificacion del backoffice. Antes de la defensa conviene re-ejecutar `pnpm exec playwright test` con el stack levantado y adjuntar captura o log en el anexo.

**Explicacion sencilla:** un robot abre Chrome, hace clic como un usuario y comprueba que la web y el panel de admin hacen lo que prometen.

## 13.6 Cobertura y verificacion por sistema

La cobertura mide que lineas de codigo ejecutan al menos un test. No sustituye E2E, pero detecta modulos muertos. Objetivo de proyecto: **≥80 %** en backend y frontends en rutas criticas (auth, tickets, pagos, scanner).

| Sistema / superficie | Herramienta | Evidencia de tests (sesion documentada) | Cobertura de lineas |
|---|---|---|---|
| API Phoenix | ExUnit + StreamData | `CONTEXT.md`: **1235 tests**, 0 fallos con Docker y DB activos; en esta memoria, `mix test.fast` sin Docker reporto fallos de sandbox (no invalida el diseno) | Objetivo ~80 % con ExCoveralls; informe completo requiere `mix coveralls.json` con DB |
| Web unificada | Jest | **105 tests**, 11 suites, verde (mayo 2026) | Objetivo ≥80 %; medir con `nx run web:test --coverage` |
| mobile-user | Jest | **87 tests**, 16 suites, verde | Objetivo ≥80 % |
| mobile-manager | Jest | **42 tests**, 11 suites, verde | Objetivo ≥80 %; property tests de cache |
| mobile-demo | Jest + CI workflow | Gate en GitHub Actions; suite en evolucion | Complementar con guion manual de defensa |
| `packages/totp` | Jest (passWithNoTests si vacio) / ExUnit en BE | Logica compartida validada en backend y manager | Critico para offline &lt;50 ms objetivo |

### Matriz prueba ↔ sistema (cada pieza funciona)

| Sistema | Unit / integration | Property | E2E automatizado | Demo / manual |
|---|---|---|---|---|
| API dominios | ExUnit contextos, GraphQL ConnCase | StreamData | Indirecto via web | GraphiQL, seeds |
| Web + dashboard | Jest componentes/libs | — | Playwright `e2e/web` (10) | `start_demo` |
| Backoffice | Jest layouts/rutas | — | Playwright `e2e/backoffice` (17) | Cuentas admin anexo |
| mobile-user | Jest 87 | — | No (matiz) | Expo dev |
| mobile-manager | Jest 42 + totp | Cache crypto | No (matiz) | Scanner en recinto |
| mobile-demo | CI + Jest parcial | — | No | `DEMO_SCRIPT.md` |
| TOTP / scanner | BE + paquete totp | Si | Parcial via web | Offline demo |

**Limitacion honesta:** no hay Playwright sobre Expo. La confianza en movil combina tests unitarios, property tests del escaner y guion de defensa con `mobile-demo`.

## 13.7 Matriz de pruebas por riesgo

| Riesgo | Tipo de prueba | Evidencia esperada |
|---|---|---|
| Login inseguro | Unit/integration | Tokens emitidos, expiracion, refresh, lockout |
| Permisos multi-tenant | Integration | Manager no accede a compania ajena |
| Doble venta | Unit/integration | Transaccion con bloqueo y decremento atomico |
| Webhook duplicado | Unit/integration | Idempotencia conserva estado correcto |
| QR copiado | Property/unit | TOTP expira y solo tolera ventana definida |
| Red caida en puerta | Manual/integration | Escaner offline valida y encola scans |
| Reconexion | Integration/property | Sync aplica first-scan-wins |
| UI administrativa | E2E Playwright | `/backoffice/*` protegido y navegable (17 tests) |
| Accesibilidad | Manual/test + reduced motion | Labels, contraste, `prefers-reduced-motion` |

## 13.8 Limitaciones de verificacion

Las pruebas de carga k6 en `infrastructure/load-tests/` estan preparadas pero **no ejecutadas** contra un entorno desplegado equivalente a produccion. Las metricas de 50.000 usuarios concurrentes o API p99 &lt;300 ms siguen siendo objetivos de diseno. La cobertura ExCoveralls del backend debe tomarse de un informe generado con base de datos viva, no de estimaciones de documentos antiguos.

## 13.9 Plan de aceptacion de demo

La demo academica necesita pruebas de aceptacion comprensibles. No basta con que el sistema compile; debe poder demostrarse ante tribunal con datos estables y flujos claros. La siguiente matriz define casos que deberian ejecutarse antes de exportar el PDF final o preparar la defensa.

| Caso | Pasos | Resultado esperado | Evidencia |
|---|---|---|---|
| Arranque local | Levantar dependencias, API y web | Servicios accesibles y health checks correctos | Captura de terminal o checklist |
| Login usuario | Iniciar sesion con usuario demo | Token valido y acceso a cuenta | Pantalla de perfil |
| Marketplace | Buscar evento y abrir detalle | Evento visible con datos coherentes | Captura web |
| Compra demo | Seleccionar ticket y confirmar flujo test | Orden creada y ticket activo o flujo simulado documentado | Orden/ticket visible |
| QR dinamico | Abrir ticket en app usuario | QR visible y rotacion temporal | Captura o grabacion |
| Activacion scanner | Usar token de scanner | Dispositivo autorizado para evento | Pantalla manager |
| Scan online | Escanear ticket con red | Resultado valido y scan log registrado | Respuesta UI/log |
| Scan duplicado | Reintentar mismo ticket | Resultado usado/conflicto | Pantalla/error |
| Modo offline | Desconectar red y escanear cache | Validacion local y cola pendiente | Indicador offline |
| Sync posterior | Recuperar red | Escaneos sincronizados y conflictos resueltos | Log o pantalla |
| Revocacion | Revocar ticket/token online | Scanner conectado recibe actualizacion | Evento Channel |
| Backoffice | Acceder como admin | Usuarios/empresas/auditoria protegidos | Pantalla `/backoffice/*` |

Cada caso debe poder explicarse en dos niveles: que ve el usuario y que ocurre tecnicamente. Por ejemplo, al escanear offline el usuario ve "valido" o "pendiente de sincronizar"; tecnicamente la app compara contra cache cifrada, marca uso local y guarda un evento para enviar al servidor cuando vuelva la red.

## 13.10 Estrategia de rendimiento y carga

El rendimiento en ZENY se enfoca por escenarios. No todas las partes del sistema tienen el mismo patron de carga:

| Escenario | Patron de carga | Riesgo | Mitigacion |
|---|---|---|---|
| Venta de entradas | Rafagas al publicar evento | Sobreventa, timeouts, pagos duplicados | Transacciones, idempotencia, Redis, workers |
| Busqueda de eventos | Muchas lecturas y filtros | Carga sobre PostgreSQL | Meilisearch y fallback controlado |
| Login/OTP | Intentos repetidos | Fuerza bruta | Rate limit, lockout y auditoria |
| GraphQL dashboard | Queries anidadas | N+1 y query costosa | Dataloader, limites y paginacion |
| Webhook pago | Reintentos externos | Doble activacion | Firma, idempotencia y Oban |
| Scanner online | Muchas validaciones cortas | Latencia en puerta | Endpoint REST especializado y queries directas |
| Scanner offline | Sin red | Estado obsoleto | Cache cifrada y sync posterior |

La prueba de carga ideal se ejecutaria contra un entorno dedicado, no contra el portatil de desarrollo. Deberia incluir:

1. Dataset de eventos, ticket types, usuarios y tickets similar a un evento real.
2. Escenario de busqueda publica con usuarios anonimos.
3. Escenario de compra con orden pendiente, pago simulado y webhook.
4. Escenario de escaneo online con validaciones concurrentes.
5. Escenario de GraphQL dashboard con paginacion y filtros.
6. Medicion de p50, p95, p99, errores, saturacion DB, Redis, CPU y memoria BEAM.
7. Comparacion antes/despues de cache, Dataloader e indices.

**Explicacion sencilla.** Rendimiento no significa que "va rapido" en una prueba pequena. Significa saber que partes se saturan, que datos se miden y que hace el sistema cuando muchos usuarios compran o entran al evento al mismo tiempo.

## 13.11 Rendimiento, escalabilidad y operacion

La estrategia de rendimiento de ZENY se basa en reducir trabajo innecesario y ubicar cada carga en el componente adecuado. PostgreSQL conserva la verdad transaccional, Redis absorbe cache, rate limiting y coordinacion ligera, Meilisearch se encarga de busqueda textual, Oban procesa trabajos diferidos y Phoenix Channels comunica eventos en tiempo real. Esta distribucion evita que una unica capa cargue con todo.

Dataloader es una pieza clave en GraphQL. El problema N+1 aparece cuando una consulta pide una lista de entidades y, por cada entidad, se ejecuta otra consulta para una relacion. Por ejemplo, consultar eventos y luego venue, compania o tipos de entrada de cada uno puede multiplicar accesos a base de datos. Dataloader agrupa identificadores y resuelve relaciones por lotes dentro del mismo ciclo. El resultado esperado es menos consultas, menos latencia y menor carga sobre PostgreSQL.

Redis se usa con patron cache-aside. La aplicacion consulta primero cache para datos adecuados; si no hay entrada, consulta fuente de verdad, guarda resultado y responde. Este patron exige invalidacion cuidadosa: cachear eventos publicados puede mejorar marketplace, pero si un evento se modifica hay que invalidar o actualizar. Redis tambien encaja con rate limiting porque permite contadores temporales por IP, usuario o endpoint. En idempotencia, una clave Redis de vida limitada evita procesar dos veces una operacion critica.

Meilisearch descarga busquedas de texto y filtros orientados a experiencia de usuario. Buscar eventos por nombre, ciudad, categoria o fecha no deberia forzar siempre consultas complejas en PostgreSQL. Sin embargo, la busqueda no debe ser un punto unico de fallo. Si Meilisearch no esta disponible, el sistema puede degradar a busqueda basica en PostgreSQL. Esa respuesta sera menos potente, pero evita una caida total del marketplace.

Oban permite diferir trabajo que no debe bloquear la respuesta principal: emails, webhooks, expiracion de ordenes, limpieza de tokens, procesado de imagenes, notificaciones o tareas de mantenimiento. Los reintentos son importantes porque proveedores externos fallan. Un correo puede reintentarse; una orden expirada puede procesarse por cron; un webhook puede quedar registrado aunque tarde en completarse. La cola convierte fallos transitorios en procesos recuperables.

El pooling protege recursos limitados. PostgreSQL no debe recibir conexiones ilimitadas; Phoenix/Ecto gestiona pool de conexiones. Los clientes HTTP hacia proveedores externos tambien deben tener timeouts y pools razonables. En la BEAM, crear procesos ligeros es barato, pero no elimina limites de base de datos, red o servicios externos. La escalabilidad real se consigue midiendo cuellos de botella y configurando pools segun carga.

La API se disena como stateless en lo posible. Si las sesiones y cache viven fuera del proceso, se pueden levantar varias replicas de API detras de un proxy. Los workers pueden escalarse por separado si hay muchos jobs. El scanner reduce dependencia del backend en momentos criticos mediante cache offline. Esta combinacion permite una ruta de escalado: primero optimizar monolito modular, luego separar replicas y workers, y solo mas tarde extraer servicios si los datos lo justifican.

La observabilidad convierte rendimiento en informacion accionable. Prometheus recoge metricas; Grafana permite paneles; Jaeger ayuda a seguir trazas; Sentry captura errores; logs estructurados permiten correlacionar request id, usuario, evento o scanner. Un runbook debe explicar que hacer ante sintomas: alta latencia, jobs acumulados, Redis caido, Meilisearch caido, errores de webhook o saturacion de base de datos.

La memoria distingue cuatro niveles: objetivos, diseno preparado, evidencias locales y produccion pendiente. Los objetivos incluyen validacion online rapida, offline muy rapida y API con baja latencia. El diseno preparado son Dataloader, indices, Redis, Meilisearch, Oban, pooling y observabilidad. Las evidencias locales son pruebas y verificaciones ejecutadas en desarrollo o demo. La produccion pendiente exige pruebas reproducibles en infraestructura equivalente, con dominios, certificados, claves reales y carga representativa.

Esta distincion evita una afirmacion peligrosa: no se dice "ZENY soporta 50.000 usuarios concurrentes en produccion" como hecho certificado si no se adjunta prueba actual. Se dice que la arquitectura esta preparada para evolucionar hacia ese objetivo y que existen mecanismos razonables para medirlo y mejorarlo. En ingenieria, prometer sin medir no es rigor; es marketing.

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
| Web unificada con backoffice en :3000 | Alcanzado |
| Apps moviles de producto (user + manager) | Alcanzado |
| App `mobile-demo` para defensa unificada | Alcanzado |
| Script `start_demo` y guias DEMO_START | Alcanzado |
| Suite E2E Playwright 27 tests (web + backoffice) | Documentado 27/27; re-ejecutar antes de defensa |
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

El cambio arquitectonico mas visible en la fase final (mayo 2026) fue doble: (1) **backoffice integrado** en `apps/web` bajo `/backoffice/*`, sin servidor en el puerto 3001; (2) **`mobile-demo`** como app unica de defensa, coexistiendo con `mobile-user` y `mobile-manager` como apps de producto ideal. El nucleo permanece la **API Phoenix**: todos los clientes son integraciones del mismo contrato GraphQL y REST.

La plataforma queda con una API, una web unificada, tres superficies moviles en el monorepo (dos de producto + una de demo) y scripts `start_demo` para levantar el stack academico. Se reducen puertos, pipelines duplicados y documentacion contradictoria.

El segundo resultado clave sigue siendo el **scanner offline**: tokens de activacion, cache cifrada, QR dinamico, cola local, sync, first-scan-wins y Channels. Es el diferenciador frente a ticketing que solo valida online.

## 14.5 Resultado academico

Desde el punto de vista academico, el proyecto produce:

- Memoria tecnica con estructura formal.
- Manual de usuario y operacion.
- Anexos integrados en la memoria con notas tecnicas y recomendaciones de exportacion.
- Codigo organizado como monorepo.
- Evidencias de pruebas y planificacion.
- Explicacion de dificultades reales y decisiones de arquitectura.

La memoria no sustituye al repositorio. Resume, interpreta y justifica el trabajo, que es precisamente la funcion esperada de un TFG.

## 14.6 Lectura tecnica y sencilla de resultados

Para defender el proyecto conviene poder explicar cada resultado en lenguaje tecnico y en lenguaje sencillo:

| Area | Explicacion tecnica | Explicacion sencilla |
|---|---|---|
| Backend | Phoenix organiza contexto, resolvers, REST, jobs, Channels y Ecto | Es el cerebro que decide, guarda y coordina todo |
| GraphQL | Contrato tipado para clientes con queries adaptadas | Cada app pide solo los datos que necesita |
| REST scanner | Endpoints pequenos para activar, verificar, refrescar cache y sincronizar | El scanner tiene una via rapida y directa |
| Tickets TOTP | Codigo temporal basado en secreto y ventana de tiempo | El QR cambia y una captura antigua deja de servir |
| Offline | Cache cifrada y cola local con reconciliacion posterior | La puerta puede seguir funcionando sin internet |
| Pagos | Orden interna + proveedor + webhook firmado + idempotencia | El ticket no se activa solo porque el movil diga que se pago |
| Auditoria | Logs de acciones sensibles y scan logs | Se puede saber que paso si hay una incidencia |
| Monorepo | Nx coordina dependencias entre API, web, apps y paquetes | Todo vive junto y los contratos no se rompen tan facilmente |
| Seguridad | RBAC, JWT, 2FA, rate limit, cifrado y OWASP | Hay varias barreras, no una sola cerradura |
| Pruebas | ExUnit + StreamData + Jest + Playwright 27 | Cada capa tiene tests; la web tiene robot de navegador |
| Demo | `start_demo` + `mobile-demo` | Un comando y una app para enseñar el flujo completo |

El resultado mas importante no es una pantalla concreta, sino la coherencia entre capas. Un evento existe en base de datos, se expone por GraphQL, se muestra en web y movil, permite comprar tickets, genera un QR y puede validarse en puerta. Esa cadena completa demuestra integracion real.

## 14.7 Cumplimiento academico y DAM

La memoria cubre la estructura habitual exigida en una entrega academica: portada o datos de identificacion, resumen, abstract, glosario, indice, introduccion, justificacion, fundamentacion teorica, objetivos, planificacion, metodologia, arquitectura, implementacion, pruebas, resultados, sostenibilidad, conclusiones, bibliografia y anexos. La exportacion final a PDF debe generar indice paginado y aplicar formato oficial, pero el contenido base queda organizado en esta memoria.

| Requisito academico | Seccion de la memoria | Evidencia |
|---|---|---|
| Descripcion del proyecto | Capitulos 1 y 2 | Problema, contexto, diferenciacion y sector |
| Fundamentacion teorica | Capitulo 3 | Ticketing, TOTP, GraphQL, offline-first y antifraude |
| Objetivos | Capitulo 4 | Objetivo general, especificos y trazabilidad |
| Planificacion | Capitulo 5 | Fases, cronograma, costes y riesgos |
| Metodologia | Capitulo 6 | SDD, herramientas, calidad y uso responsable de IA |
| Arquitectura | Capitulos 7 y 8 | C4, stack, backend, integraciones y contratos |
| Base de datos | Capitulo 9 | ER, tablas, invariantes, migraciones e indices |
| Seguridad | Capitulos 11 y 12 | OWASP, STRIDE, TOTP, scanner y privacidad |
| Pruebas | Capitulo 13 | Estrategia, property-based, E2E, rendimiento y limitaciones |
| Resultados | Capitulo 14 | Resultados funcionales, tecnicos y academicos |
| Conclusiones | Capitulo 17 | Aprendizaje, limites y futuras lineas |

Respecto al ciclo de Desarrollo de Aplicaciones Multiplataforma, ZENY demuestra competencias de programacion mediante backend Phoenix, TypeScript, React, React Native y paquetes compartidos. No se limita a crear scripts aislados, sino que organiza dominios, casos de uso, contratos y pruebas. Las decisiones de arquitectura se justifican y se conectan con problemas reales.

En bases de datos, el proyecto usa PostgreSQL con migraciones, relaciones, constraints, indices, transacciones y modelos de consistencia. El diseno de tablas no es accidental: responde a identidad, multi-tenancy, eventos, ordenes, tickets, scanner y auditoria. Esto cubre modelado relacional, integridad y acceso a datos.

En desarrollo de interfaces, el proyecto incluye web publica, dashboard, backoffice y aplicaciones moviles. La web unificada bajo Next.js cubre navegacion, formularios, proteccion de rutas y consumo de API. Las apps Expo cubren experiencia movil, compra, QR, scanner, conectividad y almacenamiento local. La separacion entre app de consumidor y app de manager demuestra criterio de producto.

En servicios y procesos, ZENY incorpora Oban, webhooks, emails, expiracion de ordenes, cache, busqueda, jobs y observabilidad. El proyecto no se limita a peticiones sincronas; contempla procesos asincronos y fallos de proveedores externos. En sistemas, se documenta Docker Compose, NAS, Kubernetes/Terraform como referencia, health checks y monitoreo.

En lenguajes de marcas y documentacion, la memoria usa Markdown, Mermaid y estructura exportable a PDF. Ademas, GraphQL SDL, JSON payloads, configuracion YAML/TOML y documentacion tecnica forman parte del ecosistema. En empresa e iniciativa emprendedora, se analiza mercado, diferenciacion, costes, sostenibilidad, empleabilidad, privacidad y modelo de negocio.

Para la defensa, el cumplimiento academico se debe presentar con humildad y contundencia. Humildad para reconocer que ZENY no es una empresa lista para operar con SLA real; contundencia para demostrar que el TFG cubre un ciclo de producto completo y tecnicamente defendible. Esa combinacion es la que da valor: no prometer humo, pero tampoco reducir el proyecto a un prototipo visual.

## 14.8 Metricas de calidad y pruebas

| Categoria | Cantidad documentada | Resultado en verificacion de esta memoria |
|---|---|---|
| Backend ExUnit + StreamData | 1235 tests (`CONTEXT.md`, con Docker) | `mix test.fast` sin DB: fallos de sandbox; requiere stack local |
| Property tests backend | ~70 | Incluidos en cifra anterior |
| Jest web | 105 tests | Verde (mayo 2026) |
| Jest mobile-user | 87 tests | Verde |
| Jest mobile-manager | 42 tests | Verde |
| Playwright E2E | 27 (10 web + 17 backoffice) | 27/27 en `E2E_TESTING.md`; re-ejecutar antes de defensa |

**Explicacion sencilla:** no solo “compila”; hay cientos de comprobaciones automaticas mas un robot que usa la web como un humano.

### Analisis estatico y seguridad en CI

Workflow [`.github/workflows/security.yml`](.github/workflows/security.yml) (segun configuracion del repositorio):

| Verificacion | Herramienta | Estado en entrega |
|---|---|---|
| Analisis estatico Elixir | Sobelow | Configurado en CI |
| Auditoria dependencias Hex | `mix_audit` | Configurado en CI |
| Analisis codigo JS/TS | CodeQL | Configurado en CI |
| Deteccion de secretos | TruffleHog | Configurado en CI |

Estas herramientas complementan revision manual OWASP (cap. 11). No sustituyen pruebas funcionales ni pentest de campo.

## 14.9 Metricas de rendimiento (objetivos vs verificacion)

| Metrica | Objetivo | Mecanismo | Estado de verificacion |
|---|---|---|---|
| API p99 | &lt;300 ms | HPA, Dataloader, Redis, pool DB | Diseno; scripts k6 en `infrastructure/load-tests/` **no ejecutados** en staging |
| Validacion offline | &lt;50 ms | Lookup local en cache/SQLite escaner | Tests unitarios `packages/totp` |
| Busqueda full-text | &lt;100 ms | Meilisearch + fallback PostgreSQL | Tests integracion locales |
| Usuarios concurrentes | 50.000 (diseno) | API stateless, HPA 3–20 pods | Teorico; sin corrida k6 documentada en esta memoria |
| Revocacion | &lt;1 s | Phoenix Channel `scanner:EVENT_ID` | Tests integracion |

**Nota:** no afirmar cumplimiento de 50k VUs o p99 en produccion sin informe de carga reciente. La arquitectura esta preparada; la medicion queda como trabajo futuro (§17.4).

# 15. Problemas encontrados y soluciones aplicadas

## 15.1 Windows/WSL

El desarrollo backend en Windows presenta dificultades con Elixir, dependencias nativas y red. La solucion fue ejecutar comandos `mix` mediante `bash run_in_api.sh`, aislar el entorno WSL y documentar gotchas como recompilacion de `bcrypt_elixir`, port forwarding y diferencias de rutas.

## 15.2 Cambios de dependencias

El proyecto paso por migraciones de Phoenix, Absinthe, Oban, Apollo Client, Next.js, React Native y Expo. Estas migraciones rompieron imports, presets de tests, cookies async y APIs de filesystem. La solucion fue actualizar wrappers, documentar convenciones y reforzar typecheck/lint.

## 15.3 Unificacion del backoffice

Inicialmente el backoffice era una app separada. Se migro a `apps/web` bajo `/backoffice/*` para reducir despliegues, compartir autenticacion y eliminar duplicidad. Esto exigio revisar rutas, i18n, workflows, Docker, Kubernetes, Playwright y documentacion.

## 15.4 Escaner offline

El reto conceptual fue validar tickets sin servidor sin comprometer seguridad. La solucion combina QR temporal para el flujo normal, cache cifrada de hashes para offline, registro local y sincronizacion diferida. No se pretende que offline elimine todos los riesgos, sino que mantenga operacion y trazabilidad incluso sin red.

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

## 15.12 Decisiones tecnicas clave

Durante el proyecto se tomaron decisiones que funcionan como ADRs, aunque no todas se conservaran en un archivo formal separado. La memoria las resume porque explican el diseno final:

| Decision | Alternativas | Justificacion |
|---|---|---|
| Elixir/Phoenix para backend | Node.js, Go, Java/Spring, Rust | Concurrencia BEAM, supervision, Channels y productividad en dominio concurrente |
| GraphQL como API cliente | REST puro | Clientes con necesidades de datos distintas y contratos tipables |
| REST para scanner/webhooks | GraphQL para todo | Payloads operativos, firma, versionado y compatibilidad externa |
| TOTP frente a QR estatico | QR estatico, NFC, codigo propietario | Estandar conocido, rotacion temporal y menor riesgo por capturas |
| Monorepo Nx | Polyrepo | Cambios coordinados entre API, web, apps y paquetes compartidos |
| Phoenix Channels | Polling, SSE, MQTT | Comunicacion bidireccional de baja latencia para revocaciones |
| Oban | Exq, cola externa, cron manual | Persistencia en PostgreSQL, reintentos y menor infraestructura adicional |

Estas decisiones no son universales. En otro equipo o escala, Go o Rust podrian ser preferibles para servicios concretos de muy bajo nivel; Svelte o Astro podrian ser validos para una web mas editorial; y una arquitectura de microservicios podria tener sentido si los dominios tuvieran equipos independientes. En este TFG se priorizo coherencia, explicabilidad y capacidad de terminar una plataforma completa.

## 15.13 Retos especificos de Windows y WSL

El entorno Windows/WSL aporto problemas reales de ingenieria. El backend Elixir se ejecuta mejor en entorno Linux, pero el desarrollo visual, los IDEs, Android Studio y parte del tooling movil viven en Windows. Esta separacion obliga a cuidar rutas, puertos, variables de entorno y dependencias nativas.

Los problemas mas relevantes fueron:

1. **Rutas Windows frente a rutas Linux.** Un path `C:\Users\...` no existe dentro de WSL como tal; debe mapearse a `/mnt/c/...`.
2. **Dependencias nativas.** Librerias como bcrypt pueden requerir compilacion y herramientas diferentes segun entorno.
3. **Port forwarding.** Un servicio que escucha dentro de WSL puede no ser accesible igual desde navegador, emulador o app movil.
4. **Watchers y filesystem.** Herramientas de frontend y backend pueden comportarse distinto en discos Windows montados en WSL.
5. **Scripts reproducibles.** El helper `run_in_api.sh` evita ejecutar `mix` directamente desde PowerShell y reduce errores de entorno.

Esta experiencia es relevante para el TFG porque demuestra que un proyecto real no termina al escribir codigo. Hay que conseguir que el equipo pueda arrancarlo, probarlo y explicarlo sin depender de pasos ocultos.

## 15.14 Optimizaciones de rendimiento aplicadas o previstas

El rendimiento se aborda desde la arquitectura, no solo desde microoptimizaciones. La primera defensa es evitar trabajo innecesario. GraphQL puede caer en N+1 si cada resolver consulta relaciones una a una; por eso se usa Dataloader o consultas agrupadas. La busqueda textual se deriva a Meilisearch para no convertir PostgreSQL en un buscador general. Redis se usa como cache-aside y coordinador de operaciones de baja latencia.

| Problema | Estrategia |
|---|---|
| N+1 en GraphQL | Dataloader y resolvers controlados |
| Lecturas frecuentes | Cache-aside con Redis |
| Busqueda textual | Meilisearch con indexacion asincrona |
| Trabajos lentos | Oban workers y reintentos |
| Picos de compra | Idempotencia, locks/reservas y escalado horizontal |
| Scanner offline | Lookup local y sincronizacion posterior |

Las metricas de cobertura de lineas (ExCoveralls, Istanbul) deben tomarse de informes generados con base de datos y flags de coverage activos; ver cap. 13.6. Esta seccion se centra en decisiones de rendimiento, no en duplicar la tabla de tests.

## 15.15 Analisis de riesgos del proyecto

La gestion de riesgos se divide en riesgos tecnicos, operativos, de seguridad, legales y academicos. Esta clasificacion ayuda a no confundir un error de programacion con un problema de despliegue o una limitacion de alcance.

| Riesgo | Probabilidad | Impacto | Mitigacion | Plan de contingencia |
|---|---|---:|---|---|
| Caida de red en puerta | Alta | Muy alto | Scanner offline, cache cifrada, sync posterior | Operar en modo offline y sincronizar tras evento |
| Doble escaneo offline | Media | Alto | Cola local, scan logs, first-scan-wins | Marcar conflicto y revisar auditoria |
| Sobreventa de tickets | Media | Muy alto | Transacciones, locks, reservas temporales | Liberar ordenes expiradas y auditar inventario |
| Webhook falso | Media | Muy alto | Firma HMAC/proveedor, timestamp, idempotencia | Rechazar, alertar y rotar secreto si procede |
| Webhook repetido | Alta | Medio | Idempotency key/event id | Responder 200 si ya procesado sin repetir efectos |
| Robo de sesion | Media | Alto | Cookies `httpOnly`, SecureStore, refresh rotation | Revocar sesiones y forzar login |
| Compromiso scanner | Baja/media | Alto | Token por evento, hash en DB, revocacion | Revocar token y refrescar caches online |
| DDoS / abuso | Media | Alto | Rate limits, CDN/proxy, cache, degradacion | Bloquear patrones, escalar, modo degradado |
| Fuga de secretos | Baja | Critico | Variables de entorno, no logging, rotacion | Rotar claves y revisar logs/auditoria |
| Error migracion DB | Media | Alto | Migraciones pequenas, backup, staging | Rollback de despliegue y migracion correctiva |
| Fallo proveedor pago | Media | Alto | Estados pendientes, reintentos, webhooks | Mantener orden pendiente y reconciliar |
| Fallo push/email | Media | Bajo/medio | Jobs asincronos y reintentos | No bloquear compra, avisar por otro canal |
| Incompatibilidad movil | Media | Medio | Expo, pruebas en dispositivo, feature flags | Desactivar feature no critica y documentar limite |
| Documento desactualizado | Alta | Medio | `.tfg` nuevo, README, revision cruzada | Actualizar memoria antes de PDF |
| No alcanzar 40 paginas PDF | Baja/media | Alto academico | Memoria amplia y formato 1,5 | Revisar exportacion y ajustar anexos |

Los riesgos de mayor prioridad son los que afectan al acceso al evento y al dinero: red en puerta, sobreventa, pagos, duplicacion de tickets y credenciales. Los riesgos academicos importan para la entrega, pero no deben ocultar que el nucleo del sistema es transaccional y operativo.

## 15.16 DDoS, abuso y mitigaciones

Un DDoS intenta degradar la disponibilidad saturando recursos. En ZENY hay varias superficies: web publica, GraphQL, login, busqueda, webhooks y scanner. OWASP describe que los ataques DoS pueden aparecer en distintas capas y requieren una metodologia de defensa por capas, no una unica regla (OWASP Cheat Sheet Series, s. f.).

| Superficie | Ataque posible | Mitigacion preventiva | Respuesta durante incidente |
|---|---|---|---|
| Web publica | Muchas peticiones anonimas | CDN/proxy, cache, rate limit por IP | Activar modo cacheado o limitar rutas |
| GraphQL | Query profunda/costosa | Limites profundidad/complejidad | Bloquear query signature o cliente |
| Login | Fuerza bruta | Rate limit, lockout, backoff | Bloquear IP/rango y alertar |
| Busqueda | Scraping masivo | Meilisearch, throttling, deteccion bots | Reducir respuesta o exigir auth |
| Webhooks | Flood falso | Firma antes de procesar, cola | Rechazar no firmados y aislar proveedor |
| Scanner REST | Ataque durante evento | Token de scanner, rate limit por evento | Priorizar tokens validos y aislar red puerta |
| DB | Saturacion indirecta | Cache, Dataloader, indices | Modo read-only parcial o degradacion |

La mitigacion realista para un TFG no es contratar toda una plataforma anti-DDoS, sino disenar para que el sistema no sea fragil. Eso implica reducir trabajo por peticion, rechazar temprano lo invalido, limitar queries, cachear lecturas, separar scanner de trafico publico y tener logs para saber que esta ocurriendo.

**Explicacion sencilla.** Si muchas peticiones maliciosas llegan a la vez, no se debe dejar que todas alcancen la base de datos. El sistema debe parar golpes en la entrada: proxy, rate limit, validacion de firma, limites GraphQL y cache.

## 15.17 Rollback, continuidad y recuperacion

El rollback no se limita a "volver al commit anterior". En una aplicacion con base de datos, pagos y tickets, revertir codigo sin pensar en datos puede empeorar el incidente. Por eso se distinguen varios niveles:

| Nivel | Ejemplo | Estrategia |
|---|---|---|
| Frontend | Error visual en web | Revertir despliegue web o desactivar feature |
| API stateless | Bug en resolver | Rollback de release API |
| Worker | Job falla | Pausar cola, corregir worker y reintentar |
| Base de datos | Migracion defectuosa | Backup, migracion correctiva, no rollback destructivo |
| Proveedor externo | Webhook mal configurado | Pausar procesamiento y reconciliar eventos |
| Scanner | App con bug en evento | Usar cache ya descargada o fallback manual |

La estrategia recomendada es blue-green o rolling deployment para API/web, migraciones compatibles hacia adelante y backups probados antes de cambios destructivos. En una migracion segura se anade primero una columna nullable, se despliega codigo compatible, se rellena datos y solo despues se endurecen constraints. Esto reduce ventanas de indisponibilidad.

Plan de recuperacion ante incidente grave:

1. Declarar incidente y congelar despliegues no relacionados.
2. Identificar capa afectada: web, API, DB, pagos, scanner, proveedor.
3. Proteger datos: backup inmediato si hay sospecha de corrupcion.
4. Contener: desactivar feature flag, pausar worker o bloquear endpoint.
5. Recuperar servicio minimo: lectura publica, scanner offline o compra pausada.
6. Reconciliar estados: ordenes pendientes, tickets activos, webhooks repetidos, scans.
7. Documentar causa raiz y accion preventiva.

En ZENY, la continuidad del scanner offline reduce el impacto de una caida de API durante el acceso al recinto. No elimina la necesidad de recuperacion, pero da tiempo operativo: la puerta puede seguir funcionando y el servidor consolida despues.

## 15.18 Retos de implementacion y decisiones documentadas

Una memoria viva debe explicar fricciones reales. En ZENY, uno de los retos mas persistentes fue el entorno Windows/WSL. Elixir, dependencias nativas, rutas, puertos y watchers pueden comportarse de forma distinta entre PowerShell y WSL2. El helper `run_in_api.sh` se consolido para ejecutar comandos `mix` desde el entorno correcto. Esta decision evita errores invisibles, como compilar dependencias nativas en un entorno y ejecutar en otro.

Las dependencias nativas, especialmente criptografia y bcrypt, obligaron a documentar recompilaciones y herramientas de sistema. En proyectos con NIFs o librerias compiladas, "funciona en mi maquina" no es una garantia. La solucion fue estandarizar comandos, recoger gotchas en `CONTEXT.md` y evitar hooks pesados que ejecutaran builds o tests lentos en momentos inadecuados.

El backoffice tambien genero una decision importante. Al principio podia entenderse como aplicacion separada, pero en la fase final se unifico dentro de `apps/web` bajo `/backoffice/*`. La ventaja fue reducir duplicacion: autenticacion, estilos, traducciones, despliegue y cliente API. El coste fue ordenar rutas, roles y layouts para que backoffice no contaminara paginas publicas ni dashboard. La decision final favorece mantenibilidad y demo.

Next.js introdujo retos con APIs asincronas, componentes server/client y cache. Algunas funciones que antes parecian sincronas requieren `await` o separacion clara de responsabilidades. Esta friccion obligo a revisar imports, formularios, cookies y limites entre servidor y navegador. La leccion fue que un framework moderno mejora productividad, pero exige entender su modelo mental; no basta con copiar componentes.

Apollo y el paquete `@zeny/api-client` resolvieron otro problema: operaciones GraphQL dispersas. Si cada pantalla define queries por su cuenta, el esquema se rompe de forma silenciosa. Centralizar operaciones y tipos permite detectar cambios antes. El coste es mantener codegen y paquetes compartidos, pero en un monorepo Nx ese coste esta controlado.

En mobile, Expo y React Native aceleran, pero no eliminan complejidad. Vision camera, SQLite, almacenamiento seguro, navegacion con Expo Router, ESM en Jest, i18n y conectividad tienen matices. El scanner es una pantalla exigente: necesita camara, estado offline, cache cifrada, feedback inmediato, accesibilidad y sincronizacion. No es una lista de componentes; es una herramienta operativa.

La decision de TOTP sobre QR estatico fue central. Un QR estatico es facil de implementar y mostrar, pero facil de capturar. TOTP introduce complejidad: secretos, reloj, ventanas, payload versionado, verificacion y tolerancia. Esa complejidad se justifica porque ataca el problema principal. Es un ejemplo de trade-off correcto: mas dificultad tecnica a cambio de mas resistencia al fraude.

La decision de Phoenix Channels sobre polling responde a revocacion. Polling es simple, pero introduce latencia y carga repetitiva. Channels permiten avisar a scanners conectados cuando se revoca ticket o token. El coste es mantener conexion y manejar reconexiones. Para scanner online, ese coste tiene sentido porque la puerta necesita informacion reciente.

La decision de property-based testing se justifica en dominios con invariantes. En autenticacion, TOTP, QR, cache, sync y estados, probar solo ejemplos felices deja huecos. Las propiedades permiten expresar reglas: un codigo generado debe verificarse en su ventana; un QR expirado debe fallar; una cola no debe duplicar sync; una validacion repetida debe dar resultado coherente. No sustituye a tests E2E, pero descubre errores que los casos manuales no cubren.

La documentacion fue otro reto. Documentos historicos pueden quedar desactualizados cuando el proyecto avanza. Por eso se distingue entre `docs/TFG.md` como fuente tecnica/historica y `.tfg/Memoria_TFG_ZENY_APA.md` como memoria canonica de entrega. Esta separacion evita reescribir todo el historial y permite que la entrega final sea coherente con el estado real.

Estas decisiones funcionan como ADRs distribuidos. La memoria las recoge para que el tribunal no vea solo el resultado, sino el razonamiento. Un TFG de software no se evalua unicamente por pantallas; se evalua por decisiones, trade-offs, pruebas, limites y capacidad de explicar por que el sistema esta construido asi.

## 15.19 Pase visual liquid-glass, accesibilidad de motion y rendimiento en dev

Durante la fase final de pulido visual (mayo 2026) se aplico una estetica **liquid-glass** (glassmorphism) en la landing publica (`/`), el backoffice (`/backoffice/*`) y la demo movil (`apps/mobile-demo`). Se anadieron utilidades CSS (`liquid-glass`, `gradient-border`, `mesh-gradient`, orbes animados) y animaciones con Framer Motion en web y `Animated` en React Native, respetando `prefers-reduced-motion`.

### Bug de secciones vacias con reduced motion

En landing, las secciones "Por que elegir ZENY" y "Catalogo" quedaban invisibles cuando el sistema tenia activado `prefers-reduced-motion: reduce`. La causa fue usar `motion.div`/`motion.li` con `initial={{ opacity: 0 }}` sin transicion efectiva: el contenido permanecia en opacidad cero. La solucion fue renderizar un `div`/`li` estatico cuando reduced motion esta activo y ajustar `viewport.amount` en `whileInView` para evitar que las tarjetas no entren nunca en viewport.

### Warning de Framer Motion "Reduced Motion enabled"

El hook `useReducedMotion()` de Framer Motion emite un `warnOnce` en consola del navegador aunque `MotionConfig reducedMotion="user"` este configurado, porque ese hook no consulta el contexto global. Se sustituyo en `api-health-banner.tsx` por un hook local con `useSyncExternalStore` + `matchMedia`, alineado con el resto de componentes de landing.

### Lentitud percibida: refresh, backoffice y eventos

En desarrollo Windows/WSL2 se observaron:

- `POST /api/auth/refresh` entre 3 y 8 s (round trip Next.js → Phoenix en WSL).
- Bucle de reintentos: `AuthProvider` volvia a llamar `fetchRefresh` tras cada 401, amplificando la latencia.
- `Uncaught TypeError: network error` en `RootLayout` cuando Phoenix estaba caido o el fetch fallaba; el filtro dev solo silenciaba `AbortError`.
- Dashboard backoffice con `fetchPolicy: 'network-only'` en dos queries GraphQL, ignorando cache en cada visita.
- Doble polling de `/health`: `ApiHealthBanner` (cada 15 s) y `useHealthCheck` local en el dashboard.

Mitigaciones aplicadas:

1. Timeout de refresh en dev subido a 15 s (8 s en produccion) y log de latencia si supera 2 s.
2. `refreshAttemptedRef` en `AuthProvider` para un solo intento silencioso por carga de pagina.
3. Handler `unhandledrejection` ampliado para `Failed to fetch` / `network error` en localhost.
4. Dashboard: `cache-and-network` en stats y actividad reciente.
5. Store compartido `useApiHealthStore` alimentado por `ApiHealthBanner` con un unico fetch que parsea servicios (`api`, `database`, `redis`, `meilisearch`); el dashboard consume ese estado sin segundo poller.

Estas medidas mejoran la experiencia en demo local; en produccion el objetivo sigue siendo API <300 ms p99 y refresh estable con cookies httpOnly.

## 15.20 Estrategia demo frente a apps de producto

Existen **tres** apps moviles en el monorepo, con roles distintos:

| App | Rol | Por que existe |
|---|---|---|
| `mobile-user` | Producto ideal (comprador) | Separacion de permisos y UX de consumidor |
| `mobile-manager` | Producto ideal (gestor/escaner) | Camara, offline, scanner REST, Channels |
| `mobile-demo` | Defensa TFG | Demostrar integracion API en una sola instalacion |

No se eliminaron las apps historicas: siguen como referencia de implementacion y tienen suites Jest verdes (87 y 42 tests). La memoria y el guion de defensa priorizan `mobile-demo` + `start_demo` porque reducen friccion ante el tribunal. En un despliegue comercial se mantendrian apps separadas o se unificaria por decision de producto, no por limitacion del backend.

**Explicacion sencilla:** el motor del coche es el backend; para la exposicion se usa un coche de demostracion que hace de comprador y de portero a la vez.

# 16. Sostenibilidad, empleabilidad y criterios transversales

## 16.1 Sostenibilidad

El proyecto contempla despliegue NAS para reducir costes cloud en la demo y reutilizar hardware existente. Docker permite ejecutar servicios con limites de CPU/memoria, evitando maquinas virtuales completas. El modo offline reduce dependencia de red durante validacion y Redis/Meilisearch evitan cargas innecesarias sobre PostgreSQL.

## 16.2 Empleabilidad

ZENY evidencia competencias transferibles: backend Elixir/Phoenix, GraphQL, PostgreSQL, React Native, Next.js, DevOps, seguridad, testing, documentacion y arquitectura. El proyecto puede incorporarse al CV tecnico como una plataforma full-stack multiplataforma con foco en seguridad y sistemas distribuidos.

## 16.3 Correspondencia con criterios transversales (Proyecto Intermodular)

| Modulo | RA/CE relevante | Evidencia en ZENY |
|---|---|---|
| Lenguajes de marcas y sistemas de gestion de informacion | RA1, CE1.e, CE1.f | Markdown, YAML, JSON, GraphQL SDL, Docker Compose, GitHub Actions |
| Sistemas informaticos | RA2, CE2.e | Docker, WSL, NAS, scripts `start_demo`, despliegue |
| Bases de datos | RA2, CE2.b-d | PostgreSQL, Ecto, migraciones, indices, transacciones |
| Programacion | RA4, CE4.b-g | Contextos Elixir, React, TypeScript, dominio ticketing |
| Entornos de desarrollo | RA4, CE4.f | Git, Nx, Conventional Commits, CI, quality gates |
| Digitalizacion aplicada a sectores productivos | RA2, CE2.a-d | Repo estructurado, `.kiro`, automatizacion, trazabilidad |
| Sostenibilidad aplicada al sistema productivo | RA2, CE2.a-d | NAS, contenedores, offline, eficiencia energetica |
| Itinerario personal de empleabilidad I | RA2, CE2.a-d | Competencias full-stack documentadas en §16.6 |
| Programacion multimedia y dispositivos moviles | RA2, CE4.a-b | Expo, scanner, camara, QR dinamico |
| Ingles profesional | RA4, CE4.a-d | Abstract, glosario bilingue, keywords tecnicas |
| Acceso a datos | RA4, CE4.e-f | Ecto, GraphQL resolvers, consultas parametrizadas |
| Sistemas de gestion y procesos | RA3, CE3.e-f | Backoffice, audit logs, Oban, metricas |
| Desarrollo de interfaces | RA4, CE4.c-e | Web publica, dashboard, backoffice, apps moviles |
| Programacion de servicios y procesos | RA3, CE4.i-f | API Phoenix, Channels, Webhooks, concurrencia BEAM |
| Proyecto intermodular | RA5, CE5.a-d | Memoria APA, manual, defensa (`docs/PRESENTATION.md`, `docs/DEMO_SCRIPT.md`) |
| Itinerario personal de empleabilidad II | RA5, CE5.a-g | Viabilidad, mercado, costes, lineas futuras §17.4 |

## 16.4 Viabilidad empresarial

ZENY tiene un modelo SaaS orientado a organizadores de eventos. Las fuentes de ingresos posibles son:

- Comision por entrada vendida.
- Comision de servicio en reventa fan-to-fan (sin margen de especulacion para el vendedor; ver §17.4).
- Artists Marketplace (comision sobre merchandising de artistas).
- Wallet/pulseras NFC en recinto (hardware o servicio).
- Ingresos por colaboraciones con streaming, festivales o artistas.
- Plan mensual para organizadores con volumen alto.
- Servicios premium de analitica, soporte o marca blanca.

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

## 16.7 Marco legal: RGPD y LOPDGDD

ZENY trata datos personales, por lo que debe analizarse bajo el Reglamento General de Proteccion de Datos de la Union Europea y la Ley Organica 3/2018 espanola. El RGPD establece principios como licitud, lealtad, transparencia, minimizacion, exactitud, limitacion del plazo de conservacion, integridad, confidencialidad y responsabilidad proactiva (Parlamento Europeo y Consejo de la Union Europea, 2016). La LOPDGDD adapta el marco al ordenamiento espanol y regula garantias adicionales de derechos digitales (Jefatura del Estado, 2018).

| Categoria de dato | Ejemplo en ZENY | Finalidad | Medida |
|---|---|---|---|
| Identidad | Nombre, email, telefono opcional | Cuenta y comunicacion | Minimizacion y verificacion |
| Seguridad | Sesiones, IP, user-agent | Proteccion contra abuso | Retencion limitada y auditoria |
| Compra | Ordenes, tickets, estado pago | Prestacion del servicio | Integridad y acceso restringido |
| Empresa | Datos de compania, managers | Gestion SaaS | Aislamiento multi-tenant |
| Scanner | Scan logs, dispositivo, evento | Control de acceso y antifraude | Auditoria y pseudonimizacion si aplica |
| Marketing | Preferencias | Comunicaciones opcionales | Consentimiento/revocacion |

Base juridica orientativa:

| Tratamiento | Base juridica probable | Comentario |
|---|---|---|
| Crear cuenta | Ejecucion de contrato o medidas precontractuales | Necesario para prestar servicio |
| Comprar ticket | Ejecucion de contrato | Necesario para emitir entrada |
| Enviar confirmacion | Ejecucion de contrato | Confirmacion operacional |
| Marketing | Consentimiento | Debe poder retirarse |
| Auditoria seguridad | Interes legitimo | Debe ponderarse y minimizarse |
| Backoffice soporte | Interes legitimo/contrato | Acceso limitado y auditado |

El proyecto incorpora medidas alineadas con proteccion de datos desde el diseno:

1. **Minimizacion.** El QR no contiene nombre, email ni precio.
2. **Separacion de roles.** Scanner token no equivale a usuario.
3. **Derechos del usuario.** Exportacion y borrado/anomizacion son flujos previstos.
4. **Seguridad.** Cifrado, tokens hash, cookies `httpOnly`, SecureStore y audit logs.
5. **Retencion.** Los logs deben conservarse solo el tiempo necesario para soporte, fraude y obligaciones legales.
6. **Transparencia.** La politica de privacidad deberia explicar quien trata datos, con que finalidad y como ejercer derechos.

**Explicacion sencilla.** ZENY no debe guardar datos "por si acaso". Debe guardar lo necesario para vender entradas, validar accesos, proteger cuentas y resolver incidencias. Si un dato no ayuda a eso, debe evitarse o anonimizarse.

## 16.8 Accesibilidad e internacionalizacion

La accesibilidad no es un extra estetico. En una plataforma de ticketing, un usuario puede necesitar comprar una entrada, recuperar una cuenta o mostrar un QR en situaciones de presion, poca luz, ruido, movilidad reducida o dispositivos variados. Las WCAG 2.2 del W3C proporcionan un estandar compartido para hacer contenido web mas accesible (World Wide Web Consortium, 2023).

| Area | Criterio practico en ZENY | Ejemplo |
|---|---|---|
| Perceptible | Contraste suficiente y textos legibles | Botones y estados de ticket claros |
| Operable | Navegacion con teclado y areas tactiles | Formularios web y botones moviles de 44x44 |
| Comprensible | Errores claros y lenguaje directo | "Ticket ya usado" frente a error generico |
| Robusto | HTML semantico y labels | Inputs, tablas y dialogs accesibles |
| Movil | Feedback haptico/visual sin depender solo del color | Scanner valido/invalido con texto e icono |

La internacionalizacion permite que la plataforma tenga textos en espanol e ingles sin duplicar logica. Esto afecta a web, apps moviles, emails, errores API y estados de dominio. Un error de i18n no deberia romper la funcionalidad: si falta una traduccion, debe existir fallback. En defensa se puede explicar que i18n no es solo traducir menus; tambien implica fechas, zonas horarias, monedas, plurales y mensajes de error.

## 16.9 Observabilidad, runbooks y operacion

Una aplicacion demo puede parecer correcta hasta que falla. Por eso ZENY incorpora observabilidad: logs estructurados, metricas, trazas, health checks, Sentry, Prometheus, Grafana y Jaeger. La observabilidad responde tres preguntas: que esta pasando, donde ocurre y que impacto tiene.

| Senal | Uso | Ejemplo |
|---|---|---|
| Logs | Eventos discretos y errores | Webhook invalido, scan conflict |
| Metricas | Tendencias numericas | Latencia p95, jobs fallidos, cache hit ratio |
| Trazas | Camino de una peticion | GraphQL -> contexto -> DB -> external API |
| Health checks | Estado de dependencias | PostgreSQL, Redis, Meilisearch |
| Alertas | Accion inmediata | DDoS, error rate alto, DB saturada |

Runbooks recomendados:

| Incidencia | Diagnostico | Accion |
|---|---|---|
| API no responde | Revisar health, logs, CPU/memoria | Reiniciar release o escalar replica |
| DB lenta | Revisar queries, locks, indices | Reducir carga, matar query, planificar indice |
| Redis caido | Ver degradacion y rate limit | Activar fallback o reiniciar Redis |
| Meilisearch caido | Ver fallback DB | Pausar indexacion y recuperar servicio |
| Webhook fallando | Revisar firma, secreto, worker | Rotar secreto o reencolar eventos |
| Scanner sin red | Confirmar cache descargada | Operar offline y sincronizar despues |
| Muchos 401 | Revisar expiracion/refresh | Validar cookies/tokens y hora del servidor |
| DDoS | Revisar IPs, rutas, rate limit | Bloquear patrones, cachear, escalar |

**Explicacion sencilla.** Observabilidad es tener panel de instrumentos. Si el coche falla, no basta con decir "no anda"; hay que saber si falta gasolina, si falla el motor o si se calento. En ZENY, las metricas y logs cumplen esa funcion.

## 16.10 Modelo de negocio ampliado

ZENY podria evolucionar como SaaS B2B para organizadores de eventos. El cliente principal no es solo el comprador final, sino el organizador que necesita vender, controlar accesos, gestionar managers y reducir fraude. Esto permite varios modelos de monetizacion:

| Modelo | Ventaja | Riesgo |
|---|---|---|
| Comision por entrada | Escala con ventas | Sensible a comparacion con competidores |
| Suscripcion mensual | Ingresos previsibles | Menos atractivo para eventos esporadicos |
| Plan self-hosted | Control para clientes tecnicos | Mayor soporte y complejidad |
| Licencia por evento | Simple para organizadores pequenos | Ingresos irregulares |
| Modulos premium | Analitica, CRM, integraciones | Riesgo de fragmentar producto |
| Servicios profesionales | Implantacion, soporte, migracion | Escala peor que SaaS puro |

La propuesta de valor se puede resumir en cuatro ejes:

1. **Seguridad antifraude.** QR dinamico, scanner offline, auditoria.
2. **Control operativo.** Managers, eventos, roles, backoffice.
3. **Flexibilidad.** Web, apps, APIs, proveedores de pago.
4. **Coste/despliegue.** Posibilidad de demo local/NAS y evolucion cloud.

Para no caer en promesas excesivas, la memoria debe diferenciar entre producto academico y negocio real. Como producto real harian falta soporte, terminos legales, privacidad formal, pasarelas certificadas, analitica comercial, SLA, atencion al cliente y pruebas de carga en produccion.

## 16.11 Datos, analitica y evolucion

La analitica futura puede convertir ZENY en una herramienta de decision para organizadores. No se trata solo de vender entradas, sino de entender demanda, asistencia, canales, horarios de compra y comportamiento en puerta.

| Analitica | Datos necesarios | Tecnologia posible |
|---|---|---|
| Ventas por hora | Ordenes y pagos | PostgreSQL / ClickHouse |
| Embudo de compra | Eventos frontend + ordenes | ClickHouse |
| Asistencia real | Scan logs | PostgreSQL / TimescaleDB |
| Picos de entrada | Scans por minuto | TimescaleDB |
| Conversion por evento | Vistas, clicks, compras | ClickHouse |
| Alertas operativas | Jobs, errores, latencia | Prometheus/Grafana |
| Fraude potencial | Duplicados, conflictos, IPs | Consultas analiticas y reglas |

PostgreSQL es suficiente para la fuente transaccional. ClickHouse tendria sentido si el volumen analitico crece y se necesitan agregaciones rapidas sobre millones de eventos. TimescaleDB encajaria si se quiere explotar series temporales, por ejemplo escaneos por minuto, latencia de validacion o metricas historicas de infraestructura. La decision futura deberia tomarse por datos medidos, no por moda tecnologica.

# 17. Conclusiones

## 17.1 Grado de consecucion de objetivos

Los objetivos principales se han alcanzado. El sistema integra backend Phoenix, web unificada, apps moviles de producto, app de demostracion, ticketing TOTP, escaner offline, seguridad, pruebas automatizadas (unitarias, property-based, Jest y Playwright E2E) y despliegue reproducible con `start_demo`. El objetivo 9 (verificacion) se materializa en el capitulo 13 y en la tabla 14.8, con la salvedad de que la cobertura ExCoveralls del backend y una re-ejecucion E2E deben confirmarse con Docker y API activos antes de la defensa.

La parte mas relevante tecnicamente sigue siendo el **backend**: coordina transacciones, RBAC, auditoria, Channels, jobs, cache y validacion antifraude. Los clientes demuestran que ese nucleo es integrable, no dependiente de una sola pantalla.

## 17.2 Aprendizaje obtenido

El proyecto demuestra que una aplicacion multiplataforma real no consiste en sumar pantallas. La dificultad esta en el contrato entre capas: que el modelo de datos soporte el negocio, que el backend proteja invariantes, que los clientes consuman datos tipados y que las operaciones sean observables. Tambien se ha aprendido la importancia de documentar problemas reales: WSL, dependencias, migraciones, N+1, timeouts, tokens y offline sync.

## 17.3 Limitaciones

Las principales limitaciones son:

- La demo se orienta a entorno local/NAS, no a produccion cloud real con SLA.
- No hay suite Playwright sobre apps Expo; la validacion movil de defensa combina Jest parcial y guion manual (`DEMO_SCRIPT.md`).
- Los load tests k6 existen pero no se han ejecutado contra un entorno equivalente a produccion.
- La cobertura de lineas del backend requiere informe ExCoveralls con base de datos viva; no debe confundirse con el recuento de tests.
- Algunas integraciones (pagos reales, OAuth en todos los clientes) dependen de credenciales productivas.
- Las capturas finales y el PDF deben generarse manualmente antes de entregar.

## 17.4 Futuras lineas de trabajo (Fase 19)

Las siguientes lineas estan planificadas en **Fase 19** de [`.kiro/specs/core-platform-foundation/tasks.md`](.kiro/specs/core-platform-foundation/tasks.md) y quedan **fuera del alcance del TFG**. Ninguna esta implementada en la entrega actual. La version academica detallada coincide con [docs/TFG.md](docs/TFG.md) §10.5.

| ID | Linea de producto | Descripcion y encaje con ZENY | Complejidad |
|---|---|---|---|
| **122** | Marketplace fan-to-fan (reventa) | Reventa de **entradas** entre usuarios. **Precio maximo = precio original** (sin especulacion). Nuevo secreto TOTP al comprador; max. 2 reventas por ticket. Distinto de Artists Marketplace y de merch. | Alta |
| **123** | Social y asistencia en grupo | Grupos para ir juntos a eventos; **niveles de amistad**; gamificacion de asistencia en grupo (logros, rachas, feed). | Media-alta |
| **124** | Musica y recomendaciones | Spotify/Apple Music; recomendaciones por historial de escucha. Complementa Colaboraciones (128a). | Media |
| **128a** | Colaboraciones | Integraciones B2B con **streaming**, **festivales** y **artistas**: descubrimiento cruzado, venta enlazada, campanas conjuntas. | Alta |
| **125** | Analitica y marketing | Dashboard organizador (ventas, demografia, embudo); email, promos, early access. | Media |
| **126a** | Zonas de recinto | Elegir **grada, pista, VIP, tribuna**, etc. (categorias de acceso), no mapa interactivo butaca a butaca. Stock por zona. | Media |
| **126b** | Artists Marketplace | Artistas venden **su merchandising** en marketplace centralizado (no reventa de entradas). | Media-alta |
| **127** | Cartera / Wallet ZENY | Cartera **NFC digital** online/offline y/o **pulseras fisicas** con wallet vinculado al usuario; menos dependencia de movil, tarjeta o efectivo en recinto; fallback QR/TOTP en puerta. | Alta |

Otras mejoras tecnicas no ligadas a Fase 19 de producto: load testing k6 con informe publicado, E2E movil (Detox/Maestro), hardening de secretos en produccion y exportacion automatizada de informes post-evento.

## 17.5 Evolucion tecnologica posible

El stack actual es adecuado para un TFG completo y una demo coherente, pero no debe entenderse como la unica solucion posible. Si ZENY evolucionara hacia producto real, podria estudiarse una arquitectura mixta o de microservicios cuando existan motivos medibles: equipos separados, dominios con escalado independiente, requisitos de latencia extremos o necesidades analiticas especificas.

Rust podria utilizarse en servicios criticos de rendimiento o seguridad, por ejemplo un validador de tickets de muy baja latencia construido con Axum. Go podria encajar en servicios simples de alta concurrencia, workers especializados o herramientas internas por su despliegue sencillo y ecosistema cloud. Zig podria explorarse para componentes de bajo nivel, aunque su madurez de ecosistema web es menor y exigiria mas esfuerzo de mantenimiento.

En frontend, Svelte podria reducir complejidad de estado en experiencias interactivas y Astro podria servir paginas de marketing o documentacion con menor carga JavaScript. No sustituirian necesariamente a Next.js en dashboard/backoffice, pero podrian complementar el producto si se separan superficies.

En datos, PostgreSQL sigue siendo la fuente de verdad transaccional mas razonable. Sin embargo, TimescaleDB podria aportar valor si la plataforma incorporara series temporales densas, por ejemplo telemetria de scanners, asistencia minuto a minuto o metricas historicas por evento. ClickHouse seria interesante para analitica pesada y dashboards agregados de gran volumen. MongoDB podria encajar en documentos flexibles o catalogos poco relacionales, aunque no seria la primera opcion para ordenes, pagos y tickets por sus invariantes transaccionales.

Valkey podria evaluarse como alternativa compatible con Redis para cache, locks y rate limiting, especialmente si el proyecto quisiera evitar dependencia directa del ecosistema Redis comercial. Para colas, Exq seria una alternativa Redis-backed a Oban cuando se necesitara compatibilidad con flujos tipo Sidekiq/Resque o separar jobs de PostgreSQL (akira, s. f.). Para rate limiting, Hammer con backend Redis ya encaja con el proyecto y su backend documenta consideraciones de pipelining y conexiones sobre Redix (ExHammer, s. f.).

La decision de migrar a microservicios no deberia tomarse por moda. En el estado actual, el monolito modular Phoenix es mas facil de razonar, probar y defender. La separacion futura tendria sentido solo si un dominio como pagos, analitica, notificaciones o scanner alcanza necesidades independientes claras.

## 17.6 Cierre academico

ZENY demuestra que un TFG puede ser mas que una aplicacion con varias pantallas. El proyecto aborda un problema con consecuencias reales: vender entradas, protegerlas frente a copia, permitir acceso a eventos, mantener funcionamiento sin red y registrar evidencia. Para resolverlo se han combinado fundamentos de programacion, datos, seguridad, arquitectura, interfaces, movilidad, sistemas y documentacion.

La aportacion principal no es inventar TOTP ni GraphQL ni Phoenix. La aportacion consiste en integrar esas piezas en un caso de uso coherente y defendible. Un QR dinamico aislado no basta; necesita backend, estado, scanner, cache, sync y auditoria. Una app movil aislada no basta; necesita contratos, permisos y almacenamiento seguro. Una base de datos aislada no basta; necesita reglas de negocio y transacciones. La calidad aparece en la relacion entre capas.

El proyecto tambien ensena una idea importante: la honestidad tecnica aumenta la calidad de la defensa. Decir que algo esta demo-ready, preparado para evolucionar o pendiente de certificacion no resta valor; lo clarifica. Un sistema comercial real requiere soporte, legal, SLA, pruebas de carga en campo, credenciales productivas y procesos de operacion. El TFG no sustituye todo eso, pero si demuestra que la base tecnica se ha pensado con rigor.

Como cierre, ZENY queda como una plataforma academica completa, con nucleo de ticketing y scanner implementado segun el estado del repositorio, documentacion canonica en `.tfg`, rutas de despliegue y futuras lineas realistas. La defensa debe centrarse en la cadena completa: problema del QR estatico, decision TOTP, cache offline cifrada, sincronizacion, backend Phoenix, PostgreSQL como fuente de verdad, apps cliente y limites honestos. Esa cadena es la prueba del trabajo.

# 18. Bibliografia

Absinthe GraphQL. (s. f.). *Absinthe documentation*. Recuperado el 25 de mayo de 2026, de https://hexdocs.pm/absinthe/

akira. (s. f.). *Exq: Job processing library for Elixir compatible with Resque/Sidekiq* [Repositorio GitHub]. Recuperado el 25 de mayo de 2026, de https://github.com/akira/exq

Apollo GraphQL. (s. f.). *Apollo Client documentation*. Recuperado el 25 de mayo de 2026, de https://www.apollographql.com/docs/react/

Apple Inc. (s. f.). *Sign in with Apple*. Recuperado el 25 de mayo de 2026, de https://developer.apple.com/documentation/SigninwithApple

bluehatbrit. (2022, septiembre 5). *We use Elixir at DICE for event ticketing and discovery* [Comentario en Hacker News]. Hacker News. https://news.ycombinator.com/item?id=32722391

Docker, Inc. (s. f.). *Docker documentation*. Recuperado el 25 de mayo de 2026, de https://docs.docker.com/

Elixir. (s. f.). *The Elixir programming language*. Recuperado el 25 de mayo de 2026, de https://elixir-lang.org/

Erlang Ecosystem Foundation. (s. f.). *Erlang/OTP documentation*. Recuperado el 25 de mayo de 2026, de https://www.erlang.org/docs

European Parliament and Council of the European Union. (2016). *Regulation (EU) 2016/679 of the European Parliament and of the Council*. EUR-Lex. https://eur-lex.europa.eu/eli/reg/2016/679/oj

Expo. (s. f.). *Expo documentation*. Recuperado el 25 de mayo de 2026, de https://docs.expo.dev/

ExHammer. (s. f.). *hammer-backend-redis: A Redis backend for the Hammer rate-limiter* [Repositorio GitHub]. Recuperado el 25 de mayo de 2026, de https://github.com/ExHammer/hammer-backend-redis

Firebase. (s. f.). *Firebase Cloud Messaging*. Recuperado el 25 de mayo de 2026, de https://firebase.google.com/docs/cloud-messaging

Gamma, E., Helm, R., Johnson, R., & Vlissides, J. (1994). *Design patterns: Elements of reusable object-oriented software*. Addison-Wesley.

Google for Developers. (s. f.-a). *Overview: Google Pay API*. Recuperado el 25 de mayo de 2026, de https://developers.google.com/pay/api/web/overview

Google for Developers. (s. f.-b). *Using OAuth 2.0 to access Google APIs*. Recuperado el 25 de mayo de 2026, de https://developers.google.com/identity/protocols/oauth2

GraphQL Foundation. (s. f.). *GraphQL documentation*. Recuperado el 25 de mayo de 2026, de https://graphql.org/learn/

Kubernetes. (s. f.). *Kubernetes documentation*. Recuperado el 25 de mayo de 2026, de https://kubernetes.io/docs/

Jefatura del Estado. (2018). *Ley Organica 3/2018, de 5 de diciembre, de Proteccion de Datos Personales y garantia de los derechos digitales*. Boletin Oficial del Estado. https://www.boe.es/buscar/act.php?id=BOE-A-2018-16673

Martin, R. C. (2017). *Clean architecture: A craftsman's guide to software structure and design*. Prentice Hall.

M'Raihi, D., Bellare, M., Hoornaert, F., Naccache, D., & Ranen, O. (2005). *HOTP: An HMAC-based one-time password algorithm* (RFC 4226). Internet Engineering Task Force. https://www.rfc-editor.org/rfc/rfc4226

M'Raihi, D., Machani, S., Pei, M., & Rydell, J. (2011). *TOTP: Time-based one-time password algorithm* (RFC 6238). Internet Engineering Task Force. https://www.rfc-editor.org/rfc/rfc6238

Meilisearch. (s. f.). *Meilisearch documentation*. Recuperado el 25 de mayo de 2026, de https://www.meilisearch.com/docs

Open Web Application Security Project. (2021). *OWASP Top 10: The ten most critical web application security risks*. https://owasp.org/Top10/

OWASP Foundation. (2023a). *OWASP API Security Top 10*. Recuperado el 25 de mayo de 2026, de https://owasp.org/API-Security/editions/2023/en/0x00-header/

OWASP Foundation. (2023b). *OWASP Application Security Verification Standard*. Recuperado el 25 de mayo de 2026, de https://owasp.org/www-project-application-security-verification-standard/

OWASP Foundation. (2024). *Mobile Application Security Verification Standard*. Recuperado el 25 de mayo de 2026, de https://mas.owasp.org/MASVS/

OWASP Cheat Sheet Series. (s. f.). *Denial of Service Cheat Sheet*. Recuperado el 25 de mayo de 2026, de https://cheatsheetseries.owasp.org/cheatsheets/Denial_of_Service_Cheat_Sheet.html

Next.js. (s. f.). *Next.js documentation*. Recuperado el 25 de mayo de 2026, de https://nextjs.org/docs

National Institute of Standards and Technology. (2024). *Digital identity guidelines: Authentication and lifecycle management* (SP 800-63B). https://pages.nist.gov/800-63-3/sp800-63b.html

Nx. (s. f.). *Nx documentation*. Recuperado el 25 de mayo de 2026, de https://nx.dev/docs

Oban. (s. f.). *Oban documentation*. Recuperado el 25 de mayo de 2026, de https://hexdocs.pm/oban/

PayPal. (s. f.). *Orders API v2*. Recuperado el 25 de mayo de 2026, de https://developer.paypal.com/docs/api/orders/v2/

Phoenix Framework. (s. f.). *Phoenix framework documentation*. Recuperado el 25 de mayo de 2026, de https://hexdocs.pm/phoenix/

Playwright. (s. f.). *Playwright documentation*. Recuperado el 26 de mayo de 2026, de https://playwright.dev/docs/intro

PostgreSQL Global Development Group. (s. f.). *PostgreSQL documentation*. Recuperado el 25 de mayo de 2026, de https://www.postgresql.org/docs/

React Native. (s. f.). *React Native documentation*. Recuperado el 25 de mayo de 2026, de https://reactnative.dev/docs/

Redis. (s. f.). *Redis documentation*. Recuperado el 25 de mayo de 2026, de https://redis.io/docs/

Revolut. (s. f.). *Accept online payments with Revolut Pay on web*. Recuperado el 25 de mayo de 2026, de https://developer.revolut.com/docs/guides/accept-payments/online-payments/revolut-pay/web

StreamData. (s. f.). *StreamData: Property-based testing for Elixir* [Repositorio GitHub]. Recuperado el 26 de mayo de 2026, de https://github.com/whatyouhide/stream_data

Stripe. (s. f.). *The Payment Intents API*. Recuperado el 25 de mayo de 2026, de https://docs.stripe.com/payments/payment-intents

Terraform. (s. f.). *Terraform documentation*. Recuperado el 25 de mayo de 2026, de https://developer.hashicorp.com/terraform/docs

World Wide Web Consortium. (2023). *Web Content Accessibility Guidelines (WCAG) 2.2*. https://www.w3.org/TR/WCAG22/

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
| GraphQL auth | Web, mobile-user, mobile-manager, mobile-demo | `Zeny.Auth`, resolvers de autenticacion |
| GraphQL eventos | Web publica, dashboards, apps moviles | `Zeny.Events`, `Zeny.Search` |
| GraphQL companias | Dashboard, backoffice, manager, mobile-demo | `Zeny.Companies`, RBAC por compania |
| GraphQL tickets | Comprador, gestor, backoffice, mobile-demo | `Zeny.Tickets`, `Zeny.Orders` |
| REST scanner | mobile-manager, mobile-demo | `ScannerController`, `Zeny.Tickets` |
| REST webhooks | Stripe y proveedores futuros | `WebhookController`, Oban workers |
| Channels | Scanner online y revocaciones | `scanner:event_id` |

### D.2 Checklist tecnico de demo

1. Ejecutar `scripts/start_demo.ps1` o `scripts/start_demo.sh` (ver `docs/DEMO_START.md`).
2. Comprobar URLs: API :4000, web :3000, backoffice `/backoffice`.
3. Verificar web publica: busqueda, detalle y compra en modo test.
4. Verificar backoffice: acceso restringido, usuarios, empresas y auditoria.
5. Verificar `mobile-demo`: compra mock, QR, activacion escaner, scan online/offline.
6. Opcional: repetir flujos con `mobile-user` y `mobile-manager` en Expo dev.
7. Simular revocacion por Channel en dispositivos conectados.
8. Re-ejecutar `pnpm exec playwright test` y guardar log si se exige evidencia E2E.

### D.2.1 Cuentas demo (referencia operativa)

| Perfil | Email | Uso |
|---|---|---|
| Superadmin | `admin@zeny.app` | Backoffice completo |
| Soporte | `soporte@zeny.app` | Backoffice limitado |
| Admin empresa | `carlos.garcia@nochesdeverano.es` | Dashboard web |
| Manager | `pablo.ruiz@nochesdeverano.es` | Dashboard + escaner movil |
| Usuario | `javier.moreno@gmail.com` | Compra y tickets |

Contrasenas y tokens de escaner (`FEST01`, etc.): ver `docs/DEMO_START.md` y `docs/MOBILE_DEMO_CHEATSHEET.md`. No incluir secretos de produccion en la memoria exportada.

### D.2.2 Comandos de verificacion (tests)

```bash
# Backend (requiere Docker + DB)
bash run_in_api.sh mix test

# Frontends
pnpm exec nx run web:test
pnpm exec nx run mobile-user:test
pnpm exec nx run mobile-manager:test

# E2E (API + web + Docker)
pnpm exec playwright test
```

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

## Anexo E. Guion de defensa y demo tecnica

Este anexo propone un guion de defensa de 10 a 15 minutos. Debe adaptarse al tiempo disponible, pero ayuda a presentar el proyecto como una historia tecnica coherente.

| Minuto | Bloque | Mensaje principal | Evidencia |
|---|---|---|---|
| 0-1 | Problema | QR estatico, fraude y falta de red en puerta | Planteamiento del problema |
| 1-2 | Solucion | Plataforma SaaS con QR TOTP y scanner offline | Diagrama arquitectura |
| 2-4 | Backend | Phoenix, GraphQL, REST, jobs, Channels | Capitulo 8 |
| 4-5 | Datos | PostgreSQL, tickets, ordenes, scan logs | ERD |
| 5-7 | Demo compra | Evento -> orden -> ticket -> QR | Web o `mobile-demo` |
| 7-9 | Demo scanner | Online/offline, sync, conflicto | `mobile-demo` / manager |
| 9-10 | Seguridad | RBAC, auditoria, rate limit, secretos | Capitulo 11 |
| 10-11 | Infra/operacion | Docker, NAS, observabilidad, rollback | Capitulos 7 y 16 |
| 11-12 | Resultados | Que se ha conseguido y limites honestos | Capitulos 14 y 17 |
| 12-15 | Preguntas | Responder trade-offs y futuras lineas | Anexos |

Preguntas dificiles y respuestas recomendadas:

| Pregunta | Respuesta sintetica |
|---|---|
| Por que no usar solo QR estatico | Porque una captura mantiene todo el valor; TOTP reduce ventana de abuso |
| Por que offline si aumenta riesgo | Porque la puerta debe seguir funcionando; el riesgo se controla con cache cifrada y sync |
| Por que no microservicios | Para TFG y demo, monolito modular reduce complejidad; se puede extraer dominios despues |
| Que pasa si Stripe falla | La orden queda pendiente/fallida, no se activan tickets sin webhook valido |
| Que pasa si hay DDoS | Rate limits, proxy/cache, limites GraphQL y separacion scanner/publico |
| Como se cumple RGPD | Minimizacion, derechos usuario, seguridad, retencion y no datos innecesarios en QR |
| Que limitacion reconoces | Integraciones reales y load testing requieren entorno productivo/sandbox completo |

Checklist final antes de defensa:

1. Exportar memoria con indice automatico, Arial 11, interlineado 1,5 y paginas numeradas.
2. Revisar que la demo local/NAS arranca.
3. Preparar usuarios y evento demo.
4. Probar flujo de compra o dejar documentado el modo test.
5. Probar scanner online y offline.
6. Tener capturas por si falla internet durante la defensa.
7. Llevar respuesta clara sobre limitaciones y futuras mejoras.
