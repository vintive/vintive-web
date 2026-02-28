# Vintive Adminweb - Vercel 배포 및 테스트 가이드

## 1. GitHub에 푸시

### vintive_adminweb

```bash
cd /Users/apple/vintive_adminweb

# 변경 사항 확인
git status

# 커밋
git add .
git commit -m "인스타 연동, 자동 감지 봇 등 기능 추가"

# 푸시 (main 브랜치)
git push origin main
```

### vintive_Saas

```bash
cd /Users/apple/vintive_Saas

git status
git add .
git commit -m "자동 감지 모드, 인스타 연동 스크립트 추가"
git push origin main
```

---

## 2. Vercel 환경 변수 설정

Vercel 대시보드 → 프로젝트 선택 → **Settings** → **Environment Variables**

| 변수명 | 값 | 비고 |
|--------|-----|------|
| `NEXT_PUBLIC_SUPABASE_URL` | `https://xxxx.supabase.co` | Supabase URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | `eyJ...` | Supabase anon key |
| `INSTAGRAM_LINK_SECRET` | `openssl rand -hex 32` 결과 | 32자 이상 랜덤 |
| `SUPABASE_SERVICE_ROLE_KEY` | `eyJ...` | Supabase service_role key |

**주의:** `.env.local` 값은 Git에 올라가지 않음. Vercel에 직접 입력해야 함.

---

## 3. Vercel 재배포

GitHub 푸시 후 Vercel이 자동 배포하거나, 수동 배포:

- **Deployments** 탭 → 최신 배포 옆 **⋮** → **Redeploy**
- 또는 새 커밋 푸시 시 자동 배포

---

## 4. Chrome 확장 프로그램 host_permissions 확인

확장 프로그램 `manifest.json`에 Vercel URL이 포함되어 있는지 확인:

```json
"host_permissions": [
  "https://vintive-adminweb.vercel.app/*",
  ...
]
```

이미 포함되어 있으면 추가 작업 불필요.

---

## 5. Supabase Redirect URLs

Supabase 대시보드 → **Authentication** → **URL Configuration** → **Redirect URLs**에 추가:

```
https://vintive-adminweb.vercel.app/**
```

---

## 6. EC2 봇 업데이트 (vintive_Saas)

봇이 EC2에서 실행 중이면, 새 코드 반영:

```bash
ssh -i "your-key.pem" ubuntu@<EC2_IP>

cd ~/vintive_Saas
git pull
docker compose up -d --build
```

---

## 7. 테스트 순서

1. **Vercel adminweb 접속**: `https://vintive-adminweb.vercel.app`
2. **로그인** (구글/카카오/이메일)
3. **가게 설정** → **인스타그램 연동**
4. **인스타그램**에 로그인 (별도 탭)
5. **연동하기** 클릭 → **Vintive 확장 프로그램** 아이콘 클릭
6. **연동 완료** 확인
7. **인스타그램 라이브** 시작
8. **EC2 봇 로그** 확인: `docker compose logs -f`
9. 채팅·낙찰·DM 발송 동작 확인

---

## 8. 트러블슈팅

### 연동 실패
- Vercel에 `INSTAGRAM_LINK_SECRET`, `SUPABASE_SERVICE_ROLE_KEY` 설정 여부 확인
- 확장 프로그램 `host_permissions`에 Vercel URL 포함 여부 확인

### 봇이 프로필을 감시하지 않음
- Supabase `profiles`에 `instagram_session` 저장 여부 확인
- EC2에서 `docker compose logs -f`로 에러 로그 확인

### 결제 링크 404
- `vintive_Saas/.env`의 `ADMINWEB_BASE_URL`이 Vercel URL인지 확인
