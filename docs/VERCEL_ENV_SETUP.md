# Vercel 환경 변수 설정 - 자세 가이드

## 1. INSTAGRAM_LINK_SECRET 생성

### 1.1 터미널에서 실행

```bash
openssl rand -hex 32
```

### 1.2 출력 예시

```
6304a88a758acdd0754265050a6e30085a3ebd5af95db15432d0cfeb72f07ed8
```

### 1.3 사용 방법

- 위 출력된 **전체 문자열**을 복사
- Vercel 환경 변수 `INSTAGRAM_LINK_SECRET` 값으로 붙여넣기

---

## 2. SUPABASE_SERVICE_ROLE_KEY 찾기

### 2.1 Supabase 대시보드 접속

1. https://supabase.com/dashboard 접속
2. 프로젝트 선택 (vintive 사용 중인 프로젝트)

### 2.2 API 키 찾기

1. 왼쪽 메뉴에서 **Project Settings** (톱니바퀴) 클릭
2. **API** 메뉴 클릭
3. **Project API keys** 섹션에서:
   - `anon` `public` → 이건 아님
   - **`service_role` `secret`** → 이 값 사용

### 2.3 복사

- `service_role` 옆 **Reveal** 클릭 후 표시된 키 전체 복사
- 형식: `eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOi...` (긴 JWT)

---

## 3. Vercel에 환경 변수 추가

### 3.1 Vercel 대시보드

1. https://vercel.com 접속 후 로그인
2. **vintive_adminweb** 프로젝트 선택

### 3.2 환경 변수 메뉴

1. 상단 **Settings** 탭 클릭
2. 왼쪽 메뉴에서 **Environment Variables** 클릭

### 3.3 변수 추가

| Name | Value | Environment |
|------|-------|-------------|
| `INSTAGRAM_LINK_SECRET` | `openssl rand -hex 32` 결과 | Production, Preview, Development 모두 체크 |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase service_role 키 | Production, Preview, Development 모두 체크 |

### 3.4 저장

- 각 변수 입력 후 **Save** 클릭

### 3.5 재배포

- **Deployments** 탭 → 최신 배포 옆 **⋮** → **Redeploy**
- 또는 새 커밋 푸시 시 자동 배포

---

## 4. .env.local과의 관계

- `.env.local`은 **로컬**에서만 사용
- Git에 포함되지 않음 (`.gitignore`에 `.env*` 포함)
- Vercel은 **자체 환경 변수**를 사용
- 따라서 Vercel 대시보드에 **직접** 위 변수들을 입력해야 함
