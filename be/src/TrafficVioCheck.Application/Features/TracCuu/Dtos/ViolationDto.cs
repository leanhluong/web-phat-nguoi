namespace TrafficVioCheck.Application.Features.TracCuu.Dtos;

public record ViolationDto(
    string Id,
    DateOnly NgayPhat,
    string LoaiViPham,
    string DiaDiem,
    decimal MucPhat,
    string DonVi,
    string TrangThai,
    string SoQuyetDinh
);
