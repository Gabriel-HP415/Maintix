# Maintix — Enterprise CMMS

**Đồ án tốt nghiệp — Hệ thống Quản lý Bảo trì Thiết bị (CMMS)**

A production-ready, container-first CMMS platform built around Spring Boot 3.5 + React 19.

---

## ✨ Features

- 14 fully wired React 19 pages (Kanban, calendar, timeline, dashboards, …)
- 41 REST endpoints behind Spring Security with JWT + refresh-cookie auth
- WebSocket STOMP channel for live work-order updates
- PostgreSQL 16 schema managed by Flyway migrations
- Redis-backed cache + session store
- MinIO (S3-compatible) for file uploads
- Swagger UI at `/swagger-ui.html`
- Health + liveness/readiness probes on every service

---

## 📋 Stack

| Layer       | Tech                                                       |
|-------------|------------------------------------------------------------|
| Frontend    | React 19 · TypeScript · Vite · TailwindCSS · TanStack Query |
| Backend     | Spring Boot 3.5 · Java 21 · Maven                          |
| Database    | PostgreSQL 16                                              |
| Auth        | JWT Access + Refresh-Cookie                               |
| Cache       | Redis 7                                                    |
| Storage     | MinIO (S3-compatible)                                      |
| Realtime    | WebSocket / STOMP                                          |
| Docs        | springdoc-openapi → Swagger UI                            |
| Web server  | Nginx 1.27 (SPA + reverse-proxy + security headers)        |
| Operations  | Docker + Docker Compose                                    |

---

## 🚀 One-command deploy

```bash
# 1. Clone & enter
git clone <repo> Maintix && cd Maintix

# 2. Generate your local .env with random secrets (one-time, per developer)
bash scripts/setup-dev.sh     # macOS / Linux / WSL
# or
pwsh scripts/setup-dev.ps1    # Windows PowerShell

# 3. Bring up the entire stack
docker compose up -d --build
```

That's it. After ~90 seconds:

| Service       | URL                                              |
|---------------|--------------------------------------------------|
| **Web app**   | <http://localhost:5173>                          |
| **API**       | <http://localhost:8080/api>                      |
| **Swagger**   | <http://localhost:8080/swagger-ui.html>          |
| **Health**    | <http://localhost:8080/api/health>               |
| **MinIO UI**  | <http://localhost:9001>                          |
| **pgAdmin**   | <http://localhost:5050> *(with `--profile tools`)* |

**Default accounts** (seeded on first boot):

| Role       | Email                 | Password     |
|------------|-----------------------|--------------|
| Admin      | admin@maintix.io      | Admin@123    |
| Manager    | manager@maintix.io    | Manager@123  |
| Technician | tech@maintix.io       | Tech@123     |

---

## 🐳 Docker commands

```bash
# Start everything (auto-builds images if needed)
docker compose up -d --build

# Tail logs for a service
docker compose logs -f backend
docker compose logs -f frontend

# List services + health status
docker compose ps

# Stop everything
docker compose down

# Wipe everything including data volumes
docker compose down -v

# Rebuild only one service
docker compose build backend && docker compose up -d backend

# Start optional tooling (pgAdmin)
docker compose --profile tools up -d pgadmin

# Exec a shell in a container
docker compose exec backend sh
docker compose exec postgres psql -U maintix -d maintix

# Tail healthcheck output
docker inspect --format='{{.State.Health.Status}}' maintix-backend
```

### Image layout

| Image                | Source               | Base                       |
|----------------------|----------------------|----------------------------|
| `maintix-backend`    | `./backend`          | `eclipse-temurin:21-jre-alpine` |
| `maintix-frontend`   | `./frontend/app`     | `nginx:1.27-alpine`        |
| `postgres:16-alpine` | upstream             |                            |
| `redis:7-alpine`     | upstream             |                            |
| `minio/minio:*`      | upstream             |                            |
| `dpage/pgadmin4:8`   | upstream             | *(tools profile only)*     |

---

## 🛠 Build commands

### Backend (jar, outside Docker)

```bash
cd backend
mvn -B -ntp package          # produces target/maintix-backend.jar
java -jar target/maintix-backend.jar --spring.profiles.active=dev
```

### Frontend (static bundle, outside Docker)

```bash
cd frontend/app
npm ci
npm run build                # produces dist/
npm run preview              # serve dist/ on :5173
```

### Docker images

```bash
docker compose build          # build everything
docker compose build backend  # build only the backend
docker compose build frontend
```

---

## 🌍 Deployment guide

### Recommended topology

```
                    ┌──────────────────────┐
                    │  Reverse proxy / LB  │   (Nginx, Cloudflare, AWS ALB …)
                    │  HTTPS termination   │
                    └──────────┬───────────┘
                               │
              ┌────────────────┴────────────────┐
              ▼                                 ▼
   ┌────────────────────┐            ┌────────────────────┐
   │  frontend (nginx)  │            │  backend (Spring)  │
   │  :80 in container  │            │  :8080 in container│
   │  serves SPA + API  │            │  API + WS + Docs   │
   │  reverse-proxy     │            │                    │
   └──────────┬─────────┘            └─────────┬──────────┘
              │                                │
              └───────────────┬────────────────┘
                              ▼
        ┌───────────┬───────────────┬───────────┐
        ▼           ▼               ▼           ▼
   postgres       redis           minio      pgAdmin
```

### Production checklist

Before shipping to a public environment:

1. **Secrets** — replace every value in `.env`:
   ```bash
   cp .env.example .env
   sed -i '' 's/^JWT_SECRET=.*/JWT_SECRET='"$(openssl rand -base64 48)"'/' .env
   sed -i '' 's/^POSTGRES_PASSWORD=.*/POSTGRES_PASSWORD='"$(openssl rand -base64 24)"'/' .env
   sed -i '' 's/^MINIO_ROOT_PASSWORD=.*/MINIO_ROOT_PASSWORD='"$(openssl rand -base64 24)"'/' .env
   ```
2. **CORS** — set `CORS_ALLOWED_ORIGINS` to your real frontend URL.
3. **HTTPS** — terminate TLS at the reverse proxy; the bundled nginx listens on HTTP only.
4. **Backups** — schedule `pg_dump` of the `pgdata` volume + MinIO `mc mirror`.
5. **Logging** — logs are JSON-on-stdout (Docker default). Ship to Loki/ELK/CloudWatch.
6. **Scaling** — start with a single instance of each service; both backend & frontend are stateless and horizontal-scale cleanly. Run `docker compose up -d --scale backend=3` behind a load balancer.
7. **Updates** — `git pull && docker compose pull && docker compose up -d --build`.

### Resource sizing

| Service  | CPU  | Memory | Notes                                  |
|----------|------|--------|----------------------------------------|
| backend  | 0.5+ | 768 MB | `-XX:MaxRAMPercentage=75.0`            |
| frontend | 0.1  | 64 MB  | nginx only, static assets              |
| postgres | 0.5  | 512 MB | tune for dataset                       |
| redis    | 0.2  | 256 MB | `--maxmemory 256mb` already capped     |
| minio    | 0.3  | 512 MB | scales with object count               |

### Kubernetes (optional)

The Dockerfiles produce images compatible with any orchestrator. A minimal k8s rollout is one Deployment per service + ClusterIP services + an Ingress fronting `frontend`.

---

## ⚙️ Configuration

All runtime config is driven by environment variables (see [`.env.example`](.env.example)).

| Variable                  | Default                       | Purpose                                |
|---------------------------|-------------------------------|----------------------------------------|
| `SPRING_PROFILES_ACTIVE`  | `prod`                        | Spring profile (prod/dev)              |
| `POSTGRES_DB/USER/PASS`   | `maintix` / `maintix` / `…123`| Database credentials                   |
| `POSTGRES_HOST_PORT`      | `5432`                        | Host port for Postgres                 |
| `REDIS_HOST_PORT`         | `6379`                        | Host port for Redis                    |
| `MINIO_ROOT_USER/PASS`    | `maintix` / `maintix123`      | MinIO root credentials                 |
| `MINIO_BUCKET`            | `maintix-files`               | Bucket auto-created by `minio-init`    |
| `MINIO_API_HOST_PORT`     | `9000`                        | MinIO API port                         |
| `MINIO_CONSOLE_HOST_PORT` | `9001`                        | MinIO web console                      |
| `JWT_SECRET`              | dev placeholder               | **MUST** be ≥ 32 bytes                 |
| `JWT_ACCESS_TTL_MIN`      | `15`                          | Access-token lifetime                  |
| `JWT_REFRESH_TTL_DAYS`    | `14`                          | Refresh-cookie lifetime                |
| `CORS_ALLOWED_ORIGINS`    | localhost only                | Comma-separated origin list            |
| `FRONTEND_HOST_PORT`      | `5173`                        | SPA host port                          |
| `BACKEND_HOST_PORT`       | `8080`                        | API host port                          |
| `VITE_API_BASE_URL`       | `/api`                        | Baked into SPA at build time           |
| `PGADMIN_*`               | dev defaults                  | pgAdmin (tools profile)                |
| `JAVA_TOOL_OPTIONS`       | `-XX:MaxRAMPercentage=75.0`   | JVM flags                              |

### CORS

Configured server-side via [`CorsConfig`](backend/src/main/java/com/maintix/config/CorsConfig.java):

- `CORS_ALLOWED_ORIGINS` → comma-split, applied via `setAllowedOriginPatterns` (works with credentials).
- Methods: `GET, POST, PUT, PATCH, DELETE, OPTIONS`.
- Headers: `*` request, `Authorization, X-Total-Count` exposed.
- `Allow-Credentials: true`, preflight cache 1h.

### Profiles

- `default` / `prod` — INFO logs, JSON-friendly patterns, security headers on.
- `dev` — DEBUG SQL + Spring Security logs.

### Logging

- All services log JSON-friendly lines to stdout.
- Container logs are capped at 10 MB × 3 files (`max-size`, `max-file`).
- Production profile suppresses SQL bind variables.

### Swagger

- `/v3/api-docs` — OpenAPI 3 JSON.
- `/swagger-ui.html` — interactive UI.
- Bearer-JWT security scheme advertised in the spec.

### Compression

- Backend: `server.compression.*` enabled for JSON/HTML/JS/CSS/SVG.
- Frontend nginx: gzip level 6 on the standard MIME list (see `nginx-gzip.conf`).

### Caching

- 1-year `Cache-Control: immutable` on hashed static assets.
- `no-cache` on `index.html` (SPA hot-reload correctness).
- Redis caches JPA entities (10-minute TTL) and HTTP sessions.

### Security headers

Set by both Spring Security **and** the bundled nginx:

- `X-Content-Type-Options: nosniff`
- `X-Frame-Options: DENY`
- `Referrer-Policy: strict-origin-when-cross-origin`
- `Permissions-Policy` minimal
- `Strict-Transport-Security` (HSTS) — Spring sends it; nginx stays ready if you enable HTTPS at the proxy.
- `Content-Security-Policy` strict, in `nginx-security-headers.conf`.
- All containers run as **non-root** and have `no-new-privileges`.

---

## 🗄 Data

Flyway runs `V1__init.sql` and `V2__production_enhancements.sql` on first boot. On a clean database, [`DataSeeder`](backend/src/main/java/com/maintix/seed/) populates:

| Table             | Rows |
|-------------------|------|
| departments       | 7    |
| users             | 4    |
| equipment         | 48   |
| inventory_parts   | 12   |
| pm_schedules      | 20   |
| work_orders       | 30   |

Seeding runs **once** when `userRepo.count() == 0`. Drop the `pgdata` volume to re-seed.

---

## 🩺 Health & operations

- `GET /api/health` — liveness JSON.
- `GET /actuator/health` — Spring Boot Actuator (DB + Redis health indicators).
- Docker healthchecks on every container; `docker compose ps` reports `healthy`.
- Logs are viewable per-service via `docker compose logs -f`.

---

## 🧯 Troubleshooting

| Symptom                                  | Fix                                                                                          |
|------------------------------------------|----------------------------------------------------------------------------------------------|
| `pg_isready` keeps retrying              | Postgres didn't initialise yet; wait, or `docker compose down -v` and retry.                 |
| Backend exits with `BeanCreationException`| Usually a bad `JWT_SECRET` (must be 32+ bytes) or unreachable Postgres.                      |
| `localhost:8080` returns 404            | Expected — root has no controller; use `/api/health` or proxy through nginx at `:5173`.      |
| CORS error in browser                    | Add your origin to `CORS_ALLOWED_ORIGINS`, restart `backend`.                                |
| Want to reset data                       | `docker compose down -v && docker compose up -d --build` (wipes volumes).                    |
| Port already in use                      | Change `*_HOST_PORT` values in `.env`.                                                       |
| Out of memory                            | Backend has a 1 GB limit; raise `deploy.resources.limits.memory` in `docker-compose.yml`.    |

---

## 🗂 Project layout

```
Maintix/
├── backend/
│   ├── Dockerfile
│   ├── pom.xml
│   └── src/main/
│       ├── java/com/maintix/
│       │   ├── MaintixApplication.java
│       │   ├── auth/                # AuthController, JWT logic
│       │   ├── common/              # HealthController, RootController
│       │   ├── config/              # Security, CORS, OpenAPI, properties
│       │   ├── department/
│       │   ├── equipment/
│       │   ├── inventory/
│       │   ├── notification/
│       │   ├── pm/
│       │   ├── realtime/            # WebSocketConfig, RealtimeNotifier
│       │   ├── report/
│       │   ├── security/            # JwtService, JwtAuthFilter
│       │   ├── seed/                # DataSeeder
│       │   ├── storage/             # MinIO client
│       │   ├── user/
│       │   └── workorder/
│       └── resources/
│           ├── application.yml      # default profile
│           ├── application-prod.yml # prod profile
│           └── db/migration/        # Flyway scripts
├── frontend/app/
│   ├── Dockerfile
│   ├── nginx.conf                   # reverse-proxy + SPA fallback
│   ├── nginx-security-headers.conf
│   ├── nginx-gzip.conf
│   ├── package.json
│   ├── tsconfig.json
│   ├── vite.config.ts
│   └── src/
├── scripts/
│   ├── setup-dev.sh                  # bootstrap .env with random secrets (bash)
│   ├── setup-dev.ps1                 # PowerShell equivalent for Windows
│   └── init-env.sh                   # copy .env.example → .env (no randomisation)
├── docker-compose.yml               # 5 services + pgAdmin profile
├── .env.example                     # committed template — NO secrets
├── .gitignore                       # excludes .env and other secrets
└── README.md
```

---

## 🔐 Secrets & `.env` management (team workflow)

This repo **never** contains a real `.env`. Each developer generates their own with random secrets on first checkout.

### What is committed vs not committed

| File | In Git? | Notes |
|------|:-------:|-------|
| `.env.example`  | ✅ committed | Template with **safe dev defaults**. New devs copy this. |
| `.env`          | ❌ ignored | Real secrets — generated locally, never pushed. |
| `.env.*`        | ❌ ignored | All `.env.<anything>` files except `.env.example`. |
| `docker-compose.override.yml` | ❌ ignored | Personal compose overrides stay local. |
| `backend/target/`, `frontend/app/dist/`, `node_modules/` | ❌ ignored | Build artefacts. |

The relevant `.gitignore` rules:

```gitignore
.env
.env.*
!.env.example
```

> The `!` line **re-includes** `.env.example` so it stays in the repo even though all other `.env*` files are ignored.

### Onboarding a new team member

```bash
git clone <repo> && cd Maintix
bash scripts/setup-dev.sh     # macOS / Linux / WSL
# or on Windows:
pwsh scripts/setup-dev.ps1
docker compose up -d --build
```

`setup-dev` does three things:
1. Copies `.env.example` → `.env`.
2. Replaces the four sensitive values with **cryptographically random base64** strings:
   - `JWT_SECRET`
   - `POSTGRES_PASSWORD`
   - `MINIO_ROOT_PASSWORD`
   - `PGADMIN_DEFAULT_PASSWORD`
3. Leaves everything else (ports, CORS, profile, mail) as the safe dev defaults.

The result: every developer has their own isolated database credentials. Two teammates can't accidentally talk to each other's database if they share a host.

### Changing shared dev defaults

If you want to change a **non-secret** value (port, CORS origin, profile) for everyone:
1. Edit `.env.example`.
2. Commit and push.
3. Teammates pull, then re-run `bash scripts/setup-dev.sh` after deleting their local `.env`.

If you want to rotate a **secret** (someone leaked it, demo day, etc.):
1. Tell everyone to regenerate: `rm .env && bash scripts/setup-dev.sh && docker compose down -v && docker compose up -d --build`.
2. The `-v` flag drops the old data volumes so the new DB password takes effect.

### Production / shared environments

Use a real secret store, not a committed file. Pick one of:

- **Docker Swarm / Kubernetes secrets** — `docker swarm` reads `JWT_SECRET` from the secret store, not from `.env`.
- **HashiCorp Vault** — sidecar or init-container pulls secrets at startup.
- **Cloud provider SSM** — AWS SSM Parameter Store, GCP Secret Manager, Azure Key Vault.
- **GitHub Actions secrets** — for CI/CD.

Never paste real production secrets into `.env.example`, README, issues, or Slack.

### What if someone accidentally committed a `.env`?

1. **Rotate every secret immediately** — assume they're compromised.
2. Remove from history:
   ```bash
   git rm --cached .env
   git commit -m "Remove accidentally committed .env"
   # Optional: scrub history with `git filter-repo` (rewrites every commit)
   ```
3. Force-push is destructive — only do it if the secret is still in older commits.
4. Push the new commits.

---

## 📝 License

Proprietary — internal graduation project.