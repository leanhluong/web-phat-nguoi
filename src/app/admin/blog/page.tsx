import type { Metadata } from "next";
import { blogPosts } from "@/lib/mock-data";

export const metadata: Metadata = {
  title: "Admin Blog CMS",
  robots: { index: false, follow: false }
};

export default function AdminBlogPage() {
  return (
    <>
      <p className="eyebrow">Blog CMS</p>
      <h1 className="page-title">Quản lý bài viết mock</h1>
      <div className="table-shell" style={{ marginTop: 24 }}>
        <table className="table">
          <thead>
            <tr>
              <th>Tiêu đề</th>
              <th>Danh mục</th>
              <th>Ngày cập nhật</th>
              <th>Trạng thái</th>
            </tr>
          </thead>
          <tbody>
            {blogPosts.map((post) => (
              <tr key={post.slug}>
                <td>{post.title}</td>
                <td>{post.category}</td>
                <td>{post.updatedAt}</td>
                <td>Published</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <section className="form-panel form-grid" style={{ marginTop: 24 }}>
        <h2>Editor mock</h2>
        <div className="field">
          <label htmlFor="title">Tiêu đề</label>
          <input id="title" placeholder="Tiêu đề bài viết" />
        </div>
        <div className="field">
          <label htmlFor="excerpt">Meta description</label>
          <textarea id="excerpt" rows={4} placeholder="Tóm tắt SEO" />
        </div>
        <button className="button">Lưu nháp mock</button>
      </section>
    </>
  );
}
