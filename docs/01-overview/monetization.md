# 💰 Monetization Strategy — Phat Nguoi Web

> **Standalone doc:** File này mô tả toàn bộ chiến lược kiếm tiền của dự án. Đọc độc lập được.

---

## 📊 Tổng quan Revenue Model

Phat Nguoi Web sử dụng **mô hình freemium + ad-supported**: tra cứu miễn phí, doanh thu từ affiliate và quảng cáo. Không thu phí người dùng trong Phase 1-2.

### Revenue Split
| Bên | Tỷ lệ | Ghi chú |
|---|---|---|
| Dev Team (builder + marketing) | **80%** | Xây dựng sản phẩm, vận hành, marketing |
| API Partner (đối tác cung cấp data) | **20%** | Cung cấp API tra cứu phạt nguội |

> Tỷ lệ này áp dụng cho **tổng doanh thu ròng** sau khi trừ chi phí trực tiếp (server, ads spend). Cần làm rõ với đối tác: tính trên gross hay net revenue.

---

## 🛒 Kênh Monetization Chi tiết

### Kênh 1 — Affiliate Shopee (Phụ tùng xe)

**Mô tả:** Khi người dùng tra cứu thấy kết quả phạt, hiển thị banner/widget gợi ý sản phẩm phụ tùng xe liên quan (gương chiếu hậu, đèn, lốp, dụng cụ...). Đây là cross-sell tự nhiên trong context người dùng vừa bị phát hiện vi phạm giao thông.

**Cách tích hợp:**
1. Đăng ký [Shopee Affiliate Program](https://affiliate.shopee.vn/)
2. Tạo deeplink đến category "Phụ tùng & Phụ kiện xe" trên Shopee
3. Embed banner động hoặc carousel sản phẩm vào trang kết quả tra cứu
4. Track click → purchase qua Shopee Affiliate dashboard

**Vị trí đặt:**
- Sidebar bên phải trang kết quả (desktop)
- Banner sau kết quả tra cứu (mobile)
- Widget "Có thể bạn cần" ở cuối trang

**Commission rate:** ~3-8% giá trị đơn hàng (tùy category)

**Estimated revenue:**
| Metric | Ước tính Phase 1 | Ước tính Phase 2 |
|---|---|---|
| Click-through rate | 2% | 3.5% |
| Conversion rate | 0.8% | 1.2% |
| Avg. order value | 300,000 VND | 300,000 VND |
| Monthly revenue | ~1-2 triệu VND | ~8-15 triệu VND |

---

### Kênh 2 — Affiliate Dịch vụ Thông báo Phạt nguội

**Mô tả:** Giới thiệu dịch vụ theo dõi phạt nguội tự động (push notification khi có vi phạm mới). Đây là dịch vụ của bên thứ 3 (hoặc tự xây trong Phase 2). Hoa hồng giới thiệu **20%** doanh thu subscription.

**Cách tích hợp:**
1. Xác định đối tác cung cấp dịch vụ notification (hoặc tự build trong Phase 2)
2. Tạo landing page riêng giới thiệu dịch vụ
3. Đặt CTA "Nhận thông báo tự động khi bị phạt" trên trang kết quả
4. Track referral qua UTM + referral code

**Mô hình giá dịch vụ đối tác (ví dụ):**
| Gói | Giá | Hoa hồng (20%) |
|---|---|---|
| 1 xe / 1 tháng | 19,000 VND | 3,800 VND |
| 1 xe / 1 năm | 149,000 VND | 29,800 VND |
| 3 xe / 1 năm | 299,000 VND | 59,800 VND |

**Estimated revenue:**
| Metric | Ước tính Phase 1 | Ước tính Phase 2 |
|---|---|---|
| Conversion to paid | 0.3% | 0.8% |
| Monthly new subscribers | ~30 | ~800 |
| Monthly revenue | ~500K VND | ~10 triệu VND |

---

### Kênh 3 — Dịch vụ Đặt lịch Bảo dưỡng & Đăng kiểm

**Mô tả:** Sau khi người dùng tra cứu, gợi ý đặt lịch bảo dưỡng xe hoặc nhắc lịch đăng kiểm. Tích hợp với các đối tác garage ô tô, trung tâm đăng kiểm.

**Đối tác tiềm năng:**
- Garage/xưởng bảo dưỡng (hệ thống như GarageNet, CarCare)
- App đặt lịch (ví dụ: Moto App, fixigo)
- Trung tâm đăng kiểm tư nhân

**Cách tích hợp:**
1. Affiliate link đến các app đặt lịch (nếu có chương trình affiliate)
2. Bán lead (tên + SĐT + loại xe) cho garage đối tác theo CPA model
3. Banner quảng cáo dịch vụ bảo dưỡng

**Commission model:** CPA 20,000-50,000 VND/lead, hoặc 5-10% giá dịch vụ

**Estimated revenue:** ~1-3 triệu VND/tháng (Phase 2)

---

### Kênh 4 — Bán bảo hiểm ô tô / xe máy

**Mô tả:** Đây là kênh có tiềm năng doanh thu cao nhất. Sau khi người dùng tra cứu phương tiện, đây là thời điểm "pain point" rõ ràng để giới thiệu bảo hiểm.

**Đối tác & chương trình affiliate:**
| Đối tác | Loại | Hoa hồng |
|---|---|---|
| PTI Insurance | Bảo hiểm ô tô/xe máy | 10-15% phí bảo hiểm |
| Bảo Minh | Bảo hiểm ô tô | 8-12% |
| MIC Insurance | Bảo hiểm xe máy | 10% |
| Papaya | Aggregator bảo hiểm | 5-8% per lead |
| BảoHiểmXe.vn | Aggregator | CPA model |

**Cách tích hợp:**
1. Đăng ký affiliate tại các công ty bảo hiểm hoặc qua aggregator
2. Tạo widget "So sánh bảo hiểm" (Phase 2) hoặc CTA đơn giản (Phase 1)
3. Deeplink đến trang mua bảo hiểm kèm referral code
4. Track conversion qua postback URL

**Estimated revenue:**
| Metric | Phase 1 | Phase 2 |
|---|---|---|
| CTR trên CTA bảo hiểm | 1.5% | 2.5% |
| Conversion rate | 0.3% | 0.8% |
| Avg. premium (ô tô) | 3,000,000 VND | 3,000,000 VND |
| Avg. commission | 10% | 10% |
| Monthly revenue | ~1 triệu VND | ~15 triệu VND |

---

### Kênh 5 — QC Banner (Momo, Zalo, Google AdSense)

**Mô tả:** Quảng cáo display truyền thống. Đây là kênh dễ tích hợp nhất, doanh thu ổn định nhưng thấp hơn affiliate.

**Networks:**
| Network | CPM ước tính | Ghi chú |
|---|---|---|
| Google AdSense | 15,000-25,000 VND | Phổ biến nhất, dễ tích hợp |
| Momo Ads | TBD | Cần liên hệ trực tiếp, yêu cầu traffic minimum |
| Zalo Ads | TBD | Cần liên hệ trực tiếp |

**Vị trí đặt banner:**
- Header banner (728x90 desktop / 320x50 mobile)
- In-content banner sau kết quả tra cứu
- Sidebar (desktop only)
- Footer banner

**Quy tắc đặt:**
- Không đặt quá 3 ads/trang (UX priority)
- Không dùng pop-up / interstitial (ảnh hưởng Core Web Vitals)
- Lazy load tất cả ads (không block LCP)

**Estimated revenue:**
| Metric | Phase 1 (10K visitors) | Phase 2 (100K visitors) |
|---|---|---|
| Page views/month | 25,000 | 300,000 |
| Avg. CPM | 15,000 VND | 20,000 VND |
| Monthly revenue | ~375K VND | ~6 triệu VND |

---

## 📋 Revenue Model Table (Tổng hợp)

| Kênh | Phase 1 | Phase 2 | Phase 3 | Priority |
|---|---|---|---|---|
| Affiliate Shopee | 1-2 triệu | 8-15 triệu | 20-30 triệu | 🔴 Cao |
| Affiliate Notification | 0.5 triệu | 10 triệu | 25 triệu | 🔴 Cao |
| Bảo dưỡng / Đăng kiểm | — | 1-3 triệu | 5-10 triệu | 🟡 Trung bình |
| Bảo hiểm xe | 1 triệu | 15 triệu | 50 triệu | 🔴 Cao |
| QC Banner | 0.375 triệu | 6 triệu | 20 triệu | 🟢 Thấp |
| **TỔNG** | **~3-4 triệu** | **~40-49 triệu** | **~120 triệu** | |

> Số liệu trên là **ước tính lạc quan** dựa trên benchmark industry. Thực tế cần A/B test và điều chỉnh.

---

## 🗓️ Priority theo Phase

### Phase 1 — MVP (Tuần 1-8)
**Mục tiêu:** Có doanh thu ngay khi launch, không cần user account

| Priority | Kênh | Action cần làm |
|---|---|---|
| P0 | Google AdSense | Đăng ký, tích hợp, verify site |
| P0 | Affiliate Shopee | Đăng ký, tạo banner/widget phụ tùng xe |
| P1 | Affiliate Notification | Xác định đối tác, tạo landing page |
| P1 | Affiliate Bảo hiểm (CTA đơn giản) | Đăng ký 1-2 aggregator, đặt banner |

### Phase 2 — Growth (Tháng 3-6)
**Mục tiêu:** Tăng conversion rate, thêm kênh có commission cao

| Priority | Kênh | Action cần làm |
|---|---|---|
| P0 | Bảo hiểm xe (widget so sánh) | Build so sánh bảo hiểm, tích hợp API giá |
| P0 | Self-hosted notification service | Tự build, không cần affiliate nữa |
| P1 | Bảo dưỡng / Đăng kiểm | Tìm đối tác, ký CPA agreement |
| P1 | Momo/Zalo Ads | Liên hệ, đàm phán CPM |

### Phase 3 — Scale (Tháng 7+)
**Mục tiêu:** B2B, high-value channels

| Priority | Kênh | Action cần làm |
|---|---|---|
| P0 | API B2B (bán cho bên thứ 3) | Build API subscription, tính phí |
| P1 | Mobile App (in-app purchases) | Premium features, ad-free option |
| P1 | Sponsored content / native ads | Bài viết tài trợ về bảo hiểm, phụ tùng |

---

## 🔗 Affiliate Programs Chi tiết

### Shopee Affiliate
- **Link đăng ký:** [affiliate.shopee.vn](https://affiliate.shopee.vn/)
- **Yêu cầu:** Website có traffic, không cần minimum
- **Commission:** 3-8% tùy category (phụ tùng xe ~4-6%)
- **Cookie duration:** 7 ngày
- **Payment:** Thanh toán hàng tháng, minimum 100,000 VND
- **Tracking:** Shopee dashboard + postback URL
- **Category target:** Phụ tùng ô tô, phụ tùng xe máy, đồ chơi xe

### Lazada Affiliate (Backup)
- **Link đăng ký:** [lazada.vn/affiliate](https://www.lazada.vn/affiliate/)
- **Commission:** 3-6%
- **Cookie:** 7 ngày
- **Ghi chú:** Dùng làm backup nếu Shopee có vấn đề

### Google AdSense
- **Link đăng ký:** [adsense.google.com](https://adsense.google.com/)
- **Yêu cầu:** Website gốc, content đủ, không spam
- **CPM:** 15,000-30,000 VND (VN traffic)
- **Payment:** Hàng tháng khi đủ $100 (=~2.5 triệu VND)
- **Thời gian duyệt:** 2-4 tuần

---

## 📈 Tracking & Attribution

Để đo chính xác doanh thu từng kênh, cần setup:

```
User journey: Visit → Search → Result → Click CTA → Convert
```

**Tools:**
- **Google Analytics 4** — track events, funnels
- **Affiliate dashboards** — Shopee, AdSense riêng
- **UTM parameters** — cho tất cả affiliate links
  - `utm_source=phatnguoi`
  - `utm_medium=affiliate`
  - `utm_campaign=shopee-phutuong|bh-pti|...`

**Events cần track trong GA4:**
| Event | Trigger |
|---|---|
| `search_plate` | User submit biển số |
| `view_result` | Trang kết quả load |
| `click_affiliate` | Click vào link affiliate |
| `click_insurance` | Click vào CTA bảo hiểm |
| `click_notification` | Click vào CTA dịch vụ thông báo |
| `click_ad` | Click vào banner QC |

---

## 🔗 Tài liệu liên quan
- [Project Brief](./project-brief.md)
- [Roadmap](./roadmap.md)
- [Affiliate Integration (kỹ thuật)](../06-business/affiliate-integration.md)
- [Analytics Tracking](../06-business/analytics-tracking.md)
- [Pages Spec (vị trí đặt ads)](../04-frontend/pages-spec.md)

---

*Cập nhật lần cuối: 2026-04-13*
