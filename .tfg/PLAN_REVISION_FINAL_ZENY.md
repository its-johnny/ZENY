# Plan de revision final de ZENY

Este documento recoge riesgos, bugs potenciales y mejoras detectadas para revisar antes
de la entrega o como trabajo posterior. No aplica cambios al codigo; solo deja un plan
ordenado de comprobacion.

## 1. Verificacion demo-ready

| Prioridad | Punto | Riesgo | Accion recomendada |
|---|---|---|---|
| Alta | E2E web unificada | La web cambio al unificar `/backoffice/*`; pruebas historicas pueden no cubrir el estado final | Repetir Playwright sobre web publica, dashboard y backoffice en `localhost:3000` |
| Alta | Scanner online/offline | Es el diferenciador del TFG; cualquier fallo afecta la defensa | Ejecutar demo completa: activar scanner, descargar cache, validar online, cortar red, validar offline y sincronizar |
| Alta | Datos seed | Una demo sin datos preparados consume tiempo y puede fallar por formularios | Preparar usuario comprador, gestor, superadmin, compania, venue, evento, tickets y scanner token |
| Media | Mobile en dispositivo real | Expo/emulador no siempre refleja red y camara reales | Probar `mobile-manager` en Android real con API accesible por IP LAN |
| Media | PDF final | Markdown no garantiza paginado ni tipografia | Exportar con Arial 11, interlineado 1,5, margenes correctos y numeracion |

## 2. Riesgos tecnicos a revisar

| Area | Riesgo | Evidencia/contexto | Revision propuesta |
|---|---|---|---|
| Rendimiento | Objetivos p99 no certificados en produccion | Existen objetivos y arquitectura, pero las mediciones dependen del entorno | Ejecutar load test reproducible y adjuntar resultado si se va a afirmar cifra exacta |
| Cobertura API | Contexto historico mencionaba brecha de cobertura global | Puede haber discrepancia entre hitos completos y mediciones antiguas | Medir cobertura actual y citar solo cifras verificadas |
| Documentacion historica | Algunos docs antiguos pueden reflejar backoffice separado | `README`, `CONTEXT`, `ROADMAP`, `DEMO_START`, manuales y scripts de arranque actualizados (mayo 2026) | Revisar solo planes legacy (`DEMO_PLAN.md`, `final_phase.md`) si se reutilizan |
| Infraestructura | Terraform/AWS documentado pero no necesariamente aplicado | Para TFG basta local/NAS si se explica | No afirmar despliegue productivo real si no se ha ejecutado |
| Seguridad demo | Capturas pueden mostrar QR, tokens o emails | La memoria incluye buenas practicas, pero la demo puede exponer datos | Usar credenciales y tickets de prueba; revocar tokens tras la defensa |

## 3. Mejoras funcionales posteriores

| Mejora | Valor | Motivo para dejar fuera del alcance principal |
|---|---|---|
| Marketplace fan-to-fan | Reventa controlada y nueva linea de negocio | Requiere reglas legales, antifraude adicional y pagos entre usuarios |
| NFC wallet | Mejor experiencia de acceso | Necesita integraciones de plataforma y pruebas hardware |
| Analitica avanzada | Valor para organizadores | Requiere pipeline de eventos y dashboard especifico |
| Merchandising | Aumenta monetizacion | Cambia dominio de negocio y logistica |
| Social features | Descubrimiento y comunidad | Amplia mucho moderacion, privacidad y producto |

## 4. Revision documental antes de PDF

- Confirmar que la memoria supera 40 paginas tras exportar, sin contar anexos.
- Generar indice automatico con paginacion real.
- Revisar ortografia con el editor final.
- Exportar diagramas Mermaid si el conversor no los renderiza.
- Mantener anexos por debajo de 10 paginas o mover material adicional a repositorio/enlace publico.
- Revisar bibliografia en APA 7 y completar fecha de consulta si el tutor lo exige.

## 5. Orden recomendado de cierre

1. Revisar memoria y manual.
2. Exportar PDF de prueba.
3. Corregir paginado, indice y figuras.
4. Ejecutar demo local completa.
5. Tomar capturas finales si se van a incluir.
6. Preparar presentacion y guion de defensa.
7. Hacer una ultima lectura de ortografia.
