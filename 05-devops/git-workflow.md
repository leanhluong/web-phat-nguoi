# Git Workflow

## Mục lục

1. [Branch Strategy](#1-branch-strategy)
2. [Naming Convention](#2-naming-convention)
3. [Commit Message Convention](#3-commit-message-convention)
4. [PR Process](#4-pr-process)
5. [Protected Branches](#5-protected-branches)
6. [Release Process](#6-release-process)
7. [Tag Versioning](#7-tag-versioning)

---

## 1. Branch Strategy

Dự án dùng **GitHub Flow** mở rộng với các nhánh chính:

```
main          ──────────────────────────────────────── (production)
               ↑ merge qua PR (sau review)
develop       ──────────────────────────────────────── (staging / integration)
               ↑ merge qua PR (sau review)
feature/*     ──────── (tính năng mới)
fix/*         ──────── (bug fix bình thường)
hotfix/*      ──────── (fix khẩn cấp trực tiếp vào main)
chore/*       ──────── (maintenance, upgrade deps, config)
docs/*        ──────── (cập nhật tài liệu)
```

### Luồng làm việc thông thường

```
develop → feature/xxx → (PR) → develop → (PR) → main
```

### Luồng hotfix

```
main → hotfix/xxx → (PR) → main → cherry-pick → develop
```

---

## 2. Naming Convention

### Branch names

| Loại | Format | Ví dụ |
|------|--------|-------|
| Feature | `feature/<slug>` | `feature/tracuu-cache` |
| Bug fix | `fix/<slug>` | `fix/search-empty-result` |
| Hotfix | `hotfix/<slug>` | `hotfix/critical-api-error` |
| Chore | `chore/<slug>` | `chore/upgrade-nextjs-15` |
| Docs | `docs/<slug>` | `docs/api-endpoints` |
| Refactor | `refactor/<slug>` | `refactor/search-service` |

### Quy tắc đặt tên nhánh

- Dùng **kebab-case** (chữ thường, nối bằng `-`)
- Ngắn gọn, mô tả được mục đích
- Không dùng ký tự đặc biệt ngoài `-`
- Không dùng chữ hoa

```bash
# Đúng
git checkout -b feature/tracuu-bien-so
git checkout -b fix/loi-ket-qua-rong
git checkout -b hotfix/api-500-error

# Sai
git checkout -b Feature/TracuuBienSo
git checkout -b fix_loi_ket_qua
git checkout -b hotfix-critical-error-for-api-500
```

---

## 3. Commit Message Convention

Dự án áp dụng **Conventional Commits** (https://www.conventionalcommits.org).

### Format

```
<type>(<scope>): <subject>

[body - tuỳ chọn]

[footer - tuỳ chọn]
```

### Các loại `type`

| Type | Dùng khi |
|------|----------|
| `feat` | Thêm tính năng mới |
| `fix` | Sửa bug |
| `docs` | Cập nhật tài liệu |
| `style` | Thay đổi format code (không ảnh hưởng logic) |
| `refactor` | Tái cấu trúc code (không thêm feature, không fix bug) |
| `test` | Thêm hoặc sửa tests |
| `chore` | Maintenance: cập nhật deps, config CI, v.v. |
| `perf` | Cải thiện hiệu năng |
| `ci` | Thay đổi CI/CD config |
| `revert` | Hoàn tác commit trước |

### Các `scope` thường dùng

| Scope | Phạm vi |
|-------|---------|
| `api` | Backend API |
| `fe` | Frontend Next.js |
| `db` | Database / migrations |
| `cache` | Redis caching |
| `auth` | Xác thực / phân quyền |
| `search` | Tính năng tra cứu |
| `affiliate` | Tích hợp affiliate |
| `notification` | Thông báo |
| `ci` | CI/CD pipeline |
| `docker` | Docker / deployment |

### Ví dụ commit messages

```bash
# Feature mới
feat(search): thêm tra cứu theo số khung số máy
feat(cache): cache kết quả tra cứu 5 phút với Redis
feat(affiliate): tích hợp Shopee Affiliate link vào trang kết quả

# Bug fix
fix(search): xử lý kết quả rỗng khi biển số không tồn tại
fix(api): trả về 400 thay vì 500 khi biển số không hợp lệ
fix(fe): sửa lỗi hydration mismatch trên trang kết quả

# Docs
docs(api): cập nhật endpoint tra cứu trong swagger
docs(setup): thêm hướng dẫn cài Redis local

# Refactor
refactor(search): tách logic validate biển số thành service riêng

# Chore
chore(deps): nâng cấp Next.js lên 14.2.5
chore(ci): thêm step cache Docker layer trong workflow

# Test
test(search): thêm unit test cho PlateValidator

# Commit có breaking change
feat(api)!: đổi format response tra cứu sang v2

BREAKING CHANGE: field `violations` đổi tên thành `results`
Cập nhật frontend để dùng field mới.
```

### Quy tắc viết subject

- Bắt đầu bằng động từ (thêm, sửa, cập nhật, xoá, tích hợp...)
- Không kết thúc bằng dấu chấm
- Tối đa 72 ký tự
- Dùng tiếng Việt hoặc tiếng Anh (nhất quán trong team)

---

## 4. PR Process

### Tạo PR

1. Push nhánh lên GitHub:
   ```bash
   git push -u origin feature/tracuu-cache
   ```

2. Mở PR từ GitHub UI hoặc GitHub CLI:
   ```bash
   gh pr create --base develop --title "feat(cache): cache kết quả tra cứu với Redis"
   ```

3. Điền đầy đủ PR template:

```markdown
## Mô tả
Thêm caching kết quả tra cứu vào Redis để giảm tải API bên thứ ba.

## Loại thay đổi
- [x] feat: Tính năng mới
- [ ] fix: Bug fix
- [ ] refactor: Refactor
- [ ] chore: Maintenance

## Checklist
- [x] Code đã được lint và không có lỗi
- [x] Đã thêm unit tests
- [x] Tests đều pass
- [x] Đã cập nhật tài liệu nếu cần
- [x] Không có breaking changes

## Screenshots (nếu có UI changes)

## Notes cho reviewer
Cache TTL 5 phút. Cần review logic invalidation khi dữ liệu thay đổi.
```

### Review quy trình

```
[Draft PR] → [Ready for Review] → [Code Review] → [Approved] → [Merge]
     ↓               ↑                  ↓
  (đang dev)    (mark ready)      (request changes)
                                        ↓
                                   (fix & push)
```

- **Draft PR:** Dùng khi đang làm, muốn nhận feedback sớm
- **Ready for Review:** Khi code hoàn chỉnh, assign reviewer
- **Review:** Reviewer comment, approve hoặc request changes
- **Merge:** Dùng **Squash and merge** để giữ history gọn

### Squash and merge

Khi merge PR vào `develop` hoặc `main`, dùng **Squash and merge** để gộp các commit lại thành 1 commit duy nhất với message rõ ràng.

---

## 5. Protected Branches

### Cấu hình trên GitHub

Vào **Repository → Settings → Branches → Add rule**:

**Nhánh `main`:**
- Require pull request reviews before merging: **1 review**
- Dismiss stale reviews when new commits are pushed: **bật**
- Require status checks to pass: **bật** (test CI phải pass)
- Require branches to be up to date: **bật**
- Include administrators: **bật** (không ai được bypass)
- Do not allow force pushes: **bật**
- Do not allow deletions: **bật**

**Nhánh `develop`:**
- Require pull request reviews: **1 review**
- Require status checks to pass: **bật**
- Do not allow force pushes: **bật**

---

## 6. Release Process

### Quy trình release

```bash
# 1. Đảm bảo develop ổn định, tất cả tests pass

# 2. Tạo PR từ develop → main
gh pr create \
  --base main \
  --head develop \
  --title "release: v1.2.0" \
  --body "Release v1.2.0 — xem CHANGELOG.md để biết chi tiết"

# 3. Review và merge PR

# 4. Tạo tag version trên main
git checkout main
git pull origin main
git tag -a v1.2.0 -m "Release version 1.2.0"
git push origin v1.2.0

# 5. Tạo GitHub Release từ tag
gh release create v1.2.0 \
  --title "v1.2.0 — Thêm cache Redis và tích hợp affiliate" \
  --notes-file CHANGELOG.md
```

### CHANGELOG

Cập nhật `CHANGELOG.md` theo format:

```markdown
## [1.2.0] - 2025-01-15

### Added
- Cache kết quả tra cứu với Redis (TTL 5 phút)
- Tích hợp Shopee Affiliate link
- Trang kết quả hiển thị sản phẩm liên quan

### Fixed
- Lỗi trống kết quả khi biển số có dấu cách thừa
- CORS error trên Safari iOS

### Changed
- Cải thiện UX trang tra cứu (loading state)

## [1.1.0] - 2025-01-01
...
```

---

## 7. Tag Versioning

Dự án dùng **Semantic Versioning** (SemVer): `vMAJOR.MINOR.PATCH`

| Loại | Khi nào tăng | Ví dụ |
|------|-------------|-------|
| MAJOR | Breaking changes | v1.0.0 → v2.0.0 |
| MINOR | Tính năng mới, backward compatible | v1.0.0 → v1.1.0 |
| PATCH | Bug fix, backward compatible | v1.0.0 → v1.0.1 |

### Ví dụ tags

```
v1.0.0  — Launch MVP
v1.0.1  — Hotfix lỗi tra cứu
v1.1.0  — Thêm cache Redis
v1.2.0  — Tích hợp affiliate
v2.0.0  — Rewrite API response format (breaking)
```

### Lệnh tạo và xem tags

```bash
# Xem tất cả tags
git tag -l

# Tạo annotated tag (khuyến nghị)
git tag -a v1.2.0 -m "Release v1.2.0"

# Push tag lên remote
git push origin v1.2.0

# Push tất cả tags
git push origin --tags

# Xoá tag local (nếu nhầm)
git tag -d v1.2.0

# Xoá tag remote (cẩn thận!)
git push origin --delete v1.2.0
```
