# 🗺️ Roadmap — Phat Nguoi Web

> **Standalone doc:** File này mô tả lộ trình phát triển 3 phase của dự án. Đọc độc lập được.

---

## 📌 Tổng quan 3 Phase

| Phase | Tên | Timeline | Mục tiêu chính |
|---|---|---|---|
| **Phase 1** | MVP — Core + Basic Monetize | Tuần 1-8 (2 tháng) | Launch được, có doanh thu |
| **Phase 2** | Growth — User Features + Content | Tháng 3-5 (3 tháng) | Tăng retention, tăng revenue |
| **Phase 3** | Scale — Platform + B2B | Tháng 6-12+ (6+ tháng) | Scale doanh thu, mở rộng |

---

## 🚀 Phase 1 — MVP (Tuần 1–8)

**Mục tiêu:** Website hoạt động, người dùng tra cứu được, đã có revenue stream đầu tiên.

### Tính năng Core (bắt buộc)

| # | Tính năng | Mô tả | Độ ưu tiên |
|---|---|---|---|
| 1.1 | Trang chủ + Form tra cứu | Input biển số xe (ô tô + xe máy), validate format | P0 |
| 1.2 | API integration đối tác | Gọi API tra cứu, xử lý response, error handling | P0 |
| 1.3 | Trang kết quả tra cứu | Hiển thị: thời gian vi phạm, địa điểm, lỗi vi phạm, mức phạt, trạng thái xử lý | P0 |
| 1.4 | Responsive design | Mobile-first, hoạt động tốt trên iOS/Android | P0 |
| 1.5 | Loading state | Skeleton loader, progress indicator khi đang tra cứu | P1 |
| 1.6 | Error handling UX | Biển số không hợp lệ, không tìm thấy, lỗi API, timeout | P1 |
| 1.7 | Trang "Không tìm thấy vi phạm" | Kết quả rõ ràng, cross-sell nhẹ | P1 |

### Tính năng Monetization

| # | Tính năng | Mô tả | Độ ưu tiên |
|---|---|---|---|
| 1.8 | Google AdSense integration | Banner ads trên trang kết quả | P0 |
| 1.9 | Affiliate banner Shopee | Widget phụ tùng xe sau kết quả | P0 |
| 1.10 | CTA dịch vụ thông báo | Banner giới thiệu service notification của đối tác | P1 |
| 1.11 | CTA bảo hiểm xe | Banner đơn giản link đến affiliate bảo hiểm | P1 |

### Technical Infrastructure

| # | Tính năng | Mô tả | Độ ưu tiên |
|---|---|---|---|
| 1.12 | Next.js project setup | App Router, TypeScript, Tailwind CSS | P0 |
| 1.13 | .NET 8 Web API setup | Controllers, DI, logging, error middleware | P0 |
| 1.14 | Redis cache | Cache kết quả tra cứu 24h (giảm API calls) | P0 |
| 1.15 | PostgreSQL setup | Schema cơ bản, search history (anonymous) | P1 |
| 1.16 | Deploy pipeline | Vercel (FE) + Docker/VPS (BE) | P0 |
| 1.17 | CI/CD | GitHub Actions: test + deploy on merge | P1 |

### SEO & Analytics

| # | Tính năng | Mô tả | Độ ưu tiên |
|---|---|---|---|
| 1.18 | On-page SEO | Meta title/description, OG tags, canonical | P0 |
| 1.19 | Sitemap.xml + robots.txt | Auto-generated, submit Google Search Console | P0 |
| 1.20 | Structured data | FAQPage schema cho trang hướng dẫn | P1 |
| 1.21 | Google Analytics 4 | Setup, basic event tracking | P0 |
| 1.22 | Google Search Console | Verify, monitor indexing | P1 |

### Pages cần có trong Phase 1

- `/` — Trang chủ (form tra cứu)
- `/tra-cuu/[bien-so]` — Trang kết quả
- `/gioi-thieu` — Về chúng tôi
- `/huong-dan` — Hướng dẫn sử dụng
- `/chinh-sach-bao-mat` — Privacy Policy (bắt buộc cho AdSense)
- `/dieu-khoan-su-dung` — Terms of Service

**Không có trong Phase 1:** Blog, user account, login, so sánh bảo hiểm, notification

---

## 📈 Phase 2 — Growth (Tháng 3–5)

**Mục tiêu:** Tăng retention, thêm kênh doanh thu cao (bảo hiểm), bắt đầu SEO content.

### User Features

| # | Tính năng | Mô tả | Dependency |
|---|---|---|---|
| 2.1 | User registration / login | Email + OTP hoặc Google OAuth | PostgreSQL users table |
| 2.2 | Lịch sử tra cứu | Lưu và xem lại các biển số đã tra cứu | User account (2.1) |
| 2.3 | Quản lý nhiều xe | User thêm tối đa 5 biển số vào danh sách theo dõi | User account (2.1) |
| 2.4 | Push notification | Thông báo khi phát hiện vi phạm mới cho xe đã đăng ký | Quản lý xe (2.3) |
| 2.5 | Email alert | Gửi email hàng tuần tổng hợp tình trạng xe | Push notification (2.4) |
| 2.6 | Dashboard cá nhân | Tổng quan trạng thái tất cả xe đã đăng ký | Quản lý xe (2.3) |

### Monetization Nâng cao

| # | Tính năng | Mô tả | Dependency |
|---|---|---|---|
| 2.7 | Widget so sánh bảo hiểm | So sánh 3-5 gói bảo hiểm, deeplink mua | API giá bảo hiểm từ đối tác |
| 2.8 | Trang bảo hiểm xe máy | Landing page SEO riêng + widget so sánh | 2.7 |
| 2.9 | Trang bảo hiểm ô tô | Landing page SEO riêng + widget so sánh | 2.7 |
| 2.10 | CTA đặt lịch bảo dưỡng | Tích hợp link affiliate garage/bảo dưỡng | Ký deal với đối tác |
| 2.11 | Notification service subscription | User trả tiền cho premium notification | User account (2.1) |

### Content & SEO

| # | Tính năng | Mô tả | Dependency |
|---|---|---|---|
| 2.12 | Blog / Content hub | CMS-lite (MDX hoặc headless CMS), viết bài về luật giao thông | — |
| 2.13 | Trang mức phạt theo lỗi | Landing page: "Lỗi vượt đèn đỏ bị phạt bao nhiêu?" | Blog (2.12) |
| 2.14 | Trang mức phạt theo loại xe | Landing page: "Xe máy không đội mũ bảo hiểm bị phạt bao nhiêu?" | Blog (2.12) |
| 2.15 | Internal linking strategy | Link blog → trang tra cứu → CTA | Blog (2.12) |

---

## 🏗️ Phase 3 — Scale (Tháng 6–12+)

**Mục tiêu:** Mở rộng sang B2B, mobile app, microservice architecture.

### Platform & B2B

| # | Tính năng | Mô tả | Dependency |
|---|---|---|---|
| 3.1 | API B2B public | Cung cấp API tra cứu cho bên thứ 3 (subscription) | — |
| 3.2 | Developer portal | Docs API, API key management, usage dashboard | API B2B (3.1) |
| 3.3 | Đa biển số bulk lookup | API cho doanh nghiệp tra cứu 100+ xe cùng lúc | API B2B (3.1) |
| 3.4 | White-label solution | Bán white-label cho công ty bảo hiểm, garage | B2B API (3.1) |

### Mobile App

| # | Tính năng | Mô tả | Dependency |
|---|---|---|---|
| 3.5 | React Native App (iOS + Android) | Port tính năng web sang mobile | Phase 2 features |
| 3.6 | Push notification native | Firebase Cloud Messaging | App (3.5) |
| 3.7 | Widget on home screen | Quick lookup widget | App (3.5) |

### Advanced Features

| # | Tính năng | Mô tả | Dependency |
|---|---|---|---|
| 3.8 | Bản đồ điểm phạt (Heat map) | Hiển thị điểm camera phạt nguội trên bản đồ | Data từ đối tác |
| 3.9 | Đăng kiểm reminder | Nhắc lịch đăng kiểm dựa trên biển số | User account |
| 3.10 | Chatbot tư vấn | Chatbot trả lời câu hỏi về luật giao thông | Blog content |
| 3.11 | So sánh giá bảo hiểm mở rộng | Thêm nhiều công ty bảo hiểm, tính phí chi tiết | Widget Phase 2 |

### Infrastructure (Phase 3)

| # | Tính năng | Mô tả | Dependency |
|---|---|---|---|
| 3.12 | Microservice migration | Tách BE monolith thành các service độc lập | — |
| 3.13 | Message queue (RabbitMQ) | Xử lý notification async, không block API | Microservice |
| 3.14 | CDN optimization | Cloudflare CDN cho static assets, API caching | — |
| 3.15 | Monitoring & Alerting | Grafana + Prometheus, uptime monitoring | — |

---

## 📅 Timeline Gợi ý

```
Tháng 1       Tháng 2       Tháng 3       Tháng 4       Tháng 5       Tháng 6+
|-------------|-------------|-------------|-------------|-------------|------------>
[=== Phase 1: MVP ========]
              [== Soft Launch, optimize ==]
                            [========== Phase 2: Growth ==========]
                                                        [=== Phase 3: Scale ======>
```

### Phase 1 — Chi tiết 8 tuần

| Tuần | Sprint | Nội dung |
|---|---|---|
| 1-2 | Sprint 1 | Setup project, deploy pipeline, API integration đối tác |
| 3-4 | Sprint 2 | Trang chủ + form tra cứu, trang kết quả cơ bản |
| 5-6 | Sprint 3 | Mobile responsive, UX polish, error handling |
| 7 | Sprint 4 | Tích hợp AdSense + Shopee affiliate |
| 8 | Sprint 5 | SEO setup, Analytics, bug fixes, soft launch |

### Phase 2 — Chi tiết 3 tháng

| Tháng | Nội dung chính |
|---|---|
| Tháng 3 | User auth, lịch sử tra cứu, quản lý nhiều xe |
| Tháng 4 | Push notification + email alert, widget bảo hiểm |
| Tháng 5 | Blog + content SEO, trang landing bảo hiểm, tối ưu funnel |

### Phase 3 — 6+ tháng

| Giai đoạn | Nội dung chính |
|---|---|
| Tháng 6-7 | B2B API + developer portal |
| Tháng 8-9 | React Native mobile app |
| Tháng 10-11 | Heat map, chatbot, đăng kiểm reminder |
| Tháng 12+ | Microservice migration, white-label |

---

## 🔗 Dependency Map

Sơ đồ phụ thuộc — cái gì cần làm trước:

```
[1.0 API đối tác] ──────────────────────────────────────────┐
        │                                                    │
        ▼                                                    ▼
[1.1 Form tra cứu] → [1.3 Trang kết quả] → [2.7 Widget bảo hiểm]
                              │
                              ▼
              [1.8 AdSense] [1.9 Shopee affiliate]
                              │
                              ▼
                     [2.1 User account] ──────────────────┐
                              │                           │
              ┌───────────────┼──────────────┐            │
              ▼               ▼              ▼            │
     [2.2 Lịch sử]   [2.3 Quản lý xe]  [2.12 Blog]       │
                              │                           │
                              ▼                           │
                    [2.4 Push notification]               │
                              │                           │
                              ▼                           ▼
                    [2.11 Subscription]         [3.1 B2B API]
                                                          │
                                               ┌──────────┴──────────┐
                                               ▼                     ▼
                                       [3.2 Dev Portal]    [3.3 Bulk lookup]
```

### Critical Path (must-do theo thứ tự)

1. **API đối tác** phải xong trước khi làm bất cứ thứ gì
2. **Form tra cứu + trang kết quả** là core, không có thì không có gì
3. **User account** là prerequisite cho notification, lịch sử, subscription
4. **Push notification** phải có trước khi bán subscription
5. **B2B API** yêu cầu infrastructure ổn định từ Phase 1-2

---

## ⚠️ Rủi ro & Contingency

| Rủi ro | Ảnh hưởng | Phương án dự phòng |
|---|---|---|
| API đối tác chậm confirm | Phase 1 bị delay | Prototype với mock data, sẵn sàng switch sang scraping tạm |
| Phase 1 traffic thấp hơn dự kiến | Revenue thấp | Tăng ngân sách paid ads, focus SEO content sớm hơn |
| User không register (Phase 2) | Notification feature ít dùng | A/B test incentive (tra cứu không giới hạn vs 5 lần/ngày) |
| B2B không có khách | Phase 3 ROI thấp | Pivot sang white-label cho bảo hiểm/garage |

---

## 🔗 Tài liệu liên quan
- [Project Brief](./project-brief.md)
- [Monetization](./monetization.md)
- [System Design](../02-architecture/system-design.md)
- [Pages Spec](../04-frontend/pages-spec.md)
- [API Contract](../03-backend/api-contract.md)

---

*Cập nhật lần cuối: 2026-04-13*
