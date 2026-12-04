namespace TrafficVioCheck.Domain.Interfaces;

public interface IViolationProvider
{
    Task<ViolationProviderResult> GetViolationsAsync(string bienSo, CancellationToken ct = default);
}

public record ViolationProviderResult(
    string BienSo,
    IReadOnlyList<ViolationItem> Violations
);

public record ViolationItem(
    string Id,
    DateOnly NgayPhat,
    string LoaiViPham,
    string DiaDiem,
    decimal MucPhat,
    string DonVi,
    string TrangThai,
    string SoQuyetDinh
);
