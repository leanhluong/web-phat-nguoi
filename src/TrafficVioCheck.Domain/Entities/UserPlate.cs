namespace TrafficVioCheck.Domain.Entities;

public class UserPlate
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public Guid UserId { get; set; }
    public string BienSo { get; set; } = string.Empty;
    public string? Nickname { get; set; }
    public DateTimeOffset CreatedAt { get; set; } = DateTimeOffset.UtcNow;
}
