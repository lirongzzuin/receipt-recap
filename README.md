# 취향영수증 (Receipt Recap)

> 내 취향을 영수증으로 — 유튜브·멜론·지니·넷플릭스·티빙·왓챠의 소비 기록을 감성 영수증으로 변환하는 모바일 PWA

---

## 서비스 개요

취향영수증은 다양한 콘텐츠 플랫폼의 시청·청취 기록을 한국 감성의 영수증 이미지로 변환해 SNS에 공유할 수 있는 모바일 퍼스트 웹 앱입니다.

- **CONNECTED 모드**: YouTube — Google OAuth 연동으로 실제 시청 기록 기반
- **CURATED 모드**: 멜론/지니/넷플릭스/티빙/왓챠 — 큐레이션 인기 데이터 기반 (불법 스크래핑 없음)
- **영수증 스타일**: 편의점·카페·배달전표·영화관·마트 5종 (+ 프리미엄 5종)
- **이미지 비율**: 1:1 / 4:5 / 9:16 PNG 고해상도 다운로드
- **바이럴 루프**: 친구 비교 영수증 (`/compare/[slug]`)

---

## 지원 플랫폼

| 플랫폼 | 모드 | 데이터 출처 |
|--------|------|------------|
| YouTube | CONNECTED | Google OAuth API (실제 시청 기록) |
| 멜론 | CURATED | 인기 차트 큐레이션 데이터 |
| 지니 | CURATED | 인기 차트 큐레이션 데이터 |
| Netflix | CURATED | 인기 콘텐츠 큐레이션 데이터 |
| 티빙 | CURATED | 인기 콘텐츠 큐레이션 데이터 |
| 왓챠 | CURATED | 인기 콘텐츠 큐레이션 데이터 |

---

## 요금제

| | FREE | BASIC | PRO | CREATOR |
|--|------|-------|-----|---------|
| 월정액 | 무료 | ₩3,900 | ₩7,900 | ₩14,900 |
| 연간 (12개월) | - | ₩39,000 | ₩79,000 | ₩149,000 |
| 무료 체험 | 2회 | - | - | - |
| 워터마크 | O | X | X | X |
| 최대 TOP N | 10 | 20 | 50 | 50 |
| 일일 생성 횟수 | 1 | 20 | 무제한 | 무제한 |
| 비교 영수증 | X | O | O | O |
| 고해상도 배율 | 1x | 2x | 4x | 4x |
| 이미지 보관 | 7일 | 30일 | 90일 | 180일 |
| 템플릿 | 2종 | 5종 | 전체 | 전체 |

---

## 로컬 개발 환경 설정

### 1. 사전 요구사항

- Node.js 18+
- npm 9+

### 2. 의존성 설치

```bash
npm install
```

### 3. 환경 변수 설정

```bash
cp .env.local.example .env.local
```

`.env.local`을 열어 아래 환경 변수를 채워넣습니다.

### 4. 데이터베이스 초기화

```bash
npx prisma db push
```

개발환경은 SQLite(`prisma/dev.db`)를 사용합니다.

### 5. 개발 서버 실행

```bash
npm run dev
```

`http://localhost:3000` 에서 확인합니다.

---

## 환경 변수

| 변수명 | 필수 | 설명 |
|--------|------|------|
| `DATABASE_URL` | ✅ | DB 연결 문자열. 개발: `file:./dev.db` |
| `NEXTAUTH_URL` | ✅ | 앱 공개 URL (예: `http://localhost:3000`) |
| `AUTH_SECRET` | ✅ | NextAuth v5 서명용 시크릿 (`openssl rand -hex 32`) |
| `AUTH_GOOGLE_ID` | ✅ | Google OAuth 클라이언트 ID (YouTube 연동) |
| `AUTH_GOOGLE_SECRET` | ✅ | Google OAuth 클라이언트 시크릿 |
| `NEXT_PUBLIC_APP_URL` | ✅ | 공개 접근 가능한 앱 URL |
| `NEXT_PUBLIC_TOSS_CLIENT_KEY` | ✅ | 토스페이먼츠 클라이언트 키 (공개) |
| `TOSS_SECRET_KEY` | ✅ | 토스페이먼츠 시크릿 키 (**절대 공개 금지**) |
| `TOSS_WEBHOOK_SECRET` | ✅ | 토스 웹훅 서명 검증 시크릿 |
| `ENCRYPTION_KEY` | ✅ | 빌링키 AES-256 암호화 키 (`openssl rand -hex 32` → 64자 hex) |
| `CRON_SECRET` | ✅ | 크론잡 호출 인증 토큰 |
| `STORAGE_ACCESS_KEY` | S3/R2 | 스토리지 액세스 키 |
| `STORAGE_SECRET_KEY` | S3/R2 | 스토리지 시크릿 키 |
| `STORAGE_BUCKET` | S3/R2 | 버킷명 (기본: `receipt-recap`) |
| `STORAGE_REGION` | S3 | 리전 (예: `ap-northeast-2`) |
| `STORAGE_ENDPOINT` | R2/MinIO | 엔드포인트 URL (R2: `https://xxx.r2.cloudflarestorage.com`) |
| `STORAGE_CDN_URL` | - | 퍼블릭 CDN URL (예: `https://pub-xxx.r2.dev`) |

### 환경 변수 생성 예시

```bash
# AUTH_SECRET (NextAuth v5)
openssl rand -hex 32

# ENCRYPTION_KEY (반드시 64자 hex = 32바이트)
openssl rand -hex 32

# CRON_SECRET
openssl rand -hex 16
```

---

## 결제 테스트 (토스페이먼츠)

### 테스트 환경 설정

토스페이먼츠 대시보드에서 **테스트 모드** 키를 사용합니다.

```
NEXT_PUBLIC_TOSS_CLIENT_KEY=test_ck_...
TOSS_SECRET_KEY=test_sk_...
```

### 테스트 카드 정보

| 카드번호 | 용도 |
|----------|------|
| 4242-4242-4242-4242 | 일반 성공 |
| 4111-1111-1111-1111 | 빌링키 발급 성공 |
| 실패 시나리오는 토스페이먼츠 대시보드 참고 |

### 결제 플로우

**구독 결제 (빌링키 방식)**

1. `/pro` 페이지에서 구독 플랜 선택
2. `/checkout?type=subscription&...` 로 이동
3. 토스 SDK `requestBillingAuth` 호출 → 카드 등록
4. 성공 시 `/checkout/success?type=subscription` 로 리다이렉트
5. `POST /api/subscriptions/billing-key` 에서 첫 결제 처리 + 구독 레코드 생성

**단건 결제 (크레딧)**

1. `/pro` 페이지에서 크레딧 상품 선택
2. `POST /api/payments/create` 로 orderId 생성
3. `/checkout?type=onetime&orderId=...` 로 이동
4. 토스 SDK `requestPayment` 호출
5. 성공 시 `POST /api/payments/confirm` 으로 서버 확인 + 크레딧 지급

### 크론잡 수동 테스트

```bash
curl -X GET http://localhost:3000/api/cron/billing \
  -H "Authorization: Bearer {CRON_SECRET}"
```

---

## 구독 상태 머신

```
[없음] ─ 구독 시작 ──────────────────────▶ [active]
                                              │
                          ┌───────────────────┤
                          │ 기간종료 후 취소    │ 즉시 취소
                          ▼                   ▼
                   [pending_cancel]       [canceled]
                          │
                   구독 재개 │
                          ▼
                       [active]
                          │
                   결제 실패 │
                          ▼
                      [past_due]
                    (자동 재시도 3회)
                          │ 3회 초과
                          ▼
                      [canceled]
```

### 상태별 동작

| 상태 | 설명 | 가능한 액션 |
|------|------|------------|
| `active` | 정상 구독 중 | 취소, 플랜 변경 |
| `pending_cancel` | 기간 종료 후 취소 예약 | 구독 재개 |
| `canceled` | 취소됨 | 새 구독 시작 |
| `past_due` | 결제 실패 | 결제 수단 변경 후 자동 재시도 |
| `paused` | 일시 정지 (관리자용) | - |

---

## 배포 (Vercel)

### 1. Vercel 프로젝트 연결

```bash
npx vercel link
```

### 2. 환경 변수 설정

Vercel 대시보드 > Settings > Environment Variables 에서 모든 환경 변수를 등록합니다.

프로덕션 DB는 PostgreSQL을 권장합니다:

```
DATABASE_URL=postgresql://user:password@host:5432/dbname
```

### 3. 배포

```bash
npx vercel --prod
```

### 4. 크론잡 확인

`vercel.json` 에 크론이 설정되어 있습니다:

```json
{
  "crons": [{ "path": "/api/cron/billing", "schedule": "0 9 * * *" }]
}
```

Vercel은 자동으로 매일 오전 9시(UTC)에 호출합니다. `Authorization` 헤더 없이 호출하면 401 반환합니다.

### 5. 웹훅 등록

토스페이먼츠 대시보드에서 웹훅 URL 등록:

```
https://your-domain.com/api/webhooks/toss
```

---

## 스토리지 설정

### 개발 환경 (기본값)

스토리지 미설정 시 생성된 PNG는 base64 Data URL로 반환되어 DB에 저장됩니다. 별도 설정 불필요.

### AWS S3

```env
STORAGE_ACCESS_KEY=your-aws-access-key-id
STORAGE_SECRET_KEY=your-aws-secret-access-key
STORAGE_REGION=ap-northeast-2
STORAGE_BUCKET=receipt-recap-images
STORAGE_CDN_URL=https://your-cloudfront.cloudfront.net
```

버킷 퍼블릭 읽기 정책 또는 CloudFront CDN 설정이 필요합니다.

### Cloudflare R2 (권장 — 무료 이그레스)

```env
STORAGE_ACCESS_KEY=your-r2-access-key-id
STORAGE_SECRET_KEY=your-r2-secret-access-key
STORAGE_BUCKET=receipt-recap
STORAGE_ENDPOINT=https://YOUR_ACCOUNT_ID.r2.cloudflarestorage.com
STORAGE_CDN_URL=https://pub-xxx.r2.dev
```

---

## 주요 API 엔드포인트

| 메서드 | 경로 | 설명 |
|--------|------|------|
| `POST` | `/api/receipts` | 영수증 생성 |
| `GET` | `/api/receipts` | 내 영수증 목록 |
| `GET` | `/api/receipts/[id]` | 영수증 상세 |
| `GET` | `/api/catalog/[provider]` | 큐레이션 데이터 조회 |
| `GET` | `/api/entitlement` | 현재 권한 조회 |
| `POST` | `/api/payments/create` | 단건 결제 주문 생성 |
| `POST` | `/api/payments/confirm` | 단건 결제 서버 확인 |
| `POST` | `/api/subscriptions/billing-key` | 빌링키 등록 + 첫 결제 |
| `POST` | `/api/subscriptions/upgrade` | 즉시 업그레이드 (차액 결제) |
| `POST` | `/api/subscriptions/downgrade` | 다운그레이드 예약 |
| `POST` | `/api/subscriptions/cancel` | 구독 취소 |
| `POST` | `/api/subscriptions/resume` | 구독 재개 |
| `GET` | `/api/subscriptions/status` | 구독 상태 조회 |
| `GET` | `/api/cron/billing` | 주기 결제 크론잡 |
| `POST` | `/api/webhooks/toss` | 토스 웹훅 수신 |
| `POST` | `/api/compare` | 비교 영수증 생성 |

---

## 보안 주의사항

### 반드시 지켜야 할 사항

1. **`TOSS_SECRET_KEY` 및 `AUTH_SECRET`은 절대 클라이언트 코드에 노출 금지**
   - `NEXT_PUBLIC_` 접두사 없음 → 서버 사이드에서만 사용

2. **`ENCRYPTION_KEY`는 안전하게 보관**
   - 빌링키(신용카드 토큰)를 AES-256-CBC로 암호화하는 데 사용
   - 키 유실 시 모든 구독 재결제 불가

3. **`.env.local`은 절대 커밋 금지**
   - `.gitignore`에 등록되어 있음
   - 예시 파일만 커밋: `.env.local.example`

4. **`CRON_SECRET`으로 크론 엔드포인트 보호**
   - `/api/cron/billing`은 `Authorization: Bearer {CRON_SECRET}` 없이 호출 불가

5. **웹훅 서명 검증**
   - `/api/webhooks/toss`에서 `TOSS_WEBHOOK_SECRET`으로 서명 검증 후 처리

### 결제 로그 마스킹

`maskPayload()` 함수로 카드번호, 빌링키 등 민감 정보를 마스킹하여 로그에 기록합니다.

---

## 운영 정책

### 무료 체험

- 디바이스당 2회 (디바이스 핑거프린트 + HTTP-only 쿠키 기반)
- 로그인 시 디바이스 체험 횟수를 계정으로 이전

### 이미지 보관 정책

- FREE: 7일 후 자동 만료
- BASIC: 30일
- PRO: 90일
- CREATOR: 180일
- 만료 후 S3/R2 오브젝트 자동 삭제 (크론잡 처리 권장)

### 결제 재시도 정책

- `past_due` 상태: 최대 3회 자동 재시도
- 3회 초과 시 자동 `canceled` 처리
- 재시도 간격: 크론잡 호출 주기(1일)에 따름

---

## 기술 스택

| 카테고리 | 기술 |
|----------|------|
| 프레임워크 | Next.js 15 (App Router) |
| 언어 | TypeScript |
| 스타일링 | Tailwind CSS v4 |
| 인증 | NextAuth v5 (Google OAuth) |
| ORM | Prisma |
| DB (개발) | SQLite |
| DB (프로덕션) | PostgreSQL (Vercel Postgres 권장) |
| 이미지 렌더링 | Satori + @resvg/resvg-js |
| 스토리지 | AWS S3 / Cloudflare R2 / base64 fallback |
| 결제 | 토스페이먼츠 (구독 빌링키 + 단건) |
| 배포 | Vercel |
| PWA | Web App Manifest + Service Worker |

---

## 로컬 개발 명령어

```bash
# 개발 서버
npm run dev

# 프로덕션 빌드
npm run build

# 프로덕션 서버 실행
npm run start

# 린트 검사
npm run lint

# DB 스키마 동기화
npx prisma db push

# Prisma Studio (DB GUI)
npx prisma studio
```

---

## 라이선스

Private — All rights reserved.
