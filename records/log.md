# Decision & Issue Log

Newest entry on top. See `CLAUDE.md` for when to add an entry here vs. a ticket.

---

## 2026-11-23 - 빈티브 프로젝트 일시 중단, EC2(Vintive-Sever) 중지

비용 절감을 위해 EC2 인스턴스(Vintive-Sever, t3.small, ap-northeast-2)를 중지함. 재개 시점은 미정, 재개할 때 사용자가 알려주면 그때 재시작 가이드를 제공하기로 함.
- 탄력적 IP 없이 자동 할당 퍼블릭 IP를 쓰고 있어 **재시작하면 IP가 바뀜**. 도메인 A 레코드, Meta 콘솔의 OAuth Redirect URI/Webhook URL, SSH·배포 호스트 값을 갱신해야 함.
- 중지 중에도 EBS 볼륨 요금은 계속 청구됨.
- 재시작 체크리스트: 서비스 자동 실행(pm2/systemd/docker), SSL 인증서 만료, Instagram 장기 토큰(약 60일) 만료와 웹훅 구독 상태, 외부 DB 일시중지 여부, `.env`·콜백 URL.

---

## 2026-10-26 - 프로젝트 폴더를 ~/Projects로 이동 (Claude Code 대화 기록 분리 주의)

`Desktop/데스크탑 - 현우/{vintive_adminweb,vintive_Saas}`를 `/Users/jin/Projects/`로 옮김. 코드·설정에 하드코딩된 절대 경로는 없었고 git 이력도 그대로.
- Claude Code 메모리/대화는 `~/.claude/projects/<경로 인코딩>/`에 저장됨. 옮긴 뒤 폴더 이름을 새 경로로 바꿨지만, 이동 중이던 세션이 옛 경로에 계속 기록해서 옛 폴더(`-Users-jin-Desktop-----------vintive-adminweb`)가 다시 생겨 세션 `c6469696…`가 두 곳으로 갈라짐. 옛 폴더는 백업으로 남겨둠.
- `Desktop/vintive.code-workspace`가 옛 상대 경로를 가리켜 절대 경로(`/Users/jin/Projects/...`)로 수정.
- 교훈: 실행 중인 세션의 작업 폴더는 이동하지 말고, 세션을 종료한 뒤 옮기고 기록 폴더 이름을 바꿀 것.

---

## 2026-08-31 - 멀티채널 상품 동기화, 후르츠패밀리 최우선 + 익스텐션 방식으로 결정

인스타 라이브 셀러가 Vintive에 등록한 상품을 자사몰(카페24·아임웹)과 후르츠패밀리에 자동 출품하고, 어느 채널에서든 팔리면 나머지를 자동 품절 처리하는 기능을 추가하기로 함. 수요가 가장 큰 후르츠패밀리를 1순위로.
- 후르츠패밀리는 공식 API·파트너 프로그램 없음. 국내 통합관리 솔루션(사방넷/플레이오토)도 미지원. 일부 셀러 대상 웹 등록만 존재.
- 방식 결정: **셀러 브라우저에서 도는 크롬 익스텐션이 fruitsfamily.com 내부 JSON API를 셀러 세션으로 replay** (해외 Vendoo/List Perfectly 모델). 서버 헤드리스 스크래핑보다 차단 리스크 낮음 — 셀러 IP·세션·브라우저 그대로, 비밀번호 미보관. 기존 `extensions/vintive-ig-link` 배포 인프라 재사용.
- 빈티지=1점 1재고라 동기화는 "먼저 팔린 채널이 이김(atomic CAS) + 오버셀은 환불 처리" 정책이 핵심. 웹훅 없는 채널은 폴링, 유실 대비 리컨실리에이션 크론.
- 한계: 익스텐션은 브라우저 열려 있을 때만 동작(서버 세션 폴링으로 부분 보완), FF 프론트 개편 시 유지보수 필요, 약관 회색지대(레이트리밋·셀러 확인 단계로 완화).
- 착수: `tickets/2026-08-31-fruitsfamily-sync-spike.md`(Phase 0 조사)가 `tickets/2026-08-31-multichannel-sync-engine.md`의 후르츠 어댑터 방식을 확정. 카페24·아임웹은 별도 후속 티켓.

## 2026-08-30 - 인스타 자동화를 공식 API(Phase 2)로 전환하기로 결정

Playwright 스크래핑/DM(EC2 봇)의 계정 밴 리스크·UI 취약성 때문에 `live_comments` 웹훅 + private reply(`recipient={comment_id}`) 방식으로 전환하기로 함. 주문 감지 로직은 adminweb 서버리스로 이동, EC2/Docker/Playwright는 폴백으로 강등 후 최종 제거.
- **MVP 단계에서는 App Review 불필요.** 개발 모드 + Instagram 테스터 계정으로 OAuth·웹훅·private reply 전부 Standard Access로 사용 가능. 셀프서비스 오픈 직전에만 Advanced Access(App Review + Business Verification) 제출.
- 핵심 제약: private reply는 **라이브 방송 중 + 댓글당 1회**. 방송 종료 후엔 콜드 DM 불가 → Playwright 또는 수동 화면 폴백 필요.
- 1단계 OAuth 코드(`instagram-oauth.ts`)는 현행 스펙과 일치, 그대로 사용.
- 상세: `docs/INSTAGRAM_API_PHASE2.md`, `tickets/2026-08-30-instagram-official-api-phase2.md`

## 2026-08-30 - 두 레포 전체 점검 및 문서화

`vintive_adminweb` + `vintive_Saas` + 공유 Supabase + 크롬 확장을 통째로 점검함.
- `docs/ARCHITECTURE.md` 신규 — 구성요소, 데이터 흐름(라이브 채팅 → 낙찰 → DM → 결제폼 → 주문 → 발송), DB 스키마, 배포/환경변수, 봇 실행 모드 정리.
- `docs/REVIEW_2026-08-30.md` 신규 — 발견 이슈 19건을 심각도순 정리.
- 최우선(Critical): S1 Supabase RLS 미검증(anon 키로 전체 DB 접근 가능성), S2 service role 키 조용한 폴백, S3 결제/입금 검증 부재. 그다음 S4(낙찰자↔주문자 미연결), S5(주문 키워드 substring 매칭 오탐).
- 아직 코드 수정은 안 함. 문서만.
