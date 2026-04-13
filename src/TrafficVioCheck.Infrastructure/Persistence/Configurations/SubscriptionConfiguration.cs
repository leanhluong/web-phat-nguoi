using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using TrafficVioCheck.Domain.Entities;
using TrafficVioCheck.Domain.Enums;

namespace TrafficVioCheck.Infrastructure.Persistence.Configurations;

public class SubscriptionConfiguration : IEntityTypeConfiguration<Subscription>
{
    public void Configure(EntityTypeBuilder<Subscription> builder)
    {
        builder.ToTable("subscriptions");
        builder.HasKey(x => x.Id);
        builder.Property(x => x.Id).HasColumnName("id");
        builder.Property(x => x.Email).HasColumnName("email").HasMaxLength(255).IsRequired();
        builder.Property(x => x.BienSo).HasColumnName("bien_so").HasMaxLength(20).IsRequired();
        builder.Property(x => x.Channels).HasColumnName("channels")
            .HasConversion(
                v => string.Join(",", v.Select(c => c.ToString())),
                v => v.Split(",", StringSplitOptions.RemoveEmptyEntries)
                       .Select(s => Enum.Parse<SubscriptionChannel>(s)).ToList()
            );
        builder.Property(x => x.Phone).HasColumnName("phone").HasMaxLength(20);
        builder.Property(x => x.IsActive).HasColumnName("is_active");
        builder.Property(x => x.Token).HasColumnName("token").HasMaxLength(64).IsRequired();
        builder.Property(x => x.CreatedAt).HasColumnName("created_at");
        builder.Property(x => x.VerifiedAt).HasColumnName("verified_at");
        builder.Property(x => x.NotifiedAt).HasColumnName("notified_at");

        builder.HasIndex(x => x.Token).IsUnique().HasDatabaseName("uq_subscriptions_token");
        builder.HasIndex(x => new { x.Email, x.BienSo }).IsUnique().HasDatabaseName("uq_subscriptions_email_bienso");
        builder.HasIndex(x => x.BienSo).HasDatabaseName("idx_subscriptions_bien_so");
    }
}
