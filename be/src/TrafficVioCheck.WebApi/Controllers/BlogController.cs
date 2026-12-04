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
