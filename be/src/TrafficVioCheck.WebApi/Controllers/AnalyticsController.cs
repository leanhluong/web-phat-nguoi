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
