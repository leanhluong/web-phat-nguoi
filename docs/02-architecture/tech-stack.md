# Tech Stack — Web Tra Cứu Phạt Nguội

## 1. Bảng Tech Stack Tổng Hợp

### Frontend

| Công nghệ | Phiên bản | Lý do chọn |
|---|---|---|
| **Next.js** | 14 (App Router) | SSR/SSG cho SEO tốt, file-based routing, Server Components giảm JS bundle |
| **TypeScript** | 5.x | Type safety, dễ maintain, bắt lỗi sớm lúc compile |
| **Tailwind CSS** | 3.x | Utility-first, không cần đặt tên class, consistent design token |
| **shadcn/ui** | latest | Component library trên Radix UI, không bundle thừa, copy-paste vào project |
| **React Hook Form** | 7.x | Hiệu năng cao, ít re-render, tích hợp tốt với Zod validation |
| **Zod** | 3.x | Schema validation dùng chung FE + BE type inference |
| **Axios / fetch** | — | Gọi .NET API từ Server Components hoặc Client Components |

### Backend

| Công nghệ | Phiên bản | Lý do chọn |
|---|---|---|
| **.NET** | 10 | Hiệu năng cao, cross-platform, team quen, phiên bản mới nhất |
| **ASP.NET Core Web API** | 10.x | RESTful API, controller-based, built-in DI |
| **Entity Framework Core** | 10.x | ORM chính thức, migrations, LINQ queries, Npgsql provider |
| **MediatR** | 12.x | CQRS pattern, tách biệt command/query, dễ add behaviors (logging, validation) |
| **FluentValidation** | 11.x | Validation logic tách khỏi controller, tái sử dụng được |
| **Mapster** | 10.x | Map Entity → DTO, hiệu năng cao hơn AutoMapper, không cần profile |
| **Serilog** | 3.x | Structured logging, sink vào console + file + Seq |
| **Hangfire** | 1.x | Background jobs & recurring jobs (thông báo subscription theo biển số) |
| **Scalar** | 2.x | API docs thay thế Swagger UI, tích hợp tốt với .NET 10 OpenAPI |

### Database & Storage

| Công nghệ | Phiên bản | Lý do chọn |
|---|---|---|
| **PostgreSQL** | 15+ | Open source, ACID, JSON support, tốt cho production |
| **Supabase / Neon** | — | Managed PostgreSQL, free tier đủ dùng phase 1, connection pooling có sẵn |
| **SQLite** | 3.x | Dev local (optional), không cần cài PostgreSQL khi dev offline |
| **Redis** | 7.x | In-memory cache, TTL per key, pub/sub cho future notifications |
| **Upstash Redis** | — | Serverless Redis, free tier 10k req/ngày, không cần quản lý infra |

### Authentication & Security

| Công nghệ | Ghi chú |
|---|---|
| **JWT (JSON Web Token)** | Access token 15 phút, RS256 signing |
| **Refresh Token** | Opaque token lưu httpOnly cookie, rotation mỗi lần dùng |
| **NextAuth.js** (optional FE) | Nếu cần social login (Google, Facebook) ở tương lai |
| **ASP.NET Core Identity** | Quản lý user, password hashing (PBKDF2) |
| **BCrypt / PBKDF2** | Built-in ASP.NET Core Identity |

### Email & Notification

| Công nghệ | Lý do chọn |
|---|---|
| **Resend** | Developer-friendly, React Email template, free 3k email/tháng |
| **SendGrid** | Fallback, reliable deliverability, nhiều template sẵn |

### Testing

| Loại | Công nghệ | Ghi chú |
|---|---|---|
| **FE Unit Test** | Jest + Testing Library | Test components, hooks, utils |
| **FE E2E** | Playwright | Test user flows (tra cứu, đăng ký) |
| **BE Unit Test** | xUnit | Test business logic, handlers |
| **BE Integration Test** | xUnit + WebApplicationFactory | Test API endpoints với in-memory DB |
| **BE Mocking** | Moq | Mock dependencies trong unit test |
| **Code Coverage** | Coverlet (.NET) | Minimum 70% coverage cho core modules |

### CI/CD & DevOps

| Công nghệ | Vai trò |
|---|---|
| **GitHub Actions** | CI pipeline: build, test, lint, deploy |
| **Docker** | Containerize .NET API |
| **Docker Compose** | Local dev environment (API + PostgreSQL + Redis) |
| **Vercel** | Deploy Next.js, preview deployments tự động per PR |
| **Ubuntu VPS** | Host Docker containers cho .NET API |
| **Nginx** | Reverse proxy trước Docker containers, SSL termination |
| **Certbot** | TLS certificate từ Let's Encrypt (tự renew) |

### Monitoring & Observability

| Công nghệ | Vai trò |
|---|---|
| **Sentry** | Error tracking FE + BE, alerting khi có exception |
| **Vercel Analytics** | Web vitals, traffic FE |
| **Seq** (optional) | Structured log viewer cho .NET Serilog |
| **Uptime Robot** | Free uptime monitoring, alert qua email/Slack |

---

## 2. Lý Do Không Chọn Các Công Nghệ Khác

| Công nghệ | Lý do không dùng |
|---|---|
| **WordPress / PHP** | Không phù hợp real-time lookup, khó scale, team không quen |
| **Node.js / Express backend** | Team quen .NET hơn; .NET 8 hiệu năng tốt hơn Node.js cho CPU-bound tasks |
| **Laravel / Symfony** | Không có PHP developer trong team |
| **GraphQL** | Overkill cho phase 1; REST đủ đơn giản và nhanh để implement |
| **Kubernetes** | Phase 1 không cần, thêm complexity; Docker Compose + VPS đủ dùng |
| **MongoDB** | Data có cấu trúc rõ (plates, users, subscriptions) → relational DB phù hợp hơn |
| **Vue / Angular** | Team FE quen React/Next.js |
| **Remix** | Next.js 14 App Router đã có đủ tính năng, Remix ít ecosystem hơn |

---

## 3. Dependencies — Frontend (npm)

### Core

```json
{
  "next": "^14.0.0",
  "react": "^18.0.0",
  "react-dom": "^18.0.0",
  "typescript": "^5.0.0"
}
```

### UI & Styling

```json
{
  "tailwindcss": "^3.0.0",
  "@radix-ui/react-*": "latest",
  "class-variance-authority": "^0.7.0",
  "clsx": "^2.0.0",
  "tailwind-merge": "^2.0.0",
  "lucide-react": "^0.3.0"
}
```

### Forms & Validation

```json
{
  "react-hook-form": "^7.0.0",
  "@hookform/resolvers": "^3.0.0",
  "zod": "^3.0.0"
}
```

### Data Fetching & State

```json
{
  "@tanstack/react-query": "^5.0.0",
  "axios": "^1.0.0"
}
```

### Auth (nếu dùng NextAuth)

```json
{
  "next-auth": "^4.0.0"
}
```

### Dev Tools

```json
{
  "eslint": "^8.0.0",
  "eslint-config-next": "^14.0.0",
  "prettier": "^3.0.0",
  "@types/node": "^20.0.0",
  "@types/react": "^18.0.0"
}
```

---

## 4. Dependencies — Backend (NuGet)

### Core ASP.NET

```xml
<PackageReference Include="Microsoft.AspNetCore.OpenApi" Version="10.*" />
<PackageReference Include="Scalar.AspNetCore" Version="2.*" />
```

### ORM & Database

```xml
<PackageReference Include="Microsoft.EntityFrameworkCore" Version="10.*" />
<PackageReference Include="Npgsql.EntityFrameworkCore.PostgreSQL" Version="10.*" />
<PackageReference Include="Microsoft.EntityFrameworkCore.Design" Version="10.*" />
```

### Auth

```xml
<PackageReference Include="Microsoft.AspNetCore.Authentication.JwtBearer" Version="10.*" />
<PackageReference Include="Microsoft.AspNetCore.Identity.EntityFrameworkCore" Version="10.*" />
```

### Application Layer

```xml
<PackageReference Include="MediatR" Version="12.*" />
<PackageReference Include="FluentValidation.AspNetCore" Version="11.*" />
<PackageReference Include="FluentValidation.DependencyInjectionExtensions" Version="11.*" />
<PackageReference Include="Mapster" Version="10.*" />
<PackageReference Include="MapsterMapper" Version="10.*" />
```

### Cache & Messaging

```xml
<PackageReference Include="StackExchange.Redis" Version="2.*" />
<PackageReference Include="Microsoft.Extensions.Caching.StackExchangeRedis" Version="10.*" />
```

### Background Jobs

```xml
<PackageReference Include="Hangfire.AspNetCore" Version="1.*" />
<PackageReference Include="Hangfire.PostgreSql" Version="1.*" />
```

### Logging

```xml
<PackageReference Include="Serilog.AspNetCore" Version="8.*" />
<PackageReference Include="Serilog.Sinks.Console" Version="5.*" />
<PackageReference Include="Serilog.Sinks.File" Version="5.*" />
```

### Testing

```xml
<PackageReference Include="xunit" Version="2.*" />
<PackageReference Include="xunit.runner.visualstudio" Version="2.*" />
<PackageReference Include="Moq" Version="4.*" />
<PackageReference Include="FluentAssertions" Version="6.*" />
<PackageReference Include="Microsoft.AspNetCore.Mvc.Testing" Version="10.*" />
<PackageReference Include="coverlet.collector" Version="6.*" />
```

### Monitoring

```xml
<PackageReference Include="Sentry.AspNetCore" Version="6.*" />
```

---

## 5. Môi Trường Phát Triển

### Yêu cầu tối thiểu

| Tool | Phiên bản |
|---|---|
| Node.js | 20 LTS |
| .NET SDK | 10.0 |
| Docker Desktop | 4.x |
| Git | 2.x |
| VS Code | latest |

### Extensions VS Code khuyến nghị

```json
// .vscode/extensions.json
{
  "recommendations": [
    "ms-dotnettools.csdevkit",
    "bradlc.vscode-tailwindcss",
    "esbenp.prettier-vscode",
    "ms-vscode.vscode-typescript-next",
    "GraphQL.vscode-graphql-syntax",
    "mikestead.dotenv"
  ]
}
```

### Docker Compose local dev

```yaml
# docker-compose.dev.yml
services:
  postgres:
    image: postgres:15-alpine
    environment:
      POSTGRES_DB: phatnguoi_dev
      POSTGRES_USER: dev
      POSTGRES_PASSWORD: dev123
    ports:
      - "5432:5432"

  redis:
    image: redis:7-alpine
    ports:
      - "6379:6379"
```

Chạy local: `docker compose -f docker-compose.dev.yml up -d`
