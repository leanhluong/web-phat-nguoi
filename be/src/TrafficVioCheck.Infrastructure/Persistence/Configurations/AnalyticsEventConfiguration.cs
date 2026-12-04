using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using TrafficVioCheck.Domain.Entities;

namespace TrafficVioCheck.Infrastructure.Persistence.Configurations;

public class AnalyticsEventConfiguration : IEntityTypeConfiguration<AnalyticsEvent>
{
    public void Configure(EntityTypeBuilder<AnalyticsEvent> builder)
    {
        builder.ToTable("analytics_events");
        builder.HasKey(x => x.Id);
        builder.Property(x => x.Id).HasColumnName("id");
        builder.Property(x => x.EventName).HasColumnName("event_name").HasMaxLength(100).IsRequired();
        builder.Property(x => x.PropertiesJson).HasColumnName("properties_json").HasColumnType("jsonb");
        builder.Property(x => x.SessionId).HasColumnName("session_id").HasMaxLength(64);
        builder.Property(x => x.UserId).HasColumnName("user_id");
        builder.Property(x => x.IpAddress).HasColumnName("ip_address").HasMaxLength(45);
        builder.Property(x => x.CreatedAt).HasColumnName("created_at");

        builder.HasIndex(x => new { x.EventName, x.CreatedAt }).HasDatabaseName("idx_analytics_events_name");
        builder.HasIndex(x => x.CreatedAt).HasDatabaseName("idx_analytics_events_created_at");
    }
}
