# Backend Source Base Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Tạo source base hoàn chỉnh cho .NET 10 Clean Architecture backend (TrafficVioCheck), bao gồm cấu trúc project, tất cả domain entities, CQRS setup, infrastructure stubs, và một feature end-to-end hoạt động được (GET /api/tracuu).

**Architecture:** Clean Architecture 4 layers — Domain, Application, Infrastructure, WebApi. ApplicationUser extends IdentityUser<Guid> nằm trong Infrastructure. CQRS qua MediatR. Object mapping qua Mapster. Validation pipeline qua FluentValidation + MediatR behaviors.

**Tech Stack:** .NET 10, ASP.NET Core Web API (controller-based), EF Core 10, Npgsql, StackExchange.Redis, MediatR 12, FluentValidation 11, Mapster 7, ASP.NET Core Identity, JWT Bearer, Serilog, Scalar, xUnit, Moq, FluentAssertions

**Working directory:** `D:\WorkPersonal\Projects\Wed-phat-nguoi\be`

---

## File Map

| File | Trách nhiệm |
|------|-------------|
| `TrafficVioCheck.sln` | Solution root |
| `src/TrafficVioCheck.Domain/Entities/*.cs` | Domain entities (Subscription, UserPlate, ViolationCache, SearchHistory, BlogPost, BlogCategory, AffiliateClick, AnalyticsEvent) |
| `src/TrafficVioCheck.Domain/Enums/*.cs` | UserRole, BlogStatus, SubscriptionChannel, SearchSource |
| `src/TrafficVioCheck.Domain/Exceptions/*.cs` | DomainException, NotFoundException |
| `src/TrafficVioCheck.Domain/Interfaces/*.cs` | IViolationProvider, IEmailService, ICacheService |
| `src/TrafficVioCheck.Application/DependencyInjection.cs` | Đăng ký MediatR, FluentValidation, Mapster vào DI |
| `src/TrafficVioCheck.Application/Common/Models/ApiResponse.cs` | Response envelope chung |
| `src/TrafficVioCheck.Application/Common/Models/PagedResult.cs` | Pagination wrapper |
| `src/TrafficVioCheck.Application/Common/Behaviors/ValidationBehavior.cs` | MediatR pipeline: validate trước khi handle |
| `src/TrafficVioCheck.Application/Common/Behaviors/LoggingBehavior.cs` | MediatR pipeline: log request/response |
| `src/TrafficVioCheck.Application/Common/Mappings/MappingConfig.cs` | Mapster global config |
| `src/TrafficVioCheck.Application/Features/TracCuu/**` | GetViolations query + handler + validator + DTOs |
| `src/TrafficVioCheck.Infrastructure/Persistence/ApplicationUser.cs` | Identity user entity |
| `src/TrafficVioCheck.Infrastructure/Persistence/AppDbContext.cs` | EF Core context với Identity + tất cả entities |
| `src/TrafficVioCheck.Infrastructure/Persistence/Configurations/*.cs` | IEntityTypeConfiguration cho từng entity |
| `src/TrafficVioCheck.Infrastructure/Cache/RedisCacheService.cs` | Implement ICacheService qua StackExchange.Redis |
| `src/TrafficVioCheck.Infrastructure/ExternalApis/MockViolationProvider.cs` | Implement IViolationProvider với dữ liệu fake |
| `src/TrafficVioCheck.Infrastructure/ExternalApis/VnPartnerViolationProvider.cs` | Stub cho partner API thực |
| `src/TrafficVioCheck.Infrastructure/Email/ResendEmailService.cs` | Implement IEmailService qua Resend HTTP API |
| `src/TrafficVioCheck.Infrastructure/BackgroundJobs/NotificationJob.cs` | IHostedService gửi email notification định kỳ |
| `src/TrafficVioCheck.Infrastructure/DependencyInjection.cs` | Đăng ký tất cả Infrastructure services |
| `src/TrafficVioCheck.WebApi/Program.cs` | Entry point, DI wiring, middleware pipeline |
| `src/TrafficVioCheck.WebApi/appsettings.json` | Cấu hình app |
| `src/TrafficVioCheck.WebApi/appsettings.Development.json` | Config local dev |
| `src/TrafficVioCheck.WebApi/Controllers/BaseController.cs` | Controller base với helper methods |
| `src/TrafficVioCheck.WebApi/Controllers/TracCuuController.cs` | GET /api/tracuu endpoints |
| `src/TrafficVioCheck.WebApi/Controllers/AuthController.cs` | Auth endpoints (skeleton) |
| `src/TrafficVioCheck.WebApi/Controllers/UsersController.cs` | User endpoints (skeleton) |
| `src/TrafficVioCheck.WebApi/Controllers/SubscriptionsController.cs` | Subscription endpoints (skeleton) |
| `src/TrafficVioCheck.WebApi/Controllers/BlogController.cs` | Blog endpoints (skeleton) |
| `src/TrafficVioCheck.WebApi/Controllers/AnalyticsController.cs` | Analytics events endpoint (skeleton) |
| `src/TrafficVioCheck.WebApi/Controllers/HealthController.cs` | Health check endpoint |
| `src/TrafficVioCheck.WebApi/Middleware/ExceptionHandlingMiddleware.cs` | Map exceptions → HTTP status codes |
| `tests/TrafficVioCheck.Application.Tests/Features/TracCuu/GetViolationsQueryHandlerTests.cs` | Unit tests cho GetViolations handler |
| `docker-compose.dev.yml` | PostgreSQL 16 + Redis 7 cho local dev |
| `.env.example` | Template env vars |

---

### Task 1: Tạo solution và project structure

**Files:**
- Create: `TrafficVioCheck.sln`
- Create: `src/TrafficVioCheck.Domain/TrafficVioCheck.Domain.csproj`
- Create: `src/TrafficVioCheck.Application/TrafficVioCheck.Application.csproj`
- Create: `src/TrafficVioCheck.Infrastructure/TrafficVioCheck.Infrastructure.csproj`
- Create: `src/TrafficVioCheck.WebApi/TrafficVioCheck.WebApi.csproj`
- Create: `tests/TrafficVioCheck.Application.Tests/TrafficVioCheck.Application.Tests.csproj`
- Create: `tests/TrafficVioCheck.WebApi.Tests/TrafficVioCheck.WebApi.Tests.csproj`

- [ ] **Step 1: Tạo solution và các projects**

Chạy từ `D:\WorkPersonal\Projects\Wed-phat-nguoi\be`:

```bash
dotnet new sln -n TrafficVioCheck

dotnet new classlib -n TrafficVioCheck.Domain -o src/TrafficVioCheck.Domain --framework net10.0
dotnet new classlib -n TrafficVioCheck.Application -o src/TrafficVioCheck.Application --framework net10.0
dotnet new classlib -n TrafficVioCheck.Infrastructure -o src/TrafficVioCheck.Infrastructure --framework net10.0
dotnet new webapi -n TrafficVioCheck.WebApi -o src/TrafficVioCheck.WebApi --framework net10.0 --use-controllers

dotnet new xunit -n TrafficVioCheck.Application.Tests -o tests/TrafficVioCheck.Application.Tests --framework net10.0
dotnet new xunit -n TrafficVioCheck.WebApi.Tests -o tests/TrafficVioCheck.WebApi.Tests --framework net10.0
```

Expected: 6 thư mục tạo thành công.

- [ ] **Step 2: Thêm projects vào solution**

```bash
dotnet sln add src/TrafficVioCheck.Domain/TrafficVioCheck.Domain.csproj
dotnet sln add src/TrafficVioCheck.Application/TrafficVioCheck.Application.csproj
dotnet sln add src/TrafficVioCheck.Infrastructure/TrafficVioCheck.Infrastructure.csproj
dotnet sln add src/TrafficVioCheck.WebApi/TrafficVioCheck.WebApi.csproj
dotnet sln add tests/TrafficVioCheck.Application.Tests/TrafficVioCheck.Application.Tests.csproj
dotnet sln add tests/TrafficVioCheck.WebApi.Tests/TrafficVioCheck.WebApi.Tests.csproj
```

- [ ] **Step 3: Thiết lập project references**

```bash
dotnet add src/TrafficVioCheck.Application/TrafficVioCheck.Application.csproj reference src/TrafficVioCheck.Domain/TrafficVioCheck.Domain.csproj

dotnet add src/TrafficVioCheck.Infrastructure/TrafficVioCheck.Infrastructure.csproj reference src/TrafficVioCheck.Application/TrafficVioCheck.Application.csproj
dotnet add src/TrafficVioCheck.Infrastructure/TrafficVioCheck.Infrastructure.csproj reference src/TrafficVioCheck.Domain/TrafficVioCheck.Domain.csproj

dotnet add src/TrafficVioCheck.WebApi/TrafficVioCheck.WebApi.csproj reference src/TrafficVioCheck.Application/TrafficVioCheck.Application.csproj
dotnet add src/TrafficVioCheck.WebApi/TrafficVioCheck.WebApi.csproj reference src/TrafficVioCheck.Infrastructure/TrafficVioCheck.Infrastructure.csproj

dotnet add tests/TrafficVioCheck.Application.Tests/TrafficVioCheck.Application.Tests.csproj reference src/TrafficVioCheck.Application/TrafficVioCheck.Application.csproj
dotnet add tests/TrafficVioCheck.Application.Tests/TrafficVioCheck.Application.Tests.csproj reference src/TrafficVioCheck.Domain/TrafficVioCheck.Domain.csproj

dotnet add tests/TrafficVioCheck.WebApi.Tests/TrafficVioCheck.WebApi.Tests.csproj reference src/TrafficVioCheck.WebApi/TrafficVioCheck.WebApi.csproj
```

- [ ] **Step 4: Cài NuGet packages — Application**

```bash
dotnet add src/TrafficVioCheck.Application/TrafficVioCheck.Application.csproj package MediatR
dotnet add src/TrafficVioCheck.Application/TrafficVioCheck.Application.csproj package FluentValidation
dotnet add src/TrafficVioCheck.Application/TrafficVioCheck.Application.csproj package Mapster
dotnet add src/TrafficVioCheck.Application/TrafficVioCheck.Application.csproj package Mapster.DependencyInjection
dotnet add src/TrafficVioCheck.Application/TrafficVioCheck.Application.csproj package Microsoft.Extensions.DependencyInjection.Abstractions
dotnet add src/TrafficVioCheck.Application/TrafficVioCheck.Application.csproj package Microsoft.Extensions.Logging.Abstractions
```

- [ ] **Step 5: Cài NuGet packages — Infrastructure**

```bash
dotnet add src/TrafficVioCheck.Infrastructure/TrafficVioCheck.Infrastructure.csproj package Microsoft.EntityFrameworkCore
dotnet add src/TrafficVioCheck.Infrastructure/TrafficVioCheck.Infrastructure.csproj package Npgsql.EntityFrameworkCore.PostgreSQL
dotnet add src/TrafficVioCheck.Infrastructure/TrafficVioCheck.Infrastructure.csproj package Microsoft.EntityFrameworkCore.Design
dotnet add src/TrafficVioCheck.Infrastructure/TrafficVioCheck.Infrastructure.csproj package Microsoft.AspNetCore.Identity.EntityFrameworkCore
dotnet add src/TrafficVioCheck.Infrastructure/TrafficVioCheck.Infrastructure.csproj package StackExchange.Redis
dotnet add src/TrafficVioCheck.Infrastructure/TrafficVioCheck.Infrastructure.csproj package Microsoft.Extensions.Caching.StackExchangeRedis
dotnet add src/TrafficVioCheck.Infrastructure/TrafficVioCheck.Infrastructure.csproj package Serilog.AspNetCore
dotnet add src/TrafficVioCheck.Infrastructure/TrafficVioCheck.Infrastructure.csproj package Serilog.Sinks.Console
dotnet add src/TrafficVioCheck.Infrastructure/TrafficVioCheck.Infrastructure.csproj package Serilog.Sinks.File
dotnet add src/TrafficVioCheck.Infrastructure/TrafficVioCheck.Infrastructure.csproj package Microsoft.Extensions.Http
```

- [ ] **Step 6: Cài NuGet packages — WebApi**

```bash
dotnet add src/TrafficVioCheck.WebApi/TrafficVioCheck.WebApi.csproj package Microsoft.AspNetCore.Authentication.JwtBearer
dotnet add src/TrafficVioCheck.WebApi/TrafficVioCheck.WebApi.csproj package Microsoft.AspNetCore.OpenApi
dotnet add src/TrafficVioCheck.WebApi/TrafficVioCheck.WebApi.csproj package Scalar.AspNetCore
dotnet add src/TrafficVioCheck.WebApi/TrafficVioCheck.WebApi.csproj package Sentry.AspNetCore
dotnet add src/TrafficVioCheck.WebApi/TrafficVioCheck.WebApi.csproj package FluentValidation.AspNetCore
```

- [ ] **Step 7: Cài NuGet packages — Tests**

```bash
dotnet add tests/TrafficVioCheck.Application.Tests/TrafficVioCheck.Application.Tests.csproj package Moq
dotnet add tests/TrafficVioCheck.Application.Tests/TrafficVioCheck.Application.Tests.csproj package FluentAssertions
dotnet add tests/TrafficVioCheck.WebApi.Tests/TrafficVioCheck.WebApi.Tests.csproj package Microsoft.AspNetCore.Mvc.Testing
dotnet add tests/TrafficVioCheck.WebApi.Tests/TrafficVioCheck.WebApi.Tests.csproj package FluentAssertions
```

- [ ] **Step 8: Xóa file boilerplate thừa của classlib**

```bash
rm src/TrafficVioCheck.Domain/Class1.cs
rm src/TrafficVioCheck.Application/Class1.cs
rm src/TrafficVioCheck.Infrastructure/Class1.cs
```

- [ ] **Step 9: Build để verify structure**

```bash
dotnet build TrafficVioCheck.sln
```

Expected: `Build succeeded. 0 Error(s)`

- [ ] **Step 10: Commit**

```bash
git add -A
git commit -m "chore: init solution structure with 4 Clean Architecture layers"
```

---

### Task 2: Domain layer — Enums, Exceptions, Interfaces

**Files:**
- Create: `src/TrafficVioCheck.Domain/Enums/UserRole.cs`
- Create: `src/TrafficVioCheck.Domain/Enums/BlogStatus.cs`
- Create: `src/TrafficVioCheck.Domain/Enums/SubscriptionChannel.cs`
- Create: `src/TrafficVioCheck.Domain/Enums/SearchSource.cs`
- Create: `src/TrafficVioCheck.Domain/Exceptions/DomainException.cs`
- Create: `src/TrafficVioCheck.Domain/Exceptions/NotFoundException.cs`
- Create: `src/TrafficVioCheck.Domain/Interfaces/IViolationProvider.cs`
- Create: `src/TrafficVioCheck.Domain/Interfaces/IEmailService.cs`
- Create: `src/TrafficVioCheck.Domain/Interfaces/ICacheService.cs`

- [ ] **Step 1: Tạo enums**

`src/TrafficVioCheck.Domain/Enums/UserRole.cs`:
```csharp
namespace TrafficVioCheck.Domain.Enums;

public enum UserRole
{
    User,
    Admin
}
```

`src/TrafficVioCheck.Domain/Enums/BlogStatus.cs`:
```csharp
namespace TrafficVioCheck.Domain.Enums;

public enum BlogStatus
{
    Draft,
    Published,
    Archived
}
```

`src/TrafficVioCheck.Domain/Enums/SubscriptionChannel.cs`:
```csharp
namespace TrafficVioCheck.Domain.Enums;

public enum SubscriptionChannel
{
    Email,
    Sms
}
```

`src/TrafficVioCheck.Domain/Enums/SearchSource.cs`:
```csharp
namespace TrafficVioCheck.Domain.Enums;

public enum SearchSource
{
    PartnerApi,
    Cache,
    Error
}
```

- [ ] **Step 2: Tạo exceptions**

`src/TrafficVioCheck.Domain/Exceptions/DomainException.cs`:
```csharp
namespace TrafficVioCheck.Domain.Exceptions;

public class DomainException : Exception
{
    public string Code { get; }

    public DomainException(string code, string message) : base(message)
    {
        Code = code;
    }
}
```

`src/TrafficVioCheck.Domain/Exceptions/NotFoundException.cs`:
```csharp
namespace TrafficVioCheck.Domain.Exceptions;

public class NotFoundException : DomainException
{
    public NotFoundException(string entityName, object key)
        : base("NOT_FOUND", $"{entityName} with key '{key}' was not found.")
    {
    }
}
```

- [ ] **Step 3: Tạo interfaces**

`src/TrafficVioCheck.Domain/Interfaces/IViolationProvider.cs`:
```csharp
namespace TrafficVioCheck.Domain.Interfaces;

public interface IViolationProvider
{
    Task<ViolationProviderResult> GetViolationsAsync(string bienSo, CancellationToken ct = default);
}

public record ViolationProviderResult(
    string BienSo,
    IReadOnlyList<ViolationItem> Violations
);

public record ViolationItem(
    string Id,
    DateOnly NgayPhat,
    string LoaiViPham,
    string DiaDiem,
    decimal MucPhat,
    string DonVi,
    string TrangThai,
    string SoQuyetDinh
);
```

`src/TrafficVioCheck.Domain/Interfaces/IEmailService.cs`:
```csharp
namespace TrafficVioCheck.Domain.Interfaces;

public interface IEmailService
{
    Task SendAsync(EmailMessage message, CancellationToken ct = default);
}

public record EmailMessage(
    string To,
    string Subject,
    string HtmlBody,
    string? FromName = null
);
```

`src/TrafficVioCheck.Domain/Interfaces/ICacheService.cs`:
```csharp
namespace TrafficVioCheck.Domain.Interfaces;

public interface ICacheService
{
    Task<T?> GetAsync<T>(string key, CancellationToken ct = default) where T : class;
    Task SetAsync<T>(string key, T value, TimeSpan expiry, CancellationToken ct = default) where T : class;
    Task RemoveAsync(string key, CancellationToken ct = default);
}
```

- [ ] **Step 4: Build verify**

```bash
dotnet build src/TrafficVioCheck.Domain/TrafficVioCheck.Domain.csproj
```

Expected: `Build succeeded. 0 Error(s)`

---

### Task 3: Domain layer — Entities

**Files:**
- Create: `src/TrafficVioCheck.Domain/Entities/UserPlate.cs`
- Create: `src/TrafficVioCheck.Domain/Entities/Subscription.cs`
- Create: `src/TrafficVioCheck.Domain/Entities/SearchHistory.cs`
- Create: `src/TrafficVioCheck.Domain/Entities/ViolationCache.cs`
- Create: `src/TrafficVioCheck.Domain/Entities/BlogPost.cs`
- Create: `src/TrafficVioCheck.Domain/Entities/BlogCategory.cs`
- Create: `src/TrafficVioCheck.Domain/Entities/AffiliateClick.cs`
- Create: `src/TrafficVioCheck.Domain/Entities/AnalyticsEvent.cs`

- [ ] **Step 1: Tạo UserPlate entity**

`src/TrafficVioCheck.Domain/Entities/UserPlate.cs`:
```csharp
namespace TrafficVioCheck.Domain.Entities;

public class UserPlate
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public Guid UserId { get; set; }
    public string BienSo { get; set; } = string.Empty;
    public string? Nickname { get; set; }
    public DateTimeOffset CreatedAt { get; set; } = DateTimeOffset.UtcNow;
}
```

- [ ] **Step 2: Tạo Subscription entity**

`src/TrafficVioCheck.Domain/Entities/Subscription.cs`:
```csharp
using TrafficVioCheck.Domain.Enums;

namespace TrafficVioCheck.Domain.Entities;

public class Subscription
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public string Email { get; set; } = string.Empty;
    public string BienSo { get; set; } = string.Empty;
    public List<SubscriptionChannel> Channels { get; set; } = [SubscriptionChannel.Email];
    public string? Phone { get; set; }
    public bool IsActive { get; set; }
    public string Token { get; set; } = string.Empty;
    public DateTimeOffset CreatedAt { get; set; } = DateTimeOffset.UtcNow;
    public DateTimeOffset? VerifiedAt { get; set; }
    public DateTimeOffset? NotifiedAt { get; set; }
}
```

- [ ] **Step 3: Tạo SearchHistory entity**

`src/TrafficVioCheck.Domain/Entities/SearchHistory.cs`:
```csharp
using System.Text.Json;
using TrafficVioCheck.Domain.Enums;

namespace TrafficVioCheck.Domain.Entities;

public class SearchHistory
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public string BienSo { get; set; } = string.Empty;
    public string? IpAddress { get; set; }
    public Guid? UserId { get; set; }
    public JsonDocument? ResultJson { get; set; }
    public SearchSource Source { get; set; }
    public DateTimeOffset SearchedAt { get; set; } = DateTimeOffset.UtcNow;
}
```

- [ ] **Step 4: Tạo ViolationCache entity**

`src/TrafficVioCheck.Domain/Entities/ViolationCache.cs`:
```csharp
using System.Text.Json;

namespace TrafficVioCheck.Domain.Entities;

public class ViolationCache
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public string BienSo { get; set; } = string.Empty;
    public JsonDocument DataJson { get; set; } = JsonDocument.Parse("{}");
    public string Source { get; set; } = string.Empty;
    public DateTimeOffset CachedAt { get; set; } = DateTimeOffset.UtcNow;
    public DateTimeOffset ExpiresAt { get; set; }
}
```

- [ ] **Step 5: Tạo BlogPost và BlogCategory entities**

`src/TrafficVioCheck.Domain/Entities/BlogPost.cs`:
```csharp
using TrafficVioCheck.Domain.Enums;

namespace TrafficVioCheck.Domain.Entities;

public class BlogPost
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public string Title { get; set; } = string.Empty;
    public string Slug { get; set; } = string.Empty;
    public string Content { get; set; } = string.Empty;
    public string? Excerpt { get; set; }
    public Guid AuthorId { get; set; }
    public BlogStatus Status { get; set; } = BlogStatus.Draft;
    public string? ThumbnailUrl { get; set; }
    public string? MetaTitle { get; set; }
    public string? MetaDescription { get; set; }
    public DateTimeOffset? PublishedAt { get; set; }
    public DateTimeOffset CreatedAt { get; set; } = DateTimeOffset.UtcNow;
    public DateTimeOffset UpdatedAt { get; set; } = DateTimeOffset.UtcNow;
    public DateTimeOffset? DeletedAt { get; set; }

    public List<BlogCategory> Categories { get; set; } = [];
}
```

`src/TrafficVioCheck.Domain/Entities/BlogCategory.cs`:
```csharp
namespace TrafficVioCheck.Domain.Entities;

public class BlogCategory
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public string Name { get; set; } = string.Empty;
    public string Slug { get; set; } = string.Empty;

    public List<BlogPost> Posts { get; set; } = [];
}
```

- [ ] **Step 6: Tạo AffiliateClick và AnalyticsEvent entities**

`src/TrafficVioCheck.Domain/Entities/AffiliateClick.cs`:
```csharp
namespace TrafficVioCheck.Domain.Entities;

public class AffiliateClick
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public string Campaign { get; set; } = string.Empty;
    public string LinkUrl { get; set; } = string.Empty;
    public string? SessionId { get; set; }
    public Guid? UserId { get; set; }
    public string? IpAddress { get; set; }
    public string? Referrer { get; set; }
    public DateTimeOffset ClickedAt { get; set; } = DateTimeOffset.UtcNow;
}
```

`src/TrafficVioCheck.Domain/Entities/AnalyticsEvent.cs`:
```csharp
using System.Text.Json;

namespace TrafficVioCheck.Domain.Entities;

public class AnalyticsEvent
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public string EventName { get; set; } = string.Empty;
    public JsonDocument? PropertiesJson { get; set; }
    public string? SessionId { get; set; }
    public Guid? UserId { get; set; }
    public string? IpAddress { get; set; }
    public DateTimeOffset CreatedAt { get; set; } = DateTimeOffset.UtcNow;
}
```

- [ ] **Step 7: Build verify Domain**

```bash
dotnet build src/TrafficVioCheck.Domain/TrafficVioCheck.Domain.csproj
```

Expected: `Build succeeded. 0 Error(s)`

- [ ] **Step 8: Commit**

```bash
git add -A
git commit -m "feat: add domain entities, enums, exceptions, and interfaces"
```

---

### Task 4: Application layer — Common infrastructure

**Files:**
- Create: `src/TrafficVioCheck.Application/Common/Models/ApiResponse.cs`
- Create: `src/TrafficVioCheck.Application/Common/Models/PagedResult.cs`
- Create: `src/TrafficVioCheck.Application/Common/Behaviors/ValidationBehavior.cs`
- Create: `src/TrafficVioCheck.Application/Common/Behaviors/LoggingBehavior.cs`
- Create: `src/TrafficVioCheck.Application/Common/Mappings/MappingConfig.cs`
- Create: `src/TrafficVioCheck.Application/DependencyInjection.cs`

- [ ] **Step 1: Tạo ApiResponse model**

`src/TrafficVioCheck.Application/Common/Models/ApiResponse.cs`:
```csharp
namespace TrafficVioCheck.Application.Common.Models;

public record ApiResponse<T>(
    bool Success,
    T? Data,
    ApiError? Error,
    ApiMeta Meta
)
{
    public static ApiResponse<T> Ok(T data) => new(
        Success: true,
        Data: data,
        Error: null,
        Meta: new ApiMeta(DateTimeOffset.UtcNow, Guid.NewGuid().ToString())
    );

    public static ApiResponse<T> Fail(string code, string message, IEnumerable<string>? details = null) => new(
        Success: false,
        Data: default,
        Error: new ApiError(code, message, details),
        Meta: new ApiMeta(DateTimeOffset.UtcNow, Guid.NewGuid().ToString())
    );
}

public record ApiError(string Code, string Message, IEnumerable<string>? Details = null);
public record ApiMeta(DateTimeOffset Timestamp, string RequestId);
```

- [ ] **Step 2: Tạo PagedResult model**

`src/TrafficVioCheck.Application/Common/Models/PagedResult.cs`:
```csharp
namespace TrafficVioCheck.Application.Common.Models;

public record PagedResult<T>(
    IReadOnlyList<T> Items,
    int Page,
    int PageSize,
    int Total
)
{
    public int TotalPages => (int)Math.Ceiling(Total / (double)PageSize);
}
```

- [ ] **Step 3: Tạo ValidationBehavior**

`src/TrafficVioCheck.Application/Common/Behaviors/ValidationBehavior.cs`:
```csharp
using FluentValidation;
using MediatR;
using TrafficVioCheck.Application.Common.Models;

namespace TrafficVioCheck.Application.Common.Behaviors;

public class ValidationBehavior<TRequest, TResponse> : IPipelineBehavior<TRequest, TResponse>
    where TRequest : notnull
{
    private readonly IEnumerable<IValidator<TRequest>> _validators;

    public ValidationBehavior(IEnumerable<IValidator<TRequest>> validators)
    {
        _validators = validators;
    }

    public async Task<TResponse> Handle(TRequest request, RequestHandlerDelegate<TResponse> next, CancellationToken ct)
    {
        if (!_validators.Any())
            return await next();

        var context = new ValidationContext<TRequest>(request);
        var failures = _validators
            .Select(v => v.Validate(context))
            .SelectMany(r => r.Errors)
            .Where(f => f != null)
            .ToList();

        if (failures.Count == 0)
            return await next();

        var errors = failures.Select(f => f.ErrorMessage).ToList();

        // Nếu TResponse là ApiResponse<T>, trả về Fail response thay vì throw
        var responseType = typeof(TResponse);
        if (responseType.IsGenericType && responseType.GetGenericTypeDefinition() == typeof(ApiResponse<>))
        {
            var innerType = responseType.GetGenericArguments()[0];
            var failMethod = typeof(ApiResponse<>)
                .MakeGenericType(innerType)
                .GetMethod(nameof(ApiResponse<object>.Fail))!;
            return (TResponse)failMethod.Invoke(null, ["VALIDATION_ERROR", "Dữ liệu không hợp lệ", errors])!;
        }

        throw new ValidationException(failures);
    }
}
```

- [ ] **Step 4: Tạo LoggingBehavior**

`src/TrafficVioCheck.Application/Common/Behaviors/LoggingBehavior.cs`:
```csharp
using MediatR;
using Microsoft.Extensions.Logging;

namespace TrafficVioCheck.Application.Common.Behaviors;

public class LoggingBehavior<TRequest, TResponse> : IPipelineBehavior<TRequest, TResponse>
    where TRequest : notnull
{
    private readonly ILogger<LoggingBehavior<TRequest, TResponse>> _logger;

    public LoggingBehavior(ILogger<LoggingBehavior<TRequest, TResponse>> logger)
    {
        _logger = logger;
    }

    public async Task<TResponse> Handle(TRequest request, RequestHandlerDelegate<TResponse> next, CancellationToken ct)
    {
        var requestName = typeof(TRequest).Name;
        _logger.LogInformation("Handling {RequestName}", requestName);

        var sw = System.Diagnostics.Stopwatch.StartNew();
        var response = await next();
        sw.Stop();

        _logger.LogInformation("Handled {RequestName} in {ElapsedMs}ms", requestName, sw.ElapsedMilliseconds);
        return response;
    }
}
```

- [ ] **Step 5: Tạo MappingConfig**

`src/TrafficVioCheck.Application/Common/Mappings/MappingConfig.cs`:
```csharp
using Mapster;

namespace TrafficVioCheck.Application.Common.Mappings;

public static class MappingConfig
{
    public static void Configure()
    {
        // Global Mapster settings
        TypeAdapterConfig.GlobalSettings.Default
            .PreserveReference(true);

        // Specific mappings sẽ được thêm vào đây khi cần
        // Ví dụ: TypeAdapterConfig<Source, Destination>.NewConfig()...
    }
}
```

- [ ] **Step 6: Tạo DependencyInjection**

`src/TrafficVioCheck.Application/DependencyInjection.cs`:
```csharp
using FluentValidation;
using Mapster;
using MapsterMapper;
using MediatR;
using Microsoft.Extensions.DependencyInjection;
using TrafficVioCheck.Application.Common.Behaviors;
using TrafficVioCheck.Application.Common.Mappings;

namespace TrafficVioCheck.Application;

public static class DependencyInjection
{
    public static IServiceCollection AddApplication(this IServiceCollection services)
    {
        var assembly = typeof(DependencyInjection).Assembly;

        // MediatR
        services.AddMediatR(cfg =>
        {
            cfg.RegisterServicesFromAssembly(assembly);
            cfg.AddBehavior(typeof(IPipelineBehavior<,>), typeof(LoggingBehavior<,>));
            cfg.AddBehavior(typeof(IPipelineBehavior<,>), typeof(ValidationBehavior<,>));
        });

        // FluentValidation
        services.AddValidatorsFromAssembly(assembly);

        // Mapster
        MappingConfig.Configure();
        var config = TypeAdapterConfig.GlobalSettings;
        config.Scan(assembly);
        services.AddSingleton(config);
        services.AddScoped<IMapper, ServiceMapper>();

        return services;
    }
}
```

- [ ] **Step 7: Build verify Application**

```bash
dotnet build src/TrafficVioCheck.Application/TrafficVioCheck.Application.csproj
```

Expected: `Build succeeded. 0 Error(s)`

---

### Task 5: Application layer — TracCuu feature (first working feature)

**Files:**
- Create: `src/TrafficVioCheck.Application/Features/TracCuu/Dtos/ViolationDto.cs`
- Create: `src/TrafficVioCheck.Application/Features/TracCuu/Dtos/ViolationResultDto.cs`
- Create: `src/TrafficVioCheck.Application/Features/TracCuu/Queries/GetViolations/GetViolationsQuery.cs`
- Create: `src/TrafficVioCheck.Application/Features/TracCuu/Queries/GetViolations/GetViolationsQueryValidator.cs`
- Create: `src/TrafficVioCheck.Application/Features/TracCuu/Queries/GetViolations/GetViolationsQueryHandler.cs`

- [ ] **Step 1: Tạo DTOs**

`src/TrafficVioCheck.Application/Features/TracCuu/Dtos/ViolationDto.cs`:
```csharp
namespace TrafficVioCheck.Application.Features.TracCuu.Dtos;

public record ViolationDto(
    string Id,
    DateOnly NgayPhat,
    string LoaiViPham,
    string DiaDiem,
    decimal MucPhat,
    string DonVi,
    string TrangThai,
    string SoQuyetDinh
);
```

`src/TrafficVioCheck.Application/Features/TracCuu/Dtos/ViolationResultDto.cs`:
```csharp
namespace TrafficVioCheck.Application.Features.TracCuu.Dtos;

public record ViolationResultDto(
    string BienSo,
    IReadOnlyList<ViolationDto> Violations,
    int TotalViolations,
    int TotalUnpaid,
    bool FromCache,
    DateTimeOffset? CachedAt
);
```

- [ ] **Step 2: Tạo Query và Validator**

`src/TrafficVioCheck.Application/Features/TracCuu/Queries/GetViolations/GetViolationsQuery.cs`:
```csharp
using MediatR;
using TrafficVioCheck.Application.Common.Models;
using TrafficVioCheck.Application.Features.TracCuu.Dtos;

namespace TrafficVioCheck.Application.Features.TracCuu.Queries.GetViolations;

public record GetViolationsQuery(string BienSo) : IRequest<ApiResponse<ViolationResultDto>>;
```

`src/TrafficVioCheck.Application/Features/TracCuu/Queries/GetViolations/GetViolationsQueryValidator.cs`:
```csharp
using FluentValidation;

namespace TrafficVioCheck.Application.Features.TracCuu.Queries.GetViolations;

public class GetViolationsQueryValidator : AbstractValidator<GetViolationsQuery>
{
    // Biển số VN: 2 chữ số đầu + 1 chữ cái + dấu gạch + 4-5 chữ số
    // Ví dụ: 51A-12345, 30K-99999, 51A1-12345
    private static readonly System.Text.RegularExpressions.Regex BienSoRegex =
        new(@"^\d{2}[A-Z]\d?-\d{4,5}$", System.Text.RegularExpressions.RegexOptions.IgnoreCase);

    public GetViolationsQueryValidator()
    {
        RuleFor(x => x.BienSo)
            .NotEmpty().WithMessage("Biển số không được để trống.")
            .MaximumLength(20).WithMessage("Biển số quá dài.")
            .Must(b => BienSoRegex.IsMatch(b.Trim()))
            .WithMessage("Biển số không đúng định dạng. Ví dụ hợp lệ: 51A-12345, 30K-99999");
    }
}
```

- [ ] **Step 3: Tạo Query Handler**

`src/TrafficVioCheck.Application/Features/TracCuu/Queries/GetViolations/GetViolationsQueryHandler.cs`:
```csharp
using MediatR;
using TrafficVioCheck.Application.Common.Models;
using TrafficVioCheck.Application.Features.TracCuu.Dtos;
using TrafficVioCheck.Domain.Interfaces;

namespace TrafficVioCheck.Application.Features.TracCuu.Queries.GetViolations;

public class GetViolationsQueryHandler : IRequestHandler<GetViolationsQuery, ApiResponse<ViolationResultDto>>
{
    private readonly IViolationProvider _provider;
    private readonly ICacheService _cache;

    public GetViolationsQueryHandler(IViolationProvider provider, ICacheService cache)
    {
        _provider = provider;
        _cache = cache;
    }

    public async Task<ApiResponse<ViolationResultDto>> Handle(GetViolationsQuery request, CancellationToken ct)
    {
        var bienSo = request.BienSo.ToUpperInvariant().Trim();
        var cacheKey = $"tracuu:{bienSo}";

        // 1. Check Redis cache
        var cached = await _cache.GetAsync<ViolationResultDto>(cacheKey, ct);
        if (cached != null)
            return ApiResponse<ViolationResultDto>.Ok(cached with { FromCache = true, CachedAt = DateTimeOffset.UtcNow });

        // 2. Cache miss — gọi partner API
        var result = await _provider.GetViolationsAsync(bienSo, ct);

        var violations = result.Violations
            .Select(v => new ViolationDto(
                v.Id, v.NgayPhat, v.LoaiViPham, v.DiaDiem,
                v.MucPhat, v.DonVi, v.TrangThai, v.SoQuyetDinh))
            .ToList();

        var dto = new ViolationResultDto(
            BienSo: bienSo,
            Violations: violations,
            TotalViolations: violations.Count,
            TotalUnpaid: violations.Count(v => v.TrangThai == "CHUA_NOP_PHAT"),
            FromCache: false,
            CachedAt: null
        );

        // 3. Lưu cache 4 giờ
        await _cache.SetAsync(cacheKey, dto, TimeSpan.FromHours(4), ct);

        return ApiResponse<ViolationResultDto>.Ok(dto);
    }
}
```

- [ ] **Step 4: Build verify**

```bash
dotnet build src/TrafficVioCheck.Application/TrafficVioCheck.Application.csproj
```

Expected: `Build succeeded. 0 Error(s)`

---

### Task 6: Infrastructure layer — Persistence

**Files:**
- Create: `src/TrafficVioCheck.Infrastructure/Persistence/ApplicationUser.cs`
- Create: `src/TrafficVioCheck.Infrastructure/Persistence/AppDbContext.cs`
- Create: `src/TrafficVioCheck.Infrastructure/Persistence/Configurations/SubscriptionConfiguration.cs`
- Create: `src/TrafficVioCheck.Infrastructure/Persistence/Configurations/UserPlateConfiguration.cs`
- Create: `src/TrafficVioCheck.Infrastructure/Persistence/Configurations/SearchHistoryConfiguration.cs`
- Create: `src/TrafficVioCheck.Infrastructure/Persistence/Configurations/ViolationCacheConfiguration.cs`
- Create: `src/TrafficVioCheck.Infrastructure/Persistence/Configurations/BlogPostConfiguration.cs`
- Create: `src/TrafficVioCheck.Infrastructure/Persistence/Configurations/BlogCategoryConfiguration.cs`
- Create: `src/TrafficVioCheck.Infrastructure/Persistence/Configurations/AffiliateClickConfiguration.cs`
- Create: `src/TrafficVioCheck.Infrastructure/Persistence/Configurations/AnalyticsEventConfiguration.cs`

- [ ] **Step 1: Tạo ApplicationUser**

`src/TrafficVioCheck.Infrastructure/Persistence/ApplicationUser.cs`:
```csharp
using Microsoft.AspNetCore.Identity;

namespace TrafficVioCheck.Infrastructure.Persistence;

public class ApplicationUser : IdentityUser<Guid>
{
    public string FullName { get; set; } = string.Empty;
    public bool IsVerified { get; set; }
    public DateTimeOffset CreatedAt { get; set; } = DateTimeOffset.UtcNow;
    public DateTimeOffset UpdatedAt { get; set; } = DateTimeOffset.UtcNow;
}
```

- [ ] **Step 2: Tạo AppDbContext**

`src/TrafficVioCheck.Infrastructure/Persistence/AppDbContext.cs`:
```csharp
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Identity.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore;
using TrafficVioCheck.Domain.Entities;

namespace TrafficVioCheck.Infrastructure.Persistence;

public class AppDbContext : IdentityDbContext<ApplicationUser, IdentityRole<Guid>, Guid>
{
    public AppDbContext(DbContextOptions<AppDbContext> options) : base(options) { }

    public DbSet<UserPlate> UserPlates => Set<UserPlate>();
    public DbSet<Subscription> Subscriptions => Set<Subscription>();
    public DbSet<SearchHistory> SearchHistories => Set<SearchHistory>();
    public DbSet<ViolationCache> ViolationCaches => Set<ViolationCache>();
    public DbSet<BlogPost> BlogPosts => Set<BlogPost>();
    public DbSet<BlogCategory> BlogCategories => Set<BlogCategory>();
    public DbSet<AffiliateClick> AffiliateClicks => Set<AffiliateClick>();
    public DbSet<AnalyticsEvent> AnalyticsEvents => Set<AnalyticsEvent>();

    protected override void OnModelCreating(ModelBuilder builder)
    {
        base.OnModelCreating(builder);

        // Đổi tên Identity tables sang snake_case
        builder.Entity<ApplicationUser>().ToTable("users");
        builder.Entity<IdentityRole<Guid>>().ToTable("roles");
        builder.Entity<IdentityUserRole<Guid>>().ToTable("user_roles");
        builder.Entity<IdentityUserClaim<Guid>>().ToTable("user_claims");
        builder.Entity<IdentityUserLogin<Guid>>().ToTable("user_logins");
        builder.Entity<IdentityUserToken<Guid>>().ToTable("user_tokens");
        builder.Entity<IdentityRoleClaim<Guid>>().ToTable("role_claims");

        builder.ApplyConfigurationsFromAssembly(typeof(AppDbContext).Assembly);
    }
}
```

- [ ] **Step 3: Tạo UserPlate và Subscription configurations**

`src/TrafficVioCheck.Infrastructure/Persistence/Configurations/UserPlateConfiguration.cs`:
```csharp
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using TrafficVioCheck.Domain.Entities;

namespace TrafficVioCheck.Infrastructure.Persistence.Configurations;

public class UserPlateConfiguration : IEntityTypeConfiguration<UserPlate>
{
    public void Configure(EntityTypeBuilder<UserPlate> builder)
    {
        builder.ToTable("user_plates");
        builder.HasKey(x => x.Id);
        builder.Property(x => x.Id).HasColumnName("id");
        builder.Property(x => x.UserId).HasColumnName("user_id").IsRequired();
        builder.Property(x => x.BienSo).HasColumnName("bien_so").HasMaxLength(20).IsRequired();
        builder.Property(x => x.Nickname).HasColumnName("nickname").HasMaxLength(50);
        builder.Property(x => x.CreatedAt).HasColumnName("created_at");

        builder.HasIndex(x => x.UserId).HasDatabaseName("idx_user_plates_user_id");
        builder.HasIndex(x => new { x.UserId, x.BienSo }).IsUnique().HasDatabaseName("uq_user_plates_user_bienso");
    }
}
```

`src/TrafficVioCheck.Infrastructure/Persistence/Configurations/SubscriptionConfiguration.cs`:
```csharp
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using TrafficVioCheck.Domain.Entities;
using TrafficVioCheck.Domain.Enums;

namespace TrafficVioCheck.Infrastructure.Persistence.Configurations;

public class SubscriptionConfiguration : IEntityTypeConfiguration<Subscription>
{
    public void Configure(EntityTypeBuilder<Subscription> builder)
    {
        builder.ToTable("subscriptions");
        builder.HasKey(x => x.Id);
        builder.Property(x => x.Id).HasColumnName("id");
        builder.Property(x => x.Email).HasColumnName("email").HasMaxLength(255).IsRequired();
        builder.Property(x => x.BienSo).HasColumnName("bien_so").HasMaxLength(20).IsRequired();
        builder.Property(x => x.Channels).HasColumnName("channels")
            .HasConversion(
                v => string.Join(",", v.Select(c => c.ToString())),
                v => v.Split(",", StringSplitOptions.RemoveEmptyEntries)
                       .Select(s => Enum.Parse<SubscriptionChannel>(s)).ToList()
            );
        builder.Property(x => x.Phone).HasColumnName("phone").HasMaxLength(20);
        builder.Property(x => x.IsActive).HasColumnName("is_active");
        builder.Property(x => x.Token).HasColumnName("token").HasMaxLength(64).IsRequired();
        builder.Property(x => x.CreatedAt).HasColumnName("created_at");
        builder.Property(x => x.VerifiedAt).HasColumnName("verified_at");
        builder.Property(x => x.NotifiedAt).HasColumnName("notified_at");

        builder.HasIndex(x => x.Token).IsUnique().HasDatabaseName("uq_subscriptions_token");
        builder.HasIndex(x => new { x.Email, x.BienSo }).IsUnique().HasDatabaseName("uq_subscriptions_email_bienso");
        builder.HasIndex(x => x.BienSo).HasDatabaseName("idx_subscriptions_bien_so");
    }
}
```

- [ ] **Step 4: Tạo SearchHistory và ViolationCache configurations**

`src/TrafficVioCheck.Infrastructure/Persistence/Configurations/SearchHistoryConfiguration.cs`:
```csharp
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using TrafficVioCheck.Domain.Entities;
using TrafficVioCheck.Domain.Enums;

namespace TrafficVioCheck.Infrastructure.Persistence.Configurations;

public class SearchHistoryConfiguration : IEntityTypeConfiguration<SearchHistory>
{
    public void Configure(EntityTypeBuilder<SearchHistory> builder)
    {
        builder.ToTable("search_history");
        builder.HasKey(x => x.Id);
        builder.Property(x => x.Id).HasColumnName("id");
        builder.Property(x => x.BienSo).HasColumnName("bien_so").HasMaxLength(20).IsRequired();
        builder.Property(x => x.IpAddress).HasColumnName("ip_address").HasMaxLength(45);
        builder.Property(x => x.UserId).HasColumnName("user_id");
        builder.Property(x => x.ResultJson).HasColumnName("result_json").HasColumnType("jsonb");
        builder.Property(x => x.Source).HasColumnName("source")
            .HasConversion(v => v.ToString(), v => Enum.Parse<SearchSource>(v));
        builder.Property(x => x.SearchedAt).HasColumnName("searched_at");

        builder.HasIndex(x => x.BienSo).HasDatabaseName("idx_search_history_bien_so");
        builder.HasIndex(x => x.SearchedAt).HasDatabaseName("idx_search_history_searched_at");
    }
}
```

`src/TrafficVioCheck.Infrastructure/Persistence/Configurations/ViolationCacheConfiguration.cs`:
```csharp
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using TrafficVioCheck.Domain.Entities;

namespace TrafficVioCheck.Infrastructure.Persistence.Configurations;

public class ViolationCacheConfiguration : IEntityTypeConfiguration<ViolationCache>
{
    public void Configure(EntityTypeBuilder<ViolationCache> builder)
    {
        builder.ToTable("violation_cache");
        builder.HasKey(x => x.Id);
        builder.Property(x => x.Id).HasColumnName("id");
        builder.Property(x => x.BienSo).HasColumnName("bien_so").HasMaxLength(20).IsRequired();
        builder.Property(x => x.DataJson).HasColumnName("data_json").HasColumnType("jsonb").IsRequired();
        builder.Property(x => x.Source).HasColumnName("source").HasMaxLength(50).IsRequired();
        builder.Property(x => x.CachedAt).HasColumnName("cached_at");
        builder.Property(x => x.ExpiresAt).HasColumnName("expires_at");

        builder.HasIndex(x => x.BienSo).IsUnique().HasDatabaseName("uq_violation_cache_bien_so");
        builder.HasIndex(x => x.ExpiresAt).HasDatabaseName("idx_violation_cache_expires_at");
    }
}
```

- [ ] **Step 5: Tạo Blog configurations**

`src/TrafficVioCheck.Infrastructure/Persistence/Configurations/BlogPostConfiguration.cs`:
```csharp
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using TrafficVioCheck.Domain.Entities;
using TrafficVioCheck.Domain.Enums;

namespace TrafficVioCheck.Infrastructure.Persistence.Configurations;

public class BlogPostConfiguration : IEntityTypeConfiguration<BlogPost>
{
    public void Configure(EntityTypeBuilder<BlogPost> builder)
    {
        builder.ToTable("blog_posts");
        builder.HasKey(x => x.Id);
        builder.Property(x => x.Id).HasColumnName("id");
        builder.Property(x => x.Title).HasColumnName("title").HasMaxLength(200).IsRequired();
        builder.Property(x => x.Slug).HasColumnName("slug").HasMaxLength(200).IsRequired();
        builder.Property(x => x.Content).HasColumnName("content").IsRequired();
        builder.Property(x => x.Excerpt).HasColumnName("excerpt");
        builder.Property(x => x.AuthorId).HasColumnName("author_id").IsRequired();
        builder.Property(x => x.Status).HasColumnName("status")
            .HasConversion(v => v.ToString().ToLower(), v => Enum.Parse<BlogStatus>(v, true));
        builder.Property(x => x.ThumbnailUrl).HasColumnName("thumbnail_url").HasMaxLength(500);
        builder.Property(x => x.MetaTitle).HasColumnName("meta_title").HasMaxLength(70);
        builder.Property(x => x.MetaDescription).HasColumnName("meta_description").HasMaxLength(160);
        builder.Property(x => x.PublishedAt).HasColumnName("published_at");
        builder.Property(x => x.CreatedAt).HasColumnName("created_at");
        builder.Property(x => x.UpdatedAt).HasColumnName("updated_at");
        builder.Property(x => x.DeletedAt).HasColumnName("deleted_at");

        builder.HasIndex(x => x.Slug).IsUnique().HasDatabaseName("uq_blog_posts_slug");

        builder.HasMany(x => x.Categories)
            .WithMany(x => x.Posts)
            .UsingEntity(j => j.ToTable("post_categories"));
    }
}
```

`src/TrafficVioCheck.Infrastructure/Persistence/Configurations/BlogCategoryConfiguration.cs`:
```csharp
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using TrafficVioCheck.Domain.Entities;

namespace TrafficVioCheck.Infrastructure.Persistence.Configurations;

public class BlogCategoryConfiguration : IEntityTypeConfiguration<BlogCategory>
{
    public void Configure(EntityTypeBuilder<BlogCategory> builder)
    {
        builder.ToTable("blog_categories");
        builder.HasKey(x => x.Id);
        builder.Property(x => x.Id).HasColumnName("id");
        builder.Property(x => x.Name).HasColumnName("name").HasMaxLength(100).IsRequired();
        builder.Property(x => x.Slug).HasColumnName("slug").HasMaxLength(100).IsRequired();

        builder.HasIndex(x => x.Slug).IsUnique().HasDatabaseName("uq_blog_categories_slug");
    }
}
```

- [ ] **Step 6: Tạo AffiliateClick và AnalyticsEvent configurations**

`src/TrafficVioCheck.Infrastructure/Persistence/Configurations/AffiliateClickConfiguration.cs`:
```csharp
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using TrafficVioCheck.Domain.Entities;

namespace TrafficVioCheck.Infrastructure.Persistence.Configurations;

public class AffiliateClickConfiguration : IEntityTypeConfiguration<AffiliateClick>
{
    public void Configure(EntityTypeBuilder<AffiliateClick> builder)
    {
        builder.ToTable("affiliate_clicks");
        builder.HasKey(x => x.Id);
        builder.Property(x => x.Id).HasColumnName("id");
        builder.Property(x => x.Campaign).HasColumnName("campaign").HasMaxLength(100).IsRequired();
        builder.Property(x => x.LinkUrl).HasColumnName("link_url").IsRequired();
        builder.Property(x => x.SessionId).HasColumnName("session_id").HasMaxLength(64);
        builder.Property(x => x.UserId).HasColumnName("user_id");
        builder.Property(x => x.IpAddress).HasColumnName("ip_address").HasMaxLength(45);
        builder.Property(x => x.Referrer).HasColumnName("referrer").HasMaxLength(500);
        builder.Property(x => x.ClickedAt).HasColumnName("clicked_at");

        builder.HasIndex(x => new { x.Campaign, x.ClickedAt }).HasDatabaseName("idx_affiliate_clicks_campaign");
    }
}
```

`src/TrafficVioCheck.Infrastructure/Persistence/Configurations/AnalyticsEventConfiguration.cs`:
```csharp
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using TrafficVioCheck.Domain.Entities;

namespace TrafficVioCheck.Infrastructure.Persistence.Configurations;

public class AnalyticsEventConfiguration : IEntityTypeConfiguration<AnalyticsEvent>
{
    public void Configure(EntityTypeBuilder<AnalyticsEvent> builder)
    {
        builder.ToTable("analytics_events");
        builder.HasKey(x => x.Id);
        builder.Property(x => x.Id).HasColumnName("id");
        builder.Property(x => x.EventName).HasColumnName("event_name").HasMaxLength(100).IsRequired();
        builder.Property(x => x.PropertiesJson).HasColumnName("properties_json").HasColumnType("jsonb");
        builder.Property(x => x.SessionId).HasColumnName("session_id").HasMaxLength(64);
        builder.Property(x => x.UserId).HasColumnName("user_id");
        builder.Property(x => x.IpAddress).HasColumnName("ip_address").HasMaxLength(45);
        builder.Property(x => x.CreatedAt).HasColumnName("created_at");

        builder.HasIndex(x => new { x.EventName, x.CreatedAt }).HasDatabaseName("idx_analytics_events_name");
        builder.HasIndex(x => x.CreatedAt).HasDatabaseName("idx_analytics_events_created_at");
    }
}
```

- [ ] **Step 7: Build verify Infrastructure persistence**

```bash
dotnet build src/TrafficVioCheck.Infrastructure/TrafficVioCheck.Infrastructure.csproj
```

Expected: `Build succeeded. 0 Error(s)`

---

### Task 7: Infrastructure layer — Services

**Files:**
- Create: `src/TrafficVioCheck.Infrastructure/Cache/RedisCacheService.cs`
- Create: `src/TrafficVioCheck.Infrastructure/ExternalApis/MockViolationProvider.cs`
- Create: `src/TrafficVioCheck.Infrastructure/ExternalApis/VnPartnerViolationProvider.cs`
- Create: `src/TrafficVioCheck.Infrastructure/Email/ResendEmailService.cs`
- Create: `src/TrafficVioCheck.Infrastructure/BackgroundJobs/NotificationJob.cs`
- Create: `src/TrafficVioCheck.Infrastructure/DependencyInjection.cs`

- [ ] **Step 1: Tạo RedisCacheService**

`src/TrafficVioCheck.Infrastructure/Cache/RedisCacheService.cs`:
```csharp
using System.Text.Json;
using Microsoft.Extensions.Caching.Distributed;
using TrafficVioCheck.Domain.Interfaces;

namespace TrafficVioCheck.Infrastructure.Cache;

public class RedisCacheService : ICacheService
{
    private readonly IDistributedCache _cache;

    public RedisCacheService(IDistributedCache cache)
    {
        _cache = cache;
    }

    public async Task<T?> GetAsync<T>(string key, CancellationToken ct = default) where T : class
    {
        var json = await _cache.GetStringAsync(key, ct);
        return json is null ? null : JsonSerializer.Deserialize<T>(json);
    }

    public async Task SetAsync<T>(string key, T value, TimeSpan expiry, CancellationToken ct = default) where T : class
    {
        var json = JsonSerializer.Serialize(value);
        var options = new DistributedCacheEntryOptions { AbsoluteExpirationRelativeToNow = expiry };
        await _cache.SetStringAsync(key, json, options, ct);
    }

    public async Task RemoveAsync(string key, CancellationToken ct = default)
    {
        await _cache.RemoveAsync(key, ct);
    }
}
```

- [ ] **Step 2: Tạo MockViolationProvider**

`src/TrafficVioCheck.Infrastructure/ExternalApis/MockViolationProvider.cs`:
```csharp
using TrafficVioCheck.Domain.Interfaces;

namespace TrafficVioCheck.Infrastructure.ExternalApis;

/// <summary>
/// Mock provider dùng trong development và testing.
/// Trả về vi phạm giả cho biển số 51A-12345, empty list cho biển số khác.
/// </summary>
public class MockViolationProvider : IViolationProvider
{
    public Task<ViolationProviderResult> GetViolationsAsync(string bienSo, CancellationToken ct = default)
    {
        var violations = bienSo.ToUpperInvariant() == "51A-12345"
            ? new List<ViolationItem>
            {
                new(
                    Id: "vio_mock001",
                    NgayPhat: new DateOnly(2026, 3, 10),
                    LoaiViPham: "Vượt đèn đỏ",
                    DiaDiem: "Ngã tư Hàng Xanh, Q.Bình Thạnh, TP.HCM",
                    MucPhat: 800_000,
                    DonVi: "CA TP.HCM",
                    TrangThai: "CHUA_NOP_PHAT",
                    SoQuyetDinh: "QD-001234/2026"
                )
            }
            : new List<ViolationItem>();

        return Task.FromResult(new ViolationProviderResult(bienSo, violations));
    }
}
```

- [ ] **Step 3: Tạo VnPartnerViolationProvider (stub)**

`src/TrafficVioCheck.Infrastructure/ExternalApis/VnPartnerViolationProvider.cs`:
```csharp
using TrafficVioCheck.Domain.Interfaces;

namespace TrafficVioCheck.Infrastructure.ExternalApis;

/// <summary>
/// Stub cho partner API thực. Sẽ implement khi có credentials từ đối tác.
/// </summary>
public class VnPartnerViolationProvider : IViolationProvider
{
    private readonly HttpClient _httpClient;

    public VnPartnerViolationProvider(HttpClient httpClient)
    {
        _httpClient = httpClient;
    }

    public Task<ViolationProviderResult> GetViolationsAsync(string bienSo, CancellationToken ct = default)
    {
        // TODO: Implement khi có partner API credentials
        // 1. Gọi HTTP endpoint của đối tác
        // 2. Parse response JSON
        // 3. Map sang ViolationProviderResult
        throw new NotImplementedException("Partner API chưa được tích hợp. Dùng MockViolationProvider trong development.");
    }
}
```

- [ ] **Step 4: Tạo ResendEmailService**

`src/TrafficVioCheck.Infrastructure/Email/ResendEmailService.cs`:
```csharp
using System.Text;
using System.Text.Json;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging;
using TrafficVioCheck.Domain.Interfaces;

namespace TrafficVioCheck.Infrastructure.Email;

public class ResendEmailService : IEmailService
{
    private readonly HttpClient _httpClient;
    private readonly ILogger<ResendEmailService> _logger;
    private readonly string _fromAddress;

    public ResendEmailService(HttpClient httpClient, IConfiguration config, ILogger<ResendEmailService> logger)
    {
        _httpClient = httpClient;
        _logger = logger;
        _fromAddress = config["Email:FromAddress"] ?? "noreply@trafficviocheck.vn";
    }

    public async Task SendAsync(EmailMessage message, CancellationToken ct = default)
    {
        var payload = new
        {
            from = $"{message.FromName ?? "TrafficVioCheck"} <{_fromAddress}>",
            to = new[] { message.To },
            subject = message.Subject,
            html = message.HtmlBody
        };

        var content = new StringContent(JsonSerializer.Serialize(payload), Encoding.UTF8, "application/json");

        var response = await _httpClient.PostAsync("emails", content, ct);

        if (!response.IsSuccessStatusCode)
        {
            var error = await response.Content.ReadAsStringAsync(ct);
            _logger.LogError("Resend API error {StatusCode}: {Error}", response.StatusCode, error);
            throw new InvalidOperationException($"Gửi email thất bại: {response.StatusCode}");
        }

        _logger.LogInformation("Email sent to {To} with subject '{Subject}'", message.To, message.Subject);
    }
}
```

- [ ] **Step 5: Tạo NotificationJob (IHostedService)**

`src/TrafficVioCheck.Infrastructure/BackgroundJobs/NotificationJob.cs`:
```csharp
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;
using TrafficVioCheck.Domain.Interfaces;
using TrafficVioCheck.Infrastructure.Persistence;

namespace TrafficVioCheck.Infrastructure.BackgroundJobs;

/// <summary>
/// Background job chạy mỗi giờ, kiểm tra vi phạm mới cho các active subscriptions
/// và gửi email thông báo.
/// </summary>
public class NotificationJob : BackgroundService
{
    private readonly IServiceScopeFactory _scopeFactory;
    private readonly ILogger<NotificationJob> _logger;
    private static readonly TimeSpan Interval = TimeSpan.FromHours(1);

    public NotificationJob(IServiceScopeFactory scopeFactory, ILogger<NotificationJob> logger)
    {
        _scopeFactory = scopeFactory;
        _logger = logger;
    }

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        _logger.LogInformation("NotificationJob started");

        while (!stoppingToken.IsCancellationRequested)
        {
            try
            {
                await ProcessNotificationsAsync(stoppingToken);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error in NotificationJob");
            }

            await Task.Delay(Interval, stoppingToken);
        }
    }

    private async Task ProcessNotificationsAsync(CancellationToken ct)
    {
        using var scope = _scopeFactory.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        var provider = scope.ServiceProvider.GetRequiredService<IViolationProvider>();
        var emailService = scope.ServiceProvider.GetRequiredService<IEmailService>();

        var activeSubscriptions = await db.Subscriptions
            .Where(s => s.IsActive)
            .ToListAsync(ct);

        _logger.LogInformation("Processing {Count} active subscriptions", activeSubscriptions.Count);

        foreach (var sub in activeSubscriptions)
        {
            try
            {
                var result = await provider.GetViolationsAsync(sub.BienSo, ct);
                var unpaidCount = result.Violations.Count(v => v.TrangThai == "CHUA_NOP_PHAT");

                if (unpaidCount > 0 && (sub.NotifiedAt == null || sub.NotifiedAt < DateTimeOffset.UtcNow.AddHours(-24)))
                {
                    await emailService.SendAsync(new EmailMessage(
                        To: sub.Email,
                        Subject: $"[TrafficVioCheck] Biển số {sub.BienSo} có {unpaidCount} vi phạm chưa nộp phạt",
                        HtmlBody: $"<p>Biển số <strong>{sub.BienSo}</strong> hiện có <strong>{unpaidCount}</strong> vi phạm chưa nộp phạt.</p><p>Vui lòng truy cập website để xem chi tiết.</p>"
                    ), ct);

                    sub.NotifiedAt = DateTimeOffset.UtcNow;
                    await db.SaveChangesAsync(ct);
                }
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error processing subscription {Id} for plate {BienSo}", sub.Id, sub.BienSo);
            }
        }
    }
}
```

- [ ] **Step 6: Tạo Infrastructure DependencyInjection**

`src/TrafficVioCheck.Infrastructure/DependencyInjection.cs`:
```csharp
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using TrafficVioCheck.Domain.Interfaces;
using TrafficVioCheck.Infrastructure.BackgroundJobs;
using TrafficVioCheck.Infrastructure.Cache;
using TrafficVioCheck.Infrastructure.Email;
using TrafficVioCheck.Infrastructure.ExternalApis;
using TrafficVioCheck.Infrastructure.Persistence;

namespace TrafficVioCheck.Infrastructure;

public static class DependencyInjection
{
    public static IServiceCollection AddInfrastructure(this IServiceCollection services, IConfiguration config)
    {
        // Database
        services.AddDbContext<AppDbContext>(options =>
            options.UseNpgsql(config.GetConnectionString("DefaultConnection"),
                npgsql => npgsql.MigrationsAssembly(typeof(AppDbContext).Assembly.FullName)));

        // Identity
        services.AddIdentityCore<ApplicationUser>(options =>
        {
            options.Password.RequireDigit = true;
            options.Password.RequiredLength = 8;
            options.Password.RequireUppercase = true;
            options.Password.RequireNonAlphanumeric = false;
            options.User.RequireUniqueEmail = true;
        })
        .AddEntityFrameworkStores<AppDbContext>();

        // Redis Cache
        services.AddStackExchangeRedisCache(options =>
        {
            options.Configuration = config.GetConnectionString("Redis");
        });
        services.AddScoped<ICacheService, RedisCacheService>();

        // Violation Provider — dùng Mock trong Development, Partner trong Production
        var useMock = config.GetValue<bool>("Features:UseMockViolationProvider");
        if (useMock)
        {
            services.AddScoped<IViolationProvider, MockViolationProvider>();
        }
        else
        {
            services.AddHttpClient<IViolationProvider, VnPartnerViolationProvider>(client =>
            {
                client.BaseAddress = new Uri(config["PartnerApi:BaseUrl"] ?? "https://api.partner.vn/");
                client.DefaultRequestHeaders.Add("X-Api-Key", config["PartnerApi:ApiKey"]);
            });
        }

        // Email Service (Resend)
        services.AddHttpClient<IEmailService, ResendEmailService>(client =>
        {
            client.BaseAddress = new Uri("https://api.resend.com/");
            client.DefaultRequestHeaders.Authorization =
                new System.Net.Http.Headers.AuthenticationHeaderValue("Bearer", config["Email:ResendApiKey"]);
        });

        // Background Jobs
        services.AddHostedService<NotificationJob>();

        return services;
    }
}
```

- [ ] **Step 7: Build verify Infrastructure**

```bash
dotnet build src/TrafficVioCheck.Infrastructure/TrafficVioCheck.Infrastructure.csproj
```

Expected: `Build succeeded. 0 Error(s)`

- [ ] **Step 8: Commit**

```bash
git add -A
git commit -m "feat: add infrastructure layer — persistence, cache, external APIs, notification job"
```

---

### Task 8: WebApi layer — Program.cs, Middleware, Controllers

**Files:**
- Create: `src/TrafficVioCheck.WebApi/appsettings.json`
- Create: `src/TrafficVioCheck.WebApi/appsettings.Development.json`
- Modify: `src/TrafficVioCheck.WebApi/Program.cs`
- Create: `src/TrafficVioCheck.WebApi/Middleware/ExceptionHandlingMiddleware.cs`
- Create: `src/TrafficVioCheck.WebApi/Controllers/BaseController.cs`
- Create: `src/TrafficVioCheck.WebApi/Controllers/TracCuuController.cs`
- Create: `src/TrafficVioCheck.WebApi/Controllers/AuthController.cs`
- Create: `src/TrafficVioCheck.WebApi/Controllers/UsersController.cs`
- Create: `src/TrafficVioCheck.WebApi/Controllers/SubscriptionsController.cs`
- Create: `src/TrafficVioCheck.WebApi/Controllers/BlogController.cs`
- Create: `src/TrafficVioCheck.WebApi/Controllers/AnalyticsController.cs`
- Create: `src/TrafficVioCheck.WebApi/Controllers/HealthController.cs`

- [ ] **Step 1: Tạo appsettings.json**

`src/TrafficVioCheck.WebApi/appsettings.json`:
```json
{
  "Logging": {
    "LogLevel": {
      "Default": "Information",
      "Microsoft.AspNetCore": "Warning"
    }
  },
  "AllowedHosts": "*",
  "ConnectionStrings": {
    "DefaultConnection": "",
    "Redis": ""
  },
  "Jwt": {
    "SecretKey": "",
    "Issuer": "TrafficVioCheck",
    "Audience": "TrafficVioCheck",
    "AccessTokenExpiryMinutes": 15,
    "RefreshTokenExpiryDays": 30
  },
  "Email": {
    "ResendApiKey": "",
    "FromAddress": "noreply@trafficviocheck.vn"
  },
  "PartnerApi": {
    "BaseUrl": "",
    "ApiKey": ""
  },
  "Features": {
    "UseMockViolationProvider": false
  },
  "Sentry": {
    "Dsn": ""
  }
}
```

`src/TrafficVioCheck.WebApi/appsettings.Development.json`:
```json
{
  "Logging": {
    "LogLevel": {
      "Default": "Debug",
      "Microsoft.AspNetCore": "Information"
    }
  },
  "ConnectionStrings": {
    "DefaultConnection": "Host=localhost;Port=5432;Database=trafficviocheck_dev;Username=dev;Password=dev123",
    "Redis": "localhost:6379"
  },
  "Features": {
    "UseMockViolationProvider": true
  }
}
```

- [ ] **Step 2: Tạo ExceptionHandlingMiddleware**

`src/TrafficVioCheck.WebApi/Middleware/ExceptionHandlingMiddleware.cs`:
```csharp
using System.Net;
using System.Text.Json;
using TrafficVioCheck.Application.Common.Models;
using TrafficVioCheck.Domain.Exceptions;

namespace TrafficVioCheck.WebApi.Middleware;

public class ExceptionHandlingMiddleware
{
    private readonly RequestDelegate _next;
    private readonly ILogger<ExceptionHandlingMiddleware> _logger;

    public ExceptionHandlingMiddleware(RequestDelegate next, ILogger<ExceptionHandlingMiddleware> logger)
    {
        _next = next;
        _logger = logger;
    }

    public async Task InvokeAsync(HttpContext context)
    {
        try
        {
            await _next(context);
        }
        catch (Exception ex)
        {
            await HandleExceptionAsync(context, ex);
        }
    }

    private async Task HandleExceptionAsync(HttpContext context, Exception exception)
    {
        _logger.LogError(exception, "Unhandled exception: {Message}", exception.Message);

        var (statusCode, code, message) = exception switch
        {
            NotFoundException e => (HttpStatusCode.NotFound, e.Code, e.Message),
            DomainException e => (HttpStatusCode.BadRequest, e.Code, e.Message),
            UnauthorizedAccessException => (HttpStatusCode.Unauthorized, "UNAUTHORIZED", "Bạn không có quyền thực hiện thao tác này."),
            _ => (HttpStatusCode.InternalServerError, "INTERNAL_ERROR", "Đã có lỗi xảy ra. Vui lòng thử lại sau.")
        };

        var response = ApiResponse<object>.Fail(code, message);
        context.Response.ContentType = "application/json";
        context.Response.StatusCode = (int)statusCode;

        var json = JsonSerializer.Serialize(response, new JsonSerializerOptions { PropertyNamingPolicy = JsonNamingPolicy.CamelCase });
        await context.Response.WriteAsync(json);
    }
}
```

- [ ] **Step 3: Tạo BaseController**

`src/TrafficVioCheck.WebApi/Controllers/BaseController.cs`:
```csharp
using MediatR;
using Microsoft.AspNetCore.Mvc;

namespace TrafficVioCheck.WebApi.Controllers;

[ApiController]
[Route("api/[controller]")]
[Produces("application/json")]
public abstract class BaseController : ControllerBase
{
    private ISender? _mediator;
    protected ISender Mediator => _mediator ??= HttpContext.RequestServices.GetRequiredService<ISender>();
}
```

- [ ] **Step 4: Tạo TracCuuController**

`src/TrafficVioCheck.WebApi/Controllers/TracCuuController.cs`:
```csharp
using Microsoft.AspNetCore.Mvc;
using TrafficVioCheck.Application.Features.TracCuu.Queries.GetViolations;

namespace TrafficVioCheck.WebApi.Controllers;

/// <summary>Tra cứu phạt nguội theo biển số xe</summary>
[Route("api/tracuu")]
public class TracCuuController : BaseController
{
    /// <summary>Tra cứu vi phạm theo biển số</summary>
    /// <param name="bienso">Biển số xe, ví dụ: 51A-12345</param>
    [HttpGet]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status503ServiceUnavailable)]
    public async Task<IActionResult> GetViolations([FromQuery] string bienso, CancellationToken ct)
    {
        var result = await Mediator.Send(new GetViolationsQuery(bienso), ct);
        return result.Success ? Ok(result) : BadRequest(result);
    }
}
```

- [ ] **Step 5: Tạo skeleton controllers**

`src/TrafficVioCheck.WebApi/Controllers/AuthController.cs`:
```csharp
using Microsoft.AspNetCore.Mvc;

namespace TrafficVioCheck.WebApi.Controllers;

/// <summary>Xác thực và quản lý phiên đăng nhập</summary>
[Route("api/auth")]
public class AuthController : BaseController
{
    /// <summary>Đăng ký tài khoản mới</summary>
    [HttpPost("register")]
    public Task<IActionResult> Register() => Task.FromResult<IActionResult>(StatusCode(501));

    /// <summary>Đăng nhập</summary>
    [HttpPost("login")]
    public Task<IActionResult> Login() => Task.FromResult<IActionResult>(StatusCode(501));

    /// <summary>Gia hạn access token</summary>
    [HttpPost("refresh")]
    public Task<IActionResult> Refresh() => Task.FromResult<IActionResult>(StatusCode(501));

    /// <summary>Đăng xuất</summary>
    [HttpPost("logout")]
    public Task<IActionResult> Logout() => Task.FromResult<IActionResult>(StatusCode(501));
}
```

`src/TrafficVioCheck.WebApi/Controllers/UsersController.cs`:
```csharp
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace TrafficVioCheck.WebApi.Controllers;

/// <summary>Quản lý tài khoản người dùng</summary>
[Route("api/users")]
[Authorize]
public class UsersController : BaseController
{
    /// <summary>Lấy thông tin tài khoản đang đăng nhập</summary>
    [HttpGet("me")]
    public Task<IActionResult> GetMe() => Task.FromResult<IActionResult>(StatusCode(501));

    /// <summary>Cập nhật thông tin cá nhân</summary>
    [HttpPut("me")]
    public Task<IActionResult> UpdateMe() => Task.FromResult<IActionResult>(StatusCode(501));

    /// <summary>Lấy danh sách biển số đã lưu</summary>
    [HttpGet("me/bienso")]
    public Task<IActionResult> GetPlates() => Task.FromResult<IActionResult>(StatusCode(501));

    /// <summary>Thêm biển số vào danh sách theo dõi</summary>
    [HttpPost("me/bienso")]
    public Task<IActionResult> AddPlate() => Task.FromResult<IActionResult>(StatusCode(501));

    /// <summary>Xóa biển số khỏi danh sách theo dõi</summary>
    [HttpDelete("me/bienso/{id}")]
    public Task<IActionResult> RemovePlate(Guid id) => Task.FromResult<IActionResult>(StatusCode(501));
}
```

`src/TrafficVioCheck.WebApi/Controllers/SubscriptionsController.cs`:
```csharp
using Microsoft.AspNetCore.Mvc;

namespace TrafficVioCheck.WebApi.Controllers;

/// <summary>Đăng ký nhận thông báo phạt nguội qua email</summary>
[Route("api/subscriptions")]
public class SubscriptionsController : BaseController
{
    /// <summary>Đăng ký theo dõi biển số</summary>
    [HttpPost]
    public Task<IActionResult> Subscribe() => Task.FromResult<IActionResult>(StatusCode(501));

    /// <summary>Lấy danh sách subscription theo email</summary>
    [HttpGet]
    public Task<IActionResult> GetByEmail([FromQuery] string email) => Task.FromResult<IActionResult>(StatusCode(501));

    /// <summary>Hủy đăng ký</summary>
    [HttpDelete("{id}")]
    public Task<IActionResult> Unsubscribe(Guid id, [FromQuery] string token) => Task.FromResult<IActionResult>(StatusCode(501));
}
```

`src/TrafficVioCheck.WebApi/Controllers/BlogController.cs`:
```csharp
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace TrafficVioCheck.WebApi.Controllers;

/// <summary>Quản lý bài viết blog</summary>
[Route("api/blog")]
public class BlogController : BaseController
{
    /// <summary>Lấy danh sách bài viết đã published</summary>
    [HttpGet("posts")]
    public Task<IActionResult> GetPosts([FromQuery] int page = 1, [FromQuery] int pageSize = 10) =>
        Task.FromResult<IActionResult>(StatusCode(501));

    /// <summary>Lấy chi tiết bài viết theo slug</summary>
    [HttpGet("posts/{slug}")]
    public Task<IActionResult> GetPost(string slug) => Task.FromResult<IActionResult>(StatusCode(501));

    /// <summary>Tạo bài viết mới (Admin only)</summary>
    [HttpPost("posts")]
    [Authorize(Roles = "Admin")]
    public Task<IActionResult> CreatePost() => Task.FromResult<IActionResult>(StatusCode(501));

    /// <summary>Cập nhật bài viết (Admin only)</summary>
    [HttpPut("posts/{id}")]
    [Authorize(Roles = "Admin")]
    public Task<IActionResult> UpdatePost(Guid id) => Task.FromResult<IActionResult>(StatusCode(501));

    /// <summary>Xóa bài viết (Admin only)</summary>
    [HttpDelete("posts/{id}")]
    [Authorize(Roles = "Admin")]
    public Task<IActionResult> DeletePost(Guid id) => Task.FromResult<IActionResult>(StatusCode(501));
}
```

`src/TrafficVioCheck.WebApi/Controllers/AnalyticsController.cs`:
```csharp
using Microsoft.AspNetCore.Mvc;

namespace TrafficVioCheck.WebApi.Controllers;

/// <summary>Server-side event tracking</summary>
[Route("api/analytics")]
public class AnalyticsController : BaseController
{
    /// <summary>Ghi lại sự kiện analytics từ frontend</summary>
    [HttpPost("events")]
    public Task<IActionResult> TrackEvent() => Task.FromResult<IActionResult>(Accepted(new { accepted = true }));
}
```

`src/TrafficVioCheck.WebApi/Controllers/HealthController.cs`:
```csharp
using Microsoft.AspNetCore.Mvc;
using Microsoft.Extensions.Diagnostics.HealthChecks;

namespace TrafficVioCheck.WebApi.Controllers;

/// <summary>Health check endpoints</summary>
[Route("api/health")]
public class HealthController : BaseController
{
    private readonly HealthCheckService _healthCheck;

    public HealthController(HealthCheckService healthCheck)
    {
        _healthCheck = healthCheck;
    }

    /// <summary>Kiểm tra trạng thái toàn bộ hệ thống</summary>
    [HttpGet]
    public async Task<IActionResult> GetHealth(CancellationToken ct)
    {
        var report = await _healthCheck.CheckHealthAsync(ct);
        var status = report.Status == HealthStatus.Healthy ? "healthy" : "degraded";

        var result = new
        {
            status,
            version = "1.0.0",
            timestamp = DateTimeOffset.UtcNow,
            checks = report.Entries.ToDictionary(
                e => e.Key,
                e => e.Value.Status == HealthStatus.Healthy ? "ok" : "error"
            )
        };

        return report.Status == HealthStatus.Healthy ? Ok(result) : StatusCode(503, result);
    }
}
```

- [ ] **Step 6: Viết Program.cs**

Xóa nội dung cũ trong `src/TrafficVioCheck.WebApi/Program.cs` và thay bằng:

```csharp
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.IdentityModel.Tokens;
using Scalar.AspNetCore;
using Serilog;
using System.Text;
using TrafficVioCheck.Application;
using TrafficVioCheck.Infrastructure;
using TrafficVioCheck.WebApi.Middleware;

var builder = WebApplication.CreateBuilder(args);

// Serilog
Log.Logger = new LoggerConfiguration()
    .ReadFrom.Configuration(builder.Configuration)
    .Enrich.FromLogContext()
    .WriteTo.Console()
    .WriteTo.File("logs/trafficviocheck-.log", rollingInterval: RollingInterval.Day)
    .CreateLogger();

builder.Host.UseSerilog();

// Application + Infrastructure layers
builder.Services.AddApplication();
builder.Services.AddInfrastructure(builder.Configuration);

// Controllers
builder.Services.AddControllers();

// OpenAPI / Scalar
builder.Services.AddOpenApi();

// JWT Authentication
var jwtKey = builder.Configuration["Jwt:SecretKey"]
    ?? throw new InvalidOperationException("Jwt:SecretKey is not configured");

builder.Services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
    .AddJwtBearer(options =>
    {
        options.TokenValidationParameters = new TokenValidationParameters
        {
            ValidateIssuerSigningKey = true,
            IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwtKey)),
            ValidateIssuer = true,
            ValidIssuer = builder.Configuration["Jwt:Issuer"],
            ValidateAudience = true,
            ValidAudience = builder.Configuration["Jwt:Audience"],
            ValidateLifetime = true,
            ClockSkew = TimeSpan.Zero
        };
    });

builder.Services.AddAuthorization();

// CORS
builder.Services.AddCors(options =>
{
    options.AddPolicy("FrontendPolicy", policy =>
    {
        policy.WithOrigins(
                "https://phatnguoi.vn",
                "https://*.vercel.app",
                "http://localhost:3000")
            .AllowAnyMethod()
            .AllowAnyHeader()
            .AllowCredentials();
    });
});

// Health Checks
builder.Services.AddHealthChecks()
    .AddNpgSql(builder.Configuration.GetConnectionString("DefaultConnection")!)
    .AddRedis(builder.Configuration.GetConnectionString("Redis")!);

// Rate Limiting
builder.Services.AddRateLimiter(options =>
{
    options.AddSlidingWindowLimiter("tracuu-anonymous", opt =>
    {
        opt.Window = TimeSpan.FromMinutes(1);
        opt.SegmentsPerWindow = 6;
        opt.PermitLimit = 10;
        opt.QueueLimit = 0;
    });
});

// Sentry
builder.WebHost.UseSentry(o =>
{
    o.Dsn = builder.Configuration["Sentry:Dsn"];
    o.TracesSampleRate = builder.Environment.IsProduction() ? 0.1 : 1.0;
});

var app = builder.Build();

// Middleware pipeline
app.UseMiddleware<ExceptionHandlingMiddleware>();
app.UseSerilogRequestLogging();
app.UseCors("FrontendPolicy");
app.UseHttpsRedirection();
app.UseAuthentication();
app.UseAuthorization();
app.UseRateLimiter();

// Scalar API docs (development only)
if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();
    app.MapScalarApiReference(options =>
    {
        options.WithTitle("TrafficVioCheck API");
        options.WithTheme(ScalarTheme.Purple);
    });
}

app.MapControllers();

app.Run();

// Để WebApplicationFactory có thể access trong tests
public partial class Program { }
```

- [ ] **Step 7: Cài thêm health check packages**

```bash
dotnet add src/TrafficVioCheck.WebApi/TrafficVioCheck.WebApi.csproj package AspNetCore.HealthChecks.NpgSql
dotnet add src/TrafficVioCheck.WebApi/TrafficVioCheck.WebApi.csproj package AspNetCore.HealthChecks.Redis
```

- [ ] **Step 8: Build verify toàn bộ solution**

```bash
dotnet build TrafficVioCheck.sln
```

Expected: `Build succeeded. 0 Error(s)`

- [ ] **Step 9: Commit**

```bash
git add -A
git commit -m "feat: add WebApi layer — Program.cs, middleware, all controllers"
```

---

### Task 9: Unit tests cho TracCuu feature

**Files:**
- Create: `tests/TrafficVioCheck.Application.Tests/Features/TracCuu/GetViolationsQueryHandlerTests.cs`

- [ ] **Step 1: Viết unit tests**

`tests/TrafficVioCheck.Application.Tests/Features/TracCuu/GetViolationsQueryHandlerTests.cs`:
```csharp
using FluentAssertions;
using Moq;
using TrafficVioCheck.Application.Features.TracCuu.Dtos;
using TrafficVioCheck.Application.Features.TracCuu.Queries.GetViolations;
using TrafficVioCheck.Domain.Interfaces;

namespace TrafficVioCheck.Application.Tests.Features.TracCuu;

public class GetViolationsQueryHandlerTests
{
    private readonly Mock<IViolationProvider> _providerMock = new();
    private readonly Mock<ICacheService> _cacheMock = new();
    private readonly GetViolationsQueryHandler _handler;

    public GetViolationsQueryHandlerTests()
    {
        _handler = new GetViolationsQueryHandler(_providerMock.Object, _cacheMock.Object);
    }

    [Fact]
    public async Task Handle_CacheHit_ReturnsCachedResult()
    {
        // Arrange
        var bienSo = "51A-12345";
        var cached = new ViolationResultDto(
            BienSo: bienSo,
            Violations: [],
            TotalViolations: 0,
            TotalUnpaid: 0,
            FromCache: false,
            CachedAt: null
        );

        _cacheMock.Setup(c => c.GetAsync<ViolationResultDto>($"tracuu:{bienSo}", default))
            .ReturnsAsync(cached);

        // Act
        var result = await _handler.Handle(new GetViolationsQuery(bienSo), default);

        // Assert
        result.Success.Should().BeTrue();
        result.Data!.FromCache.Should().BeTrue();
        result.Data.BienSo.Should().Be(bienSo);
        _providerMock.Verify(p => p.GetViolationsAsync(It.IsAny<string>(), default), Times.Never);
    }

    [Fact]
    public async Task Handle_CacheMiss_CallsProviderAndSetsCache()
    {
        // Arrange
        var bienSo = "51A-12345";
        var providerResult = new ViolationProviderResult(bienSo, [
            new ViolationItem("vio_001", new DateOnly(2026, 3, 10), "Vượt đèn đỏ",
                "Ngã tư Hàng Xanh", 800_000, "CA TP.HCM", "CHUA_NOP_PHAT", "QD-001/2026")
        ]);

        _cacheMock.Setup(c => c.GetAsync<ViolationResultDto>($"tracuu:{bienSo}", default))
            .ReturnsAsync((ViolationResultDto?)null);

        _providerMock.Setup(p => p.GetViolationsAsync(bienSo, default))
            .ReturnsAsync(providerResult);

        // Act
        var result = await _handler.Handle(new GetViolationsQuery(bienSo), default);

        // Assert
        result.Success.Should().BeTrue();
        result.Data!.FromCache.Should().BeFalse();
        result.Data.TotalViolations.Should().Be(1);
        result.Data.TotalUnpaid.Should().Be(1);

        _cacheMock.Verify(c => c.SetAsync(
            $"tracuu:{bienSo}",
            It.IsAny<ViolationResultDto>(),
            TimeSpan.FromHours(4),
            default), Times.Once);
    }

    [Fact]
    public async Task Handle_NormalizesPlateToUppercase()
    {
        // Arrange — biển số viết thường
        var bienSo = "51a-12345";
        var providerResult = new ViolationProviderResult("51A-12345", []);

        _cacheMock.Setup(c => c.GetAsync<ViolationResultDto>("tracuu:51A-12345", default))
            .ReturnsAsync((ViolationResultDto?)null);

        _providerMock.Setup(p => p.GetViolationsAsync("51A-12345", default))
            .ReturnsAsync(providerResult);

        // Act
        var result = await _handler.Handle(new GetViolationsQuery(bienSo), default);

        // Assert
        result.Data!.BienSo.Should().Be("51A-12345");
        _providerMock.Verify(p => p.GetViolationsAsync("51A-12345", default), Times.Once);
    }
}
```

- [ ] **Step 2: Chạy tests**

```bash
dotnet test tests/TrafficVioCheck.Application.Tests/TrafficVioCheck.Application.Tests.csproj --logger "console;verbosity=detailed"
```

Expected:
```
Passed! - Failed: 0, Passed: 3, Skipped: 0
```

- [ ] **Step 3: Commit**

```bash
git add -A
git commit -m "test: add unit tests for GetViolations query handler"
```

---

### Task 10: Docker Compose và env files

**Files:**
- Create: `docker-compose.dev.yml`
- Create: `.env.example`

- [ ] **Step 1: Tạo docker-compose.dev.yml**

`docker-compose.dev.yml` (tại root `D:\WorkPersonal\Projects\Wed-phat-nguoi\be`):
```yaml
services:
  postgres:
    image: postgres:16-alpine
    container_name: trafficviocheck_postgres
    environment:
      POSTGRES_DB: trafficviocheck_dev
      POSTGRES_USER: dev
      POSTGRES_PASSWORD: dev123
    ports:
      - "5432:5432"
    volumes:
      - postgres_data:/var/lib/postgresql/data
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U dev -d trafficviocheck_dev"]
      interval: 10s
      timeout: 5s
      retries: 5

  redis:
    image: redis:7-alpine
    container_name: trafficviocheck_redis
    ports:
      - "6379:6379"
    command: redis-server --appendonly yes
    volumes:
      - redis_data:/data
    healthcheck:
      test: ["CMD", "redis-cli", "ping"]
      interval: 10s
      timeout: 5s
      retries: 5

volumes:
  postgres_data:
  redis_data:
```

- [ ] **Step 2: Tạo .env.example**

`.env.example`:
```env
# Database
CONNECTIONSTRINGS__DEFAULTCONNECTION=Host=localhost;Port=5432;Database=trafficviocheck_dev;Username=dev;Password=dev123
CONNECTIONSTRINGS__REDIS=localhost:6379

# JWT
JWT__SECRETKEY=your-super-secret-key-minimum-32-chars-here
JWT__ISSUER=TrafficVioCheck
JWT__AUDIENCE=TrafficVioCheck
JWT__ACCESSTOKENEXPIRYMINUTES=15
JWT__REFRESHTOKENEXPIRYDAYS=30

# Email (Resend)
EMAIL__RESENDAPIKEY=re_xxxxxxxxxxxxxxxxxxxx
EMAIL__FROMADDRESS=noreply@trafficviocheck.vn

# Partner API
PARTNERAPI__BASEURL=https://api.partner.vn/
PARTNERAPI__APIKEY=your-partner-api-key

# Feature flags
FEATURES__USEMOCKVIOLATIONPROVIDER=true

# Sentry (optional)
SENTRY__DSN=
```

- [ ] **Step 3: Commit**

```bash
git add -A
git commit -m "chore: add docker-compose.dev.yml and .env.example"
```

---

### Task 11: Tạo EF migration và build final verify

**Files:**
- Create: `src/TrafficVioCheck.Infrastructure/Persistence/Migrations/` (generated)

- [ ] **Step 1: Khởi động Docker services**

```bash
docker compose -f docker-compose.dev.yml up -d
```

Expected: PostgreSQL và Redis containers đang chạy.

- [ ] **Step 2: Tạo initial migration**

```bash
dotnet ef migrations add InitialCreate \
  --project src/TrafficVioCheck.Infrastructure/TrafficVioCheck.Infrastructure.csproj \
  --startup-project src/TrafficVioCheck.WebApi/TrafficVioCheck.WebApi.csproj \
  --output-dir Persistence/Migrations
```

Expected: Migration files được tạo trong `Persistence/Migrations/`.

- [ ] **Step 3: Apply migration**

```bash
dotnet ef database update \
  --project src/TrafficVioCheck.Infrastructure/TrafficVioCheck.Infrastructure.csproj \
  --startup-project src/TrafficVioCheck.WebApi/TrafficVioCheck.WebApi.csproj
```

Expected: Database schema được tạo thành công.

- [ ] **Step 4: Final build và test**

```bash
dotnet build TrafficVioCheck.sln
dotnet test TrafficVioCheck.sln --logger "console;verbosity=minimal"
```

Expected:
```
Build succeeded. 0 Error(s)
Passed! - Failed: 0, Passed: 3, Skipped: 0
```

- [ ] **Step 5: Test API chạy được**

```bash
dotnet run --project src/TrafficVioCheck.WebApi/TrafficVioCheck.WebApi.csproj
```

Mở browser: `http://localhost:5000/scalar/v1`

Expected: Scalar API docs hiển thị với 7 controllers và các endpoints.

Test endpoint:
```
GET http://localhost:5000/api/tracuu?bienso=51A-12345
```

Expected response:
```json
{
  "success": true,
  "data": {
    "bienSo": "51A-12345",
    "violations": [{ "id": "vio_mock001", ... }],
    "totalViolations": 1,
    "totalUnpaid": 1,
    "fromCache": false,
    "cachedAt": null
  }
}
```

- [ ] **Step 6: Commit**

```bash
git add -A
git commit -m "feat: add EF initial migration and verify full stack works"
```

---

### Task 12: Update tài liệu

**Files:**
- Modify: `d:/WorkPersonal/Projects/Wed-phat-nguoi/docs/02-architecture/tech-stack.md`
- Modify: `d:/WorkPersonal/Projects/Wed-phat-nguoi/docs/02-architecture/system-design.md`
- Modify: `d:/WorkPersonal/Projects/Wed-phat-nguoi/docs/superpowers/plans/2026-04-13-00-master-plan.md`
- Modify: `d:/WorkPersonal/Projects/Wed-phat-nguoi/docs/superpowers/plans/2026-04-13-01-infrastructure-setup.md`

- [ ] **Step 1: Cập nhật tech-stack.md**

Trong `tech-stack.md`, cập nhật các phần:
- `.NET` từ `8 (LTS)` → `10`
- Thêm Mapster, xóa AutoMapper
- Background jobs: thêm Hangfire, xóa IHostedService mentions
- Solution name: `TrafficVioCheck`

- [ ] **Step 2: Cập nhật system-design.md**

Trong `system-design.md`:
- Đổi `.NET 8 Web API` → `.NET 10 Web API` trong diagram và bảng mô tả
- Thêm ghi chú về Clean Architecture layers

- [ ] **Step 3: Cập nhật master-plan.md**

Trong `master-plan.md`:
- Cập nhật Tech Stack section: `.NET 8` → `.NET 10`
- Cập nhật Environment Checklist: `.NET 8 SDK` → `.NET 10 SDK`

- [ ] **Step 4: Cập nhật infrastructure-setup plan**

Trong `01-infrastructure-setup.md`:
- Thêm ghi chú đầu file: "Plan này đã được superseded bởi `2026-04-13-be-source-base.md`. Source base đã được build với Clean Architecture 4 layers."

- [ ] **Step 5: Commit docs**

```bash
cd d:/WorkPersonal/Projects/Wed-phat-nguoi/docs
git add -A
git commit -m "docs: update tech stack to .NET 10, Mapster, Hangfire, TrafficVioCheck"
```
