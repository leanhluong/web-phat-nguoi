using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using TrafficVioCheck.Domain.Entities;

namespace TrafficVioCheck.Infrastructure.Persistence.Configurations;

public class ViolationCacheConfiguration : IEntityTypeConfiguration<ViolationCache>
{
    public void Configure(EntityTypeBuilder<ViolationCache> builder)
    {
        builder.ToTable("violation_cache");
        builder.HasKey(x => x.Id);
        builder.Property(x => x.Id).HasColumnName("id");
        builder.Property(x => x.BienSo).HasColumnName("bien_so").HasMaxLength(20).IsRequired();
        builder.Property(x => x.DataJson).HasColumnName("data_json").HasColumnType("jsonb").IsRequired();
        builder.Property(x => x.Source).HasColumnName("source").HasMaxLength(50).IsRequired();
        builder.Property(x => x.CachedAt).HasColumnName("cached_at");
        builder.Property(x => x.ExpiresAt).HasColumnName("expires_at");

        builder.HasIndex(x => x.BienSo).IsUnique().HasDatabaseName("uq_violation_cache_bien_so");
        builder.HasIndex(x => x.ExpiresAt).HasDatabaseName("idx_violation_cache_expires_at");
    }
}
