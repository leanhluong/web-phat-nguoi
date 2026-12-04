# Notification & Blog Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Implement hệ thống đăng ký nhận thông báo email (không cần login) và blog/content management cho SEO.
**Architecture:** Backend .NET 8 xử lý subscription, cron job kiểm tra vi phạm mới mỗi 6 giờ qua BackgroundService, gửi email qua Resend HTTP API. Blog dùng EF Core + PostgreSQL, frontend Next.js 14 render SSG cho SEO tối ưu.
**Tech Stack:** .NET 8, ASP.NET Core, EF Core, PostgreSQL, Resend (email), Next.js 14 App Router (SSG), TipTap (rich text editor), shadcn/ui.

---

## Task 1: Email Subscription (không cần login)

**Files:**
- Create: `backend/PhaNguoiApi/Infrastructure/Data/Entities/Subscription.cs`
- Create: `backend/PhaNguoiApi/Modules/Notifications/SubscriptionsController.cs`
- Create: `backend/PhaNguoiApi/Modules/Notifications/SubscriptionService.cs`
- Create: `backend/PhaNguoiApi.Tests/Notifications/SubscriptionServiceTests.cs`
- Create: `frontend/src/app/dang-ky-thong-bao/page.tsx`

---

- [ ] **Bước 1: Tạo Subscription entity**

  Tạo `backend/PhaNguoiApi/Infrastructure/Data/Entities/Subscription.cs`:

  ```csharp
  namespace PhaNguoiApi.Infrastructure.Data.Entities;

  public sealed class Subscription
  {
      public Guid Id { get; set; } = Guid.NewGuid();
      public string Email { get; set; } = string.Empty;
      public string BienSo { get; set; } = string.Empty;
      public string Frequency { get; set; } = "daily"; // "daily" | "weekly"
      public Guid UnsubscribeToken { get; set; } = Guid.NewGuid();
      public bool IsActive { get; set; } = true;
      public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
      public DateTime? NotifiedAt { get; set; }
      /// <summary>JSON snapshot của lần check vi phạm cuối cùng để so sánh vi phạm mới</summary>
      public string? LastViolationSnapshot { get; set; }
  }
  ```

  Thêm vào `AppDbContext.cs`:

  ```csharp
  public DbSet<Subscription> Subscriptions => Set<Subscription>();

  // Trong OnModelCreating:
  modelBuilder.Entity<Subscription>(e =>
  {
      e.HasKey(x => x.Id);
      e.HasIndex(x => new { x.Email, x.BienSo }).IsUnique();
      e.HasIndex(x => x.UnsubscribeToken).IsUnique();
      e.Property(x => x.Email).HasMaxLength(256).IsRequired();
      e.Property(x => x.BienSo).HasMaxLength(20).IsRequired();
      e.Property(x => x.Frequency).HasMaxLength(10).HasDefaultValue("daily");
  });
  ```

  Tạo migration:
  ```bash
  cd backend/PhaNguoiApi
  dotnet ef migrations add AddSubscriptions --output-dir Infrastructure/Data/Migrations
  dotnet ef database update
  ```

  Expected output:
  ```
  Done. To undo this action, use 'ef migrations remove'
  Applying migration '20260413000002_AddSubscriptions'.
  Done.
  ```

- [ ] **Bước 2: Implement SubscriptionService**

  Tạo `backend/PhaNguoiApi/Modules/Notifications/SubscriptionService.cs`:

  ```csharp
  using Microsoft.EntityFrameworkCore;
  using PhaNguoiApi.Infrastructure.Data;
  using PhaNguoiApi.Infrastructure.Data.Entities;

  namespace PhaNguoiApi.Modules.Notifications;

  public interface ISubscriptionService
  {
      Task<SubscriptionResult> CreateAsync(string email, string bienSo, string frequency, CancellationToken ct = default);
      Task<bool> UnsubscribeAsync(Guid token, CancellationToken ct = default);
      Task<bool> IsSubscribedAsync(string email, string bienSo, CancellationToken ct = default);
  }

  public sealed record SubscriptionResult(
      bool IsNew,
      Guid Id,
      string Email,
      string BienSo,
      Guid UnsubscribeToken);

  public sealed class SubscriptionService : ISubscriptionService
  {
      private readonly AppDbContext _db;

      public SubscriptionService(AppDbContext db) => _db = db;

      public async Task<SubscriptionResult> CreateAsync(
          string email, string bienSo, string frequency, CancellationToken ct = default)
      {
          var normalized = bienSo.ToUpperInvariant().Trim();
          var emailLower = email.ToLowerInvariant().Trim();

          var existing = await _db.Subscriptions
              .FirstOrDefaultAsync(s => s.Email == emailLower && s.BienSo == normalized, ct);

          if (existing is not null)
              throw new InvalidOperationException("Email này đã đăng ký biển số này rồi");

          var sub = new Subscription
          {
              Email = emailLower,
              BienSo = normalized,
              Frequency = frequency,
              UnsubscribeToken = Guid.NewGuid()
          };
          _db.Subscriptions.Add(sub);
          await _db.SaveChangesAsync(ct);

          return new SubscriptionResult(true, sub.Id, sub.Email, sub.BienSo, sub.UnsubscribeToken);
      }

      public async Task<bool> UnsubscribeAsync(Guid token, CancellationToken ct = default)
      {
          var sub = await _db.Subscriptions
              .FirstOrDefaultAsync(s => s.UnsubscribeToken == token && s.IsActive, ct);

          if (sub is null) return false;

          sub.IsActive = false;
          await _db.SaveChangesAsync(ct);
          return true;
      }

      public async Task<bool> IsSubscribedAsync(string email, string bienSo, CancellationToken ct = default)
      {
          return await _db.Subscriptions.AnyAsync(
              s => s.Email == email.ToLowerInvariant() &&
                   s.BienSo == bienSo.ToUpperInvariant() &&
                   s.IsActive,
              ct);
      }
  }
  ```

- [ ] **Bước 3: Viết unit tests SubscriptionService**

  Tạo `backend/PhaNguoiApi.Tests/Notifications/SubscriptionServiceTests.cs`:

  ```csharp
  using Microsoft.EntityFrameworkCore;
  using PhaNguoiApi.Infrastructure.Data;
  using PhaNguoiApi.Modules.Notifications;
  using Xunit;

  namespace PhaNguoiApi.Tests.Notifications;

  public class SubscriptionServiceTests
  {
      private static AppDbContext CreateInMemoryDb()
      {
          var opts = new DbContextOptionsBuilder<AppDbContext>()
              .UseInMemoryDatabase(Guid.NewGuid().ToString())
              .Options;
          return new AppDbContext(opts);
      }

      [Fact]
      public async Task CreateAsync_NewSubscription_ReturnsResult()
      {
          await using var db = CreateInMemoryDb();
          var sut = new SubscriptionService(db);

          var result = await sut.CreateAsync("user@example.com", "51A-12345", "daily");

          Assert.True(result.IsNew);
          Assert.Equal("user@example.com", result.Email);
          Assert.Equal("51A-12345", result.BienSo);
          Assert.NotEqual(Guid.Empty, result.UnsubscribeToken);
      }

      [Fact]
      public async Task CreateAsync_NormalizesBienSoAndEmail()
      {
          await using var db = CreateInMemoryDb();
          var sut = new SubscriptionService(db);

          var result = await sut.CreateAsync("  USER@Example.COM  ", " 51a-12345 ", "daily");

          Assert.Equal("user@example.com", result.Email);
          Assert.Equal("51A-12345", result.BienSo);
      }

      [Fact]
      public async Task CreateAsync_DuplicateSubscription_ThrowsInvalidOperationException()
      {
          await using var db = CreateInMemoryDb();
          var sut = new SubscriptionService(db);

          await sut.CreateAsync("user@example.com", "51A-12345", "daily");

          await Assert.ThrowsAsync<InvalidOperationException>(
              () => sut.CreateAsync("user@example.com", "51A-12345", "weekly"));
      }

      [Fact]
      public async Task UnsubscribeAsync_WithValidToken_ReturnsTrueAndDeactivates()
      {
          await using var db = CreateInMemoryDb();
          var sut = new SubscriptionService(db);

          var created = await sut.CreateAsync("unsub@example.com", "29B1-11111", "weekly");
          var result = await sut.UnsubscribeAsync(created.UnsubscribeToken);

          Assert.True(result);
          Assert.False(await sut.IsSubscribedAsync("unsub@example.com", "29B1-11111"));
      }

      [Fact]
      public async Task UnsubscribeAsync_WithInvalidToken_ReturnsFalse()
      {
          await using var db = CreateInMemoryDb();
          var sut = new SubscriptionService(db);

          var result = await sut.UnsubscribeAsync(Guid.NewGuid());

          Assert.False(result);
      }

      [Fact]
      public async Task IsSubscribedAsync_ActiveSubscription_ReturnsTrue()
      {
          await using var db = CreateInMemoryDb();
          var sut = new SubscriptionService(db);

          await sut.CreateAsync("check@example.com", "30A-99999", "daily");

          Assert.True(await sut.IsSubscribedAsync("check@example.com", "30A-99999"));
      }
  }
  ```

- [ ] **Bước 4: Implement SubscriptionsController**

  Tạo `backend/PhaNguoiApi/Modules/Notifications/SubscriptionsController.cs`:

  ```csharp
  using FluentValidation;
  using Microsoft.AspNetCore.Mvc;
  using PhaNguoiApi.Modules.Notifications;

  namespace PhaNguoiApi.Modules.Notifications;

  public sealed record CreateSubscriptionRequest(
      string Email,
      string BienSo,
      string Frequency);

  public sealed class CreateSubscriptionRequestValidator : AbstractValidator<CreateSubscriptionRequest>
  {
      private static readonly System.Text.RegularExpressions.Regex BienSoRegex =
          new(@"^\d{2}[A-Z]\d?-\d{4,5}$", System.Text.RegularExpressions.RegexOptions.Compiled);

      public CreateSubscriptionRequestValidator()
      {
          RuleFor(x => x.Email)
              .NotEmpty().EmailAddress().WithMessage("Email không hợp lệ");
          RuleFor(x => x.BienSo)
              .NotEmpty()
              .Must(b => BienSoRegex.IsMatch(b.ToUpperInvariant().Trim()))
              .WithMessage("Biển số không đúng định dạng (VD: 51A-12345)");
          RuleFor(x => x.Frequency)
              .Must(f => f is "daily" or "weekly")
              .WithMessage("Tần suất phải là 'daily' hoặc 'weekly'");
      }
  }

  [ApiController]
  [Route("api/subscriptions")]
  public sealed class SubscriptionsController : ControllerBase
  {
      private readonly ISubscriptionService _service;

      public SubscriptionsController(ISubscriptionService service) => _service = service;

      /// <summary>Đăng ký nhận thông báo</summary>
      [HttpPost]
      [ProducesResponseType(201)]
      [ProducesResponseType(typeof(ValidationProblemDetails), 400)]
      [ProducesResponseType(409)]
      public async Task<IActionResult> Subscribe(
          [FromBody] CreateSubscriptionRequest req,
          CancellationToken ct)
      {
          var validator = new CreateSubscriptionRequestValidator();
          var validation = await validator.ValidateAsync(req, ct);
          if (!validation.IsValid)
              return ValidationProblem(new ValidationProblemDetails(validation.ToDictionary()));

          try
          {
              var result = await _service.CreateAsync(req.Email, req.BienSo, req.Frequency, ct);
              return CreatedAtAction(nameof(Subscribe), new
              {
                  id = result.Id,
                  email = result.Email,
                  bienSo = result.BienSo,
                  token = result.UnsubscribeToken
              });
          }
          catch (InvalidOperationException ex)
          {
              return Problem(title: "Đã đăng ký", detail: ex.Message, statusCode: 409);
          }
      }

      /// <summary>Huỷ đăng ký qua token</summary>
      [HttpDelete("unsubscribe")]
      [ProducesResponseType(204)]
      [ProducesResponseType(404)]
      public async Task<IActionResult> Unsubscribe([FromQuery] Guid token, CancellationToken ct)
      {
          var ok = await _service.UnsubscribeAsync(token, ct);
          return ok ? NoContent() : NotFound(new { error = "Token không hợp lệ hoặc đã huỷ rồi" });
      }

      /// <summary>Kiểm tra trạng thái đăng ký</summary>
      [HttpGet("check")]
      [ProducesResponseType(200)]
      public async Task<IActionResult> Check(
          [FromQuery] string email,
          [FromQuery] string bienso,
          CancellationToken ct)
      {
          var isSubscribed = await _service.IsSubscribedAsync(email, bienso, ct);
          return Ok(new { isSubscribed });
      }
  }
  ```

  Đăng ký trong `Program.cs`:
  ```csharp
  builder.Services.AddScoped<ISubscriptionService, SubscriptionService>();
  ```

- [ ] **Bước 5: Chạy tests**

  ```bash
  cd backend/PhaNguoiApi.Tests
  dotnet test --filter "FullyQualifiedName~SubscriptionServiceTests" --verbosity normal
  ```

  Expected output:
  ```
  Passed! - Failed: 0, Passed: 6, Skipped: 0, Total: 6
  ```

- [ ] **Bước 6: Viết frontend subscription form**

  Tạo `frontend/src/app/dang-ky-thong-bao/page.tsx`:

  ```tsx
  'use client';

  import { zodResolver } from '@hookform/resolvers/zod';
  import { CheckCircle } from 'lucide-react';
  import { Metadata } from 'next';
  import { useState } from 'react';
  import { useForm } from 'react-hook-form';
  import { z } from 'zod';
  import { Button } from '@/components/ui/button';
  import {
    Form,
    FormControl,
    FormField,
    FormItem,
    FormLabel,
    FormMessage,
  } from '@/components/ui/form';
  import { Input } from '@/components/ui/input';
  import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
  } from '@/components/ui/select';

  const BIEN_SO_REGEX = /^\d{2}[A-Z]\d?-\d{4,5}$/;

  const schema = z.object({
    email: z.string().email('Email không hợp lệ'),
    bienSo: z
      .string()
      .min(1, 'Biển số không được để trống')
      .regex(BIEN_SO_REGEX, 'Định dạng: 51A-12345 hoặc 29B1-56789'),
    frequency: z.enum(['daily', 'weekly']),
  });

  type FormValues = z.infer<typeof schema>;

  export default function DangKyThongBaoPage() {
    const [success, setSuccess] = useState(false);
    const [serverError, setServerError] = useState<string | null>(null);

    const form = useForm<FormValues>({
      resolver: zodResolver(schema),
      defaultValues: { email: '', bienSo: '', frequency: 'daily' },
    });

    async function onSubmit(values: FormValues) {
      setServerError(null);
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/subscriptions`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: values.email,
          bienSo: values.bienSo.toUpperCase(),
          frequency: values.frequency,
        }),
      });

      if (res.ok) {
        setSuccess(true);
        return;
      }

      if (res.status === 409) {
        setServerError('Email này đã đăng ký biển số này rồi.');
        return;
      }

      const data = await res.json().catch(() => ({}));
      setServerError(data?.detail ?? 'Đăng ký thất bại. Vui lòng thử lại.');
    }

    if (success) {
      return (
        <main className="flex min-h-screen items-center justify-center bg-gray-50 px-4">
          <div className="max-w-sm space-y-4 text-center">
            <CheckCircle className="mx-auto h-12 w-12 text-green-500" />
            <h1 className="text-xl font-bold">Đăng ký thành công!</h1>
            <p className="text-muted-foreground text-sm">
              Chúng tôi sẽ gửi email thông báo khi có vi phạm mới.
              Vui lòng kiểm tra hộp thư để xác nhận.
            </p>
          </div>
        </main>
      );
    }

    return (
      <main className="flex min-h-screen items-center justify-center bg-gray-50 px-4 py-12">
        <div className="mx-auto w-full max-w-md space-y-6">
          <div className="space-y-2 text-center">
            <h1 className="text-2xl font-bold">Đăng ký thông báo phạt nguội</h1>
            <p className="text-muted-foreground text-sm">
              Nhận email ngay khi biển số của bạn có vi phạm mới. Không cần tài khoản.
            </p>
          </div>

          <div className="rounded-lg border bg-white p-6 shadow-sm">
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                <FormField
                  control={form.control}
                  name="email"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Email nhận thông báo</FormLabel>
                      <FormControl>
                        <Input type="email" placeholder="ten@example.com" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="bienSo"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Biển số xe</FormLabel>
                      <FormControl>
                        <Input
                          placeholder="51A-12345"
                          className="font-mono uppercase"
                          {...field}
                          onChange={(e) =>
                            field.onChange(e.target.value.toUpperCase().replace(/\s/g, ''))
                          }
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="frequency"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Tần suất thông báo</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="daily">Hàng ngày</SelectItem>
                          <SelectItem value="weekly">Hàng tuần</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                {serverError && (
                  <p className="text-destructive text-sm">{serverError}</p>
                )}

                <Button type="submit" className="w-full" disabled={form.formState.isSubmitting}>
                  {form.formState.isSubmitting ? 'Đang đăng ký...' : 'Đăng ký nhận thông báo'}
                </Button>
              </form>
            </Form>
          </div>

          <p className="text-muted-foreground text-center text-xs">
            Bạn có thể huỷ đăng ký bất kỳ lúc nào qua link trong email.
          </p>
        </div>
      </main>
    );
  }
  ```

- [ ] **Bước 7: Commit**

  ```bash
  git add backend/PhaNguoiApi/Infrastructure/Data/Entities/Subscription.cs \
          backend/PhaNguoiApi/Modules/Notifications/SubscriptionService.cs \
          backend/PhaNguoiApi/Modules/Notifications/SubscriptionsController.cs \
          backend/PhaNguoiApi.Tests/Notifications/SubscriptionServiceTests.cs \
          frontend/src/app/dang-ky-thong-bao/page.tsx
  git commit -m "feat(notifications): add email subscription CRUD API and registration page"
  ```

---

## Task 2: Email Service (Resend)

**Files:**
- Create: `backend/PhaNguoiApi/Infrastructure/Email/IEmailService.cs`
- Create: `backend/PhaNguoiApi/Infrastructure/Email/ResendEmailService.cs`
- Create: `backend/PhaNguoiApi/Infrastructure/Email/Templates/ViolationAlertTemplate.cs`
- Create: `backend/PhaNguoiApi/Infrastructure/Email/Templates/SubscriptionConfirmTemplate.cs`

---

- [ ] **Bước 1: Lấy Resend API key**

  1. Vào https://resend.com → Sign up → Dashboard → API Keys → Create API Key
  2. Thêm vào `appsettings.Development.json`:

  ```json
  "Resend": {
    "ApiKey": "re_xxxxxxxxxxxxxxxxxxxx",
    "FromEmail": "noreply@yourdomain.com",
    "FromName": "Tra cứu phạt nguội"
  }
  ```

  Thêm class settings `backend/PhaNguoiApi/Infrastructure/Email/ResendSettings.cs`:

  ```csharp
  namespace PhaNguoiApi.Infrastructure.Email;

  public sealed class ResendSettings
  {
      public const string SectionName = "Resend";
      public string ApiKey { get; init; } = string.Empty;
      public string FromEmail { get; init; } = string.Empty;
      public string FromName { get; init; } = string.Empty;
  }
  ```

- [ ] **Bước 2: Định nghĩa IEmailService**

  Tạo `backend/PhaNguoiApi/Infrastructure/Email/IEmailService.cs`:

  ```csharp
  namespace PhaNguoiApi.Infrastructure.Email;

  public sealed record ViolationItem(
      string LoaiPhat,
      string DiaDiem,
      string ThoiGian,
      string MucPhat);

  public interface IEmailService
  {
      Task SendAsync(string to, string subject, string htmlBody, CancellationToken ct = default);

      Task SendViolationAlertAsync(
          string to,
          string bienSo,
          IReadOnlyList<ViolationItem> violations,
          CancellationToken ct = default);

      Task SendSubscriptionConfirmAsync(
          string to,
          string bienSo,
          string unsubscribeToken,
          CancellationToken ct = default);
  }
  ```

- [ ] **Bước 3: Viết HTML templates**

  Tạo `backend/PhaNguoiApi/Infrastructure/Email/Templates/ViolationAlertTemplate.cs`:

  ```csharp
  using System.Text;

  namespace PhaNguoiApi.Infrastructure.Email.Templates;

  public static class ViolationAlertTemplate
  {
      public static string Render(string bienSo, IReadOnlyList<ViolationItem> violations)
      {
          var rows = new StringBuilder();
          foreach (var v in violations)
          {
              rows.AppendLine($"""
                  <tr>
                    <td style="padding:8px 12px;border-bottom:1px solid #e5e7eb">{v.LoaiPhat}</td>
                    <td style="padding:8px 12px;border-bottom:1px solid #e5e7eb">{v.DiaDiem}</td>
                    <td style="padding:8px 12px;border-bottom:1px solid #e5e7eb">{v.ThoiGian}</td>
                    <td style="padding:8px 12px;border-bottom:1px solid #e5e7eb;font-weight:600;color:#dc2626">{v.MucPhat}</td>
                  </tr>
                  """);
          }

          return $"""
              <!DOCTYPE html>
              <html lang="vi">
              <head><meta charset="UTF-8"><title>Thông báo vi phạm mới</title></head>
              <body style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;padding:20px;color:#111827">
                <div style="background:#ef4444;padding:20px;border-radius:8px 8px 0 0;text-align:center">
                  <h1 style="color:white;margin:0;font-size:20px">Phát hiện vi phạm mới!</h1>
                </div>
                <div style="background:#fff;border:1px solid #e5e7eb;border-top:none;border-radius:0 0 8px 8px;padding:24px">
                  <p>Biển số <strong style="font-family:monospace;font-size:16px">{bienSo}</strong> có <strong>{violations.Count}</strong> vi phạm mới:</p>
                  <table style="width:100%;border-collapse:collapse;margin:16px 0">
                    <thead>
                      <tr style="background:#f9fafb">
                        <th style="padding:8px 12px;text-align:left;border-bottom:2px solid #e5e7eb">Loại vi phạm</th>
                        <th style="padding:8px 12px;text-align:left;border-bottom:2px solid #e5e7eb">Địa điểm</th>
                        <th style="padding:8px 12px;text-align:left;border-bottom:2px solid #e5e7eb">Thời gian</th>
                        <th style="padding:8px 12px;text-align:left;border-bottom:2px solid #e5e7eb">Mức phạt</th>
                      </tr>
                    </thead>
                    <tbody>{rows}</tbody>
                  </table>
                  <a href="https://tracuuphаtnguoi.vn/tra-cuu?bienso={bienSo}"
                     style="display:inline-block;background:#2563eb;color:white;padding:10px 20px;border-radius:6px;text-decoration:none;margin-top:8px">
                    Xem chi tiết trên website
                  </a>
                </div>
                <p style="color:#6b7280;font-size:12px;text-align:center;margin-top:16px">
                  Bạn nhận email này vì đã đăng ký theo dõi biển số {bienSo}.
                </p>
              </body>
              </html>
              """;
      }
  }
  ```

  Tạo `backend/PhaNguoiApi/Infrastructure/Email/Templates/SubscriptionConfirmTemplate.cs`:

  ```csharp
  namespace PhaNguoiApi.Infrastructure.Email.Templates;

  public static class SubscriptionConfirmTemplate
  {
      public static string Render(string bienSo, string unsubscribeToken, string baseUrl)
      {
          var unsubscribeUrl = $"{baseUrl}/api/subscriptions/unsubscribe?token={unsubscribeToken}";

          return $"""
              <!DOCTYPE html>
              <html lang="vi">
              <head><meta charset="UTF-8"><title>Xác nhận đăng ký thông báo</title></head>
              <body style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;padding:20px;color:#111827">
                <div style="background:#2563eb;padding:20px;border-radius:8px 8px 0 0;text-align:center">
                  <h1 style="color:white;margin:0;font-size:20px">Đăng ký thành công!</h1>
                </div>
                <div style="background:#fff;border:1px solid #e5e7eb;border-top:none;border-radius:0 0 8px 8px;padding:24px">
                  <p>Bạn đã đăng ký nhận thông báo vi phạm cho biển số:</p>
                  <p style="font-family:monospace;font-size:24px;font-weight:700;text-align:center;
                             background:#f3f4f6;padding:12px;border-radius:6px;letter-spacing:2px">{bienSo}</p>
                  <p>Chúng tôi sẽ gửi email ngay khi phát hiện vi phạm mới.</p>
                  <hr style="border:none;border-top:1px solid #e5e7eb;margin:20px 0"/>
                  <p style="color:#6b7280;font-size:13px">
                    Nếu bạn không muốn nhận thông báo nữa,
                    <a href="{unsubscribeUrl}" style="color:#2563eb">nhấn vào đây để huỷ đăng ký</a>.
                  </p>
                </div>
              </body>
              </html>
              """;
      }
  }
  ```

- [ ] **Bước 4: Implement ResendEmailService**

  Tạo `backend/PhaNguoiApi/Infrastructure/Email/ResendEmailService.cs`:

  ```csharp
  using System.Net.Http.Json;
  using System.Text.Json;
  using Microsoft.Extensions.Logging;
  using Microsoft.Extensions.Options;
  using PhaNguoiApi.Infrastructure.Email.Templates;

  namespace PhaNguoiApi.Infrastructure.Email;

  public sealed class ResendEmailService : IEmailService
  {
      private readonly HttpClient _http;
      private readonly ResendSettings _settings;
      private readonly ILogger<ResendEmailService> _logger;
      private readonly string _baseUrl;

      public ResendEmailService(
          HttpClient http,
          IOptions<ResendSettings> options,
          ILogger<ResendEmailService> logger,
          IConfiguration config)
      {
          _http = http;
          _settings = options.Value;
          _logger = logger;
          _baseUrl = config["App:BaseUrl"] ?? "https://tracuuphatnguoi.vn";
      }

      public async Task SendAsync(string to, string subject, string htmlBody, CancellationToken ct = default)
      {
          var payload = new
          {
              from = $"{_settings.FromName} <{_settings.FromEmail}>",
              to = new[] { to },
              subject,
              html = htmlBody
          };

          var response = await _http.PostAsJsonAsync("https://api.resend.com/emails", payload, ct);

          if (!response.IsSuccessStatusCode)
          {
              var error = await response.Content.ReadAsStringAsync(ct);
              _logger.LogError("Resend API error {Status}: {Body}", response.StatusCode, error);
              throw new InvalidOperationException($"Gửi email thất bại: {response.StatusCode}");
          }

          _logger.LogInformation("Email gửi tới {To} thành công", to);
      }

      public async Task SendViolationAlertAsync(
          string to,
          string bienSo,
          IReadOnlyList<ViolationItem> violations,
          CancellationToken ct = default)
      {
          var html = ViolationAlertTemplate.Render(bienSo, violations);
          await SendAsync(to, $"[Phạt nguội] Phát hiện {violations.Count} vi phạm mới - {bienSo}", html, ct);
      }

      public async Task SendSubscriptionConfirmAsync(
          string to,
          string bienSo,
          string unsubscribeToken,
          CancellationToken ct = default)
      {
          var html = SubscriptionConfirmTemplate.Render(bienSo, unsubscribeToken, _baseUrl);
          await SendAsync(to, $"Xác nhận đăng ký theo dõi biển số {bienSo}", html, ct);
      }
  }
  ```

  Đăng ký trong `Program.cs`:

  ```csharp
  builder.Services.Configure<ResendSettings>(
      builder.Configuration.GetSection(ResendSettings.SectionName));
  builder.Services.AddHttpClient<IEmailService, ResendEmailService>(client =>
  {
      client.DefaultRequestHeaders.Authorization =
          new System.Net.Http.Headers.AuthenticationHeaderValue(
              "Bearer",
              builder.Configuration["Resend:ApiKey"]);
  });
  ```

- [ ] **Bước 5: Viết unit test với MockHttpMessageHandler**

  Cài package:
  ```bash
  cd backend/PhaNguoiApi.Tests
  dotnet add package RichardSzalay.MockHttp --version 7.0.0
  ```

  Tạo `backend/PhaNguoiApi.Tests/Notifications/ResendEmailServiceTests.cs`:

  ```csharp
  using System.Net;
  using Microsoft.Extensions.Configuration;
  using Microsoft.Extensions.Logging.Abstractions;
  using Microsoft.Extensions.Options;
  using PhaNguoiApi.Infrastructure.Email;
  using RichardSzalay.MockHttp;
  using Xunit;

  namespace PhaNguoiApi.Tests.Notifications;

  public class ResendEmailServiceTests
  {
      private static ResendEmailService CreateSut(MockHttpMessageHandler mockHttp)
      {
          var settings = Options.Create(new ResendSettings
          {
              ApiKey = "test_key",
              FromEmail = "noreply@test.com",
              FromName = "Test"
          });
          var config = new ConfigurationBuilder()
              .AddInMemoryCollection(new Dictionary<string, string?>
              {
                  ["App:BaseUrl"] = "https://test.com"
              })
              .Build();
          var httpClient = mockHttp.ToHttpClient();
          return new ResendEmailService(
              httpClient, settings, NullLogger<ResendEmailService>.Instance, config);
      }

      [Fact]
      public async Task SendAsync_SuccessfulResponse_DoesNotThrow()
      {
          var mockHttp = new MockHttpMessageHandler();
          mockHttp
              .When("https://api.resend.com/emails")
              .Respond(HttpStatusCode.OK, "application/json", """{"id":"abc123"}""");

          var sut = CreateSut(mockHttp);

          await sut.SendAsync("user@example.com", "Test Subject", "<p>Hello</p>");

          mockHttp.VerifyNoOutstandingExpectation();
      }

      [Fact]
      public async Task SendAsync_ApiError_ThrowsInvalidOperationException()
      {
          var mockHttp = new MockHttpMessageHandler();
          mockHttp
              .When("https://api.resend.com/emails")
              .Respond(HttpStatusCode.Unauthorized, "application/json", """{"error":"invalid_api_key"}""");

          var sut = CreateSut(mockHttp);

          await Assert.ThrowsAsync<InvalidOperationException>(
              () => sut.SendAsync("user@example.com", "Test", "<p>Hello</p>"));
      }

      [Fact]
      public async Task SendViolationAlertAsync_SendsEmailWithViolationCount()
      {
          var mockHttp = new MockHttpMessageHandler();
          mockHttp
              .When("https://api.resend.com/emails")
              .Respond(HttpStatusCode.OK, "application/json", """{"id":"abc123"}""");

          var sut = CreateSut(mockHttp);
          var violations = new List<ViolationItem>
          {
              new("Vượt đèn đỏ", "Ngã tư Hàng Xanh", "08:30 01/04/2026", "4.000.000đ")
          };

          await sut.SendViolationAlertAsync("user@example.com", "51A-12345", violations);

          Assert.Equal(1, mockHttp.GetMatchCount(mockHttp.When("https://api.resend.com/emails")));
      }
  }
  ```

- [ ] **Bước 6: Chạy tests**

  ```bash
  cd backend/PhaNguoiApi.Tests
  dotnet test --filter "FullyQualifiedName~ResendEmailServiceTests" --verbosity normal
  ```

  Expected output:
  ```
  Passed! - Failed: 0, Passed: 3, Skipped: 0, Total: 3
  ```

- [ ] **Bước 7: Commit**

  ```bash
  git add backend/PhaNguoiApi/Infrastructure/Email/ \
          backend/PhaNguoiApi.Tests/Notifications/ResendEmailServiceTests.cs
  git commit -m "feat(email): add Resend email service with HTML templates and unit tests"
  ```

---

## Task 3: Cron Job kiểm tra vi phạm mới

**Files:**
- Create: `backend/PhaNguoiApi/Modules/Notifications/ViolationCheckJob.cs`
- Create: `backend/PhaNguoiApi.Tests/Notifications/ViolationCheckJobTests.cs`

---

- [ ] **Bước 1: Implement ViolationCheckJob**

  Tạo `backend/PhaNguoiApi/Modules/Notifications/ViolationCheckJob.cs`:

  ```csharp
  using System.Text.Json;
  using Microsoft.EntityFrameworkCore;
  using Microsoft.Extensions.Logging;
  using PhaNguoiApi.Infrastructure.Data;
  using PhaNguoiApi.Infrastructure.Email;
  using PhaNguoiApi.Modules.Violations;

  namespace PhaNguoiApi.Modules.Notifications;

  /// <summary>
  /// Background job chạy mỗi 6 giờ:
  /// kiểm tra vi phạm mới cho tất cả subscriptions active → gửi email nếu có thay đổi.
  /// </summary>
  public sealed class ViolationCheckJob : BackgroundService
  {
      private static readonly TimeSpan Interval = TimeSpan.FromHours(6);

      private readonly IServiceScopeFactory _scopeFactory;
      private readonly ILogger<ViolationCheckJob> _logger;

      public ViolationCheckJob(
          IServiceScopeFactory scopeFactory,
          ILogger<ViolationCheckJob> logger)
      {
          _scopeFactory = scopeFactory;
          _logger = logger;
      }

      protected override async Task ExecuteAsync(CancellationToken stoppingToken)
      {
          _logger.LogInformation("ViolationCheckJob started. Interval: {Interval}", Interval);

          using var timer = new PeriodicTimer(Interval);

          while (!stoppingToken.IsCancellationRequested &&
                 await timer.WaitForNextTickAsync(stoppingToken))
          {
              await RunCheckAsync(stoppingToken);
          }
      }

      public async Task RunCheckAsync(CancellationToken ct)
      {
          _logger.LogInformation("ViolationCheckJob: starting check at {Time}", DateTime.UtcNow);

          using var scope = _scopeFactory.CreateScope();
          var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
          var violationProvider = scope.ServiceProvider.GetRequiredService<IViolationProvider>();
          var emailService = scope.ServiceProvider.GetRequiredService<IEmailService>();

          var subscriptions = await db.Subscriptions
              .Where(s => s.IsActive)
              .ToListAsync(ct);

          _logger.LogInformation("ViolationCheckJob: checking {Count} subscriptions", subscriptions.Count);

          foreach (var sub in subscriptions)
          {
              try
              {
                  // Gọi provider bypass cache để lấy data mới nhất
                  var currentViolations = await violationProvider
                      .GetViolationsAsync(sub.BienSo, bypassCache: true, ct);

                  var currentSnapshot = JsonSerializer.Serialize(
                      currentViolations.OrderBy(v => v.Id));

                  if (sub.LastViolationSnapshot == currentSnapshot)
                  {
                      _logger.LogDebug("No new violations for {BienSo}", sub.BienSo);
                      continue;
                  }

                  // So sánh để tìm vi phạm mới
                  var previousIds = sub.LastViolationSnapshot is not null
                      ? JsonSerializer.Deserialize<List<ViolationDto>>(sub.LastViolationSnapshot)
                          ?.Select(v => v.Id).ToHashSet() ?? new HashSet<string>()
                      : new HashSet<string>();

                  var newViolations = currentViolations
                      .Where(v => !previousIds.Contains(v.Id))
                      .Select(v => new ViolationItem(v.LoaiPhat, v.DiaDiem, v.ThoiGian, v.MucPhat))
                      .ToList();

                  if (newViolations.Count > 0)
                  {
                      await emailService.SendViolationAlertAsync(
                          sub.Email, sub.BienSo, newViolations, ct);

                      _logger.LogInformation(
                          "Sent alert to {Email} for {BienSo}: {Count} new violations",
                          sub.Email, sub.BienSo, newViolations.Count);
                  }

                  sub.LastViolationSnapshot = currentSnapshot;
                  sub.NotifiedAt = DateTime.UtcNow;
              }
              catch (Exception ex)
              {
                  _logger.LogError(ex, "Error checking violations for subscription {Id}", sub.Id);
              }
          }

          await db.SaveChangesAsync(ct);
          _logger.LogInformation("ViolationCheckJob: completed at {Time}", DateTime.UtcNow);
      }
  }
  ```

  Đăng ký trong `Program.cs`:
  ```csharp
  builder.Services.AddHostedService<ViolationCheckJob>();
  ```

- [ ] **Bước 2: Viết unit tests**

  Tạo `backend/PhaNguoiApi.Tests/Notifications/ViolationCheckJobTests.cs`:

  ```csharp
  using Microsoft.EntityFrameworkCore;
  using Microsoft.Extensions.DependencyInjection;
  using Microsoft.Extensions.Logging.Abstractions;
  using Moq;
  using PhaNguoiApi.Infrastructure.Data;
  using PhaNguoiApi.Infrastructure.Data.Entities;
  using PhaNguoiApi.Infrastructure.Email;
  using PhaNguoiApi.Modules.Notifications;
  using PhaNguoiApi.Modules.Violations;
  using Xunit;

  namespace PhaNguoiApi.Tests.Notifications;

  public class ViolationCheckJobTests
  {
      private static (IServiceScope scope, AppDbContext db) CreateScope(
          Mock<IViolationProvider> violationMock,
          Mock<IEmailService> emailMock)
      {
          var services = new ServiceCollection();
          services.AddDbContext<AppDbContext>(o =>
              o.UseInMemoryDatabase(Guid.NewGuid().ToString()));
          services.AddSingleton(violationMock.Object);
          services.AddSingleton(emailMock.Object);

          var provider = services.BuildServiceProvider();
          var scope = provider.CreateScope();
          var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
          return (scope, db);
      }

      [Fact]
      public async Task RunCheckAsync_NoViolationChange_DoesNotSendEmail()
      {
          var violationMock = new Mock<IViolationProvider>();
          var emailMock = new Mock<IEmailService>();

          violationMock
              .Setup(v => v.GetViolationsAsync("51A-12345", true, It.IsAny<CancellationToken>()))
              .ReturnsAsync(new List<ViolationDto>());

          var services = new ServiceCollection();
          services.AddDbContext<AppDbContext>(o =>
              o.UseInMemoryDatabase(Guid.NewGuid().ToString()));
          services.AddSingleton(violationMock.Object);
          services.AddSingleton(emailMock.Object);
          var provider = services.BuildServiceProvider();

          // Thêm subscription với snapshot rỗng = không có vi phạm
          using var setupScope = provider.CreateScope();
          var db = setupScope.ServiceProvider.GetRequiredService<AppDbContext>();
          db.Subscriptions.Add(new Subscription
          {
              Email = "user@example.com",
              BienSo = "51A-12345",
              Frequency = "daily",
              LastViolationSnapshot = "[]"
          });
          await db.SaveChangesAsync();

          var scopeFactory = provider.GetRequiredService<IServiceScopeFactory>();
          var job = new ViolationCheckJob(scopeFactory, NullLogger<ViolationCheckJob>.Instance);

          await job.RunCheckAsync(CancellationToken.None);

          emailMock.Verify(
              e => e.SendViolationAlertAsync(It.IsAny<string>(), It.IsAny<string>(),
                  It.IsAny<IReadOnlyList<ViolationItem>>(), It.IsAny<CancellationToken>()),
              Times.Never);
      }

      [Fact]
      public async Task RunCheckAsync_NewViolationFound_SendsEmail()
      {
          var violationMock = new Mock<IViolationProvider>();
          var emailMock = new Mock<IEmailService>();

          var newViolation = new ViolationDto(
              Id: "v001",
              LoaiPhat: "Vượt đèn đỏ",
              DiaDiem: "Ngã tư Hàng Xanh",
              ThoiGian: "08:30 01/04/2026",
              MucPhat: "4.000.000đ");

          violationMock
              .Setup(v => v.GetViolationsAsync("51A-99999", true, It.IsAny<CancellationToken>()))
              .ReturnsAsync(new List<ViolationDto> { newViolation });

          var services = new ServiceCollection();
          services.AddDbContext<AppDbContext>(o =>
              o.UseInMemoryDatabase(Guid.NewGuid().ToString()));
          services.AddSingleton(violationMock.Object);
          services.AddSingleton(emailMock.Object);
          var provider = services.BuildServiceProvider();

          using var setupScope = provider.CreateScope();
          var db = setupScope.ServiceProvider.GetRequiredService<AppDbContext>();
          // Snapshot cũ = rỗng → vi phạm mới sẽ được phát hiện
          db.Subscriptions.Add(new Subscription
          {
              Email = "alert@example.com",
              BienSo = "51A-99999",
              Frequency = "daily",
              LastViolationSnapshot = null
          });
          await db.SaveChangesAsync();

          var scopeFactory = provider.GetRequiredService<IServiceScopeFactory>();
          var job = new ViolationCheckJob(scopeFactory, NullLogger<ViolationCheckJob>.Instance);

          await job.RunCheckAsync(CancellationToken.None);

          emailMock.Verify(
              e => e.SendViolationAlertAsync(
                  "alert@example.com",
                  "51A-99999",
                  It.Is<IReadOnlyList<ViolationItem>>(list => list.Count == 1),
                  It.IsAny<CancellationToken>()),
              Times.Once);
      }
  }
  ```

  Cài Moq nếu chưa có:
  ```bash
  cd backend/PhaNguoiApi.Tests
  dotnet add package Moq --version 4.20.72
  ```

- [ ] **Bước 3: Chạy tests**

  ```bash
  cd backend/PhaNguoiApi.Tests
  dotnet test --filter "FullyQualifiedName~ViolationCheckJobTests" --verbosity normal
  ```

  Expected output:
  ```
  Passed! - Failed: 0, Passed: 2, Skipped: 0, Total: 2
  ```

- [ ] **Bước 4: Commit**

  ```bash
  git add backend/PhaNguoiApi/Modules/Notifications/ViolationCheckJob.cs \
          backend/PhaNguoiApi.Tests/Notifications/ViolationCheckJobTests.cs
  git commit -m "feat(notifications): add background violation check job with 6-hour interval"
  ```

---

## Task 4: Blog API (Admin CRUD)

**Files:**
- Create: `backend/PhaNguoiApi/Infrastructure/Data/Entities/BlogPost.cs`
- Create: `backend/PhaNguoiApi/Infrastructure/Data/Entities/BlogCategory.cs`
- Create: `backend/PhaNguoiApi/Modules/Blog/BlogService.cs`
- Create: `backend/PhaNguoiApi/Modules/Blog/BlogController.cs`
- Create: `backend/PhaNguoiApi.Tests/Blog/BlogServiceTests.cs`

---

- [ ] **Bước 1: Tạo Blog entities**

  Tạo `backend/PhaNguoiApi/Infrastructure/Data/Entities/BlogCategory.cs`:

  ```csharp
  namespace PhaNguoiApi.Infrastructure.Data.Entities;

  public sealed class BlogCategory
  {
      public Guid Id { get; set; } = Guid.NewGuid();
      public string Name { get; set; } = string.Empty;
      public string Slug { get; set; } = string.Empty;
      public ICollection<BlogPost> Posts { get; set; } = new List<BlogPost>();
  }
  ```

  Tạo `backend/PhaNguoiApi/Infrastructure/Data/Entities/BlogPost.cs`:

  ```csharp
  namespace PhaNguoiApi.Infrastructure.Data.Entities;

  public sealed class BlogPost
  {
      public Guid Id { get; set; } = Guid.NewGuid();
      public string Title { get; set; } = string.Empty;
      public string Slug { get; set; } = string.Empty;
      public string Content { get; set; } = string.Empty;
      public string Excerpt { get; set; } = string.Empty;
      public string Status { get; set; } = "draft"; // "draft" | "published"
      public string? MetaTitle { get; set; }
      public string? MetaDescription { get; set; }
      public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
      public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;
      public DateTime? PublishedAt { get; set; }
      public ICollection<BlogCategory> Categories { get; set; } = new List<BlogCategory>();
  }
  ```

  Thêm vào `AppDbContext.cs`:

  ```csharp
  public DbSet<BlogPost> BlogPosts => Set<BlogPost>();
  public DbSet<BlogCategory> BlogCategories => Set<BlogCategory>();

  // Trong OnModelCreating:
  modelBuilder.Entity<BlogPost>(e =>
  {
      e.HasKey(x => x.Id);
      e.HasIndex(x => x.Slug).IsUnique();
      e.Property(x => x.Title).HasMaxLength(300).IsRequired();
      e.Property(x => x.Slug).HasMaxLength(300).IsRequired();
      e.Property(x => x.Status).HasMaxLength(20).HasDefaultValue("draft");
      e.Property(x => x.MetaTitle).HasMaxLength(70);
      e.Property(x => x.MetaDescription).HasMaxLength(160);
      e.HasMany(x => x.Categories).WithMany(c => c.Posts);
  });

  modelBuilder.Entity<BlogCategory>(e =>
  {
      e.HasKey(x => x.Id);
      e.HasIndex(x => x.Slug).IsUnique();
      e.Property(x => x.Name).HasMaxLength(100).IsRequired();
      e.Property(x => x.Slug).HasMaxLength(100).IsRequired();
  });
  ```

  Tạo migration:
  ```bash
  cd backend/PhaNguoiApi
  dotnet ef migrations add AddBlog --output-dir Infrastructure/Data/Migrations
  dotnet ef database update
  ```

- [ ] **Bước 2: Implement BlogService**

  Tạo `backend/PhaNguoiApi/Modules/Blog/BlogService.cs`:

  ```csharp
  using System.Text.RegularExpressions;
  using Microsoft.EntityFrameworkCore;
  using PhaNguoiApi.Infrastructure.Data;
  using PhaNguoiApi.Infrastructure.Data.Entities;

  namespace PhaNguoiApi.Modules.Blog;

  public sealed record BlogPostSummary(
      Guid Id, string Title, string Slug, string Excerpt,
      string Status, DateTime? PublishedAt,
      IReadOnlyList<string> Categories);

  public sealed record BlogPostDetail(
      Guid Id, string Title, string Slug, string Content, string Excerpt,
      string Status, DateTime? PublishedAt,
      string? MetaTitle, string? MetaDescription,
      IReadOnlyList<string> Categories);

  public sealed record PagedResult<T>(IReadOnlyList<T> Items, int Total, int Page, int Limit);

  public sealed record CreateBlogPostRequest(
      string Title, string Content, string Excerpt,
      IReadOnlyList<Guid> CategoryIds,
      string? MetaTitle, string? MetaDescription,
      string Status);

  public interface IBlogService
  {
      Task<PagedResult<BlogPostSummary>> GetPostsAsync(int page, int limit, string? categorySlug, CancellationToken ct);
      Task<BlogPostDetail?> GetPostBySlugAsync(string slug, CancellationToken ct);
      Task<BlogPost> CreatePostAsync(CreateBlogPostRequest req, CancellationToken ct);
      Task<BlogPost?> UpdatePostAsync(Guid id, CreateBlogPostRequest req, CancellationToken ct);
      Task<bool> DeletePostAsync(Guid id, CancellationToken ct);
  }

  public sealed class BlogService : IBlogService
  {
      private readonly AppDbContext _db;

      public BlogService(AppDbContext db) => _db = db;

      /// <summary>Tạo slug từ title: "Hướng dẫn..." → "huong-dan-..."</summary>
      public static string GenerateSlug(string title)
      {
          var slug = title.ToLowerInvariant();

          // Chuyển tiếng Việt có dấu → không dấu (đơn giản)
          slug = slug
              .Replace("à|á|ả|ã|ạ|ă|ắ|ặ|ằ|ẳ|ẵ|â|ấ|ầ|ẩ|ẫ|ậ", "a")
              .Replace("è|é|ẻ|ẽ|ẹ|ê|ế|ề|ể|ễ|ệ", "e")
              .Replace("ì|í|ỉ|ĩ|ị", "i")
              .Replace("ò|ó|ỏ|õ|ọ|ô|ố|ồ|ổ|ỗ|ộ|ơ|ớ|ờ|ở|ỡ|ợ", "o")
              .Replace("ù|ú|ủ|ũ|ụ|ư|ứ|ừ|ử|ữ|ự", "u")
              .Replace("ý|ỳ|ỷ|ỹ|ỵ", "y")
              .Replace("đ", "d");

          slug = Regex.Replace(slug, @"[^a-z0-9\s-]", "");
          slug = Regex.Replace(slug, @"\s+", "-");
          slug = slug.Trim('-');

          return slug;
      }

      private static string UniqueSlug(string baseSlug, IEnumerable<string> existingSlugs)
      {
          var slug = baseSlug;
          var i = 1;
          while (existingSlugs.Contains(slug))
              slug = $"{baseSlug}-{i++}";
          return slug;
      }

      public async Task<PagedResult<BlogPostSummary>> GetPostsAsync(
          int page, int limit, string? categorySlug, CancellationToken ct)
      {
          var query = _db.BlogPosts
              .Include(p => p.Categories)
              .Where(p => p.Status == "published")
              .AsQueryable();

          if (!string.IsNullOrWhiteSpace(categorySlug))
              query = query.Where(p => p.Categories.Any(c => c.Slug == categorySlug));

          var total = await query.CountAsync(ct);
          var items = await query
              .OrderByDescending(p => p.PublishedAt)
              .Skip((page - 1) * limit)
              .Take(limit)
              .Select(p => new BlogPostSummary(
                  p.Id, p.Title, p.Slug, p.Excerpt, p.Status, p.PublishedAt,
                  p.Categories.Select(c => c.Name).ToList()))
              .ToListAsync(ct);

          return new PagedResult<BlogPostSummary>(items, total, page, limit);
      }

      public async Task<BlogPostDetail?> GetPostBySlugAsync(string slug, CancellationToken ct)
      {
          var post = await _db.BlogPosts
              .Include(p => p.Categories)
              .FirstOrDefaultAsync(p => p.Slug == slug && p.Status == "published", ct);

          if (post is null) return null;

          return new BlogPostDetail(
              post.Id, post.Title, post.Slug, post.Content, post.Excerpt,
              post.Status, post.PublishedAt,
              post.MetaTitle, post.MetaDescription,
              post.Categories.Select(c => c.Name).ToList());
      }

      public async Task<BlogPost> CreatePostAsync(CreateBlogPostRequest req, CancellationToken ct)
      {
          var existingSlugs = await _db.BlogPosts.Select(p => p.Slug).ToListAsync(ct);
          var baseSlug = GenerateSlug(req.Title);
          var slug = UniqueSlug(baseSlug, existingSlugs);

          var categories = await _db.BlogCategories
              .Where(c => req.CategoryIds.Contains(c.Id))
              .ToListAsync(ct);

          var post = new BlogPost
          {
              Title = req.Title,
              Slug = slug,
              Content = req.Content,
              Excerpt = req.Excerpt,
              Status = req.Status,
              MetaTitle = req.MetaTitle,
              MetaDescription = req.MetaDescription,
              PublishedAt = req.Status == "published" ? DateTime.UtcNow : null,
              Categories = categories
          };

          _db.BlogPosts.Add(post);
          await _db.SaveChangesAsync(ct);
          return post;
      }

      public async Task<BlogPost?> UpdatePostAsync(Guid id, CreateBlogPostRequest req, CancellationToken ct)
      {
          var post = await _db.BlogPosts
              .Include(p => p.Categories)
              .FirstOrDefaultAsync(p => p.Id == id, ct);

          if (post is null) return null;

          post.Title = req.Title;
          post.Content = req.Content;
          post.Excerpt = req.Excerpt;
          post.MetaTitle = req.MetaTitle;
          post.MetaDescription = req.MetaDescription;
          post.UpdatedAt = DateTime.UtcNow;

          if (req.Status == "published" && post.Status != "published")
              post.PublishedAt = DateTime.UtcNow;
          post.Status = req.Status;

          var categories = await _db.BlogCategories
              .Where(c => req.CategoryIds.Contains(c.Id))
              .ToListAsync(ct);
          post.Categories = categories;

          await _db.SaveChangesAsync(ct);
          return post;
      }

      public async Task<bool> DeletePostAsync(Guid id, CancellationToken ct)
      {
          var post = await _db.BlogPosts.FindAsync([id], ct);
          if (post is null) return false;
          _db.BlogPosts.Remove(post);
          await _db.SaveChangesAsync(ct);
          return true;
      }
  }
  ```

- [ ] **Bước 3: Viết unit tests BlogService**

  Tạo `backend/PhaNguoiApi.Tests/Blog/BlogServiceTests.cs`:

  ```csharp
  using Microsoft.EntityFrameworkCore;
  using PhaNguoiApi.Infrastructure.Data;
  using PhaNguoiApi.Infrastructure.Data.Entities;
  using PhaNguoiApi.Modules.Blog;
  using Xunit;

  namespace PhaNguoiApi.Tests.Blog;

  public class BlogServiceTests
  {
      private static AppDbContext CreateDb() => new(
          new DbContextOptionsBuilder<AppDbContext>()
              .UseInMemoryDatabase(Guid.NewGuid().ToString())
              .Options);

      [Theory]
      [InlineData("Hướng dẫn tra cứu phạt nguội", "huong-dan-tra-cuu-phat-nguoi")]
      [InlineData("10 lưu ý khi lái xe đường trường", "10-luu-y-khi-lai-xe-duong-truong")]
      [InlineData("Simple English Title", "simple-english-title")]
      public void GenerateSlug_ConvertsCorrectly(string input, string expected)
      {
          var result = BlogService.GenerateSlug(input);
          Assert.Equal(expected, result);
      }

      [Fact]
      public async Task CreatePostAsync_PublishedPost_SetsPublishedAt()
      {
          await using var db = CreateDb();
          var sut = new BlogService(db);

          var req = new CreateBlogPostRequest(
              Title: "Test Post",
              Content: "<p>Content</p>",
              Excerpt: "Short excerpt",
              CategoryIds: new List<Guid>(),
              MetaTitle: "Test | SEO",
              MetaDescription: "Test description for SEO.",
              Status: "published");

          var post = await sut.CreatePostAsync(req, CancellationToken.None);

          Assert.NotNull(post.PublishedAt);
          Assert.Equal("test-post", post.Slug);
      }

      [Fact]
      public async Task CreatePostAsync_DuplicateTitle_GeneratesUniqueSlug()
      {
          await using var db = CreateDb();
          var sut = new BlogService(db);

          var req = new CreateBlogPostRequest("My Post", "<p>A</p>", "Excerpt", new List<Guid>(), null, null, "draft");
          await sut.CreatePostAsync(req, CancellationToken.None);
          var post2 = await sut.CreatePostAsync(req, CancellationToken.None);

          Assert.Equal("my-post-1", post2.Slug);
      }

      [Fact]
      public async Task GetPostsAsync_OnlyReturnsPublished()
      {
          await using var db = CreateDb();
          var sut = new BlogService(db);

          var req = new CreateBlogPostRequest("Published", "<p>A</p>", "E", new List<Guid>(), null, null, "published");
          var draftReq = new CreateBlogPostRequest("Draft", "<p>B</p>", "E", new List<Guid>(), null, null, "draft");
          await sut.CreatePostAsync(req, CancellationToken.None);
          await sut.CreatePostAsync(draftReq, CancellationToken.None);

          var result = await sut.GetPostsAsync(1, 10, null, CancellationToken.None);

          Assert.Equal(1, result.Total);
          Assert.Single(result.Items);
          Assert.Equal("Published", result.Items[0].Title);
      }

      [Fact]
      public async Task DeletePostAsync_ExistingPost_ReturnsTrue()
      {
          await using var db = CreateDb();
          var sut = new BlogService(db);

          var req = new CreateBlogPostRequest("Delete Me", "<p>A</p>", "E", new List<Guid>(), null, null, "draft");
          var post = await sut.CreatePostAsync(req, CancellationToken.None);

          var result = await sut.DeletePostAsync(post.Id, CancellationToken.None);

          Assert.True(result);
          Assert.Equal(0, await db.BlogPosts.CountAsync());
      }
  }
  ```

- [ ] **Bước 4: Implement BlogController**

  Tạo `backend/PhaNguoiApi/Modules/Blog/BlogController.cs`:

  ```csharp
  using Microsoft.AspNetCore.Authorization;
  using Microsoft.AspNetCore.Mvc;

  namespace PhaNguoiApi.Modules.Blog;

  [ApiController]
  [Route("api/blog")]
  public sealed class BlogController : ControllerBase
  {
      private readonly IBlogService _service;

      public BlogController(IBlogService service) => _service = service;

      [HttpGet("posts")]
      [ProducesResponseType(typeof(PagedResult<BlogPostSummary>), 200)]
      public async Task<IActionResult> GetPosts(
          [FromQuery] int page = 1,
          [FromQuery] int limit = 10,
          [FromQuery] string? category = null,
          CancellationToken ct = default)
      {
          var result = await _service.GetPostsAsync(page, limit, category, ct);
          return Ok(result);
      }

      [HttpGet("posts/{slug}")]
      [ProducesResponseType(typeof(BlogPostDetail), 200)]
      [ProducesResponseType(404)]
      public async Task<IActionResult> GetPost(string slug, CancellationToken ct)
      {
          var post = await _service.GetPostBySlugAsync(slug, ct);
          return post is null ? NotFound() : Ok(post);
      }

      [HttpPost("posts")]
      [Authorize(Roles = "Admin")]
      [ProducesResponseType(201)]
      public async Task<IActionResult> CreatePost(
          [FromBody] CreateBlogPostRequest req,
          CancellationToken ct)
      {
          var post = await _service.CreatePostAsync(req, ct);
          return CreatedAtAction(nameof(GetPost), new { slug = post.Slug }, new { post.Id, post.Slug });
      }

      [HttpPut("posts/{id:guid}")]
      [Authorize(Roles = "Admin")]
      [ProducesResponseType(200)]
      [ProducesResponseType(404)]
      public async Task<IActionResult> UpdatePost(
          Guid id,
          [FromBody] CreateBlogPostRequest req,
          CancellationToken ct)
      {
          var post = await _service.UpdatePostAsync(id, req, ct);
          return post is null ? NotFound() : Ok(new { post.Id, post.Slug, post.Status });
      }

      [HttpDelete("posts/{id:guid}")]
      [Authorize(Roles = "Admin")]
      [ProducesResponseType(204)]
      [ProducesResponseType(404)]
      public async Task<IActionResult> DeletePost(Guid id, CancellationToken ct)
      {
          var ok = await _service.DeletePostAsync(id, ct);
          return ok ? NoContent() : NotFound();
      }
  }
  ```

  Đăng ký trong `Program.cs`:
  ```csharp
  builder.Services.AddScoped<IBlogService, BlogService>();
  ```

- [ ] **Bước 5: Chạy tests**

  ```bash
  cd backend/PhaNguoiApi.Tests
  dotnet test --filter "FullyQualifiedName~BlogServiceTests" --verbosity normal
  ```

  Expected output:
  ```
  Passed! - Failed: 0, Passed: 7, Skipped: 0, Total: 7
  ```

- [ ] **Bước 6: Commit**

  ```bash
  git add backend/PhaNguoiApi/Infrastructure/Data/Entities/BlogPost.cs \
          backend/PhaNguoiApi/Infrastructure/Data/Entities/BlogCategory.cs \
          backend/PhaNguoiApi/Modules/Blog/ \
          backend/PhaNguoiApi.Tests/Blog/BlogServiceTests.cs
  git commit -m "feat(blog): add blog post CRUD API with slug generation and pagination"
  ```

---

## Task 5: Frontend - Blog Pages (SSG)

**Files:**
- Create: `frontend/src/app/blog/page.tsx`
- Create: `frontend/src/app/blog/[slug]/page.tsx`
- Create: `frontend/src/components/blog/BlogCard.tsx`
- Create: `frontend/src/components/blog/BlogSidebar.tsx`
- Create: `frontend/src/app/sitemap.ts`

---

- [ ] **Bước 1: Viết BlogCard component**

  Tạo `frontend/src/components/blog/BlogCard.tsx`:

  ```tsx
  import Link from 'next/link';

  interface BlogCardProps {
    title: string;
    slug: string;
    excerpt: string;
    publishedAt: string | null;
    categories: string[];
  }

  export function BlogCard({ title, slug, excerpt, publishedAt, categories }: BlogCardProps) {
    return (
      <article className="rounded-lg border bg-white p-6 shadow-sm transition hover:shadow-md">
        {categories.length > 0 && (
          <div className="mb-2 flex flex-wrap gap-2">
            {categories.map((cat) => (
              <span
                key={cat}
                className="rounded-full bg-blue-100 px-2 py-0.5 text-xs font-medium text-blue-700"
              >
                {cat}
              </span>
            ))}
          </div>
        )}

        <h2 className="mb-2 text-xl font-bold leading-snug">
          <Link href={`/blog/${slug}`} className="hover:text-blue-600">
            {title}
          </Link>
        </h2>

        <p className="text-muted-foreground mb-4 line-clamp-3 text-sm">{excerpt}</p>

        <div className="flex items-center justify-between">
          {publishedAt && (
            <time
              dateTime={publishedAt}
              className="text-muted-foreground text-xs"
            >
              {new Date(publishedAt).toLocaleDateString('vi-VN', {
                day: '2-digit',
                month: '2-digit',
                year: 'numeric',
              })}
            </time>
          )}
          <Link
            href={`/blog/${slug}`}
            className="text-sm font-medium text-blue-600 hover:underline"
          >
            Đọc tiếp →
          </Link>
        </div>
      </article>
    );
  }
  ```

- [ ] **Bước 2: Viết BlogSidebar component**

  Tạo `frontend/src/components/blog/BlogSidebar.tsx`:

  ```tsx
  import Link from 'next/link';

  interface RecentPost {
    title: string;
    slug: string;
    publishedAt: string | null;
  }

  interface BlogSidebarProps {
    recentPosts: RecentPost[];
  }

  export function BlogSidebar({ recentPosts }: BlogSidebarProps) {
    return (
      <aside className="space-y-6">
        {/* Search box */}
        <div className="rounded-lg border bg-white p-4 shadow-sm">
          <h3 className="mb-3 font-semibold">Tìm kiếm</h3>
          <form action="/blog" method="GET">
            <input
              type="search"
              name="q"
              placeholder="Tìm bài viết..."
              className="w-full rounded-md border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </form>
        </div>

        {/* Bài viết gần đây */}
        {recentPosts.length > 0 && (
          <div className="rounded-lg border bg-white p-4 shadow-sm">
            <h3 className="mb-3 font-semibold">Bài viết mới nhất</h3>
            <ul className="space-y-3">
              {recentPosts.map((post) => (
                <li key={post.slug}>
                  <Link
                    href={`/blog/${post.slug}`}
                    className="text-sm hover:text-blue-600 hover:underline"
                  >
                    {post.title}
                  </Link>
                  {post.publishedAt && (
                    <p className="text-muted-foreground mt-0.5 text-xs">
                      {new Date(post.publishedAt).toLocaleDateString('vi-VN')}
                    </p>
                  )}
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Ad banner placeholder */}
        <div className="flex h-[250px] items-center justify-center rounded-lg border bg-gray-50 text-sm text-gray-400">
          Advertisement
        </div>
      </aside>
    );
  }
  ```

- [ ] **Bước 3: Viết blog listing page**

  Tạo `frontend/src/app/blog/page.tsx`:

  ```tsx
  import { Metadata } from 'next';
  import { BlogCard } from '@/components/blog/BlogCard';
  import { BlogSidebar } from '@/components/blog/BlogSidebar';

  const API = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:5000';

  interface BlogPost {
    id: string;
    title: string;
    slug: string;
    excerpt: string;
    publishedAt: string | null;
    categories: string[];
  }

  interface PagedResult {
    items: BlogPost[];
    total: number;
    page: number;
    limit: number;
  }

  export const metadata: Metadata = {
    title: 'Blog | Tra cứu phạt nguội',
    description: 'Bài viết về luật giao thông, hướng dẫn tra cứu phạt nguội và tin tức mới nhất.',
    openGraph: {
      title: 'Blog | Tra cứu phạt nguội',
      description: 'Bài viết hữu ích về luật giao thông và phạt nguội.',
    },
  };

  interface SearchParams {
    page?: string;
    category?: string;
  }

  export default async function BlogPage({
    searchParams,
  }: {
    searchParams: SearchParams;
  }) {
    const page = Number(searchParams.page ?? '1');
    const category = searchParams.category;

    const params = new URLSearchParams({ page: String(page), limit: '9' });
    if (category) params.set('category', category);

    const res = await fetch(`${API}/api/blog/posts?${params}`, {
      next: { revalidate: 300 }, // ISR mỗi 5 phút
    });

    const data: PagedResult = res.ok
      ? await res.json()
      : { items: [], total: 0, page: 1, limit: 9 };

    const totalPages = Math.ceil(data.total / data.limit);

    return (
      <main className="container mx-auto max-w-6xl px-4 py-10">
        <h1 className="mb-8 text-3xl font-bold">Blog</h1>

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
          {/* Posts grid */}
          <div className="lg:col-span-2">
            {data.items.length === 0 ? (
              <p className="text-muted-foreground">Chưa có bài viết nào.</p>
            ) : (
              <div className="grid gap-6 sm:grid-cols-2">
                {data.items.map((post) => (
                  <BlogCard
                    key={post.id}
                    title={post.title}
                    slug={post.slug}
                    excerpt={post.excerpt}
                    publishedAt={post.publishedAt}
                    categories={post.categories}
                  />
                ))}
              </div>
            )}

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="mt-8 flex justify-center gap-2">
                {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
                  <a
                    key={p}
                    href={`/blog?page=${p}${category ? `&category=${category}` : ''}`}
                    className={`rounded-md px-3 py-2 text-sm ${
                      p === page
                        ? 'bg-blue-600 text-white'
                        : 'border hover:bg-gray-50'
                    }`}
                  >
                    {p}
                  </a>
                ))}
              </div>
            )}
          </div>

          {/* Sidebar */}
          <BlogSidebar recentPosts={data.items.slice(0, 5)} />
        </div>
      </main>
    );
  }
  ```

- [ ] **Bước 4: Viết blog detail page (SSG)**

  Tạo `frontend/src/app/blog/[slug]/page.tsx`:

  ```tsx
  import { Metadata } from 'next';
  import { notFound } from 'next/navigation';
  import { BlogSidebar } from '@/components/blog/BlogSidebar';

  const API = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:5000';

  interface BlogPostDetail {
    id: string;
    title: string;
    slug: string;
    content: string;
    excerpt: string;
    publishedAt: string | null;
    metaTitle: string | null;
    metaDescription: string | null;
    categories: string[];
  }

  async function getPost(slug: string): Promise<BlogPostDetail | null> {
    const res = await fetch(`${API}/api/blog/posts/${slug}`, {
      next: { revalidate: 3600 }, // cache 1 giờ
    });
    if (!res.ok) return null;
    return res.json();
  }

  export async function generateStaticParams() {
    const res = await fetch(`${API}/api/blog/posts?page=1&limit=50`);
    if (!res.ok) return [];
    const data = await res.json();
    return (data.items as { slug: string }[]).map((p) => ({ slug: p.slug }));
  }

  export async function generateMetadata({
    params,
  }: {
    params: { slug: string };
  }): Promise<Metadata> {
    const post = await getPost(params.slug);
    if (!post) return { title: 'Không tìm thấy bài viết' };

    return {
      title: post.metaTitle ?? `${post.title} | Tra cứu phạt nguội`,
      description: post.metaDescription ?? post.excerpt,
      openGraph: {
        title: post.metaTitle ?? post.title,
        description: post.metaDescription ?? post.excerpt,
        type: 'article',
        publishedTime: post.publishedAt ?? undefined,
      },
    };
  }

  export default async function BlogDetailPage({
    params,
  }: {
    params: { slug: string };
  }) {
    const post = await getPost(params.slug);
    if (!post) notFound();

    // JSON-LD Article schema
    const jsonLd = {
      '@context': 'https://schema.org',
      '@type': 'Article',
      headline: post.title,
      description: post.excerpt,
      datePublished: post.publishedAt,
      publisher: {
        '@type': 'Organization',
        name: 'Tra cứu phạt nguội',
      },
    };

    return (
      <>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />

        <main className="container mx-auto max-w-6xl px-4 py-10">
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
            <article className="lg:col-span-2">
              {post.categories.length > 0 && (
                <div className="mb-3 flex gap-2">
                  {post.categories.map((c) => (
                    <span
                      key={c}
                      className="rounded-full bg-blue-100 px-2 py-0.5 text-xs font-medium text-blue-700"
                    >
                      {c}
                    </span>
                  ))}
                </div>
              )}

              <h1 className="mb-4 text-3xl font-bold leading-tight">{post.title}</h1>

              {post.publishedAt && (
                <time
                  dateTime={post.publishedAt}
                  className="text-muted-foreground mb-6 block text-sm"
                >
                  Đăng ngày{' '}
                  {new Date(post.publishedAt).toLocaleDateString('vi-VN', {
                    day: '2-digit',
                    month: '2-digit',
                    year: 'numeric',
                  })}
                </time>
              )}

              <div
                className="prose prose-lg max-w-none"
                dangerouslySetInnerHTML={{ __html: post.content }}
              />
            </article>

            <BlogSidebar recentPosts={[]} />
          </div>
        </main>
      </>
    );
  }
  ```

- [ ] **Bước 5: Viết dynamic sitemap**

  Tạo `frontend/src/app/sitemap.ts`:

  ```typescript
  import { MetadataRoute } from 'next';

  const BASE_URL = process.env.NEXT_PUBLIC_BASE_URL ?? 'https://tracuuphatnguoi.vn';
  const API = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:5000';

  export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
    // Static pages
    const staticPages: MetadataRoute.Sitemap = [
      { url: BASE_URL, lastModified: new Date(), changeFrequency: 'daily', priority: 1 },
      { url: `${BASE_URL}/tra-cuu`, lastModified: new Date(), changeFrequency: 'weekly', priority: 0.9 },
      { url: `${BASE_URL}/blog`, lastModified: new Date(), changeFrequency: 'daily', priority: 0.8 },
      { url: `${BASE_URL}/dang-ky-thong-bao`, lastModified: new Date(), changeFrequency: 'monthly', priority: 0.7 },
    ];

    // Dynamic blog posts
    let blogPages: MetadataRoute.Sitemap = [];
    try {
      const res = await fetch(`${API}/api/blog/posts?page=1&limit=100`);
      if (res.ok) {
        const data = await res.json();
        blogPages = (data.items as { slug: string; publishedAt: string | null }[]).map((post) => ({
          url: `${BASE_URL}/blog/${post.slug}`,
          lastModified: post.publishedAt ? new Date(post.publishedAt) : new Date(),
          changeFrequency: 'weekly' as const,
          priority: 0.6,
        }));
      }
    } catch {
      // Nếu API không available lúc build, bỏ qua blog posts
    }

    return [...staticPages, ...blogPages];
  }
  ```

- [ ] **Bước 6: Build kiểm tra**

  ```bash
  cd frontend
  npm run build
  ```

  Expected output:
  ```
  Route (app)                                Size     First Load JS
  ├ ○ /blog                                  ...
  ├ ● /blog/[slug]                           ...
  ├ ○ /sitemap.xml                           0 B             0 B
  ✓ Compiled successfully
  ```

- [ ] **Bước 7: Commit**

  ```bash
  git add frontend/src/app/blog/ \
          frontend/src/components/blog/ \
          frontend/src/app/sitemap.ts
  git commit -m "feat(blog): add blog listing, detail SSG pages with JSON-LD and dynamic sitemap"
  ```

---

## Task 6: Admin Blog Management UI

**Files:**
- Create: `frontend/src/app/admin/blog/page.tsx`
- Create: `frontend/src/app/admin/blog/new/page.tsx`
- Create: `frontend/src/app/admin/blog/[id]/edit/page.tsx`
- Create: `frontend/src/components/admin/RichTextEditor.tsx`
- Create: `frontend/src/app/admin/layout.tsx`

---

- [ ] **Bước 1: Cài TipTap**

  ```bash
  cd frontend
  npm install @tiptap/react @tiptap/starter-kit @tiptap/extension-placeholder
  ```

  Expected output:
  ```
  added 12 packages, found 0 vulnerabilities
  ```

- [ ] **Bước 2: Viết RichTextEditor component**

  Tạo `frontend/src/components/admin/RichTextEditor.tsx`:

  ```tsx
  'use client';

  import Placeholder from '@tiptap/extension-placeholder';
  import { EditorContent, useEditor } from '@tiptap/react';
  import StarterKit from '@tiptap/starter-kit';
  import { useEffect } from 'react';

  interface RichTextEditorProps {
    value: string;
    onChange: (html: string) => void;
    placeholder?: string;
  }

  export function RichTextEditor({ value, onChange, placeholder }: RichTextEditorProps) {
    const editor = useEditor({
      extensions: [
        StarterKit,
        Placeholder.configure({ placeholder: placeholder ?? 'Nhập nội dung bài viết...' }),
      ],
      content: value,
      onUpdate({ editor }) {
        onChange(editor.getHTML());
      },
    });

    // Sync value khi prop thay đổi từ bên ngoài
    useEffect(() => {
      if (editor && value !== editor.getHTML()) {
        editor.commands.setContent(value, false);
      }
    }, [editor, value]);

    return (
      <div className="min-h-[300px] rounded-md border focus-within:ring-2 focus-within:ring-blue-500">
        {/* Toolbar */}
        <div className="flex flex-wrap gap-1 border-b bg-gray-50 p-2">
          {[
            { label: 'B', action: () => editor?.chain().focus().toggleBold().run(), isActive: editor?.isActive('bold') },
            { label: 'I', action: () => editor?.chain().focus().toggleItalic().run(), isActive: editor?.isActive('italic') },
            { label: 'H2', action: () => editor?.chain().focus().toggleHeading({ level: 2 }).run(), isActive: editor?.isActive('heading', { level: 2 }) },
            { label: 'H3', action: () => editor?.chain().focus().toggleHeading({ level: 3 }).run(), isActive: editor?.isActive('heading', { level: 3 }) },
            { label: 'UL', action: () => editor?.chain().focus().toggleBulletList().run(), isActive: editor?.isActive('bulletList') },
            { label: 'OL', action: () => editor?.chain().focus().toggleOrderedList().run(), isActive: editor?.isActive('orderedList') },
            { label: '↩', action: () => editor?.chain().focus().setHardBreak().run(), isActive: false },
          ].map(({ label, action, isActive }) => (
            <button
              key={label}
              type="button"
              onClick={action}
              className={`min-w-[32px] rounded px-2 py-1 text-sm font-medium ${
                isActive ? 'bg-blue-600 text-white' : 'hover:bg-gray-200'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <EditorContent
          editor={editor}
          className="prose max-w-none p-4 focus:outline-none [&_.tiptap]:min-h-[250px] [&_.tiptap]:outline-none"
        />
      </div>
    );
  }
  ```

- [ ] **Bước 3: Viết Admin layout với role guard**

  Tạo `frontend/src/app/admin/layout.tsx`:

  ```tsx
  import { cookies } from 'next/headers';
  import { redirect } from 'next/navigation';
  import Link from 'next/link';

  async function getAdminUser() {
    const cookieStore = await cookies();
    const token = cookieStore.get('access_token')?.value;
    if (!token) return null;

    // Decode JWT payload (không cần verify ở đây — middleware + server đã handle)
    try {
      const payload = JSON.parse(
        Buffer.from(token.split('.')[1], 'base64url').toString()
      );
      return payload.role === 'Admin' ? payload : null;
    } catch {
      return null;
    }
  }

  export default async function AdminLayout({
    children,
  }: {
    children: React.ReactNode;
  }) {
    const user = await getAdminUser();
    if (!user) redirect('/dang-nhap?callbackUrl=/admin/blog');

    return (
      <div className="flex min-h-screen">
        {/* Sidebar */}
        <aside className="w-56 border-r bg-gray-900 text-white">
          <div className="p-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-gray-400">Admin Panel</p>
          </div>
          <nav className="mt-4 space-y-1 px-2">
            <Link
              href="/admin/blog"
              className="block rounded-md px-3 py-2 text-sm hover:bg-gray-800"
            >
              Bài viết
            </Link>
            <Link
              href="/admin/blog/new"
              className="block rounded-md px-3 py-2 text-sm hover:bg-gray-800"
            >
              + Tạo bài mới
            </Link>
          </nav>
        </aside>

        {/* Content */}
        <main className="flex-1 bg-gray-50 p-8">{children}</main>
      </div>
    );
  }
  ```

- [ ] **Bước 4: Viết trang danh sách bài viết admin**

  Tạo `frontend/src/app/admin/blog/page.tsx`:

  ```tsx
  import Link from 'next/link';
  import { cookies } from 'next/headers';

  const API = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:5000';

  interface BlogPost {
    id: string;
    title: string;
    slug: string;
    status: string;
    publishedAt: string | null;
  }

  async function getPosts(token: string) {
    const res = await fetch(`${API}/api/blog/posts?page=1&limit=50`, {
      headers: { Authorization: `Bearer ${token}` },
      cache: 'no-store',
    });
    if (!res.ok) return [];
    const data = await res.json();
    return data.items as BlogPost[];
  }

  export default async function AdminBlogPage() {
    const cookieStore = await cookies();
    const token = cookieStore.get('access_token')?.value ?? '';
    const posts = await getPosts(token);

    return (
      <div>
        <div className="mb-6 flex items-center justify-between">
          <h1 className="text-2xl font-bold">Quản lý bài viết</h1>
          <Link
            href="/admin/blog/new"
            className="rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
          >
            + Tạo bài mới
          </Link>
        </div>

        <div className="rounded-lg border bg-white shadow-sm">
          <table className="w-full text-sm">
            <thead className="border-b bg-gray-50">
              <tr>
                <th className="px-4 py-3 text-left font-medium">Tiêu đề</th>
                <th className="px-4 py-3 text-left font-medium">Trạng thái</th>
                <th className="px-4 py-3 text-left font-medium">Ngày đăng</th>
                <th className="px-4 py-3 text-left font-medium">Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {posts.map((post) => (
                <tr key={post.id} className="border-b last:border-0">
                  <td className="px-4 py-3 font-medium">{post.title}</td>
                  <td className="px-4 py-3">
                    <span
                      className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                        post.status === 'published'
                          ? 'bg-green-100 text-green-700'
                          : 'bg-yellow-100 text-yellow-700'
                      }`}
                    >
                      {post.status === 'published' ? 'Đã đăng' : 'Bản nháp'}
                    </span>
                  </td>
                  <td className="text-muted-foreground px-4 py-3">
                    {post.publishedAt
                      ? new Date(post.publishedAt).toLocaleDateString('vi-VN')
                      : '—'}
                  </td>
                  <td className="px-4 py-3">
                    <Link
                      href={`/admin/blog/${post.id}/edit`}
                      className="text-blue-600 hover:underline"
                    >
                      Sửa
                    </Link>
                  </td>
                </tr>
              ))}
              {posts.length === 0 && (
                <tr>
                  <td colSpan={4} className="text-muted-foreground py-8 text-center">
                    Chưa có bài viết nào.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    );
  }
  ```

- [ ] **Bước 5: Viết form tạo/sửa bài viết (shared component)**

  Tạo `frontend/src/components/admin/BlogPostForm.tsx`:

  ```tsx
  'use client';

  import { zodResolver } from '@hookform/resolvers/zod';
  import { useRouter } from 'next/navigation';
  import { useState } from 'react';
  import { useForm } from 'react-hook-form';
  import { z } from 'zod';
  import { Button } from '@/components/ui/button';
  import {
    Form,
    FormControl,
    FormField,
    FormItem,
    FormLabel,
    FormMessage,
  } from '@/components/ui/form';
  import { Input } from '@/components/ui/input';
  import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
  } from '@/components/ui/select';
  import { Textarea } from '@/components/ui/textarea';
  import { RichTextEditor } from './RichTextEditor';

  const schema = z.object({
    title: z.string().min(5, 'Tiêu đề phải có ít nhất 5 ký tự').max(300),
    content: z.string().min(10, 'Nội dung không được để trống'),
    excerpt: z.string().min(10, 'Mô tả ngắn phải có ít nhất 10 ký tự').max(500),
    metaTitle: z.string().max(70).optional(),
    metaDescription: z.string().max(160).optional(),
    status: z.enum(['draft', 'published']),
  });

  type FormValues = z.infer<typeof schema>;

  interface BlogPostFormProps {
    defaultValues?: Partial<FormValues>;
    postId?: string;
    mode: 'create' | 'edit';
  }

  const API = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:5000';

  export function BlogPostForm({ defaultValues, postId, mode }: BlogPostFormProps) {
    const router = useRouter();
    const [serverError, setServerError] = useState<string | null>(null);

    const form = useForm<FormValues>({
      resolver: zodResolver(schema),
      defaultValues: {
        title: '',
        content: '',
        excerpt: '',
        metaTitle: '',
        metaDescription: '',
        status: 'draft',
        ...defaultValues,
      },
    });

    async function onSubmit(values: FormValues) {
      setServerError(null);
      const url =
        mode === 'create'
          ? `${API}/api/blog/posts`
          : `${API}/api/blog/posts/${postId}`;
      const method = mode === 'create' ? 'POST' : 'PUT';

      // Lấy token từ cookie qua proxy route
      const tokenRes = await fetch('/api/auth/token');
      const { token } = await tokenRes.json();

      const res = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ ...values, categoryIds: [] }),
      });

      if (!res.ok) {
        setServerError('Lưu bài viết thất bại. Vui lòng thử lại.');
        return;
      }

      router.push('/admin/blog');
      router.refresh();
    }

    return (
      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
          <FormField
            control={form.control}
            name="title"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Tiêu đề bài viết</FormLabel>
                <FormControl>
                  <Input placeholder="Nhập tiêu đề..." {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="excerpt"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Mô tả ngắn (hiển thị ở trang danh sách)</FormLabel>
                <FormControl>
                  <Textarea placeholder="Tóm tắt ngắn gọn nội dung bài viết..." rows={3} {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="content"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Nội dung</FormLabel>
                <FormControl>
                  <RichTextEditor value={field.value} onChange={field.onChange} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <div className="grid grid-cols-2 gap-4">
            <FormField
              control={form.control}
              name="metaTitle"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Meta Title (SEO, tối đa 70 ký tự)</FormLabel>
                  <FormControl>
                    <Input placeholder="Tiêu đề hiển thị trên Google..." {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="status"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Trạng thái</FormLabel>
                  <Select onValueChange={field.onChange} defaultValue={field.value}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="draft">Bản nháp</SelectItem>
                      <SelectItem value="published">Xuất bản ngay</SelectItem>
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>

          <FormField
            control={form.control}
            name="metaDescription"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Meta Description (SEO, tối đa 160 ký tự)</FormLabel>
                <FormControl>
                  <Textarea placeholder="Mô tả hiển thị trên kết quả tìm kiếm..." rows={2} {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          {serverError && <p className="text-destructive text-sm">{serverError}</p>}

          <div className="flex gap-3">
            <Button type="submit" disabled={form.formState.isSubmitting}>
              {form.formState.isSubmitting
                ? 'Đang lưu...'
                : mode === 'create'
                ? 'Tạo bài viết'
                : 'Lưu thay đổi'}
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => router.push('/admin/blog')}
            >
              Huỷ
            </Button>
          </div>
        </form>
      </Form>
    );
  }
  ```

- [ ] **Bước 6: Viết page tạo và sửa bài viết**

  Tạo `frontend/src/app/admin/blog/new/page.tsx`:

  ```tsx
  import { BlogPostForm } from '@/components/admin/BlogPostForm';

  export default function NewBlogPostPage() {
    return (
      <div>
        <h1 className="mb-6 text-2xl font-bold">Tạo bài viết mới</h1>
        <div className="rounded-lg border bg-white p-6 shadow-sm">
          <BlogPostForm mode="create" />
        </div>
      </div>
    );
  }
  ```

  Tạo `frontend/src/app/admin/blog/[id]/edit/page.tsx`:

  ```tsx
  import { cookies } from 'next/headers';
  import { notFound } from 'next/navigation';
  import { BlogPostForm } from '@/components/admin/BlogPostForm';

  const API = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:5000';

  async function getPostById(id: string, token: string) {
    // Gọi API admin lấy post theo ID
    const res = await fetch(`${API}/api/blog/posts/by-id/${id}`, {
      headers: { Authorization: `Bearer ${token}` },
      cache: 'no-store',
    });
    if (!res.ok) return null;
    return res.json();
  }

  export default async function EditBlogPostPage({ params }: { params: { id: string } }) {
    const cookieStore = await cookies();
    const token = cookieStore.get('access_token')?.value ?? '';

    const post = await getPostById(params.id, token);
    if (!post) notFound();

    return (
      <div>
        <h1 className="mb-6 text-2xl font-bold">Sửa bài viết</h1>
        <div className="rounded-lg border bg-white p-6 shadow-sm">
          <BlogPostForm
            mode="edit"
            postId={params.id}
            defaultValues={{
              title: post.title,
              content: post.content,
              excerpt: post.excerpt,
              metaTitle: post.metaTitle ?? '',
              metaDescription: post.metaDescription ?? '',
              status: post.status,
            }}
          />
        </div>
      </div>
    );
  }
  ```

- [ ] **Bước 7: Build kiểm tra**

  ```bash
  cd frontend
  npm run build
  ```

  Expected output:
  ```
  Route (app)                                Size     First Load JS
  ├ ○ /admin/blog                            ...
  ├ ○ /admin/blog/new                        ...
  ├ ○ /admin/blog/[id]/edit                  ...
  ✓ Compiled successfully
  ```

- [ ] **Bước 8: Test end-to-end**

  ```bash
  # 1. Chạy backend
  cd backend/PhaNguoiApi && dotnet run &

  # 2. Chạy frontend
  cd frontend && npm run dev &

  # 3. Đăng nhập admin (tài khoản có role=Admin)
  curl -s -X POST http://localhost:5000/api/auth/login \
    -H "Content-Type: application/json" \
    -d '{"email":"admin@example.com","password":"Admin123!"}' | jq '.accessToken'

  # 4. Tạo bài viết
  TOKEN="<access_token_from_above>"
  curl -s -X POST http://localhost:5000/api/blog/posts \
    -H "Content-Type: application/json" \
    -H "Authorization: Bearer $TOKEN" \
    -d '{"title":"Bài test đầu tiên","content":"<p>Nội dung</p>","excerpt":"Mô tả ngắn","categoryIds":[],"status":"published"}' | jq .

  # 5. Kiểm tra bài viết trên blog
  curl -s http://localhost:5000/api/blog/posts | jq '.items[0].title'
  # Expected: "Bài test đầu tiên"
  ```

- [ ] **Bước 9: Commit**

  ```bash
  git add frontend/src/app/admin/ \
          frontend/src/components/admin/
  git commit -m "feat(admin): add blog management UI with TipTap rich text editor and role guard"
  ```
