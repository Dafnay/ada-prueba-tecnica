# Prueba técnica: Gestión de no conformidades (ADA / Preverisk)

Tiempo orientativo: 4-6 horas. No se espera un producto perfecto: se espera criterio y un front usable. El back es plus opcional: suma, no es requisito.

Todos los textos de la aplicación y del README de entrega deben estar en español. Los datos del seed son 100 % inventados: no representan clientes, hoteles ni auditorías reales.

## Contexto

ADA (Preverisk) audita hoteles (higiene alimentaria, habitaciones, piscina, seguridad, legionela, almacenes…). El resultado de una auditoría incluye una puntuación y, cuando algo no cumple el estándar de la plantilla, se abre una no conformidad (NC).

Una NC es un hallazgo accionable: tiene hotel, auditoría de origen, sección, prioridad, responsable, fecha de apertura, fecha objetivo (`dueDate`) y un ciclo de vida `OPEN → IN_PROGRESS → CLOSED`. Si se cierra tarde o se reabre, queda constancia en el historial.

Esta prueba recorta ADA a una mini-plataforma: login, cuadro de mando y detalle de NC. El backend de consulta se entrega hecho. El endpoint de agregados y el de cambio de estado son plus (ver más abajo).

## Qué se entrega en este repo

| Ruta | Qué es |
| --- | --- |
| `/backend` | API Spring Boot 3.3.0 / Java 22 ya funcionando (H2 en memoria + Flyway + JWT). |
| `/frontend` | Esqueleto opcional Vite + Vue 3 + Pinia + PrimeVue + vue-router + axios. Login vacío con un TODO. Puedes usarlo o montar el front desde cero con el mismo stack. |
| `/ENUNCIADO.md` | Este documento. |
| `/README.md` | Cómo arrancar el proyecto tal como lo recibes. |

## Cómo arrancar

Consulta `README.md`.

## API que ya tienes

Errores JSON homogéneos: `{ "status", "code", "message" }`. Listados paginados: `{ content, page, size, totalElements, totalPages, first, last }`. Query de paginación Spring: `page`, `size`, `sort=campo,dir`.

Campos ordenables de `GET /api/issues`: `openedAt`, `dueDate`, `prioridad` (asc: LOW→CRITICAL), `estado` (asc: OPEN→CLOSED), `seccion`, `titulo`, `hotel.nombre` (también `hotelNombre`), `id`, `responsable`, `closedAt`. Un `sort` desconocido responde 400 `INVALID_SORT`. Por defecto `sort=openedAt,desc`.

| Método | Ruta | Notas |
| --- | --- | --- |
| `POST` | `/api/auth/login` | Público |
| `GET` | `/api/issues` | Filtros: `status`, `priority`, `hotelId`, `section`, `overdue=true`, `from`, `to` (sobre `openedAt`), `q` (título/descripción) |
| `GET` | `/api/issues/{id}` | Incluye `historial` |
| `GET` | `/api/hotels` | |
| `GET` | `/api/audits` | Paginado; `hotelId` opcional |

Enums:

- Sección: `COCINA`, `HABITACIONES`, `PISCINA`, `SEGURIDAD`, `LEGIONELLA`, `ALMACEN`
- Prioridad: `LOW`, `MEDIUM`, `HIGH`, `CRITICAL`
- Estado NC: `OPEN`, `IN_PROGRESS`, `CLOSED`

El seed (8 hoteles, 60 auditorías, 400 NC) cubre los últimos 12 meses hasta el día de arranque. Se genera con `backend/scripts/generate_seed.py`. No hace falta ejecutarlo: el SQL ya está en Flyway.

## Front (principal)

Stack: Vue 3 + Vite + Pinia + PrimeVue + vue-router + axios.

1. Login contra `/api/auth/login`.
2. Cuadro de mando. A partir de los datos facilitados, crea un cuadro de mando que permita a la persona responsable del equipo entender de un vistazo qué trabajo se está realizando, en qué estado se encuentra y qué aspectos requieren atención.

   Tú decides qué indicadores mostrar, cómo calcularlos y cómo organizar la información. Puedes incorporar filtros, comparativas o vistas de detalle si ayudan a responder preguntas concretas sobre el trabajo del equipo.

   Entrega un cuadro de mando funcional, con las indicaciones necesarias para consultarlo y una breve explicación de tus decisiones. Incluye un ejemplo de una pregunta que se pueda responder con tu solución y muestra cómo llegar a la respuesta.

   La API que se entrega no tiene endpoint de agregados, así que lo que necesites calcular hazlo en el cliente a partir de `GET /api/issues`. Si haces el plus del endpoint de agregados, el cuadro de mando debe usarlo.
3. Detalle de una NC: datos, hotel/auditoría, historial de cambios de estado. El cambio de estado desde la UI es plus (hace falta el `PATCH`); sin él, el detalle puede ser de solo lectura.

## Back opcional (plus)

No hace falta tocar el back para aprobar el ejercicio. Si te sobra tiempo, estos dos endpoints suman (puedes hacer uno, los dos, o ninguno).

### Endpoint de agregados

Diseña un endpoint que devuelva calculado en base de datos lo que necesite tu cuadro de mando (agregaciones SQL/JPQL, `GROUP BY`, `COUNT`, `AVG`…), sin cargar todas las NC en memoria. Tú decides la ruta, los parámetros y el formato de la respuesta; documéntalo en Swagger y en tu README. Añade tests (deben ir en verde con `./mvnw verify`).

### PATCH /api/issues/{id}/status

```
PATCH /api/issues/{id}/status
{ "status": "IN_PROGRESS", "comentario": "Se asigna a mantenimiento" }
```

Transiciones válidas:

- `OPEN → IN_PROGRESS`
- `IN_PROGRESS → CLOSED` (rellena `closedAt`)
- `CLOSED → OPEN` (comentario obligatorio; `closedAt = null`)

Cualquier otra (p. ej. `OPEN → CLOSED`, o el mismo estado) → 409 o 400 con `code` explícito (`INVALID_TRANSITION`, `COMMENT_REQUIRED`, `STATUS_UNCHANGED`…). Registra siempre una fila en `IssueHistory` (`fromStatus`, `toStatus`, `changedBy` del JWT, `changedAt`, `comentario`). Tests de casos felices y de error.

## Entrega

Un repositorio git propio (GitHub, GitLab…) con:

1. Front funcionando contra esta API (login, cuadro de mando, detalle).
2. Plus opcional: endpoint de agregados y/o `PATCH /api/issues/{id}/status`.
3. `README.md` en español: cómo arrancar, decisiones de diseño (incluido el cuadro de mando), qué mejorarías con más tiempo, y cómo probar.
4. Tests que hayas añadido.

No subas `node_modules`, `target/` ni secretos reales. El JWT secret de demo puede quedarse.
