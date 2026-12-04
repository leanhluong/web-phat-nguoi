# Backend Clean Architecture Design — TrafficVioCheck

> Status: Approved
> Date: 2026-04-13

## Overview

Backend API cho website tra cứu phạt nguội (TrafficVioCheck). Monolith API dùng Clean Architecture với 4 layers, sẵn sàng migrate sang microservice ở phase sau.

## Architecture Decision

**Pattern:** Clean Architecture (4 projects)
- `TrafficVioCheck.Domain` — entities, interfaces, enums, exceptions (không phụ thuộc gì)
- `TrafficVioCheck.Application` — CQRS handlers, validators, DTOs (phụ thuộc Domain)
- `TrafficVioCheck.Infrastructure` — EF Core, Redis, external APIs, email (phụ thuộc Application)
- `TrafficVioCheck.WebApi` — controllers, middleware, DI wiring (phụ thuộc Application + Infrastructure)

**Dependency flow:** `WebApi → Application → Domain` | `Infrastructure → Application`

## Tech Stack

| Hạng mục | Lựa chọn |
|---|---|
| Framework | .NET 10, ASP.NET Core Web API |
| CQRS | MediatR 12 |
| Object Mapping | Mapster 7 |
| Validation | FluentValidation 11 |
| ORM | EF Core 10 + Npgsql |
| Auth | ASP.NET Core Identity + JWT Bearer |
| Cache | StackExchange.Redis |
| Background Jobs | Hangfire (recurring job gửi thông báo phạt mới) |
| Logging | Serilog |
| API Docs | Scalar (built-in .NET 10 OpenAPI) |
| API Style | Controller-based |
| Testing | xUnit + Moq + FluentAssertions |

## Background Job Strategy

Dùng **Hangfire** cho scheduled notification job:
- Recurring job chạy mỗi ngày, query tất cả active subscriptions
- So sánh kết quả tra cứu mới vs lần cuối notify
- Nếu có vi phạm mới → gửi email qua IEmailService
- Hangfire Dashboard expose tại `/hangfire` (admin only)
- Job state lưu vào PostgreSQL (dùng chung connection string)

## Domain Entities

- `ApplicationUser` (extends IdentityUser<Guid>) — nằm trong Infrastructure
- `UserPlate` — biển số đã lưu của user
- `Subscription` — đăng ký nhận thông báo (không cần account)
- `SearchHistory` — lịch sử tra cứu
- `ViolationCache` — cache kết quả từ partner API (PostgreSQL backup)
- `BlogPost`, `BlogCategory` — blog CMS
- `AffiliateClick` — tracking click affiliate
- `AnalyticsEvent` — server-side event tracking

## API Modules

| Module | Endpoints chính |
|---|---|
| TracCuu | GET /api/tracuu, GET /api/tracuu/history |
| Auth | POST /api/auth/register, login, refresh, logout |
| Users | GET/PUT /api/users/me, GET/POST/DELETE /api/users/me/bienso |
| Subscriptions | POST/GET/DELETE /api/subscriptions |
| Blog | CRUD /api/blog/posts |
| Analytics | POST /api/analytics/events |
| Health | GET /api/health |

## Response Envelope

Tất cả responses wrap trong:
```json
{ "success": true, "data": {}, "error": null, "meta": { "timestamp": "", "requestId": "" } }
```

## Infrastructure Notes

- Redis là primary cache (TTL 4h per biển số)
- PostgreSQL `violation_cache` là secondary cache (fallback khi Redis miss)
- Rate limiting dùng ASP.NET Core built-in `SlidingWindowLimiter`, state lưu Redis
- Secrets qua environment variables / appsettings.{env}.json
- Local dev: Docker Compose chạy PostgreSQL 16 + Redis 7
