# Entrega TFG ZENY

**Autores:** Jonathan Martinez Pullana y Manuel Cerezo Galisteo  
**Tutor:** Jose Antonio Agredano Parra  
**Defensa:** 1 y 2 de junio de 2026

Esta carpeta contiene los documentos nuevos de entrega academica solicitados para el Proyecto Intermodular / TFG. La memoria canonica de entrega es `.tfg/Memoria_TFG_ZENY_APA.md`. Los documentos existentes en `docs/` se conservan como documentacion tecnica e historica del repositorio y no se consideran la version final de entrega.

## Archivos principales nuevos

| Archivo | Uso |
|---|---|
| `.tfg/Memoria_TFG_ZENY_APA.md` | Memoria canonica principal del proyecto en formato Markdown preparado para APA 7. |
| `.tfg/Manual_Usuario_ZENY.md` | Manual de usuario, instalacion, funcionamiento y mantenimiento. |
| `.tfg/Anexos_Tecnicos_ZENY.md` | Respaldo tecnico; su contenido esencial esta integrado dentro de la memoria. |
| `.tfg/PLAN_REVISION_FINAL_ZENY.md` | Plan de review final con riesgos y mejoras, sin aplicar cambios funcionales. |
| `.tfg/README_ENTREGA_TFG.md` | Checklist de entrega y conversion a PDF. |
| `docs/DEMO_START.md` | Arranque unificado demo TFG (`scripts/start_demo.ps1` / `.sh`). |
| `docs/MOBILE_DEMO_CHEATSHEET.md` | Chuleta operativa de `apps/mobile-demo`. |

## Bases oficiales usadas

| Base | Archivo |
|---|---|
| Estructura y formato de memoria | `.tfg/bases/Estructura y bases del proyecto.md` |
| Defensa 2025-2026 | `.tfg/bases/Defensa 2025-2026.md` |
| Criterios Proyecto Transversal Integrador | `.tfg/bases/Criterios Proyecto Transversal Integrador.md` |

## Checklist de cumplimiento de memoria

| Requisito | Estado | Evidencia |
|---|---|---|
| Portada | Cubierto | Inicio de `Memoria_TFG_ZENY_APA.md` |
| Indice automatizable | Cubierto | Seccion `Indice` con nota de generacion automatica |
| Resumen 200-300 palabras | Cubierto | Seccion `Resumen`: **210 palabras** (26 mayo 2026) |
| Pruebas E2E y cobertura | Cubierto | Capitulo 13 (Playwright 27, matriz por sistema); cap. 14.8 |
| Demo TFG (`start_demo`, `mobile-demo`) | Cubierto | Cap. 7.10, 10.10-10.12, anexo D.2 |
| Abstract en ingles | Cubierto | Seccion `Abstract` |
| Glosario ES/EN | Cubierto | Seccion `Glosario bilingue` |
| Planteamiento y justificacion | Cubierto | Capitulos 1 y 2 |
| Fundamentacion teorica | Cubierto | Capitulo 3 |
| Objetivos | Cubierto | Capitulo 4 |
| Planificacion y costes | Cubierto | Capitulo 5 |
| Metodologia | Cubierto | Capitulo 6 |
| Arquitectura y backend | Cubierto | Capitulos 7 y 8, con diagramas Mermaid |
| Base de datos | Cubierto | Capitulo 9 |
| Apps web/movil | Cubierto | Capitulo 10 |
| Seguridad | Cubierto | Capitulos 11 y 12 |
| Resultados | Cubierto | Capitulo 14 |
| Problemas y dificultades | Cubierto | Capitulo 15 |
| Conclusiones | Cubierto | Capitulo 17 |
| Bibliografia APA | Cubierto | Capitulo 18 |
| Anexos | Cubierto | Capitulo 19 de `Memoria_TFG_ZENY_APA.md`, con respaldo en `Anexos_Tecnicos_ZENY.md` |
| Manual de usuario | Cubierto | `Manual_Usuario_ZENY.md` |
| Extension amplia | Cubierto, pendiente de validar en PDF | La memoria tiene unas 36.000 palabras; confirmar que supera 40 paginas al exportar con el formato oficial |

## Normas APA 7 aplicadas en Markdown

La memoria usa referencias bibliograficas en formato APA 7 en la seccion `Bibliografia`. En el texto se emplean citas parenteticas o narrativas, por ejemplo:

- `(M'Raihi et al., 2011)`
- `(GraphQL Foundation, s. f.)`
- `(Open Web Application Security Project, 2021)`

Al exportar a PDF, aplicar:

- Fuente Arial 11 pt.
- Interlineado 1,5.
- Texto justificado.
- Margenes: superior, inferior y derecho 2,5 cm; izquierdo 3 cm.
- Numeracion de paginas en pie.
- Indice paginado generado por el editor.

## Conversion recomendada

Crear carpeta de salida:

```bash
mkdir -p .tfg/pdf
```

Ejemplo con Pandoc:

```bash
pandoc .tfg/Memoria_TFG_ZENY_APA.md -o .tfg/pdf/Memoria_TFG_ZENY.pdf --toc -V mainfont="Arial" -V fontsize=11pt -V linestretch=1.5 -V geometry:top=2.5cm -V geometry:bottom=2.5cm -V geometry:right=2.5cm -V geometry:left=3cm
```

```bash
pandoc .tfg/Manual_Usuario_ZENY.md -o .tfg/pdf/Manual_Usuario_ZENY.pdf --toc -V mainfont="Arial" -V fontsize=11pt -V linestretch=1.5 -V geometry:top=2.5cm -V geometry:bottom=2.5cm -V geometry:right=2.5cm -V geometry:left=3cm
```

## Revision manual antes de entregar

- [ ] Sustituir `[Nombre y apellidos del alumno]` por el nombre oficial.
- [ ] Revisar portada con datos del centro y tutor.
- [ ] Generar indice automatico en el PDF.
- [ ] Comprobar numeracion de paginas.
- [ ] Confirmar que `.tfg/Memoria_TFG_ZENY_APA.md` es el documento usado para exportar la memoria final.
- [ ] Confirmar que la memoria supera 40 paginas sin anexos tras exportacion.
- [ ] Revisar que el PDF final usa Arial 11 pt e interlineado 1,5.
- [ ] Justificar texto en el editor/conversor elegido.
- [ ] Revisar ortografia final.
- [ ] Comprobar que los diagramas Mermaid se renderizan correctamente o exportarlos como imagen.
- [ ] Verificar que los anexos no superan la extension permitida si se integran dentro de la memoria.
- [ ] Preparar presentacion y video/demo de respaldo.

## Nota importante sobre diagramas Mermaid

Markdown no siempre renderiza Mermaid al convertir a PDF. Si el conversor no soporta Mermaid, exportar los diagramas como imagen desde un visor Mermaid y sustituir los bloques por imagenes antes del PDF final.
