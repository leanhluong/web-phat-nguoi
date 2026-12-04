using TrafficVioCheck.Domain.Interfaces;

namespace TrafficVioCheck.Infrastructure.ExternalApis;

/// <summary>
/// Mock provider dùng trong development và testing.
/// Trả về vi phạm giả cho biển số 51A-12345, empty list cho biển số khác.
/// </summary>
public class MockViolationProvider : IViolationProvider
{
    public Task<ViolationProviderResult> GetViolationsAsync(string bienSo, CancellationToken ct = default)
    {
        var violations = bienSo.ToUpperInvariant() == "51A-12345"
            ? new List<ViolationItem>
            {
                new(
                    Id: "vio_mock001",
                    NgayPhat: new DateOnly(2026, 3, 10),
                    LoaiViPham: "Vượt đèn đỏ",
                    DiaDiem: "Ngã tư Hàng Xanh, Q.Bình Thạnh, TP.HCM",
                    MucPhat: 800_000,
                    DonVi: "CA TP.HCM",
                    TrangThai: "CHUA_NOP_PHAT",
                    SoQuyetDinh: "QD-001234/2026"
                )
            }
            : new List<ViolationItem>();

        return Task.FromResult(new ViolationProviderResult(bienSo, violations));
    }
}
