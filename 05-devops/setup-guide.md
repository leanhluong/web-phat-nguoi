# Hướng Dẫn Setup Môi Trường Development

## Mục lục

1. [Prerequisites](#1-prerequisites)
2. [Setup Frontend (Next.js)](#2-setup-frontend-nextjs)
3. [Setup Backend (.NET 8)](#3-setup-backend-net-8)
4. [Docker Compose (Local Dev)](#4-docker-compose-local-dev)
5. [Common Issues & Fixes](#5-common-issues--fixes)

---

## 1. Prerequisites

### Phần mềm bắt buộc

| Công cụ | Phiên bản | Link tải |
|---------|-----------|----------|
| Node.js | 20 LTS trở lên | https://nodejs.org |
| pnpm | 8+ (khuyến nghị) hoặc npm 10+ | `npm i -g pnpm` |
| .NET SDK | 8.0 | https://dotnet.microsoft.com/download |
| Docker Desktop | Latest | https://www.docker.com/products/docker-desktop |
| Git | 2.40+ | https://git-scm.com |

### Kiểm tra phiên bản

```bash
node -v        # v20.x.x
pnpm -v        # 8.x.x
dotnet --version  # 8.0.x
docker -v      # Docker version 24.x.x
git --version  # git version 2.4x.x
```

### VS Code Extensions khuyến nghị

Tạo file `.vscode/extensions.json` tại root repo:

```json
{
  "recommendations": [
    "dbaeumer.vscode-eslint",
    "esbenp.prettier-vscode",
    "bradlc.vscode-tailwindcss",
    "ms-dotnettools.csharp",
    "ms-dotnettools.csdevkit",
    "ms-azuretools.vscode-docker",
    "eamodio.gitlens",
    "usernamehw.errorlens",
    "streetsidesoftware.code-spell-checker",
    "PKief.material-icon-theme",
    "GitHub.copilot"
  ]
}
```

---

## 2. Setup Frontend (Next.js)

### Clone & cài dependencies

```bash
# Clone repo (nếu monorepo thì cd vào folder frontend)
git clone https://github.com/your-org/wed-phat-nguoi.git
cd wed-phat-nguoi/frontend

# Cài dependencies
pnpm install
```

### Cấu hình biến môi trường

Tạo file `.env.local` tại thư mục `frontend/`:

```env
# ==============================================
# APP CONFIG
# ==============================================
NEXT_PUBLIC_APP_URL=http://localhost:3000
NEXT_PUBLIC_APP_NAME=Tra Cứu Phạt Nguội

# ==============================================
# BACKEND API
# ==============================================
NEXT_PUBLIC_API_URL=http://localhost:5000/api
# Internal server-side call (Next.js server component)
API_INTERNAL_URL=http://localhost:5000/api

# ==============================================
# ANALYTICS
# ==============================================
NEXT_PUBLIC_GA_MEASUREMENT_ID=G-XXXXXXXXXX
NEXT_PUBLIC_SENTRY_DSN=https://xxx@sentry.io/xxx

# ==============================================
# AFFILIATE / ADS
# ==============================================
NEXT_PUBLIC_ADSENSE_CLIENT_ID=ca-pub-xxxxxxxxx

# ==============================================
# FEATURE FLAGS (tuỳ chọn)
# ==============================================
NEXT_PUBLIC_ENABLE_SUBSCRIPTION=false
NEXT_PUBLIC_ENABLE_AFFILIATE=true
```

> **Lưu ý:** Không commit file `.env.local` lên Git. File này đã được liệt kê trong `.gitignore`.

### Lệnh thường dùng

```bash
# Chạy development server (http://localhost:3000)
pnpm dev

# Build production
pnpm build

# Chạy production build local
pnpm start

# Lint & format
pnpm lint
pnpm lint:fix

# Unit test
pnpm test

# Test với coverage
pnpm test:coverage

# Type check
pnpm typecheck
```

### Cấu trúc thư mục frontend

```
frontend/
├── src/
│   ├── app/           # Next.js 14 App Router
│   ├── components/    # Shared UI components
│   ├── lib/           # Utilities, API clients
│   ├── hooks/         # Custom React hooks
│   └── types/         # TypeScript types
├── public/
├── .env.local         # Biến môi trường local (không commit)
├── .env.example       # Template biến môi trường (commit lên Git)
└── next.config.js
```

---

## 3. Setup Backend (.NET 8)

### Clone & restore packages

```bash
cd wed-phat-nguoi/backend

# Restore NuGet packages
dotnet restore

# Build
dotnet build
```

### Cấu hình `appsettings.Development.json`

Tạo file `src/PhatNguoi.Api/appsettings.Development.json`:

```json
{
  "Logging": {
    "LogLevel": {
      "Default": "Information",
      "Microsoft.AspNetCore": "Warning",
      "Microsoft.EntityFrameworkCore.Database.Command": "Information"
    }
  },
  "ConnectionStrings": {
    "DefaultConnection": "Host=localhost;Port=5432;Database=phatnguoi_dev;Username=postgres;Password=postgres123"
  },
  "Redis": {
    "ConnectionString": "localhost:6379",
    "InstanceName": "phatnguoi:"
  },
  "Jwt": {
    "SecretKey": "dev-secret-key-change-in-production-min-32-chars",
    "Issuer": "phatnguoi-api",
    "Audience": "phatnguoi-client",
    "ExpiryMinutes": 60
  },
  "ExternalApis": {
    "CanhSatGiaoThong": {
      "BaseUrl": "https://api.example.gov.vn",
      "ApiKey": "dev-api-key"
    }
  },
  "Sentry": {
    "Dsn": ""
  },
  "AllowedOrigins": [
    "http://localhost:3000"
  ]
}
```

> **Lưu ý:** File `appsettings.Development.json` đã có trong `.gitignore`. Dùng `appsettings.Development.example.json` làm template khi commit.

### Lệnh thường dùng

```bash
# Chạy API (http://localhost:5000)
dotnet run --project src/PhatNguoi.Api

# Chạy với hot reload
dotnet watch --project src/PhatNguoi.Api

# Chạy tests
dotnet test

# Chạy test với coverage
dotnet test --collect:"XPlat Code Coverage"
```

### Database Migrations (Entity Framework Core)

```bash
# Cài EF CLI (1 lần duy nhất)
dotnet tool install --global dotnet-ef

# Tạo migration mới
dotnet ef migrations add <TenMigration> \
  --project src/PhatNguoi.Infrastructure \
  --startup-project src/PhatNguoi.Api

# Ví dụ
dotnet ef migrations add AddViolationTable \
  --project src/PhatNguoi.Infrastructure \
  --startup-project src/PhatNguoi.Api

# Apply migration lên database
dotnet ef database update \
  --project src/PhatNguoi.Infrastructure \
  --startup-project src/PhatNguoi.Api

# Rollback 1 migration
dotnet ef database update <TenMigrationTruoc> \
  --project src/PhatNguoi.Infrastructure \
  --startup-project src/PhatNguoi.Api

# Xem danh sách migrations
dotnet ef migrations list \
  --project src/PhatNguoi.Infrastructure \
  --startup-project src/PhatNguoi.Api

# Xoá migration chưa apply (chỉ dùng khi chưa push lên DB)
dotnet ef migrations remove \
  --project src/PhatNguoi.Infrastructure \
  --startup-project src/PhatNguoi.Api
```

---

## 4. Docker Compose (Local Dev)

Tạo file `docker-compose.dev.yml` tại root của dự án:

```yaml
version: '3.9'

services:
  postgres:
    image: postgres:16-alpine
    container_name: phatnguoi_postgres
    restart: unless-stopped
    environment:
      POSTGRES_USER: postgres
      POSTGRES_PASSWORD: postgres123
      POSTGRES_DB: phatnguoi_dev
    ports:
      - "5432:5432"
    volumes:
      - postgres_data:/var/lib/postgresql/data
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U postgres"]
      interval: 10s
      timeout: 5s
      retries: 5

  redis:
    image: redis:7-alpine
    container_name: phatnguoi_redis
    restart: unless-stopped
    ports:
      - "6379:6379"
    volumes:
      - redis_data:/data
    command: redis-server --appendonly yes
    healthcheck:
      test: ["CMD", "redis-cli", "ping"]
      interval: 10s
      timeout: 5s
      retries: 5

  # Tuỳ chọn: pgAdmin để quản lý DB qua UI
  pgadmin:
    image: dpage/pgadmin4:latest
    container_name: phatnguoi_pgadmin
    restart: unless-stopped
    environment:
      PGADMIN_DEFAULT_EMAIL: admin@local.dev
      PGADMIN_DEFAULT_PASSWORD: admin123
    ports:
      - "5050:80"
    depends_on:
      - postgres
    profiles:
      - tools  # Chỉ khởi động khi dùng profile "tools"

volumes:
  postgres_data:
  redis_data:
```

### Lệnh Docker thường dùng

```bash
# Khởi động PostgreSQL + Redis
docker compose -f docker-compose.dev.yml up -d

# Khởi động thêm pgAdmin
docker compose -f docker-compose.dev.yml --profile tools up -d

# Xem logs
docker compose -f docker-compose.dev.yml logs -f

# Dừng containers (giữ data)
docker compose -f docker-compose.dev.yml stop

# Dừng và xoá containers (giữ volumes)
docker compose -f docker-compose.dev.yml down

# Xoá luôn volumes (reset toàn bộ data)
docker compose -f docker-compose.dev.yml down -v

# Kiểm tra trạng thái
docker compose -f docker-compose.dev.yml ps
```

### Kết nối từ host machine

| Service | Host | Port | Credentials |
|---------|------|------|-------------|
| PostgreSQL | localhost | 5432 | postgres / postgres123 |
| Redis | localhost | 6379 | (không cần auth) |
| pgAdmin | localhost | 5050 | admin@local.dev / admin123 |

---

## 5. Common Issues & Fixes

### Port đã bị chiếm

```bash
# Windows: tìm process đang dùng port 5432
netstat -ano | findstr :5432
# Kill process (thay PID)
taskkill /F /PID <PID>

# Linux/Mac
lsof -ti:5432 | xargs kill -9
lsof -ti:6379 | xargs kill -9
lsof -ti:5000 | xargs kill -9
```

### CORS errors khi gọi API từ Next.js

Kiểm tra `appsettings.Development.json`, đảm bảo `AllowedOrigins` chứa đúng URL của frontend:

```json
"AllowedOrigins": [
  "http://localhost:3000"
]
```

Nếu dùng HTTPS local:

```json
"AllowedOrigins": [
  "http://localhost:3000",
  "https://localhost:3000"
]
```

### Migration errors — "relation does not exist"

```bash
# Đảm bảo PostgreSQL đang chạy
docker compose -f docker-compose.dev.yml ps

# Kiểm tra connection string đúng chưa
# Chạy lại migration
dotnet ef database update \
  --project src/PhatNguoi.Infrastructure \
  --startup-project src/PhatNguoi.Api
```

### Migration errors — "pending model changes"

```bash
# Xem migrations chưa được apply
dotnet ef migrations list \
  --project src/PhatNguoi.Infrastructure \
  --startup-project src/PhatNguoi.Api

# Apply tất cả migrations pending
dotnet ef database update \
  --project src/PhatNguoi.Infrastructure \
  --startup-project src/PhatNguoi.Api
```

### `pnpm install` lỗi — Node.js version không đúng

```bash
# Kiểm tra phiên bản
node -v

# Dùng nvm để switch version
nvm install 20
nvm use 20
```

### Docker: "port is already allocated"

```bash
# Kiểm tra container nào đang dùng port
docker ps

# Dừng container cũ
docker stop <container_name>

# Hoặc đổi port trong docker-compose.dev.yml
# Ví dụ đổi host port 5432 → 5433:
ports:
  - "5433:5432"
# Sau đó cập nhật connection string tương ứng
```

### Redis connection refused

```bash
# Kiểm tra Redis đang chạy
docker compose -f docker-compose.dev.yml ps redis

# Kiểm tra ping
docker exec phatnguoi_redis redis-cli ping
# Expected output: PONG

# Restart nếu cần
docker compose -f docker-compose.dev.yml restart redis
```

### Next.js: Module not found sau khi thêm dependency mới

```bash
# Xoá cache và reinstall
rm -rf node_modules .next
pnpm install
pnpm dev
```
