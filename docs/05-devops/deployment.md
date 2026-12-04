# Hướng Dẫn Deployment

## Mục lục

1. [Frontend — Vercel](#1-frontend--vercel)
2. [Backend — .NET trên VPS](#2-backend--net-trên-vps)
3. [Database — Supabase / Neon](#3-database--supabase--neon)
4. [CI/CD — GitHub Actions](#4-cicd--github-actions)
5. [Rollback Procedure](#5-rollback-procedure)
6. [Monitoring](#6-monitoring)

---

## 1. Frontend — Vercel

### Kết nối GitHub repo với Vercel

1. Đăng nhập [vercel.com](https://vercel.com) bằng GitHub
2. Chọn **Add New Project** → Import repository `wed-phat-nguoi`
3. Chọn thư mục `frontend/` làm **Root Directory** (nếu monorepo)
4. Framework preset: **Next.js** (tự detect)
5. Nhấn **Deploy**

### Environment Variables trên Vercel

Vào **Project Settings → Environment Variables**, thêm các biến sau:

| Variable | Environment | Mô tả |
|----------|------------|-------|
| `NEXT_PUBLIC_API_URL` | Production, Preview | URL Backend API |
| `API_INTERNAL_URL` | Production | Internal API URL (server-side) |
| `NEXT_PUBLIC_GA_MEASUREMENT_ID` | Production | Google Analytics 4 ID |
| `NEXT_PUBLIC_SENTRY_DSN` | Production, Preview | Sentry DSN frontend |
| `SENTRY_AUTH_TOKEN` | Production, Preview | Sentry auth (dùng source maps) |
| `NEXT_PUBLIC_ADSENSE_CLIENT_ID` | Production | AdSense client ID |
| `NEXT_PUBLIC_APP_URL` | Production | `https://phatnguoi.vn` |
| `NEXT_PUBLIC_ENABLE_SUBSCRIPTION` | Production | `true` hoặc `false` |

### Build Settings

```
Build Command:    pnpm build
Output Directory: .next
Install Command:  pnpm install
```

### Domain Setup

1. Vào **Project → Settings → Domains**
2. Thêm domain: `phatnguoi.vn` và `www.phatnguoi.vn`
3. Trỏ DNS theo hướng dẫn Vercel (A record hoặc CNAME)
4. SSL tự động qua Let's Encrypt (Vercel quản lý)

### Preview Deployments

- Mỗi PR tự động tạo preview URL dạng: `project-branch-name.vercel.app`
- Dùng để review trước khi merge
- Có thể share link cho stakeholder review
- Preview dùng chung environment variables, trừ biến set riêng cho `Preview` environment

---

## 2. Backend — .NET trên VPS

### Yêu cầu VPS

| Thành phần | Tối thiểu | Khuyến nghị |
|-----------|-----------|-------------|
| OS | Ubuntu 22.04 LTS | Ubuntu 22.04 LTS |
| CPU | 2 vCPU | 4 vCPU |
| RAM | 2 GB | 4 GB |
| Storage | 20 GB SSD | 40 GB SSD |
| Băng thông | 100 Mbps | 500 Mbps |

Provider gợi ý: DigitalOcean, Vultr, Contabo, hoặc VPS Việt Nam (BKNS, Viettel IDC).

### Setup Docker trên VPS Ubuntu 22.04

```bash
# SSH vào VPS
ssh root@<VPS_IP>

# Cập nhật hệ thống
apt update && apt upgrade -y

# Cài Docker
curl -fsSL https://get.docker.com -o get-docker.sh
sh get-docker.sh

# Cài Docker Compose plugin
apt install docker-compose-plugin -y

# Khởi động Docker và enable autostart
systemctl enable docker
systemctl start docker

# Kiểm tra
docker --version
docker compose version

# (Tuỳ chọn) Thêm user non-root vào group docker
usermod -aG docker $USER
```

### Dockerfile cho .NET 8

Tạo file `backend/Dockerfile`:

```dockerfile
# ===========================
# Stage 1: Build
# ===========================
FROM mcr.microsoft.com/dotnet/sdk:8.0 AS build
WORKDIR /src

# Copy csproj và restore (tận dụng Docker layer cache)
COPY ["src/PhatNguoi.Api/PhatNguoi.Api.csproj", "src/PhatNguoi.Api/"]
COPY ["src/PhatNguoi.Application/PhatNguoi.Application.csproj", "src/PhatNguoi.Application/"]
COPY ["src/PhatNguoi.Domain/PhatNguoi.Domain.csproj", "src/PhatNguoi.Domain/"]
COPY ["src/PhatNguoi.Infrastructure/PhatNguoi.Infrastructure.csproj", "src/PhatNguoi.Infrastructure/"]
RUN dotnet restore "src/PhatNguoi.Api/PhatNguoi.Api.csproj"

# Copy toàn bộ source và build
COPY . .
RUN dotnet build "src/PhatNguoi.Api/PhatNguoi.Api.csproj" -c Release -o /app/build

# ===========================
# Stage 2: Publish
# ===========================
FROM build AS publish
RUN dotnet publish "src/PhatNguoi.Api/PhatNguoi.Api.csproj" \
    -c Release \
    -o /app/publish \
    --no-restore

# ===========================
# Stage 3: Runtime
# ===========================
FROM mcr.microsoft.com/dotnet/aspnet:8.0 AS final
WORKDIR /app

# Tạo user non-root
RUN adduser --disabled-password --gecos '' appuser && chown -R appuser /app
USER appuser

COPY --from=publish /app/publish .

EXPOSE 8080
ENV ASPNETCORE_URLS=http://+:8080
ENV ASPNETCORE_ENVIRONMENT=Production

ENTRYPOINT ["dotnet", "PhatNguoi.Api.dll"]
```

### docker-compose.production.yml

Tạo file `/opt/phatnguoi/docker-compose.production.yml` trên VPS:

```yaml
version: '3.9'

services:
  api:
    image: ghcr.io/your-org/phatnguoi-api:latest
    container_name: phatnguoi_api
    restart: unless-stopped
    environment:
      - ASPNETCORE_ENVIRONMENT=Production
      - ConnectionStrings__DefaultConnection=${DB_CONNECTION_STRING}
      - Redis__ConnectionString=${REDIS_CONNECTION_STRING}
      - Jwt__SecretKey=${JWT_SECRET_KEY}
      - AllowedOrigins__0=https://phatnguoi.vn
      - AllowedOrigins__1=https://www.phatnguoi.vn
      - Sentry__Dsn=${SENTRY_DSN_BACKEND}
    ports:
      - "8080:8080"
    networks:
      - phatnguoi_net
    healthcheck:
      test: ["CMD", "curl", "-f", "http://localhost:8080/health"]
      interval: 30s
      timeout: 10s
      retries: 3
      start_period: 40s
    logging:
      driver: "json-file"
      options:
        max-size: "10m"
        max-file: "3"

  # Redis self-hosted (nếu không dùng Upstash)
  redis:
    image: redis:7-alpine
    container_name: phatnguoi_redis_prod
    restart: unless-stopped
    volumes:
      - redis_data:/data
    command: redis-server --appendonly yes --requirepass ${REDIS_PASSWORD}
    networks:
      - phatnguoi_net

networks:
  phatnguoi_net:
    driver: bridge

volumes:
  redis_data:
```

Tạo file `.env` tại `/opt/phatnguoi/.env` (không commit lên Git):

```env
DB_CONNECTION_STRING=Host=...;Database=phatnguoi;Username=...;Password=...
REDIS_CONNECTION_STRING=localhost:6379,password=yourpassword
REDIS_PASSWORD=yourpassword
JWT_SECRET_KEY=your-super-secret-key-min-32-characters
SENTRY_DSN_BACKEND=https://xxx@sentry.io/xxx
```

### Nginx Reverse Proxy

Cài Nginx:

```bash
apt install nginx -y
systemctl enable nginx
systemctl start nginx
```

Tạo config `/etc/nginx/sites-available/phatnguoi-api`:

```nginx
server {
    listen 80;
    server_name api.phatnguoi.vn;

    # Redirect HTTP → HTTPS (sau khi có SSL)
    return 301 https://$host$request_uri;
}

server {
    listen 443 ssl http2;
    server_name api.phatnguoi.vn;

    ssl_certificate /etc/letsencrypt/live/api.phatnguoi.vn/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/api.phatnguoi.vn/privkey.pem;

    # SSL hardening
    ssl_protocols TLSv1.2 TLSv1.3;
    ssl_prefer_server_ciphers on;
    ssl_ciphers ECDHE-ECDSA-AES128-GCM-SHA256:ECDHE-RSA-AES128-GCM-SHA256:ECDHE-ECDSA-AES256-GCM-SHA384:ECDHE-RSA-AES256-GCM-SHA384;

    # Security headers
    add_header X-Frame-Options "SAMEORIGIN" always;
    add_header X-Content-Type-Options "nosniff" always;
    add_header Referrer-Policy "strict-origin-when-cross-origin" always;

    # Proxy to .NET API
    location / {
        proxy_pass http://localhost:8080;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection keep-alive;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;

        # Timeouts
        proxy_connect_timeout 60s;
        proxy_send_timeout 60s;
        proxy_read_timeout 60s;
    }

    # Rate limiting (tuỳ chỉnh)
    limit_req_zone $binary_remote_addr zone=api:10m rate=30r/m;
    location /api/search {
        limit_req zone=api burst=10 nodelay;
        proxy_pass http://localhost:8080;
    }
}
```

Kích hoạt config:

```bash
ln -s /etc/nginx/sites-available/phatnguoi-api /etc/nginx/sites-enabled/
nginx -t
systemctl reload nginx
```

### SSL Certificate — Let's Encrypt / Certbot

```bash
# Cài Certbot
apt install certbot python3-certbot-nginx -y

# Tạo certificate
certbot --nginx -d api.phatnguoi.vn

# Tự động renew (Certbot tự thêm cron, kiểm tra):
systemctl status certbot.timer

# Test renew
certbot renew --dry-run
```

---

## 3. Database — Supabase / Neon

### Supabase

1. Đăng nhập [supabase.com](https://supabase.com) → **New Project**
2. Chọn region gần nhất (Singapore cho Việt Nam)
3. Đặt tên project và mật khẩu database
4. Lấy connection string tại **Settings → Database → Connection string**
5. Dùng connection string dạng:

```
Host=db.xxxx.supabase.co;Port=5432;Database=postgres;Username=postgres;Password=YOUR_PASSWORD
```

### Neon

1. Đăng nhập [neon.tech](https://neon.tech) → **Create Project**
2. Chọn region Singapore
3. Copy connection string tại **Dashboard → Connection Details**

```
Host=ep-xxx.ap-southeast-1.aws.neon.tech;Database=phatnguoi;Username=xxx;Password=xxx;SSL Mode=Require
```

### Chạy migrations lên production

```bash
# Set connection string production
export ConnectionStrings__DefaultConnection="Host=...;..."

# Apply migrations
dotnet ef database update \
  --project src/PhatNguoi.Infrastructure \
  --startup-project src/PhatNguoi.Api \
  --connection "Host=...production-connection-string..."
```

---

## 4. CI/CD — GitHub Actions

### Workflow Frontend — Deploy to Vercel

Tạo `.github/workflows/frontend-deploy.yml`:

```yaml
name: Frontend — Test & Deploy

on:
  push:
    branches: [main]
    paths:
      - 'frontend/**'
  pull_request:
    branches: [main]
    paths:
      - 'frontend/**'

jobs:
  test:
    name: Test & Lint
    runs-on: ubuntu-latest
    defaults:
      run:
        working-directory: frontend

    steps:
      - uses: actions/checkout@v4

      - uses: pnpm/action-setup@v3
        with:
          version: 8

      - uses: actions/setup-node@v4
        with:
          node-version: '20'
          cache: 'pnpm'
          cache-dependency-path: frontend/pnpm-lock.yaml

      - name: Install dependencies
        run: pnpm install --frozen-lockfile

      - name: Lint
        run: pnpm lint

      - name: Type check
        run: pnpm typecheck

      - name: Unit tests
        run: pnpm test --passWithNoTests

  deploy:
    name: Deploy to Vercel
    needs: test
    runs-on: ubuntu-latest
    if: github.ref == 'refs/heads/main'

    steps:
      - uses: actions/checkout@v4

      - uses: pnpm/action-setup@v3
        with:
          version: 8

      - name: Deploy to Vercel
        uses: amondnet/vercel-action@v25
        with:
          vercel-token: ${{ secrets.VERCEL_TOKEN }}
          vercel-org-id: ${{ secrets.VERCEL_ORG_ID }}
          vercel-project-id: ${{ secrets.VERCEL_PROJECT_ID }}
          working-directory: frontend
          vercel-args: '--prod'
```

### Workflow Backend — Build Docker & Deploy to VPS

Tạo `.github/workflows/backend-deploy.yml`:

```yaml
name: Backend — Test, Build & Deploy

on:
  push:
    branches: [main]
    paths:
      - 'backend/**'
  pull_request:
    branches: [main]
    paths:
      - 'backend/**'

env:
  REGISTRY: ghcr.io
  IMAGE_NAME: ${{ github.repository }}/phatnguoi-api

jobs:
  test:
    name: Test
    runs-on: ubuntu-latest
    defaults:
      run:
        working-directory: backend

    steps:
      - uses: actions/checkout@v4

      - uses: actions/setup-dotnet@v4
        with:
          dotnet-version: '8.0.x'

      - name: Restore
        run: dotnet restore

      - name: Build
        run: dotnet build --no-restore

      - name: Test
        run: dotnet test --no-build --verbosity normal

  build-and-push:
    name: Build & Push Docker Image
    needs: test
    runs-on: ubuntu-latest
    if: github.ref == 'refs/heads/main'
    permissions:
      contents: read
      packages: write

    outputs:
      image-tag: ${{ steps.meta.outputs.tags }}

    steps:
      - uses: actions/checkout@v4

      - name: Log in to Container Registry
        uses: docker/login-action@v3
        with:
          registry: ${{ env.REGISTRY }}
          username: ${{ github.actor }}
          password: ${{ secrets.GITHUB_TOKEN }}

      - name: Extract metadata
        id: meta
        uses: docker/metadata-action@v5
        with:
          images: ${{ env.REGISTRY }}/${{ env.IMAGE_NAME }}
          tags: |
            type=sha,prefix=sha-
            type=raw,value=latest

      - name: Build and push
        uses: docker/build-push-action@v5
        with:
          context: backend
          push: true
          tags: ${{ steps.meta.outputs.tags }}
          labels: ${{ steps.meta.outputs.labels }}
          cache-from: type=gha
          cache-to: type=gha,mode=max

  deploy:
    name: Deploy to VPS
    needs: build-and-push
    runs-on: ubuntu-latest
    if: github.ref == 'refs/heads/main'

    steps:
      - name: Deploy via SSH
        uses: appleboy/ssh-action@v1
        with:
          host: ${{ secrets.VPS_HOST }}
          username: ${{ secrets.VPS_USER }}
          key: ${{ secrets.VPS_SSH_KEY }}
          script: |
            cd /opt/phatnguoi
            echo ${{ secrets.GITHUB_TOKEN }} | docker login ghcr.io -u ${{ github.actor }} --password-stdin
            docker compose -f docker-compose.production.yml pull api
            docker compose -f docker-compose.production.yml up -d api
            docker image prune -f
```

### Secrets cần set trên GitHub

Vào **Repository → Settings → Secrets and variables → Actions**:

| Secret | Mô tả |
|--------|-------|
| `VERCEL_TOKEN` | Token từ Vercel Account Settings |
| `VERCEL_ORG_ID` | Vercel Org/Team ID |
| `VERCEL_PROJECT_ID` | Vercel Project ID |
| `VPS_HOST` | IP hoặc domain của VPS |
| `VPS_USER` | SSH username (thường là `root` hoặc `ubuntu`) |
| `VPS_SSH_KEY` | Private SSH key (dạng PEM) |
| `SENTRY_AUTH_TOKEN` | Sentry auth token (upload source maps) |

---

## 5. Rollback Procedure

### Frontend — Vercel Instant Rollback

1. Vào Vercel Dashboard → Project → **Deployments**
2. Tìm deployment cũ ổn định
3. Nhấn **...** → **Promote to Production**
4. Rollback hoàn tất trong vài giây (không cần rebuild)

### Backend — Docker Rollback

```bash
# SSH vào VPS
ssh root@<VPS_IP>
cd /opt/phatnguoi

# Xem các image đang có
docker images ghcr.io/your-org/phatnguoi-api

# Rollback về SHA cụ thể
docker compose -f docker-compose.production.yml stop api
docker compose -f docker-compose.production.yml \
  run --rm -e IMAGE_TAG=sha-abc1234 api

# Hoặc sửa docker-compose.production.yml, đổi image tag
# image: ghcr.io/your-org/phatnguoi-api:sha-abc1234
# Rồi:
docker compose -f docker-compose.production.yml up -d api

# Kiểm tra container đang chạy
docker compose -f docker-compose.production.yml ps
docker compose -f docker-compose.production.yml logs api --tail=50
```

---

## 6. Monitoring

### Sentry Setup

**Frontend (Next.js):**

```bash
pnpm add @sentry/nextjs
npx @sentry/wizard@latest -i nextjs
```

File `sentry.client.config.ts`:

```typescript
import * as Sentry from "@sentry/nextjs";

Sentry.init({
  dsn: process.env.NEXT_PUBLIC_SENTRY_DSN,
  tracesSampleRate: 0.1,        // 10% transactions
  replaysSessionSampleRate: 0.1,
  replaysOnErrorSampleRate: 1.0, // 100% khi có error
  environment: process.env.NODE_ENV,
});
```

**Backend (.NET):**

```bash
dotnet add package Sentry.AspNetCore
```

`Program.cs`:

```csharp
builder.WebHost.UseSentry(options =>
{
    options.Dsn = builder.Configuration["Sentry:Dsn"];
    options.TracesSampleRate = 0.1;
    options.Environment = builder.Environment.EnvironmentName;
    options.MinimumBreadcrumbLevel = LogLevel.Information;
    options.MinimumEventLevel = LogLevel.Warning;
});
```

### Uptime Monitoring — UptimeRobot (Free)

1. Đăng ký [uptimerobot.com](https://uptimerobot.com) (free 50 monitors)
2. **Add New Monitor:**
   - Type: HTTP(s)
   - URL: `https://api.phatnguoi.vn/health`
   - Monitoring Interval: 5 minutes
   - Alert contacts: Email / Telegram
3. Thêm monitor cho frontend: `https://phatnguoi.vn`
4. Tạo **Status Page** public để theo dõi uptime lịch sử

### Health Check Endpoint (.NET)

```csharp
// Program.cs
builder.Services.AddHealthChecks()
    .AddNpgSql(connectionString, name: "postgres")
    .AddRedis(redisConnectionString, name: "redis");

app.MapHealthChecks("/health", new HealthCheckOptions
{
    ResponseWriter = UIResponseWriter.WriteHealthCheckUIResponse
});
```
