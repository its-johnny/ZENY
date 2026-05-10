---
version: alpha
name: ZENY Brutalist Core
description: A brutalist, high-contrast design language for ZENY, inspired by DICE.FM. It relies on a pitch-black canvas, sharp edges, and unapologetic typography. The identity is defined by electric magentas and deep purples that cut through the darkness like laser beams in a warehouse rave. This system uses a loud display sans-serif for headings and a clean, legible sans for UI, creating an experience that feels both premium and underground.

colors:
  primary: "#e6007e"
  primary-press: "#b30062"
  surface-night: "#0a0a0c"
  surface-pitch: "#000000"
  on-dark: "#ffffff"
  accent-magenta: "#ff00ff"
  accent-purple: "#7132f5"
  accent-neon-purple: "#b026ff"
  surface-light: "#ffffff"
  surface-press-light: "#f0f0f0"
  hairline-dark: "#2a2a2e"
  hairline-light: "#e5e7eb"
  ink-light: "#ffffff"
  ink-dark: "#0a0a0c"
  ink-muted: "#a1a1aa"
  ring-focus: "#e6007e"
  status-success: "#149e61"
  status-error: "#ff3333"

typography:
  display-hero:
    fontFamily: "Clash Display, Space Grotesk, system-ui, sans-serif"
    fontSize: 72px
    fontWeight: 700
    lineHeight: 1.05
    letterSpacing: -1px
    textTransform: uppercase
  display-large:
    fontFamily: "Clash Display, Space Grotesk, system-ui, sans-serif"
    fontSize: 56px
    fontWeight: 700
    lineHeight: 1.1
    letterSpacing: -0.5px
    textTransform: uppercase
  heading-xl:
    fontFamily: "Clash Display, Space Grotesk, system-ui, sans-serif"
    fontSize: 40px
    fontWeight: 600
    lineHeight: 1.1
    letterSpacing: -0.5px
    textTransform: uppercase
  heading-lg:
    fontFamily: "Inter, -apple-system, system-ui, sans-serif"
    fontSize: 28px
    fontWeight: 600
    lineHeight: 1.2
    letterSpacing: -0.5px
  heading-md:
    fontFamily: "Inter, -apple-system, system-ui, sans-serif"
    fontSize: 22px
    fontWeight: 600
    lineHeight: 1.25
    letterSpacing: 0
  body-lg:
    fontFamily: "Inter, -apple-system, system-ui, sans-serif"
    fontSize: 18px
    fontWeight: 400
    lineHeight: 1.6
    letterSpacing: 0
  body-md:
    fontFamily: "Inter, -apple-system, system-ui, sans-serif"
    fontSize: 16px
    fontWeight: 500
    lineHeight: 1.5
    letterSpacing: 0
  button-cap:
    fontFamily: "Inter, -apple-system, system-ui, sans-serif"
    fontSize: 16px
    fontWeight: 700
    lineHeight: 1
    letterSpacing: 0.5px
    textTransform: uppercase
  caption:
    fontFamily: "Inter, -apple-system, system-ui, sans-serif"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 1.4
    letterSpacing: 0

rounded:
  none: 0px
  sm: 4px
  md: 8px
  lg: 12px
  full: 9999px

spacing:
  xxs: 4px
  xs: 8px
  sm: 12px
  md: 16px
  lg: 24px
  xl: 32px
  xxl: 48px
  section: 80px

components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-dark}"
    typography: "{typography.button-cap}"
    rounded: "{rounded.none}"
    padding: 16px 24px
    border: "none"
  button-primary-pressed:
    backgroundColor: "{colors.primary-press}"
    textColor: "{colors.on-dark}"
    typography: "{typography.button-cap}"
    rounded: "{rounded.none}"
    padding: 16px 24px
    border: "none"
  button-outline:
    backgroundColor: "transparent"
    textColor: "{colors.on-dark}"
    typography: "{typography.button-cap}"
    rounded: "{rounded.none}"
    padding: 16px 24px
    border: "2px solid {colors.primary}"
  card-dark:
    backgroundColor: "{colors.surface-pitch}"
    textColor: "{colors.on-dark}"
    typography: "{typography.body-md}"
    rounded: "{rounded.none}"
    padding: 32px
    border: "1px solid {colors.hairline-dark}"
  card-magenta:
    backgroundColor: "{colors.accent-magenta}"
    textColor: "{colors.on-dark}"
    typography: "{typography.body-md}"
    rounded: "{rounded.none}"
    padding: 32px
    border: "none"
  text-input:
    backgroundColor: "{colors.surface-night}"
    textColor: "{colors.on-dark}"
    typography: "{typography.body-md}"
    rounded: "{rounded.none}"
    padding: 16px
    border: "1px solid {colors.hairline-dark}"
  text-input-focused:
    backgroundColor: "{colors.surface-pitch}"
    textColor: "{colors.on-dark}"
    typography: "{typography.body-md}"
    rounded: "{rounded.none}"
    padding: 16px
    border: "1px solid {colors.primary}"
---

## Overview

ZENY's design language es pura calle, compadre. Toma inspiración directa de DICE.FM: brutalista, sin compromisos y directo al grano, pero con un alma electrónica bañada en magentas y morados oscuros. Aquí no hay sombras sutiles ni bordes redondeados cuquis; hay contrastes extremos, tipografía gigante y contenedores con esquinas a 0px.

Es la estética de un flyer de discoteca underground convertida en una plataforma de ticketing SaaS. El fondo por defecto es el vacío absoluto (`#000000` o `#0a0a0c`), sobre el que flotan textos blancos inmensos y botones magenta (`#e6007e`) que gritan "CÓMPRAME LA ENTRADA, PRIMO". 

## Colors

La paleta es intencionalmente limitadísima. Esto no es un arcoíris, es un club oscuro con luces estroboscópicas.

### Brand & Canvas
- **Pitch Black** (`{colors.surface-pitch}` — `#000000`): El lienzo absoluto para la app móvil y hero sections.
- **Night** (`{colors.surface-night}` — `#0a0a0c`): Para diferenciar tarjetas o inputs sobre el fondo negro.
- **ZENY Magenta** (`{colors.primary}` — `#e6007e`): El color de acción principal. Si se puede hacer clic y es importante, es de este color.
- **Neon Purple** (`{colors.accent-neon-purple}` — `#b026ff`): Color de acento para tags, detalles gráficos o estados activos en la navegación.
- **Deep Purple** (`{colors.accent-purple}` — `#7132f5`): Para elementos secundarios que necesitan destacar pero sin robar el protagonismo al magenta.

### Text & Lines
- **On Dark** (`{colors.on-dark}` — `#ffffff`): Texto principal sobre cualquier superficie oscura.
- **Muted** (`{colors.ink-muted}` — `#a1a1aa`): Texto secundario, descripciones de eventos, placeholders.
- **Hairline Dark** (`{colors.hairline-dark}` — `#2a2a2e`): Para los bordes duros de los contenedores en modo oscuro.

## Typography

Las letras aquí tienen que tener duende y peso. 

### Display (Headers & Hero)
Usamos tipografías con mucha personalidad, ligeramente anchas y geométricas (ej. `Clash Display` o `Space Grotesk`). 
- **Regla de oro**: Los headers van siempre en **MAYÚSCULAS**, con tracking negativo (`-1px` o `-0.5px`) y un line-height muy ajustado (`1.05`). 

### UI & Body (Functional)
Para que no te sangren los ojos al leer las condiciones de la entrada o usar el backoffice, usamos `Inter`.
- **Regla de botones**: Los botones (`button-cap`) van en mayúsculas, negrita y con un ligero tracking positivo (`0.5px`). Tienen que parecer comandos de terminal.

## Layout & Shapes

### Brutalismo puro
- **Border Radius**: ¡CERO! (`{rounded.none}`). Aquí las esquinas pinchan. Nada de botones pill ni tarjetitas redondeadas. Si hay que usar un radio por fuerza mayor en algún componente de OS nativo, que sea mínimo (`4px`).
- **Sombras**: Prohibidas. La separación visual se consigue con bordes limpios de 1px (`{colors.hairline-dark}`) o con contrastes brutales de color de fondo (pasar de negro a magenta directamente).

### Espaciado
- Generoso pero estructurado. Usamos múltiplos de 8px. 
- Mucho aire entre secciones (`80px`), para que la tipografía gigante respire.

## Components

### Buttons
**`button-primary`**: Es un bloque sólido color ZENY Magenta (`#e6007e`), esquinas rectas, padding grandote (16px 24px) y texto en blanco nuclear. 
**`button-outline`**: Fondo transparente, texto blanco y un borde fuerte (2px) del color primario.

### Cards & Event Lists
**`card-dark`**: Tarjetas de eventos sobre el fondo `surface-pitch`. Llevan un borde de 1px `hairline-dark` para separarse del fondo. Cero padding interno para la imagen del evento (que ocupa todo el ancho superior), y un padding brutal (32px) para la info inferior.
**`card-magenta`**: Tarjetas destacadas (Featured Events o VIP). Fondo totalmente magenta, sin bordes, texto en negro o blanco según el contraste.

## Do's and Don'ts

### Do
- **Usa MAYÚSCULAS** gigantes para los nombres de los artistas o títulos de los eventos. Tiene que parecer un cartel de festival.
- **Aplica el ZENY Magenta** estrictamente para acciones críticas: "Buy Ticket", "Checkout".
- **Mantén la interfaz plana**. Las sombras son de cobardes. Usa bordes o cambios de color para definir la profundidad.
- **Piensa Mobile-First**. DICE.FM es famoso porque su app es un cañón. Botones enormes, zonas de impacto táctil de 48px mínimo.

### Don't
- **No uses gradientes suaves**. Si vas a usar colores, que sean sólidos y cortantes.
- **No redondees esquinas** a menos que estés programando para un componente nativo inevitable del smartphone.
- **No metas mil colorines**. Blanco, negro, un magenta nuclear y un morado eléctrico. Ya está, no ensucies el arte.
- **No uses tipografía fina (Light/Thin)** para los encabezados. Tienen que ser Heavy, Bold, Black.

## Responsive Behavior

- **Mobile**: Los márgenes laterales se reducen a 16px. Los botones de acción principal (`Buy Ticket`) a menudo se fijan en la parte inferior de la pantalla (`sticky`) ocupando el 100% del ancho (full-bleed).
- **Desktop (Web & Backoffice)**: El contenido se centra con un `max-width` (ej. 1200px), pero las bandas de color (hero sections) siempre van al 100% (full-bleed). Las tarjetas de eventos se disponen en grid de 3 o 4 columnas.
