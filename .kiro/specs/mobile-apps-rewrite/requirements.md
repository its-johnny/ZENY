# Requirements Document

> [!NOTE]
> **UNIFIED BRANDING & DESIGN SYSTEM UPDATE**
> This specification is updated to align with the unified **Liquid Glass Neon** design language defined in [unified-web-platform-redesign/requirements.md](file:///c:/Users/sellm/Documents/ZENY/.kiro/specs/unified-web-platform-redesign/requirements.md).
> Both mobile applications (`mobile-user` and `mobile-manager`) MUST utilize the shared library package `@zeny/mobile-ui` for all styling tokens and visual primitives. Ad-hoc layout primitives are replaced by these unified elements.

## Introduction

Este documento define los requisitos funcionales y no funcionales para la reescritura completa de las aplicaciones móviles ZENY: **mobile-user** (app consumidor) y **mobile-manager** (app gestor/escáner). Ambas apps se construyen sobre Expo SDK 55, React Native 0.83 y Expo Router v4, alineándose con el backend completado (Fase 16) y adoptando la nueva línea de diseño premium **Liquid Glass Neon** a través del paquete compartido **`@zeny/mobile-ui`**. Los requisitos cubren: autenticación OAuth2, compra de entradas con Stripe, códigos QR dinámicos TOTP, escáner offline con caché cifrada AES-256-GCM, comunicación en tiempo real vía Phoenix Channels, notificaciones push, internacionalización (ES/EN), y UX profesional con animaciones y feedback háptico.


## Glossary

- **Sistema_Auth**: Módulo de autenticación compartido entre ambas apps (login, registro, OAuth, refresh de tokens)
- **Sistema_Compra**: Módulo de compra de entradas en mobile-user (selección, pago Stripe, confirmación)
- **Sistema_QR**: Módulo de generación de códigos QR dinámicos con TOTP en mobile-user
- **Sistema_Escáner**: Módulo de validación de entradas en mobile-manager (online y offline)
- **Sistema_Cache**: Subsistema de caché cifrada para validación offline en mobile-manager
- **Sistema_Canal**: Módulo de comunicación en tiempo real vía Phoenix Channels en mobile-manager
- **Sistema_Push**: Módulo de notificaciones push en mobile-user
- **Sistema_i18n**: Módulo de internacionalización (ES/EN) compartido entre ambas apps
- **Sistema_UI**: Capa de presentación con animaciones y feedback háptico
- **SecureStore**: Almacenamiento cifrado del sistema operativo (Keychain iOS / EncryptedSharedPreferences Android)
- **TOTP**: Time-based One-Time Password según RFC 6238, con ventanas de 30 segundos
- **AES-256-GCM**: Cifrado autenticado con clave de 256 bits y Galois/Counter Mode
- **HKDF**: HMAC-based Key Derivation Function (RFC 5869)
- **Phoenix_Channel**: Canal WebSocket del framework Phoenix para comunicación bidireccional en tiempo real
- **Payment_Sheet**: Interfaz nativa de Stripe para captura segura de datos de pago
- **DecryptedCache**: Estructura de datos en memoria con los hashes de tickets válidos para un evento

## Requirements

### Requisito 1: Autenticación con Email y Contraseña

**User Story:** Como usuario, quiero iniciar sesión con mi email y contraseña, para acceder a las funcionalidades de la aplicación de forma segura.

#### Criterios de Aceptación

1. WHEN un usuario introduce credenciales válidas y pulsa el botón de login, THEN el Sistema_Auth SHALL autenticar al usuario y almacenar los tokens JWT (access + refresh) en SecureStore
2. WHEN un usuario introduce credenciales inválidas, THEN el Sistema_Auth SHALL mostrar un mensaje de error descriptivo sin revelar si el email existe en el sistema
3. WHEN el access token expira durante una operación, THEN el Sistema_Auth SHALL ejecutar un refresh silencioso usando el refresh token y reintentar la operación original de forma transparente
4. IF el refresh token también ha expirado o es inválido, THEN el Sistema_Auth SHALL limpiar todos los tokens de SecureStore y redirigir al usuario a la pantalla de login
5. WHEN la app se inicia, THEN el Sistema_Auth SHALL hidratar el estado de autenticación leyendo tokens de SecureStore y verificando su validez con el backend

### Requisito 2: Autenticación OAuth2 (Google + Apple)

**User Story:** Como usuario, quiero iniciar sesión con mi cuenta de Google o Apple, para acceder rápidamente sin crear credenciales nuevas.

#### Criterios de Aceptación

1. WHEN un usuario pulsa "Continuar con Google", THEN el Sistema_Auth SHALL iniciar el flujo OAuth con PKCE, obtener el id_token y autenticar contra el backend
2. WHEN un usuario pulsa "Continuar con Apple", THEN el Sistema_Auth SHALL iniciar Apple Sign-In, obtener el identityToken y autenticar contra el backend
3. WHEN el proveedor OAuth retorna un token válido, THEN el Sistema_Auth SHALL almacenar los tokens JWT resultantes en SecureStore y navegar a la pantalla principal
4. IF el usuario cancela el flujo OAuth, THEN el Sistema_Auth SHALL mantener al usuario en la pantalla de login sin mostrar error
5. IF el proveedor OAuth retorna un error, THEN el Sistema_Auth SHALL mostrar un mensaje de error descriptivo al usuario

### Requisito 3: Registro de Usuarios

**User Story:** Como nuevo usuario, quiero crear una cuenta con mis datos personales, para poder comprar entradas y acceder a eventos.

#### Criterios de Aceptación

1. WHEN un usuario completa el formulario de registro con datos válidos, THEN el Sistema_Auth SHALL crear la cuenta, autenticar al usuario y navegar a la pantalla principal
2. THE Sistema_Auth SHALL validar que el email tiene formato válido, la contraseña tiene mínimo 8 caracteres con al menos una mayúscula y un número, y las contraseñas coinciden
3. WHEN un usuario intenta registrarse con un email ya existente, THEN el Sistema_Auth SHALL informar que el email ya está en uso sin revelar datos del titular
4. THE Sistema_Auth SHALL requerir aceptación explícita de los términos y condiciones antes de permitir el registro

### Requisito 4: Compra de Entradas con Stripe

**User Story:** Como usuario, quiero comprar entradas para un evento usando mi tarjeta de crédito/débito, para asegurar mi asistencia al evento.

#### Criterios de Aceptación

1. WHEN un usuario selecciona tipos de entrada y cantidades y confirma la compra, THEN el Sistema_Compra SHALL crear una orden en el backend que reserve el stock atómicamente durante 15 minutos
2. WHEN el backend retorna el clientSecret del PaymentIntent, THEN el Sistema_Compra SHALL presentar el Stripe Payment Sheet nativo para captura segura de datos de pago
3. WHEN el Payment Sheet retorna éxito, THEN el Sistema_Compra SHALL iniciar polling del estado de la orden cada 2 segundos hasta recibir COMPLETED o FAILED (máximo 60 segundos)
4. WHEN la orden alcanza estado COMPLETED, THEN el Sistema_Compra SHALL mostrar la pantalla de confirmación con las entradas generadas
5. IF el usuario cancela el Payment Sheet, THEN el Sistema_Compra SHALL retornar a la pantalla de selección de entradas sin cobrar al usuario
6. IF el pago falla, THEN el Sistema_Compra SHALL mostrar un mensaje de error con opción de reintentar
7. IF el polling excede 60 segundos sin resolución, THEN el Sistema_Compra SHALL informar al usuario del timeout y sugerir verificar en "Mis Entradas"

### Requisito 5: Generación de QR Dinámico con TOTP

**User Story:** Como asistente a un evento, quiero que mi entrada muestre un código QR que cambia cada 30 segundos, para que capturas de pantalla no puedan ser reutilizadas por terceros.

#### Criterios de Aceptación

1. WHEN un usuario visualiza una entrada activa, THEN el Sistema_QR SHALL generar un código QR con payload JSON {ticketId, eventId, totp} donde el TOTP se calcula según RFC 6238 con ventanas de 30 segundos
2. WHEN transcurren 30 segundos (cambio de ventana temporal), THEN el Sistema_QR SHALL regenerar el código QR con un nuevo TOTP, aplicando una animación de crossfade de 500ms
3. WHILE un usuario visualiza la pantalla de entrada, THEN el Sistema_QR SHALL mostrar un indicador circular de progreso con los segundos restantes hasta la próxima rotación
4. THE Sistema_QR SHALL producir el mismo código TOTP para el mismo ticket y la misma ventana temporal de 30 segundos (determinismo)
5. WHEN dos ventanas temporales son distintas (⌊t₁/30s⌋ ≠ ⌊t₂/30s⌋), THEN el Sistema_QR SHALL producir códigos TOTP diferentes para el mismo ticket

### Requisito 6: Activación del Escáner

**User Story:** Como personal de puerta, quiero activar el modo escáner introduciendo un token, para poder validar entradas en el evento asignado.

#### Criterios de Aceptación

1. WHEN el personal introduce un token válido (1-8 caracteres alfanuméricos), THEN el Sistema_Escáner SHALL enviar POST /api/scanner/activate y recibir la caché cifrada, channelToken y metadatos del evento
2. WHEN la activación es exitosa, THEN el Sistema_Cache SHALL descifrar la caché usando HKDF-SHA256(masterKey, salt, token) como clave AES-256-GCM y almacenar el resultado en memoria
3. WHEN la activación es exitosa, THEN el Sistema_Canal SHALL conectar al Phoenix Channel scanner:{eventId} para recibir actualizaciones en tiempo real
4. IF el token es inválido o ha sido revocado, THEN el Sistema_Escáner SHALL mostrar un error descriptivo y mantener al usuario en la pantalla de activación
5. IF la autenticación GCM falla durante el descifrado, THEN el Sistema_Cache SHALL rechazar la caché completa y solicitar reactivación

### Requisito 7: Validación Online de Entradas

**User Story:** Como personal de puerta con conexión a internet, quiero escanear códigos QR y obtener validación del servidor, para garantizar la máxima precisión en el control de acceso.

#### Criterios de Aceptación

1. WHEN se escanea un QR válido y hay conectividad online, THEN el Sistema_Escáner SHALL enviar POST /api/scanner/verify y mostrar el resultado (valid/already_used/invalid) en menos de 500ms desde la detección del QR
2. WHEN el servidor retorna "valid", THEN el Sistema_Escáner SHALL registrar el ticket como usado localmente (SQLite), mostrar pantalla verde con nombre del titular y tipo de entrada, y emitir feedback háptico de éxito
3. WHEN el servidor retorna "already_used", THEN el Sistema_Escáner SHALL mostrar pantalla naranja con la hora del primer escaneo y emitir feedback háptico de advertencia
4. WHEN el servidor retorna "invalid", THEN el Sistema_Escáner SHALL mostrar pantalla roja con el motivo del rechazo y emitir feedback háptico de error
5. IF el QR contiene un eventId diferente al evento activo, THEN el Sistema_Escáner SHALL retornar "invalid" con razón "wrong_event" sin consultar al servidor

### Requisito 8: Validación Offline de Entradas

**User Story:** Como personal de puerta sin conexión a internet, quiero poder seguir validando entradas usando la caché local, para no interrumpir el control de acceso.

#### Criterios de Aceptación

1. WHEN se escanea un QR y no hay conectividad, THEN el Sistema_Escáner SHALL computar SHA-256(ticketId + eventId + pepper) y buscar el hash en la DecryptedCache en memoria
2. WHEN el hash existe en la caché y no está en used_tickets (SQLite), THEN el Sistema_Escáner SHALL registrar el ticket como usado, encolar el escaneo en pending_scans, y retornar "valid" con indicador offline
3. WHEN el hash existe en la caché pero ya está en used_tickets, THEN el Sistema_Escáner SHALL retornar "already_used" con la hora del primer escaneo
4. IF el hash no se encuentra en la caché, THEN el Sistema_Escáner SHALL retornar "not_in_cache" con feedback visual naranja
5. THE Sistema_Escáner SHALL completar la validación offline en menos de 50ms desde la detección del QR
6. WHEN un ticket es escaneado dos veces (online u offline), THEN el Sistema_Escáner SHALL retornar "already_used" en el segundo intento (idempotencia de escaneo)

### Requisito 9: Sincronización de Escaneos Pendientes

**User Story:** Como sistema, quiero sincronizar los escaneos realizados offline cuando se recupere la conectividad, para mantener la consistencia con el servidor.

#### Criterios de Aceptación

1. WHEN la conectividad cambia de offline/degraded a online, THEN el Sistema_Escáner SHALL enviar todos los registros de pending_scans con synced=0 al endpoint /api/scanner/sync
2. WHEN la sincronización de un escaneo es exitosa, THEN el Sistema_Escáner SHALL marcar el registro como synced=1 en SQLite
3. IF la sincronización falla, THEN el Sistema_Escáner SHALL reintentar con backoff exponencial (1s, 2s, 5s, 10s, 30s) hasta un máximo de 5 intentos
4. WHEN existen conflictos de timestamp entre escaneos offline de diferentes dispositivos, THEN el servidor SHALL resolver usando la política "primer timestamp gana"

### Requisito 10: Comunicación en Tiempo Real (Phoenix Channels)

**User Story:** Como personal de puerta, quiero recibir actualizaciones en tiempo real sobre tickets invalidados o añadidos, para que mi caché local esté siempre actualizada.

#### Criterios de Aceptación

1. WHEN el canal recibe evento "ticket:invalidated", THEN el Sistema_Canal SHALL eliminar la entrada correspondiente de la DecryptedCache inmediatamente
2. WHEN el canal recibe evento "ticket:added", THEN el Sistema_Canal SHALL añadir la nueva entrada a la DecryptedCache
3. WHEN el canal recibe evento "token:revoked", THEN el Sistema_Canal SHALL desactivar el escáner, limpiar caché y SQLite, y navegar al menú principal
4. WHEN el canal recibe evento "capacity:update", THEN el Sistema_Canal SHALL actualizar los contadores de capacidad en el header del escáner
5. IF la conexión WebSocket se pierde, THEN el Sistema_Canal SHALL reconectar automáticamente con backoff exponencial (1s, 2s, 5s, 10s) y solicitar delta de caché al reconectar
6. WHEN un token es revocado por un manager, THEN el Sistema_Canal SHALL propagar la revocación a todos los escáneres suscritos en menos de 1 segundo

### Requisito 11: Notificaciones Push

**User Story:** Como usuario, quiero recibir notificaciones sobre mis compras y eventos, para estar informado sin necesidad de abrir la app.

#### Criterios de Aceptación

1. WHEN un usuario concede permisos de notificación, THEN el Sistema_Push SHALL registrar el Expo Push Token en el backend asociado al usuario y plataforma
2. WHEN se recibe una notificación de tipo "purchase_confirmed", THEN el Sistema_Push SHALL navegar a la pantalla del ticket correspondiente al hacer tap
3. WHEN se recibe una notificación de tipo "event_reminder" o "event_updated", THEN el Sistema_Push SHALL navegar a la pantalla del evento correspondiente al hacer tap
4. IF el usuario no concede permisos de notificación, THEN el Sistema_Push SHALL continuar funcionando sin notificaciones y no volver a solicitar permisos en la misma sesión

### Requisito 12: Internacionalización (ES/EN)

**User Story:** Como usuario, quiero usar la aplicación en español o inglés, para interactuar en mi idioma preferido.

#### Criterios de Aceptación

1. WHEN la app se inicia por primera vez, THEN el Sistema_i18n SHALL detectar el idioma del dispositivo y seleccionar español o inglés (con español como fallback por defecto)
2. WHEN un usuario cambia el idioma en ajustes, THEN el Sistema_i18n SHALL actualizar todas las cadenas de texto de la interfaz inmediatamente sin reiniciar la app
3. THE Sistema_i18n SHALL mantener traducciones completas para español e inglés en todas las pantallas y mensajes de ambas apps
4. WHEN una clave de traducción no existe en el idioma seleccionado, THEN el Sistema_i18n SHALL mostrar la versión en español como fallback

### Requisito 13: Feedback Háptico y Animaciones

**User Story:** Como usuario, quiero recibir feedback táctil y visual fluido, para tener una experiencia de uso profesional y responsiva.

#### Criterios de Aceptación

1. WHEN el escáner valida una entrada como "valid", THEN el Sistema_UI SHALL mostrar animación fade-in con scale bounce (verde, 300ms) y emitir haptic Success
2. WHEN el escáner detecta "already_used", THEN el Sistema_UI SHALL mostrar animación fade-in (naranja, 200ms) y emitir haptic Warning
3. WHEN el escáner detecta "invalid", THEN el Sistema_UI SHALL mostrar animación shake horizontal (rojo, 400ms) y emitir haptic Error
4. WHEN el usuario tiene activada la opción "Reducir movimiento" del sistema operativo, THEN el Sistema_UI SHALL desactivar todas las animaciones y mantener solo transiciones instantáneas
5. THE Sistema_UI SHALL ejecutar todas las animaciones en el hilo nativo UI usando Reanimated, sin bloquear el hilo JavaScript

### Requisito 14: Seguridad de Almacenamiento

**User Story:** Como usuario, quiero que mis credenciales y datos sensibles estén protegidos, para que nadie pueda acceder a ellos sin mi autorización.

#### Criterios de Aceptación

1. THE Sistema_Auth SHALL almacenar access tokens y refresh tokens exclusivamente en SecureStore (Keychain iOS / EncryptedSharedPreferences Android)
2. THE Sistema_Cache SHALL almacenar la caché cifrada del escáner exclusivamente en SecureStore, nunca en AsyncStorage o almacenamiento no cifrado
3. THE Sistema_Cache SHALL mantener la master key del escáner (32 bytes aleatorios) exclusivamente en SecureStore
4. THE Sistema_Auth SHALL nunca registrar tokens, secretos TOTP o datos personales en logs de la aplicación
5. WHEN el escáner se desactiva, THEN el Sistema_Cache SHALL eliminar la caché descifrada de memoria, los datos de SecureStore y las tablas SQLite asociadas

### Requisito 15: Gestión de Conectividad

**User Story:** Como personal de puerta, quiero que la app detecte automáticamente el estado de la conexión, para cambiar entre validación online y offline sin intervención manual.

#### Criterios de Aceptación

1. WHEN NetInfo reporta desconexión, THEN el Sistema_Escáner SHALL cambiar a estado "offline" y usar validación por caché local
2. WHEN una petición HTTP falla por timeout o error de red, THEN el Sistema_Escáner SHALL cambiar a estado "degraded" y usar validación offline como fallback
3. WHEN NetInfo reporta reconexión y una petición HTTP tiene éxito, THEN el Sistema_Escáner SHALL cambiar a estado "online" y reanudar validación por servidor
4. WHILE el estado es "degraded" u "offline", THEN el Sistema_UI SHALL mostrar un indicador visual del estado de conectividad (amarillo/rojo) en el header del escáner

### Requisito 16: Rendimiento

**User Story:** Como usuario, quiero que la aplicación responda rápidamente, para tener una experiencia fluida sin esperas innecesarias.

#### Criterios de Aceptación

1. THE Sistema_Escáner SHALL completar la validación online (desde detección QR hasta resultado en pantalla) en menos de 500ms en el percentil 99
2. THE Sistema_Escáner SHALL completar la validación offline en menos de 50ms en el percentil 99
3. THE Sistema_UI SHALL completar el arranque de la app (cold start hasta pantalla interactiva) en menos de 2 segundos
4. THE Sistema_QR SHALL detectar y decodificar un código QR desde la cámara en menos de 200ms
5. THE Sistema_Compra SHALL completar la creación de orden (mutation GraphQL) en menos de 300ms en el percentil 99

### Requisito 17: Accesibilidad

**User Story:** Como usuario con discapacidad, quiero que la aplicación sea accesible con tecnologías asistivas, para poder usarla de forma independiente.

#### Criterios de Aceptación

1. THE Sistema_UI SHALL proporcionar accessibilityLabel descriptivo en todos los elementos interactivos
2. THE Sistema_UI SHALL mantener un ratio de contraste mínimo de 4.5:1 para texto normal y 3:1 para texto grande
3. THE Sistema_UI SHALL dimensionar todos los elementos interactivos con un mínimo de 44x44 puntos
4. WHEN el escáner muestra un resultado, THEN el Sistema_UI SHALL anunciar el resultado mediante AccessibilityInfo.announceForAccessibility()
5. THE Sistema_UI SHALL soportar Dynamic Type (iOS) y font scaling (Android) para adaptarse a las preferencias de tamaño de texto del usuario

### Requisito 18: Navegación y Estructura de la App

**User Story:** Como usuario, quiero navegar entre las secciones de la app de forma intuitiva, para encontrar rápidamente lo que necesito.

#### Criterios de Aceptación

1. THE mobile-user SHALL organizar la navegación principal en 4 tabs: Inicio, Buscar, Entradas y Perfil
2. THE mobile-manager SHALL organizar la navegación principal en 4 tabs: Eventos, Empresa, Escáner y Perfil
3. WHEN el escáner está activo en mobile-manager, THEN el Sistema_UI SHALL mostrar una interfaz fullscreen sin tabs para maximizar el área de cámara
4. WHEN un usuario no está autenticado, THEN el Sistema_Auth SHALL mostrar exclusivamente las pantallas de login/registro sin acceso a las tabs principales
5. WHEN se recibe un deep link o notificación push, THEN el sistema SHALL navegar directamente a la pantalla correspondiente

