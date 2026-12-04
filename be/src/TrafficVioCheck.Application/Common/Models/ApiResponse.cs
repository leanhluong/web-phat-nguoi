namespace TrafficVioCheck.Application.Common.Models;

public record ApiResponse<T>(
    bool Success,
    T? Data,
    ApiError? Error,
    ApiMeta Meta
)
{
    public static ApiResponse<T> Ok(T data) => new(
        Success: true,
        Data: data,
        Error: null,
        Meta: new ApiMeta(DateTimeOffset.UtcNow, Guid.NewGuid().ToString())
    );

    public static ApiResponse<T> Fail(string code, string message, IEnumerable<string>? details = null) => new(
        Success: false,
        Data: default,
        Error: new ApiError(code, message, details),
        Meta: new ApiMeta(DateTimeOffset.UtcNow, Guid.NewGuid().ToString())
    );
}

public record ApiError(string Code, string Message, IEnumerable<string>? Details = null);
public record ApiMeta(DateTimeOffset Timestamp, string RequestId);
