---
doc_type:     dev_checklist
version:      1.0
last_updated: 2026-04-13
owner:        "@dev-team"
status:       active
---

# Phạt Nguội Web — API Development Checker

> Tài liệu này là **checklist triển khai** toàn bộ 23 endpoints theo thứ tự ưu tiên.
> Đánh dấu `[x]` khi endpoint đã implement + test xong.
> Không bỏ qua phase — phase sau phụ thuộc vào phase trước.

**Legend:**
- `[ ]` Chưa làm · `[x]` Xong · `[-]` Bỏ qua / Not applicable
- Độ phức tạp: `S` Small · `M` Medium · `L` Large · `XL` Extra Large
- Auth: `🌐` Public · `🔒` Bearer (JWT)

---

## Thứ tự ưu tiên tổng quan

```
Phase 0  — Foundation              (infra, entities, migrations, middleware)
Phase 1  — Health & Infrastructure  (3 endpoints — cần có để monitor và deploy)
Phase 2  — Auth Core                (4 endpoints — gateway cho mọi tính năng có auth)
Phase 3  — Tra Cứu Core             (2 endpoints — tính năng chính của sản phẩm)
Phase 4  — User Management          (5 endpoints — quản lý tài khoản, biển số)
Phase 5  — Subscriptions            (3 endpoints — thông báo, phụ thuộc tra cứu)
Phase 6  — Blog & Content           (5 endpoints — SEO, không block core)
Phase 7  — Analytics                (1 endpoint  — tracking, last priority)
```

**Total: 23 endpoints**

---

## Phase 0 — Foundation

> **Không phải endpoint.** Phải xong trước khi viết bất kỳ dòng handler nào.

### 0.1 Project & Infrastructure
- [ ] Solution setup (`.NET 8 WebAPI` + `xUnit` test project)
- [ ] `Next.js 14` frontend project (App Router, TypeScript, Tailwind)
- [ ] `docker-compose.dev.yml` (PostgreSQL 16 + Redis 7)
- [ ] Global exception handler middleware
- [ ] JWT Authentication middleware
- [ ] Response envelope middleware (`success`, `data`, `error`, `meta`)
- [ ] Rate limiting middleware (ASP.NET Core Rate Limiting)
- [ ] CORS policy (whitelist Vercel domains)
- [ ] Swagger / OpenAPI setup
- [ ] Logging (Serilog → Console + File)

### 0.2 Domain Entities
- [ ] `User` : BaseEntity
- [ ] `RefreshToken` : BaseEntity
- [ ] `UserPlate` : BaseEntity
- [ ] `Subscription` : BaseEntity
- [ ] `SearchHistory` : BaseEntity
- [ ] `ViolationCache` : BaseEntity
- [ ] `BlogPost` : BaseEntity
- [ ] `BlogCategory` : BaseEntity
- [ ] `PostCategory` (join table)
- [ ] `AffiliateClick` : BaseEntity
- [ ] `AnalyticsEvent` : BaseEntity

### 0.3 EF Core Configurations
- [ ] `UserConfiguration`
- [ ] `RefreshTokenConfiguration`
- [ ] `UserPlateConfiguration`
- [ ] `SubscriptionConfiguration`
- [ ] `SearchHistoryConfiguration`
- [ ] `ViolationCacheConfiguration`
- [ ] `BlogPostConfiguration`
- [ ] `BlogCategoryConfiguration`
- [ ] `AnalyticsEventConfiguration`

### 0.4 Database Migration
- [ ] Initial schema migration
- [ ] Seed data: Admin user mặc định
- [ ] Indexes: `users.email`, `user_plates.(user_id, bienso)`, `violation_cache.bienso`, `blog_posts.slug`

### 0.5 Infrastructure Services
- [ ] `IViolationProvider` interface + `MockViolationProvider`
- [ ] `ICacheService` interface + `RedisCacheService`
- [ ] `IJwtTokenService` + `JwtTokenService`
- [ ] `IPasswordService` + `BCryptPasswordService`
- [ ] `IEmailService` + `ResendEmailService`

---

## Phase 1 — Health & Infrastructure

> Cần implement trước để CI/CD và monitoring hoạt động từ ngày đầu.

| # | Method | Path | Auth | Độ phức tạp | Status |
|---|--------|------|------|-------------|--------|
| 1 | `GET` | `/api/health` | 🌐 | S | [ ] |
| 2 | `GET` | `/api/health/live` | 🌐 | S | [ ] |
| 3 | `GET` | `/api/health/ready` | 🌐 | M | [ ] |

**Dependencies:**
- Phase 0 Foundation phải xong (cần kết nối DB và Redis để check)

**Notes:**
- `/health` trả về status tổng hợp (database + redis + partnerApi)
- `/health/live` chỉ check process còn sống (Kubernetes liveness probe)
- `/health/ready` check đầy đủ dependencies (Kubernetes readiness probe)
- Chỉ trả về 503 nếu `database` hoặc `redis` down; `partnerApi` error → vẫn `degraded` 200

---

## Phase 2 — Auth Core

> Phải xong trước Phase 4 (User) và bất kỳ endpoint nào cần `[Authorize]`.

| # | Method | Path | Auth | Độ phức tạp | Status |
|---|--------|------|------|-------------|--------|
| 4 | `POST` | `/api/auth/register` | 🌐 | M | [ ] |
| 5 | `POST` | `/api/auth/login` | 🌐 | M | [ ] |
| 6 | `POST` | `/api/auth/refresh` | 🌐 | M | [ ] |
| 7 | `POST` | `/api/auth/logout` | 🔒 | S | [ ] |

**Dependencies:**
- `User` entity + `RefreshToken` entity (Phase 0)
- `IJwtTokenService`, `IPasswordService` (Phase 0)
- `IEmailService` (Phase 0) — gửi email verify sau register

**Notes:**
- `accessToken` TTL: 15 phút; `refreshToken` TTL: 30 ngày
- Refresh token rotation: token cũ bị revoke khi refresh, token mới được cấp
- Reuse detection: nếu dùng lại refresh token đã revoke → revoke toàn bộ session
- Register → gửi email verify; tài khoản chưa verify vẫn đăng nhập được (`isVerified: false`)
- Password validation: ≥8 ký tự, có chữ hoa + số

---

## Phase 3 — Tra Cứu Core

> Tính năng cốt lõi của sản phẩm. Phải hoạt động trước khi launch.

| # | Method | Path | Auth | Độ phức tạp | Status |
|---|--------|------|------|-------------|--------|
| 8 | `GET` | `/api/tracuu` | 🌐 | L | [ ] |
| 9 | `GET` | `/api/tracuu/history` | 🌐 | M | [ ] |

**Dependencies:**
- `ViolationCache` entity, `SearchHistory` entity (Phase 0)
- `IViolationProvider` + `ICacheService` (Phase 0)
- Auth middleware (Phase 2) — để ghi `user_id` vào history nếu đăng nhập

**Notes:**
- Biển số normalize trước khi tra cứu: uppercase, trim, bỏ dấu cách
- Cache TTL: 4 giờ; luôn ghi `SearchHistory` kể cả cache hit
- Rate limit strict: 10 req/phút per IP
- Fallback nếu partner API down: trả về cache cũ nếu có, không có thì 503
- `/api/tracuu/history` chỉ trả metadata (không trả chi tiết vi phạm)

---

## Phase 4 — User Management

> Quản lý tài khoản và biển số đã lưu. Phụ thuộc Auth Core.

| # | Method | Path | Auth | Độ phức tạp | Status |
|---|--------|------|------|-------------|--------|
| 10 | `GET` | `/api/users/me` | 🔒 | S | [ ] |
| 11 | `PUT` | `/api/users/me` | 🔒 | S | [ ] |
| 12 | `GET` | `/api/users/me/bienso` | 🔒 | S | [ ] |
| 13 | `POST` | `/api/users/me/bienso` | 🔒 | M | [ ] |
| 14 | `DELETE` | `/api/users/me/bienso/{id}` | 🔒 | S | [ ] |

**Dependencies:**
- Phase 2 Auth Core (JWT middleware)
- `UserPlate` entity (Phase 0)

**Notes:**
- `PUT /users/me`: không cho đổi email hay password (cần flow riêng)
- `POST /users/me/bienso`: tối đa 5 biển số per user; trùng biển số → 409
- `DELETE /users/me/bienso/{id}`: phải verify plate thuộc về user đang đăng nhập (tránh IDOR)

---

## Phase 5 — Subscriptions (Thông báo)

> Đăng ký nhận thông báo không cần tài khoản. Phụ thuộc Tra Cứu (kiểm tra biển số hợp lệ).

| # | Method | Path | Auth | Độ phức tạp | Status |
|---|--------|------|------|-------------|--------|
| 15 | `POST` | `/api/subscriptions` | 🌐 | L | [ ] |
| 16 | `DELETE` | `/api/subscriptions/{id}` | 🌐 | S | [ ] |
| 17 | `GET` | `/api/subscriptions` | 🌐 | S | [ ] |

**Dependencies:**
- `Subscription` entity (Phase 0)
- `IEmailService` (Phase 0) — gửi email xác nhận
- Phase 3 Tra Cứu — validate biển số hợp lệ trước khi tạo subscription

**Notes:**
- Subscription chỉ active sau khi user click link verify trong email
- `token` trong DB dùng cho unsubscribe (không cần auth)
- `DELETE` dùng token query param, không phải Authorization header
- Cần background job (`ViolationCheckJob`) chạy định kỳ (6h/lần) để check và gửi alert

---

## Phase 6 — Blog & Content

> Content marketing cho SEO. Không block core features.

| # | Method | Path | Auth | Permission | Độ phức tạp | Status |
|---|--------|------|------|------------|-------------|--------|
| 18 | `GET` | `/api/blog/posts` | 🌐 | — | M | [ ] |
| 19 | `GET` | `/api/blog/posts/{slug}` | 🌐 | — | S | [ ] |
| 20 | `POST` | `/api/blog/posts` | 🔒 | `role:admin` | M | [ ] |
| 21 | `PUT` | `/api/blog/posts/{id}` | 🔒 | `role:admin` | M | [ ] |
| 22 | `DELETE` | `/api/blog/posts/{id}` | 🔒 | `role:admin` | S | [ ] |

**Dependencies:**
- Phase 2 Auth Core (admin role check)
- `BlogPost`, `BlogCategory`, `PostCategory` entities (Phase 0)

**Notes:**
- `GET /blog/posts`: chỉ trả `published` posts; hỗ trợ filter `category` + full-text search `q`
- `POST/PUT/DELETE`: require `role: admin` (403 nếu không đủ quyền)
- `DELETE`: soft delete (set `status: archived`, không xóa DB)
- `slug` auto-generate từ `title` khi không truyền (chuyển đổi tiếng Việt)
- `status`: `draft` | `published` | `archived`

---

## Phase 7 — Analytics

> Server-side event tracking. Implement cuối cùng, không block gì cả.

| # | Method | Path | Auth | Độ phức tạp | Status |
|---|--------|------|------|-------------|--------|
| 23 | `POST` | `/api/analytics/events` | 🌐 | — | M | [ ] |

**Dependencies:**
- `AnalyticsEvent` entity (Phase 0)

**Notes:**
- Fire-and-forget: trả về 202 Accepted ngay, save async (không block response)
- Rate limit: 100 events/phút per session
- Không lưu PII: biển số phải mask trước khi lưu (`51A-***45`)
- IP address lấy từ server-side headers, không nhận từ client
- Optional: forward lên GA4 Measurement Protocol

---

## Progress Summary

| Phase | Endpoints | Done | Progress |
|-------|-----------|------|----------|
| 0 — Foundation | (infra) | ⬜ | `░░░░░░░░░░` |
| 1 — Health & Infrastructure | 3 | 0 | `░░░░░░░░░░` |
| 2 — Auth Core | 4 | 0 | `░░░░░░░░░░` |
| 3 — Tra Cứu Core | 2 | 0 | `░░░░░░░░░░` |
| 4 — User Management | 5 | 0 | `░░░░░░░░░░` |
| 5 — Subscriptions | 3 | 0 | `░░░░░░░░░░` |
| 6 — Blog & Content | 5 | 0 | `░░░░░░░░░░` |
| 7 — Analytics | 1 | 0 | `░░░░░░░░░░` |
| **Total** | **23** | **0** | `░░░░░░░░░░` |

---

## Dependency Graph

```
Phase 0 (Foundation)
    ├── Phase 1 (Health)           ← cần DB + Redis connection
    ├── Phase 2 (Auth Core)        ← cần User entity, JWT service
    │       ├── Phase 3 (Tra Cứu) ← cần auth middleware (ghi user_id)
    │       │       └── Phase 5 (Subscriptions) ← cần validate biển số
    │       ├── Phase 4 (User)     ← cần JWT middleware
    │       └── Phase 6 (Blog)     ← cần admin role check
    └── Phase 7 (Analytics)        ← độc lập, implement cuối
```

---

*Phạt Nguội Web API Dev Checker v1.0 · 2026-04-13 · 23 endpoints · 7 phases*
