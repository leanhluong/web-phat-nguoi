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
