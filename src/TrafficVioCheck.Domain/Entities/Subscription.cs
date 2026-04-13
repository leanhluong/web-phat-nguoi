using TrafficVioCheck.Domain.Enums;

namespace TrafficVioCheck.Domain.Entities;

public class Subscription
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public string Email { get; set; } = string.Empty;
    public string BienSo { get; set; } = string.Empty;
    public List<SubscriptionChannel> Channels { get; set; } = [SubscriptionChannel.Email];
    public string? Phone { get; set; }
    public bool IsActive { get; set; }
    public string Token { get; set; } = string.Empty;
    public DateTimeOffset CreatedAt { get; set; } = DateTimeOffset.UtcNow;
    public DateTimeOffset? VerifiedAt { get; set; }
    public DateTimeOffset? NotifiedAt { get; set; }
}
