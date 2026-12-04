namespace TrafficVioCheck.Domain.Entities;

public class AffiliateClick
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public string Campaign { get; set; } = string.Empty;
    public string LinkUrl { get; set; } = string.Empty;
    public string? SessionId { get; set; }
    public Guid? UserId { get; set; }
    public string? IpAddress { get; set; }
    public string? Referrer { get; set; }
    public DateTimeOffset ClickedAt { get; set; } = DateTimeOffset.UtcNow;
}
