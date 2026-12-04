using System.Text.Json;
using TrafficVioCheck.Domain.Enums;

namespace TrafficVioCheck.Domain.Entities;

public class SearchHistory
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public string BienSo { get; set; } = string.Empty;
    public string? IpAddress { get; set; }
    public Guid? UserId { get; set; }
    public JsonDocument? ResultJson { get; set; }
    public SearchSource Source { get; set; }
    public DateTimeOffset SearchedAt { get; set; } = DateTimeOffset.UtcNow;
}
