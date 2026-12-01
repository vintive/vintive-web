# 라이브 댓글 폴링 + private reply (웹훅 대안)

## Context

개발 모드에서는 `live_comments` 웹훅이 오지 않는다(일반 `comments` 웹훅은 옴). 대신 `GET /{ig-id}/live_media` → `GET /{live-media-id}/comments` 조회와 private reply(`POST /{ig-id}/messages`, recipient=comment_id)는 개발 모드·테스터 계정에서 동작함을 2026-12-02에 확인했다. Advanced Access 없이 공식 API로 라이브 주문 자동화를 하기 위한 폴링 구조를 만든다.

## Checklist

- [x] 시험: `live_media`로 방송 중 라이브 ID 조회 가능
- [x] 시험: 라이브 댓글 조회 가능 (구매자 "4번" 댓글 수신)
- [x] 시험: private reply 발송 성공, 구매자 DM에 "라이브에 남긴 댓글에 응답" 형태로 도착
- [x] 설계 확정: 폴러 위치(EC2 Node, Playwright 없음)와 adminweb 연동 방식(댓글 → `handleLiveComment` 재사용)
- [ ] 폴러: OAuth 연동 셀러 목록 조회, 라이브 시작 감지(`live_media`), 라이브 중 댓글 주기 조회
- [ ] 폴러: 댓글 `id` 기준 중복 제거 후 낙찰 처리(`award_winner` + private reply) 호출
- [ ] 레이트 리밋 대응: 폴링 간격, `x-app-usage` / `x-business-use-case-usage` 헤더 확인, 라이브 종료 시 조회 중단
- [x] Playwright 봇과 중복 처리 방지(같은 계정이 `getMonitorableProfiles`에 있을 때)
- [ ] 시험 계정 E2E: 라이브 → "4번" 댓글 → 폴러 → 낙찰 → DM → `/pay` 링크
- [ ] 웹훅 코드는 유지(Advanced Access 획득 시 `handleLiveComment`를 그대로 사용)

## Implementation Notes

- 2026-12-02 `live_media`가 돌려준 라이브 객체의 `media_product_type`은 `LIVE`가 아니라 `FEED`로 표기됨(문서 예시와 다름). 방송 시작 시 새 항목이 생기고 기존 항목의 timestamp가 갱신되는 점으로 라이브를 구분해야 하는지 추가 확인 필요.
- 같은 댓글 작성자에게 private reply는 1회만 가능(문서). 시험은 한 번만 보낼 것.
- 폴링 호출 수는 Instagram 플랫폼 레이트 리밋(문서상 24시간 호출 수가 노출 수에 비례)에 걸릴 수 있어 간격을 보수적으로 시작한다.
- 2026-12-02 설계 확정: 폴러(`vintive-bot` `src/poller.ts`, 별도 컨테이너 `poller`)가 `live_media` → 댓글 조회 후 `POST /api/instagram/ingest`(Bearer `INGEST_SECRET`)로 전달, 처리는 adminweb `handleLiveComment` 재사용. `live_media`가 종료된 라이브도 돌려줄 수 있어(종료된 항목의 댓글은 빈 응답) 방송 시작 6시간 이내의 최신 항목을 대상으로 하고 댓글 비어 있으면 간격을 늘림.
- 코드는 작성·타입체크·단위 테스트(11건)까지 완료, 실서버 실행은 미확인이라 폴러·E2E 항목은 체크하지 않음. 폴러 브랜치: `vintive-bot` `feat/live-comment-poller`.
- 봇 중복 방지: OAuth 토큰이 있는 프로필은 `getMonitorableProfiles`에서 제외(`.is("instagram_access_token", null)`). 사용자 확인: `nows_ious`는 봇 테스트용 대역이었고 오늘 라이브 시험 계정으로 쓴 것. 폴러 시험 중에는 이 계정이 봇에서 빠짐.
