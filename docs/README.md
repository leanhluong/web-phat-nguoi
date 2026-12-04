# 📋 Phat Nguoi Web — Tài liệu dự án

## 🗂️ Tổng quan

**Phat Nguoi Web** (phatnguoi.web) là website tra cứu phạt nguội tích hợp affiliate và quảng cáo dành cho thị trường Việt Nam. Dự án hướng đến việc cung cấp trải nghiệm tra cứu nhanh, chính xác cho hàng triệu chủ xe ô tô và xe máy, đồng thời tạo ra dòng doanh thu bền vững thông qua các kênh affiliate (Shopee, bảo hiểm, bảo dưỡng) và quảng cáo (Momo, Zalo, Google AdSense).

Mô hình kinh doanh dựa trên partnership: đối tác cung cấp API tra cứu nhận **20%** doanh thu, dev team đảm nhiệm xây dựng sản phẩm và marketing nhận **80%**. Tech stack gồm Next.js (FE/SSR), .NET 8 Web API (BE), PostgreSQL + Redis, deploy trên Vercel + Docker/VPS.

---

## 📚 Table of Contents

### 00 — Requirements & Checklist
- [SRS — Software Requirements Specification](./00-srs/SRS.md) — 35 use cases đầy đủ, actors, functional & non-functional requirements *(đọc đầu tiên)*
- [API Development Checker](./00-srs/phatnguoi-ac-checker.md) — Checklist 23 endpoints theo thứ tự phase, tracking tiến độ implement

### 01 — Tổng quan dự án
- [Project Brief](./01-overview/project-brief.md) — Tóm tắt dự án, vấn đề giải quyết, target users, success metrics
- [Monetization](./01-overview/monetization.md) — Chi tiết các kênh kiếm tiền, revenue model, affiliate programs
- [Roadmap](./01-overview/roadmap.md) — Lộ trình 3 phase, timeline, dependency map

### 02 — Kiến trúc hệ thống
- [System Design](./02-architecture/system-design.md) — Sơ đồ kiến trúc tổng thể (Monolith), data flow, các component chính
- [Tech Stack](./02-architecture/tech-stack.md) — Lý do chọn công nghệ, trade-offs, versions
- [Microservice Migration](./02-architecture/microservice-migration.md) — ⚠️ Kế hoạch scale sang microservice *(tài liệu tương lai, chưa áp dụng)*

### 03 — Backend
- [API Contract](./03-backend/api-contract.md) — Định nghĩa đầy đủ các endpoints, request/response schema
- [Database Schema](./03-backend/database-schema.md) — ERD, table definitions, indexes, migration strategy
- [External APIs](./03-backend/external-apis.md) — Tích hợp API tra cứu phạt nguội từ đối tác, rate limits, fallback

### 04 — Frontend
- [Sitemap](./04-frontend/sitemap.md) — Cấu trúc URL toàn bộ website, routing
- [Pages Spec](./04-frontend/pages-spec.md) — Wireframe text, component breakdown từng trang
- [SEO Strategy](./04-frontend/seo-strategy.md) — On-page SEO, meta tags, structured data, content strategy

### 05 — DevOps
- [Setup Guide](./05-devops/setup-guide.md) — Hướng dẫn cài đặt môi trường dev từ đầu
- [Deployment](./05-devops/deployment.md) — CI/CD pipeline, deploy lên Vercel + Docker/VPS
- [Git Workflow](./05-devops/git-workflow.md) — Branch naming, commit convention, PR process

### 06 — Business
- [Affiliate Integration](./06-business/affiliate-integration.md) — Cách tích hợp từng chương trình affiliate, tracking links
- [Analytics Tracking](./06-business/analytics-tracking.md) — Google Analytics 4, event tracking, conversion funnel

### 📋 Implementation Plans
- [Master Plan](./superpowers/plans/2026-04-13-00-master-plan.md) — Tổng quan thứ tự thực hiện, critical path, Definition of Done
- [Plan 01 — Infrastructure Setup](./superpowers/plans/2026-04-13-01-infrastructure-setup.md)
- [Plan 02 — Tra Cứu Core](./superpowers/plans/2026-04-13-02-tracuu-core.md)
- [Plan 03 — Auth & User Management](./superpowers/plans/2026-04-13-03-auth-user.md)
- [Plan 04 — Notification & Blog](./superpowers/plans/2026-04-13-04-notification-blog.md)
- [Plan 05 — Monetization & Analytics](./superpowers/plans/2026-04-13-05-monetization-analytics.md)

---

## ⚡ Quick Start

Dành cho dev mới vào dự án — làm theo 4 bước sau:

### Bước 1 — Đọc tài liệu nền
Đọc theo thứ tự: [Project Brief](./01-overview/project-brief.md) → [Tech Stack](./02-architecture/tech-stack.md) → [System Design](./02-architecture/system-design.md)

### Bước 2 — Setup môi trường local
```bash
# Clone repo
git clone https://github.com/leanhluong/phatnguoi-web.git
cd phatnguoi-web

# Xem hướng dẫn setup đầy đủ
cat docs/05-devops/setup-guide.md
```

### Bước 3 — Hiểu API & DB
- Đọc [API Contract](./03-backend/api-contract.md) để biết các endpoint hiện có
- Đọc [Database Schema](./03-backend/database-schema.md) để hiểu data model
- Đọc [External APIs](./03-backend/external-apis.md) để biết cách tích hợp API đối tác

### Bước 4 — Bắt đầu làm việc
- Tạo branch theo format: `feature/ten-tinh-nang` hoặc `fix/ten-bug`
- Xem [Git Workflow](./05-devops/git-workflow.md) để biết quy trình PR
- Assign issue trên GitHub Projects trước khi bắt đầu code

---

## 👥 Team & Contacts

| Vai trò | Người phụ trách | Liên hệ |
|---|---|---|
| Tech Lead / BE (.NET) | _(TBD)_ | — |
| Frontend (Next.js) | _(TBD)_ | — |
| Marketing / SEO | _(TBD)_ | — |
| API Partner | _(TBD)_ | — |

> **Ghi chú:** Cập nhật bảng này khi team được xác định. Thêm Slack/Telegram/Zalo channel của team vào đây.

---

## 📁 Cấu trúc thư mục tài liệu

```
docs/
├── README.md                               ← File này
├── 00-srs/
│   ├── SRS.md                              ← Requirements (35 use cases)
│   └── phatnguoi-ac-checker.md             ← API Dev Checker (23 endpoints)
├── 01-overview/
│   ├── project-brief.md                    ← Tóm tắt dự án
│   ├── monetization.md                     ← Kế hoạch kiếm tiền
│   └── roadmap.md                          ← Lộ trình phát triển
├── 02-architecture/
│   ├── system-design.md                    ← Kiến trúc Monolith
│   ├── tech-stack.md                       ← Công nghệ sử dụng
│   └── microservice-migration.md           ← ⚠️ Kế hoạch scale (tương lai)
├── 03-backend/
│   ├── api-contract.md                     ← API endpoints
│   ├── database-schema.md                  ← Schema DB
│   └── external-apis.md                    ← API bên thứ 3
├── 04-frontend/
│   ├── sitemap.md                          ← Cấu trúc URL
│   ├── pages-spec.md                       ← Spec từng trang
│   └── seo-strategy.md                     ← Chiến lược SEO
├── 05-devops/
│   ├── setup-guide.md                      ← Cài đặt môi trường
│   ├── deployment.md                       ← Quy trình deploy
│   └── git-workflow.md                     ← Quy trình Git
├── 06-business/
│   ├── affiliate-integration.md            ← Tích hợp affiliate
│   └── analytics-tracking.md              ← Tracking & analytics
└── superpowers/plans/
    ├── 2026-04-13-00-master-plan.md        ← Master plan (bắt đầu từ đây)
    ├── 2026-04-13-01-infrastructure-setup.md
    ├── 2026-04-13-02-tracuu-core.md
    ├── 2026-04-13-03-auth-user.md
    ├── 2026-04-13-04-notification-blog.md
    └── 2026-04-13-05-monetization-analytics.md
```

---

---

> ⚠️ **Quy tắc bắt buộc:** Mỗi khi thêm file tài liệu mới hoặc sửa nội dung quan trọng, **phải cập nhật README.md này** (Table of Contents + cây thư mục). Giữ README luôn là bản đồ chính xác của toàn bộ docs.

*Tài liệu này được duy trì bởi dev team. Cập nhật lần cuối: 2026-04-13*
