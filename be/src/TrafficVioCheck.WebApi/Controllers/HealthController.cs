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
