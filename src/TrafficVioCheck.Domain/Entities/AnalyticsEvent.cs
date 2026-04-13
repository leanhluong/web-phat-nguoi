using System.Text.Json;

namespace TrafficVioCheck.Domain.Entities;

public class AnalyticsEvent
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public string EventName { get; set; } = string.Empty;
    public JsonDocument? PropertiesJson { get; set; }
    public string? SessionId { get; set; }
    public Guid? UserId { get; set; }
    public string? IpAddress { get; set; }
    public DateTimeOffset CreatedAt { get; set; } = DateTimeOffset.UtcNow;
}
