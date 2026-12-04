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
