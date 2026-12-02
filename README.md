# Vintive — 관리자 웹 (vintive-web)

**인스타 라이브 셀러를 위한 주문 자동화 서비스 Vintive의 관리자 웹**입니다. 1인 기획·개발 · 2026.02 ~ 진행 중

> Vintive는 저장소 두 개로 나뉩니다.
> - **[vintive-bot](https://github.com/vintive/vintive-bot):** 라이브 방송을 감지하고 댓글에서 주문을 판별하는 폴러(공식 API)와 이전 방식의 봇 코드
> - **vintive-web (이 저장소):** 셀러용 관리자 웹, 결제 페이지, 인스타그램 계정 연동(OAuth), 주문 처리 API

![셀러 대시보드](docs/images/dash_c.png)

## 어떻게 동작하나

1. 셀러가 관리자 웹에서 인스타그램 프로페셔널 계정을 **OAuth로 연동**합니다. (Meta의 Unified Login)
2. 셀러가 라이브를 켜면 **폴러**가 방송을 감지하고 댓글("4번" 등)을 읽어 이 저장소의 `/api/instagram/ingest`로 전달합니다.
3. 서버가 댓글에서 주문을 판별해 **낙찰자를 확정**하고(DB 함수 `award_winner`로 재고 초과·중복 방지), 구매자에게 **결제 링크를 DM(private reply)** 으로 보냅니다.
4. 구매자는 결제 페이지에서 배송 정보를 입력하고, 셀러는 관리자 웹에서 주문을 배송 상태로 관리합니다.

## 주요 기능

| 기능 | 설명 |
|---|---|
| 대시보드 | 방송 상품의 번호·사이즈·가격·상태 관리 |
| 주문 관리 | 당첨 주문을 배송 상태로 관리, 택배사 송장 업로드·엑셀 다운로드 |
| 가게 설정 · 계정 연동 | 인스타그램 공식 API(OAuth) 연동·해제, 입금 계좌 설정 |
| 방송 감시 시간대 | 요일별 방송 시간대 설정, "지금 방송 시작", 감시 상태(모드·마지막 감지·하트비트) 표시 |
| 결제 페이지 | 당첨 손님이 결제 링크로 들어와 배송 정보를 입력하는 페이지(서버 API로 처리) |
| 법적 페이지 | 개인정보처리방침, 이용약관, 데이터 삭제 안내 |

| 주문 관리 | 가게 설정 · 계정 연동 |
|---|---|
| ![주문 관리](docs/images/orders_b.png) | ![가게 설정](docs/images/settings_c.png) |

## 구조를 바꾼 이야기: 스크래핑에서 공식 API로

처음에는 셀러의 인스타 로그인 쿠키를 크롬 확장으로 받아 서버의 브라우저(Playwright)로 방송을 감시하고 DM을 보냈습니다. 동작은 했지만 계정 차단 위험, 인스타 화면이 바뀌면 깨지는 취약함, 쿠키 보관 부담이 있어 **인스타그램 공식 API로 전환**했습니다.

| | 이전 방식 | 현재 방식 |
|---|---|---|
| 계정 연동 | 크롬 확장 + 1회용 토큰으로 쿠키 저장 | OAuth(Unified Login)로 토큰 발급, 연동 해제 지원 |
| 라이브 감지·댓글 수집 | 서버의 브라우저가 화면을 읽음 | 폴러가 공식 API로 조회 (방송 시간대에 맞춰 조회 간격 조절) |
| DM 발송 | 브라우저로 DM 화면 조작 | private reply API |
| 서버 부담 | 브라우저 상주(실사용 약 480MB, 메모리 상한 1.5GB, 이미지 2.3GB) | Node 프로세스(약 23MB), 이미지 225MB |

이전 방식의 코드(크롬 확장과 연동 API)는 삭제했지만, 제거 직전 상태를 태그 **[`archive/cookie-link-extension`](https://github.com/vintive/vintive-web/tree/archive/cookie-link-extension)** 으로 보관했습니다.

## 문제 해결 기록

문제와 해결은 `docs/TROUBLESHOOTING.md`(증상 → 원인 → 해결)에, 큰 결정은 `records/log.md`에 정리합니다. 대표 사례입니다.

- **계정 연동 토큰 1회용 처리** (이전 방식, [PR #3](https://github.com/vintive/vintive-web/pull/3)): 한 번 쓴 토큰을 다시 쓸 수 있던 문제를, 토큰에 고유 ID(jti)를 넣고 ID가 일치할 때만 갱신하는 조건부 UPDATE로 사용과 폐기를 한 쿼리에서 처리해 고쳤습니다. 확인과 삭제를 두 쿼리로 나누면 같은 토큰으로 동시에 들어온 요청이 둘 다 통과할 수 있기 때문입니다.
- **공개 DB 정책 정리와 결제 페이지 서버 API 이전:** 비로그인 결제 페이지가 DB를 직접 읽고 쓰느라 열려 있던 정책을 서버 API로 옮기고 소유자 기준 RLS로 바꿨습니다. 가격은 서버가 슬롯에서 읽고, 슬롯을 조건부 UPDATE로 먼저 선점해 중복 주문을 막습니다.
- **낙찰의 동시성·중복 처리:** 서버리스는 병렬 실행되고 웹훅·조회는 재전송될 수 있어, 낙찰 판정을 슬롯 행 잠금과 댓글 ID 유니크 제약으로 DB에서 원자적으로 처리했습니다.
- **개발 모드에서 라이브 댓글 웹훅이 오지 않는 문제:** 웹훅 대신 라이브 조회와 댓글 조회, private reply로 대체하고, 개발 모드에서 세 단계가 모두 동작함을 시험으로 확인했습니다.

## Tech

Next.js · TypeScript · Supabase(PostgreSQL, RLS) · Tailwind CSS · jose(JWT) · Meta Instagram API(Unified Login) · Vercel · AWS EC2 · Docker

## 실행

```bash
npm install
# .env.local에 Supabase·Meta 앱 설정값 입력
npm run dev   # http://localhost:3000
```

## 구조

```
src/app/
├─ page.tsx, admin/        # 셀러 대시보드·주문 관리·가게 설정·방송 감시 시간대
├─ login/                  # 로그인
├─ pay/[id]/, pay/success/ # 결제 페이지
├─ privacy/, terms/, data-deletion/  # 법적 페이지
└─ api/
   ├─ instagram/           # OAuth 시작·콜백, 라이브 댓글 수신(ingest·webhook)
   └─ pay/[key]/           # 결제 페이지용 상품 조회·주문 생성
src/lib/                   # 낙찰·주문 처리, Graph API 호출, 서버용 Supabase 클라이언트
docs/migrations/           # DB 마이그레이션 SQL
docs/archive/              # 더 이상 쓰지 않는 방식의 보관 문서
```
