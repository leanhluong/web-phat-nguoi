using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using TrafficVioCheck.Domain.Entities;

namespace TrafficVioCheck.Infrastructure.Persistence.Configurations;

public class AffiliateClickConfiguration : IEntityTypeConfiguration<AffiliateClick>
{
    public void Configure(EntityTypeBuilder<AffiliateClick> builder)
    {
        builder.ToTable("affiliate_clicks");
        builder.HasKey(x => x.Id);
        builder.Property(x => x.Id).HasColumnName("id");
        builder.Property(x => x.Campaign).HasColumnName("campaign").HasMaxLength(100).IsRequired();
        builder.Property(x => x.LinkUrl).HasColumnName("link_url").IsRequired();
        builder.Property(x => x.SessionId).HasColumnName("session_id").HasMaxLength(64);
        builder.Property(x => x.UserId).HasColumnName("user_id");
        builder.Property(x => x.IpAddress).HasColumnName("ip_address").HasMaxLength(45);
        builder.Property(x => x.Referrer).HasColumnName("referrer").HasMaxLength(500);
        builder.Property(x => x.ClickedAt).HasColumnName("clicked_at");

        builder.HasIndex(x => new { x.Campaign, x.ClickedAt }).HasDatabaseName("idx_affiliate_clicks_campaign");
    }
}
