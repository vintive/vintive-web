# STATUS

현재 상태 한 장. **덮어쓰는 파일**이라 이력은 쌓지 않는다(이력은 `records/log.md`, 작업은 `tickets/`). 공개 레포이므로 키·고객 이름·계정 값은 쓰지 않는다.

갱신: 2026-12-28 · 브랜치 `fix/instagram-link-uniqueness` (adminweb) / `docs/ticket-poller-blocked-done` (Saas, 깨끗함)

## 지금 하는 일
- 인스타 계정 1:1 연동 제한 — `tickets/2026-12-04-instagram-link-uniqueness.md`
  - 코드, `011` 인덱스 적용, 프리뷰 검증까지 완료(체크리스트 전부 체크). PR 병합 대기
  - 주의: 인덱스는 프리뷰·프로덕션이 공유하는 DB에 이미 적용됨. 프로덕션 콜백은 병합 전까지 사전 검사가 없어 중복 시도 시 안내 대신 `db_save_failed`로 실패
- 아직 커밋 안 된 것: `records/log.md`의 12/18 항목, 티켓 2개(멀티채널 관련), `docs/` 신규 4개

## 다음 후보 (우선순위 순)
1. 유니크 제한 PR 병합 후 `main` 동기화
2. Advanced Access 심사 준비 — `tickets/2026-12-02-review-ui-cleanup.md`의 미완료(데이터 삭제 요청 URL, Deauthorize 콜백, 영문 캡션)
3. 라이브 가격 신호 주문 흐름 — 로컬 전용 티켓(공개 안 함). 착수 전 확인할 항목이 아직 대부분 열려 있음

## 막힌 것 · 외부 요인
- 셀프서비스는 Advanced Access(사업자 인증 + App Review) 전까지 불가. 개발 모드에서는 Instagram 테스터만 연동 가능
- 첫 고객 연동 테스트 직전에 **옛 인스타 토큰의 "앱 접근 제거"부터** 상기할 것

## 열려 있는 결정
- 가격 신호 도입 후 기존 슬롯(번호 주문) 방식을 유지할지
- Meta Muse API 공개 여부 추적(12/18 로그) — 공개되면 댓글·DM 해석에 쓸지 재검토
- 멀티채널 동기화(`tickets/2026-08-31-*`)는 체크박스가 전부 미착수. 가격 신호 흐름과 우선순위 정할 것

## 운영 메모
- 서버: EC2 t3.micro. 퍼블릭 IP는 중지·시작 때 바뀜(콘솔에서 확인). 레거시 Chromium 봇은 1GB로 불가
- 폴러: 연속 실패 백오프 + 30분 이상 실패 시 메일 알림(12/26, Saas PR #13). `.env` 변경은 `docker compose up -d poller`로 재생성해야 적용
- 레이트 리밋 대응은 코드만 있고 실사용 부하 미검증

## 알려진 불일치 (티켓 정리 필요)
- `2026-12-02-token-encryption.md`의 "(선택) 컬럼 권한 제한" 박스는 `profile-column-privileges`로 이미 처리됨
- `2026-08-30-instagram-official-api-phase2.md`의 웹훅 항목은 폴링 방식 전환으로 대체됨
