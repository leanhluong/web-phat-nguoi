namespace TrafficVioCheck.Application.Features.TracCuu.Dtos;

public record ViolationResultDto(
    string BienSo,
    IReadOnlyList<ViolationDto> Violations,
    int TotalViolations,
    int TotalUnpaid,
    bool FromCache,
    DateTimeOffset? CachedAt
);
