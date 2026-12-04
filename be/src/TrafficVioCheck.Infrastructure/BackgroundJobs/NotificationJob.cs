using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;
using TrafficVioCheck.Domain.Interfaces;
using TrafficVioCheck.Infrastructure.Persistence;

namespace TrafficVioCheck.Infrastructure.BackgroundJobs;

/// <summary>
/// Background job chạy mỗi giờ, kiểm tra vi phạm mới cho các active subscriptions
/// và gửi email thông báo.
/// </summary>
public class NotificationJob : BackgroundService
{
    private readonly IServiceScopeFactory _scopeFactory;
    private readonly ILogger<NotificationJob> _logger;
    private static readonly TimeSpan Interval = TimeSpan.FromHours(1);

    public NotificationJob(IServiceScopeFactory scopeFactory, ILogger<NotificationJob> logger)
    {
        _scopeFactory = scopeFactory;
        _logger = logger;
    }

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        _logger.LogInformation("NotificationJob started");

        while (!stoppingToken.IsCancellationRequested)
        {
            try
            {
                await ProcessNotificationsAsync(stoppingToken);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error in NotificationJob");
            }

            await Task.Delay(Interval, stoppingToken);
        }
    }

    private async Task ProcessNotificationsAsync(CancellationToken ct)
    {
        using var scope = _scopeFactory.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        var provider = scope.ServiceProvider.GetRequiredService<IViolationProvider>();
        var emailService = scope.ServiceProvider.GetRequiredService<IEmailService>();

        var activeSubscriptions = await db.Subscriptions
            .Where(s => s.IsActive)
            .ToListAsync(ct);

        _logger.LogInformation("Processing {Count} active subscriptions", activeSubscriptions.Count);

        foreach (var sub in activeSubscriptions)
        {
            try
            {
                var result = await provider.GetViolationsAsync(sub.BienSo, ct);
                var unpaidCount = result.Violations.Count(v => v.TrangThai == "CHUA_NOP_PHAT");

                if (unpaidCount > 0 && (sub.NotifiedAt == null || sub.NotifiedAt < DateTimeOffset.UtcNow.AddHours(-24)))
                {
                    await emailService.SendAsync(new EmailMessage(
                        To: sub.Email,
                        Subject: $"[TrafficVioCheck] Biển số {sub.BienSo} có {unpaidCount} vi phạm chưa nộp phạt",
                        HtmlBody: $"<p>Biển số <strong>{sub.BienSo}</strong> hiện có <strong>{unpaidCount}</strong> vi phạm chưa nộp phạt.</p><p>Vui lòng truy cập website để xem chi tiết.</p>"
                    ), ct);

                    sub.NotifiedAt = DateTimeOffset.UtcNow;
                    await db.SaveChangesAsync(ct);
                }
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error processing subscription {Id} for plate {BienSo}", sub.Id, sub.BienSo);
            }
        }
    }
}
