using FluentValidation;
using MediatR;
using TrafficVioCheck.Application.Common.Models;

namespace TrafficVioCheck.Application.Common.Behaviors;

public class ValidationBehavior<TRequest, TResponse> : IPipelineBehavior<TRequest, TResponse>
    where TRequest : notnull
{
    private readonly IEnumerable<IValidator<TRequest>> _validators;

    public ValidationBehavior(IEnumerable<IValidator<TRequest>> validators)
    {
        _validators = validators;
    }

    public async Task<TResponse> Handle(TRequest request, RequestHandlerDelegate<TResponse> next, CancellationToken ct)
    {
        if (!_validators.Any())
            return await next();

        var context = new ValidationContext<TRequest>(request);
        var failures = _validators
            .Select(v => v.Validate(context))
            .SelectMany(r => r.Errors)
            .Where(f => f != null)
            .ToList();

        if (failures.Count == 0)
            return await next();

        var errors = failures.Select(f => f.ErrorMessage).ToList();

        var responseType = typeof(TResponse);
        if (responseType.IsGenericType && responseType.GetGenericTypeDefinition() == typeof(ApiResponse<>))
        {
            var innerType = responseType.GetGenericArguments()[0];
            var failMethod = typeof(ApiResponse<>)
                .MakeGenericType(innerType)
                .GetMethod(nameof(ApiResponse<object>.Fail))!;
            return (TResponse)failMethod.Invoke(null, ["VALIDATION_ERROR", "Dữ liệu không hợp lệ", errors])!;
        }

        throw new ValidationException(failures);
    }
}
