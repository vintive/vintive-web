# Decision & Issue Log

Newest entry on top. See `CLAUDE.md` for when to add an entry here vs. a ticket. 증상→원인→해결 형태의 문제 해결 모음은 `docs/TROUBLESHOOTING.md`.

---

## 2026-12-30 - 폰 라이브 공개 댓글 쓰기 성공, 방송 종료 후 복구는 불가

현재 토큰으로 폰에서 시작한 라이브에 호스트 이름의 공개 댓글을 1회 써서 API 200, 시청자 계정 화면에 공개 댓글로 표시, API 재조회에서 작성자·댓글 ID 일치까지 확인함. 일반 게시물에 이어 라이브에서도 쓰기가 되고 정책 차단(368)은 없었음. 방송이 끝난 뒤에는 `ig_user_id`를 붙여도 빼도 댓글이 0개라 종료 후 복구는 못 함.
- 호스트 폰 화면에는 API로 쓴 댓글이 안 보임(시청자 댓글은 보임). 판매자가 방송 중 접수 확인을 직접 볼 수 없으므로, 접수 확인을 공개 댓글로 남길지는 이 점을 보고 결정할 것.
- 폴러 설계는 유지: 댓글은 방송 중에 모아야 하고 종료 후 재조회에 기대지 않음. `live_media`에는 끝난 방송이 `STOPPED`로 남아 있으나 폴러는 시작 시각으로 거르므로 변경 없음.
- 티켓: `tickets/2026-12-30-public-comment-write-experiment.md` (전부 체크).

---

## 2026-12-30 - 일반 게시물 공개 댓글 쓰기 성공, 라이브 쓰기는 별도 시험

현재 연동 토큰(통합 로그인, 시스템 사용자 토큰)으로 테스트 계정의 전용 게시물에 호스트 이름의 공개 댓글을 1회 써서 API 200, 앱 화면, 저장 확인까지 모두 일치함. 이 토큰에 `instagram_manage_comments` 쓰기 권한이 실제로 있다는 뜻.
- 결정: `debug_token`은 시스템 사용자 토큰 자기 점검이 문서에 없고 앱 시크릿을 밖으로 옮겨야 해서 생략하고, 쓰기를 직접 시험하는 쪽으로 감.
- 남은 질문: 폰에서 시작한 라이브에도 쓰이는지, 방송 종료 후 `ig_user_id`로 댓글을 읽을 수 있는지. 일반 게시물 성공이 라이브를 보장하지 않으므로 별도 시험. 티켓 `2026-12-30-public-comment-write-experiment.md`.

---

## 2026-12-30 - 같은 인스타 사용자 이름이 profiles에 두 행: 삭제하지 않고 id로 구분

테스트 계정 사용자 이름이 `profiles`에 두 행(옛 시험 행 + 현재 행)으로 있어 사용자 이름 조회가 중단됨. 옛 행은 `product_slots`가 참조해 대시보드에서 삭제가 막혔고, 연쇄 삭제는 다른 테이블 영향을 모르므로 하지 않음.
- 결정: 실험 스크립트는 프로필 `id`로 행을 고르게 하고 옛 행은 그대로 둠. 정리는 참조하는 테이블을 확인한 뒤 별도로.
- 참고: 1:1 연동 제한(`011`)은 `instagram_user_id` 기준이라 사용자 이름만 같은 행은 막지 못함. 폴러가 두 행 모두 토큰을 가진 같은 계정을 감시하는지는 미확인.

---

## 2026-12-28 - 미사용 start-time-attack API 삭제, 점검 문서는 로컬 전용으로 결정

초기 프로토타입의 "타임어택 시작" API(`/api/start-time-attack`)를 삭제함. 어디서도 호출하지 않았고 인증이 없었으며, 결제 링크도 현재 결제 페이지(`payment_key` 조회)와 맞지 않는 값으로 만들던 죽은 코드였음.
- 결정: 8/30 전체 점검 문서와 그 내용을 옮긴 구조 문서는 해결 전 상태의 보안 서술이 들어 있어 공개 레포에 올리지 않고 로컬 전용으로 둠(`.git/info/exclude`). 구조 문서는 현재 구조(폴러, 통합 로그인, 토큰 암호화, 컬럼 권한)로 갱신한 뒤 올릴지 다시 정함.
- 로컬 전용: 점검·구조 문서 3개, 멀티채널 티켓 2개, 가격 신호 티켓.

---

## 2026-12-18 - 인스타 신규 AI 도구(Meta Muse) 조사: 지금은 빈티브에 연동 불가

"인스타 공식 AI 도구"로 Meta의 AI 에이전트 Muse(뮤즈)를 조사함. 2차 기사 기반이라 Meta 공식 문서 재확인이 필요함.
- 내용: 인스타 DM 안의 소비자용 에이전트(11/24~, 미국·캐나다·멕시코·일본·싱가포르)와 소상공인용 "Muse for Small Business"(9월, 무료 제한 / 월 $20·$100). Meta가 Muse API·Business Agent를 개발자와 기업에 열겠다고 했으나 방식·시점은 미공개.
- 판단: 개발자용 API가 없어 지금 연동 불가, 한국 제공 여부도 미확인. 빈티브의 가격 신호("저요3.4") 주문 파싱과는 용도가 달라 코드 변경 없음. Graph API 심사·연동은 Muse와 무관하게 그대로 필요.
- 후속: Muse API가 공개되면 애매한 댓글·DM 주문 해석, 문의 DM 자동 응대에 쓸 수 있을지 재검토. Meta developers 블로그·changelog 확인.

---

## 2026-12-02 - profiles 컬럼 권한 제한: 브라우저가 토큰 컬럼을 읽지 못하게

토큰을 암호화했지만 관리자 화면이 `profiles`를 `select *`로 읽어 암호화된 토큰까지 브라우저로 받고, 폼 저장도 프로필 전체를 다시 쓰고 있어 방어를 한 겹 더 두기로 함.
- 방식: 테이블 권한을 회수하고 읽기 가능한 컬럼(토큰·세션·`ig_link_jti` 제외)과 수정 가능한 컬럼(가게 설정, 방송 시간대, 수동 감시)만 `authenticated`에 부여. 화면은 필요한 컬럼만 읽고 연동 여부는 파생 컬럼 `instagram_connected`로 판단. 연동 해제는 브라우저가 토큰 컬럼을 쓸 수 없어 서버 API로 이전.
- 순서: `009`(파생 컬럼 추가) → 웹 배포 → `010`(권한 제한). 서버 코드(service role)는 영향 없음. `profiles`에 컬럼을 추가하면 GRANT 목록도 갱신해야 함.
- 결과: 마이그레이션 `009`·`010` 적용 후 `has_column_privilege`로 토큰·세션 컬럼은 읽기·수정 불가, 가게 설정 컬럼은 가능함을 확인. 프로덕션 화면과 서비스 키 경로(폴러, 배치 ingest, 결제 API) 정상, 비로그인 조회는 401.
- 티켓: `tickets/2026-12-02-profile-column-privileges.md`
    
---

## 2026-12-02 - 인스타 액세스 토큰을 암호화해서 저장

DB의 만료 없는 인스타 토큰이 평문이라 백업·덤프·정책 노출 때 바로 쓸 수 있는 위험이 있어 애플리케이션 단계 암호화를 도입함(AES-256-GCM, `enc:v1:` 형식, 인스타 계정 ID를 AAD로 묶어 행 바꿔치기 방지, 키 `TOKEN_ENCRYPTION_KEY`).
- 설계: 키가 없으면 평문으로 폴백하지 않고 오류를 냄. 접두사가 없는 값은 평문으로 읽어 배포 중에도 서비스가 끊기지 않게 함. 관리자 폼은 토큰·연동 정보를 다시 쓰지 않음(콜백과 연동 해제만 변경).
- 배포: 서버에서 키 생성(값은 출력 없이) → Vercel Production·Preview에 클립보드로만 같은 키 추가 → 웹·폴러 배포 → 기존 평문을 암호화 스크립트로 변환(변환 1건). 복호화 경로(폴러, 프로덕션 웹)가 모두 정상임을 확인.
- 한계: 키가 Vercel·EC2 환경에 있어 서버 환경 자체가 뚫린 경우는 막지 못하고, 키를 잃으면 셀러가 다시 연동해야 하며, 과거 DB 백업에 평문 토큰이 남아 있을 수 있음.
- 티켓: `tickets/2026-12-02-token-encryption.md`

---

## 2026-12-02 - 레이트 리밋 점검과 부하 대비: 배치 ingest·댓글 페이징

실사용 점검에서 API 사용률(계정 기준 24시간)은 호출 7%, CPU 20%, 시간 10%로 안전했지만, 폴러가 댓글을 한 건씩 `ingest`로 보내 건당 약 1초가 걸리고 댓글 조회가 최신 50개만 읽는 두 병목을 발견함. 댓글이 몰리면 선착순 처리가 밀리거나 일부를 놓칠 수 있어 서비스 핵심인 공정성에 직결돼 먼저 고치기로 함.
- 변경: 폴러에 페이징과 지표(호출 수·사용률·ingest 지연), 웹에 `ingest-batch` API(오래된 순서대로 최대 100건, 서버에서 순차 처리). 합성 부하로 비주문 댓글 100건이 약 99초에서 1.5초로 줄고, 낙찰 경로가 같은 배치 안에서 순서대로 동작함을 확인.
- 결정: 부하 검증에 가짜 구매자 계정(자동 댓글)이나 Playwright 봇은 쓰지 않음(계정 제재 위험). 주문에 매칭되지 않는 댓글로 `ingest`만 호출해 측정하고, 실제 라이브에서는 지표를 관찰.
- 티켓: `tickets/2026-12-02-ingest-batch.md`

---

## 2026-12-02 - 쿠키·크롬 확장 연동 코드 삭제, 태그로 보관하고 README 갱신

공식 API(OAuth)와 폴러로 대체되어 쓰지 않는 크롬 확장(`extensions/vintive-ig-link`)과 연동 API(`link-token`, `save-session`)를 삭제함. 환경변수 플래그로 비활성화하는 대안도 검토했지만, 안 쓰는 코드가 플래그 뒤에서 낡아 가고 보안 점검 대상으로 남는다는 이유로 삭제를 택함.
- 이력 보존: 삭제 직전 `main`을 태그 `archive/cookie-link-extension`으로 보관(코드 열람 가능), 연동 문서는 `docs/archive/`로 이동, PR #3·티켓·기록은 그대로 유지.
- README(포트폴리오 소개)를 현재 구조에 맞게 다시 씀: 동작 흐름, 이전 방식 대비 비교표, 대표 문제 해결 사례(1회용 토큰, RLS·결제 API, 낙찰 동시성, 웹훅 대신 조회). 이전 방식의 jti 개선은 "이전 방식의 문제 해결 사례"로 유지.
- DB 컬럼(`ig_link_jti`, `instagram_session`)은 데이터 손실 위험이 없도록 남김.

---

## 2026-12-02 - Advanced Access 전에 UI를 먼저 정리하기로 결정

App Review는 심사관이 직접 로그인해 써 보고 권한별 화면 녹화를 요구하는데, 관리자 화면에 쿠키·확장 연동과 봇 제어 같은 옛 UI가 남아 있고 개인정보처리방침·이용약관·데이터 삭제 안내 페이지가 없어 심사 전에 정리하기로 함. 범위는 심사 필수 항목(옛 방식 제거, 연동·해제 UX, 법적 페이지, 데이터 삭제 URL, 영문 캡션, 감시 상태 표시)으로 한정하고 디자인 개선은 따로 쌓음. Business Verification은 UI와 무관한 긴 선행 작업이라 병행 시작을 권장.
- 티켓: `tickets/2026-12-02-review-ui-cleanup.md`

---

## 2026-12-02 - 폴러 운영 전환 완료 (프로덕션 경로 E2E 성공)

폴러가 프로덕션 주소의 ingest를 호출하도록 전환하고, 프로덕션 경로로 라이브 시험을 해서 전 과정이 동작함을 확인함.
- 전환 내용: Vercel Production에 `INGEST_SECRET`(서버 `.env` 값과 동일, 클립보드로만 복사해 채팅에 노출하지 않음)을 추가하고 Redeploy. 서버 `.env`의 `INGEST_BASE_URL`(프리뷰 주소)을 지워 폴러가 `ADMINWEB_BASE_URL`(프로덕션)을 쓰게 함. `APP_BASE_URL`은 요청 주소를 쓰는 ingest에서는 Production에 필요 없음.
- 인증 확인: 서버에서 올바른 시크릿으로 빈 본문을 보내면 400, 틀린 시크릿이면 401(주문 처리 없이 시크릿 일치만 확인).
- 시험: 시간대 밖이라 "지금 방송 시작"으로 빠른 감시를 켠 뒤 라이브 → `4번` 댓글 → 낙찰(`dm_sent=true`)·결제 링크 DM 도착 확인. 시험 데이터는 삭제.

---

## 2026-12-02 - 레거시 Playwright 봇 이미지 삭제, 공식 API에 집중하기로 결정

쿠키 방식 셀러가 없고 폴러가 정식 경로가 되어 레거시 봇 컨테이너와 이미지(약 2.3GB)를 서버에서 삭제함. 코드(`src/bot.ts`, `Dockerfile`, 확장 연동)는 레포에 그대로 두고, 필요해지면 `docker compose --profile legacy up -d --build bot`으로 다시 만든다(몇 분 소요).
- 결정: 당분간 Playwright 자동 폴백은 운영하지 않고 공식 API 경로의 완성도에 집중. 다시 검토할 상황은 Advanced Access 전에 테스터 등록이 어려운 셀러, 프로페셔널이 아닌 개인 계정, 방송 종료 후 DM이 필요할 때.
- 교훈: 이미지를 지워도 디스크가 바로 늘지 않았음. 빌드 캐시가 베이스 이미지 레이어를 붙잡고 있어서 `docker builder prune -a -f`까지 해야 약 2.4GB가 회수됨(여유 6.8GB → 9.2GB).

---

## 2026-12-02 - 폴러 전용 가벼운 Dockerfile로 분리 (이미지 2.3GB → 225MB)

폴러는 Playwright가 필요 없는데 레거시 봇과 같은 Dockerfile로 빌드돼 큰 이미지를 쓰고 있었음. 폴러가 정식 경로가 되고 실사용자가 없는 시점이라 폴링이 몇 초 끊겨도 영향이 없어 지금 분리함.
- 변경: `Dockerfile.poller`(builder에서 `tsc` 빌드, 런타임은 `node:20-bookworm-slim`에 운영 의존성만, 비루트 `node` 사용자). `docker-compose.yml`의 `poller`가 이 파일을 쓰고 레거시 `bot`은 기존 Dockerfile 유지(vintive-bot PR #7).
- 결과: 이미지 225MB, 서버 빌드 14초, 컨테이너 메모리 약 23MB. 교체 후 로그에서 셀러 인식과 감시 모드 정상 확인.
- 정정: 처음에 디스크를 약 2GB 아낄 것이라 예상했지만 **실제로는 거의 줄지 않음.** 옛 폴러 이미지와 봇 이미지가 같은 Dockerfile이라 레이어를 공유해서, 옛 이미지를 지워도 봇 이미지가 레이어를 계속 보유함. 디스크를 회수하려면 레거시 봇 이미지(재빌드 가능)를 지워야 함. 이득은 빌드 시간, 메모리, 공격 면 축소.

---

## 2026-12-02 - Playwright 봇을 compose `legacy` 프로파일로 분리

폴러로 대체한 뒤 서버에서 봇을 정지해 두었는데, 인자 없는 `docker compose up -d`가 정지한 봇을 다시 만들어 켤 수 있고 `docker update --restart=no`로 바꾼 정책도 컨테이너가 재생성되면 compose의 `restart: always`로 되돌아가는 구조였음. t3.small에서 봇은 메모리 제한이 1.5GB라 실수로 켜지면 폴러와 중복 처리되거나 메모리 압박이 생길 수 있음.
- 결정: `bot` 서비스에 `profiles: ["legacy"]`를 붙여 기본 실행에서 제외(vintive-bot PR). 필요할 때만 `docker compose --profile legacy up -d bot`. 폴러는 같은 Playwright Dockerfile을 써서 이미지가 큼(약 2.3GB) → 폴러 전용 가벼운 Dockerfile 분리는 디스크 여유나 빌드 시간이 불편해질 때로 미룸(예상 30~45분).

---

## 2026-12-02 - 폴링 간격을 방송 시간대와 수동 감시로 조절 (요일별 시간대로 결정)

셀러가 늘어도 호출 수를 줄이려고 사이트에서 요일별 방송 시간대(한국 시간)를 설정하게 했고, 시간대 안에서는 라이브를 30초마다, 밖에서는 5분마다 확인한다. 시간대 밖에서 시작하는 방송은 "지금 방송 시작(4시간)" 버튼으로 바로 감시하고, 느린 감시 중에도 확인 때마다 댓글을 한 번 읽어 방송 중이면 빠른 감시로 전환한다.
- 완전히 끄지 않고 5분마다 확인하는 이유: 예정 밖 방송의 주문이 통째로 처리되지 않는 것이 가장 큰 사고이기 때문.
- 마이그레이션 `007`(`live_schedule`, `watch_until`)은 Supabase에서 직접 실행. 폴러는 적용 전에도 동작하도록 기본 컬럼으로 재시도.
- 티켓: `tickets/2026-12-02-live-watch-schedule.md`

---

## 2026-12-02 - Unified Login OAuth 연동 성공, 시험 토큰 교체 완료

프리뷰에서 "공식 API로 연동"으로 새 토큰이 발급·저장됨(토큰 길이 257→348, 만료 없음, 계정 ID 동일). 시험 중 직접 넣었던 토큰은 새 토큰으로 교체됨.
- 시험 중 만난 문제와 해결은 `docs/TROUBLESHOOTING.md`에 영역별로 정리했고, 앞으로 새 문제도 거기에 추가한다.

---

## 2026-12-02 - 공개 DB 정책 닫음(006), 결제 페이지를 서버 API로 이전

결제 페이지(`/pay`)가 비로그인 구매자용이라 브라우저에서 anon 키로 `profiles(*)` 조인 조회, `orders` 생성, `product_slots` 수정을 직접 하고 있었고, 그 때문에 `profiles`·`orders`·`product_slots`에 조건이 `true`인 공개 정책이 열려 있었음(비로그인으로 조회 가능함을 확인).
- 조치: 결제 페이지를 `GET /api/pay/<key>`(필요 컬럼만 반환), `POST /api/pay/<key>/order`(서버가 가격·상품명을 슬롯에서 읽고, 슬롯을 조건부 update로 선점해 중복 주문 방지)로 이전. 마이그레이션 `006`이 대상 6개 테이블의 기존 정책을 모두 제거하고 RLS를 켜며 anon 권한을 회수, 소유자(`auth.uid()`) 기준 정책을 새로 만듦. 실행 후 비로그인 조회가 전부 401로 막힌 것과 관리자 화면 정상 동작을 확인.
- 시험에 쓰던 토큰·세션 값은 별도로 정리한다.
- S2(service role 키 폴백)도 `link-token`, `save-session`, `oauth/callback`에서 anon 대체를 없애고 키가 없으면 오류를 내도록 수정.
- 교훈: 비로그인 화면이 DB를 직접 읽는 구조는 RLS를 열어 둘 수밖에 없다. 비로그인 경로는 서버 API(service role)로 필요한 컬럼만 돌려줄 것.

---

## 2026-12-02 - 폴링 방식 E2E 성공, EC2는 가벼운 폴러로 전환 (Playwright 봇 정지)

시험 계정 라이브에서 `live_media` 감지 → 댓글 조회 → 낙찰(`award_winner`) → private reply 결제 링크 DM 도착까지 전 과정이 동작함. 개발 모드(Standard Access)에서 Advanced Access·Live 전환 없이 가능.
- 구성: EC2에 `poller` 컨테이너(Node, Chromium 없음, 메모리 약 33MB)가 OAuth 셀러의 라이브를 30초마다 확인하고, 방송 중 댓글을 4~20초마다 조회해 adminweb `POST /api/instagram/ingest`(Bearer `INGEST_SECRET`)로 전달. 낙찰·DM 로직은 adminweb `handleLiveComment` 한 곳에 둠.
- 기존 Playwright 봇 컨테이너는 쿠키 방식 실사용 셀러가 없어 정지하고 재시작 정책을 `no`로 바꿈(코드는 폴백으로 남김). OAuth 토큰이 있는 프로필은 봇 감시 대상에서 제외하도록 코드도 수정(vintive-bot PR #5, 초안).
- 한계: 셀러가 스스로 연동하려면 Advanced Access(사업자 인증 + App Review)가 필요하고, 그 전에는 앱에 Instagram 테스터로 초대한 소수 셀러만 가능. 1단계 OAuth는 Unified Login 기준으로 재작성 필요. 폴링 간격은 레이트 리밋 검증 전.
- 서버 `~/vintive_Saas`가 `main`이 아니라 `feat/live-comment-poller` 브랜치를 보고 있음 → PR 병합 후 `main`으로 되돌릴 것.

---

## 2026-12-02 - 개발 모드에서 라이브 댓글은 웹훅 대신 조회로 받을 수 있음 (폴링 전환 검토)

`live_comments` 웹훅이 막혀 있어 조회 방식을 시험함. 시험 계정으로 라이브를 켠 상태에서 확인된 것: `GET /{ig-id}/live_media`가 방송 중 라이브 객체를 돌려줌(`media_product_type`은 `FEED`로 표기), 그 ID의 `/comments`로 구매자 댓글("4번")이 읽힘, `POST /{ig-id}/messages`(recipient=comment_id) private reply가 성공해 구매자 DM에 "라이브에 남긴 댓글에 응답했습니다" 형태로 도착.
- 결론: Advanced Access·사업자 인증·App Review 없이도 공식 API만으로 라이브 주문 자동화가 가능. 서버리스(Vercel Hobby, Cron 하루 1회)로는 주기 조회가 어려워 EC2를 Playwright 없는 가벼운 폴러로 유지하는 구조를 검토. 따라서 EC2를 끄는 시점은 이 폴러가 대체될 때까지 늦춰짐.
- 주의: 시험 계정 사용자 이름이 EC2 봇 로그의 감시 대상(`nows_ious`)과 같아 봇과 폴러가 같은 라이브를 동시에 처리할 수 있음. 진행 전 확인 필요.
- 티켓: `tickets/2026-12-02-live-comment-polling.md`

---

## 2026-12-01 - 개발 모드에서도 일반 댓글 웹훅은 수신됨, 라이브 댓글은 미확인

Unified Login 앱(개발 모드)에서 Instagram 테스터 계정 기준으로 웹훅 수신을 단계별로 확인함.
- 확인됨: 대시보드 샘플 `live_comments`는 서명 검증까지 통과, 계정 구독(`subscribed_apps`)에 `live_comments`·`comments`·`messages` 등록, **일반 게시물 댓글(`comments`) 실제 이벤트가 Vercel 프리뷰까지 도착**. 문서의 "Advanced Access·Live 필요"와 달리 개발 모드에서도 테스터 계정의 실제 이벤트는 옴.
- 확인됨(12-02): **친한 친구 라이브와 전체 공개 라이브(`nows_ious`, 팔로워 1,278명 계정) 모두 `live_comments` 이벤트가 오지 않음.** 같은 시험 계정의 일반 게시물 댓글(`comments`)은 도착함 → 계정·구독·서명은 정상이고 **`live_comments`만 개발 모드(Standard Access)에서 막혀 있는 것으로 판단**(문서의 "Advanced Access 필요"와 일치). 해결하려면 Business Verification + App Review 후 Live 전환이 필요하거나, 웹훅 대신 `live_media`·댓글 조회 폴링을 쓰는 대안을 시험해야 함.
- 테스트 토큰은 대시보드 "액세스 토큰 생성"으로 발급(만료 없음)해 `profiles`에 직접 저장. 이 DB(`VIntive_slot`)에는 마이그레이션 `003`(인스타 컬럼)이 빠져 있어서 먼저 실행함.

---

## 2026-12-01 - 새 Meta 앱은 Instagram Login 불가, Unified Login으로 전환 필요 (1단계 OAuth 재작성)

새로 만든 Meta 앱 대시보드에 "최신 앱에서는 Instagram 로그인이 포함된 API 설정을 사용할 수 없습니다"가 표시됨. 문서(migration guide)에도 "Newly created apps can't set up the Instagram API with Instagram Login"이라고 되어 있어, 1단계로 만든 OAuth(`instagram_business_*` 스코프, `graph.instagram.com`, 60일 토큰)는 새 앱에서 쓸 수 없음. 기존 앱이 없었으므로(`META_INSTAGRAM_APP_ID` 값이 비어 있었음) 새 방식으로 간다.
- Unified Login: Facebook Login for Business 구성(`config_id`) 기반. 인가 URL은 `facebook.com/dialog/oauth?client_id=&config_id=&redirect_uri=&response_type=code`, 토큰 교환은 `graph.facebook.com`(Meta 앱 ID·시크릿), 토큰은 클라이언트 비즈니스에 속한 시스템 사용자 토큰(구성에 따라 만료 없음), 모든 호출이 `graph.facebook.com`. 권한 이름은 `instagram_basic`·`instagram_manage_comments`·`instagram_manage_messages`.
- 셀러는 Facebook 페이지 없이 인스타 프로페셔널 계정만으로 연결 가능(문서). 인스타 계정은 `GET /me/assigned_instagram_accounts`로 조회.
- 영향: `instagram-oauth.ts`, `oauth/start`·`callback`, `instagram-graph.ts`의 호스트·엔드포인트, 환경변수(Meta 앱 ID/시크릿 + config_id)를 고쳐야 함. 토큰 갱신 Cron은 만료 없는 토큰이면 불필요할 수 있음.
- 개발 모드 테스트는 대시보드에서 Instagram Tester로 토큰을 발급(Generate token, 1회만 표시)해 `profiles`에 직접 넣으면 OAuth 재작성 전에도 웹훅·private reply E2E를 먼저 확인할 수 있음.

---

## 2026-12-01 - Meta 문서상 live_comments는 Advanced Access·Live 모드 요구 (MVP 가정 재검증 필요)

Phase 2 문서는 "개발 모드 + 테스터 계정이면 App Review 없이 웹훅까지 가능"으로 가정했지만, Meta 웹훅 문서(setup)에는 "Advanced Access is required for `comments` and `live_comments` notifications", "앱이 Live여야 알림을 받음"이라고 적혀 있음. 개발 모드에서 역할 보유 계정에 웹훅이 오는지는 문서에 명시가 없어 **미확인**.
- 결정: 테스트 계정으로 실제 라이브 E2E를 먼저 해서 이벤트가 오는지 확인. 오지 않으면 App Review(Advanced Access) + Live 전환이 선행 조건이 되고, 그동안 EC2 Playwright 봇을 폴백이 아닌 주력으로 유지.
- 대시보드 웹훅 설정에서 **Include Values**를 켜야 payload에 `changes[].value`가 들어옴(핸들러가 이 값을 읽음).

---

## 2026-12-01 - 실제 사용 중인 Supabase 프로젝트는 `VIntive_slot` 하나

대시보드에 프로젝트가 둘(`Vintive` ap-southeast-1, `VIntive_slot` ap-northeast-2·NANO)이라 헷갈림. vintive-web `.env.local`, vintive-bot `.env`(로컬·EC2), EC2의 옛 Python 프로젝트(`~/vintive_slot`)가 모두 같은 ref를 가리키고, 그 주소(`supabase.com/dashboard/project/<ref>`)로 열면 `VIntive_slot`임.
- 마이그레이션·SQL은 **`VIntive_slot`** 의 SQL Editor에서 실행할 것.
- `Vintive`(ap-southeast-1)는 코드 어디에서도 참조하지 않음. 복원(restoring) 중이어도 서비스와 무관. 정리 여부는 미정.
- 오래 쉰 Supabase 프로젝트는 비활성으로 일시중지될 수 있으니, 재개할 때 대시보드 상태를 먼저 볼 것.

---

## 2026-12-01 - Phase 2 웹훅 주문 처리: 봇에 없던 동시성·중복 위험 때문에 DB 함수 추가

vintive-bot(Playwright)의 낙찰 로직을 adminweb으로 옮기며 두 가지 위험을 확인함. 봇은 한 프로세스가 댓글을 순서대로 처리해 문제가 없었지만 웹훅은 다름.
- **동시 처리:** Vercel 함수가 병렬 실행돼 재고 1개 상품에 두 댓글이 동시에 오면 둘 다 낙찰될 수 있음(확인 후 insert가 원자적이지 않음).
- **웹훅 재전송:** 응답이 늦으면 Meta가 같은 이벤트를 다시 보내 중복 낙찰·DM이 생길 수 있음.
- 결정: 마이그레이션 `005`로 `candidates.comment_id` 유니크 + 슬롯 행 잠금(`FOR UPDATE`) 안에서 판정하는 DB 함수 `award_winner`를 추가. service role만 실행 가능(`REVOKE ... FROM anon, authenticated`). 마이그레이션은 Supabase SQL Editor에서 수동 실행.
- `supabase-admin.ts`는 service role 키가 없으면 anon으로 조용히 폴백하지 않고 오류를 냄(리뷰 S2 대응). 테스트 러너 없이 `scripts/verify-order-parser.mjs`로 검증.

---

## 2026-12-01 - EC2 재개: 디스크 100%의 원인은 Docker 이전 후 남은 죽은 pm2 프로세스

EC2를 다시 켜니 디스크가 100%였고 Docker 봇이 `ERR_INSUFFICIENT_RESOURCES`로 인스타 접속에 실패하고 있었음.
- **원인:** 옛 pm2 `vintive-bot`이 없는 `~/vintive_Saas/dist/bot.js`를 실행하려다 `MODULE_NOT_FOUND`로 1,600회+ 재시작 루프. 에러 로그 3GB + `pm2.log` 869MB가 쌓여 19GB 디스크를 채움. 디스크가 차자 Chromium이 리소스 부족 오류를 냄.
- **왜 이런 구조였나(추정, 로그 파일 날짜 기준):** 2월 초에는 pm2로 `vintive-admin`·`vintive-pay`·`vintive-bot`을 돌렸고, 이후 봇을 Docker(`docker compose`, `restart: always`)로 옮기면서 `dist/bot.js`를 지웠지만 pm2 쪽은 정리하지 않음. pm2는 `pm2-ubuntu.service`가 부팅마다 `~/.pm2/dump.pm2`에 저장된 목록을 되살리는 구조라, `pm2 delete`만으로는 부족하고 `pm2 save --force`로 dump까지 비워야 영구히 사라짐. pm2는 기본적으로 로그 로테이션이 없어(`pm2-logrotate` 미설치) 로그가 무한히 커짐.
- **교훈:** 실행 방식을 바꿀 때(pm2 → Docker) 옛 방식의 등록(pm2 dump, systemd 서비스)을 같이 제거할 것. 서버 재개 시 `df -h /`를 먼저 볼 것.
- **조치:** pm2 프로세스 삭제·dump 비움, pm2 로그 truncate, 안 쓰는 Docker 이미지·빌드 캐시 정리 → 디스크 63%. Docker 봇 재시작 후 정상 감시 확인.
- **IP:** 퍼블릭 IP가 바뀌었지만(탄력적 IP 없음) 봇은 아웃바운드 전용이라 영향 없음. SSH 접속 주소만 새로 확인하면 됨.
- **레포 이름:** GitHub 레포가 `vintive-web`/`vintive-bot`으로 바뀜. 서버 remote의 `DreamingLeopard74/vintive_Saas`는 같은 레포로 자동 전달됨(별개 레포 아님). 서버 코드(`41b1746`)는 조직 `main`보다 11커밋 뒤처져 있음(주문 슬롯 매칭 수정 등 미반영).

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
- 점검에서 나온 보안 항목은 수정한 뒤에 기록한다. S1(Supabase RLS)은 2026-12-02 마이그레이션 `006`으로 해결, S2(service role 키 폴백)도 같은 날 해결.
- 아직 코드 수정은 안 함. 문서만.
