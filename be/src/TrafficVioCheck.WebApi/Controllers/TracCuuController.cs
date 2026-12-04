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
