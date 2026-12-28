# 트러블슈팅 기록 (증상 → 원인 → 해결)

개발 중 만난 문제와 해결 방법을 영역별로 모았다. 큰 결정은 `records/log.md`, 작업 단위는 `tickets/`에 있고, 여기는 **같은 문제를 다시 만났을 때 바로 찾아보는 용도**다. 새 문제를 해결하면 해당 영역에 한 줄씩 추가한다. (값·키·토큰은 적지 않는다.)

## AWS / EC2

| 증상 | 원인 | 해결 |
|---|---|---|
| 서버를 켰더니 디스크 100%, 봇이 `ERR_INSUFFICIENT_RESOURCES` | 예전에 쓰던 pm2 프로세스가 없는 파일을 실행하려다 수천 번 재시작하며 로그 수 GB를 쌓음. `pm2-ubuntu.service`가 부팅마다 `dump.pm2`로 되살림 | `pm2 delete` 후 `pm2 save --force`로 dump까지 비움, 로그 truncate, 안 쓰는 Docker 이미지 정리. 실행 방식을 바꿀 때 옛 등록도 제거. 재개 시 `df -h /` 먼저 확인 |
| 중지했다 켰더니 IP가 바뀜 | 탄력적 IP 없이 자동 할당 퍼블릭 IP 사용 | 이 서버는 아웃바운드 전용이라 영향 없음. SSH 주소만 새로 확인 |
| 정지해 둔 봇 컨테이너가 `docker compose up -d`로 다시 켜질 위험 | 인자 없는 `up -d`는 compose에 정의된 모든 서비스를 만들고, `docker update --restart=no`로 바꾼 설정도 컨테이너가 다시 만들어지면 compose 정의(`restart: always`)로 덮어써짐 | 레거시 봇을 `profiles: ["legacy"]`로 분리해 기본 실행에서 제외하고, 필요할 때만 `--profile legacy`로 켠다(vintive-bot PR) |
| 폴러 이미지가 2.3GB로 큼, 재빌드가 느림 | 폴러가 레거시 봇과 같은 Dockerfile(Playwright 이미지 + 한글 폰트)로 빌드돼 필요 없는 브라우저까지 포함 | 폴러 전용 `Dockerfile.poller`(Node만, 비루트 `node` 사용자)로 분리: 이미지 약 225MB, 서버 빌드 14초. 단 레거시 봇 이미지가 같은 베이스 레이어를 쓰고 있으면 디스크 사용량은 거의 줄지 않는다(레이어 공유). 시험은 임시 디렉터리에서 별도 태그로 빌드해 실행 중인 컨테이너를 건드리지 않고 하고, 더미 값으로 실행해 모듈 로딩만 확인 |
| `docker rmi`로 큰 이미지를 지웠는데 디스크가 안 늘어남 | 이미지는 지워졌지만 빌드 캐시가 베이스 이미지 레이어(`/var/lib/docker/overlay2`)를 계속 붙잡고 있음. `docker system df`에는 작게 보임 | `docker builder prune -a -f`로 빌드 캐시까지 정리(약 2.4GB 회수, 다음 빌드가 처음부터라 느려질 뿐). 지우기 전에 컨테이너가 이미지를 쓰고 있지 않은지 확인(정지된 컨테이너도 이미지를 잡고 있어 먼저 `docker rm`) |
| 폴러 로그에 `셀러 조회 실패: TypeError: fetch failed`가 한 번 찍힘 | 컨테이너 재시작 직후 등 일시적인 네트워크 오류로 보임(시간대 컬럼 조회와 기본 컬럼 재시도가 모두 실패한 경우). 폴러는 60초마다 셀러 목록을 다시 읽어 다음 갱신에 복구됨 | 이후 로그가 정상이면 무시. 반복되면 서버 네트워크·Supabase 상태 점검 |
| 라이브 댓글이 몰리면 선착순 처리가 늦어지고 일부를 놓칠 수 있음 | (1) 폴러가 댓글을 한 건씩 `ingest`로 보냈고 건당 약 1초가 걸림 (2) 댓글 조회가 최신 50개만 읽어 한 번에 그보다 많이 몰리면 오래된 새 댓글을 놓침 | (1) 같은 셀러의 댓글을 오래된 순서대로 최대 100건씩 보내는 배치 `ingest-batch` API(셀러·슬롯 조회 1회, 주문에 매칭되는 것만 낙찰·DM) — 비주문 댓글 100건이 약 99초에서 1.5초로 단축 (2) 한 페이지가 전부 새 댓글이면 다음 페이지를 이어 읽음(최대 5쪽). 순서가 중요해 서버 안에서는 병렬 처리하지 않음 |
| DB의 인스타 액세스 토큰이 평문으로 저장됨 | 만료 없는 토큰이 평문이면 DB 덤프·백업·정책 노출 때 바로 쓸 수 있음 | 애플리케이션 단계에서 AES-256-GCM으로 암호화해 저장(`enc:v1:` 형식, 계정 ID를 AAD로 묶음). 키가 없으면 평문으로 폴백하지 않고 오류, 접두사가 없는 값은 전환 기간용 평문으로 읽어 배포 중에도 끊기지 않게 함. 순서: 키 설정 → 복호화를 지원하는 웹·폴러 배포 → 기존 평문 암호화 스크립트(멱등). 키 분실 시 복호화 불가이므로 별도 백업 |
| 관리자 화면(브라우저)이 `profiles`를 `select *`로 읽어 암호화된 토큰까지 받음 | 로그인한 셀러에게 테이블 전체 권한이 있어 RLS(행 단위)만으로는 컬럼을 숨기지 못함 | 컬럼 권한 제한: `revoke select, update ... from authenticated` 후 읽기·수정 가능한 컬럼만 `grant`(토큰·세션은 service role만). 화면은 필요한 컬럼만 읽고 연동 여부는 파생 컬럼 `instagram_connected`로 판단, 연동 해제는 서버 API로. 순서는 파생 컬럼 추가 → 웹 배포 → 권한 제한(먼저 제한하면 옛 `select *`가 실패). `profiles`에 컬럼을 추가하면 GRANT 목록과 `profile-columns.ts`도 갱신 |
| 서버 코드가 오래됨 | 서버가 옛 커밋을 가리킴 | `git pull` 후 `docker compose up -d --build <서비스>`. 서비스 하나만 지정하면 나머지는 그대로 |
| 메모리를 줄이고 이미지를 지웠는데 EC2 요금이 그대로(월 약 $24) | EC2는 쓴 메모리가 아니라 **인스턴스 크기**(t3.small)로 과금됨. 폴러만 남은 뒤 실사용은 서버 전체 641MB, 폴러 40MB | `free -m`·`docker stats`로 실측한 뒤 t3.micro(1GB, 스왑 2GB)로 변경: 인스턴스 중지 → 유형 변경 → 시작, 월 약 $9.5 절감. 레거시 Playwright 봇(Chromium)을 다시 켜야 하면 1GB로는 부족해 t3.small로 올린다. 인스턴스 유형은 청구서만으로는 단정하지 말고 콘솔에서 확인 |
| 안 쓰는 PM2 데몬(앱 0개)과 multipathd·udisks2·fwupd가 메모리를 차지 | 예전 설치 잔재와 서버에 필요 없는 기본 서비스 | `pm2 kill`과 `pm2 unstartup systemd`를 **둘 다** 실행(kill만 하면 재부팅 때 되살아남), 나머지는 `systemctl disable --now` 또는 `mask`. **snapd는 유지**: SSM 에이전트가 snap이라 끄면 Session Manager가 끊김. 정리 후 재부팅해서 되살아나지 않는지 확인 |

## Meta (인스타그램 API)

| 증상 | 원인 | 해결 |
|---|---|---|
| 새 앱에서 "Instagram 로그인이 포함된 API 설정을 사용할 수 없습니다" | 새로 만든 앱은 Instagram Login 불가, Unified Login(Facebook Login for Business 구성)만 가능 | OAuth를 Unified Login 기준으로 재작성: `config_id` 로그인 URL, `graph.facebook.com` 토큰 교환, `/me/assigned_instagram_accounts`로 계정 조회 |
| 앱 역할에 "프로페셔널 계정"이 필요하다는데 개발자 계정으로 이미 있음 | 개발자 페이지에 로그인한 **Facebook 계정**과 테스트할 **인스타그램 프로페셔널 계정**은 별개 | 인스타 계정을 **Instagram 테스터**로 추가하고 **웹 브라우저**에서 초대 수락 |
| `live_comments` 웹훅이 안 옴 (일반 게시물 댓글 `comments`는 옴) | 개발 모드(Standard Access)에서는 `live_comments`만 제한되는 것으로 판단 | 웹훅 대신 `live_media` → 댓글 조회 → private reply 폴링으로 대체(폴러). 셀프서비스 전에는 Advanced Access 필요 |
| `live_media`가 라이브를 `FEED`로 표기, 종료된 라이브 댓글은 빈 응답 | 이 API의 표기가 문서 예시와 다름 | 방송 시작 6시간 이내의 최신 항목을 대상으로 하고 댓글이 비면 조회 간격을 늘림 |
| 웹훅 샘플 테스트는 성공하는데 실제 이벤트가 없음 | 샘플은 계정 구독과 무관하게 전송됨 | `GET /<IG_ID>/subscribed_apps`로 구독 확인, 일반 게시물 댓글로 수신 경로 따로 검증 |
| 토큰 생성 화면에 새 계정이 안 보임 | 비즈니스 포트폴리오에 계정이 연결돼 있어야 목록에 나옴 | 비즈니스 설정에서 인스타 계정을 포트폴리오에 추가 |
| 같은 댓글 작성자에게 private reply가 한 번만 감 | Meta 규칙(수신자당 1회, 라이브는 방송 중에만) | 시험은 한 번만 보내고, 재시도 로직을 넣지 않음 |
| 폴러 로그에 `API access blocked.`가 15초마다 계속 찍히고 라이브 감지가 멈춤(24일간 모르고 지나감) | Meta 개발자 계정에 "비정상적인 활동이 감지되었습니다. 계정 확인이 필요합니다" 상태가 걸려 API 접근이 차단됨. 12/2에 무엇이 트리거였는지는 Meta가 알려주지 않음 | 브라우저에서 developers.facebook.com에 **직접 접속**해 "계정 확인"을 완료하면 바로 풀림. 재발 대비로 폴러에 연속 실패 백오프(15초 → 최대 30분), 같은 에러 로그는 1시간에 한 번만, 30분 이상 실패가 이어지면 메일 알림을 추가(vintive-bot PR #13). 로그를 가끔 들여다보는 것에 의존하지 않는다 |

## Vercel

| 증상 | 원인 | 해결 |
|---|---|---|
| 푸시해도 프리뷰 배포가 안 생김 | 레포 이름 변경 뒤 Git 연결이 끊겨 있다가 재연결됨. 재연결 이전 푸시는 소급 배포되지 않음 | 새 커밋을 푸시해 배포 트리거. Overview는 Production만 보여주므로 **Deployments 탭**에서 확인 |
| 프리뷰 URL이 Meta에서 열리지 않음 | Vercel Authentication(Standard Protection)이 프리뷰에 로그인을 요구 | 시험 동안 해제. 운영용 웹훅은 프로덕션 도메인(보호 대상 아님)으로 |
| 환경변수를 추가했는데 반영 안 됨 | 환경변수는 **새로 만든 배포**에만 적용됨 | 해당 배포를 **Redeploy** (환경이 Preview인지 확인. Production 창이 뜨면 취소) |
| 환경변수 추가 창 입력칸이 빨갛게 표시 | 이미 있는 이름을 다시 추가 | 중복 키를 지우고 새 이름만 추가 |
| `NEXT_PUBLIC_...` 변수에 "Keep This Value Private" 경고 | 브라우저에 노출된다는 안내 | Supabase URL·anon 키는 원래 공개 값이라 무시하거나 Config 타입으로 변경 |
| 프로덕션에서 옛 오류(`META_INSTAGRAM_*` 없음) | 프로덕션 주소에서 시험함. 프로덕션은 `main`의 이전 코드 | 프리뷰 주소로 시험하고, 필요한 환경변수는 Production에도 따로 추가 |
| 프리뷰에서 구글 로그인하면 프로덕션으로 이동 | Supabase가 허용 목록에 없는 주소는 Site URL(프로덕션)로 보냄 | Supabase → Authentication → URL Configuration → Redirect URLs에 프리뷰 주소(`.../**`) 추가 |

## Supabase / DB

| 증상 | 원인 | 해결 |
|---|---|---|
| `column "instagram_user_id" of relation "profiles" does not exist` | 마이그레이션 003이 이 DB에 실행되지 않았음 | 003을 SQL Editor에서 실행. 새 환경에서는 `docs/migrations`를 번호 순서대로 확인 |
| `instagram_user_id`에 엉뚱한 숫자를 넣음 | 로그인 URL의 `client_id`(Meta 앱 ID)와 인스타 **계정 ID**를 혼동 | 계정 ID는 토큰 생성 화면의 계정 행 또는 `/me/assigned_instagram_accounts`로 확인 |
| SQL Editor가 `update` 후 "Success. No rows returned" | 정상. 몇 행이 바뀌었는지는 표시하지 않음 | 반드시 `select`로 다시 확인 |
| 재고 1인데 동시에 두 명이 낙찰될 수 있음 | 웹훅·폴러 처리는 병렬이라 "확인 후 insert"가 원자적이지 않음 | `award_winner` DB 함수(슬롯 행 잠금)와 `candidates.comment_id` 유니크(마이그레이션 005) |
| 한 인스타 계정이 두 빈티브 계정에 연동되어 같은 댓글에 답장이 두 번 나갈 수 있음 | `profiles.instagram_user_id`에 유니크 제약이 없고 OAuth 콜백에 중복 검사도 없었음. 폴러가 프로필 단위로 댓글을 읽음 | 마이그레이션 011(부분 유니크 인덱스, **적용 전 중복 조회 필수**) + 콜백에서 다른 계정 연동 여부를 먼저 확인해 거부. 검사와 저장 사이의 경합은 DB 오류 `23505`로 같은 안내 처리 |
| 비로그인으로 `profiles`·`orders` 조회 가능 | 결제 페이지가 anon 키로 직접 읽고 쓰느라 공개 정책이 열려 있었음 | 결제 페이지를 서버 API(`/api/pay/*`)로 이전, 마이그레이션 006으로 공개 정책 제거 후 소유자 기준 RLS. 비로그인 화면은 서버 API로 필요한 컬럼만 반환 |

## 코드 / 운영 습관

| 증상 | 원인 | 해결 |
|---|---|---|
| service role 키가 없으면 anon 키로 조용히 동작 | `KEY ?? ANON_KEY` 폴백 | 폴백 제거, 키가 없으면 오류 |
| 웹훅 검증 토큰을 다른 용도에 재사용하려 함 | verify token은 Meta 대시보드에 입력되는 값 | 용도별로 새 비밀 값을 만든다(`INGEST_SECRET` 등) |
| 공개 레포에 Supabase 프로젝트 주소가 로그로 올라감 | 문서에 식별자를 적음 | 이력을 다시 써서 제거(force push). 식별자·키는 문서에 쓰지 않고, 푸시 전 diff를 패턴 검사 |
| 시험 계정과 봇 감시 대상이 겹침 | 같은 프로필에 쿠키 세션과 OAuth 토큰이 함께 있음 | OAuth 토큰이 있는 프로필은 Playwright 봇 감시에서 제외 |
