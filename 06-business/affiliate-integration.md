# Tích Hợp Affiliate & Đối Tác

## Mục lục

1. [Shopee Affiliate](#1-shopee-affiliate)
2. [Dịch Vụ Thông Báo Phạt Nguội](#2-dịch-vụ-thông-báo-phạt-nguội)
3. [Bảo Hiểm Xe](#3-bảo-hiểm-xe)
4. [Dịch Vụ Bảo Dưỡng / Đăng Kiểm](#4-dịch-vụ-bảo-dưỡng--đăng-kiểm)
5. [Quảng Cáo Banner (QC)](#5-quảng-cáo-banner-qc)
6. [Tracking & Attribution](#6-tracking--attribution)

---

## 1. Shopee Affiliate

### Đăng ký chương trình

1. Truy cập [affiliate.shopee.vn](https://affiliate.shopee.vn)
2. Đăng ký bằng tài khoản Shopee có lịch sử mua hàng
3. Điền thông tin: loại publisher (website), URL trang web, mô tả traffic
4. Chờ duyệt 3–7 ngày làm việc
5. Sau khi được duyệt: lấy **Publisher ID** và **API Access Token**

### Tạo affiliate link

**Cách thủ công:**
1. Đăng nhập affiliate portal → **Create Link**
2. Paste URL sản phẩm Shopee
3. Hệ thống tạo deep link dạng: `https://shope.ee/xxxxxxxxxx`

**Cách tự động qua API (khuyến nghị):**

```typescript
// lib/shopee-affiliate.ts

const SHOPEE_AFFILIATE_API = "https://open-api.affiliate.shopee.vn/graphql";

interface AffiliateLink {
  originalUrl: string;
  shortLink: string;
  commissionRate: number;
}

export async function generateAffiliateLink(
  productUrl: string
): Promise<AffiliateLink> {
  const query = `
    mutation generateShortLink($input: GenerateShortLinkInput!) {
      generateShortLink(input: $input) {
        shortLink
        commissionRate
      }
    }
  `;

  const response = await fetch(SHOPEE_AFFILIATE_API, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${process.env.SHOPEE_AFFILIATE_TOKEN}`,
    },
    body: JSON.stringify({
      query,
      variables: {
        input: {
          originUrl: productUrl,
          subIds: ["phatnguoi", "result-page"],
        },
      },
    }),
  });

  const data = await response.json();
  return {
    originalUrl: productUrl,
    shortLink: data.data.generateShortLink.shortLink,
    commissionRate: data.data.generateShortLink.commissionRate,
  };
}
```

### Danh sách sản phẩm cần tạo affiliate link

Dưới đây là các danh mục và từ khoá sản phẩm liên quan đến xe — phù hợp với người dùng tra cứu phạt nguội:

| STT | Danh mục | Từ khoá tìm kiếm trên Shopee | Commission dự kiến |
|-----|----------|------------------------------|-------------------|
| 1 | Mũ bảo hiểm | mũ bảo hiểm xe máy fullface, mũ 3/4 | 3–5% |
| 2 | Camera hành trình | camera hành trình ô tô, dashcam 4K | 5–8% |
| 3 | Lốp xe | lốp xe máy, lốp ô tô | 3–5% |
| 4 | Má phanh | má phanh xe máy, bố thắng ô tô | 3–5% |
| 5 | Dụng cụ sửa xe | bộ dụng cụ sửa xe, khoá tay ga | 4–6% |
| 6 | Gương chiếu hậu | gương xe máy, kính chiếu hậu ô tô | 4–6% |
| 7 | Khóa xe chống trộm | khóa chống trộm xe máy | 5–7% |
| 8 | Đèn xe | đèn LED xe máy, đèn pha ô tô | 5–8% |

### Nhúng widget vào trang kết quả

Hiển thị gợi ý sản phẩm phía dưới kết quả tra cứu khi **có vi phạm**:

```tsx
// components/AffiliateWidget.tsx

interface Product {
  id: string;
  name: string;
  imageUrl: string;
  price: number;
  affiliateUrl: string;
  category: string;
}

interface AffiliateWidgetProps {
  plateType: "oto" | "xemay";
  violationType?: string;
}

export function AffiliateWidget({ plateType, violationType }: AffiliateWidgetProps) {
  const products = getRecommendedProducts(plateType, violationType);

  return (
    <section className="affiliate-widget mt-6">
      <h3 className="text-sm font-medium text-gray-500 mb-3">
        Sản phẩm an toàn giao thông
      </h3>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {products.map((product) => (
          <a
            key={product.id}
            href={product.affiliateUrl}
            target="_blank"
            rel="noopener noreferrer sponsored"
            onClick={() => trackAffiliateClick(product)}
            className="affiliate-card"
          >
            <img src={product.imageUrl} alt={product.name} />
            <p>{product.name}</p>
            <span>{formatVND(product.price)}</span>
          </a>
        ))}
      </div>
    </section>
  );
}

function getRecommendedProducts(
  plateType: "oto" | "xemay",
  violationType?: string
): Product[] {
  // Trả về sản phẩm phù hợp theo loại xe và vi phạm
  // Ví dụ: vi phạm tốc độ → gợi ý camera hành trình
  // Vi phạm không đội mũ → gợi ý mũ bảo hiểm
  const productMap: Record<string, Product[]> = {
    "khong-doi-mu": HELMET_PRODUCTS,
    "vuot-toc-do": DASHCAM_PRODUCTS,
    default: plateType === "oto" ? CAR_PRODUCTS : MOTORBIKE_PRODUCTS,
  };

  return productMap[violationType ?? "default"] ?? productMap.default;
}
```

### Tracking clicks (database)

Bảng `affiliate_clicks` trong PostgreSQL:

```sql
CREATE TABLE affiliate_clicks (
  id            BIGSERIAL PRIMARY KEY,
  session_id    VARCHAR(64),
  plate_number  VARCHAR(20),     -- anonymized/hashed
  campaign      VARCHAR(50),     -- 'shopee', 'insurance', 'maintenance'
  product_id    VARCHAR(100),
  product_category VARCHAR(50),  -- 'helmet', 'dashcam', 'tire'
  position      VARCHAR(30),     -- 'result-page', 'sidebar', 'popup'
  affiliate_url TEXT,
  clicked_at    TIMESTAMPTZ DEFAULT NOW(),
  ip_hash       VARCHAR(64)      -- hash IP, không lưu raw
);

CREATE INDEX idx_affiliate_clicks_campaign ON affiliate_clicks (campaign, clicked_at);
CREATE INDEX idx_affiliate_clicks_date ON affiliate_clicks (clicked_at);
```

### Dự kiến doanh thu Shopee Affiliate

| Giả định | Giá trị |
|---------|---------|
| DAU | 5,000 người |
| CTR affiliate | 2–5% |
| Click / ngày | 100–250 |
| Conversion rate | 3–5% |
| AOV (Average Order Value) | 200,000–500,000 VND |
| Commission rate | 3–8% |
| **Dự kiến / tháng** | **1.8M – 15M VND** |

---

## 2. Dịch Vụ Thông Báo Phạt Nguội

### Mô hình kinh doanh

Cho phép người dùng đăng ký nhận thông báo tự động khi biển số xe bị ghi phạt nguội mới. Thu phí subscription và chia hoa hồng với đối tác cung cấp hạ tầng SMS/notification.

### Đối tác tiềm năng (TBD)

| Đối tác | Loại dịch vụ | Ghi chú |
|--------|-------------|---------|
| Esms.vn | SMS Gateway | API sẵn có, giá rẻ |
| Zalo OA | Zalo notification | Miễn phí cho OA verified |
| OneSignal | Push notification | Free tier 10k subscribers |
| SendGrid | Email | Free 100 email/ngày |

### Pricing plans

| Gói | Tính năng | Giá / tháng |
|-----|-----------|-------------|
| Miễn phí | Tra cứu thủ công, không thông báo | 0 VND |
| Cơ bản | 1 biển số, thông báo push/email | 15,000 VND |
| Tiêu chuẩn | 3 biển số, SMS + push + email | 35,000 VND |
| Gia đình | 5 biển số, tất cả kênh | 59,000 VND |

### Commission structure

- Đối tác SMS/notification: 20% doanh thu subscription
- Còn lại 80% thuộc về dự án

### CTA placement

Đặt CTA đăng ký subscription tại các vị trí:

1. **Trang kết quả — khi có vi phạm:** Banner "Nhận thông báo khi có phạt mới" nổi bật
2. **Trang kết quả — khi không vi phạm:** "Theo dõi biển số, nhận cảnh báo sớm"
3. **Sau lần tra cứu thứ 3:** Popup nhẹ gợi ý đăng ký
4. **Footer:** Link đến trang giới thiệu dịch vụ

### Landing page flow

```
[Kết quả tra cứu]
       ↓
[CTA: "Nhận thông báo phạt nguội"]
       ↓
[Landing page: Giới thiệu dịch vụ + giá]
       ↓
[Chọn gói → Nhập SĐT/Email]
       ↓
[Thanh toán: VNPAY / Momo / Chuyển khoản]
       ↓
[Kích hoạt → Nhận thông báo đầu tiên]
```

---

## 3. Bảo Hiểm Xe

### Đối tác tiềm năng

| Công ty | Loại bảo hiểm | Commission | Trang đăng ký đối tác |
|---------|--------------|------------|----------------------|
| PJICO | TNDS, Vật chất | 10–15% | pjico.com.vn |
| Bảo Việt | TNDS, Toàn diện | 10–20% | baoviet.com.vn |
| MIC | TNDS xe máy/ô tô | 12–18% | mic.vn |
| PTI | TNDS, Vật chất | 10–15% | pti.com.vn |
| Baohiem.com | Aggregator | 5–10% | baohiem.com |

> **Ưu tiên tích hợp trước:** Baohiem.com (aggregator — 1 tích hợp nhiều đối tác) hoặc PTI (có API affiliate).

### Trang so sánh bảo hiểm

Tạo trang `/bao-hiem-xe` với:

```
[So sánh giá bảo hiểm TNDS]

Loại xe: ○ Xe máy  ○ Ô tô
Năm đăng ký: [dropdown]

| Công ty | Phí / năm | Quyền lợi | Hành động |
|---------|-----------|-----------|-----------|
| PJICO   | 66,000 VND| ...       | [Mua ngay]|
| Bảo Việt| 68,000 VND| ...       | [Mua ngay]|
| MIC     | 65,000 VND| ...       | [Mua ngay]|
```

### Lead generation form

```tsx
// components/InsuranceLeadForm.tsx

interface InsuranceLead {
  plateNumber: string;
  vehicleType: "motorbike" | "car";
  ownerName: string;
  phone: string;
  email?: string;
  provider: string;
  planType: string;
}

export function InsuranceLeadForm({ plateNumber, vehicleType }: {
  plateNumber: string;
  vehicleType: "motorbike" | "car";
}) {
  return (
    <form onSubmit={handleSubmit} className="insurance-lead-form">
      <h2>Mua bảo hiểm xe</h2>
      <p>Biển số: {plateNumber}</p>

      <input name="ownerName" placeholder="Họ và tên" required />
      <input name="phone" placeholder="Số điện thoại" required />
      <input name="email" placeholder="Email (tuỳ chọn)" />

      <select name="provider">
        <option value="pjico">PJICO</option>
        <option value="baoviet">Bảo Việt</option>
        <option value="mic">MIC</option>
        <option value="pti">PTI</option>
      </select>

      <button type="submit">Nhận tư vấn miễn phí</button>
    </form>
  );
}
```

### Dự kiến doanh thu bảo hiểm

| Giả định | Giá trị |
|---------|---------|
| Click vào bảo hiểm / tháng | 500 |
| Conversion rate | 2–4% |
| Số lead / tháng | 10–20 |
| Phí bảo hiểm TNDS xe máy | 66,000 VND/năm |
| Commission 15% | ~10,000 VND/policy |
| **Dự kiến / tháng** | **100K – 200K VND** (giai đoạn đầu) |

---

## 4. Dịch Vụ Bảo Dưỡng / Đăng Kiểm

### Model kinh doanh

**Referral fee per booking:** Nhận phí giới thiệu khi người dùng đặt lịch bảo dưỡng hoặc đăng kiểm qua link từ trang web.

### Đối tác tiềm năng

| Loại đối tác | Ví dụ | Model | Fee |
|-------------|-------|-------|-----|
| Chuỗi garage ô tô | Xưởng Sạch, AutoCare | Referral | 50K–200K/booking |
| Chuỗi sửa xe máy | Hoàng Kim, Motul | Referral | 20K–50K/booking |
| Trung tâm đăng kiểm | Đăng kiểm 29-05D | Referral | 20K–30K/booking |
| Ứng dụng đặt garage | GaraGo, VNPT AutoCare | CPA | 50K–100K/booking |

### Integration options

**Option 1: Link out đơn giản (triển khai nhanh)**

```tsx
// Hiển thị gợi ý garage gần nhất trên trang kết quả
<section className="maintenance-cta">
  <h3>Đến hạn đăng kiểm chưa?</h3>
  <p>Đặt lịch đăng kiểm và bảo dưỡng ngay hôm nay</p>
  <a
    href="https://partner-garage.vn?ref=phatnguoi&utm_source=phatnguoi"
    target="_blank"
    onClick={() => trackAffiliateClick({ campaign: 'garage', position: 'result-page' })}
  >
    Tìm garage gần tôi
  </a>
</section>
```

**Option 2: Booking form tích hợp (triển khai sau)**

```tsx
// components/GarageBookingForm.tsx
// Form đặt lịch trực tiếp, submit qua API đối tác
```

---

## 5. Quảng Cáo Banner (QC)

### Zalo Ads

**Điều kiện:**
- Có Zalo OA (Official Account) được xác minh
- Tài khoản doanh nghiệp trên Zalo Business

**Specs banner:**
| Format | Kích thước | Dung lượng |
|--------|-----------|------------|
| Newsfeed image | 1200×628 px | < 5 MB |
| Story | 1080×1920 px | < 10 MB |
| Banner | 640×100 px | < 500 KB |

**Targeting phù hợp:**
- Độ tuổi: 20–45
- Quan tâm: ô tô, xe máy, giao thông
- Khu vực: các tỉnh thành có nhiều phương tiện

**Estimated CPM:** 20,000–50,000 VND

### Momo Ads

**Điều kiện:**
- Doanh nghiệp có tư cách pháp nhân
- Đăng ký tại [business.momo.vn](https://business.momo.vn)
- Budget tối thiểu: 5,000,000 VND/chiến dịch

**Specs:**
| Format | Kích thước |
|--------|-----------|
| Banner Momo app | 750×200 px |
| Popup | 750×1000 px |

**Estimated CPM:** 15,000–40,000 VND

### Google AdSense

**Setup:**

1. Đăng ký [adsense.google.com](https://adsense.google.com)
2. Xác minh domain `phatnguoi.vn` bằng cách thêm meta tag hoặc file TXT
3. Chờ duyệt 2–4 tuần (cần có content đủ chất lượng)
4. Thêm code snippet vào Next.js:

```tsx
// app/layout.tsx
import Script from 'next/script';

export default function RootLayout({ children }) {
  return (
    <html>
      <head>
        <Script
          async
          src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-XXXXXXXXX"
          crossOrigin="anonymous"
          strategy="lazyOnload"
        />
      </head>
      <body>{children}</body>
    </html>
  );
}
```

```tsx
// components/AdBanner.tsx
'use client';

import { useEffect } from 'react';

interface AdBannerProps {
  adSlot: string;
  adFormat?: 'auto' | 'rectangle' | 'vertical' | 'horizontal';
  position: string; // cho tracking
}

export function AdBanner({ adSlot, adFormat = 'auto', position }: AdBannerProps) {
  useEffect(() => {
    try {
      (window.adsbygoogle = window.adsbygoogle || []).push({});
    } catch (e) {}
  }, []);

  return (
    <div data-ad-position={position}>
      <ins
        className="adsbygoogle"
        style={{ display: 'block' }}
        data-ad-client="ca-pub-XXXXXXXXX"
        data-ad-slot={adSlot}
        data-ad-format={adFormat}
        data-full-width-responsive="true"
      />
    </div>
  );
}
```

**Placement rules:**
- Tối đa 3 banner / trang
- Không đặt banner sát nhau
- Không che nội dung chính
- Phải rõ ràng là quảng cáo

**Estimated CPM theo thị trường Việt Nam:**
| Vị trí | CPM ước tính |
|--------|-------------|
| Top banner | 3,000–8,000 VND |
| Sidebar | 1,500–4,000 VND |
| In-content | 4,000–10,000 VND |
| Bottom | 1,000–3,000 VND |

---

## 6. Tracking & Attribution

### UTM Parameters

Tất cả link affiliate phải có UTM đầy đủ:

```
https://partner.com/product?
  utm_source=phatnguoi
  &utm_medium=affiliate
  &utm_campaign=shopee-helmet
  &utm_content=result-page-top
```

| Parameter | Mô tả | Ví dụ |
|-----------|-------|-------|
| `utm_source` | Nguồn traffic | `phatnguoi` |
| `utm_medium` | Kênh | `affiliate`, `banner`, `cta` |
| `utm_campaign` | Tên chiến dịch | `shopee-helmet`, `pjico-insurance` |
| `utm_content` | Vị trí cụ thể | `result-page-top`, `sidebar` |

### Affiliate Click Tracking

```typescript
// lib/analytics/affiliate.ts

interface AffiliateClickEvent {
  campaign: string;       // 'shopee' | 'insurance' | 'maintenance' | 'adsense'
  productCategory: string;
  position: string;
  affiliateUrl: string;
  plateNumber?: string;   // hash trước khi gửi
}

export async function trackAffiliateClick(event: AffiliateClickEvent) {
  // 1. Gửi GA4 event
  gtag('event', 'affiliate_click', {
    campaign: event.campaign,
    product_category: event.productCategory,
    position: event.position,
  });

  // 2. Lưu vào database (fire and forget)
  fetch('/api/analytics/affiliate-click', {
    method: 'POST',
    body: JSON.stringify({
      ...event,
      plateNumber: event.plateNumber
        ? hashPlateNumber(event.plateNumber)
        : undefined,
    }),
  }).catch(() => {}); // Không block UX
}

function hashPlateNumber(plate: string): string {
  // Dùng crypto.subtle hoặc thư viện hash
  // Để bảo vệ dữ liệu người dùng
  return btoa(plate).slice(0, 16);
}
```

### Conversion Funnel

```
[User tra cứu biển số]
         ↓ (100%)
[Xem trang kết quả]
         ↓ (100%)
[Thấy affiliate widget / CTA]
         ↓ (~20–40% scroll đến widget)
[Click affiliate link]
         ↓ (~2–5% CTR)
[Landing page đối tác]
         ↓ (~3–8% conversion)
[Mua hàng / Đăng ký / Lead]
         ↓
[Nhận commission]
```

### Dashboard theo dõi affiliate

Xây dựng trang `/admin/affiliate` với các metrics:

| Metric | Mô tả | Mục tiêu |
|--------|-------|----------|
| Total clicks / ngày | Tổng click affiliate | Tăng 10%/tháng |
| CTR theo vị trí | Click / impression theo position | > 2% |
| CTR theo campaign | Click / impression theo đối tác | > 1.5% |
| Doanh thu ước tính | Commission × conversion rate | TBD |
| Top converting products | Sản phẩm có conversion cao nhất | — |
