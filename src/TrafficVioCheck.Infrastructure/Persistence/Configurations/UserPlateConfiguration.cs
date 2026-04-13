using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using TrafficVioCheck.Domain.Entities;

namespace TrafficVioCheck.Infrastructure.Persistence.Configurations;

public class UserPlateConfiguration : IEntityTypeConfiguration<UserPlate>
{
    public void Configure(EntityTypeBuilder<UserPlate> builder)
    {
        builder.ToTable("user_plates");
        builder.HasKey(x => x.Id);
        builder.Property(x => x.Id).HasColumnName("id");
        builder.Property(x => x.UserId).HasColumnName("user_id").IsRequired();
        builder.Property(x => x.BienSo).HasColumnName("bien_so").HasMaxLength(20).IsRequired();
        builder.Property(x => x.Nickname).HasColumnName("nickname").HasMaxLength(50);
        builder.Property(x => x.CreatedAt).HasColumnName("created_at");

        builder.HasIndex(x => x.UserId).HasDatabaseName("idx_user_plates_user_id");
        builder.HasIndex(x => new { x.UserId, x.BienSo }).IsUnique().HasDatabaseName("uq_user_plates_user_bienso");
    }
}
