# Pages Specification — Frontend Chi Tiết

> Cập nhật: 2026-04-13
> Đây là tài liệu đặc tả chi tiết để FE developer tự implement không cần hỏi thêm.

---

## 1. Trang chủ — `/`

### Mục tiêu
- Landing page chính cho SEO organic
- Chuyển đổi visitor → tra cứu biển số
- Upsell đăng ký thông báo

### Render Method
**SSR** — cần fresh data cho quick stats (lượt tra cứu hôm nay)

### Layout tổng thể

```
┌─────────────────────────────────────────────┐
│  HEADER (logo + nav + AdBanner 728x90)      │
├─────────────────────────────────────────────┤
│  HERO SECTION                               │
│  - H1: "Tra Cứu Phạt Nguội Nhanh Nhất"     │
│  - SearchBox (biển số input + nút tra cứu)  │
│  - CTA phụ: "Đăng ký nhận thông báo tự động"│
│  - TrustSignals (logo đối tác, số liệu)     │
├─────────────────────────────────────────────┤
│  QuickStats (lượt tra cứu hôm nay, tổng)    │
├─────────────────────────────────────────────┤
│  AdBanner (responsive banner 970x90 hoặc    │
│  320x50 mobile)                             │
├─────────────────────────────────────────────┤
│  HOW IT WORKS (3 bước đơn giản)             │
├─────────────────────────────────────────────┤
│  FOOTER                                     │
└─────────────────────────────────────────────┘
```

### Components

| Component | Props chính | Mô tả |
|-----------|-------------|-------|
| `SearchBox` | `defaultValue?: string`, `onSearch: (bienso) => void` | Input biển số + validate format + submit |
| `HeroBanner` | — | H1, mô tả, background gradient |
| `AdBanner` | `slot: string`, `format: 'leaderboard' \| 'banner' \| 'rectangle'` | Google AdSense wrapper |
| `QuickStats` | `todayCount: number`, `totalCount: number` | Badge số lượt tra cứu |
| `TrustSignals` | — | Logo cơ quan, "Dữ liệu từ Cục CSGT", số user |
| `HowItWorks` | — | 3 bước: Nhập biển số → Xem kết quả → Đăng ký theo dõi |

### Data Requirements

```typescript
// Server-side fetch tại page.tsx
type HomePageData = {
  stats: {
    todaySearchCount: number;
    totalSearchCount: number;
  };
};
```

### SEO

```typescript
// app/(public)/page.tsx
export const metadata: Metadata = {
  title: "Tra Cứu Phạt Nguội Biển Số Xe | Nhanh - Chính Xác - Miễn Phí",
  description: "Tra cứu phạt nguội xe ô tô, xe máy theo biển số nhanh nhất. Cập nhật dữ liệu từ Cục CSGT. Miễn phí, không cần đăng ký.",
  keywords: ["tra cứu phạt nguội", "kiểm tra phạt nguội", "phạt nguội biển số"],
  openGraph: {
    title: "Tra Cứu Phạt Nguội — Nhanh & Chính Xác",
    description: "Kiểm tra xe bạn có bị phạt nguội không chỉ trong 5 giây",
    images: ["/og-image.jpg"],
  },
};
```

### Monetization Placements

| Vị trí | Loại | Size | Ghi chú |
|--------|------|------|---------|
| Header top | AdSense Banner | 728x90 (desktop) / 320x50 (mobile) | Luôn hiển thị |
| Dưới hero section | AdSense Banner | 970x90 hoặc responsive | Hiển thị sau 1s để không ảnh hưởng LCP |

### Validation biển số

```
Ô tô:  [0-9]{2}[A-Z]{1,2}-[0-9]{4,5}  → VD: 51A-12345, 30AB-1234
Xe máy: [0-9]{2}[A-Z]{1}-[0-9]{4,5}   → VD: 51A1-23456
```

---

## 2. Trang kết quả — `/ket-qua/[bienso]`

### Mục tiêu
- Trang SEO quan trọng nhất — index per biển số
- Hiển thị đầy đủ thông tin phạt
- Monetize tối đa sau khi user đã có thông tin cần

### Render Method
**SSR** — dữ liệu phạt thay đổi thường xuyên, cần fresh mỗi request

### Layout tổng thể

```
┌─────────────────────────────────────┬───────────────┐
│  HEADER                             │               │
├─────────────────────────────────────┤  SIDEBAR      │
│  Breadcrumb: Trang chủ > Kết quả   │               │
├─────────────────────────────────────┤  AdBanner     │
│  ViolationCard                      │  Rectangle    │
│  (thông tin biển số + trạng thái)   │  300x250      │
├─────────────────────────────────────┤               │
│  ViolationList (danh sách vi phạm)  │  SearchBox    │
│  hoặc NoViolationBanner             │  (tra cứu     │
├─────────────────────────────────────┤  biển khác)   │
│  NotificationCTA                    │               │
│  "Đăng ký nhận thông báo tự động"  │               │
├─────────────────────────────────────┤               │
│  AffiliateWidget (Shopee products)  │               │
├─────────────────────────────────────┤               │
│  InsuranceBanner                    │               │
├─────────────────────────────────────┤               │
│  AdBanner (sau nội dung)            │               │
├─────────────────────────────────────┴───────────────┤
│  RelatedSearches + ShareButtons                     │
├─────────────────────────────────────────────────────┤
│  FOOTER                                             │
└─────────────────────────────────────────────────────┘
```

### Components

| Component | Props chính | Mô tả |
|-----------|-------------|-------|
| `ViolationCard` | `bienso: string`, `vehicleInfo?: VehicleInfo` | Card tóm tắt: biển số, loại xe, tổng số vi phạm |
| `ViolationList` | `violations: Violation[]` | Danh sách từng vi phạm |
| `ViolationItem` | `violation: Violation` | 1 vi phạm: ngày, lỗi, mức phạt, nơi vi phạm, trạng thái |
| `NoViolationBanner` | `bienso: string` | Banner "Không tìm thấy vi phạm" + upsell đăng ký theo dõi |
| `NotificationCTA` | `bienso: string` | Banner đăng ký thông báo, pre-fill biển số |
| `AffiliateWidget` | `vehicleType: 'oto' \| 'xemay'` | Shopee product widget theo loại xe |
| `InsuranceBanner` | — | Banner so sánh bảo hiểm, link sang `/bao-hiem` |
| `ShareButtons` | `bienso: string`, `url: string` | Nút chia sẻ Facebook, Zalo, copy link |
| `RelatedSearches` | `province: string` | Gợi ý tra cứu biển số cùng tỉnh |

### Data Types

```typescript
type Violation = {
  id: string;
  date: string;              // "2026-03-15"
  time?: string;             // "14:30"
  type: string;              // "Vượt đèn đỏ"
  fine: number;              // 4500000 (VND)
  location: string;          // "Đường Nguyễn Huệ, Q.1, TP.HCM"
  agency: string;            // "CSGT TP.HCM"
  status: 'chua_nop' | 'da_nop' | 'da_xu_ly';
  plateNumber: string;
};

type VehicleInfo = {
  plateNumber: string;
  vehicleType: 'oto' | 'xemay';
  province: string;          // Tỉnh đăng ký
};

type ResultPageData = {
  vehicleInfo: VehicleInfo;
  violations: Violation[];
  lastChecked: string;       // ISO timestamp
};
```

### SEO per biển số

```typescript
// app/(public)/ket-qua/[bienso]/page.tsx
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const bienso = decodeURIComponent(params.bienso).toUpperCase();
  return {
    title: `Tra Cứu Phạt Nguội ${bienso} — Kết Quả Mới Nhất`,
    description: `Kết quả tra cứu phạt nguội biển số ${bienso}. Xem chi tiết vi phạm, mức phạt, địa điểm và hướng dẫn nộp phạt.`,
    robots: { index: true, follow: true },
  };
}
```

### Trạng thái vi phạm — UI mapping

| status | Badge | Màu |
|--------|-------|-----|
| `chua_nop` | Chưa nộp phạt | Đỏ |
| `da_nop` | Đã nộp phạt | Xanh lá |
| `da_xu_ly` | Đã xử lý | Xanh dương |

### Monetization Placements

| Vị trí | Loại | Ghi chú |
|--------|------|---------|
| Sidebar phải | AdSense 300x250 | Sticky khi scroll |
| Sau ViolationList | NotificationCTA Banner | CTA đăng ký thông báo tự động |
| Sau NotificationCTA | AffiliateWidget Shopee | Sản phẩm: camera hành trình, mũ BH, phụ tùng |
| Sau Affiliate | InsuranceBanner | Link affiliate sang trang bảo hiểm |
| Trước footer | AdSense Banner | 970x90 |

### Trường hợp biên

- **Biển số không hợp lệ:** Redirect về `/` kèm thông báo lỗi
- **Biển số hợp lệ nhưng không có dữ liệu:** Hiển thị `NoViolationBanner`
- **API lỗi/timeout:** Hiển thị error state + nút thử lại
- **Biển số mới (chưa từng có phạt):** Tương tự không có dữ liệu

---

## 3. Trang blog — `/blog/[slug]`

### Mục tiêu
- SEO organic cho từ khóa long-tail
- Establish authority về luật giao thông
- Internal link về trang tra cứu

### Render Method
**SSG** với `generateStaticParams` — build trước toàn bộ bài viết, revalidate theo ISR (revalidate: 3600)

### Layout tổng thể

```
┌─────────────────────────────────────┬───────────────┐
│  HEADER                             │               │
├─────────────────────────────────────┤  SIDEBAR      │
│  Breadcrumb                         │               │
├─────────────────────────────────────┤  SearchBox    │
│  Article Header                     │  (mini)       │
│  - H1 (tiêu đề bài viết)            │               │
│  - Meta: ngày đăng, tác giả, tag    │  RelatedPosts │
│  - Featured image                   │  (5 bài)      │
├─────────────────────────────────────┤               │
│  Article Body                       │  AdBanner     │
│  (nội dung Markdown/MDX)            │  300x250      │
│                                     │               │
│  [AdBanner trong bài — sau ~400 chữ]│  TableOfCont  │
│                                     │  ents (sticky)│
│  [nội dung tiếp theo...]            │               │
├─────────────────────────────────────┤               │
│  ShareButtons                       │               │
├─────────────────────────────────────┤               │
│  SearchCTA ("Tra cứu biển số ngay") │               │
├─────────────────────────────────────┴───────────────┤
│  RelatedPosts Grid (3 bài liên quan)                │
├─────────────────────────────────────────────────────┤
│  FOOTER                                             │
└─────────────────────────────────────────────────────┘
```

### Components

| Component | Props chính | Mô tả |
|-----------|-------------|-------|
| `ArticleHeader` | `post: BlogPost` | H1, meta info, featured image |
| `ArticleBody` | `content: string` | Render MDX/HTML content |
| `TableOfContents` | `headings: Heading[]` | Auto-generate từ H2/H3, sticky sidebar |
| `ShareButtons` | `url: string`, `title: string` | Facebook, Zalo, Twitter, copy link |
| `RelatedPosts` | `posts: BlogPost[]`, `limit?: number` | Grid bài liên quan |
| `SearchCTA` | — | Banner "Tra cứu biển số ngay" — link về `/` |
| `AdBanner` | `slot: string` | AdSense in-article |

### Data Types

```typescript
type BlogPost = {
  slug: string;
  title: string;
  description: string;       // Meta description, tối đa 160 ký tự
  content: string;           // HTML hoặc MDX
  featuredImage: string;
  author: string;
  publishedAt: string;       // ISO date
  updatedAt: string;
  tags: string[];
  readingTime: number;       // phút
  relatedSlugs: string[];
};
```

### Schema Markup bắt buộc

```typescript
// Thêm vào <head> của trang
const articleSchema = {
  "@context": "https://schema.org",
  "@type": "Article",
  "headline": post.title,
  "description": post.description,
  "image": post.featuredImage,
  "datePublished": post.publishedAt,
  "dateModified": post.updatedAt,
  "author": { "@type": "Person", "name": post.author },
  "publisher": {
    "@type": "Organization",
    "name": "Tra Cứu Phạt Nguội",
    "logo": { "@type": "ImageObject", "url": "/logo.png" }
  }
};

const breadcrumbSchema = {
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  "itemListElement": [
    { "@type": "ListItem", "position": 1, "name": "Trang chủ", "item": "/" },
    { "@type": "ListItem", "position": 2, "name": "Blog", "item": "/blog" },
    { "@type": "ListItem", "position": 3, "name": post.title }
  ]
};
```

### Monetization Placements

| Vị trí | Loại | Ghi chú |
|--------|------|---------|
| Sidebar | AdSense 300x250 | Sticky |
| In-article (sau ~400 chữ) | AdSense In-Article | Responsive |
| Cuối bài, trước related posts | SearchCTA Banner | Link về trang tra cứu — KHÔNG phải ad |

---

## 4. Trang đăng ký thông báo — `/dang-ky-thong-bao`

### Mục tiêu
- Thu thập email/SĐT để push notification khi xe bị phạt mới
- Upsell gói premium (paid alerts qua SMS/Zalo)
- Tăng retention — user quay lại trang

### Render Method
**SSR** — không cần SSG vì không có content tĩnh

### Layout tổng thể

```
┌─────────────────────────────────────────────────────┐
│  HEADER                                             │
├─────────────────────────────────────────────────────┤
│  Hero: "Không bao giờ bỏ lỡ thông báo phạt nguội"  │
│  Subtext: Giải thích ngắn dịch vụ                  │
├────────────────────────────┬────────────────────────┤
│  ĐĂNG KÝ FORM              │  PRICING COMPARISON    │
│                            │                        │
│  [ Biển số xe ]            │  FREE vs. PREMIUM      │
│  [ Email ]                 │  - Free: Email, 1 xe   │
│  [ SĐT (optional) ]        │  - Premium: SMS/Zalo,  │
│  [ Tần suất: dropdown ]    │    không giới hạn xe   │
│                            │                        │
│  [ ĐĂNG KÝ MIỄN PHÍ ]     │  Giá: 29.000đ/tháng   │
│                            │                        │
│  Terms checkbox            │                        │
├────────────────────────────┴────────────────────────┤
│  HOW IT WORKS (timeline 4 bước)                    │
├─────────────────────────────────────────────────────┤
│  TRUST SIGNALS + TESTIMONIALS                       │
├─────────────────────────────────────────────────────┤
│  FAQ (Accordion)                                    │
├─────────────────────────────────────────────────────┤
│  FOOTER                                             │
└─────────────────────────────────────────────────────┘
```

### Components

| Component | Props chính | Mô tả |
|-----------|-------------|-------|
| `NotificationForm` | `defaultBienso?: string` | Form đăng ký, validate realtime |
| `PricingTable` | — | So sánh Free vs. Premium dạng card |
| `HowItWorks` | `steps: Step[]` | Timeline 4 bước |
| `TrustSignals` | — | Số user đã đăng ký, đánh giá |
| `FAQAccordion` | `items: FAQ[]` | Câu hỏi thường gặp |

### Form Fields & Validation

```typescript
type NotificationFormData = {
  bienso: string;          // required, validate format
  email: string;           // required, validate email
  phone?: string;          // optional, validate VN phone
  frequency: 'daily' | 'weekly' | 'instant'; // default: instant
  plan: 'free' | 'premium'; // default: free
};

// Validation rules
const rules = {
  bienso: /^[0-9]{2}[A-Z]{1,2}-[0-9]{4,5}$/i,
  email: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
  phone: /^(0|\+84)[0-9]{9}$/,
};
```

### Pricing Plans

| Feature | Free | Premium (29.000đ/tháng) |
|---------|------|--------------------------|
| Số biển số | 1 xe | Không giới hạn |
| Kênh thông báo | Email | Email + SMS + Zalo |
| Tần suất | 1 lần/ngày | Ngay lập tức |
| Lịch sử | 7 ngày | 1 năm |

### Flow sau submit

1. Validate form phía client
2. POST `/api/notifications/register`
3. Success → Redirect `/tai-khoan` (nếu đã login) hoặc hiển thị modal xác nhận email
4. Error → Hiển thị error inline từng field

### FAQ gợi ý content

- "Dữ liệu phạt nguội từ đâu?" → Cục CSGT (csgt.vn)
- "Có mất phí không?" → Gói cơ bản miễn phí
- "Thông báo qua kênh nào?" → Email (free), SMS/Zalo (premium)
- "Tôi có thể hủy bất cứ lúc nào không?" → Có
- "Dữ liệu cá nhân của tôi có an toàn không?" → Link privacy policy

---

## 5. Trang bảo hiểm — `/bao-hiem`

### Mục tiêu
- Affiliate revenue từ bảo hiểm xe
- SEO cho từ khóa "mua bảo hiểm xe", "so sánh bảo hiểm ô tô"

### Render Method
**SSG** + ISR (revalidate: 86400) — giá bảo hiểm thay đổi ít

### Layout tổng thể

```
┌─────────────────────────────────────────────────────┐
│  Hero: "So Sánh & Mua Bảo Hiểm Xe Tốt Nhất"       │
├─────────────────────────────────────────────────────┤
│  FilterBar: [Loại xe] [Tỉnh/TP] [Loại bảo hiểm]   │
├─────────────────────────────────────────────────────┤
│  InsuranceCardGrid (danh sách gói bảo hiểm)         │
│  - Logo công ty, tên gói, giá, quyền lợi chính      │
│  - Nút "Mua ngay" → affiliate link                 │
├─────────────────────────────────────────────────────┤
│  ComparisonTable (so sánh chi tiết 3 gói)           │
├─────────────────────────────────────────────────────┤
│  FAQ + Hướng dẫn mua bảo hiểm                      │
└─────────────────────────────────────────────────────┘
```

### Components

| Component | Props | Mô tả |
|-----------|-------|-------|
| `InsuranceCard` | `plan: InsurancePlan` | Card 1 gói bảo hiểm |
| `ComparisonTable` | `plans: InsurancePlan[]` | Bảng so sánh tối đa 3 gói |
| `FilterBar` | `onFilter: FilterFn` | Lọc theo loại xe, tỉnh, loại BH |

---

## 6. Shared Components (dùng nhiều trang)

### `SearchBox`

```typescript
type SearchBoxProps = {
  defaultValue?: string;
  size?: 'sm' | 'md' | 'lg';      // lg cho trang chủ, sm cho sidebar
  onSearch: (bienso: string) => void;
  isLoading?: boolean;
};
```

- Validate format biển số realtime (highlight lỗi)
- Auto-uppercase khi nhập
- Auto-format dấu gạch ngang (51A12345 → 51A-12345)
- Submit bằng Enter hoặc nút bấm
- Loading spinner trong nút khi đang fetch

### `AdBanner`

```typescript
type AdBannerProps = {
  slot: string;                     // AdSense ad slot ID
  format: 'leaderboard' | 'banner' | 'rectangle' | 'in-article';
  className?: string;
};
```

- Wrap trong `Suspense` + lazy load để không block LCP
- Fallback: placeholder cùng kích thước (tránh CLS)
- Chỉ render phía client (`'use client'`)

### `Header`

- Logo + nav links chính
- Nút "Tra cứu ngay" (CTA nổi bật)
- Nút đăng nhập / avatar user
- Mobile: hamburger menu
- AdBanner 728x90 ngay dưới nav (desktop only)

### `Footer`

- Links: Giới thiệu, Liên hệ, Blog, CSBM, ĐKSD
- Social: Facebook, Zalo Group
- Copyright + disclaimer về dữ liệu
- **Không** đặt AdBanner trong footer (ảnh hưởng chất lượng ad)

---

## 7. Responsive Breakpoints

| Breakpoint | Tailwind | Mô tả |
|------------|---------|-------|
| < 640px | (default) | Mobile — single column, no sidebar |
| 640–1024px | `sm:` / `md:` | Tablet — layout 2 cột một số trang |
| > 1024px | `lg:` | Desktop — full layout với sidebar |

### Lưu ý ad trên mobile

- `728x90` (leaderboard) → ẩn trên mobile, thay bằng `320x50`
- Sidebar ads → ẩn hoàn toàn trên mobile, thay bằng in-content banner
- Dùng Tailwind: `hidden lg:block` / `block lg:hidden`
