# 인스타 공식 API 전환 — 1단계 (Meta App + OAuth 연동)

목표: **셀러가 가게설정에서 Instagram Login으로 연동**하고, DB에 **액세스 토큰**을 저장한다.  
이 단계에서는 Playwright/확장 프로그램은 **유지**(폴백). webhook·라이브 채팅은 2단계.

---

## A. Meta 콘솔 (사장님이 직접)

체크리스트:

- [ ] [Meta for Developers](https://developers.facebook.com/) 로그인
- [ ] **앱 만들기** → 유형: Business / Other
- [ ] 제품 추가: **Instagram** → **API setup with Instagram login**
- [ ] Instagram App ID / App Secret 복사
- [ ] **OAuth redirect URI** 등록 (정확히 일치해야 함)
  - 로컬: `http://localhost:3000/api/instagram/oauth/callback`
  - 배포: `https://vintive-adminweb.vercel.app/api/instagram/oauth/callback`
- [ ] 테스트용 Instagram Professional 계정(비즈니스/크리에이터)을 앱에 **Tester**로 추가
- [ ] (나중) App Review / Advanced Access — 실제 셀러 대상일 때

참고 문서: [Business Login for Instagram](https://developers.facebook.com/docs/instagram-platform/instagram-api-with-instagram-login/business-login/)

---

## B. 환경 변수 (adminweb `.env.local`)

```env
META_INSTAGRAM_APP_ID=
META_INSTAGRAM_APP_SECRET=
# 선택. 비우면 요청 origin 기준으로 callback URL 생성
INSTAGRAM_OAUTH_REDIRECT_URI=http://localhost:3000/api/instagram/oauth/callback
```

Vercel에도 동일 키 추가 후 Redeploy.

---

## C. DB (Supabase SQL Editor)

파일: `vintive_Saas/docs/migrations/003_add_instagram_oauth.sql` 실행

추가 컬럼:

- `instagram_user_id` — IG 계정 ID
- `instagram_access_token` — long-lived 토큰
- `instagram_token_expires_at` — 만료 시각
- `instagram_link_method` — `oauth` | `cookie` | null

기존 `instagram_session`(쿠키)은 삭제하지 않음 → Playwright 폴백용.

---

## D. 코드 (이번 단계에서 추가된 것)

| 파일 | 역할 |
|---|---|
| `src/lib/instagram-oauth.ts` | authorize URL, 토큰 교환, me 조회 |
| `src/app/api/instagram/oauth/start/route.ts` | 로그인 유저용 OAuth URL 발급 |
| `src/app/api/instagram/oauth/callback/route.ts` | code→토큰→DB 저장→admin 리다이렉트 |
| `src/app/admin/page.tsx` | 「공식 API로 연동」 버튼 |

권한(scope) 요청:

- `instagram_business_basic`
- `instagram_business_manage_comments`
- `instagram_business_manage_messages`

---

## E. 로컬 검증 순서

1. Meta 콘솔 + `.env.local` + SQL 마이그레이션 완료
2. `npm run dev` → 로그인 → 가게설정
3. **공식 API로 연동** 클릭 → Instagram 권한 허용
4. 돌아와 「공식 API 연동됨」 표시 확인
5. Supabase `profiles`에 `instagram_access_token` / `instagram_id` 채워졌는지 확인

실패 시: callback URL 불일치, App ID/Secret 오타, Tester 미추가가 가장 흔함.

---

## F. 다음 단계 (아직 안 함)

> 상세 계획·조사 근거·작업 목록: **`docs/INSTAGRAM_API_PHASE2.md`**, `tickets/2026-08-30-instagram-official-api-phase2.md`

2. Webhook 엔드포인트 + `live_comments` 구독  
3. 주문 감지 → 기존 `auctionService` 연결  
4. Private Reply DM  
5. Playwright 축소
