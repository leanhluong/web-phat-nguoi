using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using TrafficVioCheck.Domain.Interfaces;
using TrafficVioCheck.Infrastructure.BackgroundJobs;
using TrafficVioCheck.Infrastructure.Cache;
using TrafficVioCheck.Infrastructure.Email;
using TrafficVioCheck.Infrastructure.ExternalApis;
using TrafficVioCheck.Infrastructure.Persistence;

namespace TrafficVioCheck.Infrastructure;

public static class DependencyInjection
{
    public static IServiceCollection AddInfrastructure(this IServiceCollection services, IConfiguration config)
    {
        // Database
        services.AddDbContext<AppDbContext>(options =>
            options.UseNpgsql(config.GetConnectionString("DefaultConnection"),
                npgsql => npgsql.MigrationsAssembly(typeof(AppDbContext).Assembly.FullName)));

        // Identity
        services.AddIdentityCore<ApplicationUser>(options =>
        {
            options.Password.RequireDigit = true;
            options.Password.RequiredLength = 8;
            options.Password.RequireUppercase = true;
            options.Password.RequireNonAlphanumeric = false;
            options.User.RequireUniqueEmail = true;
        })
        .AddEntityFrameworkStores<AppDbContext>();

        // Redis Cache
        services.AddStackExchangeRedisCache(options =>
        {
            options.Configuration = config.GetConnectionString("Redis");
        });
        services.AddScoped<ICacheService, RedisCacheService>();

        // Violation Provider — dùng Mock trong Development, Partner trong Production
        var useMock = config.GetValue<bool>("Features:UseMockViolationProvider");
        if (useMock)
        {
            services.AddScoped<IViolationProvider, MockViolationProvider>();
        }
        else
        {
            services.AddHttpClient<IViolationProvider, VnPartnerViolationProvider>(client =>
            {
                client.BaseAddress = new Uri(config["PartnerApi:BaseUrl"] ?? "https://api.partner.vn/");
                client.DefaultRequestHeaders.Add("X-Api-Key", config["PartnerApi:ApiKey"]);
            });
        }

        // Email Service (Resend)
        services.AddHttpClient<IEmailService, ResendEmailService>(client =>
        {
            client.BaseAddress = new Uri("https://api.resend.com/");
            client.DefaultRequestHeaders.Authorization =
                new System.Net.Http.Headers.AuthenticationHeaderValue("Bearer", config["Email:ResendApiKey"]);
        });

        // Background Jobs
        services.AddHostedService<NotificationJob>();

        return services;
    }
}
