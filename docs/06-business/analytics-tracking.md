# Analytics & Tracking

## Mục lục

1. [GA4 Setup](#1-ga4-setup)
2. [Events cần track](#2-events-cần-track)
3. [Custom Dimensions](#3-custom-dimensions)
4. [Conversion Goals](#4-conversion-goals)
5. [Dashboard KPIs](#5-dashboard-kpis)
6. [Sentry Error Tracking](#6-sentry-error-tracking)

---

## 1. GA4 Setup

### Tạo GA4 Property

1. Vào [analytics.google.com](https://analytics.google.com)
2. **Admin → Create Property** → Chọn **Google Analytics 4**
3. Điền thông tin: Property name, timezone (Việt Nam GMT+7), currency (VND)
4. Tạo **Data Stream** → Web → Nhập URL `https://phatnguoi.vn`
5. Lấy **Measurement ID** dạng `G-XXXXXXXXXX`

### Tích hợp Next.js — @next/third-parties (khuyến nghị cho Next.js 14+)

```bash
pnpm add @next/third-parties
```

`app/layout.tsx`:

```tsx
import { GoogleAnalytics } from '@next/third-parties/google';

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="vi">
      <body>
        {children}
        <GoogleAnalytics gaId={process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID!} />
      </body>
    </html>
  );
}
```

### Tích hợp thủ công — gtag (nếu cần control chi tiết hơn)

`app/layout.tsx`:

```tsx
import Script from 'next/script';

const GA_ID = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="vi">
      <head>
        <Script
          src={`https://www.googletagmanager.com/gtag/js?id=${GA_ID}`}
          strategy="afterInteractive"
        />
        <Script id="google-analytics" strategy="afterInteractive">
          {`
            window.dataLayer = window.dataLayer || [];
            function gtag(){dataLayer.push(arguments);}
            gtag('js', new Date());
            gtag('config', '${GA_ID}', {
              page_location: window.location.href,
              send_page_view: true,
            });
          `}
        </Script>
      </head>
      <body>{children}</body>
    </html>
  );
}
```

### Helper function gửi events

```typescript
// lib/analytics/gtag.ts

declare global {
  interface Window {
    gtag: (...args: unknown[]) => void;
  }
}

export const GA_ID = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID ?? '';

export function sendEvent(
  eventName: string,
  params: Record<string, string | number | boolean>
) {
  if (typeof window === 'undefined' || !window.gtag) return;
  window.gtag('event', eventName, params);
}
```

---

## 2. Events cần track

### Danh sách đầy đủ

| Event Name | Trigger | Parameters |
|-----------|---------|-----------|
| `search_plate` | User nhấn nút tra cứu biển số | `plate_type`, `input_length` |
| `search_result` | API trả về kết quả tra cứu | `plate_type`, `has_violation`, `violation_count`, `response_time_ms` |
| `search_error` | API tra cứu lỗi | `error_code`, `plate_type` |
| `affiliate_click` | Click vào link affiliate | `campaign`, `product_category`, `position` |
| `subscription_start` | Bắt đầu flow đăng ký thông báo | `channel` |
| `subscription_complete` | Đăng ký thông báo thành công | `channel`, `plan` |
| `insurance_click` | Click vào link bảo hiểm xe | `provider`, `plan_type`, `vehicle_type` |
| `blog_read` | Đọc bài blog (đã scroll > 80%) | `post_slug`, `category`, `read_time_sec` |
| `share` | Chia sẻ kết quả tra cứu | `platform`, `has_violation` |
| `ad_impression` | Banner quảng cáo xuất hiện trong viewport | `position`, `ad_type`, `campaign` |
| `ad_click` | Click vào banner quảng cáo | `position`, `ad_type`, `campaign` |
| `page_view` | (Tự động qua GA4) | Tự động |
| `cta_click` | Click CTA button (subscription, insurance...) | `cta_type`, `position` |
| `result_expand` | Xem chi tiết vi phạm | `violation_index` |

### Implementation

```typescript
// lib/analytics/events.ts
import { sendEvent } from './gtag';

// --- Search events ---

export function trackSearchPlate(plateType: 'oto' | 'xemay') {
  sendEvent('search_plate', {
    plate_type: plateType,
  });
}

export function trackSearchResult(params: {
  plateType: 'oto' | 'xemay';
  hasViolation: boolean;
  violationCount: number;
  responseTimeMs: number;
}) {
  sendEvent('search_result', {
    plate_type: params.plateType,
    has_violation: params.hasViolation,
    violation_count: params.violationCount,
    response_time_ms: params.responseTimeMs,
  });
}

export function trackSearchError(errorCode: string, plateType: 'oto' | 'xemay') {
  sendEvent('search_error', {
    error_code: errorCode,
    plate_type: plateType,
  });
}

// --- Affiliate events ---

export function trackAffiliateClick(params: {
  campaign: string;
  productCategory: string;
  position: string;
}) {
  sendEvent('affiliate_click', {
    campaign: params.campaign,
    product_category: params.productCategory,
    position: params.position,
  });
}

// --- Subscription events ---

export function trackSubscriptionStart(channel: 'push' | 'sms' | 'email' | 'zalo') {
  sendEvent('subscription_start', { channel });
}

export function trackSubscriptionComplete(params: {
  channel: string;
  plan: 'basic' | 'standard' | 'family';
}) {
  sendEvent('subscription_complete', {
    channel: params.channel,
    plan: params.plan,
  });
}

// --- Insurance events ---

export function trackInsuranceClick(params: {
  provider: string;
  planType: string;
  vehicleType: 'motorbike' | 'car';
}) {
  sendEvent('insurance_click', {
    provider: params.provider,
    plan_type: params.planType,
    vehicle_type: params.vehicleType,
  });
}

// --- Blog events ---

export function trackBlogRead(params: {
  postSlug: string;
  category: string;
  readTimeSec: number;
}) {
  sendEvent('blog_read', {
    post_slug: params.postSlug,
    category: params.category,
    read_time_sec: params.readTimeSec,
  });
}

// --- Share events ---

export function trackShare(params: {
  platform: 'facebook' | 'zalo' | 'copy_link' | 'other';
  hasViolation: boolean;
}) {
  sendEvent('share', {
    platform: params.platform,
    has_violation: params.hasViolation,
  });
}

// --- Ad events ---

export function trackAdImpression(params: {
  position: string;
  adType: 'adsense' | 'zalo' | 'momo' | 'direct';
  campaign?: string;
}) {
  sendEvent('ad_impression', {
    position: params.position,
    ad_type: params.adType,
    campaign: params.campaign ?? 'organic',
  });
}

export function trackAdClick(params: {
  position: string;
  adType: string;
  campaign?: string;
}) {
  sendEvent('ad_click', {
    position: params.position,
    ad_type: params.adType,
    campaign: params.campaign ?? 'organic',
  });
}
```

### Sử dụng trong component

```tsx
// app/search/page.tsx

'use client';
import { trackSearchPlate, trackSearchResult } from '@/lib/analytics/events';

export default function SearchPage() {
  async function handleSearch(plateNumber: string) {
    const plateType = detectPlateType(plateNumber); // 'oto' | 'xemay'

    trackSearchPlate(plateType);

    const startTime = Date.now();
    const result = await searchPlate(plateNumber);
    const responseTime = Date.now() - startTime;

    trackSearchResult({
      plateType,
      hasViolation: result.violations.length > 0,
      violationCount: result.violations.length,
      responseTimeMs: responseTime,
    });
  }

  return (/* JSX */);
}
```

---

## 3. Custom Dimensions

### Tạo Custom Dimensions trong GA4

Vào **GA4 Admin → Custom definitions → Custom dimensions → Create**:

| Dimension Name | Scope | Parameter Name | Mô tả |
|---------------|-------|---------------|-------|
| `User Type` | User | `user_type` | `guest` / `registered` |
| `Plate Type` | Event | `plate_type` | `oto` / `xemay` |
| `Result Type` | Event | `result_type` | `has_violation` / `clean` |
| `Subscription Plan` | User | `subscription_plan` | `none` / `basic` / `standard` / `family` |
| `Violation Count` | Event | `violation_count` | Số vi phạm tìm thấy |

### Set User Properties (cho user đã đăng nhập)

```typescript
// Sau khi user đăng nhập
function setUserProperties(user: { id: string; plan: string }) {
  if (!window.gtag) return;
  window.gtag('set', 'user_properties', {
    user_type: 'registered',
    subscription_plan: user.plan,
  });
  window.gtag('config', GA_ID, {
    user_id: hashUserId(user.id), // Hash để bảo vệ privacy
  });
}

// User chưa đăng nhập — set mặc định
function setGuestProperties() {
  if (!window.gtag) return;
  window.gtag('set', 'user_properties', {
    user_type: 'guest',
    subscription_plan: 'none',
  });
}
```

---

## 4. Conversion Goals

### Cấu hình trong GA4

Vào **GA4 Admin → Conversions → Mark as conversion** cho các events:

| Event (Conversion) | Mô tả | Giá trị ước tính |
|-------------------|-------|-----------------|
| `subscription_complete` | Đăng ký thông báo thành công | 15,000–59,000 VND |
| `affiliate_click` | Click affiliate (dẫn đến khả năng mua hàng) | 2,000–5,000 VND |
| `insurance_click` | Click vào bảo hiểm (lead potential) | 5,000–10,000 VND |
| `blog_engagement` | Đọc blog > 60 giây (content value) | — |

### Blog engagement — custom event

```typescript
// hooks/useBlogReadTracking.ts

import { useEffect, useRef } from 'react';
import { trackBlogRead } from '@/lib/analytics/events';

export function useBlogReadTracking(postSlug: string, category: string) {
  const startTimeRef = useRef(Date.now());
  const trackedRef = useRef(false);

  useEffect(() => {
    const handleScroll = () => {
      if (trackedRef.current) return;

      const scrollPercent =
        (window.scrollY / (document.body.scrollHeight - window.innerHeight)) * 100;

      const readTimeSec = Math.floor((Date.now() - startTimeRef.current) / 1000);

      // Track khi đọc > 80% bài hoặc đã đọc > 60 giây
      if (scrollPercent > 80 || readTimeSec > 60) {
        trackBlogRead({ postSlug, category, readTimeSec });
        trackedRef.current = true;
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, [postSlug, category]);
}
```

---

## 5. Dashboard KPIs

### Metrics chính cần theo dõi

#### Acquisition & Retention

| KPI | Mô tả | Target (Month 3) |
|-----|-------|-----------------|
| DAU (Daily Active Users) | Người dùng hàng ngày | 2,000+ |
| MAU (Monthly Active Users) | Người dùng hàng tháng | 30,000+ |
| DAU/MAU ratio | Tỷ lệ sticky | > 10% |
| Bounce rate | Tỷ lệ thoát trang | < 50% |
| Avg. session duration | Thời gian trung bình / phiên | > 90s |

#### Search Volume

| KPI | Mô tả | Target |
|-----|-------|--------|
| Searches / ngày | Tổng lượng tra cứu | 5,000+ |
| Searches / user / session | Độ tương tác | > 1.5 |
| Search success rate | Kết quả trả về thành công | > 95% |
| Avg. response time | Thời gian phản hồi API | < 2s |

#### Monetization

| KPI | Mô tả | Target |
|-----|-------|--------|
| Affiliate CTR | Click affiliate / user xem kết quả | > 2% |
| Affiliate revenue / tháng | Doanh thu affiliate | Tăng 20%/tháng |
| Subscription conversion rate | Đăng ký / total users | > 0.5% |
| Subscription MRR | Monthly Recurring Revenue | 5M VND (Month 6) |
| Ad RPM (Revenue per 1000 views) | Doanh thu quảng cáo / 1000 views | > 5,000 VND |

#### Content

| KPI | Mô tả | Target |
|-----|-------|--------|
| Blog pageviews / tháng | Lượng đọc bài viết | 10,000+ |
| Blog engagement rate | % đọc > 60s | > 30% |
| Organic search traffic | Traffic từ Google | > 40% total |

### GA4 Explorer Reports

Tạo các **Explorations** trong GA4:

**1. Search Funnel:**
```
Step 1: session_start
Step 2: search_plate
Step 3: search_result
Step 4: affiliate_click hoặc subscription_start
```

**2. Monetization Funnel:**
```
Step 1: search_result (has_violation = true)
Step 2: cta_click
Step 3: subscription_start hoặc insurance_click
Step 4: subscription_complete
```

**3. Top violating provinces (aggregate):**
- Segment theo `plate_type`
- Breakdown theo event count của `search_result` where `has_violation = true`
- Grouped theo prefix biển số (không lưu full biển số)

> **Privacy note:** Không lưu biển số đầy đủ trong GA4. Chỉ track `plate_type` (oto/xemay) và `has_violation` (boolean). Dữ liệu biển số lưu ở database nội bộ với access control.

### Vercel Analytics

Kích hoạt trong **Vercel Dashboard → Project → Analytics**:

```bash
pnpm add @vercel/analytics @vercel/speed-insights
```

`app/layout.tsx`:

```tsx
import { Analytics } from '@vercel/analytics/react';
import { SpeedInsights } from '@vercel/speed-insights/next';

export default function RootLayout({ children }) {
  return (
    <html>
      <body>
        {children}
        <Analytics />
        <SpeedInsights />
      </body>
    </html>
  );
}
```

Vercel Analytics cung cấp:
- Real-time visitors
- Top pages
- Traffic sources
- Web Vitals (LCP, FID, CLS)

---

## 6. Sentry Error Tracking

### Setup Frontend (Next.js)

```bash
pnpm add @sentry/nextjs
npx @sentry/wizard@latest -i nextjs --saas
```

Wizard tự tạo các file config. Kiểm tra và điều chỉnh `sentry.client.config.ts`:

```typescript
// sentry.client.config.ts
import * as Sentry from '@sentry/nextjs';

Sentry.init({
  dsn: process.env.NEXT_PUBLIC_SENTRY_DSN,

  // Tỷ lệ sample transactions (performance monitoring)
  tracesSampleRate: process.env.NODE_ENV === 'production' ? 0.1 : 1.0,

  // Session replay
  replaysSessionSampleRate: 0.05,  // 5% sessions bình thường
  replaysOnErrorSampleRate: 1.0,   // 100% sessions có error

  environment: process.env.NODE_ENV,
  release: process.env.NEXT_PUBLIC_APP_VERSION,

  integrations: [
    Sentry.replayIntegration({
      maskAllText: true,      // Ẩn text để bảo vệ privacy
      blockAllMedia: false,
    }),
  ],

  // Lọc bỏ errors không cần thiết
  beforeSend(event) {
    // Bỏ qua lỗi từ extensions hoặc bots
    if (event.exception?.values?.[0]?.value?.includes('ResizeObserver')) {
      return null;
    }
    return event;
  },
});
```

`sentry.server.config.ts`:

```typescript
import * as Sentry from '@sentry/nextjs';

Sentry.init({
  dsn: process.env.NEXT_PUBLIC_SENTRY_DSN,
  tracesSampleRate: 0.1,
  environment: process.env.NODE_ENV,
});
```

### Setup Backend (.NET 8)

```bash
dotnet add package Sentry.AspNetCore
dotnet add package Sentry.EntityFrameworkCore  # tuỳ chọn
```

`Program.cs`:

```csharp
builder.WebHost.UseSentry(o =>
{
    o.Dsn = builder.Configuration["Sentry:Dsn"];
    o.Environment = builder.Environment.EnvironmentName;
    o.TracesSampleRate = builder.Environment.IsProduction() ? 0.1 : 1.0;
    o.MinimumBreadcrumbLevel = LogLevel.Information;
    o.MinimumEventLevel = LogLevel.Warning;
    o.AttachStacktrace = true;

    // Ẩn thông tin nhạy cảm
    o.SetBeforeSend((sentryEvent, hint) =>
    {
        // Xoá connection string khỏi breadcrumbs
        foreach (var breadcrumb in sentryEvent.Breadcrumbs)
        {
            breadcrumb.Data?.Remove("ConnectionString");
        }
        return sentryEvent;
    });
});

// Middleware
app.UseSentryTracing();
```

### Alert Rules trong Sentry

Vào **Sentry → Alerts → Create Alert Rule**:

**Alert 1 — High error rate:**
- Trigger: Error count > 50 trong 5 phút
- Action: Gửi email + Slack notification
- Environment: production

**Alert 2 — New unhandled exception:**
- Trigger: New issue xuất hiện lần đầu
- Action: Gửi email ngay lập tức
- Environment: production

**Alert 3 — API response time cao:**
- Trigger: P95 response time > 3000ms trong 10 phút
- Action: Gửi email
- Environment: production

**Alert 4 — Search API failure:**
- Trigger: Error count có tag `transaction: /api/search` > 10 trong 5 phút
- Action: Gửi email + PagerDuty (nếu có)
- Environment: production

### Source Maps Upload (để xem stack trace đúng)

Sentry Wizard tự cấu hình. Kiểm tra `next.config.js`:

```javascript
const { withSentryConfig } = require('@sentry/nextjs');

const nextConfig = {
  // ... cấu hình Next.js
};

module.exports = withSentryConfig(nextConfig, {
  org: 'your-sentry-org',
  project: 'phatnguoi-frontend',
  authToken: process.env.SENTRY_AUTH_TOKEN,
  silent: true,
  hideSourceMaps: true,  // Không expose source maps ra public
  widenClientFileUpload: true,
});
```

### Sentry Performance Monitoring

```typescript
// Tạo custom transaction cho flow tra cứu
import * as Sentry from '@sentry/nextjs';

export async function searchPlateWithTracking(plateNumber: string) {
  return Sentry.startSpan(
    { name: 'search-plate', op: 'http.client' },
    async (span) => {
      span.setAttribute('plate_type', detectPlateType(plateNumber));

      const result = await fetch(`/api/search?plate=${plateNumber}`);

      span.setAttribute('has_violation', result.ok);
      return result.json();
    }
  );
}
```
