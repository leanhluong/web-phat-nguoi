using System.Text;
using System.Text.Json;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging;
using TrafficVioCheck.Domain.Interfaces;

namespace TrafficVioCheck.Infrastructure.Email;

public class ResendEmailService : IEmailService
{
    private readonly HttpClient _httpClient;
    private readonly ILogger<ResendEmailService> _logger;
    private readonly string _fromAddress;

    public ResendEmailService(HttpClient httpClient, IConfiguration config, ILogger<ResendEmailService> logger)
    {
        _httpClient = httpClient;
        _logger = logger;
        _fromAddress = config["Email:FromAddress"] ?? "noreply@trafficviocheck.vn";
    }

    public async Task SendAsync(EmailMessage message, CancellationToken ct = default)
    {
        var payload = new
        {
            from = $"{message.FromName ?? "TrafficVioCheck"} <{_fromAddress}>",
            to = new[] { message.To },
            subject = message.Subject,
            html = message.HtmlBody
        };

        var content = new StringContent(JsonSerializer.Serialize(payload), Encoding.UTF8, "application/json");

        var response = await _httpClient.PostAsync("emails", content, ct);

        if (!response.IsSuccessStatusCode)
        {
            var error = await response.Content.ReadAsStringAsync(ct);
            _logger.LogError("Resend API error {StatusCode}: {Error}", response.StatusCode, error);
            throw new InvalidOperationException($"Gửi email thất bại: {response.StatusCode}");
        }

        _logger.LogInformation("Email sent to {To} with subject '{Subject}'", message.To, message.Subject);
    }
}
