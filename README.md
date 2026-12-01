# Vintive — 관리자 웹 (vintive_adminweb)

**인스타 라이브 셀러를 위한 주문 자동화 서비스 Vintive의 관리자 웹**입니다. 1인 기획·개발 · 2026.02 ~ 진행 중

> Vintive는 저장소 두 개로 나뉩니다. 서비스 소개와 문제 해결 기록은 **[vintive_saas](https://github.com/vintive/vintive_saas)** README에 정리했습니다.
> - **[vintive_saas](https://github.com/vintive/vintive_saas):** 라이브 방송을 감지하고 댓글에서 주문을 판별하는 봇
> - **vintive_adminweb (이 저장소):** 셀러용 관리자 웹, 결제 페이지, 인스타그램 계정 연동

![셀러 대시보드](docs/images/dash_c.png)

## 주요 기능

| 기능 | 설명 |
|---|---|
| 대시보드 | 방송 상품의 번호·사이즈·가격·상태 관리, 봇 켜기/끄기 |
| 주문 관리 | 당첨 주문을 배송 상태로 관리, 택배사 송장 업로드·엑셀 다운로드 |
| 가게 설정 · 계정 연동 | 인스타그램 공식 API(OAuth) 연동 권장, 크롬 확장 연동은 대체 수단 |
| 크롬 확장 | 웹에서 '연동하기'를 누른 뒤 1회용 토큰으로 인스타 계정 연결 |
| 결제 페이지 | 당첨 손님이 결제 링크로 들어오는 페이지 (현재 재정비 중) |

| 주문 관리 | 가게 설정 · 계정 연동 | 크롬 확장 |
|---|---|---|
| ![주문 관리](docs/images/orders_b.png) | ![가게 설정](docs/images/settings_c.png) | ![크롬 확장](docs/images/ext.png) |

## 문제 해결: 계정 연동 토큰 1회용 처리

- **AS-IS:** 크롬 확장에서 쓰는 계정 연동 토큰을 한 번 쓰고 나서도 다시 쓸 수 있었습니다.
- **TO-BE:** 토큰에 고유 ID(jti)를 넣어 DB에 저장하고, ID가 일치할 때만 갱신하는 조건부 UPDATE로 사용과 폐기를 한 쿼리에서 처리했습니다. 확인과 삭제를 두 쿼리로 나누면 같은 토큰으로 동시에 들어온 요청이 둘 다 통과할 수 있기 때문입니다. 재사용 시 **401** 응답을 확인했습니다. ([PR #3](https://github.com/vintive/vintive_adminweb/pull/3))

## Tech

Next.js · TypeScript · Supabase(PostgreSQL) · Tailwind CSS · jose(JWT) · Chrome Extension

## 실행

```bash
npm install
# .env.local에 Supabase·Meta 앱 설정값 입력
npm run dev   # http://localhost:3000
```

## 구조

```
src/app/
├─ page.tsx, admin/        # 셀러 대시보드·주문 관리·가게 설정
├─ login/                  # 로그인
├─ pay/[id]/, pay/success/ # 결제 페이지
└─ api/instagram/          # 계정 연동 (OAuth start·callback, 연동 토큰 발급·세션 저장)
extensions/vintive-ig-link/ # 인스타 계정 연동용 크롬 확장
docs/migrations/           # DB 마이그레이션 SQL
```
