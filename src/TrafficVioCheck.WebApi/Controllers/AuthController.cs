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
