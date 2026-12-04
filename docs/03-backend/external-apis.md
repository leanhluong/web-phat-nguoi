# External APIs & Integrations — Web Tra Cứu Phạt Nguội

> Tài liệu này mô tả tất cả external services cần tích hợp, cách thiết kế adapter layer, và rủi ro/chiến lược dự phòng.

---

## Tổng quan

| Service | Mục đích | Status | Priority |
|---------|---------|--------|----------|
| Partner API (phạt nguội) | Dữ liệu cốt lõi | TBD | P0 — Bắt buộc |
| Resend / SendGrid | Gửi email | Nên dùng Resend | P0 — Bắt buộc |
| Shopee Affiliate | Monetization | Sẵn sàng | P1 — MVP |
| Google Analytics 4 | Analytics | Sẵn sàng | P1 — MVP |
| SMS (ESMS / ViettelSMS) | Thông báo | Optional | P2 — Sau MVP |
| Zalo / Momo QC | Quảng cáo | Optional | P2 — Sau MVP |

---

## 1. Partner API — Tra Cứu Phạt Nguội

### 1.1 Tình trạng hiện tại

**Status: TBD (Chưa xác định nhà cung cấp)**

Hiện tại chưa có hợp đồng với bên cung cấp API. Có 3 hướng tiếp cận khả thi:

| Hướng | Mô tả | Pros | Cons |
|-------|-------|------|------|
| **API bên thứ 3** | Mua API từ vendor cung cấp dữ liệu CSGT | Ổn định, có SLA | Chi phí, phụ thuộc vendor |
| **Scraping cổng CSGT** | Scrape từ `https://www.csgt.vn` | Miễn phí, chủ động | Dễ bị block, không ổn định, vi phạm ToS |
| **Hybrid** | API bên thứ 3 là primary, scraper là fallback | Cân bằng giữa ổn định và chi phí | Phức tạp hơn |

**Khuyến nghị:** Bắt đầu với scraper có controlled rate limit để validate product, sau đó chuyển sang API thương mại khi có traction.

### 1.2 Adapter Pattern — IViolationProvider

Thiết kế theo **Strategy Pattern + Adapter** để dễ dàng swap provider mà không thay đổi business logic.

**Interface:**

```csharp
// Domain/Interfaces/IViolationProvider.cs
public interface IViolationProvider
{
    /// <summary>Tên provider, dùng để logging và cache tagging</summary>
    string ProviderName { get; }

    /// <summary>Tra cứu vi phạm theo biển số</summary>
    Task<ViolationResult> QueryAsync(string bienSo, CancellationToken ct = default);
}

public record ViolationResult
{
    public bool Success { get; init; }
    public string BienSo { get; init; }
    public List<ViolationItem> Violations { get; init; } = new();
    public string ProviderName { get; init; }
    public DateTimeOffset QueriedAt { get; init; }
    public string? ErrorCode { get; init; }
    public string? ErrorMessage { get; init; }
}

public record ViolationItem
{
    public string Id { get; init; }
    public string LoaiViPham { get; init; }
    public DateOnly NgayPhat { get; init; }
    public string DiaDiem { get; init; }
    public long MucPhat { get; init; }          // VNĐ
    public string DonVi { get; init; }
    public string TrangThai { get; init; }       // CHUA_NOP_PHAT | DA_NOP_PHAT
    public string? SoQuyetDinh { get; init; }
}
```

**Triển khai các adapter:**

```csharp
// Infrastructure/ExternalApis/CsgtScraper/CsgtScraperAdapter.cs
public class CsgtScraperAdapter : IViolationProvider
{
    public string ProviderName => "csgt_scraper";
    // ... implement scraping logic
}

// Infrastructure/ExternalApis/ThirdPartyApi/ThirdPartyApiAdapter.cs
public class ThirdPartyApiAdapter : IViolationProvider
{
    public string ProviderName => "third_party_api";
    // ... implement HTTP client calls
}
```

**Orchestrator với fallback:**

```csharp
// Infrastructure/Services/ViolationService.cs
public class ViolationService
{
    private readonly IEnumerable<IViolationProvider> _providers;
    private readonly IViolationCacheRepository _cache;

    public async Task<ViolationResult> QueryWithFallbackAsync(string bienSo)
    {
        // 1. Check Redis cache
        var cached = await _cache.GetAsync(bienSo);
        if (cached != null && cached.ExpiresAt > DateTimeOffset.UtcNow)
            return cached.ToViolationResult(fromCache: true);

        // 2. Thử từng provider theo thứ tự ưu tiên
        foreach (var provider in _providers)
        {
            try
            {
                var result = await provider.QueryAsync(bienSo);
                if (result.Success)
                {
                    await _cache.SetAsync(bienSo, result, ttl: TimeSpan.FromHours(4));
                    return result;
                }
            }
            catch (Exception ex)
            {
                _logger.LogWarning(ex, "Provider {Provider} failed for {BienSo}",
                    provider.ProviderName, bienSo);
                // Tiếp tục thử provider tiếp theo
            }
        }

        // 3. Trả về stale cache nếu có (cache vẫn còn trong DB dù hết TTL)
        var staleCache = await _cache.GetStaleAsync(bienSo);
        if (staleCache != null)
            return staleCache.ToViolationResult(fromCache: true, isStale: true);

        throw new ViolationProviderException("Tất cả providers đều không khả dụng");
    }
}
```

**Đăng ký DI container:**

```csharp
// Program.cs
builder.Services.AddScoped<IViolationProvider, ThirdPartyApiAdapter>();
builder.Services.AddScoped<IViolationProvider, CsgtScraperAdapter>();
// Thứ tự đăng ký = thứ tự ưu tiên
```

### 1.3 Scraping CSGT — Chi tiết kỹ thuật

**Target URL:** `https://www.csgt.vn/tra-cuu-phuong-tien-vi-pham.html`

```
POST https://www.csgt.vn/lib/Request/TraCuu/trackingVehicle.php
Content-Type: application/x-www-form-urlencoded

bienso=51A-12345&loaiphuongtien=1
```

**Cần thiết lập:**
- User-Agent rotation để tránh block
- Rate limit tối đa: 1 request/5 giây per IP
- Retry với exponential backoff: 3 lần, delay 2s/5s/10s
- Circuit breaker: mở sau 5 lỗi liên tiếp trong 60 giây
- Dùng `HtmlAgilityPack` hoặc `AngleSharp` để parse HTML

**Cấu hình trong `appsettings.json`:**

```json
{
  "ViolationProviders": {
    "CsgtScraper": {
      "BaseUrl": "https://www.csgt.vn",
      "RequestDelayMs": 5000,
      "MaxRetries": 3,
      "CircuitBreakerThreshold": 5,
      "CircuitBreakerDurationSec": 60,
      "TimeoutSec": 15,
      "Enabled": true
    },
    "ThirdPartyApi": {
      "BaseUrl": "https://api.vendor.com",
      "ApiKey": "{{SECRET}}",
      "TimeoutSec": 10,
      "Enabled": false
    }
  }
}
```

### 1.4 Risk & Fallback Strategy

| Rủi ro | Xác suất | Tác động | Biện pháp |
|--------|----------|----------|----------|
| CSGT block IP | Cao | Cao | Rotate IP/proxy, giảm rate |
| CSGT thay đổi HTML structure | Cao | Cao | Monitor scraper errors, alert khi > 20% fail |
| Third-party API đột ngột tăng giá | Thấp | Trung bình | Contract rõ ràng, có scraper dự phòng |
| Third-party API down | Thấp | Cao | Fallback sang scraper + stale cache |
| Dữ liệu sai/cũ | Trung bình | Trung bình | Cache TTL 4h, hiển thị `cached_at` cho user |

**Stale-while-revalidate strategy:**
- Cache hit (còn TTL): trả về ngay, không gọi provider
- Cache miss: gọi provider, lưu cache, trả về kết quả
- Provider lỗi + stale cache còn trong DB (< 24h): trả về stale cache + warning
- Provider lỗi + không có cache: trả về lỗi 503

---

## 2. Shopee Affiliate API

### 2.1 Đăng ký và setup

1. Đăng ký tài khoản tại: `https://affiliate.shopee.vn`
2. Tạo ứng dụng affiliate, lấy `App ID` và `Secret Key`
3. Whitelist domain: `phatnguoi.vn`

### 2.2 Tạo Affiliate Link

**Cách 1: Deep link đơn giản (Không cần API)**

```
https://shp.ee/{short_code}?vc=phatnguoi_vn
```

Phù hợp cho link tĩnh đặt trên banner/blog.

**Cách 2: API tạo link động (Có tracking chi tiết)**

```http
POST https://open-api.affiliate.shopee.com.my/graphql
Authorization: Bearer {access_token}
Content-Type: application/json

{
  "query": "mutation generateShortLink($input: GenerateShortLinkInput!) { generateShortLink(input: $input) { shortLink } }",
  "variables": {
    "input": {
      "originUrl": "https://shopee.vn/product/xxx",
      "subIds": ["phatnguoi", "baner_homepage", "2026-04"]
    }
  }
}
```

**Response:**

```json
{
  "data": {
    "generateShortLink": {
      "shortLink": "https://s.shopee.vn/xxxxx"
    }
  }
}
```

### 2.3 Tracking clicks (server-side)

Khi user click vào link affiliate trên site:

```
GET /api/affiliate/redirect?campaign=shopee_insurance&target={encoded_url}
```

Backend ghi vào `affiliate_clicks`, sau đó redirect 302 đến link Shopee.

```csharp
[HttpGet("redirect")]
public async Task<IActionResult> Redirect(
    [FromQuery] string campaign,
    [FromQuery] string target)
{
    await _affiliateService.LogClickAsync(campaign, target, HttpContext);
    return Redirect(Uri.UnescapeDataString(target));
}
```

### 2.4 Sản phẩm Affiliate nên quảng cáo

| Danh mục | Gợi ý | Commission |
|----------|-------|-----------|
| Bảo hiểm xe máy | PTI, BSH trên Shopee | 5–15% |
| Camera hành trình | Nhiều brand | 3–8% |
| Mũ bảo hiểm | | 3–6% |
| Sạc dự phòng | | 2–5% |

**Placement gợi ý:**
- Trang kết quả tra cứu có vi phạm: banner bảo hiểm xe
- Trang kết quả không có vi phạm: banner camera hành trình
- Blog bài viết luật giao thông: link sản phẩm liên quan

---

## 3. Email Service — Resend

### 3.1 Lý do chọn Resend

- Free tier: 3,000 emails/tháng, 100/ngày
- API đơn giản, SDK .NET chính thức
- Deliverability tốt, không vào spam
- Hỗ trợ React Email templates

### 3.2 Setup

```bash
# Cài SDK
dotnet add package Resend
```

**Cấu hình:**

```json
// appsettings.json
{
  "Resend": {
    "ApiKey": "re_xxxxxxxxxxxx",
    "FromEmail": "noreply@phatnguoi.vn",
    "FromName": "Phạt Nguội VN"
  }
}
```

```csharp
// Program.cs
builder.Services.AddResend(o => {
    o.ApiToken = builder.Configuration["Resend:ApiKey"]!;
});
```

### 3.3 Email Templates cần có

#### Template 1: Welcome / Xác nhận đăng ký tài khoản

**Subject:** `Xác nhận tài khoản Phạt Nguội VN`

**Nội dung:**
- Chào mừng user
- Nút "Xác nhận email" dẫn đến `/api/auth/verify-email?token={token}`
- Link hết hạn sau 24 giờ

```csharp
await resend.EmailSendAsync(new EmailMessage
{
    From = "noreply@phatnguoi.vn",
    To = [user.Email],
    Subject = "Xác nhận tài khoản Phạt Nguội VN",
    HtmlBody = await _templateRenderer.RenderAsync("welcome", new {
        FullName = user.FullName,
        VerifyUrl = $"https://phatnguoi.vn/xac-nhan?token={token}"
    })
});
```

#### Template 2: Cảnh báo vi phạm mới (Violation Alert)

**Subject:** `[Phạt Nguội] Biển số {bienso} có vi phạm mới`

**Nội dung:**
- Tóm tắt vi phạm: ngày, loại, địa điểm, mức phạt
- Nút "Xem chi tiết" dẫn về site
- Link "Tra cứu bảo hiểm" (affiliate)
- Link hủy đăng ký nhận thông báo

```csharp
// Infrastructure/Services/EmailService.cs
public async Task SendViolationAlertAsync(
    Subscription sub,
    List<ViolationItem> violations)
{
    await _resend.EmailSendAsync(new EmailMessage
    {
        From = "noreply@phatnguoi.vn",
        To = [sub.Email],
        Subject = $"[Phạt Nguội] Biển số {sub.BienSo} có {violations.Count} vi phạm mới",
        HtmlBody = await _templateRenderer.RenderAsync("violation-alert", new {
            BienSo = sub.BienSo,
            Violations = violations,
            DetailUrl = $"https://phatnguoi.vn/tra-cuu?bienso={sub.BienSo}",
            UnsubscribeUrl = $"https://phatnguoi.vn/huy-dang-ky?token={sub.Token}"
        })
    });
}
```

#### Template 3: Xác nhận Subscription

**Subject:** `Xác nhận đăng ký theo dõi biển số {bienso}`

**Nội dung:**
- Xác nhận đã đăng ký thành công
- Nút "Xác nhận email" để kích hoạt
- Hướng dẫn unsubscribe

#### Template 4: Hủy đăng ký thành công

**Subject:** `Đã hủy theo dõi biển số {bienso}`

**Nội dung:**
- Xác nhận đã hủy thành công
- Link đăng ký lại nếu muốn

### 3.4 Email gửi transactional vs Marketing

| Loại | Volume | Cấu hình |
|------|--------|---------|
| Verify email | Thấp | Transactional, ưu tiên cao |
| Violation alert | Trung bình | Transactional |
| Newsletter/blog | Tùy chọn | Marketing, dùng List-Unsubscribe header |

---

## 4. SMS — Optional (Sau MVP)

### 4.1 So sánh nhà cung cấp VN

| Provider | Giá/SMS | Trial | Ghi chú |
|----------|---------|-------|---------|
| **ESMS** | ~550–700 VNĐ | Có | API tốt, SDK đa nền tảng |
| **ViettelSMS** | ~500–650 VNĐ | Cần thương thảo | Cần đăng ký doanh nghiệp |
| **SpeedSMS** | ~500–600 VNĐ | Có | Đơn giản, phù hợp startup |

**Khuyến nghị:** ESMS hoặc SpeedSMS cho giai đoạn đầu.

### 4.2 Khi nào dùng SMS vs Email

| Tình huống | Kênh ưu tiên | Lý do |
|-----------|-------------|-------|
| Vi phạm mới | Email | Chi phí thấp, đủ urgent |
| Vi phạm cần nộp phạt gấp (< 24h) | SMS + Email | Đảm bảo user nhận được |
| Subscription verify | Email only | SMS verify không cần thiết |

### 4.3 Ước tính chi phí SMS

Giả sử 10,000 subscriptions active, 5% có vi phạm mới mỗi tháng:
- 500 SMS/tháng × 700 VNĐ = **350,000 VNĐ/tháng**

Chi phí thấp, có thể cân nhắc ở giai đoạn sau MVP khi có revenue.

### 4.4 IViolationProvider adapter cho SMS (Interface)

```csharp
// Domain/Interfaces/ISmsService.cs
public interface ISmsService
{
    Task<bool> SendAsync(string phone, string message, CancellationToken ct = default);
}

// Infrastructure/ExternalApis/Esms/EsmsAdapter.cs
public class EsmsAdapter : ISmsService
{
    // POST https://rest.esms.vn/MainService.svc/json/SendMultipleMessage_V4_post_json/
}
```

---

## 5. Google Analytics 4 — Measurement Protocol

### 5.1 Mục đích server-side tracking

GA4 client-side (gtag.js) có thể bị block bởi ad-blocker. Server-side tracking bổ sung qua **Measurement Protocol** đảm bảo data đầy đủ hơn.

### 5.2 Setup

**Cần:**
- GA4 Measurement ID: `G-XXXXXXXXXX`
- API Secret: tạo trong GA4 Admin → Data Streams → Measurement Protocol API Secrets

**Cấu hình:**

```json
{
  "GoogleAnalytics": {
    "MeasurementId": "G-XXXXXXXXXX",
    "ApiSecret": "{{SECRET}}",
    "Endpoint": "https://www.google-analytics.com/mp/collect",
    "DebugEndpoint": "https://www.google-analytics.com/debug/mp/collect"
  }
}
```

### 5.3 Gửi event lên GA4

```csharp
// Infrastructure/ExternalApis/GoogleAnalytics/GA4Client.cs
public class GA4Client
{
    private readonly HttpClient _http;
    private readonly string _measurementId;
    private readonly string _apiSecret;

    public async Task TrackEventAsync(string clientId, string eventName, object? parameters = null)
    {
        var url = $"https://www.google-analytics.com/mp/collect" +
                  $"?measurement_id={_measurementId}&api_secret={_apiSecret}";

        var payload = new
        {
            client_id = clientId,  // anonymous unique ID từ cookie _ga
            events = new[]
            {
                new { name = eventName, @params = parameters ?? new { } }
            }
        };

        await _http.PostAsJsonAsync(url, payload);
    }
}
```

### 5.4 Events cần track (Server-side)

| Event | Khi nào | Parameters |
|-------|---------|-----------|
| `search_plate` | Sau mỗi lần tra cứu | `has_violation`, `violation_count`, `source` |
| `subscription_complete` | Sau khi verify subscription | `channel` |
| `violation_alert_sent` | Sau khi gửi notification | `channel`, `violation_count` |
| `affiliate_click` | Khi redirect affiliate | `campaign`, `bien_so_masked` |

### 5.5 Client ID

- Lấy từ cookie `_ga` do GA4 client-side tạo: `GA1.1.{client_id}.{timestamp}`
- Parse `client_id` từ phần thứ 3 của cookie value
- Nếu không có cookie, tạo anonymous UUID và lưu trong cookie 1 năm

---

## 6. Quảng cáo — Zalo & Momo

### 6.1 Zalo Official Account (ZOA)

**Mục đích:** Gửi thông báo vi phạm qua Zalo (thay thế SMS với chi phí thấp hơn)

**Điều kiện:** Cần đăng ký Zalo Official Account, duyệt message template

**API endpoint:**

```http
POST https://openapi.zalo.me/v3.0/oa/message/cs
Authorization: Bearer {oa_access_token}
Content-Type: application/json

{
  "recipient": {
    "user_id": "{zalo_user_id}"
  },
  "message": {
    "attachment": {
      "type": "template",
      "payload": {
        "template_type": "transaction",
        "elements": [
          {
            "type": "header",
            "content": "Vi phạm giao thông"
          },
          {
            "type": "text",
            "content": "Biển số {bienso} có vi phạm mới: {loai_vi_pham}"
          }
        ],
        "buttons": [
          {
            "title": "Xem chi tiết",
            "type": "oa.open.url",
            "payload": { "url": "https://phatnguoi.vn/tra-cuu?bienso={bienso}" }
          }
        ]
      }
    }
  }
}
```

**Hạn chế:**
- Chỉ gửi được khi user đã follow ZOA và cho phép nhận tin
- Cần user authorize Zalo login và cấp quyền nhận message
- Phù hợp hơn ở giai đoạn sau khi có user base

**Banner QC Zalo:**
- Đăng ký Zalo Ads: `https://ads.zalo.me`
- Định dạng banner: 1200×628px (landscape), 600×600px (square)
- Target: tuổi 25–45, sở thích xe cộ, giao thông
- CPC khoảng 500–1,500 VNĐ/click

### 6.2 Momo Payment QC (MoMo Ads)

**Mục đích:** Banner quảng cáo trong app Momo, target người dùng có xe

**Liên hệ:** `https://business.momo.vn` — cần đăng ký tài khoản business

**Định dạng banner:**
- Native banner: 960×240px
- Interstitial: 750×1334px
- Budget tối thiểu: 500,000 VNĐ/chiến dịch

**Tracking:** Dùng UTM params để track traffic từ Momo về site:
```
https://phatnguoi.vn/?utm_source=momo&utm_medium=banner&utm_campaign={campaign_name}
```

### 6.3 Google AdSense (Gợi ý thêm)

Ngoài Zalo/Momo, cân nhắc tích hợp Google AdSense cho display ads:

1. Đăng ký tại `https://adsense.google.com`
2. Thêm `<script>` vào `<head>` của frontend
3. Đặt ad unit tại: sidebar, giữa content blog, sau kết quả tra cứu
4. Ước tính: RPM (Revenue per 1,000 views) khoảng $0.5–2 cho traffic VN

---

## 7. Tổng hợp Environment Variables

Tất cả secrets phải lưu trong **environment variables** hoặc **Azure Key Vault / AWS Secrets Manager**, không được hardcode trong appsettings.

```bash
# Database
ConnectionStrings__Default=Host=localhost;Database=phatnguoi;Username=app;Password=***

# Redis
Redis__ConnectionString=localhost:6379

# JWT
Jwt__SecretKey=minimum-32-characters-secret-key
Jwt__Issuer=phatnguoi.vn
Jwt__Audience=phatnguoi.vn
Jwt__AccessTokenExpiryMinutes=15
Jwt__RefreshTokenExpiryDays=30

# Violation Providers
ViolationProviders__CsgtScraper__Enabled=true
ViolationProviders__ThirdPartyApi__Enabled=false
ViolationProviders__ThirdPartyApi__ApiKey=***

# Resend Email
Resend__ApiKey=re_***

# Google Analytics
GoogleAnalytics__MeasurementId=G-XXXXXXXXXX
GoogleAnalytics__ApiSecret=***

# SMS (khi enable)
Esms__ApiKey=***
Esms__SecretKey=***

# Shopee Affiliate
ShopeeAffiliate__AppId=***
ShopeeAffiliate__SecretKey=***
```

---

## 8. Giám sát và Alerting

| Service | Metric cần monitor | Ngưỡng alert |
|---------|------------------|-------------|
| Partner API | Error rate | > 20% trong 5 phút |
| Partner API | Response time | P95 > 10 giây |
| Resend | Bounce rate | > 5% |
| Redis | Memory usage | > 80% |
| PostgreSQL | Connection pool | > 90% |

**Công cụ gợi ý:** Sentry (error tracking) + Grafana/Prometheus (metrics) hoặc đơn giản hơn là UptimeRobot + email alert.
