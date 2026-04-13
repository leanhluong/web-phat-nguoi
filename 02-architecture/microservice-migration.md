# Kế Hoạch Migration Lên Microservices

> ⚠️ **Tài liệu này mô tả lộ trình TƯƠNG LAI.** Hệ thống hiện tại sử dụng kiến trúc Monolith. Chỉ tham khảo khi team quyết định scale.

## 1. Tại Sao Bắt Đầu Bằng Monolith?

Phase 1 dùng một project .NET API duy nhất chứa tất cả domain modules. Đây là quyết định có chủ đích.

### Lợi ích của Monolith-First

| Lý do | Giải thích |
|---|---|
| **Phát triển nhanh hơn** | Không cần thiết lập network, service discovery, distributed tracing từ đầu |
| **Team nhỏ** | 3 người không đủ bandwidth để vận hành 5+ services cùng lúc |
| **Chưa biết bounded context** | Tách service sai sẽ tốn công refactor sau; monolith cho phép refactor dễ hơn |
| **Ít infra hơn** | 1 container, 1 database, 1 deployment pipeline |
| **Dễ debug** | Stack trace hoàn chỉnh, không cần trace qua nhiều service |

### Nguyên tắc: "Monolith modular"

Dù là monolith, code phải được tổ chức theo module rõ ràng ngay từ đầu:

```
src/
├── Modules/
│   ├── TraCuu/
│   │   ├── Commands/
│   │   ├── Queries/
│   │   ├── Entities/
│   │   └── TraCuuModule.cs
│   ├── User/
│   ├── Notification/
│   ├── Blog/
│   ├── Affiliate/
│   └── Analytics/
└── Common/
    ├── Infrastructure/
    └── Shared/
```

Module nào cũng tự đăng ký service của mình vào DI container thông qua `IModule`. Khi tách microservice, chỉ cần move folder ra project mới.

---

## 2. Khi Nào Nên Migrate?

### Traffic thresholds

| Dấu hiệu | Ngưỡng gợi ý |
|---|---|
| API response time tăng dù đã optimize | p95 > 1s liên tục |
| CPU của VPS thường xuyên > 70% | Cao điểm > 80% kéo dài |
| Database connections bão hòa | Connection pool > 80% utilization |
| Concurrent users | > 1.000 DAU hoặc > 100 req/s |

### Team size thresholds

| Dấu hiệu | Ngưỡng gợi ý |
|---|---|
| Merge conflicts thường xuyên | > 5 conflict/tuần trên cùng file |
| Deploy một feature ảnh hưởng feature khác | Xảy ra > 2 lần/tháng |
| Team size tăng | > 6 developer cùng làm backend |

### Business thresholds

- Cần deploy độc lập cho một module (ví dụ: blog cần deploy riêng vì SEO requirements).
- Cần scale riêng module tra cứu mà không scale toàn bộ monolith.
- Đối tác yêu cầu SLA riêng cho notification service.

---

## 3. Migration Strategy: Strangler Fig Pattern

```mermaid
graph LR
    subgraph "Phase 1 - Monolith"
        M[".NET Monolith\n(tất cả modules)"]
    end

    subgraph "Phase 2 - Strangler Fig bắt đầu"
        GW["API Gateway\n(YARP / Nginx)"]
        TC["tra-cuu-service\n(tách ra)"]
        M2[".NET Monolith\n(còn lại)"]
        GW --> TC
        GW --> M2
    end

    subgraph "Phase 3 - Microservices đầy đủ"
        GW2["API Gateway\n(YARP)"]
        S1["tra-cuu-service"]
        S2["user-service"]
        S3["notification-service"]
        S4["blog-service"]
        MQ["RabbitMQ"]
        GW2 --> S1
        GW2 --> S2
        GW2 --> S3
        GW2 --> S4
        S1 -.->|async event| MQ
        MQ -.->|consume| S3
    end
```

### Nguyên tắc Strangler Fig

1. **Không viết lại từ đầu** — Extract từng module ra thành service riêng, monolith vẫn chạy song song.
2. **API Gateway là pivot** — Route request đến service mới hoặc monolith cũ tùy theo module đã tách chưa.
3. **Tách từng service một** — Không tách tất cả cùng lúc.
4. **Feature flag / canary** — Rollout dần, roll back dễ nếu có vấn đề.

---

## 4. Kế Hoạch Migration Từng Bước

### Step 1: Tách `tra-cuu-service` (ưu tiên cao nhất)

**Lý do tách trước:** Module có traffic cao nhất, logic đơn giản (cache + gọi partner API), ít dependency vào module khác.

**Công việc:**

- [ ] Tạo project `TraCuuService` (.NET Web API mới).
- [ ] Move toàn bộ code trong `Modules/TraCuu/` sang project mới.
- [ ] Tạo Dockerfile riêng cho service.
- [ ] Cấu hình kết nối Redis riêng (hoặc dùng chung Redis instance).
- [ ] Cài YARP hoặc cấu hình Nginx upstream cho route `/api/tra-cuu/*`.
- [ ] Smoke test: tra cứu thực tế qua API Gateway.
- [ ] Tắt module TraCuu trong monolith sau khi verify.

**Ước tính:** 3–5 ngày dev.

---

### Step 2: Tách `user-service`

**Lý do:** User management là cross-cutting concern, tách ra giúp các service khác dùng JWT chung dễ hơn.

**Công việc:**

- [ ] Tạo project `UserService`.
- [ ] Move `Modules/User/` + ASP.NET Core Identity setup.
- [ ] Cấu hình JWT signing key chia sẻ giữa các services (dùng chung secret hoặc JWKS endpoint).
- [ ] Tạo database riêng cho user data (`user_db`).
- [ ] Migrate dữ liệu user từ shared DB sang `user_db`.
- [ ] Cập nhật API Gateway route `/api/auth/*` và `/api/users/*`.
- [ ] Các service khác verify JWT bằng public key từ `user-service/.well-known/jwks.json`.

**Ước tính:** 5–7 ngày dev.

---

### Step 3: Tách `notification-service`

**Lý do:** Notification thường chạy async (cron job, background worker), tách ra giúp scale độc lập và không block main API.

**Công việc:**

- [ ] Tạo project `NotificationService` (Worker Service hoặc Web API + background worker).
- [ ] Move `Modules/Notification/` + email sending logic.
- [ ] Tạo `notification_db` riêng cho subscriptions.
- [ ] Cài RabbitMQ (hoặc dùng Hangfire trước nếu muốn đơn giản hơn).
- [ ] `tra-cuu-service` publish event `ViolationFound` → RabbitMQ.
- [ ] `notification-service` consume event, gửi email.
- [ ] Expose REST endpoint để quản lý subscription qua API Gateway.

**Ước tính:** 5–8 ngày dev.

---

### Step 4: Thêm API Gateway (YARP)

**YARP** (Yet Another Reverse Proxy) là reverse proxy viết bằng .NET, phù hợp khi team quen .NET.

**Công việc:**

- [ ] Tạo project `ApiGateway` với YARP.
- [ ] Cấu hình routing rules cho từng service.
- [ ] Centralize: Rate limiting, Authentication middleware, Request logging.
- [ ] Health check aggregation (`/health`).
- [ ] Cập nhật Nginx chỉ trỏ vào API Gateway thay vì từng service.

**Cấu hình YARP mẫu:**

```json
{
  "ReverseProxy": {
    "Routes": {
      "tra-cuu-route": {
        "ClusterId": "tra-cuu-cluster",
        "Match": { "Path": "/api/tra-cuu/{**catch-all}" }
      },
      "user-route": {
        "ClusterId": "user-cluster",
        "Match": { "Path": "/api/auth/{**catch-all}" }
      }
    },
    "Clusters": {
      "tra-cuu-cluster": {
        "Destinations": {
          "default": { "Address": "http://tra-cuu-service:8080/" }
        }
      },
      "user-cluster": {
        "Destinations": {
          "default": { "Address": "http://user-service:8080/" }
        }
      }
    }
  }
}
```

**Ước tính:** 3–4 ngày dev.

---

### Step 5: Thêm Message Queue (RabbitMQ)

**Khi nào cần:** Khi có ít nhất 2 service cần giao tiếp async (notification-service consume events từ các service khác).

**Công việc:**

- [ ] Deploy RabbitMQ (Docker hoặc CloudAMQP free tier).
- [ ] Thêm `MassTransit` (abstraction trên RabbitMQ) vào các services.
- [ ] Định nghĩa contracts (events, commands) trong shared `Contracts` project.
- [ ] Implement publisher ở tra-cuu-service, consumer ở notification-service.
- [ ] Dead Letter Queue cho messages failed.
- [ ] Monitoring: RabbitMQ Management UI.

**Events quan trọng:**

| Event | Publisher | Consumer |
|---|---|---|
| `ViolationFound` | tra-cuu-service | notification-service |
| `UserRegistered` | user-service | notification-service |
| `SubscriptionCreated` | notification-service | analytics-service |

**Ước tính:** 4–6 ngày dev.

---

## 5. Database Migration: Shared DB → DB Per Service

### Hiện tại (Phase 1)

```
PostgreSQL (shared)
├── users
├── plates
├── violations_cache
├── subscriptions
├── blog_posts
└── affiliate_clicks
```

### Mục tiêu (Phase 3)

```
tra_cuu_db         → violations_cache, lookup_history
user_db            → users, sessions
notification_db    → subscriptions, notification_log
blog_db            → blog_posts, categories
affiliate_db       → campaigns, clicks, conversions
analytics_db       → events (có thể dùng ClickHouse sau này)
```

### Chiến lược tách DB

**Nguyên tắc:** Không tách DB và service cùng một lúc. Tách DB trước khi service đi live.

```mermaid
graph TD
    A["Bước 1: Tạo DB mới\n(chạy song song với shared DB)"]
    B["Bước 2: Dual-write\n(write cả 2 DB trong thời gian chuyển tiếp)"]
    C["Bước 3: Backfill dữ liệu cũ sang DB mới"]
    D["Bước 4: Switch read sang DB mới"]
    E["Bước 5: Dừng dual-write, xoá bảng cũ khỏi shared DB"]

    A --> B --> C --> D --> E
```

---

## 6. Zero-Downtime Migration Checklist

### Trước khi tách service

- [ ] Module cần tách đã có unit test coverage > 70%.
- [ ] Đã đánh dấu rõ ràng các interface giữa module và phần còn lại.
- [ ] Backup database đầy đủ.
- [ ] Đã cấu hình health check endpoint cho monolith.
- [ ] Monitoring và alerting đang hoạt động.

### Trong quá trình tách

- [ ] API Gateway đã route đúng traffic.
- [ ] Service mới chạy song song với monolith (không ngắt monolith ngay).
- [ ] Test smoke: gọi trực tiếp vào service mới và qua gateway.
- [ ] Verify response giống nhau giữa service mới và monolith cũ.

### Sau khi tách

- [ ] Monitor error rate 24h sau khi switch traffic.
- [ ] Monitor latency so với baseline.
- [ ] Có runbook rollback nếu cần (chuyển traffic về monolith).
- [ ] Sau khi stable (1–2 tuần), mới disable module trong monolith.

---

## 7. Ước Tính Tổng Effort

| Step | Nội dung | Dev effort | Độ rủi ro |
|---|---|---|---|
| Step 1 | Tách tra-cuu-service | 3–5 ngày | Thấp |
| Step 2 | Tách user-service | 5–7 ngày | Trung bình |
| Step 3 | Tách notification-service | 5–8 ngày | Trung bình |
| Step 4 | API Gateway (YARP) | 3–4 ngày | Thấp |
| Step 5 | RabbitMQ async messaging | 4–6 ngày | Cao |
| **Tổng** | | **20–30 ngày** | |

> **Lưu ý:** Các bước trên chưa tính thời gian test, review, fix bug. Buffer thêm 30–50% là hợp lý.

### Gợi ý timeline

```
Tháng 1–3:   Phase 1 - Monolith hoàn chỉnh, launch production
Tháng 4–6:   Traffic tăng, monitor thấy bottleneck → bắt đầu Step 1
Tháng 7–9:   Step 2 + Step 3 + Step 4
Tháng 10+:   Step 5 khi team đủ năng lực distributed systems
```

Không nên rush migration trước khi có traffic thực tế để biết module nào thực sự cần tách.
