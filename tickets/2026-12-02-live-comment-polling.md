# 라이브 댓글 폴링 + private reply (웹훅 대안)

## Context

개발 모드에서는 `live_comments` 웹훅이 오지 않는다(일반 `comments` 웹훅은 옴). 대신 `GET /{ig-id}/live_media` → `GET /{live-media-id}/comments` 조회와 private reply(`POST /{ig-id}/messages`, recipient=comment_id)는 개발 모드·테스터 계정에서 동작함을 2026-12-02에 확인했다. Advanced Access 없이 공식 API로 라이브 주문 자동화를 하기 위한 폴링 구조를 만든다.

## Checklist

- [x] 시험: `live_media`로 방송 중 라이브 ID 조회 가능
- [x] 시험: 라이브 댓글 조회 가능 (구매자 "4번" 댓글 수신)
- [x] 시험: private reply 발송 성공, 구매자 DM에 "라이브에 남긴 댓글에 응답" 형태로 도착
- [x] 설계 확정: 폴러 위치(EC2 Node, Playwright 없음)와 adminweb 연동 방식(댓글 → `handleLiveComment` 재사용)
- [x] 폴러: OAuth 연동 셀러 목록 조회, 라이브 시작 감지(`live_media`), 라이브 중 댓글 주기 조회
- [x] 폴러: 댓글 `id` 기준 중복 제거 후 낙찰 처리(`award_winner` + private reply) 호출
- [ ] 레이트 리밋 대응: 폴링 간격, `x-app-usage` / `x-business-use-case-usage` 헤더 확인, 라이브 종료 시 조회 중단
- [x] Playwright 봇과 중복 처리 방지(같은 계정이 `getMonitorableProfiles`에 있을 때)
- [x] 시험 계정 E2E: 라이브 → "4번" 댓글 → 폴러 → 낙찰 → DM → `/pay` 링크
- [x] 운영 전환: Vercel **Production**에 `INGEST_SECRET`·`APP_BASE_URL`(웹훅 쓰면 `META_APP_SECRET`·`INSTAGRAM_WEBHOOK_VERIFY_TOKEN`)을 추가하고, 서버 `.env`의 `INGEST_BASE_URL`을 프로덕션으로 바꾸거나 제거, 서버를 `main`으로 복귀(vintive-bot PR #5 병합 후)
- [ ] 웹훅 코드는 유지(Advanced Access 획득 시 `handleLiveComment`를 그대로 사용)

## Implementation Notes

- 2026-12-02 `live_media`가 돌려준 라이브 객체의 `media_product_type`은 `LIVE`가 아니라 `FEED`로 표기됨(문서 예시와 다름). 방송 시작 시 새 항목이 생기고 기존 항목의 timestamp가 갱신되는 점으로 라이브를 구분해야 하는지 추가 확인 필요.
- 같은 댓글 작성자에게 private reply는 1회만 가능(문서). 시험은 한 번만 보낼 것.
- 폴링 호출 수는 Instagram 플랫폼 레이트 리밋(문서상 24시간 호출 수가 노출 수에 비례)에 걸릴 수 있어 간격을 보수적으로 시작한다.
- 2026-12-02 설계 확정: 폴러(`vintive-bot` `src/poller.ts`, 별도 컨테이너 `poller`)가 `live_media` → 댓글 조회 후 `POST /api/instagram/ingest`(Bearer `INGEST_SECRET`)로 전달, 처리는 adminweb `handleLiveComment` 재사용. `live_media`가 종료된 라이브도 돌려줄 수 있어(종료된 항목의 댓글은 빈 응답) 방송 시작 6시간 이내의 최신 항목을 대상으로 하고 댓글 비어 있으면 간격을 늘림.
- 코드는 작성·타입체크·단위 테스트(11건)까지 완료, 실서버 실행은 미확인이라 폴러·E2E 항목은 체크하지 않음. 폴러 브랜치: `vintive-bot` `feat/live-comment-poller`.
- 봇 중복 방지: OAuth 토큰이 있는 프로필은 `getMonitorableProfiles`에서 제외(`.is("instagram_access_token", null)`). 사용자 확인: `nows_ious`는 봇 테스트용 대역이었고 오늘 라이브 시험 계정으로 쓴 것. 폴러 시험 중에는 이 계정이 봇에서 빠짐.
- 2026-12-02 E2E 성공: 시험 계정 라이브 → 폴러가 새 라이브 감지 → 구매자 `4번` 댓글 조회·ingest → `award_winner`로 낙찰 기록(`comment_id` 저장) → private reply로 결제 링크 DM 도착(상품명·가격·`/pay/<payment_key>` 링크 확인). 시험 낙찰·후보 행은 삭제함.
- EC2 구성 변경: 폴러는 별도 컨테이너 `vintive-poller`(256MB 제한, 실사용 약 33MB). 기존 Playwright 봇 컨테이너는 정지하고 재시작 정책을 `no`로 변경(쿠키 방식 실사용 셀러 없음). 서버 `~/vintive_Saas`는 현재 `feat/live-comment-poller` 브랜치를 체크아웃한 상태(PR #5 병합 후 `main`으로 되돌릴 것). 서버 `.env`에 `INGEST_SECRET`, `INGEST_BASE_URL`(시험 중 프리뷰 주소) 추가. 운영 전에는 `INGEST_BASE_URL`을 프로덕션 주소로 바꾸거나 제거.
- 남은 항목: 레이트 리밋 대응은 코드만 있고 실사용 부하에서 검증 전(체크 안 함). 시간대 설정(셀러별 폴링 시간대, "지금 방송 시작" 버튼)은 나중에. 1단계 OAuth를 Unified Login으로 재작성해야 셀러가 사이트에서 스스로 연동 가능(개발 모드에서는 Instagram 테스터만).
- 2026-12-02 운영 전환 완료: Production에 `INGEST_SECRET`만 추가(`APP_BASE_URL`은 요청 주소를 쓰므로 불필요), 서버 `.env`의 `INGEST_BASE_URL` 삭제로 폴러가 프로덕션 주소를 호출, 서버는 `main`. 프로덕션 경로 E2E 성공(시간대 밖에서 "지금 방송 시작" → 빠른 감시 → 라이브 감지 → `4번` 댓글 → 낙찰·DM, 결제 링크는 프로덕션 주소). 시험 낙찰·후보 행은 삭제.
