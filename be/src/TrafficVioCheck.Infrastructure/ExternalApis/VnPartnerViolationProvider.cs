using TrafficVioCheck.Domain.Interfaces;

namespace TrafficVioCheck.Infrastructure.ExternalApis;

/// <summary>
/// Stub cho partner API thực. Sẽ implement khi có credentials từ đối tác.
/// </summary>
public class VnPartnerViolationProvider : IViolationProvider
{
    private readonly HttpClient _httpClient;

    public VnPartnerViolationProvider(HttpClient httpClient)
    {
        _httpClient = httpClient;
    }

    public Task<ViolationProviderResult> GetViolationsAsync(string bienSo, CancellationToken ct = default)
    {
        // TODO: Implement khi có partner API credentials
        // 1. Gọi HTTP endpoint của đối tác
        // 2. Parse response JSON
        // 3. Map sang ViolationProviderResult
        throw new NotImplementedException("Partner API chưa được tích hợp. Dùng MockViolationProvider trong development.");
    }
}
