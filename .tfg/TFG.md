# TFG.md

## Trabajo de Fin de Grado - ZENY

## 1. Introduccion y motivacion

ZENY se plantea como una plataforma SaaS de ticketing orientada a mobile-first con foco en seguridad anti-fraude, experiencia de usuario y operativa de acceso en tiempo real.

## 2. Objetivos generales y especificos

- Diseñar un ecosistema de venta y gestion de entradas multi-tenant.
- Implementar tickets dinamicos con rotacion temporal.
- Garantizar validacion robusta en puertas con conectividad variable.
- Definir una arquitectura escalable y segura para produccion.

## 3. Analisis del mercado

Referencias funcionales y de producto:

- DICE FM
- Fever
- Ticketmaster
- Fourvenues
- Entradium

## 4. Arquitectura general

- apps mobile separadas: ZENY y ZENY Manager.
- plataforma web unica para consumo y gestion.
- backend central con API compartida y canal scanner dedicado.

## 5. Requisitos funcionales y no funcionales

### Funcionales

- descubrimiento, compra y gestion de entradas
- scanner online/offline
- marketplace F2F
- gestion de empresas, managers y soporte

### No funcionales

- seguridad por defecto
- latencia baja en validacion de puertas
- trazabilidad y auditoria operativa

## 6. Diseno de base de datos

Pendiente de incluir diagrama ER en Mermaid y detalle de entidades principales.

## 7. Sistema TOTP de tickets dinamicos

Se documentara el flujo de semilla por ticket, ventanas temporales, rotacion y verificacion.

## 8. Scanner Mode

Se referencia la especificacion completa en SCANNER_BEHAVIOUR.md.

## 9. Sistema anti-scalping

Se documentara el limite por usuario/evento y el flujo de regalo/claim con expiracion.

## 10. Diseno de interfaz

Comparativa entre lenguaje visual de app de usuario y app de manager/scanner.

## 11. Implementacion y retos

Se documentaran decisiones tecnicas, incidencias y mitigaciones.

## 12. Seguridad

Checklist y evidencias de controles aplicados (auth, CSRF, CSP, rate limit, etc.).

## 13. Rendimiento y escalabilidad

Objetivos p99, pruebas de carga y resultados.

## 14. Estadisticas y benchmarks

Seccion reservada para metricas reales del prototipo.

## 15. Conclusiones y trabajo futuro

Lecciones aprendidas y ampliaciones futuras del producto.

## 16. Bibliografia

Listado de referencias tecnicas, academicas y de mercado.
