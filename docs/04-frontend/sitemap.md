# Sitemap — Website Tra Cứu Phạt Nguội

> Cập nhật: 2026-04-13
> Framework: Next.js 14 App Router

---

## Tổng quan cấu trúc

```
/
├── tra-cuu
├── ket-qua/[bienso]
├── dang-ky-thong-bao
├── bao-hiem
├── bao-duong
├── blog/
│   └── [slug]
├── gioi-thieu
├── lien-he
├── chinh-sach-bao-mat
├── dieu-khoan-su-dung
├── dang-nhap
├── dang-ky
├── quen-mat-khau
├── tai-khoan/
│   ├── bien-so
│   ├── thong-bao
│   └── lich-su
└── admin/
    ├── blog
    └── analytics
```

---

## 1. Public Pages

| URL | Tên trang | Mô tả | Render | SEO Priority |
|-----|-----------|-------|--------|--------------|
| `/` | Trang chủ | Landing page chính — search box biển số, hero section, trust signals | SSR | ⭐⭐⭐⭐⭐ Rất cao |
| `/tra-cuu` | Tra cứu | Trang tra cứu mở rộng — có thể redirect hoặc merge với `/` | SSR | ⭐⭐⭐⭐ Cao |
| `/ket-qua/[bienso]` | Kết quả tra cứu | Hiển thị kết quả phạt nguội theo từng biển số, SEO per-plate | SSR | ⭐⭐⭐⭐⭐ Rất cao |
| `/dang-ky-thong-bao` | Đăng ký thông báo | Form đăng ký nhận alert tự động khi có phạt mới | SSR | ⭐⭐⭐ Trung bình |
| `/bao-hiem` | Bảo hiểm xe | So sánh và mua bảo hiểm xe ô tô, xe máy (affiliate) | SSG | ⭐⭐⭐⭐ Cao |
| `/bao-duong` | Bảo dưỡng & Đăng kiểm | Đặt lịch bảo dưỡng, nhắc lịch đăng kiểm | SSG | ⭐⭐⭐ Trung bình |
| `/blog` | Blog | Danh sách bài viết về luật giao thông, phạt nguội, xe cộ | SSG | ⭐⭐⭐⭐ Cao |
| `/blog/[slug]` | Chi tiết bài viết | Nội dung bài viết đơn lẻ, schema Article | SSG | ⭐⭐⭐⭐⭐ Rất cao |
| `/gioi-thieu` | Về chúng tôi | Giới thiệu dịch vụ, team, sứ mệnh | SSG | ⭐ Thấp |
| `/lien-he` | Liên hệ | Form liên hệ, thông tin liên lạc | SSG | ⭐ Thấp |
| `/chinh-sach-bao-mat` | Chính sách bảo mật | Privacy policy — bắt buộc cho ads/analytics | SSG | ⭐ Thấp |
| `/dieu-khoan-su-dung` | Điều khoản sử dụng | Terms of service | SSG | ⭐ Thấp |

### Ghi chú render method

- **SSR (Server-Side Rendering):** Nội dung thay đổi theo request (biển số, dữ liệu realtime). Tốt cho SEO động.
- **SSG (Static Site Generation):** Nội dung ổn định, build lúc deploy. Load nhanh nhất, cache tốt nhất.
- **CSR (Client-Side Rendering):** Chỉ dùng cho phần không cần SEO (dashboard, analytics admin).

---

## 2. Auth Pages

| URL | Tên trang | Mô tả | Render | SEO Priority |
|-----|-----------|-------|--------|--------------|
| `/dang-nhap` | Đăng nhập | Form đăng nhập tài khoản | SSR | ⭐ Không cần SEO |
| `/dang-ky` | Đăng ký | Form tạo tài khoản mới | SSR | ⭐ Không cần SEO |
| `/quen-mat-khau` | Quên mật khẩu | Form yêu cầu reset password qua email | SSR | ⭐ Không cần SEO |

> Các trang auth cần thêm `<meta name="robots" content="noindex, nofollow">` để không bị index.

---

## 3. User Pages (Require Login)

| URL | Tên trang | Mô tả | Render | SEO Priority |
|-----|-----------|-------|--------|--------------|
| `/tai-khoan` | Dashboard cá nhân | Tổng quan: biển số đã lưu, thông báo gần đây, trạng thái gói | CSR | ⭐ Noindex |
| `/tai-khoan/bien-so` | Quản lý biển số | Thêm/xóa/sửa danh sách biển số theo dõi | CSR | ⭐ Noindex |
| `/tai-khoan/thong-bao` | Cài đặt thông báo | Tần suất thông báo, kênh nhận (Email/Zalo/SMS) | CSR | ⭐ Noindex |
| `/tai-khoan/lich-su` | Lịch sử tra cứu | Danh sách các lần tra cứu trước | CSR | ⭐ Noindex |

> Toàn bộ `/tai-khoan/*` phải có middleware redirect về `/dang-nhap` nếu chưa xác thực.

---

## 4. Admin Pages (Require Admin Role)

| URL | Tên trang | Mô tả | Render | SEO Priority |
|-----|-----------|-------|--------|--------------|
| `/admin` | Admin Dashboard | Thống kê tổng: lượt tra cứu, user, doanh thu | CSR | ⭐ Noindex |
| `/admin/blog` | Quản lý bài viết | CRUD bài viết blog, quản lý slug, SEO meta | CSR | ⭐ Noindex |
| `/admin/analytics` | Phân tích dữ liệu | Biểu đồ traffic, từ khóa, conversion funnel | CSR | ⭐ Noindex |

> `/admin/*` cần bảo vệ bằng middleware kiểm tra role `admin`. Không bao giờ để public.

---

## 5. File đặc biệt (không phải page)

| File | Mô tả |
|------|-------|
| `/sitemap.xml` | Dynamic sitemap — sinh tự động, bao gồm tất cả slug blog và biển số phổ biến |
| `/robots.txt` | Cho phép crawl public pages, chặn `/admin`, `/tai-khoan`, `/api` |
| `/favicon.ico` | Icon website |
| `/og-image.jpg` | Default Open Graph image cho social share |

---

## 6. Next.js App Router — Cấu trúc thư mục tương ứng

```
app/
├── (public)/
│   ├── page.tsx                          → /
│   ├── tra-cuu/page.tsx                  → /tra-cuu
│   ├── ket-qua/[bienso]/page.tsx         → /ket-qua/[bienso]
│   ├── dang-ky-thong-bao/page.tsx        → /dang-ky-thong-bao
│   ├── bao-hiem/page.tsx                 → /bao-hiem
│   ├── bao-duong/page.tsx                → /bao-duong
│   ├── blog/
│   │   ├── page.tsx                      → /blog
│   │   └── [slug]/page.tsx               → /blog/[slug]
│   ├── gioi-thieu/page.tsx               → /gioi-thieu
│   ├── lien-he/page.tsx                  → /lien-he
│   ├── chinh-sach-bao-mat/page.tsx       → /chinh-sach-bao-mat
│   └── dieu-khoan-su-dung/page.tsx       → /dieu-khoan-su-dung
├── (auth)/
│   ├── dang-nhap/page.tsx                → /dang-nhap
│   ├── dang-ky/page.tsx                  → /dang-ky
│   └── quen-mat-khau/page.tsx            → /quen-mat-khau
├── (user)/
│   └── tai-khoan/
│       ├── page.tsx                      → /tai-khoan
│       ├── bien-so/page.tsx              → /tai-khoan/bien-so
│       ├── thong-bao/page.tsx            → /tai-khoan/thong-bao
│       └── lich-su/page.tsx              → /tai-khoan/lich-su
├── admin/
│   ├── page.tsx                          → /admin
│   ├── blog/page.tsx                     → /admin/blog
│   └── analytics/page.tsx               → /admin/analytics
├── sitemap.ts                            → /sitemap.xml
├── robots.ts                             → /robots.txt
└── layout.tsx                            → Root layout
```
