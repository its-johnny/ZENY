# ZENY Final Review Plan

Fecha: 2026-05-25

Este plan recoge hallazgos de review y verificación final que no se han cambiado en este pase. Los bloqueos de lint/typecheck detectados durante la revisión quedaron corregidos y se mantienen aquí solo las tareas de validación o mejora pendientes.

## Cerrado En El Pase Final

1. Corregido `mobile-ui:typecheck`.
   - Evidencia: `pnpm exec nx run-many --target=typecheck --parallel=3` pasa correctamente.
   - Cambio aplicado: los estilos de `packages/mobile-ui/src/components.tsx` derivan sus tipos desde las props reales de React Native para evitar incompatibilidades entre Expo y el paquete compartido.

2. Corregido `ui:lint` y warnings de `mobile-user`.
   - Evidencia: `pnpm exec nx run-many --target=lint --parallel=3` pasa correctamente.
   - Cambio aplicado: las interfaces vacías de `packages/ui/src/components/glass.tsx` pasaron a aliases de tipo y los logs informativos de notificaciones usan un nivel permitido.

## P1 - Calidad Final

3. Ejecutar dry run completo de Playwright en la web unificada.
   - Evidencia: se corrigió `playwright.config.ts` para que los tests de backoffice usen `web:dev` y `PORT_WEB=3000`.
   - Impacto: falta confirmar en navegador real que `/backoffice/*` funciona después del cutover.
   - Acción propuesta: arrancar servicios, sembrar demo data y ejecutar `pnpm exec playwright test`.

4. Regenerar PDFs finales.
   - Evidencia: se actualizaron `docs/TFG.md`, `docs/Manual_Tecnico.md`, `docs/Manual_Usuario.md` y documentación asociada.
   - Impacto: los PDFs existentes pueden estar desactualizados respecto a la arquitectura unificada.
   - Acción propuesta: ejecutar el flujo de generación PDF y revisar portada, índice, saltos de página y enlaces.

## P2 - Mejora Recomendable

5. Revisar aliases administrativos en Terraform.
   - Evidencia: los dominios tipo `backoffice.zeny.es` pueden seguir existiendo como alias hacia la web unificada.
   - Impacto: no es incorrecto si apuntan a `zeny-web`, pero debe quedar decidido en DNS/CORS.
   - Acción propuesta: documentar si producción usa solo `zeny.es/backoffice` o también alias administrativo.

6. Actualizar capturas de pantalla.
   - Evidencia: `docs/Manual_Usuario.md` conserva capturas pendientes para web, mobile y backoffice.
   - Impacto: el manual final puede quedar menos defendible ante tribunal si no incluye evidencias visuales reales.
   - Acción propuesta: capturar pantallas desde la demo real y enlazarlas en el manual o anexo visual.
