# System Design — Web Tra Cứu Phạt Nguội

## 1. Tổng quan kiến trúc

```mermaid
graph TD
    User["Người dùng (Browser)"]
    NextJS["Next.js 14\n(Vercel)"]
    DOTNET[".NET 10 Web API\n(Docker / VPS)"]
    PG["PostgreSQL\n(Supabase / Neon)"]
    Redis["Redis Cache\n(Upstash / self-hosted)"]
    PartnerAPI["Partner API\n(Tra cứu phạt nguội)"]
    Email["Email Service\n(Resend / SendGrid)"]

    User -->|HTTPS| NextJS
    NextJS -->|REST / JSON / JWT| DOTNET
    DOTNET -->|SQL| PG
    DOTNET -->|GET / SET| Redis
    DOTNET -->|HTTP| PartnerAPI
    DOTNET -->|SMTP / API| Email
```

### Mô tả các component

| Component | Công nghệ | Vai trò |
|---|---|---|
| **Frontend** | Next.js 14 (App Router) | SSR/SSG, render giao diện, SEO |
| **Backend API** | .NET 10 ASP.NET Core (Clean Architecture) | Business logic, xác thực, tổng hợp dữ liệu |
| **Database** | PostgreSQL (managed) | Lưu trữ users, lịch sử tra cứu, blog, affiliate |
| **Cache** | Redis | Cache kết quả tra cứu (TTL 1 giờ), giảm tải partner API |
| **Partner API** | Third-party HTTP API | Nguồn dữ liệu phạt nguội chính thức |
| **Email Service** | Resend / SendGrid | Gửi thông báo phạt nguội theo subscription |

---

## 2. Data Flow — Tra cứu biển số xe

### Sequence diagram

```mermaid
sequenceDiagram
    actor User
    participant FE as Next.js (FE)
    participant API as .NET API
    participant Cache as Redis
    participant Partner as Partner API
    participant DB as PostgreSQL

    User->>FE: Nhập biển số xe
    FE->>API: GET /api/tra-cuu?bien-so={plate}
    API->>Cache: GET cache:{plate}

    alt Cache HIT (TTL còn hiệu lực)
        Cache-->>API: Trả về dữ liệu cached
        API-->>FE: 200 OK (source: cache)
    else Cache MISS
        API->>Partner: GET /violations?plate={plate}
        Partner-->>API: Dữ liệu vi phạm
        API->>Cache: SET cache:{plate} EX 3600
        API->>DB: INSERT lookup_history (optional)
        API-->>FE: 200 OK (source: partner)
    end

    FE->>User: Render kết quả + affiliate widgets
```

### Mô tả từng bước

1. **User nhập biển số** — Form trên Next.js, validate format biển số phía client trước khi gọi API.
2. **Next.js gọi .NET API** — Server Action hoặc API Route gọi `GET /api/tra-cuu?bien-so=<plate>` kèm JWT (nếu user đã đăng nhập).
3. **Kiểm tra Redis cache** — Key: `tracuu:{plate}`, TTL: 3600 giây (1 giờ). Nếu hit, trả về ngay, tiết kiệm 1 lần gọi partner API.
4. **Cache MISS → Gọi Partner API** — .NET API gọi HTTP đến partner, nhận JSON kết quả vi phạm.
5. **Lưu cache + trả kết quả** — Lưu vào Redis với TTL 1h, ghi log lookup history (nếu cần analytics), trả về cho Next.js.
6. **Next.js render kết quả** — SSR render kết quả vi phạm, hiển thị affiliate widgets (bảo hiểm, dịch vụ nộp phạt...).

---

## 3. Data Flow — Đăng ký nhận thông báo

```mermaid
sequenceDiagram
    actor User
    participant FE as Next.js (FE)
    participant API as .NET API
    participant DB as PostgreSQL
    participant Queue as Background Job
    participant Email as Email Service

    User->>FE: Nhập biển số + email đăng ký
    FE->>API: POST /api/notifications/subscribe
    API->>DB: INSERT subscription(plate, email, user_id)
    API-->>FE: 201 Created
    FE-->>User: Xác nhận đăng ký thành công

    Note over Queue: Cron job chạy mỗi ngày
    Queue->>DB: SELECT subscriptions
    Queue->>API: Tra cứu từng biển số
    Queue->>DB: So sánh với kết quả cũ
    alt Có vi phạm mới
        Queue->>Email: Gửi email thông báo
        Queue->>DB: UPDATE last_notified
    end
```

---

## 4. Non-Functional Requirements

### 4.1 Performance

| Metric | Target |
|---|---|
| API response time (cache hit) | < 200ms (p95) |
| API response time (cache miss) | < 2s (p95, phụ thuộc partner API) |
| Page load (LCP) | < 2.5s |
| Concurrent users | 500+ (Phase 1) |

### 4.2 Availability

- **Frontend (Vercel):** 99.9% uptime (SLA của Vercel).
- **Backend (VPS):** Deploy với Docker, restart policy `always`. Target 99.5% uptime Phase 1.
- **Database (Supabase/Neon):** Managed service, built-in replication.
- **Redis:** Upstash (serverless, HA) hoặc self-hosted với persistence.

### 4.3 Security

- Tất cả traffic qua HTTPS (TLS 1.2+).
- JWT token cho authenticated endpoints, refresh token lưu httpOnly cookie.
- Input validation và sanitization trước khi gọi partner API.
- Rate limiting per IP để tránh abuse (xem mục 6).
- Secrets quản lý qua environment variables (không hardcode).
- OWASP Top 10 awareness: SQL injection (EF Core parameterized), XSS (React escaping), CSRF (SameSite cookie).

---

## 5. API Communication

### Giao thức

- **FE → BE:** REST over HTTPS, request/response body là JSON.
- **BE → Partner API:** HTTP (tùy partner, thường REST/JSON hoặc SOAP).
- **BE → Redis:** Redis protocol (StackExchange.Redis).
- **BE → PostgreSQL:** TCP (Npgsql / EF Core).

### Authentication

```
Client                  .NET API
  |                        |
  |-- POST /auth/login --> |
  |<-- { accessToken,  --- |
  |      refreshToken }    |
  |                        |
  |-- GET /api/... ------> |
  |   Authorization:       |
  |   Bearer <accessToken> |
  |<-- 200 OK ------------ |
```

- **Access Token:** JWT, TTL 15 phút, signed bằng HMAC-SHA256 hoặc RS256.
- **Refresh Token:** Opaque token, TTL 7 ngày, lưu httpOnly cookie, xoay vòng mỗi lần dùng.
- **Anonymous users:** Các endpoint tra cứu không bắt buộc đăng nhập, nhưng bị rate limit chặt hơn.

### Request/Response Format

```json
// Request
GET /api/tra-cuu?bien-so=51A-12345
Authorization: Bearer <token>

// Response thành công
{
  "success": true,
  "data": {
    "bienSo": "51A-12345",
    "viPham": [...],
    "cachedAt": "2024-01-15T10:00:00Z",
    "source": "cache"
  }
}

// Response lỗi
{
  "success": false,
  "error": {
    "code": "PARTNER_UNAVAILABLE",
    "message": "Không thể kết nối đến hệ thống tra cứu. Vui lòng thử lại sau."
  }
}
```

---

## 6. CORS Policy

```csharp
// Cấu hình trong Program.cs
builder.Services.AddCors(options =>
{
    options.AddPolicy("FrontendPolicy", policy =>
    {
        policy.WithOrigins(
            "https://phat-nguoi.vn",          // Production
            "https://*.vercel.app",            // Preview deployments
            "http://localhost:3000"            // Local dev
        )
        .AllowAnyMethod()
        .AllowAnyHeader()
        .AllowCredentials();                   // Cần cho cookie refresh token
    });
});
```

- Chỉ whitelist domain cụ thể, không dùng `AllowAnyOrigin()` khi `AllowCredentials()`.
- Preview deployments của Vercel được allow để team FE test được.

---

## 7. Rate Limiting Strategy

### Cấu hình theo loại endpoint

| Endpoint | Anonymous | Authenticated | Notes |
|---|---|---|---|
| `GET /api/tra-cuu` | 10 req/phút/IP | 60 req/phút/user | Core feature |
| `POST /auth/*` | 5 req/phút/IP | — | Chống brute force |
| `POST /api/notifications/*` | 3 req/phút/IP | 10 req/phút/user | Chống spam sub |
| `GET /api/blog/*` | 100 req/phút/IP | 200 req/phút/user | Public content |

### Implementation

- Dùng **ASP.NET Core Rate Limiting** (built-in .NET 7+) với `SlidingWindowLimiter`.
- Lưu rate limit state trong Redis để hoạt động đúng khi scale nhiều instance.
- Response khi bị limit: `429 Too Many Requests` + header `Retry-After: <seconds>`.

```csharp
// Ví dụ cấu hình sliding window
builder.Services.AddRateLimiter(options =>
{
    options.AddSlidingWindowLimiter("tra-cuu-anonymous", opt =>
    {
        opt.Window = TimeSpan.FromMinutes(1);
        opt.SegmentsPerWindow = 6;
        opt.PermitLimit = 10;
        opt.QueueLimit = 0;
    });
});
```
