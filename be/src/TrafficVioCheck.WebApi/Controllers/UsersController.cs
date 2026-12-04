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
