using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using TrafficVioCheck.Domain.Entities;
using TrafficVioCheck.Domain.Enums;

namespace TrafficVioCheck.Infrastructure.Persistence.Configurations;

public class BlogPostConfiguration : IEntityTypeConfiguration<BlogPost>
{
    public void Configure(EntityTypeBuilder<BlogPost> builder)
    {
        builder.ToTable("blog_posts");
        builder.HasKey(x => x.Id);
        builder.Property(x => x.Id).HasColumnName("id");
        builder.Property(x => x.Title).HasColumnName("title").HasMaxLength(200).IsRequired();
        builder.Property(x => x.Slug).HasColumnName("slug").HasMaxLength(200).IsRequired();
        builder.Property(x => x.Content).HasColumnName("content").IsRequired();
        builder.Property(x => x.Excerpt).HasColumnName("excerpt");
        builder.Property(x => x.AuthorId).HasColumnName("author_id").IsRequired();
        builder.Property(x => x.Status).HasColumnName("status")
            .HasConversion(v => v.ToString().ToLower(), v => Enum.Parse<BlogStatus>(v, true));
        builder.Property(x => x.ThumbnailUrl).HasColumnName("thumbnail_url").HasMaxLength(500);
        builder.Property(x => x.MetaTitle).HasColumnName("meta_title").HasMaxLength(70);
        builder.Property(x => x.MetaDescription).HasColumnName("meta_description").HasMaxLength(160);
        builder.Property(x => x.PublishedAt).HasColumnName("published_at");
        builder.Property(x => x.CreatedAt).HasColumnName("created_at");
        builder.Property(x => x.UpdatedAt).HasColumnName("updated_at");
        builder.Property(x => x.DeletedAt).HasColumnName("deleted_at");

        builder.HasIndex(x => x.Slug).IsUnique().HasDatabaseName("uq_blog_posts_slug");

        builder.HasMany(x => x.Categories)
            .WithMany(x => x.Posts)
            .UsingEntity(j => j.ToTable("post_categories"));
    }
}
