# Manual de Usuario — ZENY

> Guía práctica para usar ZENY como comprador, gestor de eventos o administrador. Está escrita para entender la plataforma sin depender de imágenes externas: cada pantalla se describe con lo que el usuario ve, lo que puede hacer y lo que conviene comprobar.

---

## Tabla de Contenidos

1. [Guía del Usuario Consumidor](#1-guía-del-usuario-consumidor)
2. [Guía del Gestor de Eventos (Manager)](#2-guía-del-gestor-de-eventos-manager)
3. [Guía del Administrador (Backoffice)](#3-guía-del-administrador-backoffice)
4. [Guía Textual de Pantallas y Recorridos](#4-guía-textual-de-pantallas-y-recorridos)
5. [Notas de Alcance para la Demo TFG](#5-notas-de-alcance-para-la-demo-tfg)

---

## 1. Guía del Usuario Consumidor

Esta primera parte está pensada para la persona que llega a ZENY con una intención sencilla: encontrar un evento, comprar una entrada y entrar al recinto sin líos. La plataforma intenta que ese camino sea directo, pero por debajo pasan muchas cosas: reserva de stock, pago, generación del ticket, QR dinámico y validación antifraude. No hace falta conocer todo eso para usarla, aunque sí ayuda saber qué esperar en cada paso.

---

### 1.1 Registro y Login

#### Crear una cuenta nueva

1. Abre ZENY desde la web (`http://localhost:3000` en demo local o `zeny.es` en un despliegue real) o desde la app móvil disponible para la demostración.
2. Pulsa **Crear cuenta** o **Registrarse**.
3. Completa el formulario:
   - **Email**: será tu identificador principal.
   - **Nombre de usuario**: nombre público dentro de la plataforma.
   - **Contraseña**: debe tener al menos 8 caracteres y combinar letras y números.
4. Confirma el registro.
5. Si los datos son correctos, entrarás en la zona principal de ZENY.

Si el email o el nombre de usuario ya existen, ZENY lo indica en el propio formulario. La idea es que el error sea claro, sin esos mensajes fríos que obligan a adivinar qué ha pasado.

#### Iniciar sesión con email y contraseña

1. Pulsa **Iniciar sesión**.
2. Introduce tu email y contraseña.
3. Confirma con **Entrar**.
4. Si todo encaja, la plataforma carga tu sesión y muestra el contenido correspondiente a tu perfil.

Por seguridad, varios intentos fallidos en poco tiempo pueden bloquear temporalmente la cuenta. Es una medida un poco incómoda, sí, pero evita ataques de fuerza bruta sobre cuentas reales.

#### Iniciar sesión con Google o Apple

ZENY contempla autenticación con Google y Apple como parte del diseño del proyecto. En la demo, estos accesos pueden mostrarse desactivados o funcionar de forma limitada según la configuración de claves externas. Si están activos:

1. Pulsa **Continuar con Google** o **Continuar con Apple**.
2. Autoriza el acceso en el proveedor.
3. ZENY crea o recupera tu cuenta y te devuelve a la aplicación.

Si en una demo local el botón informa de que OAuth no está configurado, no es un fallo del recorrido principal. El flujo base de email y contraseña es el camino recomendado para la defensa.

#### Recuperar contraseña

1. En la pantalla de login, pulsa **¿Olvidaste tu contraseña?**.
2. Escribe el email de tu cuenta.
3. Solicita el enlace de recuperación.
4. Revisa el correo.
5. Abre el enlace y define una contraseña nueva.

El enlace caduca en 1 hora. Además, cuando se cambia la contraseña se invalidan las sesiones activas, porque no tendría sentido dejar puertas abiertas después de recuperar una credencial.

#### Autenticación de dos factores

Los perfiles sensibles, como gestores o administradores, pueden proteger la cuenta con 2FA basado en TOTP:

1. Entra en **Perfil → Seguridad**.
2. Activa la autenticación de dos factores.
3. Vincula el código con una app como Google Authenticator, Authy o 1Password.
4. Introduce el código de 6 dígitos para confirmar.
5. Guarda los códigos de respaldo.

La verdad es que este paso puede parecer extra, pero en una plataforma donde se gestionan entradas, roles y validaciones de acceso tiene mucho sentido.

---

### 1.2 Navegación y Búsqueda de Eventos

#### Pantalla principal

La pantalla principal muestra eventos publicados y próximos. En la web final, esta zona funciona como landing pública y escaparate de eventos; en la demo local se apoya en los datos semilla creados por `scripts/start_demo`. Verás tarjetas con título, fecha, recinto y una llamada a entrar en el detalle.

#### Buscar eventos

1. Usa la barra de búsqueda.
2. Escribe el nombre del evento, artista, recinto o categoría.
3. Revisa los resultados.

La búsqueda está pensada para ser tolerante. Si escribes algo parecido a "concieto", por ejemplo, la experiencia no debería romperse por una letra mal puesta. Además, cuando Meilisearch no está disponible, el backend puede degradar a una búsqueda más simple en base de datos.

#### Filtrar resultados

Los filtros permiten reducir ruido cuando hay muchos eventos:

| Filtro | Para qué sirve | Ejemplo |
| --- | --- | --- |
| Categoría | Acotar por tipo de evento | Concierto, festival, teatro |
| Fecha | Ver eventos en una ventana concreta | Hoy, esta semana, este mes |
| Ubicación | Localizar eventos cercanos o en una ciudad | Madrid, Valencia |

Un buen uso de filtros es combinar búsqueda y fecha. Por ejemplo: buscar "indie" y limitar a "este mes" ayuda a encontrar eventos relevantes sin navegar tarjeta por tarjeta.

#### Página de detalle del evento

Al abrir un evento, ZENY muestra la información necesaria para decidir:

- Nombre del evento.
- Descripción y categoría.
- Fecha, hora y zona horaria.
- Recinto o venue.
- Empresa organizadora.
- Tipos de entrada disponibles.
- Botón de compra si el evento está publicado y la venta está abierta.

Aquí conviene fijarse en dos cosas: la fecha real del evento y la disponibilidad de entradas. Puede parecer obvio, pero en ticketing esos dos datos son los que más evitan errores.

---

### 1.3 Compra de Entradas

#### Selección de entradas

1. En el detalle del evento, pulsa **Comprar entradas**.
2. Elige el tipo de entrada: General, VIP, Pista u otra modalidad definida por la empresa.
3. Selecciona la cantidad.
4. Revisa el subtotal.
5. Continúa al pago.

Al iniciar la compra, ZENY reserva temporalmente el stock. Esa reserva dura 15 minutos. Es como apartar una entrada en taquilla mientras sacas la tarjeta: nadie más debería llevársela, pero tampoco puede quedar bloqueada para siempre.

#### Pago

El proyecto usa Stripe como integración principal para el flujo de pago. Según el entorno:

- En la web o apps de producto, el pago se plantea con Stripe Elements o Payment Sheet.
- En `mobile-demo`, el flujo de compra está preparado para demostrar el ciclo completo con confirmación controlada sobre el backend.
- En desarrollo, las claves de prueba y webhooks permiten simular pagos sin tocar dinero real.

Durante el pago, ZENY no activa las entradas solo porque el cliente diga "pagado". El backend espera confirmación del proveedor o del flujo de demo y después cambia la orden a estado pagado. Esto evita tickets fantasma si se corta la red justo en el momento más delicado.

#### Confirmación de compra

Cuando la compra se confirma:

- Aparece un resumen del pedido.
- La orden pasa a pagada.
- Los tickets se activan.
- Las entradas quedan disponibles en **Mis Entradas**.
- El sistema puede enviar email de confirmación.

No hace falta imprimir nada. De hecho, el punto fuerte de ZENY es que la entrada digital no es una imagen estática: vive dentro de la aplicación y genera un QR temporal.

---

### 1.4 Visualización y Gestión de Entradas

#### Acceder a tus entradas

1. Entra en **Mis Entradas** desde el menú principal, dashboard o barra inferior de la app.
2. Revisa la lista de tickets asociados a tu cuenta.
3. Abre la entrada del evento al que vas a asistir.

Cada tarjeta de entrada resume el evento, la fecha, el tipo de ticket y su estado. Si una entrada está usada, cancelada o pendiente, el estado debe aparecer de forma visible.

#### Código QR dinámico

Al abrir una entrada activa aparece un QR que rota cada 30 segundos mediante TOTP. Esto significa que el código no es una foto permanente, sino una prueba temporal.

Piénsalo como una llave que cambia de forma cada medio minuto. Si alguien intenta reutilizar una imagen antigua, el escáner debería rechazarla porque la ventana temporal ya no coincide.

El detalle de entrada muestra:

- QR grande y legible.
- Temporizador de rotación.
- Nombre del evento.
- Fecha y recinto.
- Tipo de entrada.
- Estado del ticket.

#### Presentar la entrada en el recinto

1. Abre ZENY antes de llegar al control de acceso.
2. Entra en **Mis Entradas**.
3. Selecciona el ticket correcto.
4. Sube el brillo de la pantalla si el recinto está oscuro.
5. Muestra el QR activo al personal.

Si tu móvil no tiene internet en ese momento, el sistema puede seguir funcionando porque el personal de puerta puede validar contra una caché offline cifrada. Aun así, es recomendable abrir la entrada antes de entrar en zonas con mala cobertura.

---

### 1.5 Gestión del Perfil

#### Información personal

Desde **Perfil** puedes actualizar:

| Campo | Descripción |
| --- | --- |
| Nombre de usuario | Identificador visible en la plataforma |
| Idioma | Español o inglés, según disponibilidad del entorno |
| Tema | Claro, oscuro o sistema |
| Avatar | Imagen asociada al perfil |

Los cambios se guardan desde el botón de confirmación del formulario. Si algo no cumple validación, ZENY lo muestra cerca del campo afectado.

#### Preferencias de notificación

Puedes activar o desactivar canales:

- Email.
- Push móvil.
- SMS.

No todas las integraciones externas tienen por qué estar activas en la demo local. El diseño del proyecto las contempla, pero algunas dependen de credenciales de terceros.

#### Sesiones activas

En **Perfil → Seguridad** puedes revisar dispositivos con sesión abierta. Si ves una sesión que no reconoces, revócala y cambia la contraseña. Es una acción pequeña, pero da bastante tranquilidad.

#### Privacidad: exportar datos

ZENY contempla exportación de datos personales como parte del enfoque GDPR:

1. Entra en **Perfil → Privacidad**.
2. Solicita la exportación.
3. El sistema prepara un archivo JSON con la información asociada a tu cuenta.
4. Recibes el enlace cuando el proceso termina.

#### Eliminar cuenta

La eliminación requiere confirmación de identidad. Si hay tickets activos o transacciones pendientes, la plataforma puede impedir la eliminación inmediata. No es por fastidiar: es para no romper obligaciones relacionadas con compras, auditoría y acceso a eventos.

---

## 2. Guía del Gestor de Eventos (Manager)

El gestor es quien convierte ZENY en una herramienta de trabajo. Crea eventos, configura entradas, invita equipo y, llegado el día, activa el escáner. Es el perfil que más se parece a estar "entre bambalinas": no solo ve la cara bonita del evento, también controla la operación.

---

### 2.1 Configuración de la Empresa

#### Aceptar una invitación

1. Revisa el email de invitación enviado por un COMPANY_ADMIN.
2. Abre el enlace.
3. Si ya tienes cuenta, inicia sesión.
4. Si no tienes cuenta, regístrate.
5. ZENY vincula tu usuario a la empresa con el rol asignado.

El enlace caduca a los 7 días. Si se pasa el plazo, basta con pedir una nueva invitación.

#### Crear una empresa nueva

1. Inicia sesión.
2. Entra en **Empresas**.
3. Pulsa **Crear empresa**.
4. Completa nombre, email de contacto y descripción si procede.
5. Guarda.

La persona que crea la empresa queda como **COMPANY_ADMIN**. Desde ahí puede invitar otros gestores y administrar eventos de esa organización.

#### Editar datos y logotipo

La empresa puede tener nombre, descripción, email de contacto, sitio web y logotipo. Las imágenes se validan por formato y tamaño, y el backend puede generar variantes optimizadas. En un entorno real esto evita subir archivos demasiado pesados o inseguros.

#### Invitar gestores

1. Entra en **Empresa → Equipo**.
2. Pulsa **Invitar gestor**.
3. Introduce el email.
4. Elige rol:
   - **MANAGER**: gestiona eventos y usa el escáner.
   - **COMPANY_ADMIN**: administra empresa, equipo y eventos.
5. Envía la invitación.

Eliminar un gestor solo retira su rol en esa empresa. Su cuenta no desaparece y sus roles en otras compañías permanecen intactos.

---

### 2.2 Creación y Gestión de Eventos

#### Crear un evento

1. Ve a **Eventos → Crear evento**.
2. Rellena los datos principales:
   - Título.
   - Descripción.
   - Categoría.
   - Fechas de inicio y fin.
   - Zona horaria.
   - Recinto.
3. Guarda el evento.

Todo evento nuevo nace en **borrador**. Eso es importante: puedes revisar, corregir y preparar entradas sin que el público lo vea antes de tiempo.

#### Gestionar recintos

El venue o recinto define dónde ocurre el evento. Puede incluir nombre, dirección, capacidad, tipo de distribución y coordenadas. En la app manager de producto existe flujo para trabajar con eventos y recintos; en algunas pantallas de demo puede aparecer una selección simplificada.

#### Añadir tipos de entrada

Antes de publicar, crea al menos un tipo de entrada:

| Campo | Qué representa |
| --- | --- |
| Nombre | General, VIP, Early Bird, Pista |
| Precio | Importe unitario |
| Moneda | Habitualmente EUR en la demo |
| Cantidad | Stock disponible |
| Ventana de venta | Fechas en las que se puede comprar |

La cantidad no es decorativa. El backend la usa para reservar stock de forma segura durante la compra y evitar sobreventa.

#### Editar un evento

Puedes modificar datos mientras el evento está en borrador, publicado o archivado, aunque los cambios importantes conviene hacerlos antes de publicar. Si un evento ya tiene ventas, cualquier ajuste debe tratarse con cuidado para no confundir a compradores.

---

### 2.3 Publicación de Eventos

El ciclo de vida básico es:

```text
Borrador → Publicado → Archivado
```

#### Borrador

El evento existe para el equipo, pero no aparece en el catálogo público. Es el lugar natural para preparar descripción, fechas, recinto y entradas.

#### Publicado

El evento aparece en búsquedas, landing y listados públicos. Los usuarios pueden consultar el detalle y comprar entradas si la venta está abierta.

#### Archivado

El evento deja de mostrarse como activo. Las personas que ya tenían tickets conservan su historial, y el gestor mantiene trazabilidad.

Cada cambio de visibilidad se registra en auditoría. Esta parte parece administrativa, pero cuando alguien pregunta "quién publicó esto y cuándo", se agradece muchísimo.

---

### 2.4 Modo Escáner

El modo escáner es una de las piezas más importantes de ZENY. Está diseñado para validar entradas en la puerta, incluso si la red del recinto va mal. En conciertos, festivales o salas con mucha gente, esa situación no es rara; de hecho, es casi esperable.

#### Activar el escáner

1. Abre la app ZENY Manager o la app de demo que incluya el modo escáner.
2. Entra en **Escáner**.
3. Introduce el token corto asignado al evento o puerta.
4. Confirma.
5. La app descarga la caché cifrada asociada a ese evento.

El token de escáner no es una cuenta de usuario. Es una vía separada y limitada: sirve para validar tickets de un evento concreto, no para entrar al perfil, modificar compañías o acceder al backoffice.

#### Validar entradas online

Con conexión:

1. La cámara lee el QR.
2. La app envía la validación al backend por REST.
3. El backend comprueba ticket, TOTP, estado, duplicidad y permisos del token.
4. Devuelve resultado.
5. Se crea un scan log.

Los resultados habituales son:

| Resultado | Significado |
| --- | --- |
| Válida | Puede entrar |
| Ya utilizada | Ese ticket ya fue validado antes |
| Inválida | QR incorrecto, caducado, revocado o no reconocido |

#### Validar entradas offline

Sin conexión:

1. El QR se compara con la caché cifrada descargada previamente.
2. Si el ticket aparece y no consta como usado localmente, se permite el acceso.
3. El intento queda guardado en SQLite/local queue.
4. Al volver la conexión, la app sincroniza los escaneos.

Aquí hay una limitación honesta: si dos puertas offline validan el mismo ticket a la vez, el servidor no puede saberlo hasta que vuelvan a sincronizar. ZENY resuelve el conflicto con la regla **first-scan-wins**: gana el primer timestamp y el resto queda marcado como conflicto. No borra lo ocurrido, lo hace visible y auditable.

#### Revocación y sincronización

Cuando hay conexión, Phoenix Channels permite propagar revocaciones de tickets o tokens al escáner en menos de un segundo como objetivo de diseño. Si el dispositivo está offline, aplicará cambios cuando refresque caché o sincronice. Es una frontera inevitable: sin red no se puede recibir información nueva.

#### Buenas prácticas en puerta

- Activa el escáner antes de abrir puertas.
- Descarga la caché con buena conexión.
- Mantén el móvil cargado.
- Usa brillo alto y cámara limpia.
- Si el QR falla, revisa manualmente el estado del ticket con el responsable.
- No compartas tokens de escáner por canales inseguros.

---

### 2.5 Invitación de Managers y Operación de Equipo

Un evento rara vez lo gestiona una sola persona. ZENY permite repartir responsabilidades sin regalar permisos globales.

| Rol | Uso recomendado |
| --- | --- |
| COMPANY_ADMIN | Responsable de empresa, equipo y configuración |
| MANAGER | Operación de eventos y escáner |

La separación ayuda a trabajar con calma. Un operador de puerta no necesita ver datos de todas las empresas; un soporte global no debería confundirse con un manager de una compañía. Cada rol tiene su sitio.

---

## 3. Guía del Administrador (Backoffice)

El backoffice es el panel interno de ZENY. En la versión final del proyecto ya no vive como app independiente: está integrado en `apps/web` bajo `/backoffice/*`. Esto simplifica despliegue, sesión, estilos y traducciones. También hace que la demo sea más fácil de explicar: una sola web, con zona pública, dashboard y administración.

---

### 3.1 Login y Acceso

#### URL

| Entorno | Dirección |
| --- | --- |
| Demo local | `http://localhost:3000/backoffice` |
| Producción prevista | `https://zeny.es/backoffice` |

#### Roles permitidos

Solo pueden entrar usuarios con rol global:

- **SUPERADMIN**.
- **SUPPORT**.

Los roles de empresa, como COMPANY_ADMIN o MANAGER, no conceden acceso al backoffice. Esta distinción es clave: administrar tu compañía no es lo mismo que administrar la plataforma completa.

#### Seguridad de sesión

La web usa access tokens de vida corta y refresh token en cookie `httpOnly`. El usuario no ve esa mecánica, y está bien que sea así. Lo importante es que la sesión se renueva de forma controlada y se cierra si deja de ser válida.

---

### 3.2 Gestión de Usuarios

La sección **Usuarios** permite consultar y administrar cuentas registradas.

#### Lista de usuarios

La tabla muestra:

| Columna | Descripción |
| --- | --- |
| Email | Identificador principal |
| Username | Nombre visible |
| Rol global | USER, SUPPORT o SUPERADMIN |
| Estado | Activo o bloqueado |
| Fecha de registro | Alta de la cuenta |

Los listados usan paginación para no cargar datos sin límite. En usuarios y compañías se prioriza paginación por cursor, más estable cuando los datos cambian.

#### Buscar y filtrar

Puedes buscar por email o nombre de usuario y filtrar por rol global. Es una función sencilla, pero muy útil cuando el dataset de demo ya incluye varios usuarios y empresas.

#### Detalle de usuario

La ficha de usuario reúne:

- Perfil.
- Roles globales.
- Empresas asociadas.
- Sesiones activas.
- Acciones administrativas disponibles según permisos.

Las acciones sensibles, como bloquear cuenta o cambiar rol, quedan registradas en auditoría. No se trata solo de poder hacer algo, sino de dejar constancia de que se hizo.

---

### 3.3 Supervisión de Empresas

La sección **Empresas** sirve para revisar organizaciones registradas:

- Nombre.
- Email de contacto.
- Miembros.
- Eventos.
- Fecha de creación.

Desde el detalle se pueden consultar managers y eventos asociados. Según la política del proyecto, el backoffice se usa principalmente para supervisión y soporte; la gestión diaria de la empresa corresponde a sus COMPANY_ADMIN.

---

### 3.4 Visor de Auditoría

El visor de auditoría responde a una pregunta muy humana: "¿qué ha pasado aquí?". Cada entrada muestra:

| Campo | Qué ayuda a entender |
| --- | --- |
| Fecha y hora | Cuándo ocurrió |
| Usuario | Quién realizó la acción |
| Acción | Qué operación se ejecutó |
| Recurso | Sobre qué entidad |
| Metadatos | Contexto adicional no sensible |

Los logs son de solo lectura. No se editan ni se eliminan desde la interfaz. En seguridad, una auditoría que puede maquillarse deja de servir justo cuando más se necesita.

---

### 3.5 Monitorización de Salud del Sistema

El panel de salud muestra el estado de servicios esenciales:

- API Phoenix.
- PostgreSQL.
- Redis.
- Meilisearch.
- Tiempo de respuesta.
- Última comprobación.

Si el backend local está apagado, la web y `mobile-demo` pueden mostrar un aviso de "backend apagado" o error de conexión. Es mejor verlo claro que quedarse delante de un spinner infinito sin saber qué ocurre.

---

## 4. Guía Textual de Pantallas y Recorridos

Esta sección sustituye la antigua idea de depender de imágenes. En lugar de pedir capturas, describe cómo reconocer cada pantalla, qué elementos debe contener y qué comportamiento demuestra. Así el manual funciona tanto en Markdown como en PDF, incluso si se entrega sin anexos visuales.

---

### 4.1 Web Pública y Dashboard (`apps/web`)

#### Landing pública

La pantalla inicial presenta ZENY como plataforma de ticketing. Debe reconocerse por:

- Cabecera con marca ZENY y navegación principal.
- Mensaje de propuesta de valor: eventos, tickets digitales y validación segura.
- Secciones de eventos destacados o categorías.
- Acceso a login, registro y exploración de eventos.
- Aviso de salud de API si el backend local no responde.

En la demo, esta pantalla sirve para iniciar la historia: "soy un comprador y quiero encontrar algo a lo que ir".

#### Catálogo y detalle de evento

El catálogo permite buscar eventos publicados. El detalle del evento debe explicar:

- Qué se celebra.
- Dónde ocurre.
- Cuándo empieza.
- Quién organiza.
- Qué entradas quedan disponibles.
- Cómo iniciar la compra.

La experiencia ideal no obliga al usuario a pensar demasiado. Si alguien entra en un detalle de concierto, debería entender en segundos si le interesa y si puede comprar.

#### Dashboard de usuario

El dashboard concentra perfil, tickets, sesiones y accesos rápidos. Es la zona donde el usuario deja de ser visitante y pasa a ver "lo suyo": sus entradas, sus datos y sus acciones pendientes.

---

### 4.2 App de Consumidor (`apps/mobile-user` y `mobile-demo`)

#### Home móvil

La home móvil debe sentirse como una lista viva de eventos:

- Tarjetas claras.
- Navegación inferior.
- Acceso a búsqueda y perfil.
- Estados de carga comprensibles.
- Mensajes de error con explicación, no solo códigos técnicos.

#### Compra móvil

El flujo móvil guía desde selección de entrada hasta confirmación. En `mobile-demo`, el objetivo principal es enseñar que el backend crea orden, confirma pago de prueba y activa tickets. Para una defensa, esa cadena vale más que un formulario bonito aislado.

#### Entrada con QR

La pantalla de ticket debe mostrar un QR grande, temporizador de rotación y datos básicos del evento. Es una de las pantallas más importantes para explicar ZENY, porque conecta experiencia de usuario con la parte técnica del TOTP.

---

### 4.3 App de Gestor y Escáner (`apps/mobile-manager` y `mobile-demo`)

#### Lista de eventos del gestor

El gestor ve eventos de sus compañías, no de todo el sistema. Cada evento muestra estado, fecha y acciones disponibles. Las transiciones de publicar o archivar deben pedir confirmación, porque afectan a lo que ve el público.

#### Activación de escáner

Esta pantalla se reconoce por el campo de token y el estado de preparación de caché. Debe dejar claro si:

- El token es válido.
- La caché se descargó.
- El escáner está listo.
- La conexión está disponible o degradada.

#### Cámara y resultado de escaneo

El modo cámara debe dar feedback inmediato:

- Verde para entrada válida.
- Naranja para ya utilizada.
- Rojo para inválida.
- Aviso de modo offline cuando aplica.
- Historial o contador de sesión.

En una puerta real no hay tiempo para leer párrafos largos. El resultado debe entenderse de un vistazo.

---

### 4.4 Backoffice (`apps/web/backoffice`)

#### Dashboard administrativo

El dashboard resume actividad y salud de plataforma. No es una pantalla de venta; es una cabina de control.

Debe mostrar accesos a:

- Usuarios.
- Empresas.
- Eventos o actividad reciente.
- Auditoría.
- Sistema y salud.

#### Usuarios y empresas

Estas tablas sirven para soporte. El administrador puede buscar, filtrar y entrar al detalle. Las acciones críticas deben estar protegidas por rol y registrarse.

#### Auditoría

El visor de auditoría es el relato de lo ocurrido. En una incidencia de acceso, duplicado o cambio de rol, esta pantalla permite reconstruir la secuencia sin depender de memoria humana.

#### Salud del sistema

La salud del sistema indica si la demo está lista o si falta levantar algo: API, base de datos, Redis o búsqueda. Para una presentación, revisar esta pantalla antes de empezar ahorra nervios.

---

## 5. Notas de Alcance para la Demo TFG

ZENY es un TFG ambicioso y bastante completo, pero no conviene venderlo como una empresa en producción con SLA real. La forma honesta de presentarlo es esta: plataforma demo-ready, con arquitectura seria, flujos principales implementados y limitaciones documentadas.

### 5.1 Qué está disponible en el proyecto

- Backend Phoenix con GraphQL, REST de escáner, webhooks, PostgreSQL, Redis, Meilisearch, Oban, auditoría y observabilidad.
- Web unificada Next.js con zona pública, dashboard y backoffice en `/backoffice/*`.
- Apps móviles de producto: `mobile-user` y `mobile-manager`.
- App `mobile-demo` para enseñar en una sola experiencia compra, tickets y escáner.
- Paquetes compartidos `@zeny/api-client`, `@zeny/types`, `@zeny/ui`, `@zeny/config` y `packages/totp`.
- Demo local con `scripts/start_demo.ps1` o `scripts/start_demo.sh`.
- Datos semilla para usuarios, empresas, eventos, tickets y tokens de escáner.
- Documentación técnica y memoria TFG en `.tfg`.

### 5.2 Recorrido recomendado para enseñar ZENY

1. Levantar demo con `scripts/start_demo`.
2. Abrir la web en `http://localhost:3000`.
3. Mostrar landing y catálogo.
4. Iniciar sesión como usuario demo.
5. Comprar o simular compra de una entrada.
6. Abrir el ticket y explicar el QR TOTP.
7. Entrar como gestor o usar `mobile-demo`.
8. Activar escáner con token.
9. Validar entrada online.
10. Explicar el modo offline y la sincronización posterior.
11. Abrir `/backoffice` y enseñar auditoría/salud.

Es un recorrido con cierta emoción, porque cuenta una historia completa: alguien compra una entrada, llega al evento, se valida su acceso y el sistema deja rastro.

### 5.3 Límites que deben explicarse

- Las pruebas de carga de 50.000 usuarios son objetivo de arquitectura; no deben afirmarse como resultado medido en producción si no hay informe k6 reciente.
- AWS y Kubernetes están documentados como ruta de despliegue, pero la demo TFG se orienta a local o NAS.
- Algunas integraciones externas, como OAuth, SMS, push o pagos reales, dependen de credenciales y entorno.
- El modo offline no puede recibir revocaciones nuevas mientras no haya conexión; las aplica al reconectar.
- La app `mobile-demo` existe para defensa y concentra flujos que en producto estarían repartidos entre consumidor y manager.

### 5.4 Consejos para el usuario durante una demo

- Antes de empezar, comprueba que API, web y base de datos están levantadas.
- Ten preparadas las cuentas demo.
- Si una pantalla tarda, espera unos segundos: en Windows/WSL puede haber recompilación o latencia local.
- Si el backend está caído, fíjate en el aviso de salud. No es bonito cuando pasa, pero ayuda mucho a diagnosticar.
- Para explicar el QR, usa la analogía de la llave que cambia cada 30 segundos.
- Para explicar offline, usa la analogía de una lista cifrada descargada antes de abrir puertas.

### 5.5 Cierre

El manual no intenta esconder la complejidad, pero tampoco la lanza encima del usuario. ZENY se entiende mejor como una cadena: evento, entrada, pago, ticket, QR, escáner, auditoría. Cuando esa cadena se ve completa, el proyecto deja de parecer una colección de pantallas y empieza a sentirse como un sistema real, con sus decisiones, sus límites y su intención clara.
