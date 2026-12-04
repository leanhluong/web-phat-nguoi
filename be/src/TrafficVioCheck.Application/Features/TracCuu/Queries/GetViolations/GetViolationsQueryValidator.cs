using FluentValidation;

namespace TrafficVioCheck.Application.Features.TracCuu.Queries.GetViolations;

public class GetViolationsQueryValidator : AbstractValidator<GetViolationsQuery>
{
    private static readonly System.Text.RegularExpressions.Regex BienSoRegex =
        new(@"^\d{2}[A-Z]\d?-\d{4,5}$", System.Text.RegularExpressions.RegexOptions.IgnoreCase);

    public GetViolationsQueryValidator()
    {
        RuleFor(x => x.BienSo)
            .NotEmpty().WithMessage("Biển số không được để trống.")
            .MaximumLength(20).WithMessage("Biển số quá dài.")
            .Must(b => BienSoRegex.IsMatch(b.Trim()))
            .WithMessage("Biển số không đúng định dạng. Ví dụ hợp lệ: 51A-12345, 30K-99999");
    }
}
