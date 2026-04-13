# Infrastructure Setup Implementation Plan

> **⚠️ NOTE:** Plan này đã được superseded bởi `2026-04-13-be-source-base.md`. Source base đã được build với Clean Architecture 4 layers (.NET 10, solution name: TrafficVioCheck). Tham khảo plan đó thay vì plan này.

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Setup toàn bộ project skeleton, database, local dev environment, và CI/CD cơ bản cho hệ thống tra cứu phạt nguội.

**Architecture:** Monorepo với `frontend/` (Next.js 14) và `backend/` (.NET 8 Web API), kết nối qua REST API. Backend dùng PostgreSQL cho persistent storage và Redis cho caching. Local dev chạy toàn bộ infra qua Docker Compose.

**Tech Stack:** Next.js 14, TypeScript, Tailwind CSS, shadcn/ui, @tanstack/react-query, .NET 8 ASP.NET Core, EF Core, Npgsql, StackExchange.Redis, PostgreSQL 16, Redis 7, xUnit, Testcontainers, GitHub Actions

---

## File Map

| File | Trách nhiệm |
|------|-------------|
| `frontend/` | Next.js 14 App Router project |
| `frontend/.env.local.example` | Template env vars cho FE |
| `frontend/src/lib/api-client.ts` | Axios instance với auth interceptor |
| `backend/PhaNguoiApi/Program.cs` | Entry point, DI container, middleware |
| `backend/PhaNguoiApi/appsettings.json` | Cấu hình app (connection strings) |
| `backend/PhaNguoiApi/Infrastructure/Data/AppDbContext.cs` | EF Core context |
| `backend/PhaNguoiApi/Infrastructure/Data/Entities/` | Entity classes |
| `backend/PhaNguoiApi.Tests/` | xUnit test project |
| `docker-compose.dev.yml` | PostgreSQL + Redis cho local dev |
| `.env.example` | Template env vars cho toàn bộ project |
| `.github/workflows/frontend-ci.yml` | CI cho Next.js |
| `.github/workflows/backend-ci.yml` | CI cho .NET |

---

### Task 1: Khởi tạo Next.js frontend project

**Files:**
- Create: `frontend/` (Next.js 14 App Router)
- Create: `frontend/.env.local.example`
- Create: `frontend/src/lib/api-client.ts`

- [ ] **Step 1: Tạo Next.js project với các flag cần thiết**

Chạy từ root của monorepo (`Wed-phat-nguoi/`):

```bash
npx create-next-app@14 frontend \
  --typescript \
  --tailwind \
  --app \
  --no-src-dir=false \
  --import-alias "@/*"
```

Khi được hỏi, chọn:
- Would you like to use ESLint? → Yes
- Would you like to use `src/` directory? → Yes
- Would you like to customize the default import alias? → Yes (`@/*`)

Expected output:
```
✔ Success! Created frontend at ./frontend
```

- [ ] **Step 2: Cài thêm dependencies**

```bash
cd frontend
npm install axios @tanstack/react-query zod react-hook-form @hookform/resolvers
npm install -D @types/node
```

Expected: Tất cả packages cài thành công, không có peer dependency errors nghiêm trọng.

- [ ] **Step 3: Cài shadcn/ui**

```bash
cd frontend
npx shadcn@latest init
```

Khi được hỏi:
- Which style would you like to use? → Default
- Which color would you like to use as base color? → Slate
- Would you like to use CSS variables for colors? → Yes

Sau đó cài các components cần thiết:

```bash
npx shadcn@latest add button input label card table badge
```

Expected:
```
✔ Done.
```

- [ ] **Step 4: Tạo `.env.local.example`**

Tạo file `frontend/.env.local.example` với nội dung:

```env
# URL của .NET backend API (không có trailing slash)
NEXT_PUBLIC_API_URL=http://localhost:5000

# Google Analytics Measurement ID (để trống nếu chưa có)
NEXT_PUBLIC_GA_ID=G-XXXXXXXXXX
```

- [ ] **Step 5: Tạo `src/lib/api-client.ts`**

Tạo file `frontend/src/lib/api-client.ts`:

```typescript
import axios, { AxiosError, InternalAxiosRequestConfig } from "axios";

const API_URL = process.env.NEXT_PUBLIC_API_URL;

if (!API_URL) {
  throw new Error("NEXT_PUBLIC_API_URL is not defined in environment variables");
}

export const apiClient = axios.create({
  baseURL: API_URL,
  headers: {
    "Content-Type": "application/json",
  },
  timeout: 10_000,
});

// Interceptor: đính kèm JWT token từ localStorage vào mỗi request
apiClient.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    // Chỉ chạy ở client-side (Next.js có thể render server-side)
    if (typeof window !== "undefined") {
      const token = localStorage.getItem("access_token");
      if (token && config.headers) {
        config.headers.Authorization = `Bearer ${token}`;
      }
    }
    return config;
  },
  (error: AxiosError) => Promise.reject(error)
);

// Interceptor: xử lý 401 → xóa token cũ (refresh token sẽ implement ở task auth)
apiClient.interceptors.response.use(
  (response) => response,
  (error: AxiosError) => {
    if (error.response?.status === 401 && typeof window !== "undefined") {
      localStorage.removeItem("access_token");
      localStorage.removeItem("refresh_token");
      // Redirect về trang login (không dùng router ở đây để tránh circular dependency)
      window.location.href = "/dang-nhap";
    }
    return Promise.reject(error);
  }
);

export default apiClient;
```

- [ ] **Step 6: Copy env example và verify build**

```bash
cd frontend
cp .env.local.example .env.local
npm run build
```

Expected output (cuối cùng):
```
✓ Compiled successfully
Route (app) ...
```

Nếu có lỗi TypeScript, sửa trước khi tiếp tục.

- [ ] **Step 7: Commit**

```bash
git add frontend/
git commit -m "feat: bootstrap Next.js 14 frontend with api-client"
```

---

### Task 2: Khởi tạo .NET 8 Web API project (Monolith)

**Files:**
- Create: `backend/PhaNguoiApi/` (.NET 8 Web API)
- Create: `backend/PhaNguoiApi/Modules/` (folder structure)
- Create: `backend/PhaNguoiApi.Tests/` (xUnit test project)

- [ ] **Step 1: Tạo solution và projects**

Chạy từ root của monorepo:

```bash
mkdir -p backend
cd backend
dotnet new sln -n PhaNguoi
dotnet new webapi -n PhaNguoiApi --framework net8.0 --no-openapi false
dotnet new xunit -n PhaNguoiApi.Tests --framework net8.0
dotnet sln add PhaNguoiApi/PhaNguoiApi.csproj
dotnet sln add PhaNguoiApi.Tests/PhaNguoiApi.Tests.csproj
dotnet add PhaNguoiApi.Tests/PhaNguoiApi.Tests.csproj reference PhaNguoiApi/PhaNguoiApi.csproj
```

Expected:
```
Project `PhaNguoiApi.Tests/PhaNguoiApi.Tests.csproj` added to the solution.
```

- [ ] **Step 2: Cài NuGet packages cho PhaNguoiApi**

```bash
cd backend/PhaNguoiApi
dotnet add package Npgsql.EntityFrameworkCore.PostgreSQL --version 8.0.11
dotnet add package Microsoft.EntityFrameworkCore.Design --version 8.0.11
dotnet add package StackExchange.Redis --version 2.8.16
dotnet add package Microsoft.AspNetCore.Authentication.JwtBearer --version 8.0.11
dotnet add package Microsoft.Extensions.Caching.StackExchangeRedis --version 8.0.11
```

Expected: Mỗi package in ra `PackageReference ... added`.

- [ ] **Step 3: Cài NuGet packages cho PhaNguoiApi.Tests**

```bash
cd backend/PhaNguoiApi.Tests
dotnet add package Testcontainers.PostgreSql --version 3.10.0
dotnet add package Testcontainers.Redis --version 3.10.0
dotnet add package Microsoft.EntityFrameworkCore.InMemory --version 8.0.11
dotnet add package Moq --version 4.20.72
dotnet add package FluentAssertions --version 6.12.2
```

- [ ] **Step 4: Tạo folder structure cho monolith**

```bash
cd backend/PhaNguoiApi

# Modules
mkdir -p Modules/TraCuu/Models
mkdir -p Modules/Users/Models
mkdir -p Modules/Notifications/Models
mkdir -p Modules/Blog/Models
mkdir -p Modules/Analytics/Models

# Infrastructure
mkdir -p Infrastructure/Data/Entities
mkdir -p Infrastructure/Data/Migrations
mkdir -p Infrastructure/Cache
mkdir -p Infrastructure/ExternalApis

# Common
mkdir -p Common/Middleware
mkdir -p Common/Extensions
```

- [ ] **Step 5: Xóa WeatherForecast boilerplate**

```bash
cd backend/PhaNguoiApi
rm -f Controllers/WeatherForecastController.cs WeatherForecast.cs
```

- [ ] **Step 6: Cập nhật `Program.cs` cơ bản**

Tạo file `backend/PhaNguoiApi/Program.cs`:

```csharp
using Microsoft.AspNetCore.Builder;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;

var builder = WebApplication.CreateBuilder(args);

// ── Controllers ──────────────────────────────────────────────────────────────
builder.Services.AddControllers();
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen();

// ── CORS (cho phép FE Next.js gọi trong dev) ─────────────────────────────────
builder.Services.AddCors(options =>
{
    options.AddPolicy("DevCors", policy =>
    {
        policy.WithOrigins("http://localhost:3000")
              .AllowAnyHeader()
              .AllowAnyMethod();
    });
});

var app = builder.Build();

if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI();
    app.UseCors("DevCors");
}

app.UseHttpsRedirection();
app.UseAuthorization();
app.MapControllers();

app.Run();

// Cần thiết để PhaNguoiApi.Tests có thể reference Program
public partial class Program { }
```

- [ ] **Step 7: Verify build**

```bash
cd backend
dotnet build
```

Expected:
```
Build succeeded.
    0 Warning(s)
    0 Error(s)
```

- [ ] **Step 8: Verify test project chạy được**

```bash
cd backend
dotnet test
```

Expected:
```
Passed! - Failed: 0, Passed: 1, Skipped: 0, Total: 1
```

(xUnit tạo sẵn 1 test placeholder)

- [ ] **Step 9: Commit**

```bash
git add backend/
git commit -m "feat: bootstrap .NET 8 Web API monolith with module folder structure"
```

---

### Task 3: Docker Compose cho local development

**Files:**
- Create: `docker-compose.dev.yml`
- Create: `.env.example`

- [ ] **Step 1: Tạo `.env.example`**

Tạo file `.env.example` ở root monorepo:

```env
# ── PostgreSQL ────────────────────────────────────────────────────────────────
POSTGRES_DB=phatnguoi_dev
POSTGRES_USER=dev
POSTGRES_PASSWORD=dev123
POSTGRES_PORT=5432

# ── Redis ─────────────────────────────────────────────────────────────────────
REDIS_PORT=6379

# ── .NET Backend ─────────────────────────────────────────────────────────────
# Connection string cho EF Core (dùng trong appsettings.Development.json)
DATABASE_URL=Host=localhost;Port=5432;Database=phatnguoi_dev;Username=dev;Password=dev123
REDIS_URL=localhost:6379

# JWT (thay bằng secret thực tế, min 32 chars)
JWT_SECRET=change-me-in-production-min-32-chars!!
JWT_ISSUER=PhatNguoiApi
JWT_AUDIENCE=PhatNguoiApp
JWT_EXPIRES_MINUTES=60
JWT_REFRESH_EXPIRES_DAYS=30

# ── Next.js Frontend ──────────────────────────────────────────────────────────
NEXT_PUBLIC_API_URL=http://localhost:5000
NEXT_PUBLIC_GA_ID=
```

- [ ] **Step 2: Tạo `docker-compose.dev.yml`**

Tạo file `docker-compose.dev.yml` ở root monorepo:

```yaml
version: "3.9"

services:
  postgres:
    image: postgres:16-alpine
    container_name: phatnguoi-postgres
    restart: unless-stopped
    environment:
      POSTGRES_DB: ${POSTGRES_DB:-phatnguoi_dev}
      POSTGRES_USER: ${POSTGRES_USER:-dev}
      POSTGRES_PASSWORD: ${POSTGRES_PASSWORD:-dev123}
    ports:
      - "${POSTGRES_PORT:-5432}:5432"
    volumes:
      - postgres_data:/var/lib/postgresql/data
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U ${POSTGRES_USER:-dev} -d ${POSTGRES_DB:-phatnguoi_dev}"]
      interval: 10s
      timeout: 5s
      retries: 5
      start_period: 10s

  redis:
    image: redis:7-alpine
    container_name: phatnguoi-redis
    restart: unless-stopped
    ports:
      - "${REDIS_PORT:-6379}:6379"
    volumes:
      - redis_data:/data
    command: redis-server --appendonly yes
    healthcheck:
      test: ["CMD", "redis-cli", "ping"]
      interval: 10s
      timeout: 5s
      retries: 5

volumes:
  postgres_data:
    driver: local
  redis_data:
    driver: local
```

- [ ] **Step 3: Copy env và khởi động containers**

```bash
cp .env.example .env
docker compose -f docker-compose.dev.yml up -d
```

Expected:
```
✔ Container phatnguoi-postgres  Started
✔ Container phatnguoi-redis     Started
```

- [ ] **Step 4: Verify PostgreSQL healthy**

```bash
docker compose -f docker-compose.dev.yml ps
```

Expected: Cả hai container ở trạng thái `healthy` hoặc `running`.

```bash
docker exec -it phatnguoi-postgres psql -U dev -d phatnguoi_dev -c "\l"
```

Expected output chứa:
```
 phatnguoi_dev | dev | ...
```

- [ ] **Step 5: Verify Redis healthy**

```bash
docker exec -it phatnguoi-redis redis-cli ping
```

Expected:
```
PONG
```

- [ ] **Step 6: Thêm `.env` vào `.gitignore`**

Mở `.gitignore` ở root (hoặc tạo nếu chưa có) và thêm:

```gitignore
# Environment files (chứa secrets, không commit)
.env
.env.local
.env.*.local

# Docker volumes
postgres_data/
redis_data/
```

- [ ] **Step 7: Commit**

```bash
git add docker-compose.dev.yml .env.example .gitignore
git commit -m "feat: add Docker Compose for local PostgreSQL and Redis"
```

---

### Task 4: Database setup với EF Core (migrations)

**Files:**
- Create: `backend/PhaNguoiApi/Infrastructure/Data/Entities/User.cs`
- Create: `backend/PhaNguoiApi/Infrastructure/Data/Entities/UserPlate.cs`
- Create: `backend/PhaNguoiApi/Infrastructure/Data/Entities/Subscription.cs`
- Create: `backend/PhaNguoiApi/Infrastructure/Data/Entities/SearchHistory.cs`
- Create: `backend/PhaNguoiApi/Infrastructure/Data/Entities/ViolationCache.cs`
- Create: `backend/PhaNguoiApi/Infrastructure/Data/Entities/BlogPost.cs`
- Create: `backend/PhaNguoiApi/Infrastructure/Data/Entities/AffiliateClick.cs`
- Create: `backend/PhaNguoiApi/Infrastructure/Data/Entities/AnalyticsEvent.cs`
- Create: `backend/PhaNguoiApi/Infrastructure/Data/AppDbContext.cs`
- Modify: `backend/PhaNguoiApi/appsettings.Development.json`

- [ ] **Step 1: Tạo entity `User`**

Tạo file `backend/PhaNguoiApi/Infrastructure/Data/Entities/User.cs`:

```csharp
namespace PhaNguoiApi.Infrastructure.Data.Entities;

public class User
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public string Email { get; set; } = string.Empty;
    public string PasswordHash { get; set; } = string.Empty;
    public string? DisplayName { get; set; }
    public string? PhoneNumber { get; set; }
    public bool IsEmailVerified { get; set; } = false;
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;

    // Navigation properties
    public ICollection<UserPlate> Plates { get; set; } = new List<UserPlate>();
    public ICollection<Subscription> Subscriptions { get; set; } = new List<Subscription>();
    public ICollection<SearchHistory> SearchHistories { get; set; } = new List<SearchHistory>();
}
```

- [ ] **Step 2: Tạo entity `UserPlate`**

Tạo file `backend/PhaNguoiApi/Infrastructure/Data/Entities/UserPlate.cs`:

```csharp
namespace PhaNguoiApi.Infrastructure.Data.Entities;

public class UserPlate
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public Guid UserId { get; set; }
    public string BienSo { get; set; } = string.Empty;   // e.g. "51F-123.45"
    public string? NickName { get; set; }                  // Tên gợi nhớ, e.g. "Xe Honda của bố"
    public bool IsDefault { get; set; } = false;
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    // Navigation
    public User User { get; set; } = null!;
}
```

- [ ] **Step 3: Tạo entity `Subscription`**

Tạo file `backend/PhaNguoiApi/Infrastructure/Data/Entities/Subscription.cs`:

```csharp
namespace PhaNguoiApi.Infrastructure.Data.Entities;

public enum SubscriptionTier { Free, Basic, Pro }
public enum SubscriptionStatus { Active, Cancelled, Expired }

public class Subscription
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public Guid UserId { get; set; }
    public SubscriptionTier Tier { get; set; } = SubscriptionTier.Free;
    public SubscriptionStatus Status { get; set; } = SubscriptionStatus.Active;
    public DateTime StartDate { get; set; } = DateTime.UtcNow;
    public DateTime? EndDate { get; set; }
    public string? PaymentReference { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    // Navigation
    public User User { get; set; } = null!;
}
```

- [ ] **Step 4: Tạo entity `SearchHistory`**

Tạo file `backend/PhaNguoiApi/Infrastructure/Data/Entities/SearchHistory.cs`:

```csharp
namespace PhaNguoiApi.Infrastructure.Data.Entities;

public class SearchHistory
{
    public long Id { get; set; }                          // bigint identity, hiệu quả hơn cho bảng lớn
    public Guid? UserId { get; set; }                     // null = anonymous search
    public string BienSo { get; set; } = string.Empty;
    public bool HasViolation { get; set; }
    public int ViolationCount { get; set; }
    public string? IpAddress { get; set; }
    public string? UserAgent { get; set; }
    public string Source { get; set; } = "api";           // "api" | "cache"
    public DateTime SearchedAt { get; set; } = DateTime.UtcNow;

    // Navigation
    public User? User { get; set; }
}
```

- [ ] **Step 5: Tạo entity `ViolationCache`**

Tạo file `backend/PhaNguoiApi/Infrastructure/Data/Entities/ViolationCache.cs`:

```csharp
namespace PhaNguoiApi.Infrastructure.Data.Entities;

/// <summary>
/// Lưu kết quả tra cứu vào DB để analytics và fallback khi Redis miss.
/// </summary>
public class ViolationCache
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public string BienSo { get; set; } = string.Empty;
    public bool HasViolation { get; set; }
    public string ResultJson { get; set; } = "[]";        // JSON array of ViolationItem
    public DateTime FetchedAt { get; set; } = DateTime.UtcNow;
    public DateTime ExpiresAt { get; set; }
}
```

- [ ] **Step 6: Tạo entity `BlogPost`**

Tạo file `backend/PhaNguoiApi/Infrastructure/Data/Entities/BlogPost.cs`:

```csharp
namespace PhaNguoiApi.Infrastructure.Data.Entities;

public enum BlogPostStatus { Draft, Published, Archived }

public class BlogPost
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public string Title { get; set; } = string.Empty;
    public string Slug { get; set; } = string.Empty;      // URL-friendly, unique
    public string Content { get; set; } = string.Empty;   // Markdown
    public string? Excerpt { get; set; }
    public string? CoverImageUrl { get; set; }
    public BlogPostStatus Status { get; set; } = BlogPostStatus.Draft;
    public Guid AuthorId { get; set; }
    public string[] Tags { get; set; } = Array.Empty<string>();
    public DateTime? PublishedAt { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;
}
```

- [ ] **Step 7: Tạo entity `AffiliateClick`**

Tạo file `backend/PhaNguoiApi/Infrastructure/Data/Entities/AffiliateClick.cs`:

```csharp
namespace PhaNguoiApi.Infrastructure.Data.Entities;

public class AffiliateClick
{
    public long Id { get; set; }
    public string ProductId { get; set; } = string.Empty;   // ID sản phẩm Shopee/Lazada
    public string ProductName { get; set; } = string.Empty;
    public string AffiliateUrl { get; set; } = string.Empty;
    public string Platform { get; set; } = string.Empty;    // "shopee" | "lazada"
    public string? IpAddress { get; set; }
    public string? Referrer { get; set; }                    // Trang người dùng đang ở khi click
    public Guid? UserId { get; set; }
    public DateTime ClickedAt { get; set; } = DateTime.UtcNow;
}
```

- [ ] **Step 8: Tạo entity `AnalyticsEvent`**

Tạo file `backend/PhaNguoiApi/Infrastructure/Data/Entities/AnalyticsEvent.cs`:

```csharp
namespace PhaNguoiApi.Infrastructure.Data.Entities;

public class AnalyticsEvent
{
    public long Id { get; set; }
    public string EventName { get; set; } = string.Empty;  // e.g. "search", "page_view", "signup"
    public string? EventCategory { get; set; }
    public string? PropertiesJson { get; set; }             // JSON object với custom properties
    public Guid? UserId { get; set; }
    public string? SessionId { get; set; }
    public string? IpAddress { get; set; }
    public string? UserAgent { get; set; }
    public DateTime OccurredAt { get; set; } = DateTime.UtcNow;
}
```

- [ ] **Step 9: Tạo `AppDbContext.cs`**

Tạo file `backend/PhaNguoiApi/Infrastructure/Data/AppDbContext.cs`:

```csharp
using Microsoft.EntityFrameworkCore;
using PhaNguoiApi.Infrastructure.Data.Entities;

namespace PhaNguoiApi.Infrastructure.Data;

public class AppDbContext : DbContext
{
    public AppDbContext(DbContextOptions<AppDbContext> options) : base(options) { }

    public DbSet<User> Users => Set<User>();
    public DbSet<UserPlate> UserPlates => Set<UserPlate>();
    public DbSet<Subscription> Subscriptions => Set<Subscription>();
    public DbSet<SearchHistory> SearchHistories => Set<SearchHistory>();
    public DbSet<ViolationCache> ViolationCaches => Set<ViolationCache>();
    public DbSet<BlogPost> BlogPosts => Set<BlogPost>();
    public DbSet<AffiliateClick> AffiliateClicks => Set<AffiliateClick>();
    public DbSet<AnalyticsEvent> AnalyticsEvents => Set<AnalyticsEvent>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);

        // ── User ─────────────────────────────────────────────────────────────
        modelBuilder.Entity<User>(e =>
        {
            e.HasKey(u => u.Id);
            e.HasIndex(u => u.Email).IsUnique();
            e.Property(u => u.Email).HasMaxLength(256).IsRequired();
            e.Property(u => u.PasswordHash).IsRequired();
            e.Property(u => u.DisplayName).HasMaxLength(100);
            e.Property(u => u.PhoneNumber).HasMaxLength(20);
        });

        // ── UserPlate ─────────────────────────────────────────────────────────
        modelBuilder.Entity<UserPlate>(e =>
        {
            e.HasKey(p => p.Id);
            e.HasIndex(p => new { p.UserId, p.BienSo }).IsUnique();
            e.Property(p => p.BienSo).HasMaxLength(20).IsRequired();
            e.Property(p => p.NickName).HasMaxLength(100);
            e.HasOne(p => p.User)
             .WithMany(u => u.Plates)
             .HasForeignKey(p => p.UserId)
             .OnDelete(DeleteBehavior.Cascade);
        });

        // ── Subscription ─────────────────────────────────────────────────────
        modelBuilder.Entity<Subscription>(e =>
        {
            e.HasKey(s => s.Id);
            e.Property(s => s.Tier).HasConversion<string>();
            e.Property(s => s.Status).HasConversion<string>();
            e.HasOne(s => s.User)
             .WithMany(u => u.Subscriptions)
             .HasForeignKey(s => s.UserId)
             .OnDelete(DeleteBehavior.Cascade);
        });

        // ── SearchHistory ─────────────────────────────────────────────────────
        modelBuilder.Entity<SearchHistory>(e =>
        {
            e.HasKey(s => s.Id);
            e.Property(s => s.Id).UseIdentityColumn();
            e.Property(s => s.BienSo).HasMaxLength(20).IsRequired();
            e.Property(s => s.IpAddress).HasMaxLength(45);
            e.Property(s => s.Source).HasMaxLength(20);
            e.HasIndex(s => s.BienSo);
            e.HasIndex(s => s.SearchedAt);
            e.HasOne(s => s.User)
             .WithMany(u => u.SearchHistories)
             .HasForeignKey(s => s.UserId)
             .IsRequired(false)
             .OnDelete(DeleteBehavior.SetNull);
        });

        // ── ViolationCache ────────────────────────────────────────────────────
        modelBuilder.Entity<ViolationCache>(e =>
        {
            e.HasKey(v => v.Id);
            e.HasIndex(v => v.BienSo).IsUnique();
            e.Property(v => v.BienSo).HasMaxLength(20).IsRequired();
        });

        // ── BlogPost ──────────────────────────────────────────────────────────
        modelBuilder.Entity<BlogPost>(e =>
        {
            e.HasKey(b => b.Id);
            e.HasIndex(b => b.Slug).IsUnique();
            e.Property(b => b.Title).HasMaxLength(500).IsRequired();
            e.Property(b => b.Slug).HasMaxLength(500).IsRequired();
            e.Property(b => b.Status).HasConversion<string>();
            // PostgreSQL array support
            e.Property(b => b.Tags).HasColumnType("text[]");
        });

        // ── AffiliateClick ────────────────────────────────────────────────────
        modelBuilder.Entity<AffiliateClick>(e =>
        {
            e.HasKey(a => a.Id);
            e.Property(a => a.Id).UseIdentityColumn();
            e.Property(a => a.ProductId).HasMaxLength(100).IsRequired();
            e.Property(a => a.Platform).HasMaxLength(50);
            e.HasIndex(a => a.ClickedAt);
        });

        // ── AnalyticsEvent ────────────────────────────────────────────────────
        modelBuilder.Entity<AnalyticsEvent>(e =>
        {
            e.HasKey(a => a.Id);
            e.Property(a => a.Id).UseIdentityColumn();
            e.Property(a => a.EventName).HasMaxLength(100).IsRequired();
            e.Property(a => a.EventCategory).HasMaxLength(100);
            e.HasIndex(a => a.EventName);
            e.HasIndex(a => a.OccurredAt);
        });
    }
}
```

- [ ] **Step 10: Đăng ký DbContext trong `Program.cs`**

Mở `backend/PhaNguoiApi/Program.cs` và thêm vào sau `var builder = WebApplication.CreateBuilder(args);`:

```csharp
using PhaNguoiApi.Infrastructure.Data;
using Microsoft.EntityFrameworkCore;

// Thêm sau dòng var builder = ...
builder.Services.AddDbContext<AppDbContext>(options =>
    options.UseNpgsql(builder.Configuration.GetConnectionString("DefaultConnection")));
```

File `Program.cs` sau khi sửa trông như sau:

```csharp
using Microsoft.AspNetCore.Builder;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using PhaNguoiApi.Infrastructure.Data;

var builder = WebApplication.CreateBuilder(args);

// ── Database ──────────────────────────────────────────────────────────────────
builder.Services.AddDbContext<AppDbContext>(options =>
    options.UseNpgsql(builder.Configuration.GetConnectionString("DefaultConnection")));

// ── Controllers ───────────────────────────────────────────────────────────────
builder.Services.AddControllers();
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen();

// ── CORS ──────────────────────────────────────────────────────────────────────
builder.Services.AddCors(options =>
{
    options.AddPolicy("DevCors", policy =>
    {
        policy.WithOrigins("http://localhost:3000")
              .AllowAnyHeader()
              .AllowAnyMethod();
    });
});

var app = builder.Build();

if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI();
    app.UseCors("DevCors");
}

app.UseHttpsRedirection();
app.UseAuthorization();
app.MapControllers();

app.Run();

public partial class Program { }
```

- [ ] **Step 11: Tạo `appsettings.Development.json` với connection string**

Tạo file `backend/PhaNguoiApi/appsettings.Development.json`:

```json
{
  "ConnectionStrings": {
    "DefaultConnection": "Host=localhost;Port=5432;Database=phatnguoi_dev;Username=dev;Password=dev123"
  },
  "Redis": {
    "ConnectionString": "localhost:6379"
  },
  "Jwt": {
    "Secret": "dev-secret-min-32-chars-change-in-prod!!",
    "Issuer": "PhatNguoiApi",
    "Audience": "PhatNguoiApp",
    "ExpiresMinutes": 60,
    "RefreshExpiresDays": 30
  },
  "Logging": {
    "LogLevel": {
      "Default": "Information",
      "Microsoft.AspNetCore": "Warning",
      "Microsoft.EntityFrameworkCore.Database.Command": "Information"
    }
  }
}
```

- [ ] **Step 12: Cài dotnet-ef tool và tạo migration**

```bash
dotnet tool install --global dotnet-ef
cd backend/PhaNguoiApi
dotnet ef migrations add InitialCreate --output-dir Infrastructure/Data/Migrations
```

Expected:
```
Build succeeded.
Done. To undo this action, use 'ef migrations remove'
```

- [ ] **Step 13: Apply migration vào PostgreSQL**

Đảm bảo Docker Compose đang chạy, sau đó:

```bash
cd backend/PhaNguoiApi
dotnet ef database update
```

Expected (các dòng cuối):
```
Applying migration '20260413000000_InitialCreate'.
Done.
```

- [ ] **Step 14: Verify tables được tạo**

```bash
docker exec -it phatnguoi-postgres psql -U dev -d phatnguoi_dev -c "\dt"
```

Expected: Danh sách 8 tables:

```
              List of relations
 Schema |      Name       | Type  | Owner
--------+-----------------+-------+-------
 public | AffiliateClicks | table | dev
 public | AnalyticsEvents | table | dev
 public | BlogPosts       | table | dev
 public | SearchHistories | table | dev
 public | Subscriptions   | table | dev
 public | UserPlates      | table | dev
 public | Users           | table | dev
 public | ViolationCaches | table | dev
```

- [ ] **Step 15: Commit**

```bash
git add backend/PhaNguoiApi/Infrastructure/ backend/PhaNguoiApi/Program.cs backend/PhaNguoiApi/appsettings.Development.json
git commit -m "feat: add EF Core entities and initial database migration"
```

---

### Task 5: GitHub Actions CI/CD cơ bản

**Files:**
- Create: `.github/workflows/frontend-ci.yml`
- Create: `.github/workflows/backend-ci.yml`

- [ ] **Step 1: Tạo thư mục workflows**

```bash
mkdir -p .github/workflows
```

- [ ] **Step 2: Tạo `frontend-ci.yml`**

Tạo file `.github/workflows/frontend-ci.yml`:

```yaml
name: Frontend CI

on:
  push:
    branches: [main, develop, "agent/**"]
    paths:
      - "frontend/**"
      - ".github/workflows/frontend-ci.yml"
  pull_request:
    branches: [main, develop]
    paths:
      - "frontend/**"

jobs:
  ci:
    name: Lint, Test & Build
    runs-on: ubuntu-latest
    defaults:
      run:
        working-directory: frontend

    steps:
      - name: Checkout code
        uses: actions/checkout@v4

      - name: Setup Node.js 20
        uses: actions/setup-node@v4
        with:
          node-version: "20"
          cache: "npm"
          cache-dependency-path: frontend/package-lock.json

      - name: Install dependencies
        run: npm ci

      - name: Lint
        run: npm run lint

      - name: Type check
        run: npx tsc --noEmit

      - name: Run tests
        run: npm test -- --passWithNoTests --watchAll=false
        env:
          NEXT_PUBLIC_API_URL: http://localhost:5000
          NEXT_PUBLIC_GA_ID: ""

      - name: Build
        run: npm run build
        env:
          NEXT_PUBLIC_API_URL: http://localhost:5000
          NEXT_PUBLIC_GA_ID: ""
```

- [ ] **Step 3: Tạo `backend-ci.yml`**

Tạo file `.github/workflows/backend-ci.yml`:

```yaml
name: Backend CI

on:
  push:
    branches: [main, develop, "agent/**"]
    paths:
      - "backend/**"
      - ".github/workflows/backend-ci.yml"
  pull_request:
    branches: [main, develop]
    paths:
      - "backend/**"

jobs:
  ci:
    name: Restore, Build & Test
    runs-on: ubuntu-latest
    defaults:
      run:
        working-directory: backend

    services:
      postgres:
        image: postgres:16-alpine
        env:
          POSTGRES_DB: phatnguoi_test
          POSTGRES_USER: test
          POSTGRES_PASSWORD: test123
        ports:
          - 5432:5432
        options: >-
          --health-cmd pg_isready
          --health-interval 10s
          --health-timeout 5s
          --health-retries 5

      redis:
        image: redis:7-alpine
        ports:
          - 6379:6379
        options: >-
          --health-cmd "redis-cli ping"
          --health-interval 10s
          --health-timeout 5s
          --health-retries 5

    steps:
      - name: Checkout code
        uses: actions/checkout@v4

      - name: Setup .NET 8
        uses: actions/setup-dotnet@v4
        with:
          dotnet-version: "8.0.x"

      - name: Restore dependencies
        run: dotnet restore

      - name: Build (no restore)
        run: dotnet build --no-restore --configuration Release

      - name: Run tests
        run: dotnet test --no-build --configuration Release --verbosity normal
        env:
          # Testcontainers sẽ spin up containers riêng, nhưng để tích hợp với CI services:
          ConnectionStrings__DefaultConnection: "Host=localhost;Port=5432;Database=phatnguoi_test;Username=test;Password=test123"
          Redis__ConnectionString: "localhost:6379"
```

- [ ] **Step 4: Verify files hợp lệ YAML**

```bash
# Nếu có python:
python3 -c "import yaml; yaml.safe_load(open('.github/workflows/frontend-ci.yml'))" && echo "FE YAML OK"
python3 -c "import yaml; yaml.safe_load(open('.github/workflows/backend-ci.yml'))" && echo "BE YAML OK"
```

Hoặc dùng online YAML validator tại https://yaml-lint.com/

- [ ] **Step 5: Commit và push để trigger CI**

```bash
git add .github/
git commit -m "feat: add GitHub Actions CI for frontend and backend"
git push
```

Sau khi push, vào GitHub repository → tab **Actions** → verify 2 workflows chạy thành công (xanh).

---
