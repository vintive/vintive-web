# 인스타 공식 API 전환 — 2단계 (Webhook + Private Reply, Playwright 대체)

> **현황(2026-12-28):** 이 문서의 웹훅 방식은 개발 모드에서 `live_comments`가 웹훅으로 오지 않는 제약 때문에 **폴링 방식으로 대체**되어 운영 중이다(`records/log.md` 2026-12-01~12-02 항목, `tickets/2026-12-02-live-comment-polling.md`). 웹훅 코드는 Advanced Access를 받으면 쓰려고 남겨 두었다. 아래는 작성 시점(2026-08-30)의 계획이다.

> 작성: 2026-08-30. 조사 근거는 문서 끝 Sources.
> 1단계(OAuth 토큰 저장)는 `INSTAGRAM_API_PHASE1.md` 참고 — 코드(`src/lib/instagram-oauth.ts`, `oauth/{start,callback}`)는 완성·현행 스펙과 일치.
> 이 문서: 봇(`vintive_Saas`)의 **라이브 감지 + DM 발송**을 공식 API로 대체하는 계획.

---

## 0. 한 줄 요약

`live_comments` 웹훅으로 라이브 댓글을 실시간 수신 → 주문 감지 → `POST https://graph.instagram.com/v25.0/<IG_ID>/messages` (recipient = **comment_id**)로 구매자에게 결제 링크 DM.
Playwright 스크래핑·DM 불필요. EC2 봇 **배포**도 불필요(로직이 adminweb 서버리스 라우트로 이동).

이 방식은 `INSTAGRAM_API_PHASE1.md` F항목("다음 단계")의 구현 계획이다.

---

## 1. 동작 원리

구매자를 **username이 아니라 "그 댓글"(comment_id)로 특정**한다. user id 조회 불필요.

```
1. 구매자가 라이브에 "3번 구매요" 댓글
        ↓
2. live_comments 웹훅이 우리 서버(/api/instagram/webhook)로 POST:
   {
     "object": "instagram",
     "entry": [{
       "id": "<셀러 IG user id>",
       "time": 1730000000,
       "changes": [{
         "field": "live_comments",
         "value": {
           "id": "17901234567890123",            ← comment_id (DM 주소)
           "text": "3번 구매요",
           "from": { "id": "<IG-scoped id>", "username": "buyer_kim" },
           "media": { "id": "...", "media_product_type": "..." }
         }
       }]
     }]
   }
        ↓
3. 서버: text에서 "3번" 파싱 → owner의 활성 슬롯 3번 매칭 → 재고 확인
        → candidates / winning_bids insert (기존 auctionService 로직 재사용)
        ↓
4. 서버가 곧바로 private reply 호출:
   POST https://graph.instagram.com/v25.0/<셀러_IG_ID>/messages
   Authorization: Bearer <셀러 long-lived token>
   {
     "recipient": { "comment_id": "17901234567890123" },
     "message":   { "text": "구매 감사합니다.\n- 상품: 3번 ...\n- 가격: ...\n🔻 결제: https://.../pay/<payment_key>" }
   }
   → 응답: { "recipient_id": "<IG-scoped id>", "message_id": "..." }
        ↓
5. 인스타가 comment_id → 작성자(buyer_kim) 해석 → 셀러 계정에서 buyer_kim에게 DM 전송
        ↓
6. winning_bids.dm_sent = true
```

3~6은 전부 서버 코드. 브라우저·Playwright·계정 검색 없음.
현재 `browserService.sendInstagramDM`(`/direct/new/` 열기 → username 검색 → 입력 → Enter)을 `recipient:{comment_id}` API 한 번이 대체.

---

## 2. 제약 (설계에 직접 영향)

| 제약 | 영향 |
|---|---|
| **private reply는 라이브 방송 중에만** 가능. 방송 종료 후 그 comment_id로 발송 불가 | 웹훅 받고 수 초~수 분 안에 DM을 쏴야 함. EC2 큐 경유 X → 웹훅 핸들러(Vercel 함수)가 직접 Graph API 호출 |
| **댓글당 private reply 1회** | 한 통에 상품명·가격·결제 링크를 전부 담아야 함 (현재 `processWinners` DM 본문이 이미 그런 구조) |
| 이후 추가 메시지는 **구매자가 답장해야** 24시간 창이 열림. 선제 DM 불가 | 결제 플로우는 링크 안에서 자체 완결돼야 함 (현재 그럼) |
| 셀러 계정: **프로페셔널(비즈니스/크리에이터) + 공개(Public)** | 연동 시 `account_type` 확인, 개인계정/비공개는 거부 안내 |
| 앱이 **Live 모드**여야 웹훅 수신 (개발 모드 + 테스터 계정은 예외 → §5) | 파일럿은 개발 모드로, 오픈 시 Live 모드 |
| rate limit: live comment private reply **100/초** | 여유. 병목 아님 |

---

## 3. 현재 코드에서 빠진 것 (구현 범위)

| 항목 | 내용 | 구현 위치(제안) |
|---|---|---|
| 웹훅 검증 엔드포인트 | `GET` — `hub.mode`/`hub.verify_token`/`hub.challenge` 확인 후 challenge 반환 | `src/app/api/instagram/webhook/route.ts` |
| 웹훅 이벤트 수신 | `POST` — `X-Hub-Signature-256`을 **앱 시크릿**으로 HMAC 검증 → payload 파싱 → 주문 처리 | 같은 파일 |
| 웹훅 구독 등록 | 연동 직후 `POST https://graph.instagram.com/me/subscribed_apps?subscribed_fields=live_comments,comments,messages` (셀러 토큰으로) | `src/lib/instagram-graph.ts` |
| private reply | `sendPrivateReply(igId, token, commentId, text)` | `src/lib/instagram-graph.ts` |
| 주문 감지 로직 이식 | `vintive_Saas`의 `auctionService.processCandidate` / `processWinners` / 슬롯 번호 매칭을 adminweb에서 재사용 (파일 복사 또는 공유 패키지) | `src/lib/auction.ts` |
| 토큰 refresh | `GET https://graph.instagram.com/refresh_access_token?grant_type=ig_refresh_token&access_token=<t>` (60일, 24h 이상 된 토큰만). `instagram_token_expires_at` 갱신 | Vercel Cron → `src/app/api/cron/refresh-ig-tokens/route.ts` |
| Meta 앱 설정 | Webhooks 제품 추가, 콜백 URL + verify token 등록, `live_comments`·`comments`·`messages` 필드 구독, (오픈 시) Live 모드 | 대시보드 작업 |

> **주문 키워드 매칭은 이식하면서 고칠 것** — 현재 substring(`msg.includes("1")`, `message.includes(String(slot_number))`)이라 오탐/누락 많음. 리뷰 S5 참고. 정규식 `(^|\D)(\d{1,3})\s*번` + 활성 슬롯 번호 정확 비교로.

---

## 4. 폴백 전략 (라이브 창 놓침 / 미승인 셀러)

공식 API는 방송 종료 후 콜드 DM이 **불가**하다. 대비책:

1. **1차 — Playwright DM** (`vintive_Saas/browserService.sendInstagramDM`): 실제 로그인 세션이라 API의 라이브/24h 제한을 안 받음. 방송 끝난 뒤에도 발송 가능. 계정 밴 리스크는 감수.
2. **2차 — 수동 대시보드 화면** (신규 개발): `winning_bids`(또는 `candidates`) + 슬롯 조인한 **감지된 구매자 목록**, 행마다 결제 링크 복사 버튼 + "DM 보냄" 체크. 셀러가 인스타 앱에서 직접 붙여넣기.
   - **현재 adminweb에는 `candidates`/`winning_bids`를 읽는 화면이 전혀 없다.** 봇만 쓰고 웹은 안 봄.

실무적으로 둘 다 두는 게 안전: Playwright를 자동 1차 폴백, 그것도 실패하면 수동 화면.

---

## 5. App Review / 액세스 레벨 — MVP 단계에서 필요한가?

### 빌드·테스트: **불필요**

- 앱은 처음에 **개발 모드**. Meta 앱 대시보드 → Roles → **Instagram Testers**에 추가하고 초대를 수락한 계정은 OAuth·`live_comments` 웹훅·private reply를 **Standard Access**로 전부 사용 가능. **App Review·Business Verification 없음.**
- 단, 내가 테스터로 추가한 = 내가 통제하는 계정만. (내 인스타 + 직접 온보딩하는 파일럿 셀러)

### 공개(셀프서비스): **필요**

- 아무 셀러나 vintive에서 가입해 자기 계정 연동 → **Advanced Access** → **Meta App Review + Business Verification + 앱 Live 모드**.
- 개발 모드 앱은 Advanced Access를 못 받음.
- App Review는 비즈니스 인증(별도 서류, 독립 반려 지점), 개인정보처리방침 URL, 데이터 삭제 콜백, OAuth 동의 화면부터 데이터 렌더링까지 담은 스크린캐스트, 리뷰어 재현 테스트 계정(비즈니스/크리에이터)을 요구. 리드타임 보통 수 주, 반려 흔함.

### 결론

MVP·비공개 파일럿은 **지금 그대로** 진행. 테스터 계정으로 전 기능 검증. 셀프서비스 오픈 직전에 심사 제출. **API가 프로덕션에서 검증되기 전엔 Playwright 봇을 내리지 말 것.**

---

## 6. 단계별 순서

1. **지금 (심사와 병행)**
   - 기존 셀러는 현재 Playwright 봇 유지 (추가 투자 최소화)
   - `/api/instagram/webhook` (verify + 서명검증), `subscribed_apps` 등록, 토큰 refresh Cron 구현
   - `auctionService` 로직을 adminweb으로 이식 (매칭 로직은 §3 주석대로 개선)
   - `oauth/callback` 성공 후 `subscribeWebhooks()` 호출 추가
   - 테스터 계정으로 E2E: 라이브 시작 → 댓글 → DM 수신 → 결제폼 → 주문 생성
2. **심사 통과**
   - `vintive_Saas`의 `getMonitorableProfiles`를 **"쿠키 있음 OR (OAuth 토큰 유효 + 웹훅 구독됨)"** 으로 확장, 후자는 봇에서 제외
   - 공식 API 셀러는 EC2 경유 없이 웹훅으로 처리
3. **대부분 전환 후**
   - EC2/Docker 내리기
   - `vintive_Saas`는 온디맨드 Playwright 폴백 워커로 축소, 또는 아카이브

---

## 7. 전환 후 아키텍처

| | 지금 | 전환 후 (공식 API 셀러) |
|---|---|---|
| 라이브 감지 | EC2 봇이 15초마다 headless Chromium으로 `/live/` 접속 | `live_comments` 웹훅 (라이브 중에만 이벤트 push) |
| 채팅 수집 | 채팅 DOM 스크래핑 | 웹훅 payload |
| 주문 감지 | `vintive_Saas/auctionService` | adminweb `/api/instagram/webhook` 안의 동일 로직 |
| DM 발송 | Playwright `/direct/new/` 조작 | `POST /<IG_ID>/messages` (recipient=comment_id) |
| 인프라 | AWS EC2 t3.small + Docker + Playwright 상주 | Vercel 서버리스 함수 + Cron. 전용 서버 없음 |
| 리스크 | 계정 체크포인트/밴, 인스타 UI 변경 시 즉시 파손 | 공식 지원. App Review 리드타임 |

`vintive_Saas` 레포: 배포(EC2/Docker) 소멸. 주문 감지 로직은 adminweb으로 이사. Playwright 코드는 폴백으로 강등 → 최종 제거 또는 아카이브.

---

## Sources

- [Business Login for Instagram — Meta](https://developers.facebook.com/documentation/instagram-platform/instagram-api-with-instagram-login/business-login)
- [Instagram Platform Webhooks (Instagram Login, subscribed_apps, 필드별 액세스 레벨) — Meta](https://developers.facebook.com/docs/instagram-platform/webhooks)
- [Webhooks Reference: Instagram (comments / live_comments payload) — Meta](https://developers.facebook.com/docs/graph-api/webhooks/reference/instagram)
- [Send a Private Reply to a Commenter (recipient=comment_id, 라이브 중 제한) — Meta](https://developers.facebook.com/documentation/instagram-platform/private-replies)
- [Instagram API with Instagram Login — Messaging API — Meta](https://developers.facebook.com/docs/instagram-platform/instagram-api-with-instagram-login/messaging-api/)
- [Instagram Platform Overview (Standard vs Advanced Access) — Meta](https://developers.facebook.com/docs/instagram-platform/overview/)
- [Instagram API Advanced Access Approval Guide (2026)](https://singhamandeep.com/instagram-api-advanced-access-approval/)
- [Instagram Official APIs — Comprehensive Reference (2026, rate limits)](https://gist.github.com/jameschapman2c/65eff9f54a2d350b17a6ce5127b9fe42)
