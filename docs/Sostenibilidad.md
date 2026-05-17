# Plan de Sostenibilidad — ZENY Platform

---

## 1. Análisis Energético de la Infraestructura

La plataforma ZENY contempla tres escenarios de despliegue con perfiles energéticos distintos:

### 1.1 Despliegue en NAS doméstico

| Parámetro | Valor |
|-----------|-------|
| Hardware de referencia | Synology DS920+ (Intel Celeron J4125, 4 GB RAM ampliable a 8 GB) |
| Consumo bajo carga | ~30 W |
| Consumo en reposo | ~15 W |
| Funcionamiento | 24/7 (siempre encendido para otros servicios del hogar) |
| Consumo anual estimado | 130–260 kWh/año |
| Coste eléctrico anual (España, ~0,20 €/kWh) | 26–52 €/año |

El NAS ya está encendido para funciones de almacenamiento y copias de seguridad. El consumo marginal de ejecutar ZENY sobre él es prácticamente nulo, ya que los contenedores comparten los recursos existentes sin requerir hardware adicional.

### 1.2 Despliegue en la nube (AWS)

| Parámetro | Valor |
|-----------|-------|
| Modelo | Infraestructura compartida, pago por uso |
| Eficiencia energética por carga de trabajo | Superior gracias a economías de escala y PUE < 1,2 en centros de datos modernos |
| Huella total del centro de datos | Mayor en términos absolutos, pero distribuida entre miles de clientes |
| Escalado | Horizontal (HPA): los recursos se asignan solo cuando hay demanda |
| Compromiso de AWS | 100 % energía renovable para 2025 (Climate Pledge) |

La nube es más eficiente por unidad de trabajo, pero implica una huella compartida mayor. Para un proyecto académico con tráfico bajo, el NAS resulta más proporcionado.

### 1.3 Desarrollo local

| Parámetro | Valor |
|-----------|-------|
| Consumo | Solo durante horas de desarrollo activo |
| Servicios Docker locales | Se levantan bajo demanda (`docker compose up`) y se detienen al terminar |
| Consumo continuo | Ninguno — sin servidores encendidos fuera del horario de trabajo |

**Conclusión:** El despliegue en NAS ofrece el mejor equilibrio entre disponibilidad y consumo energético para un proyecto de esta escala, con un coste marginal cercano a cero sobre hardware ya operativo.

---

## 2. Virtualización y Contenedorización

### 2.1 Contenedores Docker vs. máquinas virtuales

| Aspecto | Contenedores Docker | Máquinas virtuales |
|---------|--------------------|--------------------|
| Kernel | Compartido con el host | Propio (hipervisor) |
| Overhead de memoria | ~10–50 MB por contenedor | ~512 MB–1 GB por VM |
| Tiempo de arranque | Segundos | Minutos |
| Tamaño de imagen | 50–200 MB (multi-stage) | 1–10 GB |
| Densidad | Decenas de contenedores en un NAS | 2–3 VMs como máximo |

Los contenedores Docker comparten el kernel del sistema operativo anfitrión, eliminando la duplicación de recursos que implica cada máquina virtual.

### 2.2 Multi-stage builds

Las imágenes de producción de ZENY utilizan compilaciones multi-etapa:

- **Imagen API (Elixir release):** ~150 MB (vs. ~1 GB con el SDK completo)
- **Imagen Web (Next.js standalone):** ~200 MB (vs. ~1 GB con node_modules)
- **Imagen Backoffice:** ~200 MB

Esto reduce el almacenamiento en disco, el ancho de banda de descarga y el tiempo de despliegue.

### 2.3 Límites de recursos en `docker-compose.nas.yml`

Cada servicio tiene límites explícitos que previenen el consumo descontrolado:

| Servicio | CPU máx. | RAM máx. |
|----------|----------|----------|
| Caddy | 0,25 | 128 MB |
| PostgreSQL | 1,0 | 1024 MB |
| Redis | 0,25 | 256 MB |
| Meilisearch | 0,5 | 512 MB |
| API (Phoenix) | 1,0 | 1024 MB |
| Web (Next.js) | 0,5 | 512 MB |
| Backoffice | 0,5 | 512 MB |
| **Total** | **4,0** | **~3,9 GB** |

Estos límites garantizan que la plataforma no degrade otros servicios del NAS y que el consumo energético se mantenga predecible.

### 2.4 Escalado horizontal bajo demanda (HPA)

En el despliegue Kubernetes (AWS), el Horizontal Pod Autoscaler escala de 3 a 20 réplicas según la carga. Cuando no hay tráfico, los recursos se liberan automáticamente, evitando el desperdicio de capacidad ociosa.

---

## 3. Reutilización de Hardware (NAS)

### 3.1 Aprovechamiento de hardware existente

El despliegue NAS reutiliza hardware de consumo ya adquirido para otros fines (almacenamiento multimedia, copias de seguridad, servicios domésticos):

- **Sin compra adicional de hardware** para alojar la plataforma.
- **Extensión de la vida útil** del dispositivo NAS más allá del simple almacenamiento de archivos.
- **Coste marginal cero** de hosting tras la inversión inicial en el NAS.

### 3.2 Reducción de residuos electrónicos

Al maximizar la utilización del hardware existente:

- Se evita la fabricación y envío de un servidor dedicado.
- Se reduce la generación de RAEE (Residuos de Aparatos Eléctricos y Electrónicos).
- Se alarga el ciclo de vida del producto, retrasando su obsolescencia.

### 3.3 Comparativa de huella material

| Escenario | Hardware nuevo requerido | Residuos generados |
|-----------|--------------------------|-------------------|
| NAS (reutilizado) | Ninguno | Ninguno adicional |
| VPS/Cloud | Contribución proporcional al centro de datos | Compartido |
| Servidor dedicado on-premise | 1 servidor completo (~15–25 kg) | 1 equipo al final de vida |

---

## 4. Diseño Eficiente del Software

### 4.1 Elixir y la BEAM VM

La máquina virtual BEAM (Erlang/Elixir) está diseñada para la eficiencia concurrente:

| Recurso | Proceso BEAM | Hilo del SO |
|---------|-------------|-------------|
| Memoria inicial | ~2 KB | ~1 MB (stack) |
| Creación | Microsegundos | Milisegundos |
| Concurrencia práctica | Millones de procesos | Miles de hilos |
| Recolección de basura | Por proceso (sin pausas globales) | Global (stop-the-world) |

Esto permite manejar miles de conexiones simultáneas (WebSockets para el scanner, peticiones GraphQL) con un consumo de memoria y CPU mínimo.

### 4.2 Caché Redis

Redis actúa como capa de caché para datos frecuentemente consultados:

- Reduce consultas repetidas a PostgreSQL (menos CPU, menos I/O de disco).
- Almacena sesiones, rate-limiting y tokens con TTL automático.
- Configurado con `maxmemory-policy allkeys-lru`: libera memoria automáticamente descartando las claves menos usadas.

### 4.3 Meilisearch como motor de búsqueda especializado

Meilisearch descarga las búsquedas de texto completo de PostgreSQL:

- Índices optimizados para búsqueda (no para transacciones ACID).
- Respuestas de búsqueda en < 50 ms vs. cientos de milisegundos con `LIKE` o `tsvector`.
- Menor carga en la base de datos principal, que puede dedicar recursos a operaciones transaccionales.

### 4.4 Procesamiento en segundo plano (Oban)

Oban agrupa y programa trabajos de forma eficiente:

- **Batching:** Los emails, notificaciones push y tareas de limpieza se procesan en lotes, no individualmente.
- **Colas con prioridad:** Las tareas críticas (pagos) se procesan antes que las de baja prioridad (exportaciones).
- **Reintentos con backoff exponencial:** Evita saturar servicios externos con reintentos agresivos.
- **Programación:** Tareas de mantenimiento (limpieza de sesiones, backups) se ejecutan en horarios de baja carga.

### 4.5 Modo offline del scanner

El scanner de entradas opera sin conexión a internet durante la validación:

- **Cero tráfico de red** durante el escaneo de tickets (validación criptográfica local).
- **Sin dependencia de servidores** en el momento crítico del evento.
- **Sincronización diferida:** Los logs de escaneo se envían al servidor cuando se recupera la conectividad, en un único lote comprimido.

Esto elimina el consumo energético de comunicaciones de red en tiempo real durante los eventos, que es precisamente el momento de mayor volumen de validaciones.

---

## 5. Resumen de Impacto

| Medida | Ahorro estimado |
|--------|----------------|
| NAS vs. servidor dedicado | ~200–400 kWh/año evitados |
| Contenedores vs. VMs | ~60–70 % menos overhead de memoria |
| Multi-stage builds | ~80 % reducción en tamaño de imagen |
| Caché Redis | ~40–60 % menos consultas a BD |
| Modo offline scanner | 0 W de red durante validación |
| Procesos BEAM vs. hilos OS | ~500x menos memoria por conexión |

---

## 6. Compromisos Futuros

1. **Monitorización del consumo real:** Integrar métricas de consumo energético del NAS (vía SNMP o API del fabricante) en el dashboard de Grafana.
2. **Modo eco programado:** Apagar servicios no críticos (Meilisearch, backoffice) en horarios sin actividad.
3. **Green hosting para producción:** Si se migra a la nube, priorizar regiones con energía 100 % renovable.
4. **Optimización continua de imágenes:** Evaluar Alpine vs. distroless para reducir aún más el tamaño de las imágenes Docker.

---

*Documento generado como parte del Trabajo de Fin de Grado — ZENY Platform, Junio 2025.*
