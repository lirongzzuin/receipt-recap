# 취향영수증 배포 가이드 (Cloudflare Pages)

## 사전 준비

- Node.js 20+ 설치
- [Cloudflare 계정](https://cloudflare.com) (무료 가능)
- [Neon 계정](https://neon.tech) (PostgreSQL, 무료 플랜 가능)
- [Toss Payments 계정](https://developers.tosspayments.com) (테스트 모드 사용 가능)
- [Google Cloud Console](https://console.cloud.google.com) 프로젝트 (OAuth 2.0)

---

## 1단계: Neon PostgreSQL 데이터베이스 설정

```bash
# 1. neon.tech에서 프로젝트 생성
# 2. Connection Details에서 두 가지 연결 문자열 복사:
#    - Pooled (pgbouncer=true): DATABASE_URL 용
#    - Direct connection: DIRECT_URL 용
```

**로컬에서 DB 마이그레이션 실행:**
```bash
# .env.local에 DATABASE_URL, DIRECT_URL 설정 후:
npx prisma migrate deploy
# 또는 처음 설정 시:
npx prisma db push
```

---

## 2단계: Cloudflare 설정

### 2a. R2 버킷 생성
1. Cloudflare 대시보드 → R2 → 버킷 만들기
2. 버킷 이름: `receipt-recap-images`
3. 퍼블릭 액세스 활성화 (영수증 이미지 공개 제공용)
4. 커스텀 도메인 설정 (예: `images.rcpt.kr`)
5. R2 API 토큰 생성 → `STORAGE_ACCESS_KEY`, `STORAGE_SECRET_KEY` 메모

### 2b. wrangler CLI 설치 및 로그인
```bash
npm install -g wrangler
wrangler login
```

---

## 3단계: 환경 변수 준비

모든 비밀 키 생성:
```bash
# AUTH_SECRET
openssl rand -base64 32

# ENCRYPTION_KEY (반드시 64자 hex)
openssl rand -hex 32

# CRON_SECRET
openssl rand -hex 32
```

---

## 4단계: wrangler secret 등록

**Cloudflare Workers 환경 변수(비밀값)를 등록합니다:**

```bash
cd /path/to/receipt-recap

# 인증
wrangler secret put AUTH_SECRET
wrangler secret put AUTH_GOOGLE_ID
wrangler secret put AUTH_GOOGLE_SECRET

# 데이터베이스
wrangler secret put DATABASE_URL      # Pooled URL
wrangler secret put DIRECT_URL        # Direct URL (마이그레이션용 참고)

# 결제
wrangler secret put TOSS_CLIENT_KEY
wrangler secret put TOSS_SECRET_KEY
wrangler secret put TOSS_WEBHOOK_SECRET

# 암호화 (빌링키 보호)
wrangler secret put ENCRYPTION_KEY

# 스토리지
wrangler secret put STORAGE_ACCESS_KEY
wrangler secret put STORAGE_SECRET_KEY
wrangler secret put STORAGE_BUCKET
wrangler secret put STORAGE_REGION
wrangler secret put STORAGE_ENDPOINT
wrangler secret put STORAGE_CDN_URL

# Cron 보안
wrangler secret put CRON_SECRET
```

> ⚠️ `wrangler.toml`의 `[vars]` 섹션에는 비밀 아닌 설정값만 포함합니다.
> (`NODE_ENV`, `USE_NEON_ADAPTER=true` 등)

---

## 5단계: Cloudflare Pages에 배포

### 방법 A: GitHub 연동 자동 배포 (권장)

1. GitHub에 코드 푸시:
   ```bash
   git init
   git add .
   git commit -m "Initial commit"
   git branch -M main
   git remote add origin https://github.com/your-username/receipt-recap.git
   git push -u origin main
   ```

2. Cloudflare 대시보드 → Pages → 프로젝트 만들기 → Git에 연결
3. 빌드 설정:
   - **빌드 명령**: `npm run cf:build`
   - **빌드 출력 디렉토리**: `.open-next/assets`
   - **Node.js 버전**: `20`
4. 환경 변수는 Pages 대시보드 → 설정 → 환경 변수에서 추가 (wrangler secret과 동일한 값)

### 방법 B: wrangler CLI 직접 배포

```bash
# 빌드 (Next.js → Cloudflare Workers 형식으로 변환)
npm run cf:build

# 미리보기 (로컬에서 Workers 환경 시뮬레이션)
npm run cf:preview

# 실제 배포
npm run cf:deploy
```

---

## 6단계: 도메인 및 OAuth 리다이렉트 설정

### Google OAuth 업데이트
1. [console.cloud.google.com](https://console.cloud.google.com) → OAuth 2.0 클라이언트 → 승인된 리다이렉트 URI 추가:
   ```
   https://your-domain.com/api/auth/callback/google
   ```

### Toss Payments 설정
1. 토스 개발자 콘솔 → 내 상점 → 도메인 추가:
   ```
   https://your-domain.com
   ```
2. 웹훅 URL 설정:
   ```
   https://your-domain.com/api/webhooks/toss
   ```

---

## 7단계: Cron Trigger 확인

`wrangler.toml`에 설정된 Cron (`0 0 * * *`)은 Cloudflare 대시보드 → Workers → 현재 Worker → 트리거에서 확인/수정 가능합니다.

Cron은 `/api/cron/billing` 엔드포인트를 GET 요청으로 호출합니다.

---

## 로컬 개발 (참고)

```bash
# .env.local 설정 (.env.local.example 참고)
cp .env.local.example .env.local
# 값 직접 입력 (DB: Neon, 스토리지: 실제 R2 또는 MinIO)

npm install
npx prisma db push   # DB 스키마 동기화
npm run dev          # http://localhost:3000
```

---

## 환경 변수 체크리스트

| 변수 | 필수 | 설명 |
|------|------|------|
| `AUTH_SECRET` | ✅ | NextAuth 세션 서명 키 |
| `AUTH_GOOGLE_ID` | ✅ | Google OAuth Client ID |
| `AUTH_GOOGLE_SECRET` | ✅ | Google OAuth Client Secret |
| `DATABASE_URL` | ✅ | Neon PostgreSQL (풀링) URL |
| `DIRECT_URL` | ✅ | Neon PostgreSQL 직접 연결 URL |
| `USE_NEON_ADAPTER` | ✅ | Cloudflare: `"true"` / 로컬: `"false"` |
| `TOSS_CLIENT_KEY` | ✅ | 토스 결제 클라이언트 키 |
| `TOSS_SECRET_KEY` | ✅ | 토스 결제 시크릿 키 |
| `TOSS_WEBHOOK_SECRET` | ✅ | 토스 웹훅 서명 검증 키 |
| `ENCRYPTION_KEY` | ✅ | 64자 hex (AES-256 빌링키 암호화) |
| `STORAGE_ACCESS_KEY` | ✅ | R2/S3 접근 키 |
| `STORAGE_SECRET_KEY` | ✅ | R2/S3 시크릿 키 |
| `STORAGE_BUCKET` | ✅ | 버킷 이름 |
| `STORAGE_REGION` | ✅ | 리전 (`auto` for R2) |
| `STORAGE_ENDPOINT` | ✅ | R2/S3 엔드포인트 URL |
| `STORAGE_CDN_URL` | ✅ | 이미지 공개 CDN URL |
| `CRON_SECRET` | ✅ | Cron 엔드포인트 보안 토큰 |
| `NEXT_PUBLIC_TOSS_CLIENT_KEY` | ✅ | 프론트에서 사용하는 토스 키 |
| `RESVG_WASM_URL` | ❌ | WASM CDN URL (기본값: jsdelivr) |

---

## 트러블슈팅

### 빌드 실패: "Module not found"
```bash
npm install  # 의존성 재설치
npx prisma generate  # Prisma 클라이언트 재생성
```

### DB 연결 실패
- `DATABASE_URL`이 pooling URL인지 확인 (`pgbouncer=true` 포함)
- Neon 프로젝트가 활성 상태인지 확인

### 이미지 생성 실패
- `STORAGE_*` 환경 변수 모두 설정됐는지 확인
- R2 버킷 퍼블릭 읽기 권한 확인
- `RESVG_WASM_URL` CDN 접근 가능한지 확인

### Toss 결제 실패
- 테스트 키 vs 라이브 키 확인
- `ENCRYPTION_KEY`가 정확히 64자 hex인지 확인 (`openssl rand -hex 32` 출력값)
