# 인스타 공식 API 2단계 — Webhook + Private Reply로 Playwright 대체

## Context

현재 인스타 자동화(라이브 감지 + DM 발송)는 `vintive_Saas`의 EC2 상주 Playwright에 의존 — 계정 체크포인트/밴 리스크, 인스타 UI 변경에 취약. 1단계 OAuth 토큰 저장은 완성됨(`INSTAGRAM_API_PHASE1.md`). 이번 단계는 `live_comments` 웹훅으로 라이브 댓글을 수신하고 private reply(`recipient={comment_id}`)로 결제 링크를 DM해서 봇의 두 축을 공식 API로 대체한다. 상세 설계·조사 근거: `docs/INSTAGRAM_API_PHASE2.md`.

MVP 단계에서는 App Review 불필요 — 개발 모드 + Instagram 테스터 계정으로 전 기능 검증 가능. 셀프서비스 오픈 직전에 심사(Advanced Access + Business Verification) 제출.

## Checklist

- [ ] Meta 앱: Webhooks 제품 추가, 콜백 URL + verify token 등록, `live_comments`·`comments`·`messages` 필드 구독
- [x] `GET /api/instagram/webhook` — `hub.verify_token` 확인 후 `hub.challenge` 반환
- [x] `POST /api/instagram/webhook` — `X-Hub-Signature-256`(앱 시크릿 HMAC) 검증 → payload 파싱
- [x] `src/lib/instagram-graph.ts` — `sendPrivateReply(igId, token, commentId, text)`
- [x] `src/lib/instagram-graph.ts` — `subscribeWebhooks(token)` (`POST /me/subscribed_apps`)
- [x] `src/lib/instagram-graph.ts` — `refreshLongLivedToken(token)` (`GET /refresh_access_token`)
- [x] `oauth/callback` 성공 후 `subscribeWebhooks()` 호출 + `account_type` 검증(프로페셔널만)
- [x] 주문 감지 로직 이식: `vintive_Saas`의 `processCandidate`/`processWinners`/슬롯 매칭 → `src/lib/auction.ts`
- [x] 슬롯 매칭을 정규식으로 개선 (`(^|\D)(\d{1,3})\s*번` + 활성 슬롯 번호 정확 비교) — 리뷰 S5
- [ ] 웹훅 이벤트 → `auction.ts` → private reply 연결 (라이브 중 즉시 발송)
- [ ] Vercel Cron: 만료 7일 이내 토큰 자동 refresh, `instagram_token_expires_at` 갱신
- [ ] `vintive_Saas` `getMonitorableProfiles`: "쿠키 있음 OR (OAuth 유효 + 웹훅 구독)" 분기, 후자는 봇 제외
- [ ] 테스터 계정 E2E: 라이브 시작 → 댓글 "N번 구매요" → DM 수신 → `/pay` 폼 → `orders` 생성
- [ ] 폴백 방침 결정 & 구현: Playwright 자동 폴백 유지 vs `candidates`/`winning_bids` 조회 수동 화면 신설
- [ ] (셀프서비스 오픈 직전) Business Verification + App Review 제출

## Implementation Notes

- 2026-12-01 슬롯 매칭은 정규식이 아니라 vintive-bot에서 이미 고쳐 둔 **숫자 토큰 비교**(`src/lib/order-parser.ts`)를 그대로 이식. `node scripts/verify-order-parser.mjs`로 9건 검증(러너 없음).
- 스코프 추가: 웹훅은 Vercel에서 **병렬 실행**되고 Meta가 **재전송**하므로, 봇(단일 프로세스)에 없던 중복 낙찰·중복 처리 위험이 생김. `docs/migrations/005_award_winner_and_comment_dedup.sql`(DB 함수 `award_winner` + `candidates.comment_id` 유니크) 추가. Supabase SQL Editor(`VIntive_slot`)에서 수동 실행 완료(2026-12-01, 컬럼·함수 존재 확인 1|1).
- 웹훅 → `auction.ts` → private reply 연결은 코드 작성·타입체크까지 완료, 미체크 유지(E2E 확인 전). 댓글 본문 필드(`value.text`)는 실제 이벤트로 확인 필요.
 
- 2026-12-01 Meta 공식 문서 재조사 결과(Instagram Login 기준): `live_comments`는 웹훅 문서상 Advanced Access + 앱 Live 요구(개발 모드 역할 보유 계정 수신 여부는 문서에 없어 미확인), Live 방송 중에만 private reply 가능·수신자당 1회, 방송 종료 후에는 구매자가 먼저 DM을 보내야 24시간 안에 답장 가능. 프로덕션 전환에는 Business Verification + App Review가 문서상 필요.
- payload 키가 형태별로 다름(`comment_id` vs `id`, `entry.changes[]` vs entry 바로 아래 `field`)이라 웹훅 파서가 둘 다 처리하도록 수정. 서명 키(Instagram 앱 시크릿 vs 앱 기본 시크릿)도 문서가 모호해 `META_APP_SECRET`(선택)까지 허용.
- 2026-12-01 스코프 드리프트: 새 Meta 앱은 Instagram Login을 쓸 수 없고 Unified Login만 가능 → 1단계 OAuth(`instagram-oauth.ts`, `oauth/*`, `instagram-graph.ts` 호스트·엔드포인트)를 Unified Login 기준으로 재작성해야 함. 상세는 `records/log.md` 2026-12-01 항목.
- 2026-12-02 폴백 방침: Playwright 자동 폴백은 당분간 운영하지 않기로 함(서버의 봇 컨테이너·이미지 삭제, 코드는 레포에 유지). 수동 화면 신설 여부는 폴백이 다시 필요해질 때 결정.
