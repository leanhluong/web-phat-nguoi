# API Contract — Backend Web Tra Cứu Phạt Nguội

> Phiên bản: v1.0  
> Base URL: `https://api.phatnguoi.vn/api`  
> Auth: JWT Bearer Token (header `Authorization: Bearer <token>`)  
> Content-Type: `application/json`

---

## Quy ước chung

### Response envelope

Tất cả responses đều wrap trong envelope sau:

```json
{
  "success": true,
  "data": { },
  "error": null,
  "meta": {
    "timestamp": "2026-04-13T07:00:00Z",
    "requestId": "uuid-v4"
  }
}
```

Khi lỗi:

```json
{
  "success": false,
  "data": null,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Biển số không hợp lệ",
    "details": []
  },
  "meta": {
    "timestamp": "2026-04-13T07:00:00Z",
    "requestId": "uuid-v4"
  }
}
```

### HTTP Status Codes

| Code | Ý nghĩa |
|------|---------|
| 200  | OK |
| 201  | Created |
| 204  | No Content |
| 400  | Bad Request |
| 401  | Unauthorized |
| 403  | Forbidden |
| 404  | Not Found |
| 429  | Too Many Requests |
| 500  | Internal Server Error |

### Rate Limiting

- Public endpoints: 30 requests/phút per IP
- Authenticated endpoints: 100 requests/phút per user
- Header trả về: `X-RateLimit-Limit`, `X-RateLimit-Remaining`, `X-RateLimit-Reset`

---

## 1. Tra cứu (Public)

### GET /api/tracuu

Tra cứu phạt nguội theo biển số xe. Kết quả được cache trong Redis.

- **Auth required:** Không
- **Rate limit:** 10 requests/phút per IP (strict)

**Query Parameters**

| Tên | Kiểu | Bắt buộc | Mô tả |
|-----|------|-----------|-------|
| bienso | string | Có | Biển số xe, ví dụ: `51A-12345` |

**Request**

```
GET /api/tracuu?bienso=51A-12345
```

**Response 200 — Có kết quả**

```json
{
  "success": true,
  "data": {
    "bienso": "51A-12345",
    "violations": [
      {
        "id": "vio_abc123",
        "ngayPhat": "2026-03-10",
        "loaiVi Pham": "Vượt đèn đỏ",
        "diaDiem": "Ngã tư Hàng Xanh, Q.Bình Thạnh, TP.HCM",
        "mucPhat": "800000",
        "donVi": "CA TP.HCM",
        "trangThai": "CHUA_NOP_PHAT",
        "soQuyetDinh": "QD-001234/2026"
      }
    ],
    "totalViolations": 1,
    "totalUnpaid": 1,
    "fromCache": true,
    "cachedAt": "2026-04-13T06:00:00Z"
  },
  "error": null
}
```

**Response 200 — Không có vi phạm**

```json
{
  "success": true,
  "data": {
    "bienso": "51A-12345",
    "violations": [],
    "totalViolations": 0,
    "totalUnpaid": 0,
    "fromCache": false,
    "cachedAt": null
  },
  "error": null
}
```

**Response 400 — Biển số không hợp lệ**

```json
{
  "success": false,
  "data": null,
  "error": {
    "code": "INVALID_BIEN_SO",
    "message": "Biển số không đúng định dạng. Ví dụ hợp lệ: 51A-12345, 30K-99999",
    "details": []
  }
}
```

**Response 503 — Partner API không khả dụng**

```json
{
  "success": false,
  "data": null,
  "error": {
    "code": "PARTNER_API_UNAVAILABLE",
    "message": "Hệ thống tra cứu đang tạm thời gián đoạn. Vui lòng thử lại sau.",
    "details": []
  }
}
```

**Notes:**
- Biển số normalize trước khi tra cứu (uppercase, bỏ dấu cách thừa)
- Nếu cache còn hiệu lực (TTL 4 giờ), trả về kết quả cache, không gọi partner API
- Luôn ghi vào bảng `search_history` kể cả khi trả về cache
- Nếu user đang đăng nhập (token hợp lệ), ghi `user_id` vào `search_history`

---

### GET /api/tracuu/history

Lấy lịch sử kết quả tra cứu của một biển số (từ cache nội bộ, không gọi partner API).

- **Auth required:** Không
- **Rate limit:** 20 requests/phút per IP

**Query Parameters**

| Tên | Kiểu | Bắt buộc | Mô tả |
|-----|------|-----------|-------|
| bienso | string | Có | Biển số xe |
| page | int | Không | Trang (default: 1) |
| pageSize | int | Không | Số bản ghi mỗi trang (default: 10, max: 50) |

**Request**

```
GET /api/tracuu/history?bienso=51A-12345&page=1&pageSize=10
```

**Response 200**

```json
{
  "success": true,
  "data": {
    "bienso": "51A-12345",
    "items": [
      {
        "searchedAt": "2026-04-13T06:30:00Z",
        "totalViolations": 1,
        "source": "CACHE"
      },
      {
        "searchedAt": "2026-04-12T08:00:00Z",
        "totalViolations": 1,
        "source": "PARTNER_API"
      }
    ],
    "pagination": {
      "page": 1,
      "pageSize": 10,
      "total": 2,
      "totalPages": 1
    }
  },
  "error": null
}
```

**Notes:**
- Chỉ trả về metadata lịch sử tra cứu, không trả về chi tiết vi phạm (privacy)
- Không yêu cầu auth để tra cứu history của biển số bất kỳ (dữ liệu không nhạy cảm)

---

## 2. Thông báo — Subscription

### POST /api/subscriptions

Đăng ký nhận thông báo khi biển số có phạt mới. Không cần tài khoản.

- **Auth required:** Không

**Request Body**

```json
{
  "email": "user@example.com",
  "bienso": "51A-12345",
  "channels": ["email"],
  "phone": null
}
```

| Trường | Kiểu | Bắt buộc | Mô tả |
|--------|------|-----------|-------|
| email | string | Có | Email nhận thông báo |
| bienso | string | Có | Biển số xe cần theo dõi |
| channels | array | Có | Kênh thông báo: `["email"]`, `["sms"]`, `["email","sms"]` |
| phone | string | Không | Số điện thoại (bắt buộc nếu channels có `sms`) |

**Response 201**

```json
{
  "success": true,
  "data": {
    "id": "sub_xyz789",
    "email": "user@example.com",
    "bienso": "51A-12345",
    "channels": ["email"],
    "isActive": true,
    "createdAt": "2026-04-13T07:00:00Z",
    "unsubscribeUrl": "https://phatnguoi.vn/unsubscribe?token=abc123token"
  },
  "error": null
}
```

**Response 409 — Đã đăng ký rồi**

```json
{
  "success": false,
  "data": null,
  "error": {
    "code": "SUBSCRIPTION_EXISTS",
    "message": "Email này đã đăng ký theo dõi biển số 51A-12345 rồi."
  }
}
```

**Notes:**
- Gửi email xác nhận với link verify sau khi tạo subscription
- Subscription chỉ kích hoạt sau khi user click link verify trong email
- `token` trong DB dùng để unsubscribe an toàn không cần auth

---

### DELETE /api/subscriptions/{id}

Hủy đăng ký nhận thông báo.

- **Auth required:** Không (dùng token)

**Query Parameters**

| Tên | Kiểu | Bắt buộc | Mô tả |
|-----|------|-----------|-------|
| token | string | Có | Token unsubscribe (lấy từ email) |

**Request**

```
DELETE /api/subscriptions/sub_xyz789?token=abc123token
```

**Response 204** — No content

**Response 404**

```json
{
  "success": false,
  "data": null,
  "error": {
    "code": "SUBSCRIPTION_NOT_FOUND",
    "message": "Không tìm thấy subscription hoặc token không hợp lệ."
  }
}
```

---

### GET /api/subscriptions

Kiểm tra danh sách subscription của một email.

- **Auth required:** Không

**Query Parameters**

| Tên | Kiểu | Bắt buộc | Mô tả |
|-----|------|-----------|-------|
| email | string | Có | Email cần kiểm tra |

**Response 200**

```json
{
  "success": true,
  "data": {
    "email": "user@example.com",
    "subscriptions": [
      {
        "id": "sub_xyz789",
        "bienso": "51A-12345",
        "isActive": true,
        "channels": ["email"],
        "createdAt": "2026-04-13T07:00:00Z",
        "notifiedAt": "2026-04-10T08:00:00Z"
      }
    ],
    "total": 1
  },
  "error": null
}
```

---

## 3. Auth

### POST /api/auth/register

Tạo tài khoản mới.

- **Auth required:** Không

**Request Body**

```json
{
  "email": "user@example.com",
  "password": "P@ssw0rd123",
  "fullName": "Nguyễn Văn A",
  "phone": "0901234567"
}
```

| Trường | Kiểu | Bắt buộc | Validation |
|--------|------|-----------|-----------|
| email | string | Có | Valid email format |
| password | string | Có | Tối thiểu 8 ký tự, có chữ hoa + số |
| fullName | string | Có | 2–100 ký tự |
| phone | string | Không | Số VN hợp lệ (09x, 08x, 03x...) |

**Response 201**

```json
{
  "success": true,
  "data": {
    "userId": "usr_abc123",
    "email": "user@example.com",
    "message": "Tài khoản đã được tạo. Vui lòng kiểm tra email để xác nhận."
  },
  "error": null
}
```

**Notes:**
- Gửi email verify sau khi tạo tài khoản
- Tài khoản chưa verify vẫn có thể login nhưng `isVerified: false`

---

### POST /api/auth/login

Đăng nhập, lấy access token và refresh token.

- **Auth required:** Không

**Request Body**

```json
{
  "email": "user@example.com",
  "password": "P@ssw0rd123"
}
```

**Response 200**

```json
{
  "success": true,
  "data": {
    "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "refreshToken": "rt_opaque_token_here",
    "expiresIn": 900,
    "tokenType": "Bearer",
    "user": {
      "id": "usr_abc123",
      "email": "user@example.com",
      "fullName": "Nguyễn Văn A",
      "role": "user",
      "isVerified": true
    }
  },
  "error": null
}
```

**Notes:**
- `accessToken` TTL: 15 phút
- `refreshToken` TTL: 30 ngày, lưu trong HTTP-only cookie hoặc secure storage
- Lưu refresh token hash vào DB để có thể revoke

---

### POST /api/auth/refresh

Gia hạn access token bằng refresh token.

- **Auth required:** Không

**Request Body**

```json
{
  "refreshToken": "rt_opaque_token_here"
}
```

**Response 200**

```json
{
  "success": true,
  "data": {
    "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "refreshToken": "rt_new_opaque_token_here",
    "expiresIn": 900,
    "tokenType": "Bearer"
  },
  "error": null
}
```

**Notes:**
- Refresh token rotation: mỗi lần refresh, token cũ bị revoke, token mới được cấp
- Nếu refresh token đã dùng (reuse detection), revoke toàn bộ session của user đó

---

### POST /api/auth/logout

Đăng xuất, revoke refresh token.

- **Auth required:** Có

**Request Body**

```json
{
  "refreshToken": "rt_opaque_token_here"
}
```

**Response 204** — No content

---

## 4. User

### GET /api/users/me

Lấy thông tin tài khoản đang đăng nhập.

- **Auth required:** Có

**Response 200**

```json
{
  "success": true,
  "data": {
    "id": "usr_abc123",
    "email": "user@example.com",
    "fullName": "Nguyễn Văn A",
    "phone": "0901234567",
    "role": "user",
    "isVerified": true,
    "createdAt": "2026-01-01T00:00:00Z",
    "updatedAt": "2026-04-01T00:00:00Z"
  },
  "error": null
}
```

---

### PUT /api/users/me

Cập nhật thông tin cá nhân.

- **Auth required:** Có

**Request Body**

```json
{
  "fullName": "Nguyễn Văn B",
  "phone": "0909876543"
}
```

**Response 200**

```json
{
  "success": true,
  "data": {
    "id": "usr_abc123",
    "email": "user@example.com",
    "fullName": "Nguyễn Văn B",
    "phone": "0909876543",
    "updatedAt": "2026-04-13T07:00:00Z"
  },
  "error": null
}
```

**Notes:**
- Không cho phép đổi email qua endpoint này (cần flow riêng với verification)
- Không cho phép đổi password qua endpoint này

---

### GET /api/users/me/bienso

Lấy danh sách biển số đã lưu của user.

- **Auth required:** Có

**Response 200**

```json
{
  "success": true,
  "data": {
    "items": [
      {
        "id": "plate_001",
        "bienso": "51A-12345",
        "nickname": "Xe nhà",
        "createdAt": "2026-02-01T00:00:00Z"
      },
      {
        "id": "plate_002",
        "bienso": "30K-56789",
        "nickname": "Xe công ty",
        "createdAt": "2026-03-15T00:00:00Z"
      }
    ],
    "total": 2
  },
  "error": null
}
```

---

### POST /api/users/me/bienso

Thêm biển số vào danh sách theo dõi.

- **Auth required:** Có

**Request Body**

```json
{
  "bienso": "51B-99999",
  "nickname": "Xe vợ"
}
```

| Trường | Kiểu | Bắt buộc | Mô tả |
|--------|------|-----------|-------|
| bienso | string | Có | Biển số xe |
| nickname | string | Không | Tên gợi nhớ (max 50 ký tự) |

**Response 201**

```json
{
  "success": true,
  "data": {
    "id": "plate_003",
    "bienso": "51B-99999",
    "nickname": "Xe vợ",
    "createdAt": "2026-04-13T07:00:00Z"
  },
  "error": null
}
```

**Notes:**
- Tối đa 5 biển số per user (có thể nâng lên với tài khoản premium sau này)
- Trùng biển số với user đó trả về 409

---

### DELETE /api/users/me/bienso/{id}

Xóa biển số khỏi danh sách theo dõi.

- **Auth required:** Có

**Request**

```
DELETE /api/users/me/bienso/plate_003
```

**Response 204** — No content

**Response 404** — Không tìm thấy hoặc không thuộc user này

---

## 5. Blog

### GET /api/blog/posts

Lấy danh sách bài viết (published). Dùng cho SEO listing pages.

- **Auth required:** Không

**Query Parameters**

| Tên | Kiểu | Bắt buộc | Mô tả |
|-----|------|-----------|-------|
| page | int | Không | Trang (default: 1) |
| pageSize | int | Không | Số bài (default: 10, max: 50) |
| category | string | Không | Slug category để lọc |
| q | string | Không | Full-text search |

**Response 200**

```json
{
  "success": true,
  "data": {
    "items": [
      {
        "id": "post_001",
        "title": "Cách tra cứu phạt nguội nhanh nhất 2026",
        "slug": "cach-tra-cuu-phat-nguoi-2026",
        "excerpt": "Hướng dẫn tra cứu vi phạm giao thông...",
        "authorName": "Admin",
        "publishedAt": "2026-04-01T00:00:00Z",
        "categories": ["huong-dan", "tra-cuu"],
        "thumbnailUrl": "https://cdn.phatnguoi.vn/img/post_001.webp"
      }
    ],
    "pagination": {
      "page": 1,
      "pageSize": 10,
      "total": 25,
      "totalPages": 3
    }
  },
  "error": null
}
```

---

### GET /api/blog/posts/{slug}

Lấy chi tiết bài viết theo slug. Dùng cho trang chi tiết bài viết.

- **Auth required:** Không

**Response 200**

```json
{
  "success": true,
  "data": {
    "id": "post_001",
    "title": "Cách tra cứu phạt nguội nhanh nhất 2026",
    "slug": "cach-tra-cuu-phat-nguoi-2026",
    "content": "<h2>Nội dung HTML đầy đủ...</h2>",
    "excerpt": "Hướng dẫn tra cứu vi phạm giao thông...",
    "authorId": "usr_admin01",
    "authorName": "Admin",
    "status": "published",
    "publishedAt": "2026-04-01T00:00:00Z",
    "updatedAt": "2026-04-05T00:00:00Z",
    "categories": [
      { "id": "cat_001", "name": "Hướng dẫn", "slug": "huong-dan" }
    ],
    "seo": {
      "metaTitle": "Tra Cứu Phạt Nguội 2026 | Nhanh - Chính Xác",
      "metaDescription": "Hướng dẫn tra cứu phạt nguội theo biển số..."
    },
    "thumbnailUrl": "https://cdn.phatnguoi.vn/img/post_001.webp"
  },
  "error": null
}
```

---

### POST /api/blog/posts

Tạo bài viết mới (Admin only).

- **Auth required:** Có (role: `admin`)

**Request Body**

```json
{
  "title": "Tiêu đề bài viết",
  "slug": "tieu-de-bai-viet",
  "content": "<p>Nội dung HTML</p>",
  "excerpt": "Tóm tắt ngắn",
  "categoryIds": ["cat_001", "cat_002"],
  "status": "draft",
  "metaTitle": "SEO Title",
  "metaDescription": "SEO Description",
  "thumbnailUrl": "https://cdn.phatnguoi.vn/img/thumb.webp",
  "publishedAt": null
}
```

**Response 201**

```json
{
  "success": true,
  "data": {
    "id": "post_002",
    "slug": "tieu-de-bai-viet",
    "status": "draft",
    "createdAt": "2026-04-13T07:00:00Z"
  },
  "error": null
}
```

**Notes:**
- `status`: `draft` | `published` | `archived`
- `publishedAt` null khi draft, tự set khi publish nếu không truyền

---

### PUT /api/blog/posts/{id}

Cập nhật bài viết (Admin only).

- **Auth required:** Có (role: `admin`)

**Request Body** — Tất cả fields đều optional (partial update)

```json
{
  "title": "Tiêu đề mới",
  "content": "<p>Nội dung mới</p>",
  "status": "published"
}
```

**Response 200** — Trả về bài viết đã cập nhật (cấu trúc như POST response)

---

### DELETE /api/blog/posts/{id}

Xóa bài viết (Admin only). Soft delete.

- **Auth required:** Có (role: `admin`)

**Response 204** — No content

---

## 6. Analytics (Internal)

### POST /api/analytics/events

Ghi lại sự kiện analytics từ frontend. Endpoint này chủ yếu để bổ sung server-side tracking bên cạnh GA4 client-side.

- **Auth required:** Không

**Request Body**

```json
{
  "eventName": "search_plate",
  "properties": {
    "bienso_masked": "51A-***45",
    "source": "homepage",
    "hasResult": true,
    "violationCount": 1
  },
  "sessionId": "sess_abc123",
  "pageUrl": "https://phatnguoi.vn/"
}
```

| Trường | Kiểu | Bắt buộc | Mô tả |
|--------|------|-----------|-------|
| eventName | string | Có | Tên event, snake_case |
| properties | object | Không | JSON tự do, không chứa PII |
| sessionId | string | Không | Session ID từ frontend |
| pageUrl | string | Không | URL hiện tại |

**Response 202** — Accepted (fire-and-forget, không block frontend)

```json
{
  "success": true,
  "data": { "accepted": true },
  "error": null
}
```

**Danh sách event names chuẩn**

| Event | Khi nào fire |
|-------|-------------|
| `search_plate` | User tra cứu biển số |
| `search_result_view` | Hiển thị kết quả |
| `subscription_start` | Bắt đầu form đăng ký |
| `subscription_complete` | Đăng ký thành công |
| `affiliate_click` | Click vào link affiliate |
| `blog_view` | Xem bài viết |
| `register_start` | Bắt đầu đăng ký tài khoản |
| `login` | Đăng nhập thành công |

**Notes:**
- Backend lưu vào bảng `analytics_events` và forward lên GA4 Measurement Protocol nếu cần
- Không lưu PII (biển số phải mask, không lưu email/phone)
- IP address lấy từ request header phía server, không cần frontend gửi lên

---

## 7. Health

### GET /api/health

Kiểm tra trạng thái hệ thống. Dùng cho load balancer health check và monitoring.

- **Auth required:** Không

**Response 200 — Healthy**

```json
{
  "status": "healthy",
  "version": "1.0.0",
  "timestamp": "2026-04-13T07:00:00Z",
  "checks": {
    "database": "ok",
    "redis": "ok",
    "partnerApi": "ok"
  }
}
```

**Response 503 — Degraded**

```json
{
  "status": "degraded",
  "version": "1.0.0",
  "timestamp": "2026-04-13T07:00:00Z",
  "checks": {
    "database": "ok",
    "redis": "ok",
    "partnerApi": "error"
  }
}
```

**Notes:**
- `partnerApi` error không làm hệ thống unhealthy hoàn toàn (có cache fallback)
- Chỉ trả về 503 nếu `database` hoặc `redis` down
- Endpoint `/api/health/live` chỉ check process còn sống (dùng cho Kubernetes liveness probe)
- Endpoint `/api/health/ready` check đầy đủ dependencies (dùng cho readiness probe)
