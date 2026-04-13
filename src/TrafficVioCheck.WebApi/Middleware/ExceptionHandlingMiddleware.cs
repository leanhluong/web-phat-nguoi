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
