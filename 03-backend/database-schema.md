# Database Schema — Web Tra Cứu Phạt Nguội

> DBMS: PostgreSQL 16  
> Encoding: UTF-8  
> Timezone: UTC (convert sang ICT `+07:00` ở tầng application)

---

## ERD Diagram

```mermaid
erDiagram
    users {
        uuid id PK
        varchar email UK
        varchar password_hash
        varchar full_name
        varchar phone
        varchar role
        boolean is_verified
        timestamp created_at
        timestamp updated_at
    }

    user_plates {
        uuid id PK
        uuid user_id FK
        varchar bien_so
        varchar nickname
        timestamp created_at
    }

    subscriptions {
        uuid id PK
        varchar email
        varchar bien_so
        boolean is_active
        varchar token UK
        varchar[] channels
        varchar phone
        timestamp created_at
        timestamp verified_at
        timestamp notified_at
    }

    search_history {
        uuid id PK
        varchar bien_so
        inet ip_address
        uuid user_id FK
        jsonb result_json
        varchar source
        timestamp searched_at
    }

    violation_cache {
        uuid id PK
        varchar bien_so UK
        jsonb data_json
        varchar source
        timestamp cached_at
        timestamp expires_at
    }

    blog_posts {
        uuid id PK
        varchar title
        varchar slug UK
        text content
        text excerpt
        uuid author_id FK
        varchar status
        timestamp published_at
        varchar meta_title
        varchar meta_description
        varchar thumbnail_url
        timestamp created_at
        timestamp updated_at
        timestamp deleted_at
    }

    blog_categories {
        uuid id PK
        varchar name
        varchar slug UK
    }

    post_categories {
        uuid post_id FK
        uuid category_id FK
    }

    affiliate_clicks {
        uuid id PK
        varchar campaign
        text link_url
        varchar session_id
        uuid user_id FK
        inet ip_address
        varchar referrer
        timestamp clicked_at
    }

    analytics_events {
        uuid id PK
        varchar event_name
        jsonb properties_json
        varchar session_id
        uuid user_id FK
        inet ip_address
        timestamp created_at
    }

    users ||--o{ user_plates : "sở hữu"
    users ||--o{ search_history : "thực hiện"
    users ||--o{ blog_posts : "viết"
    users ||--o{ affiliate_clicks : "click"
    users ||--o{ analytics_events : "tạo ra"
    blog_posts ||--o{ post_categories : "thuộc"
    blog_categories ||--o{ post_categories : "chứa"
```

---

## Chi tiết từng bảng

---

### 1. users

**Mục đích:** Lưu thông tin tài khoản người dùng đã đăng ký.

```sql
CREATE TABLE users (
    id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email         VARCHAR(255) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    full_name     VARCHAR(100) NOT NULL,
    phone         VARCHAR(20),
    role          VARCHAR(20)  NOT NULL DEFAULT 'user',  -- 'user' | 'admin'
    is_verified   BOOLEAN      NOT NULL DEFAULT FALSE,
    created_at    TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    updated_at    TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);
```

**Columns**

| Column | Type | Nullable | Mô tả |
|--------|------|----------|-------|
| id | UUID | NO | Primary key, auto-generated |
| email | VARCHAR(255) | NO | Email duy nhất, dùng để login |
| password_hash | VARCHAR(255) | NO | Bcrypt hash (cost factor 12) |
| full_name | VARCHAR(100) | NO | Họ tên đầy đủ |
| phone | VARCHAR(20) | YES | Số điện thoại VN |
| role | VARCHAR(20) | NO | `user` hoặc `admin` |
| is_verified | BOOLEAN | NO | Email đã xác nhận chưa |
| created_at | TIMESTAMPTZ | NO | Thời điểm tạo tài khoản |
| updated_at | TIMESTAMPTZ | NO | Thời điểm cập nhật gần nhất |

**Indexes**

```sql
-- UK đã tạo trên email, thêm index cho phone lookup
CREATE INDEX idx_users_phone ON users (phone) WHERE phone IS NOT NULL;
CREATE INDEX idx_users_role ON users (role);
```

**Notes:**
- Không lưu plain password, chỉ lưu bcrypt hash
- `role` có thể mở rộng thành bảng roles nếu cần RBAC phức tạp hơn
- Soft delete không áp dụng: nếu xóa tài khoản, anonymize email thay vì xóa row

---

### 2. user_plates

**Mục đích:** Lưu danh sách biển số xe mà user đã lưu để theo dõi nhanh.

```sql
CREATE TABLE user_plates (
    id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id    UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    bien_so    VARCHAR(20) NOT NULL,
    nickname   VARCHAR(50),
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),

    UNIQUE (user_id, bien_so)
);
```

**Columns**

| Column | Type | Nullable | Mô tả |
|--------|------|----------|-------|
| id | UUID | NO | Primary key |
| user_id | UUID | NO | FK tới `users.id` |
| bien_so | VARCHAR(20) | NO | Biển số đã normalize (uppercase) |
| nickname | VARCHAR(50) | YES | Tên gợi nhớ do user tự đặt |
| created_at | TIMESTAMPTZ | NO | Thời điểm thêm biển số |

**Indexes**

```sql
CREATE INDEX idx_user_plates_user_id ON user_plates (user_id);
-- UNIQUE (user_id, bien_so) đã bao gồm index compound
```

**Constraints:**
- Tối đa 5 biển số per user (enforce ở application layer)
- `bien_so` lưu dạng normalize: `51A-12345`

---

### 3. subscriptions

**Mục đích:** Lưu đăng ký nhận thông báo của người dùng (không cần tài khoản). Hỗ trợ gửi email/SMS khi phát hiện vi phạm mới.

```sql
CREATE TABLE subscriptions (
    id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email        VARCHAR(255) NOT NULL,
    bien_so      VARCHAR(20)  NOT NULL,
    channels     VARCHAR(10)[] NOT NULL DEFAULT ARRAY['email'],
    phone        VARCHAR(20),
    is_active    BOOLEAN NOT NULL DEFAULT FALSE,
    token        VARCHAR(64) NOT NULL UNIQUE,  -- dùng cho verify + unsubscribe
    created_at   TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    verified_at  TIMESTAMP WITH TIME ZONE,
    notified_at  TIMESTAMP WITH TIME ZONE,

    UNIQUE (email, bien_so)
);
```

**Columns**

| Column | Type | Nullable | Mô tả |
|--------|------|----------|-------|
| id | UUID | NO | Primary key |
| email | VARCHAR(255) | NO | Email nhận thông báo |
| bien_so | VARCHAR(20) | NO | Biển số theo dõi |
| channels | VARCHAR(10)[] | NO | Mảng kênh: `{email}`, `{sms}`, `{email,sms}` |
| phone | VARCHAR(20) | YES | Số điện thoại (khi dùng SMS) |
| is_active | BOOLEAN | NO | `true` sau khi verify email |
| token | VARCHAR(64) | NO | Secure random token, dùng để verify/unsubscribe |
| created_at | TIMESTAMPTZ | NO | Thời điểm đăng ký |
| verified_at | TIMESTAMPTZ | YES | Thời điểm confirm email, NULL nếu chưa verify |
| notified_at | TIMESTAMPTZ | YES | Lần gửi thông báo gần nhất |

**Indexes**

```sql
CREATE INDEX idx_subscriptions_email ON subscriptions (email);
CREATE INDEX idx_subscriptions_bien_so ON subscriptions (bien_so);
CREATE INDEX idx_subscriptions_active_bienso ON subscriptions (bien_so, is_active)
    WHERE is_active = TRUE;
-- Index cho notification job: query tất cả active subscription theo bien_so
```

**Notes:**
- `token` generate bằng `RandomNumberGenerator` (32 bytes, hex encode = 64 chars)
- Notification job query `is_active = TRUE` và join với `violation_cache` để detect vi phạm mới
- Sau 7 ngày chưa verify, có thể cleanup bằng scheduled job

---

### 4. search_history

**Mục đích:** Ghi lại mỗi lần tra cứu để phân tích xu hướng, phát hiện lạm dụng, và cung cấp tính năng "lịch sử tra cứu" cho user đăng nhập.

```sql
CREATE TABLE search_history (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    bien_so     VARCHAR(20) NOT NULL,
    ip_address  INET,
    user_id     UUID REFERENCES users(id) ON DELETE SET NULL,
    result_json JSONB,               -- snapshot kết quả tại thời điểm tra cứu
    source      VARCHAR(20) NOT NULL, -- 'PARTNER_API' | 'CACHE' | 'ERROR'
    searched_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);
```

**Columns**

| Column | Type | Nullable | Mô tả |
|--------|------|----------|-------|
| id | UUID | NO | Primary key |
| bien_so | VARCHAR(20) | NO | Biển số được tra cứu |
| ip_address | INET | YES | IP của requester |
| user_id | UUID | YES | FK tới `users.id`, NULL nếu guest |
| result_json | JSONB | YES | Snapshot kết quả, NULL nếu lỗi |
| source | VARCHAR(20) | NO | Nguồn dữ liệu trả về |
| searched_at | TIMESTAMPTZ | NO | Thời điểm tra cứu |

**Indexes**

```sql
CREATE INDEX idx_search_history_bien_so ON search_history (bien_so);
CREATE INDEX idx_search_history_user_id ON search_history (user_id) WHERE user_id IS NOT NULL;
CREATE INDEX idx_search_history_searched_at ON search_history (searched_at DESC);
CREATE INDEX idx_search_history_ip ON search_history (ip_address, searched_at DESC);
-- Index ip + time dùng cho rate limit check và abuse detection
```

**Notes:**
- `result_json` lưu snapshot để debug, không dùng cho business logic
- Retention policy: có thể xóa records cũ hơn 90 ngày bằng partitioning hoặc scheduled cleanup
- Không lưu thông tin nhạy cảm trong `result_json` (biển số đã có cột riêng)

---

### 5. violation_cache

**Mục đích:** Cache kết quả tra cứu từ partner API để giảm số lần gọi API, tăng tốc độ phản hồi và giảm chi phí.

```sql
CREATE TABLE violation_cache (
    id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    bien_so    VARCHAR(20) NOT NULL UNIQUE,
    data_json  JSONB NOT NULL,   -- kết quả đầy đủ từ partner API
    source     VARCHAR(50) NOT NULL, -- tên provider: 'csgt_api', 'third_party_x', 'scraper'
    cached_at  TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    expires_at TIMESTAMP WITH TIME ZONE NOT NULL
);
```

**Columns**

| Column | Type | Nullable | Mô tả |
|--------|------|----------|-------|
| id | UUID | NO | Primary key |
| bien_so | VARCHAR(20) | NO | Biển số, unique (1 cache entry per plate) |
| data_json | JSONB | NO | Raw response từ provider, normalized |
| source | VARCHAR(50) | NO | Tên adapter/provider đã tạo cache |
| cached_at | TIMESTAMPTZ | NO | Thời điểm cache được tạo/cập nhật |
| expires_at | TIMESTAMPTZ | NO | Thời điểm cache hết hạn (mặc định cached_at + 4h) |

**Indexes**

```sql
-- UK trên bien_so đã có index, thêm index cho expiry cleanup
CREATE INDEX idx_violation_cache_expires_at ON violation_cache (expires_at);
```

**Notes:**
- Redis là primary cache (TTL 4 giờ), PostgreSQL là secondary persistent cache
- Khi Redis miss, check PostgreSQL `violation_cache` trước khi gọi partner API
- Scheduled job chạy mỗi giờ để cleanup các rows đã `expires_at < NOW()`
- `UPSERT` khi cập nhật cache (dùng `ON CONFLICT (bien_so) DO UPDATE`)

---

### 6. blog_posts

**Mục đích:** Lưu nội dung bài viết blog phục vụ SEO và cung cấp thông tin cho người dùng.

```sql
CREATE TABLE blog_posts (
    id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title            VARCHAR(200) NOT NULL,
    slug             VARCHAR(200) NOT NULL UNIQUE,
    content          TEXT NOT NULL,
    excerpt          TEXT,
    author_id        UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    status           VARCHAR(20) NOT NULL DEFAULT 'draft',  -- 'draft'|'published'|'archived'
    thumbnail_url    VARCHAR(500),
    meta_title       VARCHAR(70),
    meta_description VARCHAR(160),
    published_at     TIMESTAMP WITH TIME ZONE,
    created_at       TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    updated_at       TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    deleted_at       TIMESTAMP WITH TIME ZONE   -- soft delete
);
```

**Columns**

| Column | Type | Nullable | Mô tả |
|--------|------|----------|-------|
| id | UUID | NO | Primary key |
| title | VARCHAR(200) | NO | Tiêu đề bài viết |
| slug | VARCHAR(200) | NO | URL-friendly slug, unique |
| content | TEXT | NO | HTML content |
| excerpt | TEXT | YES | Tóm tắt ngắn cho listing page |
| author_id | UUID | NO | FK tới `users.id` |
| status | VARCHAR(20) | NO | Trạng thái bài viết |
| thumbnail_url | VARCHAR(500) | YES | URL ảnh đại diện |
| meta_title | VARCHAR(70) | YES | SEO title (khuyến nghị ≤ 60 ký tự) |
| meta_description | VARCHAR(160) | YES | SEO description (khuyến nghị ≤ 155 ký tự) |
| published_at | TIMESTAMPTZ | YES | NULL khi chưa publish |
| created_at | TIMESTAMPTZ | NO | Thời điểm tạo |
| updated_at | TIMESTAMPTZ | NO | Thời điểm cập nhật |
| deleted_at | TIMESTAMPTZ | YES | NULL nếu chưa xóa (soft delete) |

**Indexes**

```sql
CREATE INDEX idx_blog_posts_status_published ON blog_posts (status, published_at DESC)
    WHERE deleted_at IS NULL;
CREATE INDEX idx_blog_posts_author_id ON blog_posts (author_id);
-- Full-text search
CREATE INDEX idx_blog_posts_fts ON blog_posts
    USING GIN (to_tsvector('simple', title || ' ' || COALESCE(excerpt, '')));
```

---

### 7. blog_categories

**Mục đích:** Phân loại bài viết blog theo chủ đề.

```sql
CREATE TABLE blog_categories (
    id   UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(100) NOT NULL,
    slug VARCHAR(100) NOT NULL UNIQUE
);
```

**Columns**

| Column | Type | Nullable | Mô tả |
|--------|------|----------|-------|
| id | UUID | NO | Primary key |
| name | VARCHAR(100) | NO | Tên category hiển thị |
| slug | VARCHAR(100) | NO | URL slug, unique |

**Seed data gợi ý:** `huong-dan`, `tin-tuc`, `luat-giao-thong`, `bao-hiem`, `meo-hay`

---

### 8. post_categories

**Mục đích:** Bảng trung gian nhiều-nhiều giữa bài viết và danh mục.

```sql
CREATE TABLE post_categories (
    post_id     UUID NOT NULL REFERENCES blog_posts(id) ON DELETE CASCADE,
    category_id UUID NOT NULL REFERENCES blog_categories(id) ON DELETE CASCADE,
    PRIMARY KEY (post_id, category_id)
);
```

**Indexes**

```sql
CREATE INDEX idx_post_categories_category_id ON post_categories (category_id);
-- PRIMARY KEY (post_id, category_id) đã bao gồm index compound
```

---

### 9. affiliate_clicks

**Mục đích:** Theo dõi số lần click vào các link affiliate (Shopee, bảo hiểm...) để đo hiệu quả monetization.

```sql
CREATE TABLE affiliate_clicks (
    id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    campaign   VARCHAR(100) NOT NULL,  -- 'shopee_insurance', 'mbal', 'pjico'...
    link_url   TEXT NOT NULL,
    session_id VARCHAR(64),
    user_id    UUID REFERENCES users(id) ON DELETE SET NULL,
    ip_address INET,
    referrer   VARCHAR(500),
    clicked_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);
```

**Columns**

| Column | Type | Nullable | Mô tả |
|--------|------|----------|-------|
| id | UUID | NO | Primary key |
| campaign | VARCHAR(100) | NO | Tên campaign affiliate |
| link_url | TEXT | NO | URL đích đã click (có tracking params) |
| session_id | VARCHAR(64) | YES | Session ID từ frontend |
| user_id | UUID | YES | FK tới `users.id`, NULL nếu guest |
| ip_address | INET | YES | IP của user |
| referrer | VARCHAR(500) | YES | Trang đang xem khi click |
| clicked_at | TIMESTAMPTZ | NO | Thời điểm click |

**Indexes**

```sql
CREATE INDEX idx_affiliate_clicks_campaign ON affiliate_clicks (campaign, clicked_at DESC);
CREATE INDEX idx_affiliate_clicks_user_id ON affiliate_clicks (user_id) WHERE user_id IS NOT NULL;
CREATE INDEX idx_affiliate_clicks_clicked_at ON affiliate_clicks (clicked_at DESC);
```

**Notes:**
- Dùng để tổng hợp báo cáo: click per campaign per day/week/month
- Không lưu conversion (chuyển đổi) — dữ liệu đó từ phía Shopee/đối tác

---

### 10. analytics_events

**Mục đích:** Server-side event tracking, bổ sung cho GA4 client-side. Dùng để phân tích hành vi người dùng và debug.

```sql
CREATE TABLE analytics_events (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    event_name      VARCHAR(100) NOT NULL,
    properties_json JSONB,
    session_id      VARCHAR(64),
    user_id         UUID REFERENCES users(id) ON DELETE SET NULL,
    ip_address      INET,
    created_at      TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);
```

**Columns**

| Column | Type | Nullable | Mô tả |
|--------|------|----------|-------|
| id | UUID | NO | Primary key |
| event_name | VARCHAR(100) | NO | Tên sự kiện, snake_case |
| properties_json | JSONB | YES | Metadata của event, không chứa PII |
| session_id | VARCHAR(64) | YES | Session ID từ frontend |
| user_id | UUID | YES | FK tới `users.id`, NULL nếu chưa login |
| ip_address | INET | YES | IP của requester |
| created_at | TIMESTAMPTZ | NO | Thời điểm ghi nhận |

**Indexes**

```sql
CREATE INDEX idx_analytics_events_name ON analytics_events (event_name, created_at DESC);
CREATE INDEX idx_analytics_events_session ON analytics_events (session_id);
CREATE INDEX idx_analytics_events_created_at ON analytics_events (created_at DESC);
-- JSONB index cho query theo properties cụ thể
CREATE INDEX idx_analytics_events_props ON analytics_events USING GIN (properties_json);
```

**Notes:**
- Retention policy: 6 tháng, sau đó archive hoặc delete
- Không dùng để thay thế GA4, chỉ là data backup và server-side fallback
- Cân nhắc dùng TimescaleDB extension nếu volume lớn (> 1 triệu events/ngày)

---

## Migrations Strategy

- Dùng **EF Core Migrations** cho schema management
- Migration files commit vào Git
- Môi trường: `development`, `staging`, `production` — chạy migration tự động khi deploy
- Không dùng `Database.EnsureCreated()` ở production

## Naming Conventions

| Loại | Convention | Ví dụ |
|------|-----------|-------|
| Table | snake_case, số nhiều | `blog_posts` |
| Column | snake_case | `created_at`, `user_id` |
| Primary key | `id` | `id UUID` |
| Foreign key | `{table_singular}_id` | `user_id`, `author_id` |
| Index | `idx_{table}_{columns}` | `idx_users_phone` |
| Unique constraint | `uq_{table}_{column}` | `uq_users_email` |
