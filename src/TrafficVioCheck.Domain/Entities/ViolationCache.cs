using System.Text.Json;

namespace TrafficVioCheck.Domain.Entities;

public class ViolationCache
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public string BienSo { get; set; } = string.Empty;
    public JsonDocument DataJson { get; set; } = JsonDocument.Parse("{}");
    public string Source { get; set; } = string.Empty;
    public DateTimeOffset CachedAt { get; set; } = DateTimeOffset.UtcNow;
    public DateTimeOffset ExpiresAt { get; set; }
}
