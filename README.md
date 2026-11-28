# Prueba técnica ADA: gestión de NC

Mini-plataforma de no conformidades (NC) de auditorías hoteleras. Material de prueba técnica para un perfil front (Vue 3). El back (Spring Boot) es plus opcional.

Contexto, alcance, tiempos y criterios de entrega: [ENUNCIADO.md](./ENUNCIADO.md).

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

### Frontend (esqueleto)

Node 20+. Es un punto de partida: login vacío con un TODO.

```bash
cd frontend
npm install
npm run dev
```

http://localhost:5173 — Vite proxifica `/api` hacia `:8080`. CORS también admite el origen `http://localhost:5173` si el cliente llama a `http://localhost:8080` (ver `frontend/.env.example`).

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

## API ya implementada

| Método | Ruta |
| --- | --- |
| `POST` | `/api/auth/login` |
| `GET` | `/api/issues` (`page`, `size`, `sort`, `status`, `priority`, `hotelId`, `section`, `overdue`, `from`, `to`, `q`) |
| `GET` | `/api/issues/{id}` |
| `GET` | `/api/hotels` |
| `GET` | `/api/audits` |

Plus opcional (ver enunciado): un endpoint de agregados para el cuadro de mando y `PATCH /api/issues/{id}/status`. El front se puede completar entero con la API ya implementada.
