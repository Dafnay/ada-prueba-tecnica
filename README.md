# Prueba técnica ADA: gestión de NC

Mini-plataforma de no conformidades (NC) de auditorías hoteleras: una NC es un hallazgo de una auditoría que hay que resolver antes de una fecha objetivo. La aplicación permite entrar con un usuario demo, ver en un cuadro de mando cómo va el trabajo del equipo y qué requiere atención, y consultar cada NC con su historial.

- **Front** (Vue 3, Vite, Pinia, PrimeVue 4, vue-router y axios): login, cuadro de mando y detalle de una NC.
- **Back** (Spring Boot 3.3, Java 22, H2 y JWT): la API recibida, más los dos plus del enunciado: el [cambio de estado de una NC](#cambio-de-estado-api) y el [endpoint de agregados](#agregados-api) que usa el cuadro de mando.

Enunciado de la prueba: [ENUNCIADO.md](./ENUNCIADO.md).

**En este README:** [Cómo arrancar](#cómo-arrancar) · [Cómo probarlo](#cómo-probarlo) · [Cuadro de mando](#cuadro-de-mando) · [Detalle de una NC](#detalle-de-una-nc) · [Decisiones de diseño](#decisiones-de-diseño) · [Tests y calidad](#tests-y-calidad) · [Usuarios demo](#usuarios-demo) · [Qué mejoraría con más tiempo](#qué-mejoraría-con-más-tiempo) · [API](#api-ya-implementada)

Los datos del seed son 100 % ficticios. No hay clientes, hoteles ni auditorías reales de Preverisk/ADA.

## Cómo arrancar

### Backend

JDK 22, Spring Boot 3.3.0. Maven Wrapper 3.9.6 incluido.

```bash
cd backend
./mvnw spring-boot:run
```

- API: http://localhost:8080
- Swagger UI: http://localhost:8080/swagger-ui.html
- OpenAPI: http://localhost:8080/v3/api-docs
- H2 console: http://localhost:8080/h2-console  
  JDBC URL `jdbc:h2:mem:ada_nc` · usuario `sa` · contraseña vacía

Tests:

```bash
cd backend
./mvnw verify
```

Docker (imagen `eclipse-temurin:22-jdk-alpine`, perfil H2):

```bash
docker build -t ada-nc-api ./backend
docker run --rm -p 8080:8080 ada-nc-api
# o: docker compose --profile api up --build
```

MySQL 8 (opcional):

```bash
docker compose up -d
cd backend
./mvnw spring-boot:run -Dspring-boot.run.profiles=mysql
```

Con MySQL el desplazamiento de fechas del seed solo se aplica en la primera migración. Para refrescar los datos al día de hoy: `docker compose down -v && docker compose up -d`.

Regenerar el SQL de seed (determinista, no hace falta para arrancar):

```bash
python3 backend/scripts/generate_seed.py
```

El seed (8 hoteles, 60 auditorías, 400 NC) cubre los últimos 12 meses hasta el día de arranque.

### Frontend

Node 22.13+ (Node 20 está sin soporte desde abril de 2026, y Vitest 5 y ESLint 10 lo requieren). La app arranca también con Node 20; los tests no.

```bash
cd frontend
npm install
npm run dev
```

http://localhost:5173 — Vite proxifica `/api` hacia `:8080`. CORS también admite el origen `http://localhost:5173` si el cliente llama a `http://localhost:8080` (ver `frontend/.env.example`).

### Cómo entrar

Con la API y el front levantados, abre http://localhost:5173/login y entra con cualquiera de los [usuarios demo](#usuarios-demo) (contraseña `password`). Al entrar llegas al cuadro de mando, con las cifras clave de las NC: pendientes, vencidas, críticas y altas, las que vencen en 7 días, el porcentaje de cerradas en plazo y los días medios hasta el cierre. Tu nombre aparece en la cabecera.

La sesión se guarda en el navegador, así que sigue abierta aunque recargues la página. Dura 24 horas: al caducar, o si la API la rechaza (401), se cierra sola y vuelves al login, que te avisa de que la sesión ha caducado.

Si dejas un campo vacío, el formulario te dice cuál falta sin llamar a la API. Con un usuario o una contraseña incorrectos verás "Usuario o contraseña incorrectos" (la contraseña distingue mayúsculas). Si la API no está levantada, el mensaje te dice que no se puede conectar con el servidor.

Las pantallas de la app exigen sesión: si abres cualquiera sin haber entrado, te lleva al login y, al entrar, vuelve a la que querías abrir. La cabecera muestra tu nombre y el botón **Cerrar sesión**, arriba a la derecha. En móvil todo cabe en una línea: el nombre se cambia por un círculo con tus iniciales (los lectores de pantalla siguen leyendo el nombre completo) y el botón se queda en su icono.

## Cómo probarlo

1. Levanta la API y el front, como se explica en [Cómo arrancar](#cómo-arrancar).
2. Entra en http://localhost:5173 con un [usuario demo](#usuarios-demo), por ejemplo `eneko.irigoyen` / `password`.
3. Responde la [pregunta de ejemplo](#una-pregunta-de-ejemplo) del cuadro de mando.
4. Abre una NC desde "Requiere atención" y cambia su estado con el botón junto a sus etiquetas: el historial muestra el cambio con tu usuario.
5. Lanza las suites, como se explica en [Tests y calidad](#tests-y-calidad).

## Cuadro de mando

### Cómo consultarlo

Es la pantalla de inicio: entra en http://localhost:5173 con cualquier [usuario demo](#usuarios-demo). El cuadro de mando es el mismo para todos los usuarios.

Arriba están los filtros: hotel, sección, prioridad y fechas de apertura ("Abiertas desde" y "Abiertas hasta"). Los aplica la API y, al cambiar uno, se recalcula todo. Viven en la URL (`/?hotelId=3&section=SEGURIDAD&priority=CRITICAL&from=2026-01-01&to=2026-06-30`), así que se mantienen al recargar y se pueden compartir con un enlace. En el móvil se pliegan tras el botón **Filtros**, que indica cuántos hay activos.

### Qué muestra y por qué

- **Cifras clave.** Pendientes (abiertas y en curso), vencidas, críticas y altas pendientes, las que vencen en los próximos 7 días, el porcentaje de cerradas en plazo y los días medios hasta el cierre. Responden a "¿cuánto trabajo hay?", "¿cuánto llega tarde?" y "¿se cierra a tiempo?". Una NC vencida es la que la API marca con `overdue`.
- **Requiere atención.** Las NC vencidas, de la prioridad más alta a la más baja y, dentro de cada una, de más a menos días de retraso, para empezar por lo más urgente. En el móvil la tabla muestra el título, la prioridad y el retraso.
- **Desglose de pendientes.** Cuatro pestañas (responsable, sección, hotel y prioridad) con las vencidas, las que van en plazo y el total de cada una. La pestaña "Responsable" es la vista del equipo: quién acumula trabajo y retraso. Cada fila lleva una barra para comparar de un vistazo, dibujada con CSS: las cifras siguen siendo texto, que se puede leer, copiar y oír con un lector de pantalla.

### De dónde salen los datos

Las cifras clave y el desglose los calcula la base de datos con el [endpoint de agregados](#agregados-api), con los filtros puestos. "Requiere atención" es el listado de NC (`GET /api/issues`) con `overdue=true`, ordenado por la API por prioridad y fecha objetivo. Así el navegador nunca descarga todas las NC: solo las cifras ya calculadas y las vencidas. Las cifras se calculan con la fecha del servidor, la misma con la que la API marca una NC como vencida; los días de retraso de cada NC, con la del navegador.

### Una pregunta de ejemplo

**¿Qué hotel acumula más NC críticas vencidas, y cuáles son?**

1. En los filtros, elige la prioridad **Crítica**.
2. En "Desglose de pendientes", abre la pestaña **Hotel**: el primero de la lista es el que tiene más críticas vencidas.
3. Elige ese hotel en el filtro **Hotel**: "Requiere atención" lista sus críticas vencidas.

Para saltarte el paso 1: http://localhost:5173/?priority=CRITICAL

## Detalle de una NC

Desde la tabla "Requiere atención" del cuadro de mando, cada título abre su NC; también se llega con `http://localhost:5173/issues/{id}`.

- **Cabecera.** El título, el estado, la prioridad y, si está vencida, los días de retraso.
- **Datos.** La descripción, la sección, el responsable y las fechas de apertura, objetivo y cierre.
- **Historial.** Una línea de tiempo con cada cambio de estado: de cuál a cuál, cuándo, quién lo hizo y su comentario.
- **Hotel y auditoría de origen.** El hotel con su ciudad, y la auditoría con su puntuación, plantilla, fecha, auditor y estado.
- **Cambio de estado.** El botón junto a las etiquetas lleva al siguiente estado del ciclo: "Pasar a en curso" en una abierta, "Cerrar la NC" en una en curso y "Reabrir la NC" en una cerrada. Abre un diálogo con un comentario, opcional salvo al reabrir; al confirmar, la cabecera, los datos y el historial se actualizan, y el cambio queda en el historial con el usuario de la sesión.

"Volver al cuadro de mando" devuelve al cuadro con los mismos filtros con los que se salió. Un identificador que no es un número o una NC que no existe se indican con un mensaje en la propia página.

## Decisiones de diseño

Las del cuadro de mando están en su [apartado](#qué-muestra-y-por-qué).

- **Organización del front.** Cada carpeta de `frontend/src` tiene una responsabilidad:
  - `api/`: axios con el token en cada petición, y una función por endpoint;
  - `auth/`: ante un 401 de sesión caducada, borra la sesión y lleva al login;
  - `stores/`: la sesión, en Pinia;
  - `router/`: las rutas exigen sesión y, al entrar, vuelven a la página que se pidió;
  - `dashboard/`: la carga, los filtros y el formato del cuadro de mando;
  - `constants/labels.js`: el texto en español de cada valor de la API (`OPEN` → "Abierta"), así ningún enum llega a la pantalla;
  - `composables/`: la lógica con estado de las pantallas: `useAsyncData` (una carga con su estado, su error y su reintento, quedándose solo con la última respuesta), `useRouteFilters` (los filtros guardados en la URL, que limpia los que no son válidos), `useIssue` (carga una NC por su id: con un id no válido no llama a la API, y si la NC no existe no ofrece reintentar) y `useDashboard` (carga el cuadro de mando y lo recarga cuando cambian los filtros de la URL);
  - `components/`: las piezas con estado propio o con nombre en el dominio: los filtros (`DashboardFilters`), las cifras clave (`DashboardKpiCards`) y "Requiere atención" (`DashboardAttentionTable`) del cuadro de mando, el diálogo de cambio de estado (`IssueStatusDialog`) y la tarjeta de la auditoría (`IssueAuditCard`), que carga por su cuenta;
  - `views/` y `layouts/`: las pantallas y la cabecera. El cuadro de mando y el detalle de una NC solo componen: cada una toma sus datos de su composable (`useDashboard`, `useIssue`) y delega en sus componentes.
- **Pensado para escritorio, usable en el móvil.** El cuadro de mando se diseña para pantalla grande, pero todas las pantallas se usan desde 360 px de ancho sin scroll horizontal. Hay dos puntos de corte, 48rem y 64rem: en el móvil los filtros se pliegan y "Requiere atención" muestra menos columnas.
- **Design system.** Los colores salen del preset de PrimeVue (`theme/`), y los espaciados, radios, anchos y tipografías son tokens propios (`styles/tokens.css`). stylelint rechaza cualquier valor suelto, así que el aspecto se cambia en un único sitio.
- **Accesibilidad.** ESLint aplica las reglas de accesibilidad de Vue, y los e2e pasan axe (WCAG 2.1 AA) en cada pantalla, en escritorio y en móvil.
- **Fechas.** La API las da sin zona horaria, y el front las escribe tal como llegan. Una NC vencida es la que la API marca con `overdue`, para que el front y la API no discrepen.
- **Back.** Las reglas del cambio de estado viven en `IssueStatusService`, y las consultas de agregados en `IssueAggregatesService`, que filtra con el mismo código que el listado. Los dos se prueban con MockMvc a través de su endpoint, con la seguridad y la base de datos incluidas.
- **Tests.** Se prueba lo crítico, y cada nivel prueba lo suyo:
  - Vitest, la lógica y los componentes con datos simulados;
  - MockMvc, el back sobre H2 con las migraciones y el seed;
  - Playwright, los recorridos completos contra la API real.
- **Stack.** JavaScript y PrimeVue 4, como el material recibido.
- **Git.** Cada funcionalidad (login, cuadro de mando, detalle, cambio de estado, agregados y la organización del front en composables y componentes) se desarrolló en su propia rama y entró en `develop` con un commit de merge, así la historia muestra cada una como un bloque. Dentro de cada rama, cada commit es un paso completo con todos los tests pasando. Cada entrega pasa de `develop` a `main` por su rama `release/`, con su etiqueta: la primera, por `release/1.0.0` con `v1.0.0`.

## Tests y calidad

Todos los comandos se lanzan desde la raíz del repo.

### Backend

Necesita JDK 22. Sin JDK 22 en local, en Docker:

```bash
docker run --rm -v "$PWD/backend":/app -v ada-m2:/root/.m2 -w /app eclipse-temurin:22-jdk ./mvnw verify
```

### Frontend

Tests unitarios (Vitest + Vue Test Utils, entorno happy-dom):

```bash
npm --prefix frontend test
```

`npm --prefix frontend run test:watch` los relanza al guardar.

Cada test unitario vive junto al fichero que prueba, con el mismo nombre y el sufijo `.spec.js` (`src/stores/auth.js` → `src/stores/auth.spec.js`). Así, aunque el proyecto crezca, el test de un fichero se encuentra siempre a su lado y se mueve o se borra con él. Vitest recoge todo lo que case con `src/**/*.spec.js`.

Lint (ESLint 10 con las reglas recomendadas de Vue y de accesibilidad, y un máximo de líneas por bloque en cada `.vue`: 200 en la plantilla y 150 en el script y en los estilos; no admite ni errores ni avisos):

```bash
npm --prefix frontend run lint
```

Design system (stylelint): ningún color, espaciado, radio, borde, ancho, tipografía ni punto de corte suelto en `src` (`.css` y `.vue`):

```bash
npm --prefix frontend run lint:styles
```

Los colores salen del preset de PrimeVue (`src/theme/preset.js`, Aura con primario `sky`) como variables `--p-*`. El resto de valores son tokens propios `--app-*` en `src/styles/tokens.css`, que documenta también los dos únicos puntos de corte admitidos: `48rem` y `64rem`.

### Cobertura

Se mide sin umbral: sirve para ver qué queda sin probar, no para bloquear.

- Backend: el mismo comando de tests (`./mvnw verify`) deja el informe de JaCoCo en `backend/target/site/jacoco/index.html`.
- Frontend: `npm --prefix frontend run test:coverage` muestra el resumen en la terminal y deja el informe en `frontend/coverage/index.html`.

### Pruebas end-to-end (Playwright)

Recorren la app en Chromium contra la API real, en dos tamaños: escritorio y móvil (360 px de ancho). En cada página comprueban la accesibilidad con axe (WCAG 2.1 AA, sin fallos graves ni críticos) y que no haya scroll horizontal. axe se pasa cuando han terminado las animaciones, para no medir un aviso a medio aparecer.

1. Levanta la API (solo el servicio `api`, sin MySQL):

   ```bash
   docker compose --profile api up --build -d api
   ```

2. La primera vez, descarga Chromium. Se guarda dentro de `frontend/node_modules`, no en la caché global de Playwright:

   ```bash
   npm --prefix frontend run e2e:install
   ```

3. Lanza las pruebas (arrancan Vite solas):

   ```bash
   npm --prefix frontend run test:e2e
   ```

Usa siempre los scripts de npm y no `npx playwright test`: los scripts fijan `PLAYWRIGHT_BROWSERS_PATH=0`, que es lo que hace que Playwright busque Chromium en `node_modules`. Esa sintaxis es de shell POSIX; en Windows, lánzalos desde WSL o Git Bash. Si la API no responde, las pruebas paran con un mensaje que dice cómo levantarla.

### Integración continua

`.github/workflows/ci.yml` pasa los tests del backend (JDK 22) y los tests, el lint y el lint de estilos del frontend (Node 22) en cada push y pull request.

### Tests añadidos

En total: 39 tests en el back, 73 en el front y 14 e2e, que corren en escritorio y en móvil (la comprobación del scroll horizontal, solo en móvil).

**Backend** (`backend/src/test/java/com/preverisk/ada/issue/`). Los otros 32 tests del back, en `AuditControllerTest`, `AuthControllerTest`, `GlobalExceptionHandlerTest`, `HotelControllerTest`, `IssueControllerTest` e `IssueRepositoryTest`, venían con el material recibido.

| Fichero | Qué comprueba |
| --- | --- |
| `IssueStatusControllerTest` | El ciclo completo de estados con su historial y `closedAt`; la transición no válida, el mismo estado y reabrir sin comentario; una NC que no existe, un cuerpo sin `status`, sin token y con un token caducado |
| `IssueAggregatesControllerTest` | Que cada cifra y cada desglose de los agregados coinciden con el mismo cálculo hecho sobre las NC del seed, sin filtros, con filtros y sin ninguna NC |

**Frontend, unitarios** (`frontend/src`, cada uno junto al fichero que prueba)

| Fichero | Qué comprueba |
| --- | --- |
| `app.spec.js` | Que la app registra el manejador del 401 |
| `api/errors.spec.js` | El mensaje que se enseña según el error: sin conexión, códigos para el usuario y error interno |
| `api/http.spec.js` | El token en cada petición, y que solo el 401 de sesión caducada avisa (el del login no) |
| `api/issues.spec.js` | La carga del listado por páginas, con los filtros y los parámetros repetidos |
| `auth/unauthorized.spec.js` | Que un 401 de sesión caducada borra la sesión y lleva al login, volviendo luego a la misma página |
| `components/BreakdownTable.spec.js` | La tabla del desglose: una fila por grupo con su barra, y el mensaje sin datos |
| `components/DashboardAttentionTable.spec.js` | "Requiere atención": 10 filas por página, cada una con el enlace a su NC y el responsable |
| `components/DashboardFilters.spec.js` | Que si los hoteles no cargan, el filtro de hotel lo dice y queda desactivado |
| `components/DashboardKpiCards.spec.js` | Las cifras clave con su formato, y "—" cuando no hay datos |
| `components/IssueAuditCard.spec.js` | Que si la auditoría no carga, la tarjeta enseña la plantilla y lo dice |
| `composables/useAsyncData.spec.js` | Que, con varias cargas en marcha, solo se queda la última respuesta |
| `composables/useRouteFilters.spec.js` | Que una URL con filtros no válidos se limpia y avisa una sola vez, y que cambiar un filtro cambia la URL |
| `dashboard/filters.spec.js` | Que los filtros de la URL solo dejan pasar valores válidos, de ida y de vuelta |
| `dashboard/format.spec.js` | Números, porcentajes, plurales y fechas en español |
| `dashboard/loadDashboard.spec.js` | Cómo se combinan los agregados y las vencidas en lo que pinta el cuadro de mando, y la fecha local |
| `layouts/AppLayout.spec.js` | Que cerrar sesión la borra y lleva al login |
| `layouts/initials.spec.js` | Las iniciales de la cabecera en el móvil |
| `router/redirect.spec.js` | Que la vuelta tras el login solo acepta rutas internas |
| `router/router.spec.js` | Las rutas protegidas y el aviso de sesión caducada |
| `stores/auth.spec.js` | La sesión: cómo se guarda, se recupera y se descarta cuando caduca |
| `views/DashboardView.spec.js` | El cuadro de mando: carga, errores con reintento y que los filtros de la URL mandan en la carga |
| `views/IssueDetailView.spec.js` | El detalle: datos e historial, errores, y que tras cambiar el estado se pinta la respuesta sin volver a pedir la auditoría |
| `views/LoginView.spec.js` | El login: envío, validación, errores accesibles, vuelta a la página pedida y aviso de sesión caducada |

**End-to-end** (`frontend/e2e`)

| Fichero | Qué comprueba |
| --- | --- |
| `login.e2e.js` | Entrar, recargar sin perder la sesión, cerrar sesión, sesión caducada y credenciales incorrectas |
| `dashboard.e2e.js` | Las cifras del cuadro de mando frente a la API, sin enums crudos, la tabla en el móvil, el desglose, la pregunta de ejemplo, el paso al detalle y el cambio de estado completo |
| `guards.e2e.js` | Que las comprobaciones de scroll horizontal y de accesibilidad detectan un fallo de verdad |

## Usuarios demo

Contraseña de todos: `password`

| Usuario | Nombre | Rol |
| --- | --- | --- |
| `idoia.cebrian` | Idoia Cebrián | AUDITOR |
| `eneko.irigoyen` | Eneko Irigoyen | GESTOR |
| `aranzazu.pellicer` | Aránzazu Pellicer | ADMIN |

```http
POST /api/auth/login
Content-Type: application/json

{"username":"idoia.cebrian","password":"password"}
```

## Qué mejoraría con más tiempo

- **Evolución mensual en el cuadro de mando.** NC abiertas y cerradas por mes, como un desglose más del endpoint de agregados, agrupando por mes, y un gráfico de barras.
- **Vista por persona.** Pulsar un responsable en el desglose y ver sus NC con el retraso de cada una. Haría falta un filtro `responsable` en `GET /api/issues`, añadido como los demás filtros, y la vista en el front.
- **Storybook.** Ver cada componente aislado (las cifras, la tabla de "Requiere atención", el diálogo de cambio de estado…) en todos sus estados, con la comprobación de accesibilidad.
- **Los e2e en la integración continua.** Un job más en `ci.yml` que levante la API con `docker compose`, espere a que responda, instale Chromium y lance las pruebas.

## API ya implementada

| Método | Ruta |
| --- | --- |
| `POST` | `/api/auth/login` |
| `GET` | `/api/issues` (`page`, `size`, `sort`, `status`, `priority`, `hotelId`, `section`, `overdue`, `from`, `to`, `q`) |
| `GET` | `/api/issues/aggregates` (`priority`, `hotelId`, `section`, `from`, `to`): ver [Agregados (API)](#agregados-api) |
| `GET` | `/api/issues/{id}` |
| `PATCH` | `/api/issues/{id}/status`: ver [Cambio de estado (API)](#cambio-de-estado-api) |
| `GET` | `/api/hotels` |
| `GET` | `/api/audits` |

Todos los endpoints están documentados en Swagger: http://localhost:8080/swagger-ui.html.

## Cambio de estado (API)

`PATCH /api/issues/{id}/status`, con el token en `Authorization: Bearer <token>`:

```json
{ "status": "IN_PROGRESS", "comentario": "Se asigna a mantenimiento" }
```

- **Transiciones.** Abierta → en curso → cerrada, y cerrada → abierta. Para reabrir hace falta un comentario; en las demás es opcional. Tiene 1000 caracteres como mucho.
- **`closedAt`.** Se rellena al cerrar y vuelve a vacío al reabrir.
- **Historial.** Cada cambio añade una fila con el estado de origen y el de destino, el usuario del token, la hora y el comentario.
- **Respuesta.** 200 con la NC actualizada, igual que `GET /api/issues/{id}`.
- **Errores**, con el formato de error de la API (`status`, `code` y `message`):

| HTTP | `code` | Cuándo |
| --- | --- | --- |
| 400 | `VALIDATION_ERROR` | Falta `status` o el comentario pasa de 1000 caracteres |
| 400 | `COMMENT_REQUIRED` | Se reabre sin comentario |
| 401 | `UNAUTHORIZED` | Sin token o con el token caducado |
| 404 | `RESOURCE_NOT_FOUND` | La NC no existe |
| 409 | `INVALID_TRANSITION` | El cambio no sigue el ciclo, por ejemplo de abierta a cerrada |
| 409 | `STATUS_UNCHANGED` | La NC ya está en ese estado |

Está documentado en Swagger: http://localhost:8080/swagger-ui.html.

## Agregados (API)

`GET /api/issues/aggregates`, con el token en `Authorization: Bearer <token>`. Devuelve, calculado en la base de datos con `COUNT`, `SUM` y `AVG` agrupados, lo que muestra el cuadro de mando.

- **Filtros**, todos opcionales y con el mismo significado que en `GET /api/issues`: `priority`, `hotelId`, `section`, y `from` y `to` (`yyyy-MM-dd`, sobre la fecha de apertura, ambos incluidos).
- **`referenceDate`**: la fecha del servidor con la que se calcula.
- **`kpis`**:

| Campo | Qué cuenta |
| --- | --- |
| `pending`, `open`, `inProgress` | Pendientes (abiertas y en curso), abiertas y en curso |
| `overdue` | Pendientes con la fecha objetivo anterior a hoy |
| `criticalOrHighPending` | Pendientes de prioridad crítica o alta |
| `dueSoon` | Pendientes con la fecha objetivo entre hoy y dentro de 6 días |
| `closed` | Cerradas |
| `closedOnTimeRate` | Parte de las cerradas el mismo día de su fecha objetivo o antes, de 0 a 1 (`null` sin cerradas) |
| `avgDaysToClose` | Días medios entre la apertura y el cierre de las cerradas, con decimales (`null` sin cerradas) |

- **Desgloses**: `byResponsable`, `bySection`, `byHotel` (con `hotelId` y `hotelNombre`) y `byPriority`. Cada fila trae `total` (pendientes) y `overdue` (vencidas), y solo aparecen los grupos con alguna pendiente.

```json
{
  "referenceDate": "2026-11-29",
  "kpis": { "pending": 145, "open": 80, "inProgress": 65, "overdue": 68, "criticalOrHighPending": 65,
            "dueSoon": 13, "closed": 255, "closedOnTimeRate": 0.745, "avgDaysToClose": 14.38 },
  "byResponsable": [{ "responsable": "Ainara Torralba", "total": 12, "overdue": 10 }],
  "bySection": [{ "seccion": "COCINA", "total": 13, "overdue": 8 }],
  "byHotel": [{ "hotelId": 4, "hotelNombre": "Hotel Yeso y Jaramago", "total": 22, "overdue": 10 }],
  "byPriority": [{ "prioridad": "CRITICAL", "total": 23, "overdue": 9 }]
}
```

Un filtro con un valor no válido da 400 `BAD_REQUEST`, y sin token, 401 `UNAUTHORIZED`.
