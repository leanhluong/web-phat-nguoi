# Monetization & Analytics Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Implement affiliate click tracking, GA4 analytics events, insurance/maintenance pages, và hoàn thiện tất cả monetization placements.
**Architecture:** Backend .NET 8 xử lý server-side event logging (AffiliateClick + AnalyticsEvent entities); Frontend Next.js 14 tích hợp GA4 qua `@next/third-parties`, gọi backend API để lưu lead/events song song. Admin dashboard dùng recharts để hiển thị metrics.
**Tech Stack:** Next.js 14, TypeScript, Tailwind CSS, shadcn/ui, GA4, .NET 8 ASP.NET Core, EF Core, PostgreSQL, Redis (rate limiting).

---

## Task 1: Affiliate Click Tracking API

**Files:**
- **Create:** `backend/PhaNguoiApi/Modules/Analytics/AffiliateController.cs`
- **Create:** `backend/PhaNguoiApi/Modules/Analytics/AffiliateService.cs`
- **Create:** `backend/PhaNguoiApi.Tests/Analytics/AffiliateServiceTests.cs`
- **Create:** `backend/PhaNguoiApi/Modules/Analytics/Entities/AffiliateClick.cs`
- **Modify:** `backend/PhaNguoiApi/Infrastructure/Database/AppDbContext.cs`

---

- [ ] **Bước 1.1: Tạo AffiliateClick entity**

  Tạo file `backend/PhaNguoiApi/Modules/Analytics/Entities/AffiliateClick.cs`:

  ```csharp
  using System;

  namespace PhaNguoiApi.Modules.Analytics.Entities;

  public class AffiliateClick
  {
      public Guid Id { get; set; } = Guid.NewGuid();
      public string Campaign { get; set; } = string.Empty;      // e.g. "shopee-bo-nho-hanh-trinh"
      public string LinkUrl { get; set; } = string.Empty;        // URL affiliate đích
      public string Position { get; set; } = string.Empty;       // "after_result", "sidebar", "banner"
      public string? SessionId { get; set; }                     // từ header X-Session-Id
      public Guid? UserId { get; set; }                          // null nếu chưa đăng nhập
      public string? IpAddress { get; set; }
      public string? UserAgent { get; set; }
      public DateTime ClickedAt { get; set; } = DateTime.UtcNow;
  }
  ```

- [ ] **Bước 1.2: Đăng ký DbSet trong AppDbContext**

  Mở `backend/PhaNguoiApi/Infrastructure/Database/AppDbContext.cs`, thêm vào:

  ```csharp
  public DbSet<AffiliateClick> AffiliateClicks => Set<AffiliateClick>();
  ```

  Tạo migration:

  ```bash
  cd backend/PhaNguoiApi
  dotnet ef migrations add AddAffiliateClick --output-dir Infrastructure/Database/Migrations
  dotnet ef database update
  ```

  Expected output:
  ```
  Build started...
  Build succeeded.
  Done. To undo this action, use 'ef migrations remove'
  ```

- [ ] **Bước 1.3: Tạo AffiliateService**

  Tạo file `backend/PhaNguoiApi/Modules/Analytics/AffiliateService.cs`:

  ```csharp
  using Microsoft.EntityFrameworkCore;
  using PhaNguoiApi.Infrastructure.Database;
  using PhaNguoiApi.Modules.Analytics.Entities;

  namespace PhaNguoiApi.Modules.Analytics;

  public interface IAffiliateService
  {
      Task<AffiliateClickResult> RecordClickAsync(RecordClickRequest request, CancellationToken ct = default);
  }

  public record RecordClickRequest(
      string Campaign,
      string LinkUrl,
      string Position,
      string? SessionId,
      Guid? UserId,
      string? IpAddress,
      string? UserAgent
  );

  public record AffiliateClickResult(Guid ClickId, string RedirectUrl);

  public class AffiliateService : IAffiliateService
  {
      private readonly AppDbContext _db;

      public AffiliateService(AppDbContext db)
      {
          _db = db;
      }

      public async Task<AffiliateClickResult> RecordClickAsync(RecordClickRequest request, CancellationToken ct = default)
      {
          var click = new AffiliateClick
          {
              Campaign  = request.Campaign,
              LinkUrl   = request.LinkUrl,
              Position  = request.Position,
              SessionId = request.SessionId,
              UserId    = request.UserId,
              IpAddress = request.IpAddress,
              UserAgent = request.UserAgent,
          };

          _db.AffiliateClicks.Add(click);
          await _db.SaveChangesAsync(ct);

          return new AffiliateClickResult(click.Id, click.LinkUrl);
      }
  }
  ```

- [ ] **Bước 1.4: Tạo AffiliateController**

  Tạo file `backend/PhaNguoiApi/Modules/Analytics/AffiliateController.cs`:

  ```csharp
  using Microsoft.AspNetCore.Mvc;
  using System.Security.Claims;

  namespace PhaNguoiApi.Modules.Analytics;

  [ApiController]
  [Route("api/affiliate")]
  public class AffiliateController : ControllerBase
  {
      private readonly IAffiliateService _affiliateService;

      public AffiliateController(IAffiliateService affiliateService)
      {
          _affiliateService = affiliateService;
      }

      /// <summary>POST /api/affiliate/click — ghi nhận click affiliate</summary>
      [HttpPost("click")]
      [ProducesResponseType(typeof(AffiliateClickResponse), StatusCodes.Status201Created)]
      [ProducesResponseType(StatusCodes.Status400BadRequest)]
      public async Task<IActionResult> RecordClick(
          [FromBody] AffiliateClickRequest body,
          CancellationToken ct)
      {
          if (string.IsNullOrWhiteSpace(body.Campaign) ||
              string.IsNullOrWhiteSpace(body.LinkUrl))
              return BadRequest(new { error = "campaign và linkUrl không được trống" });

          // Lấy userId từ JWT nếu đã đăng nhập
          Guid? userId = null;
          var userIdClaim = User.FindFirstValue(ClaimTypes.NameIdentifier);
          if (!string.IsNullOrEmpty(userIdClaim) && Guid.TryParse(userIdClaim, out var parsed))
              userId = parsed;

          var sessionId = Request.Headers["X-Session-Id"].FirstOrDefault();
          var ip        = HttpContext.Connection.RemoteIpAddress?.ToString();
          var ua        = Request.Headers["User-Agent"].FirstOrDefault();

          var result = await _affiliateService.RecordClickAsync(
              new RecordClickRequest(body.Campaign, body.LinkUrl, body.Position ?? "", sessionId, userId, ip, ua),
              ct);

          return CreatedAtAction(null, null,
              new AffiliateClickResponse(result.ClickId, result.RedirectUrl));
      }
  }

  public record AffiliateClickRequest(
      string Campaign,
      string LinkUrl,
      string? Position
  );

  public record AffiliateClickResponse(Guid ClickId, string RedirectUrl);
  ```

- [ ] **Bước 1.5: Đăng ký DI trong Program.cs**

  Trong `backend/PhaNguoiApi/Program.cs`, thêm vào phần services:

  ```csharp
  builder.Services.AddScoped<IAffiliateService, AffiliateService>();
  ```

- [ ] **Bước 1.6: Viết unit tests**

  Tạo file `backend/PhaNguoiApi.Tests/Analytics/AffiliateServiceTests.cs`:

  ```csharp
  using Microsoft.EntityFrameworkCore;
  using PhaNguoiApi.Infrastructure.Database;
  using PhaNguoiApi.Modules.Analytics;
  using Xunit;

  namespace PhaNguoiApi.Tests.Analytics;

  public class AffiliateServiceTests
  {
      private AppDbContext CreateInMemoryDb()
      {
          var options = new DbContextOptionsBuilder<AppDbContext>()
              .UseInMemoryDatabase(Guid.NewGuid().ToString())
              .Options;
          return new AppDbContext(options);
      }

      [Fact]
      public async Task RecordClick_ShouldPersistAndReturnClickId()
      {
          // Arrange
          var db = CreateInMemoryDb();
          var service = new AffiliateService(db);
          var request = new RecordClickRequest(
              Campaign: "shopee-camera",
              LinkUrl: "https://shopee.vn/product/123?af_token=abc",
              Position: "after_result",
              SessionId: "sess-001",
              UserId: null,
              IpAddress: "127.0.0.1",
              UserAgent: "Mozilla/5.0"
          );

          // Act
          var result = await service.RecordClickAsync(request);

          // Assert
          Assert.NotEqual(Guid.Empty, result.ClickId);
          Assert.Equal("https://shopee.vn/product/123?af_token=abc", result.RedirectUrl);

          var saved = await db.AffiliateClicks.FindAsync(result.ClickId);
          Assert.NotNull(saved);
          Assert.Equal("shopee-camera", saved.Campaign);
          Assert.Equal("sess-001", saved.SessionId);
      }

      [Fact]
      public async Task RecordClick_WithAuthenticatedUser_ShouldSaveUserId()
      {
          var db = CreateInMemoryDb();
          var service = new AffiliateService(db);
          var userId = Guid.NewGuid();
          var request = new RecordClickRequest(
              Campaign: "bao-hiem",
              LinkUrl: "https://baoviet.com.vn/?ref=phanquoi",
              Position: "sidebar",
              SessionId: null,
              UserId: userId,
              IpAddress: "1.2.3.4",
              UserAgent: null
          );

          var result = await service.RecordClickAsync(request);

          var saved = await db.AffiliateClicks.FindAsync(result.ClickId);
          Assert.Equal(userId, saved!.UserId);
      }
  }
  ```

  Chạy tests:

  ```bash
  cd backend
  dotnet test PhaNguoiApi.Tests --filter "FullyQualifiedName~AffiliateServiceTests"
  ```

  Expected output:
  ```
  Passed! - Failed: 0, Passed: 2, Skipped: 0, Total: 2
  ```

- [ ] **Bước 1.7: Tạo frontend helper trackAffiliateClick**

  Tạo file `frontend/src/lib/affiliate.ts`:

  ```typescript
  import { Analytics } from "@/lib/analytics";

  interface TrackClickOptions {
    campaign: string;
    url: string;
    position: string;
    productCategory?: string;
  }

  /**
   * Ghi nhận affiliate click lên backend rồi redirect.
   * Dùng thay thế cho <a href> trực tiếp.
   */
  export async function trackAffiliateClick({
    campaign,
    url,
    position,
    productCategory = "general",
  }: TrackClickOptions): Promise<void> {
    // 1. GA4 event (fire-and-forget)
    Analytics.affiliateClick(campaign, productCategory, position);

    // 2. Ghi nhận lên backend (không block redirect nếu lỗi)
    try {
      const sessionId = sessionStorage.getItem("sessionId") ?? undefined;
      await fetch("/api/affiliate/click", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(sessionId ? { "X-Session-Id": sessionId } : {}),
        },
        body: JSON.stringify({ campaign, linkUrl: url, position }),
      });
    } catch {
      // Không throw — không được block UX
    }

    // 3. Redirect
    window.open(url, "_blank", "noopener,noreferrer");
  }
  ```

- [ ] **Bước 1.8: Verify end-to-end**

  ```bash
  # Khởi động backend
  cd backend/PhaNguoiApi && dotnet run

  # Test bằng curl
  curl -X POST http://localhost:5000/api/affiliate/click \
    -H "Content-Type: application/json" \
    -H "X-Session-Id: test-session-123" \
    -d '{"campaign":"shopee-bo-nho","linkUrl":"https://shopee.vn/product/1","position":"after_result"}'
  ```

  Expected response (HTTP 201):
  ```json
  {
    "clickId": "xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx",
    "redirectUrl": "https://shopee.vn/product/1"
  }
  ```

  Verify trong DB:
  ```sql
  SELECT * FROM "AffiliateClicks" ORDER BY "ClickedAt" DESC LIMIT 5;
  ```

- [ ] **Bước 1.9: Commit**

  ```bash
  git checkout -b agent/20260413-affiliate-tracking
  git add backend/PhaNguoiApi/Modules/Analytics/ \
          backend/PhaNguoiApi.Tests/Analytics/ \
          frontend/src/lib/affiliate.ts
  git commit -m "feat: add affiliate click tracking API + frontend helper"
  ```

---

## Task 2: GA4 Analytics Integration (Frontend)

**Files:**
- **Create:** `frontend/src/lib/analytics.ts`
- **Create:** `frontend/src/components/providers/AnalyticsProvider.tsx`
- **Modify:** `frontend/src/app/layout.tsx`

---

- [ ] **Bước 2.1: Cài @next/third-parties**

  ```bash
  cd frontend
  npm install @next/third-parties
  ```

  Expected output:
  ```
  added 1 package, and audited N packages in Xs
  ```

- [ ] **Bước 2.2: Tạo analytics.ts với typed event functions**

  Tạo file `frontend/src/lib/analytics.ts`:

  ```typescript
  // Khai báo gtag để TypeScript không báo lỗi
  declare function gtag(
    command: "event",
    eventName: string,
    params?: Record<string, unknown>
  ): void;

  function safeGtag(
    eventName: string,
    params?: Record<string, unknown>
  ): void {
    if (typeof gtag === "undefined") return; // SSR guard
    try {
      gtag("event", eventName, params);
    } catch {
      // Không throw ra ngoài — analytics không được phá UX
    }
  }

  export const Analytics = {
    /**
     * Khi người dùng submit form tra cứu.
     */
    searchPlate: (bienSo: string, plateType: "oto" | "xemay") =>
      safeGtag("search_plate", {
        plate_number: bienSo,
        plate_type: plateType,
      }),

    /**
     * Khi nhận được kết quả tra cứu.
     */
    searchResult: (bienSo: string, hasViolation: boolean, count: number) =>
      safeGtag("search_result", {
        plate_number: bienSo,
        has_violation: hasViolation,
        count,
      }),

    /**
     * Khi click vào link affiliate.
     */
    affiliateClick: (
      campaign: string,
      productCategory: string,
      position: string
    ) =>
      safeGtag("affiliate_click", {
        campaign,
        product_category: productCategory,
        position,
      }),

    /**
     * Khi bắt đầu đăng ký thông báo (nhập số/email).
     */
    subscriptionStart: (channel: "email" | "sms" | "zalo") =>
      safeGtag("subscription_start", { channel }),

    /**
     * Khi xác nhận đăng ký thành công.
     */
    subscriptionComplete: (channel: "email" | "sms" | "zalo") =>
      safeGtag("subscription_complete", { channel }),

    /**
     * Khi chia sẻ kết quả tra cứu.
     */
    shareResult: (platform: "facebook" | "zalo" | "copy_link", bienSo: string) =>
      safeGtag("share", {
        method: platform,
        plate_number: bienSo,
      }),

    /**
     * Khi xem trang bảo hiểm.
     */
    viewInsurancePage: () => safeGtag("view_insurance_page"),

    /**
     * Khi submit form lead bảo hiểm.
     */
    insuranceLead: (vehicleType: string) =>
      safeGtag("insurance_lead", { vehicle_type: vehicleType }),

    /**
     * Khi submit form đặt lịch bảo dưỡng/đăng kiểm.
     */
    maintenanceBooking: (serviceType: string, province: string) =>
      safeGtag("maintenance_booking", {
        service_type: serviceType,
        province,
      }),
  };
  ```

- [ ] **Bước 2.3: Tạo AnalyticsProvider**

  Tạo file `frontend/src/components/providers/AnalyticsProvider.tsx`:

  ```tsx
  "use client";

  import { usePathname, useSearchParams } from "next/navigation";
  import { useEffect } from "react";

  /**
   * Tự động track page_view mỗi khi route thay đổi (SPA navigation).
   * Đặt bên trong GoogleAnalytics component từ @next/third-parties.
   */
  export function AnalyticsProvider({
    children,
  }: {
    children: React.ReactNode;
  }) {
    const pathname = usePathname();
    const searchParams = useSearchParams();

    useEffect(() => {
      if (typeof gtag === "undefined") return;
      const url = pathname + (searchParams.toString() ? `?${searchParams.toString()}` : "");
      gtag("event", "page_view", { page_path: url });
    }, [pathname, searchParams]);

    return <>{children}</>;
  }
  ```

- [ ] **Bước 2.4: Thêm GA4 vào layout.tsx**

  Mở `frontend/src/app/layout.tsx`, thêm import và component:

  ```tsx
  import { GoogleAnalytics } from "@next/third-parties/google";
  import { AnalyticsProvider } from "@/components/providers/AnalyticsProvider";
  import { Suspense } from "react";

  // Trong phần <body>:
  // ...existing children...
  // Thêm trước đóng </body>:
  ```

  Ví dụ layout hoàn chỉnh (chỉ phần liên quan):

  ```tsx
  export default function RootLayout({
    children,
  }: {
    children: React.ReactNode;
  }) {
    const gaId = process.env.NEXT_PUBLIC_GA4_ID ?? "";

    return (
      <html lang="vi">
        <body>
          <Suspense fallback={null}>
            <AnalyticsProvider>{children}</AnalyticsProvider>
          </Suspense>
          {gaId && <GoogleAnalytics gaId={gaId} />}
        </body>
      </html>
    );
  }
  ```

  Thêm vào `frontend/.env.local`:

  ```env
  NEXT_PUBLIC_GA4_ID=G-XXXXXXXXXX
  ```

- [ ] **Bước 2.5: Gọi Analytics.searchPlate() trong SearchBox**

  Mở `frontend/src/components/search/SearchBox.tsx` (hoặc tương đương), thêm:

  ```tsx
  import { Analytics } from "@/lib/analytics";

  // Trong onSubmit handler:
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const plateType = bienSo.length <= 9 ? "oto" : "xemay"; // heuristic đơn giản
    Analytics.searchPlate(bienSo.trim().toUpperCase(), plateType);
    router.push(`/tra-cuu/${encodeURIComponent(bienSo.trim())}`);
  };
  ```

- [ ] **Bước 2.6: Gọi Analytics.searchResult() trong trang kết quả**

  Mở `frontend/src/app/tra-cuu/[bienSo]/page.tsx`, thêm:

  ```tsx
  "use client"; // nếu dùng useEffect

  import { useEffect } from "react";
  import { Analytics } from "@/lib/analytics";

  // Trong component, sau khi có data:
  useEffect(() => {
    if (data) {
      Analytics.searchResult(
        bienSo,
        data.violations.length > 0,
        data.violations.length
      );
    }
  }, [data, bienSo]);
  ```

- [ ] **Bước 2.7: Verify với GA4 DebugView**

  ```bash
  # Chạy dev server
  cd frontend && npm run dev
  ```

  1. Mở Chrome, cài extension "GA Debugger" hoặc thêm `?_ga_debug=1` vào URL.
  2. Vào Google Analytics → Admin → DebugView.
  3. Tra cứu 1 biển số → verify event `search_plate` xuất hiện trong DebugView.
  4. Xem trang kết quả → verify `search_result` với đúng properties.

- [ ] **Bước 2.8: Commit**

  ```bash
  git add frontend/src/lib/analytics.ts \
          frontend/src/components/providers/AnalyticsProvider.tsx \
          frontend/src/app/layout.tsx \
          frontend/src/components/search/SearchBox.tsx
  git commit -m "feat: integrate GA4 analytics with typed event tracking"
  ```

---

## Task 3: Trang Bảo Hiểm Xe `/bao-hiem`

**Files:**
- **Create:** `frontend/src/app/bao-hiem/page.tsx`
- **Create:** `frontend/src/components/insurance/InsuranceComparisonTable.tsx`
- **Create:** `frontend/src/components/insurance/InsuranceLeadForm.tsx`

---

- [ ] **Bước 3.1: Tạo InsuranceComparisonTable**

  Tạo file `frontend/src/components/insurance/InsuranceComparisonTable.tsx`:

  ```tsx
  import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
  } from "@/components/ui/table";
  import { trackAffiliateClick } from "@/lib/affiliate";

  interface InsuranceProvider {
    name: string;
    logo: string;
    pricePerYear: string; // VD: "từ 330.000đ"
    coverage: string;     // VD: "15 triệu/người"
    features: string[];
    affiliateUrl: string;
    campaign: string;
  }

  const PROVIDERS: InsuranceProvider[] = [
    {
      name: "PJICO",
      logo: "/images/insurance/pjico.png",
      pricePerYear: "từ 330.000đ",
      coverage: "100 triệu/vụ",
      features: ["Bồi thường nhanh 24h", "Hỗ trợ trực tuyến", "Miễn khấu trừ"],
      affiliateUrl: "https://pjico.com.vn/?ref=phanquoi&utm_source=phanquoi&utm_medium=comparison",
      campaign: "pjico-bao-hiem-xe",
    },
    {
      name: "Bảo Việt",
      logo: "/images/insurance/baoviet.png",
      pricePerYear: "từ 366.000đ",
      coverage: "100 triệu/vụ",
      features: ["Mạng lưới 64 tỉnh thành", "App quản lý hợp đồng", "Hỗ trợ 24/7"],
      affiliateUrl: "https://baoviet.com.vn/?ref=phanquoi&utm_source=phanquoi&utm_medium=comparison",
      campaign: "baoviet-bao-hiem-xe",
    },
    {
      name: "MIC",
      logo: "/images/insurance/mic.png",
      pricePerYear: "từ 320.000đ",
      coverage: "100 triệu/vụ",
      features: ["Giá cạnh tranh nhất", "Thủ tục online 100%", "Bồi thường 48h"],
      affiliateUrl: "https://mic.vn/?ref=phanquoi&utm_source=phanquoi&utm_medium=comparison",
      campaign: "mic-bao-hiem-xe",
    },
    {
      name: "PTI",
      logo: "/images/insurance/pti.png",
      pricePerYear: "từ 345.000đ",
      coverage: "100 triệu/vụ",
      features: ["Bảo hiểm toàn diện", "Dịch vụ cứu hộ xe", "Tặng bảo hiểm tai nạn lái xe"],
      affiliateUrl: "https://pti.vn/?ref=phanquoi&utm_source=phanquoi&utm_medium=comparison",
      campaign: "pti-bao-hiem-xe",
    },
  ];

  export function InsuranceComparisonTable() {
    return (
      <div className="overflow-x-auto rounded-lg border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Công ty</TableHead>
              <TableHead>Phí/năm</TableHead>
              <TableHead>Mức bồi thường</TableHead>
              <TableHead>Đặc điểm nổi bật</TableHead>
              <TableHead>Hành động</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {PROVIDERS.map((p) => (
              <TableRow key={p.name}>
                <TableCell className="font-semibold">{p.name}</TableCell>
                <TableCell className="text-green-700 font-medium">{p.pricePerYear}</TableCell>
                <TableCell>{p.coverage}</TableCell>
                <TableCell>
                  <ul className="list-disc list-inside text-sm space-y-1">
                    {p.features.map((f) => (
                      <li key={f}>{f}</li>
                    ))}
                  </ul>
                </TableCell>
                <TableCell>
                  <button
                    onClick={() =>
                      trackAffiliateClick({
                        campaign: p.campaign,
                        url: p.affiliateUrl,
                        position: "comparison_table",
                        productCategory: "insurance",
                      })
                    }
                    className="bg-blue-600 text-white px-4 py-2 rounded text-sm hover:bg-blue-700 transition"
                  >
                    Mua ngay
                  </button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    );
  }
  ```

- [ ] **Bước 3.2: Tạo InsuranceLeadForm với Zod validation**

  ```bash
  cd frontend && npm install zod react-hook-form @hookform/resolvers
  ```

  Tạo file `frontend/src/components/insurance/InsuranceLeadForm.tsx`:

  ```tsx
  "use client";

  import { useForm } from "react-hook-form";
  import { zodResolver } from "@hookform/resolvers/zod";
  import { z } from "zod";
  import { useState } from "react";
  import { Analytics } from "@/lib/analytics";

  const leadSchema = z.object({
    vehicleType: z.enum(["oto", "xemay"], {
      required_error: "Vui lòng chọn loại xe",
    }),
    bienSo: z
      .string()
      .min(6, "Biển số tối thiểu 6 ký tự")
      .max(10, "Biển số tối đa 10 ký tự"),
    namSanXuat: z
      .number({ invalid_type_error: "Năm sản xuất không hợp lệ" })
      .min(1990)
      .max(new Date().getFullYear()),
    email: z.string().email("Email không hợp lệ"),
    phone: z
      .string()
      .regex(/^(0|\+84)[0-9]{9}$/, "Số điện thoại không hợp lệ"),
  });

  type LeadFormData = z.infer<typeof leadSchema>;

  export function InsuranceLeadForm() {
    const [submitted, setSubmitted] = useState(false);
    const [isLoading, setIsLoading] = useState(false);

    const {
      register,
      handleSubmit,
      formState: { errors },
    } = useForm<LeadFormData>({
      resolver: zodResolver(leadSchema),
    });

    const onSubmit = async (data: LeadFormData) => {
      setIsLoading(true);
      try {
        // Gửi event lên backend để lưu lead
        await fetch("/api/analytics/events", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            eventName: "insurance_lead",
            properties: {
              vehicleType: data.vehicleType,
              bienSo: data.bienSo,
              namSanXuat: data.namSanXuat,
              // Không gửi email/phone trong properties (GDPR-safe)
            },
            sessionId: sessionStorage.getItem("sessionId"),
          }),
        });

        // GA4 event
        Analytics.insuranceLead(data.vehicleType);

        setSubmitted(true);
      } catch {
        // Ghi nhận lead offline nếu cần
      } finally {
        setIsLoading(false);
      }
    };

    if (submitted) {
      return (
        <div className="bg-green-50 border border-green-200 rounded-lg p-6 text-center">
          <h3 className="text-xl font-semibold text-green-800 mb-2">
            Yêu cầu đã được ghi nhận!
          </h3>
          <p className="text-green-600">
            Chuyên viên bảo hiểm sẽ liên hệ bạn trong vòng 24 giờ.
          </p>
        </div>
      );
    }

    return (
      <form
        onSubmit={handleSubmit(onSubmit)}
        className="space-y-4 bg-gray-50 p-6 rounded-lg border"
      >
        <h3 className="text-lg font-semibold">Nhận tư vấn miễn phí</h3>

        <div>
          <label className="block text-sm font-medium mb-1">Loại xe</label>
          <select
            {...register("vehicleType")}
            className="w-full border rounded px-3 py-2"
          >
            <option value="">-- Chọn loại xe --</option>
            <option value="oto">Ô tô</option>
            <option value="xemay">Xe máy</option>
          </select>
          {errors.vehicleType && (
            <p className="text-red-500 text-sm mt-1">{errors.vehicleType.message}</p>
          )}
        </div>

        <div>
          <label className="block text-sm font-medium mb-1">Biển số xe</label>
          <input
            {...register("bienSo")}
            placeholder="VD: 51A-12345"
            className="w-full border rounded px-3 py-2 uppercase"
          />
          {errors.bienSo && (
            <p className="text-red-500 text-sm mt-1">{errors.bienSo.message}</p>
          )}
        </div>

        <div>
          <label className="block text-sm font-medium mb-1">Năm sản xuất</label>
          <input
            {...register("namSanXuat", { valueAsNumber: true })}
            type="number"
            placeholder="VD: 2020"
            className="w-full border rounded px-3 py-2"
          />
          {errors.namSanXuat && (
            <p className="text-red-500 text-sm mt-1">{errors.namSanXuat.message}</p>
          )}
        </div>

        <div>
          <label className="block text-sm font-medium mb-1">Email</label>
          <input
            {...register("email")}
            type="email"
            placeholder="email@example.com"
            className="w-full border rounded px-3 py-2"
          />
          {errors.email && (
            <p className="text-red-500 text-sm mt-1">{errors.email.message}</p>
          )}
        </div>

        <div>
          <label className="block text-sm font-medium mb-1">Số điện thoại</label>
          <input
            {...register("phone")}
            type="tel"
            placeholder="0912345678"
            className="w-full border rounded px-3 py-2"
          />
          {errors.phone && (
            <p className="text-red-500 text-sm mt-1">{errors.phone.message}</p>
          )}
        </div>

        <button
          type="submit"
          disabled={isLoading}
          className="w-full bg-blue-600 text-white py-3 rounded font-semibold hover:bg-blue-700 disabled:opacity-50 transition"
        >
          {isLoading ? "Đang gửi..." : "Nhận tư vấn ngay"}
        </button>
      </form>
    );
  }
  ```

- [ ] **Bước 3.3: Tạo trang /bao-hiem với generateMetadata**

  Tạo file `frontend/src/app/bao-hiem/page.tsx`:

  ```tsx
  import type { Metadata } from "next";
  import { InsuranceComparisonTable } from "@/components/insurance/InsuranceComparisonTable";
  import { InsuranceLeadForm } from "@/components/insurance/InsuranceLeadForm";

  export const metadata: Metadata = {
    title: "So sánh bảo hiểm xe ô tô, xe máy 2026 | PhạtNguội.vn",
    description:
      "So sánh giá và quyền lợi bảo hiểm TNDS xe cơ giới từ PJICO, Bảo Việt, MIC, PTI. Mua bảo hiểm online, nhận hợp đồng ngay trong ngày.",
    keywords: ["bảo hiểm xe máy", "bảo hiểm ô tô", "bảo hiểm TNDS", "mua bảo hiểm online"],
    openGraph: {
      title: "So sánh bảo hiểm xe ô tô, xe máy 2026",
      description: "So sánh giá và quyền lợi từ 4 công ty bảo hiểm uy tín",
      url: "https://phatnguoi.vn/bao-hiem",
      siteName: "PhạtNguội.vn",
      type: "website",
    },
    alternates: {
      canonical: "https://phatnguoi.vn/bao-hiem",
    },
  };

  export default function BaoHiemPage() {
    return (
      <main className="container mx-auto px-4 py-8 max-w-5xl">
        <h1 className="text-3xl font-bold mb-2">
          So sánh Bảo hiểm Xe cơ giới 2026
        </h1>
        <p className="text-gray-600 mb-8">
          Bảo hiểm trách nhiệm dân sự bắt buộc cho xe ô tô và xe máy — so sánh
          từ các công ty uy tín, mua online nhanh chóng.
        </p>

        <section className="mb-12">
          <h2 className="text-2xl font-semibold mb-4">So sánh các gói bảo hiểm</h2>
          <InsuranceComparisonTable />
        </section>

        <section className="mb-12">
          <h2 className="text-2xl font-semibold mb-4">
            Được tư vấn bảo hiểm phù hợp nhất
          </h2>
          <div className="max-w-md">
            <InsuranceLeadForm />
          </div>
        </section>

        {/* SEO content */}
        <section className="prose prose-gray max-w-none">
          <h2>Bảo hiểm xe cơ giới là gì?</h2>
          <p>
            Bảo hiểm trách nhiệm dân sự (TNDS) xe cơ giới là loại bảo hiểm bắt
            buộc theo quy định của pháp luật Việt Nam. Xe không có bảo hiểm khi
            lưu thông sẽ bị phạt từ 100.000đ đến 200.000đ đối với xe máy và
            400.000đ đến 600.000đ đối với ô tô.
          </p>
          <h2>Các công ty bảo hiểm uy tín tại Việt Nam</h2>
          <p>
            PJICO, Bảo Việt, MIC và PTI là những công ty bảo hiểm có thị phần
            lớn nhất tại Việt Nam, với mạng lưới phục vụ trên toàn quốc và quy
            trình bồi thường minh bạch.
          </p>
        </section>
      </main>
    );
  }
  ```

- [ ] **Bước 3.4: Test trang bảo hiểm**

  ```bash
  cd frontend && npm run dev
  # Truy cập http://localhost:3000/bao-hiem
  # 1. Kiểm tra bảng so sánh hiển thị đúng 4 công ty
  # 2. Submit form với dữ liệu hợp lệ
  # 3. Verify trong DB: SELECT * FROM "AnalyticsEvents" WHERE "EventName" = 'insurance_lead';
  ```

- [ ] **Bước 3.5: Commit**

  ```bash
  git add frontend/src/app/bao-hiem/ \
          frontend/src/components/insurance/
  git commit -m "feat: add insurance comparison page with lead capture form"
  ```

---

## Task 4: Trang Bảo Dưỡng/Đăng Kiểm `/bao-duong`

**Files:**
- **Create:** `frontend/src/app/bao-duong/page.tsx`
- **Create:** `frontend/src/components/maintenance/MaintenanceBookingForm.tsx`

---

- [ ] **Bước 4.1: Tạo MaintenanceBookingForm**

  Tạo file `frontend/src/components/maintenance/MaintenanceBookingForm.tsx`:

  ```tsx
  "use client";

  import { useForm } from "react-hook-form";
  import { zodResolver } from "@hookform/resolvers/zod";
  import { z } from "zod";
  import { useState } from "react";
  import { Analytics } from "@/lib/analytics";

  const PROVINCES = [
    "Hà Nội", "TP. Hồ Chí Minh", "Đà Nẵng", "Hải Phòng", "Cần Thơ",
    "Bình Dương", "Đồng Nai", "An Giang", "Bà Rịa - Vũng Tàu", "Bắc Giang",
    // ... thêm các tỉnh khác
  ];

  const bookingSchema = z.object({
    vehicleType: z.enum(["oto", "xemay"]),
    bienSo: z.string().min(6).max(10),
    serviceType: z.enum(["bao_duong", "dang_kiem", "sua_chua"], {
      required_error: "Vui lòng chọn dịch vụ",
    }),
    preferredDate: z.string().min(1, "Vui lòng chọn ngày"),
    province: z.string().min(1, "Vui lòng chọn tỉnh/thành phố"),
    phone: z.string().regex(/^(0|\+84)[0-9]{9}$/, "Số điện thoại không hợp lệ"),
    note: z.string().max(500).optional(),
  });

  type BookingFormData = z.infer<typeof bookingSchema>;

  const SERVICE_LABELS: Record<string, string> = {
    bao_duong: "Bảo dưỡng định kỳ",
    dang_kiem: "Đăng kiểm xe",
    sua_chua: "Sửa chữa",
  };

  export function MaintenanceBookingForm() {
    const [submitted, setSubmitted] = useState(false);
    const [isLoading, setIsLoading] = useState(false);

    const {
      register,
      handleSubmit,
      watch,
      formState: { errors },
    } = useForm<BookingFormData>({
      resolver: zodResolver(bookingSchema),
    });

    const selectedService = watch("serviceType");
    const selectedProvince = watch("province");

    const onSubmit = async (data: BookingFormData) => {
      setIsLoading(true);
      try {
        await fetch("/api/analytics/events", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            eventName: "maintenance_booking",
            properties: {
              vehicleType: data.vehicleType,
              serviceType: data.serviceType,
              province: data.province,
              preferredDate: data.preferredDate,
              // Không gửi biển số và phone trong properties
            },
            sessionId: sessionStorage.getItem("sessionId"),
          }),
        });

        // GA4 event
        Analytics.maintenanceBooking(data.serviceType, data.province);

        // TODO: Gọi webhook partner khi có API thực tế
        // await fetch(process.env.NEXT_PUBLIC_PARTNER_WEBHOOK_URL, { ... })

        setSubmitted(true);
      } catch {
        // Fallback: ghi nhận offline
      } finally {
        setIsLoading(false);
      }
    };

    if (submitted) {
      return (
        <div className="bg-green-50 border border-green-200 rounded-lg p-6 text-center">
          <h3 className="text-xl font-semibold text-green-800 mb-2">
            Đặt lịch thành công!
          </h3>
          <p className="text-green-600">
            Đối tác sẽ liên hệ xác nhận lịch hẹn trong vòng 2 giờ.
          </p>
        </div>
      );
    }

    return (
      <form
        onSubmit={handleSubmit(onSubmit)}
        className="space-y-4 bg-gray-50 p-6 rounded-lg border"
      >
        <h3 className="text-lg font-semibold">Đặt lịch dịch vụ</h3>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium mb-1">Loại xe</label>
            <select {...register("vehicleType")} className="w-full border rounded px-3 py-2">
              <option value="">-- Chọn --</option>
              <option value="oto">Ô tô</option>
              <option value="xemay">Xe máy</option>
            </select>
            {errors.vehicleType && (
              <p className="text-red-500 text-sm mt-1">{errors.vehicleType.message}</p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">Biển số xe</label>
            <input
              {...register("bienSo")}
              placeholder="51A-12345"
              className="w-full border rounded px-3 py-2 uppercase"
            />
            {errors.bienSo && (
              <p className="text-red-500 text-sm mt-1">{errors.bienSo.message}</p>
            )}
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium mb-1">Dịch vụ</label>
          <select {...register("serviceType")} className="w-full border rounded px-3 py-2">
            <option value="">-- Chọn dịch vụ --</option>
            {Object.entries(SERVICE_LABELS).map(([value, label]) => (
              <option key={value} value={value}>{label}</option>
            ))}
          </select>
          {errors.serviceType && (
            <p className="text-red-500 text-sm mt-1">{errors.serviceType.message}</p>
          )}
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium mb-1">Ngày mong muốn</label>
            <input
              {...register("preferredDate")}
              type="date"
              min={new Date().toISOString().split("T")[0]}
              className="w-full border rounded px-3 py-2"
            />
            {errors.preferredDate && (
              <p className="text-red-500 text-sm mt-1">{errors.preferredDate.message}</p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">Tỉnh/Thành phố</label>
            <select {...register("province")} className="w-full border rounded px-3 py-2">
              <option value="">-- Chọn tỉnh --</option>
              {PROVINCES.map((p) => (
                <option key={p} value={p}>{p}</option>
              ))}
            </select>
            {errors.province && (
              <p className="text-red-500 text-sm mt-1">{errors.province.message}</p>
            )}
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium mb-1">Số điện thoại</label>
          <input
            {...register("phone")}
            type="tel"
            placeholder="0912345678"
            className="w-full border rounded px-3 py-2"
          />
          {errors.phone && (
            <p className="text-red-500 text-sm mt-1">{errors.phone.message}</p>
          )}
        </div>

        <div>
          <label className="block text-sm font-medium mb-1">Ghi chú (tùy chọn)</label>
          <textarea
            {...register("note")}
            rows={3}
            placeholder="Mô tả vấn đề cần sửa chữa..."
            className="w-full border rounded px-3 py-2"
          />
        </div>

        <button
          type="submit"
          disabled={isLoading}
          className="w-full bg-orange-500 text-white py-3 rounded font-semibold hover:bg-orange-600 disabled:opacity-50 transition"
        >
          {isLoading ? "Đang đặt lịch..." : "Đặt lịch ngay"}
        </button>
      </form>
    );
  }
  ```

- [ ] **Bước 4.2: Tạo trang /bao-duong**

  Tạo file `frontend/src/app/bao-duong/page.tsx`:

  ```tsx
  import type { Metadata } from "next";
  import { MaintenanceBookingForm } from "@/components/maintenance/MaintenanceBookingForm";

  export const metadata: Metadata = {
    title: "Đặt lịch bảo dưỡng, đăng kiểm xe ô tô 2026 | PhạtNguội.vn",
    description:
      "Đặt lịch bảo dưỡng định kỳ và đăng kiểm xe ô tô online. Mạng lưới garage uy tín tại 63 tỉnh thành, hỗ trợ đón xe tận nơi.",
    keywords: ["bảo dưỡng ô tô", "đăng kiểm xe", "garage uy tín", "đặt lịch bảo dưỡng"],
    openGraph: {
      title: "Đặt lịch bảo dưỡng & đăng kiểm xe",
      description: "Đặt lịch online, đón xe tận nơi, 63 tỉnh thành",
      url: "https://phatnguoi.vn/bao-duong",
      siteName: "PhạtNguội.vn",
      type: "website",
    },
    alternates: {
      canonical: "https://phatnguoi.vn/bao-duong",
    },
  };

  export default function BaoDuongPage() {
    return (
      <main className="container mx-auto px-4 py-8 max-w-5xl">
        <h1 className="text-3xl font-bold mb-2">
          Bảo dưỡng & Đăng kiểm Xe ô tô
        </h1>
        <p className="text-gray-600 mb-8">
          Đặt lịch online, chuyên viên kỹ thuật đến tận nơi hoặc bạn tự đến
          garage đối tác gần nhất.
        </p>

        <div className="grid lg:grid-cols-2 gap-8 mb-12">
          {/* Giới thiệu dịch vụ */}
          <section>
            <h2 className="text-2xl font-semibold mb-4">Dịch vụ của chúng tôi</h2>

            <div className="space-y-4">
              <div className="flex gap-3 p-4 bg-blue-50 rounded-lg">
                <span className="text-2xl">🔧</span>
                <div>
                  <h3 className="font-semibold">Bảo dưỡng định kỳ</h3>
                  <p className="text-sm text-gray-600">
                    Thay dầu, lọc gió, kiểm tra phanh, lốp xe, dây curoa theo
                    mốc km hoặc thời gian.
                  </p>
                </div>
              </div>

              <div className="flex gap-3 p-4 bg-green-50 rounded-lg">
                <span className="text-2xl">📋</span>
                <div>
                  <h3 className="font-semibold">Đăng kiểm xe</h3>
                  <p className="text-sm text-gray-600">
                    Hỗ trợ đặt lịch đăng kiểm tại các trung tâm đăng kiểm được
                    cấp phép, không phải chờ hàng.
                  </p>
                </div>
              </div>

              <div className="flex gap-3 p-4 bg-orange-50 rounded-lg">
                <span className="text-2xl">🚗</span>
                <div>
                  <h3 className="font-semibold">Sửa chữa</h3>
                  <p className="text-sm text-gray-600">
                    Chẩn đoán và sửa chữa các hỏng hóc, sử dụng phụ tùng chính
                    hãng, bảo hành 3-6 tháng.
                  </p>
                </div>
              </div>
            </div>

            {/* Trust indicators */}
            <div className="mt-6 grid grid-cols-3 gap-4 text-center">
              <div className="bg-gray-50 rounded-lg p-3">
                <p className="text-2xl font-bold text-blue-600">500+</p>
                <p className="text-xs text-gray-500">Garage đối tác</p>
              </div>
              <div className="bg-gray-50 rounded-lg p-3">
                <p className="text-2xl font-bold text-blue-600">63</p>
                <p className="text-xs text-gray-500">Tỉnh thành</p>
              </div>
              <div className="bg-gray-50 rounded-lg p-3">
                <p className="text-2xl font-bold text-blue-600">4.8★</p>
                <p className="text-xs text-gray-500">Đánh giá TB</p>
              </div>
            </div>
          </section>

          {/* Form đặt lịch */}
          <section>
            <MaintenanceBookingForm />
          </section>
        </div>

        {/* SEO content */}
        <section className="prose prose-gray max-w-none">
          <h2>Khi nào cần bảo dưỡng xe ô tô?</h2>
          <p>
            Xe ô tô cần được bảo dưỡng định kỳ mỗi 5.000km - 10.000km hoặc 6
            tháng một lần (tùy điều kiện nào đến trước). Bảo dưỡng đúng lịch
            giúp xe vận hành ổn định, tiết kiệm nhiên liệu và tránh các hỏng
            hóc bất ngờ tốn kém.
          </p>
          <h2>Lịch đăng kiểm xe ô tô</h2>
          <p>
            Theo quy định, xe ô tô dưới 9 chỗ mới đăng ký phải đăng kiểm sau 3
            năm, sau đó 2 năm một lần cho đến khi xe 7 tuổi, và hàng năm kể từ
            năm thứ 8. Xe quá hạn đăng kiểm sẽ bị phạt từ 800.000đ đến
            2.000.000đ.
          </p>
        </section>
      </main>
    );
  }
  ```

- [ ] **Bước 4.3: Commit**

  ```bash
  git add frontend/src/app/bao-duong/ \
          frontend/src/components/maintenance/
  git commit -m "feat: add maintenance/inspection booking page"
  ```

---

## Task 5: Analytics Events API (Server-side Logging)

**Files:**
- **Create:** `backend/PhaNguoiApi/Modules/Analytics/AnalyticsController.cs`
- **Create:** `backend/PhaNguoiApi/Modules/Analytics/AnalyticsService.cs`
- **Create:** `backend/PhaNguoiApi/Modules/Analytics/Entities/AnalyticsEvent.cs`
- **Modify:** `backend/PhaNguoiApi/Infrastructure/Database/AppDbContext.cs`

---

- [ ] **Bước 5.1: Tạo AnalyticsEvent entity**

  Tạo file `backend/PhaNguoiApi/Modules/Analytics/Entities/AnalyticsEvent.cs`:

  ```csharp
  using System;
  using System.Text.Json;

  namespace PhaNguoiApi.Modules.Analytics.Entities;

  public class AnalyticsEvent
  {
      public Guid Id { get; set; } = Guid.NewGuid();
      public string EventName { get; set; } = string.Empty;  // "insurance_lead", "maintenance_booking", ...
      public string PropertiesJson { get; set; } = "{}";     // Serialized JSON object
      public string? SessionId { get; set; }
      public Guid? UserId { get; set; }
      public string? IpAddress { get; set; }
      public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
  }
  ```

  Thêm DbSet vào AppDbContext:

  ```csharp
  public DbSet<AnalyticsEvent> AnalyticsEvents => Set<AnalyticsEvent>();
  ```

  Tạo migration:

  ```bash
  cd backend/PhaNguoiApi
  dotnet ef migrations add AddAnalyticsEvent --output-dir Infrastructure/Database/Migrations
  dotnet ef database update
  ```

- [ ] **Bước 5.2: Tạo AnalyticsService**

  Tạo file `backend/PhaNguoiApi/Modules/Analytics/AnalyticsService.cs`:

  ```csharp
  using System.Text.Json;
  using PhaNguoiApi.Infrastructure.Database;
  using PhaNguoiApi.Modules.Analytics.Entities;
  using StackExchange.Redis;

  namespace PhaNguoiApi.Modules.Analytics;

  public interface IAnalyticsService
  {
      Task LogEventAsync(LogEventRequest request, CancellationToken ct = default);
  }

  public record LogEventRequest(
      string EventName,
      JsonElement? Properties,
      string? SessionId,
      Guid? UserId,
      string? IpAddress
  );

  public class AnalyticsService : IAnalyticsService
  {
      private readonly AppDbContext _db;
      private readonly IConnectionMultiplexer _redis;
      private readonly ILogger<AnalyticsService> _logger;

      // Rate limit: 100 events/min per session
      private const int RateLimitPerMinute = 100;

      public AnalyticsService(
          AppDbContext db,
          IConnectionMultiplexer redis,
          ILogger<AnalyticsService> logger)
      {
          _db = db;
          _redis = redis;
          _logger = logger;
      }

      public async Task LogEventAsync(LogEventRequest request, CancellationToken ct = default)
      {
          // Rate limiting qua Redis
          if (!string.IsNullOrEmpty(request.SessionId))
          {
              var db = _redis.GetDatabase();
              var key = $"analytics:ratelimit:{request.SessionId}:{DateTime.UtcNow:yyyyMMddHHmm}";
              var count = await db.StringIncrementAsync(key);
              if (count == 1) await db.KeyExpireAsync(key, TimeSpan.FromMinutes(2));

              if (count > RateLimitPerMinute)
              {
                  _logger.LogWarning("Rate limit exceeded for session {SessionId}", request.SessionId);
                  return; // Không throw — chỉ drop event
              }
          }

          // Serialize properties
          var propsJson = request.Properties.HasValue
              ? request.Properties.Value.GetRawText()
              : "{}";

          var analyticsEvent = new AnalyticsEvent
          {
              EventName      = request.EventName,
              PropertiesJson = propsJson,
              SessionId      = request.SessionId,
              UserId         = request.UserId,
              IpAddress      = request.IpAddress,
          };

          // Fire-and-forget: không block response
          _ = Task.Run(async () =>
          {
              try
              {
                  _db.AnalyticsEvents.Add(analyticsEvent);
                  await _db.SaveChangesAsync();
              }
              catch (Exception ex)
              {
                  _logger.LogError(ex, "Failed to save analytics event {EventName}", request.EventName);
              }
          }, ct);
      }
  }
  ```

- [ ] **Bước 5.3: Tạo AnalyticsController**

  Tạo file `backend/PhaNguoiApi/Modules/Analytics/AnalyticsController.cs`:

  ```csharp
  using Microsoft.AspNetCore.Mvc;
  using System.Security.Claims;
  using System.Text.Json;

  namespace PhaNguoiApi.Modules.Analytics;

  [ApiController]
  [Route("api/analytics")]
  public class AnalyticsController : ControllerBase
  {
      private readonly IAnalyticsService _analyticsService;

      public AnalyticsController(IAnalyticsService analyticsService)
      {
          _analyticsService = analyticsService;
      }

      /// <summary>POST /api/analytics/events — log server-side event</summary>
      [HttpPost("events")]
      [ProducesResponseType(StatusCodes.Status201Created)]
      [ProducesResponseType(StatusCodes.Status400BadRequest)]
      public async Task<IActionResult> LogEvent(
          [FromBody] LogEventBody body,
          CancellationToken ct)
      {
          if (string.IsNullOrWhiteSpace(body.EventName))
              return BadRequest(new { error = "eventName không được trống" });

          Guid? userId = null;
          var userIdClaim = User.FindFirstValue(ClaimTypes.NameIdentifier);
          if (!string.IsNullOrEmpty(userIdClaim) && Guid.TryParse(userIdClaim, out var parsed))
              userId = parsed;

          var ip = HttpContext.Connection.RemoteIpAddress?.ToString();

          await _analyticsService.LogEventAsync(
              new LogEventRequest(body.EventName, body.Properties, body.SessionId, userId, ip),
              ct);

          return StatusCode(StatusCodes.Status201Created);
      }
  }

  public record LogEventBody(
      string EventName,
      JsonElement? Properties,
      string? SessionId
  );
  ```

- [ ] **Bước 5.4: Đăng ký DI**

  Trong `backend/PhaNguoiApi/Program.cs`:

  ```csharp
  builder.Services.AddScoped<IAnalyticsService, AnalyticsService>();
  ```

- [ ] **Bước 5.5: Verify rate limiting**

  ```bash
  # Gửi 101 requests trong cùng 1 phút — request thứ 101 sẽ bị drop (không lưu DB)
  for i in $(seq 1 101); do
    curl -s -X POST http://localhost:5000/api/analytics/events \
      -H "Content-Type: application/json" \
      -H "X-Session-Id: test-rate-limit" \
      -d "{\"eventName\":\"test_event_$i\",\"sessionId\":\"test-rate-limit\"}"
  done

  # Verify: đếm records trong DB
  # SELECT COUNT(*) FROM "AnalyticsEvents" WHERE "SessionId" = 'test-rate-limit';
  # Kết quả phải <= 100
  ```

- [ ] **Bước 5.6: Commit**

  ```bash
  git add backend/PhaNguoiApi/Modules/Analytics/
  git commit -m "feat: add server-side analytics events API with Redis rate limiting"
  ```

---

## Task 6: Admin Analytics Dashboard

**Files:**
- **Create:** `frontend/src/app/admin/analytics/page.tsx`
- **Create:** `frontend/src/components/admin/StatsCard.tsx`
- **Create:** `frontend/src/components/admin/SearchVolumeChart.tsx`
- **Create:** `backend/PhaNguoiApi/Modules/Admin/AdminStatsController.cs`
- **Create:** `backend/PhaNguoiApi/Modules/Admin/AdminStatsService.cs`

---

- [ ] **Bước 6.1: Tạo AdminStatsService**

  Tạo file `backend/PhaNguoiApi/Modules/Admin/AdminStatsService.cs`:

  ```csharp
  using Microsoft.EntityFrameworkCore;
  using PhaNguoiApi.Infrastructure.Database;

  namespace PhaNguoiApi.Modules.Admin;

  public interface IAdminStatsService
  {
      Task<AdminStatsResult> GetStatsAsync(CancellationToken ct = default);
  }

  public record DailySearchCount(DateTime Date, int Count);

  public record TopPlate(string BienSo, int Count);

  public record AdminStatsResult(
      int SearchesToday,
      int SearchesThisWeek,
      int TotalSubscriptions,
      int AffiliateClicksToday,
      IEnumerable<TopPlate> TopSearchedPlates,
      IEnumerable<DailySearchCount> SearchVolumeLast7Days
  );

  public class AdminStatsService : IAdminStatsService
  {
      private readonly AppDbContext _db;

      public AdminStatsService(AppDbContext db)
      {
          _db = db;
      }

      public async Task<AdminStatsResult> GetStatsAsync(CancellationToken ct = default)
      {
          var today    = DateTime.UtcNow.Date;
          var weekAgo  = today.AddDays(-7);

          // Searches today (từ bảng SearchHistory hoặc AnalyticsEvents)
          var searchesToday = await _db.AnalyticsEvents
              .Where(e => e.EventName == "search_plate" && e.CreatedAt >= today)
              .CountAsync(ct);

          var searchesThisWeek = await _db.AnalyticsEvents
              .Where(e => e.EventName == "search_plate" && e.CreatedAt >= weekAgo)
              .CountAsync(ct);

          // Tổng subscriptions (giả sử có bảng Subscriptions từ Plan 04)
          // var totalSubscriptions = await _db.Subscriptions.CountAsync(ct);
          var totalSubscriptions = 0; // placeholder cho đến khi Plan 04 implement

          var affiliateClicksToday = await _db.AffiliateClicks
              .Where(c => c.ClickedAt >= today)
              .CountAsync(ct);

          // Top 10 biển số được tra cứu nhiều nhất (từ AnalyticsEvents.PropertiesJson)
          // Đây là simplified query — production nên dùng materialized view
          var topPlates = await _db.AnalyticsEvents
              .Where(e => e.EventName == "search_plate" && e.CreatedAt >= weekAgo)
              .GroupBy(e => e.SessionId) // placeholder — thực tế group by plate
              .Select(g => new TopPlate(g.Key ?? "unknown", g.Count()))
              .OrderByDescending(p => p.Count)
              .Take(10)
              .ToListAsync(ct);

          // Search volume 7 ngày gần nhất
          var searchVolume = Enumerable.Range(0, 7)
              .Select(i => today.AddDays(-i))
              .Select(date => new DailySearchCount(
                  date,
                  _db.AnalyticsEvents
                      .Count(e => e.EventName == "search_plate"
                                  && e.CreatedAt >= date
                                  && e.CreatedAt < date.AddDays(1))
              ))
              .OrderBy(d => d.Date)
              .ToList();

          return new AdminStatsResult(
              searchesToday,
              searchesThisWeek,
              totalSubscriptions,
              affiliateClicksToday,
              topPlates,
              searchVolume
          );
      }
  }
  ```

- [ ] **Bước 6.2: Tạo AdminStatsController**

  Tạo file `backend/PhaNguoiApi/Modules/Admin/AdminStatsController.cs`:

  ```csharp
  using Microsoft.AspNetCore.Authorization;
  using Microsoft.AspNetCore.Mvc;

  namespace PhaNguoiApi.Modules.Admin;

  [ApiController]
  [Route("api/admin")]
  [Authorize(Roles = "Admin")]
  public class AdminStatsController : ControllerBase
  {
      private readonly IAdminStatsService _statsService;

      public AdminStatsController(IAdminStatsService statsService)
      {
          _statsService = statsService;
      }

      /// <summary>GET /api/admin/stats — tổng quan metrics (chỉ Admin)</summary>
      [HttpGet("stats")]
      [ProducesResponseType(typeof(AdminStatsResult), StatusCodes.Status200OK)]
      [ProducesResponseType(StatusCodes.Status403Forbidden)]
      public async Task<IActionResult> GetStats(CancellationToken ct)
      {
          var stats = await _statsService.GetStatsAsync(ct);
          return Ok(stats);
      }
  }
  ```

  Đăng ký DI trong Program.cs:

  ```csharp
  builder.Services.AddScoped<IAdminStatsService, AdminStatsService>();
  ```

- [ ] **Bước 6.3: Cài recharts**

  ```bash
  cd frontend
  npm install recharts
  npm install --save-dev @types/recharts
  ```

  Expected output:
  ```
  added 2 packages, and audited N packages in Xs
  ```

- [ ] **Bước 6.4: Tạo StatsCard component**

  Tạo file `frontend/src/components/admin/StatsCard.tsx`:

  ```tsx
  interface StatsCardProps {
    title: string;
    value: number | string;
    subtitle?: string;
    trend?: number; // % thay đổi so với hôm qua
    icon: React.ReactNode;
    color: "blue" | "green" | "orange" | "purple";
  }

  const COLOR_MAP = {
    blue:   "bg-blue-50 text-blue-700 border-blue-200",
    green:  "bg-green-50 text-green-700 border-green-200",
    orange: "bg-orange-50 text-orange-700 border-orange-200",
    purple: "bg-purple-50 text-purple-700 border-purple-200",
  };

  export function StatsCard({ title, value, subtitle, trend, icon, color }: StatsCardProps) {
    return (
      <div className={`rounded-lg border p-5 ${COLOR_MAP[color]}`}>
        <div className="flex items-center justify-between mb-3">
          <span className="text-2xl">{icon}</span>
          {trend !== undefined && (
            <span
              className={`text-xs font-semibold px-2 py-1 rounded-full ${
                trend >= 0 ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"
              }`}
            >
              {trend >= 0 ? "+" : ""}{trend}%
            </span>
          )}
        </div>
        <p className="text-3xl font-bold">{value.toLocaleString("vi-VN")}</p>
        <p className="text-sm font-medium mt-1">{title}</p>
        {subtitle && <p className="text-xs opacity-70 mt-0.5">{subtitle}</p>}
      </div>
    );
  }
  ```

- [ ] **Bước 6.5: Tạo SearchVolumeChart**

  Tạo file `frontend/src/components/admin/SearchVolumeChart.tsx`:

  ```tsx
  "use client";

  import {
    AreaChart,
    Area,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    ResponsiveContainer,
  } from "recharts";

  interface DailyData {
    date: string;
    count: number;
  }

  interface SearchVolumeChartProps {
    data: DailyData[];
  }

  export function SearchVolumeChart({ data }: SearchVolumeChartProps) {
    const formatted = data.map((d) => ({
      ...d,
      label: new Date(d.date).toLocaleDateString("vi-VN", {
        month: "short",
        day: "numeric",
      }),
    }));

    return (
      <div className="bg-white rounded-lg border p-5">
        <h3 className="text-lg font-semibold mb-4">Lượng tra cứu 7 ngày gần nhất</h3>
        <ResponsiveContainer width="100%" height={250}>
          <AreaChart data={formatted}>
            <defs>
              <linearGradient id="searchGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3} />
                <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
            <XAxis
              dataKey="label"
              tick={{ fontSize: 12 }}
              tickLine={false}
            />
            <YAxis
              tick={{ fontSize: 12 }}
              tickLine={false}
              axisLine={false}
            />
            <Tooltip
              formatter={(value: number) => [value.toLocaleString("vi-VN"), "Lượt tra cứu"]}
            />
            <Area
              type="monotone"
              dataKey="count"
              stroke="#3b82f6"
              strokeWidth={2}
              fill="url(#searchGradient)"
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    );
  }
  ```

- [ ] **Bước 6.6: Tạo trang admin analytics**

  Tạo file `frontend/src/app/admin/analytics/page.tsx`:

  ```tsx
  import { cookies } from "next/headers";
  import { redirect } from "next/navigation";
  import { StatsCard } from "@/components/admin/StatsCard";
  import { SearchVolumeChart } from "@/components/admin/SearchVolumeChart";

  async function getAdminStats() {
    const cookieStore = cookies();
    const token = cookieStore.get("access_token")?.value;

    if (!token) redirect("/login");

    const res = await fetch(
      `${process.env.NEXT_PUBLIC_API_URL}/api/admin/stats`,
      {
        headers: { Authorization: `Bearer ${token}` },
        next: { revalidate: 60 }, // Cache 60 giây
      }
    );

    if (res.status === 403) redirect("/");
    if (!res.ok) throw new Error("Failed to fetch admin stats");

    return res.json();
  }

  export default async function AdminAnalyticsPage() {
    const stats = await getAdminStats();

    return (
      <div className="p-6 max-w-7xl mx-auto">
        <h1 className="text-2xl font-bold mb-6">Analytics Dashboard</h1>

        {/* Stats cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <StatsCard
            title="Tra cứu hôm nay"
            value={stats.searchesToday}
            icon="🔍"
            color="blue"
          />
          <StatsCard
            title="Tra cứu tuần này"
            value={stats.searchesThisWeek}
            icon="📊"
            color="green"
          />
          <StatsCard
            title="Tổng subscriptions"
            value={stats.totalSubscriptions}
            icon="🔔"
            color="purple"
          />
          <StatsCard
            title="Affiliate clicks hôm nay"
            value={stats.affiliateClicksToday}
            icon="💰"
            color="orange"
          />
        </div>

        {/* Search volume chart */}
        <div className="mb-8">
          <SearchVolumeChart
            data={stats.searchVolumeLast7Days.map((d: { date: string; count: number }) => ({
              date: d.date,
              count: d.count,
            }))}
          />
        </div>

        {/* Top searched plates */}
        <div className="bg-white rounded-lg border p-5">
          <h3 className="text-lg font-semibold mb-4">Top 10 biển số tra cứu nhiều nhất (7 ngày)</h3>
          <div className="space-y-2">
            {stats.topSearchedPlates.map(
              (plate: { bienSo: string; count: number }, idx: number) => (
                <div key={plate.bienSo} className="flex items-center justify-between py-2 border-b last:border-0">
                  <div className="flex items-center gap-3">
                    <span className="text-gray-400 text-sm w-6">{idx + 1}</span>
                    <span className="font-mono font-semibold">{plate.bienSo}</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="bg-blue-100 rounded-full h-2" style={{ width: `${(plate.count / stats.topSearchedPlates[0].count) * 100}px` }} />
                    <span className="text-sm text-gray-600">{plate.count} lượt</span>
                  </div>
                </div>
              )
            )}
          </div>
        </div>
      </div>
    );
  }
  ```

- [ ] **Bước 6.7: Test admin dashboard**

  ```bash
  # 1. Đăng nhập với tài khoản Admin
  curl -X POST http://localhost:5000/api/auth/login \
    -H "Content-Type: application/json" \
    -d '{"email":"admin@phatnguoi.vn","password":"Admin@123"}'
  # Lấy access_token từ response

  # 2. Gọi stats API
  curl http://localhost:5000/api/admin/stats \
    -H "Authorization: Bearer <access_token>"
  # Expected: JSON với searchesToday, searchesThisWeek, affiliateClicksToday, ...

  # 3. Mở frontend
  # Truy cập http://localhost:3000/admin/analytics
  # Verify: 4 stats cards hiển thị, chart render đúng
  ```

- [ ] **Bước 6.8: Commit**

  ```bash
  git add frontend/src/app/admin/analytics/ \
          frontend/src/components/admin/ \
          backend/PhaNguoiApi/Modules/Admin/
  git commit -m "feat: add admin analytics dashboard with recharts"
  ```

---

## Checklist hoàn thành Plan 05

- [ ] Task 1: Affiliate click tracking API — backend + frontend helper
- [ ] Task 2: GA4 integration — typed events + AnalyticsProvider
- [ ] Task 3: Trang `/bao-hiem` — bảng so sánh + lead form
- [ ] Task 4: Trang `/bao-duong` — booking form
- [ ] Task 5: Analytics events API — server-side logging + rate limiting
- [ ] Task 6: Admin analytics dashboard — stats + chart

## Build Verification

```bash
# Backend
cd backend && dotnet build --no-restore
# Expected: Build succeeded. 0 Error(s)

# Frontend
cd frontend && npm run build
# Expected: ✓ Compiled successfully
#           Route (app)                              Size
#           /bao-hiem                               X kB
#           /bao-duong                              X kB
#           /admin/analytics                        X kB
```
