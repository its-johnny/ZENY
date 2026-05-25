# Manual de Usuario — ZENY Platform

> Guía de uso dirigida a los distintos perfiles de usuario de la plataforma ZENY: consumidores, gestores de eventos y administradores del sistema.

---

## Tabla de Contenidos

1. [Guía del Usuario Consumidor](#1-guía-del-usuario-consumidor)
2. [Guía del Gestor de Eventos (Manager)](#2-guía-del-gestor-de-eventos-manager)
3. [Guía del Administrador (Backoffice)](#3-guía-del-administrador-backoffice)
4. [Checklist de Capturas y Guías Visuales](#4-checklist-de-capturas-y-guías-visuales)

---

## 1. Guía del Usuario Consumidor

Esta sección describe cómo utilizar ZENY como usuario final: desde el registro hasta la gestión de entradas compradas.

---

### 1.1 Registro y Login

#### Crear una cuenta nueva

1. Abre la aplicación ZENY (móvil o web en `zeny.es`).
2. Pulsa **"Crear cuenta"** o **"Registrarse"**.
3. Completa el formulario con los siguientes datos:
   - **Email**: dirección de correo electrónico válida (será tu identificador principal).
   - **Nombre de usuario**: nombre público visible en la plataforma.
   - **Contraseña**: debe cumplir los siguientes requisitos:
     - Mínimo 8 caracteres.
     - Al menos una letra mayúscula.
     - Al menos una letra minúscula.
     - Al menos un número.
4. Pulsa **"Registrarse"**.
5. Si todos los datos son válidos, accederás directamente a la pantalla principal.

> **Nota:** Si el email o nombre de usuario ya están en uso, el sistema te informará con un mensaje de error específico.

#### Iniciar sesión con email y contraseña

1. Abre la aplicación y pulsa **"Iniciar sesión"**.
2. Introduce tu **email** y **contraseña**.
3. Pulsa **"Entrar"**.
4. Si las credenciales son correctas, accederás a la pantalla principal.

> **Bloqueo de cuenta:** Tras 5 intentos fallidos en 15 minutos, la cuenta se bloquea temporalmente y se requiere verificación CAPTCHA para desbloquearla.

#### Iniciar sesión con Google o Apple (OAuth)

1. En la pantalla de login, pulsa el botón **"Continuar con Google"** o **"Continuar con Apple"**.
2. Se abrirá la pantalla de autenticación del proveedor seleccionado.
3. Autoriza el acceso a ZENY con tu cuenta de Google o Apple.
4. Serás redirigido automáticamente a la pantalla principal de ZENY.

> **Primera vez con OAuth:** Si no tienes cuenta ZENY, se creará automáticamente usando los datos de tu cuenta de Google/Apple.

#### Configurar autenticación de dos factores (2FA) — opcional

La autenticación de dos factores añade una capa extra de seguridad a tu cuenta. Es opcional para usuarios consumidores.

1. Ve a **Perfil → Seguridad → Autenticación de dos factores**.
2. Pulsa **"Activar 2FA"**.
3. Se mostrará un **código QR** en pantalla.
4. Abre tu aplicación de autenticación (Google Authenticator, Authy, 1Password, etc.).
5. Escanea el código QR con la aplicación de autenticación.
6. Introduce el código de 6 dígitos que genera la aplicación para confirmar la configuración.
7. **Guarda los códigos de respaldo** que se muestran a continuación. Estos códigos te permiten acceder a tu cuenta si pierdes el dispositivo con la app de autenticación.

> **Con 2FA activado:** Cada vez que inicies sesión, después de introducir email y contraseña, se te pedirá el código de 6 dígitos de tu aplicación de autenticación.

#### Recuperar contraseña

1. En la pantalla de login, pulsa **"¿Olvidaste tu contraseña?"**.
2. Introduce el **email** asociado a tu cuenta.
3. Pulsa **"Enviar enlace de recuperación"**.
4. Revisa tu bandeja de entrada (y la carpeta de spam).
5. Haz clic en el enlace del email recibido.
6. Introduce tu **nueva contraseña** (debe cumplir los mismos requisitos que en el registro).
7. Confirma el cambio.

> **Seguridad:** El enlace de recuperación expira en 1 hora. Tras cambiar la contraseña, todas las sesiones activas se cierran automáticamente por seguridad.

---

### 1.2 Navegación y Búsqueda de Eventos

#### Pantalla principal

Al iniciar sesión, la pantalla principal muestra los **eventos publicados próximos**, ordenados por fecha. La lista se actualiza automáticamente con scroll infinito: al llegar al final de los resultados visibles, se cargan más eventos automáticamente.

#### Buscar eventos

1. Pulsa la **barra de búsqueda** en la parte superior de la pantalla.
2. Escribe el nombre del evento, artista, lugar o cualquier término relacionado.
3. Los resultados aparecen en tiempo real conforme escribes.

> **Búsqueda inteligente:** El motor de búsqueda es tolerante a errores tipográficos. Por ejemplo, si escribes "concieto" en lugar de "concierto", los resultados seguirán siendo relevantes.

#### Filtrar resultados

Puedes refinar los resultados de búsqueda usando los filtros disponibles:

| Filtro | Descripción | Ejemplo |
|--------|-------------|---------|
| **Categoría** | Tipo de evento | Concierto, Festival, Teatro, Deportes |
| **Rango de fechas** | Período temporal | Esta semana, Este mes, Fecha personalizada |
| **Ubicación** | Lugar o zona geográfica | Madrid, Barcelona, Valencia |

Para aplicar filtros:

1. Pulsa el icono de **filtros** (embudo) junto a la barra de búsqueda.
2. Selecciona los criterios deseados.
3. Pulsa **"Aplicar"** para ver los resultados filtrados.
4. Para eliminar filtros, pulsa **"Limpiar filtros"**.

#### Página de detalle del evento

Al pulsar sobre un evento en la lista, accedes a su página de detalle con la siguiente información:

- **Título** del evento.
- **Descripción** completa.
- **Fechas** de inicio y fin.
- **Recinto/Lugar** donde se celebra.
- **Tipos de entrada** disponibles con sus precios.
- Botón **"Comprar entradas"** (si hay disponibilidad).

---

### 1.3 Compra de Entradas

#### Proceso de compra paso a paso

1. En la página de detalle del evento, pulsa **"Comprar entradas"**.
2. **Selecciona el tipo de entrada** (General, VIP, Pista, etc.).
3. **Selecciona la cantidad** de entradas deseada.
4. Pulsa **"Continuar al pago"**.

> **Temporizador de reserva:** Una vez seleccionadas las entradas, dispones de **15 minutos** para completar el pago. Un temporizador visible en pantalla muestra el tiempo restante. Si el tiempo expira, las entradas se liberan y deberás iniciar el proceso de nuevo.

#### Pago con tarjeta (Stripe)

1. Introduce los datos de tu tarjeta de crédito o débito:
   - Número de tarjeta.
   - Fecha de expiración.
   - Código CVC/CVV.
2. Pulsa **"Pagar"**.
3. Si tu banco requiere autenticación adicional (3D Secure), completa la verificación.
4. Espera la confirmación del pago.

#### Confirmación de compra

Tras un pago exitoso:

- Se muestra una **pantalla de confirmación** con el resumen del pedido:
  - Nombre del evento.
  - Tipo y cantidad de entradas.
  - Importe total pagado.
  - Número de pedido.
- Recibes un **email de confirmación** automáticamente en la dirección asociada a tu cuenta.
- Las entradas aparecen inmediatamente en la sección **"Mis Entradas"**.

> **Importante:** No es necesario imprimir nada. Tus entradas digitales con código QR están disponibles directamente en la aplicación.

---

### 1.4 Visualización y Gestión de Entradas

#### Acceder a tus entradas

1. Desde la pantalla principal, pulsa **"Mis Entradas"** en la barra de navegación inferior (móvil) o en el menú lateral (web).
2. Se muestra la lista de todas tus entradas compradas.

#### Información de cada entrada

Cada entrada en la lista muestra:

- **Nombre del evento**.
- **Fecha y hora** del evento.
- **Recinto/Lugar**.
- **Tipo de entrada** (General, VIP, etc.).

#### Código QR dinámico (TOTP)

Al pulsar sobre una entrada, se muestra el **código QR** que deberás presentar en la entrada del recinto.

**Características de seguridad del código QR:**

- El código QR se **regenera automáticamente cada 30 segundos** utilizando tecnología TOTP (Time-based One-Time Password).
- Un **temporizador visual** circular muestra los segundos restantes hasta la próxima rotación del código.
- Este mecanismo impide que capturas de pantalla o fotos del QR sean utilizadas por terceros.

#### Presentar la entrada en el recinto

1. Abre la aplicación ZENY.
2. Ve a **"Mis Entradas"**.
3. Selecciona la entrada del evento al que asistes.
4. Muestra el **código QR activo** al personal del recinto.
5. El escáner verificará el código en tiempo real.
6. Una vez validado, podrás acceder al evento.

> **Consejo:** Asegúrate de tener la aplicación abierta y el código QR visible antes de llegar al control de acceso. El brillo de la pantalla al máximo facilita la lectura del código.

> **Sin conexión a internet:** El código QR funciona incluso si en el momento del escaneo no tienes conexión a internet, ya que el personal del recinto dispone de un sistema de validación offline.

---

### 1.5 Gestión del Perfil

#### Acceder al perfil

Pulsa el icono de **perfil** (avatar) en la barra de navegación o menú lateral para acceder a la configuración de tu cuenta.

#### Editar información personal

| Campo | Descripción | Notas |
|-------|-------------|-------|
| **Nombre de usuario** | Tu nombre público en la plataforma | Debe ser único |
| **Idioma** | Idioma de la interfaz | Español (ES) o Inglés (EN) |
| **Tema** | Apariencia visual | Claro (light) o Oscuro (dark) |

Para guardar los cambios, pulsa **"Guardar"** tras modificar cualquier campo.

#### Cambiar avatar

1. Pulsa sobre tu **imagen de perfil** actual (o el icono de cámara).
2. Selecciona una imagen de tu galería o toma una foto nueva.
3. Recorta la imagen si es necesario.
4. Pulsa **"Confirmar"**.

> **Formatos aceptados:** JPEG, PNG, WebP. Tamaño máximo: 5 MB.

#### Preferencias de notificaciones

Configura cómo y cuándo deseas recibir notificaciones:

| Canal | Descripción |
|-------|-------------|
| **Email** | Notificaciones por correo electrónico |
| **Push** | Notificaciones push en el dispositivo móvil |
| **SMS** | Notificaciones por mensaje de texto |

Puedes activar o desactivar cada canal de forma independiente desde **Perfil → Notificaciones**.

#### Gestión de sesiones activas

1. Ve a **Perfil → Seguridad → Sesiones activas**.
2. Se muestra una lista de todos los dispositivos donde tienes sesión iniciada, incluyendo:
   - Tipo de dispositivo.
   - Última actividad.
   - Ubicación aproximada.
3. Para cerrar una sesión en otro dispositivo, pulsa **"Revocar"** junto a la sesión correspondiente.

> **Seguridad:** Si detectas una sesión que no reconoces, revócala inmediatamente y cambia tu contraseña.

#### Exportar datos personales (GDPR)

Tienes derecho a obtener una copia de todos tus datos almacenados en ZENY:

1. Ve a **Perfil → Privacidad → Exportar mis datos**.
2. Pulsa **"Solicitar exportación"**.
3. Recibirás un email con un enlace de descarga cuando la exportación esté lista (máximo 48 horas).
4. El archivo descargado estará en formato JSON y contendrá toda tu información personal, historial de compras y preferencias.

#### Eliminar cuenta

Si deseas eliminar permanentemente tu cuenta de ZENY:

1. Ve a **Perfil → Privacidad → Eliminar cuenta**.
2. Lee la información sobre las consecuencias de la eliminación.
3. Introduce tu **contraseña actual** para confirmar tu identidad.
4. Pulsa **"Eliminar cuenta permanentemente"**.

> **Advertencias:**
> - La eliminación es **irreversible**. Todos tus datos personales serán anonimizados.
> - Si tienes entradas activas para eventos futuros o transacciones pendientes, no podrás eliminar la cuenta hasta que se resuelvan.
> - Recibirás un email de confirmación antes de que la eliminación se haga efectiva.
> - Los registros de auditoría se conservan de forma anónima por requisitos legales.

---

<!-- Los capítulos 2, 3 y 4 se completarán en las tareas 117.2, 117.3 y 117.4 respectivamente -->

## 2. Guía del Gestor de Eventos (Manager)

Esta sección describe cómo utilizar ZENY como gestor de eventos: desde la configuración de tu empresa hasta la validación de entradas con el escáner.

---

### 2.1 Configuración de la Empresa

#### Aceptar una invitación de COMPANY_ADMIN

Si un administrador de empresa te ha invitado como gestor:

1. Revisa tu bandeja de entrada (y la carpeta de spam) en busca de un email de ZENY con el asunto **"Invitación a gestionar [nombre de empresa]"**.
2. Haz clic en el **enlace de invitación** incluido en el email.
3. Si ya tienes cuenta en ZENY, inicia sesión normalmente. El rol de gestor se añadirá automáticamente a tu cuenta.
4. Si no tienes cuenta, se te redirigirá al formulario de registro. Al completarlo, el rol quedará pre-asignado.

> **Importante:** El enlace de invitación expira a los **7 días**. Si ha caducado, solicita al administrador que envíe una nueva invitación.

#### Crear una empresa nueva

Si deseas crear tu propia empresa para gestionar eventos:

1. Inicia sesión en ZENY (web o app móvil de manager).
2. Ve a **"Empresas"** → **"Crear empresa"**.
3. Completa el formulario con los siguientes datos:

| Campo | Descripción | Obligatorio |
| ----- | ----------- | ----------- |
| **Nombre** | Nombre comercial de la empresa | Sí |
| **Email de contacto** | Dirección de correo para comunicaciones | Sí |
| **Descripción** | Breve descripción de la actividad de la empresa | No |

4. Pulsa **"Crear empresa"**.
5. Se te asignará automáticamente el rol de **COMPANY_ADMIN** para la nueva empresa.

#### Subir el logotipo de la empresa

1. Ve a **Empresa → Configuración → Logotipo**.
2. Pulsa **"Cambiar logotipo"**.
3. Selecciona una imagen de tu dispositivo.
4. Confirma la selección.

> **Formatos aceptados:** JPEG, PNG, WebP, SVG. Tamaño máximo: 10 MB. Se generarán variantes optimizadas automáticamente (200×200, 400×400, 800×800).

#### Invitar a otros gestores

1. Ve a **Empresa → Equipo**.
2. Pulsa **"Invitar gestor"**.
3. Introduce el **email** de la persona que deseas invitar.
4. Selecciona el **rol** a asignar:
   - **MANAGER**: puede crear y gestionar eventos, usar el escáner.
   - **COMPANY_ADMIN**: permisos completos sobre la empresa (incluye invitar/eliminar gestores).
5. Pulsa **"Enviar invitación"**.
6. El invitado recibirá un email con un enlace válido durante 7 días.

#### Eliminar gestores

1. Ve a **Empresa → Equipo**.
2. Localiza al gestor que deseas eliminar en la lista.
3. Pulsa el icono de **eliminar** (papelera) junto a su nombre.
4. Confirma la acción en el diálogo de confirmación.

> **Nota:** Eliminar a un gestor revoca únicamente su rol en tu empresa. Su cuenta de ZENY y sus roles en otras empresas no se ven afectados.

---

### 2.2 Creación y Gestión de Eventos

#### Crear un evento

1. Ve a **Eventos → Crear evento**.
2. Completa el formulario con los siguientes datos:

| Campo | Descripción | Obligatorio |
| ----- | ----------- | ----------- |
| **Título** | Nombre del evento | Sí |
| **Descripción** | Información detallada sobre el evento | No |
| **Categoría** | Tipo de evento (Concierto, Festival, Teatro, Deportes, etc.) | No |
| **Etiquetas** | Palabras clave para facilitar la búsqueda | No |
| **Fecha de inicio** | Fecha y hora en que comienza el evento | Sí |
| **Fecha de fin** | Fecha y hora en que termina el evento | Sí |
| **Recinto** | Lugar donde se celebra el evento (seleccionar de la lista) | Sí |

3. Pulsa **"Crear evento"**.

> **Estado inicial:** Todo evento nuevo se crea en estado **borrador (draft)**. No será visible para el público hasta que lo publiques.

#### Editar un evento

1. Ve a **Eventos** y selecciona el evento que deseas modificar.
2. Pulsa **"Editar"**.
3. Modifica los campos necesarios (título, descripción, fechas, recinto, categoría, etiquetas).
4. Pulsa **"Guardar cambios"**.

> **Nota:** Puedes editar eventos en cualquier estado (borrador, publicado o archivado), aunque se recomienda realizar cambios importantes antes de publicar.

#### Añadir tipos de entrada

Antes de publicar un evento, configura los tipos de entrada disponibles:

1. En la página de detalle del evento, ve a la sección **"Tipos de entrada"**.
2. Pulsa **"Añadir tipo de entrada"**.
3. Completa los datos:

| Campo | Descripción | Obligatorio |
| ----- | ----------- | ----------- |
| **Nombre** | Nombre del tipo de entrada (General, VIP, Pista, etc.) | Sí |
| **Precio** | Precio unitario en euros | Sí |
| **Cantidad** | Número total de entradas disponibles | Sí |
| **Ventana de venta** | Fecha de inicio y fin de la venta de este tipo | No |

4. Pulsa **"Guardar"**.
5. Repite para cada tipo de entrada adicional.

#### Publicar un evento

1. Asegúrate de que el evento tiene al menos un tipo de entrada configurado.
2. En la página de detalle del evento, pulsa **"Publicar"**.
3. Confirma la acción en el diálogo.
4. El evento pasará a estado **publicado**: será visible en las búsquedas y listados públicos, y la venta de entradas quedará habilitada.

#### Archivar un evento

Una vez finalizado el evento:

1. En la página de detalle del evento, pulsa **"Archivar"**.
2. Confirma la acción.
3. El evento pasará a estado **archivado**: se retirará de los listados activos pero seguirá accesible en tu panel de gestión.

---

### 2.3 Publicación de Eventos

El ciclo de vida de visibilidad de un evento sigue estas transiciones:

```text
Borrador (draft) → Publicado (published) → Archivado (archived)
```

#### Borrador → Publicado

- El evento se hace visible en las búsquedas y listados públicos.
- Los usuarios pueden ver el detalle del evento y comprar entradas.
- La venta de entradas se activa según las ventanas de venta configuradas.

#### Publicado → Archivado

- El evento se retira de los listados activos.
- Los usuarios que ya compraron entradas conservan el acceso a las mismas.
- El evento permanece visible en el historial de gestión de la empresa.

#### Registro en auditoría

Cada cambio de visibilidad queda registrado en el **registro de auditoría** del sistema con los siguientes datos:

- Usuario que realizó el cambio.
- Fecha y hora exacta.
- Estado anterior y nuevo estado.

#### Permisos requeridos

Solo los usuarios con rol **MANAGER** o **COMPANY_ADMIN** en la empresa propietaria del evento pueden modificar su visibilidad. Cualquier intento sin los permisos adecuados será denegado por el sistema.

---

### 2.4 Modo Escáner

El modo escáner permite validar entradas de los asistentes en la puerta del recinto, incluso sin conexión a internet.

#### Abrir el modo escáner

1. Abre la **app ZENY Manager** en tu dispositivo móvil.
2. En el menú principal, pulsa **"Escáner"**.

#### Activar el escáner con token

1. Introduce el **token de escáner** proporcionado por el COMPANY_ADMIN de tu empresa.
2. Pulsa **"Activar"**.
3. El escáner descargará automáticamente la **caché cifrada de entradas** del evento asociado al token.

> **Seguridad:** La caché de entradas se almacena cifrada con AES-256-GCM en el almacenamiento seguro del dispositivo.

#### Escanear entradas

1. Apunta la **cámara** del dispositivo al **código QR** del asistente.
2. El resultado se muestra inmediatamente en pantalla:

| Color | Significado |
| ----- | ----------- |
| 🟢 **Verde** | Entrada válida — acceso permitido |
| 🟠 **Naranja** | Entrada ya utilizada — acceso denegado (duplicado) |
| 🔴 **Rojo** | Entrada inválida — acceso denegado |

3. Cada escaneo genera un registro de auditoría automáticamente.

#### Funcionamiento offline

- El escáner **no requiere conexión a internet** durante la validación de entradas.
- La validación se realiza localmente contra la caché cifrada descargada previamente.
- Los registros de escaneo se almacenan en el dispositivo y se **sincronizan automáticamente** con el servidor cuando se recupera la conectividad.

> **Consejo:** Asegúrate de activar el escáner y descargar la caché mientras tengas conexión a internet, antes de comenzar a validar entradas.

---

### 2.5 Invitación de Managers

#### Proceso completo de invitación

1. Ve a **Empresa → Equipo**.
2. Pulsa **"Invitar gestor"**.
3. Introduce el **email** del nuevo miembro.
4. Selecciona el **rol** a asignar:
   - **MANAGER**: gestión de eventos y uso del escáner.
   - **COMPANY_ADMIN**: permisos completos sobre la empresa.
5. Pulsa **"Enviar invitación"**.

#### Ciclo de vida de la invitación

| Paso | Descripción |
| ---- | ----------- |
| 1 | Se envía un email de invitación al destinatario |
| 2 | El enlace de invitación tiene una validez de **7 días** |
| 3 | El invitado hace clic en el enlace del email |
| 4 | Si ya tiene cuenta, acepta la invitación e inicia sesión |
| 5 | Si no tiene cuenta, se registra y el rol queda pre-asignado |
| 6 | El nuevo gestor aparece en la lista del equipo |

#### Eliminar gestores del equipo

1. Ve a **Empresa → Equipo**.
2. Localiza al gestor en la lista.
3. Pulsa **"Eliminar"** junto a su nombre.
4. Confirma la acción.

> **Nota:** La eliminación solo revoca el rol en tu empresa. La cuenta del usuario y sus roles en otras empresas permanecen intactos.

---

## 3. Guía del Administrador (Backoffice)

Esta sección describe cómo utilizar el panel de administración (backoffice) de ZENY para supervisar la plataforma, gestionar usuarios y monitorizar el estado del sistema.

---

### 3.1 Login y Acceso

#### URL del Backoffice

El panel de administración se encuentra dentro de la plataforma web unificada:

| Entorno | URL |
| ------- | --- |
| **Desarrollo local** | `http://localhost:3000/backoffice` |
| **Producción** | `https://zeny.es/backoffice` o alias administrativo apuntando a la web |

> **Importante:** El backoffice ya no es una aplicación independiente. Comparte sesión con la web y queda protegido por el namespace `/backoffice/*`.

#### Roles con acceso

Solo los usuarios con los siguientes roles globales pueden acceder al backoffice:

| Rol | Descripción |
| --- | ----------- |
| **SUPERADMIN** | Acceso completo a todas las funciones de administración |
| **SUPPORT** | Acceso a consultas y supervisión (sin modificaciones críticas) |

Los usuarios con rol **USER** o roles de empresa (COMPANY_ADMIN, MANAGER) **no pueden acceder** al backoffice.

#### Proceso de login

1. Abre la URL del backoffice en tu navegador.
2. Introduce tu **email** y **contraseña** (las mismas credenciales que usas en la plataforma principal).
3. Pulsa **"Iniciar sesión"**.
4. El sistema verifica tus credenciales y, a continuación, comprueba tu rol global.
5. Si tu rol es SUPERADMIN o SUPPORT, accederás al panel de administración.

> **Acceso denegado:** Si tus credenciales son correctas pero tu rol no es SUPERADMIN ni SUPPORT, serás redirigido automáticamente a una pantalla de error indicando que no tienes permisos suficientes para acceder al backoffice.

#### Sesión y seguridad

- La sesión del backoffice utiliza un **refresh token** almacenado en una cookie httpOnly.
- La sesión se renueva automáticamente de forma silenciosa mientras el navegador permanezca abierto.
- Si la sesión expira, serás redirigido a la pantalla de login.

---

### 3.2 Gestión de Usuarios

La sección de gestión de usuarios permite supervisar y administrar todas las cuentas registradas en la plataforma.

#### Lista de usuarios

1. En el menú lateral, pulsa **"Usuarios"**.
2. Se muestra una tabla con todos los usuarios registrados, con **paginación por cursor** (botones "Siguiente" / "Anterior").

Cada fila de la tabla muestra:

| Columna | Descripción |
| ------- | ----------- |
| **Email** | Dirección de correo del usuario |
| **Username** | Nombre de usuario público |
| **Rol global** | USER, SUPPORT o SUPERADMIN |
| **Estado** | Activo o Bloqueado |
| **Fecha de registro** | Cuándo se creó la cuenta |

#### Buscar usuarios

1. Utiliza la **barra de búsqueda** en la parte superior de la lista.
2. Escribe un **email** o **nombre de usuario** (parcial o completo).
3. Los resultados se filtran automáticamente.

#### Filtrar por rol

1. Junto a la barra de búsqueda, selecciona el **filtro de rol** en el desplegable.
2. Opciones disponibles:
   - **Todos** (sin filtro).
   - **USER** — usuarios consumidores.
   - **SUPPORT** — personal de soporte.
   - **SUPERADMIN** — administradores del sistema.
3. La lista se actualiza mostrando solo los usuarios con el rol seleccionado.

#### Ver detalle de un usuario

1. Pulsa sobre cualquier usuario en la lista para acceder a su ficha de detalle.
2. La ficha muestra:
   - **Perfil**: email, username, avatar, idioma, tema, fecha de registro.
   - **Empresas**: lista de empresas a las que pertenece con su rol en cada una.
   - **Sesiones activas**: dispositivos con sesión abierta, última actividad.

#### Bloquear / Desbloquear cuenta

1. En la ficha de detalle del usuario, localiza el botón **"Bloquear cuenta"** (o **"Desbloquear"** si ya está bloqueada).
2. Pulsa el botón correspondiente.
3. Confirma la acción en el diálogo de confirmación.

| Acción | Efecto |
| ------ | ------ |
| **Bloquear** | El usuario no podrá iniciar sesión. Las sesiones activas se revocan. |
| **Desbloquear** | El usuario recupera el acceso normal a la plataforma. |

> **Auditoría:** Toda acción de bloqueo/desbloqueo queda registrada en el log de auditoría con el administrador que la ejecutó.

#### Cambiar rol global

1. En la ficha de detalle del usuario, localiza la sección **"Rol global"**.
2. Selecciona el nuevo rol en el desplegable:
   - **USER** → **SUPPORT**: el usuario podrá acceder al backoffice en modo consulta.
   - **USER** → **SUPERADMIN**: el usuario tendrá acceso completo al backoffice.
   - **SUPPORT** → **SUPERADMIN**: promoción a administrador completo.
3. Pulsa **"Guardar cambio de rol"**.
4. Confirma la acción.

> **Precaución:** Promover a un usuario a SUPERADMIN le otorga control total sobre la plataforma. Esta acción queda registrada en auditoría.

---

### 3.3 Supervisión de Empresas

La sección de empresas permite supervisar todas las organizaciones registradas en la plataforma sin modificar sus datos.

#### Lista de empresas

1. En el menú lateral, pulsa **"Empresas"**.
2. Se muestra una tabla con todas las empresas registradas, con **paginación por cursor**.

Cada fila muestra:

| Columna | Descripción |
| ------- | ----------- |
| **Nombre** | Nombre comercial de la empresa |
| **Email** | Email de contacto |
| **Miembros** | Número de gestores asociados |
| **Eventos** | Número total de eventos creados |
| **Fecha de creación** | Cuándo se registró la empresa |

#### Buscar empresas

1. Utiliza la **barra de búsqueda** en la parte superior de la lista.
2. Escribe el **nombre** de la empresa (parcial o completo).
3. Los resultados se filtran automáticamente.

#### Ver detalle de una empresa

1. Pulsa sobre cualquier empresa en la lista para acceder a su ficha de detalle.
2. La ficha muestra:
   - **Miembros**: lista de usuarios asociados con su rol (COMPANY_ADMIN, MANAGER).
   - **Eventos**: lista de eventos de la empresa con su estado (borrador, publicado, archivado).
   - **Configuración**: email de contacto, descripción, logotipo.

> **Solo lectura:** El backoffice no permite modificar directamente los datos de una empresa. La gestión de empresas es responsabilidad de sus propios administradores (COMPANY_ADMIN). El backoffice sirve exclusivamente para supervisión y consulta.

---

### 3.4 Visor de Logs de Auditoría

El visor de auditoría permite consultar el registro inmutable de todas las acciones sensibles realizadas en la plataforma.

#### Lista de logs

1. En el menú lateral, pulsa **"Auditoría"** o **"Logs"**.
2. Se muestra una tabla con los registros de auditoría, con **paginación por offset** (número de página).

#### Información de cada entrada

Cada registro de auditoría muestra:

| Campo | Descripción | Ejemplo |
| ----- | ----------- | ------- |
| **Fecha y hora** | Momento exacto de la acción (UTC) | 2025-01-15 14:32:07 |
| **Usuario** | Nombre de usuario que realizó la acción | admin@zeny.app (SuperAdmin demo) |
| **Acción** | Tipo de operación realizada | user.locked, role.changed, event.published |
| **Recurso** | Tipo y ID del recurso afectado | User #42, Event #128 |
| **Metadatos** | Información adicional contextual | { "old_role": "USER", "new_role": "SUPPORT" } |

> **Enriquecimiento de usuario:** Junto al identificador numérico (`user_id`), el sistema muestra automáticamente el **nombre de usuario** para facilitar la lectura sin necesidad de buscar manualmente.

#### Filtros disponibles

Puedes refinar los logs de auditoría usando los siguientes filtros:

| Filtro | Descripción | Ejemplo |
| ------ | ----------- | ------- |
| **Usuario** | Filtrar por el usuario que ejecutó la acción | admin@zeny.app |
| **Tipo de acción** | Categoría de la operación | user.locked, event.published |
| **Tipo de recurso** | Tipo de entidad afectada | User, Event, Company |
| **Rango de fechas** | Período temporal | Desde 01/01/2025 hasta 31/01/2025 |

Para aplicar filtros:

1. Configura los filtros deseados en los campos superiores de la tabla.
2. Pulsa **"Filtrar"** o espera a que se apliquen automáticamente.
3. Para limpiar los filtros, pulsa **"Limpiar"**.

#### Inmutabilidad

Los registros de auditoría son **inmutables** y de **solo lectura**:

- No es posible editar, eliminar ni modificar ningún registro.
- Los logs se conservan indefinidamente por requisitos legales y de seguridad.
- El visor es exclusivamente de consulta.

---

### 3.5 Monitorización de Salud del Sistema

El panel de salud del sistema permite verificar en tiempo real el estado de todos los servicios que componen la plataforma ZENY.

#### Acceder al panel de salud

1. En el menú lateral, pulsa **"Sistema"** o **"Health"**.
2. Se muestra el dashboard de monitorización con el estado actual de cada servicio.

#### Auto-refresco

El panel se **actualiza automáticamente cada 30 segundos**. Un indicador en la esquina superior muestra la última hora de actualización. No es necesario recargar la página manualmente.

#### Servicios monitorizados

El dashboard muestra el estado de los siguientes servicios:

| Servicio | Descripción | Indicador |
| -------- | ----------- | --------- |
| **API (Phoenix)** | Servidor principal de la aplicación | 🟢 Operativo / 🔴 Caído |
| **PostgreSQL** | Base de datos principal | 🟢 Operativo / 🔴 Caído |
| **Redis** | Caché y almacenamiento de sesiones | 🟢 Operativo / 🔴 Caído |
| **Meilisearch** | Motor de búsqueda de eventos | 🟢 Operativo / 🔴 Caído |

#### Indicadores visuales

- 🟢 **Verde**: el servicio responde correctamente y está operativo.
- 🔴 **Rojo**: el servicio no responde o presenta errores.

#### Métricas adicionales

Además del estado binario (operativo/caído), el panel muestra:

| Métrica | Descripción |
| ------- | ----------- |
| **Tiempo de respuesta** | Latencia de la última comprobación de salud (en milisegundos) |
| **Conexiones activas** | Número de conexiones activas al servicio en ese momento |

> **Consejo:** Si un servicio aparece en rojo, verifica los logs del sistema y contacta al equipo de infraestructura. El panel de salud es informativo; la resolución de incidencias requiere acceso a la infraestructura subyacente.

---

## 4. Checklist de Capturas y Guías Visuales

> **Nota sobre capturas de pantalla:**
> Las capturas de pantalla listadas en esta sección deben obtenerse del entorno de demostración en ejecución (`demo seed` + servicios locales o EC2 demo). Antes de la entrega final del TFG, se deben capturar todas las pantallas listadas a continuación desde la aplicación real.
>
> Se recomienda incluir versiones en **español (ES)** e **inglés (EN)** donde la interfaz soporte ambos idiomas, especialmente para la plataforma web y el backoffice.
>
> Esta sección queda como checklist textual para que el PDF final no intente renderizar imágenes inexistentes. Cuando las capturas reales existan en `docs/screenshots/`, se pueden incrustar en una versión final del manual o mover a un anexo visual.

---

### 4.1 Plataforma Web (apps/web)

#### 4.1.1 Landing Page / Home (Listado de Eventos)

**Captura pendiente:** Página principal con listado de eventos publicados (`docs/screenshots/web-home-events.png`).

**Anotaciones:**

1. Barra de navegación superior con logo ZENY, barra de búsqueda y botones de login/registro.
2. Listado de eventos publicados ordenados por fecha, con tarjetas que muestran título, fecha, recinto y precio desde.
3. Filtros laterales o superiores (categoría, fecha, ubicación).
4. Scroll infinito o paginación para cargar más eventos.
5. Footer con enlaces legales y redes sociales.

---

#### 4.1.2 Página de Detalle de Evento

**Captura pendiente:** Detalle de un evento con información completa (`docs/screenshots/web-event-detail.png`).

**Anotaciones:**

1. Imagen o banner del evento en la parte superior.
2. Título, descripción completa y categoría del evento.
3. Fecha de inicio y fin con zona horaria.
4. Información del recinto (nombre, dirección).
5. Sección de tipos de entrada disponibles con precios y disponibilidad.
6. Botón "Comprar entradas" destacado.
7. Nombre de la empresa organizadora.

---

#### 4.1.3 Formularios de Login y Registro

**Captura pendiente:** Formulario de inicio de sesión (`docs/screenshots/web-login-form.png`).

**Anotaciones:**

1. Campos de email y contraseña con validación en tiempo real.
2. Botón "Iniciar sesión".
3. Botones de OAuth: "Continuar con Google" y "Continuar con Apple".
4. Enlace "¿Olvidaste tu contraseña?" para recuperación.
5. Enlace "Crear cuenta" para redirigir al registro.

**Captura pendiente:** Formulario de registro de nueva cuenta (`docs/screenshots/web-register-form.png`).

**Anotaciones:**

1. Campos: email, nombre de usuario, contraseña y confirmación de contraseña.
2. Indicadores de requisitos de contraseña (longitud, mayúsculas, números).
3. Botón "Registrarse".
4. Botones de OAuth para registro rápido.
5. Enlace "Ya tengo cuenta" para redirigir al login.

---

#### 4.1.4 Dashboard del Usuario

**Captura pendiente:** Panel de usuario con resumen de actividad (`docs/screenshots/web-user-dashboard.png`).

**Anotaciones:**

1. Menú lateral con secciones: Perfil, Mis Entradas, Empresas, Eventos, Seguridad.
2. Resumen de entradas próximas.
3. Acceso rápido a la edición de perfil.
4. Lista de sesiones activas.
5. Preferencias de notificaciones.

---

#### 4.1.5 Gestión de Empresa

**Captura pendiente:** Página de detalle de empresa con equipo de gestores (`docs/screenshots/web-company-management.png`).

**Anotaciones:**

1. Información de la empresa: nombre, email de contacto, descripción, logotipo.
2. Lista de miembros del equipo con roles (COMPANY_ADMIN, MANAGER).
3. Botón "Invitar gestor" con formulario de email y selección de rol.
4. Acciones por miembro: eliminar del equipo.
5. Sección de eventos de la empresa con contadores por estado.

---

#### 4.1.6 Formulario de Creación de Evento

**Captura pendiente:** Formulario para crear un nuevo evento (`docs/screenshots/web-event-create-form.png`).

**Anotaciones:**

1. Campos obligatorios: título, fecha de inicio, fecha de fin, recinto (selector).
2. Campos opcionales: descripción, categoría, etiquetas.
3. Sección de tipos de entrada: nombre, precio, cantidad, ventana de venta.
4. Botón "Añadir tipo de entrada" para agregar más opciones.
5. Botón "Crear evento" (crea en estado borrador).
6. Vista previa del evento antes de guardar.

---

#### 4.1.7 Flujo de Compra (Selección → Pago → Confirmación)

**Captura pendiente:** Paso 1, selección de entradas (`docs/screenshots/web-purchase-selection.png`).

**Anotaciones:**

1. Lista de tipos de entrada disponibles con precio unitario.
2. Selector de cantidad por cada tipo.
3. Resumen del pedido con subtotal.
4. Temporizador de reserva de 15 minutos visible.
5. Botón "Continuar al pago".

**Captura pendiente:** Paso 2, formulario de pago con Stripe (`docs/screenshots/web-purchase-payment.png`).

**Anotaciones:**

1. Formulario de tarjeta integrado con Stripe Elements (número, expiración, CVC).
2. Resumen del pedido con importe total.
3. Temporizador de reserva activo.
4. Botón "Pagar" con indicador de procesamiento.
5. Indicadores de seguridad (SSL, Stripe badge).

**Captura pendiente:** Paso 3, confirmación de compra exitosa (`docs/screenshots/web-purchase-confirmation.png`).

**Anotaciones:**

1. Icono de éxito (check verde).
2. Resumen del pedido: evento, tipo de entrada, cantidad, importe total.
3. Número de pedido único.
4. Mensaje indicando que las entradas están disponibles en "Mis Entradas".
5. Botón "Ver mis entradas" y botón "Volver al inicio".

---

### 4.2 Aplicación Móvil Consumidor (apps/mobile-user)

#### 4.2.1 Home (Feed de Eventos con Scroll Infinito)

**Captura pendiente:** Pantalla principal con feed de eventos (`docs/screenshots/mobile-user-home.png`).

**Anotaciones:**

1. Barra superior con logo ZENY y acceso al perfil.
2. Tarjetas de eventos publicados con imagen, título, fecha y precio.
3. Scroll infinito: al llegar al final se cargan más eventos automáticamente.
4. Indicador de carga al final de la lista.
5. Barra de navegación inferior: Home, Buscar, Mis Entradas, Perfil.

---

#### 4.2.2 Búsqueda con Filtros

**Captura pendiente:** Pantalla de búsqueda con filtros activos (`docs/screenshots/mobile-user-search.png`).

**Anotaciones:**

1. Barra de búsqueda con texto predictivo y tolerancia a errores tipográficos.
2. Chips de filtros activos (categoría, fecha, ubicación).
3. Resultados en tiempo real conforme se escribe.
4. Botón de filtros (embudo) para abrir panel de filtros avanzados.
5. Estado vacío cuando no hay resultados ("No se encontraron eventos").

---

#### 4.2.3 Detalle de Evento

**Captura pendiente:** Detalle de evento en la app móvil (`docs/screenshots/mobile-user-event-detail.png`).

**Anotaciones:**

1. Imagen del evento en cabecera con efecto parallax.
2. Título, fecha, recinto y descripción.
3. Tipos de entrada con precios.
4. Botón "Comprar entradas" fijo en la parte inferior.
5. Información de la empresa organizadora.

---

#### 4.2.4 Flujo de Compra

**Captura pendiente:** Flujo de compra en la app móvil (`docs/screenshots/mobile-user-purchase-flow.png`).

**Anotaciones:**

1. Selección de tipo y cantidad de entradas.
2. Temporizador de reserva de 15 minutos.
3. Integración con Stripe Payment Sheet nativo.
4. Pantalla de confirmación con resumen del pedido.
5. Animación de éxito tras completar el pago.

---

#### 4.2.5 Mis Entradas (con Código QR TOTP)

**Captura pendiente:** Lista de entradas compradas (`docs/screenshots/mobile-user-tickets-list.png`).

**Anotaciones:**

1. Lista de entradas agrupadas por evento.
2. Cada tarjeta muestra: evento, fecha, tipo de entrada, estado.
3. Indicador visual de entradas próximas vs. pasadas.

**Captura pendiente:** Detalle de entrada con código QR dinámico (`docs/screenshots/mobile-user-ticket-qr.png`).

**Anotaciones:**

1. Código QR grande y centrado que se regenera cada 30 segundos (TOTP).
2. Temporizador circular mostrando segundos restantes hasta la rotación.
3. Información del evento: título, fecha, recinto.
4. Tipo de entrada y número de pedido.
5. Indicador de que el QR funciona sin conexión a internet.

---

#### 4.2.6 Perfil

**Captura pendiente:** Pantalla de perfil del usuario (`docs/screenshots/mobile-user-profile.png`).

**Anotaciones:**

1. Avatar del usuario con opción de cambiar foto.
2. Campos editables: nombre de usuario, idioma, tema (claro/oscuro).
3. Sección de preferencias de notificaciones (email, push, SMS).
4. Acceso a seguridad: 2FA, sesiones activas, cambiar contraseña.
5. Opciones de privacidad: exportar datos, eliminar cuenta.
6. Botón "Cerrar sesión".

---

### 4.3 Aplicación Móvil Gestor (apps/mobile-manager)

#### 4.3.1 Lista de Eventos (con Acciones Publicar/Archivar)

**Captura pendiente:** Lista de eventos de la empresa con acciones (`docs/screenshots/mobile-manager-events-list.png`).

**Anotaciones:**

1. Lista de eventos de la empresa del gestor autenticado.
2. Cada tarjeta muestra: título, fecha, estado (borrador/publicado/archivado).
3. Acciones deslizables o botones: "Publicar" (borrador → publicado), "Archivar" (publicado → archivado).
4. Indicador de color por estado: gris (borrador), verde (publicado), naranja (archivado).
5. Botón flotante "+" para crear nuevo evento.

---

#### 4.3.2 Formulario de Creación de Evento

**Captura pendiente:** Formulario de creación de evento en la app manager (`docs/screenshots/mobile-manager-event-create.png`).

**Anotaciones:**

1. Campos: título, descripción, fecha inicio, fecha fin, recinto (selector o UUID).
2. Campos opcionales: categoría, etiquetas.
3. Validación en tiempo real de campos obligatorios.
4. Botón "Crear evento" que guarda en estado borrador.
5. Teclado adaptado al tipo de campo (fecha picker, texto, numérico).

---

#### 4.3.3 Detalle de Empresa con Lista de Gestores

**Captura pendiente:** Detalle de empresa con equipo de gestores (`docs/screenshots/mobile-manager-company-detail.png`).

**Anotaciones:**

1. Información de la empresa: nombre, email, logotipo.
2. Lista de gestores con nombre, email y rol (COMPANY_ADMIN / MANAGER).
3. Indicador del rol del usuario actual en la empresa.
4. Número total de eventos y miembros.

---

#### 4.3.4 Activación del Escáner

**Captura pendiente:** Pantalla de activación del escáner con token (`docs/screenshots/mobile-manager-scanner-activate.png`).

**Anotaciones:**

1. Campo de entrada para el token de escáner.
2. Botón "Activar" para iniciar la descarga de la caché cifrada.
3. Indicador de progreso durante la descarga de la caché de entradas.
4. Mensaje de éxito cuando la caché está lista para uso offline.
5. Información del evento asociado al token activado.

---

#### 4.3.5 Modo Escáner (Cámara + Overlay de Resultado)

**Captura pendiente:** Modo escáner con cámara activa y resultado (`docs/screenshots/mobile-manager-scanner-mode.png`).

**Anotaciones:**

1. Vista de cámara a pantalla completa con guía de enfoque para QR.
2. Overlay de resultado tras escaneo:
   - 🟢 Verde: "Entrada válida — Acceso permitido" con nombre del asistente.
   - 🟠 Naranja: "Entrada ya utilizada — Duplicado" con hora del primer uso.
   - 🔴 Rojo: "Entrada inválida — Acceso denegado".
3. Indicador de modo: online (conectado al servidor) u offline (usando caché local).
4. Contador de entradas escaneadas en la sesión actual.
5. Botón para desactivar el escáner y volver al menú.

---

### 4.4 Backoffice (`apps/web` → `/backoffice/*`)

#### 4.4.1 Dashboard

**Captura pendiente:** Dashboard principal del backoffice (`docs/screenshots/backoffice-dashboard.png`).

**Anotaciones:**

1. Menú lateral con secciones: Dashboard, Usuarios, Empresas, Auditoría, Sistema.
2. Tarjetas de resumen: total de usuarios, empresas activas, eventos publicados.
3. Gráficos o indicadores de actividad reciente.
4. Acceso rápido a las secciones más utilizadas.
5. Indicador del rol del administrador autenticado (SUPERADMIN / SUPPORT).

---

#### 4.4.2 Gestión de Usuarios (Lista + Detalle)

**Captura pendiente:** Lista de usuarios con búsqueda y filtros (`docs/screenshots/backoffice-users-list.png`).

**Anotaciones:**

1. Tabla de usuarios con columnas: email, username, rol global, estado, fecha de registro.
2. Barra de búsqueda por email o username.
3. Filtro desplegable por rol (Todos, USER, SUPPORT, SUPERADMIN).
4. Paginación por cursor (botones Siguiente / Anterior).
5. Clic en fila para acceder al detalle del usuario.

**Captura pendiente:** Detalle de un usuario con acciones administrativas (`docs/screenshots/backoffice-user-detail.png`).

**Anotaciones:**

1. Información del perfil: email, username, avatar, idioma, tema, fecha de registro.
2. Lista de empresas asociadas con rol en cada una.
3. Sesiones activas del usuario.
4. Acciones: bloquear/desbloquear cuenta, cambiar rol global.
5. Historial de acciones de auditoría relacionadas con este usuario.

---

#### 4.4.3 Gestión de Empresas

**Captura pendiente:** Lista de empresas registradas en la plataforma (`docs/screenshots/backoffice-companies-list.png`).

**Anotaciones:**

1. Tabla de empresas con columnas: nombre, email, miembros, eventos, fecha de creación.
2. Barra de búsqueda por nombre de empresa.
3. Paginación por cursor.
4. Clic en fila para ver detalle (miembros, eventos, configuración).
5. Indicador de que el backoffice es solo lectura para datos de empresa.

---

#### 4.4.4 Logs de Auditoría

**Captura pendiente:** Visor de logs de auditoría con filtros (`docs/screenshots/backoffice-audit-logs.png`).

**Anotaciones:**

1. Tabla de registros con columnas: fecha/hora, usuario, acción, recurso, metadatos.
2. Enriquecimiento de usuario: junto al ID se muestra el nombre de usuario.
3. Filtros: por usuario, tipo de acción, tipo de recurso, rango de fechas.
4. Paginación por offset (número de página).
5. Indicador de inmutabilidad: los registros no pueden editarse ni eliminarse.

---

#### 4.4.5 Salud del Sistema

**Captura pendiente:** Panel de monitorización de salud del sistema (`docs/screenshots/backoffice-system-health.png`).

**Anotaciones:**

1. Estado de cada servicio: API (Phoenix), PostgreSQL, Redis, Meilisearch.
2. Indicadores visuales: 🟢 operativo, 🔴 caído.
3. Métricas: tiempo de respuesta (ms), conexiones activas.
4. Auto-refresco cada 30 segundos con indicador de última actualización.
5. Información contextual sobre qué hacer si un servicio está caído.

---

### 4.5 Notas para la Captura de Pantallas

Antes de la entrega final del TFG, se deben completar los siguientes pasos:

1. **Levantar el entorno de demostración** con `.\scripts\start_demo.ps1` (Windows) o `./scripts/start_demo.sh` (Unix). El script ejecuta migraciones, seed demo y muestra las cuentas al final. Alternativa manual: `bash run_in_api.sh mix seed.demo` tras Docker + API + `pnpm exec nx run web:dev`.
2. **Capturar cada pantalla** listada en las secciones 4.1–4.4 desde la aplicación en ejecución.
3. **Guardar las capturas** en el directorio `docs/screenshots/` con los nombres de archivo indicados en cada referencia.
4. **Incluir versiones bilingües** (ES/EN) para las pantallas de la web y el backoffice donde la interfaz soporte ambos idiomas.
5. **Anotar las capturas** con números o flechas si es necesario para mayor claridad visual.
6. **Verificar** que las imágenes se renderizan correctamente solo en la versión final donde se incrusten capturas reales.

> **Herramientas recomendadas para capturas:**
> - Web/Backoffice: extensión de navegador (Full Page Screen Capture) o DevTools (Ctrl+Shift+P → "Capture full size screenshot").
> - Móvil: simulador de Expo (`expo start --ios` / `expo start --android`) con captura de pantalla del sistema operativo.
> - Alternativa: grabación de pantalla y extracción de fotogramas clave.
