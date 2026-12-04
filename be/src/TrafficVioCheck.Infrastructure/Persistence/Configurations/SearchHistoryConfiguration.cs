using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using TrafficVioCheck.Domain.Entities;
using TrafficVioCheck.Domain.Enums;

namespace TrafficVioCheck.Infrastructure.Persistence.Configurations;

public class SearchHistoryConfiguration : IEntityTypeConfiguration<SearchHistory>
{
    public void Configure(EntityTypeBuilder<SearchHistory> builder)
    {
        builder.ToTable("search_history");
        builder.HasKey(x => x.Id);
        builder.Property(x => x.Id).HasColumnName("id");
        builder.Property(x => x.BienSo).HasColumnName("bien_so").HasMaxLength(20).IsRequired();
        builder.Property(x => x.IpAddress).HasColumnName("ip_address").HasMaxLength(45);
        builder.Property(x => x.UserId).HasColumnName("user_id");
        builder.Property(x => x.ResultJson).HasColumnName("result_json").HasColumnType("jsonb");
        builder.Property(x => x.Source).HasColumnName("source")
            .HasConversion(v => v.ToString(), v => Enum.Parse<SearchSource>(v));
        builder.Property(x => x.SearchedAt).HasColumnName("searched_at");

        builder.HasIndex(x => x.BienSo).HasDatabaseName("idx_search_history_bien_so");
        builder.HasIndex(x => x.SearchedAt).HasDatabaseName("idx_search_history_searched_at");
    }
}
