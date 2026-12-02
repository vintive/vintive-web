# 브라우저가 토큰 컬럼을 읽지 못하게 profiles 컬럼 권한 제한

## Context

관리자 화면이 `profiles`를 `select *`로 읽어 암호화된 인스타 토큰까지 브라우저로 내려받고, 폼 저장도 프로필 전체를 다시 쓰고 있다. 토큰은 서버(OAuth 콜백, 폴러, 낙찰 처리)만 필요하므로, 로그인한 셀러(authenticated 역할)가 토큰·세션 컬럼을 읽거나 쓸 수 없게 DB 컬럼 권한을 제한하고 화면은 필요한 컬럼만 읽도록 바꾼다. 암호화(키가 서버 환경에 있음)와 별개로 방어를 한 겹 더 만든다.

## Checklist

- [x] 마이그레이션 `009`: 연동 여부를 알려 주는 파생 컬럼 `instagram_connected`(토큰이 있으면 true) 추가
- [x] 마이그레이션 `010`: 테이블 권한을 회수하고 읽기·수정 가능한 컬럼만 부여(토큰·세션·`ig_link_jti`는 service role만)
- [x] 관리자 화면: `select *` 대신 필요한 컬럼만 읽기(`src/lib/profile-columns.ts`), 연동 여부는 `instagram_connected`로 판단, 폼은 가게 설정 컬럼만 저장
- [x] 연동 해제를 서버 API(`POST /api/instagram/disconnect`, service role)로 이전(브라우저가 토큰 컬럼을 쓸 수 없으므로)
- [x] `009` 실행 → 프리뷰에서 관리자 화면 확인 → PR 병합·프로덕션 배포 → `010` 실행 → 권한 확인 쿼리와 화면 확인
- [x] 되돌리기 방법 준비(필요 없었음): `grant select, update on profiles to authenticated;`

## Implementation Notes

- 컬럼 권한은 테이블 전체 권한을 먼저 회수한 뒤 컬럼 목록으로 다시 부여해야 효과가 있다. 그래서 `profiles`에 새 컬럼을 추가하면 `010`의 GRANT SELECT 목록(과 `profile-columns.ts`)에도 추가해야 화면에서 읽힌다.
- 배포 순서가 중요하다: `009`(추가만 하는 안전한 변경) → 웹 배포 → `010`. `010`을 먼저 실행하면 옛 화면의 `select *`가 실패한다.
- 서비스 키를 쓰는 서버 코드(OAuth 콜백, 폴러, 낙찰·결제 API)는 영향이 없다.
- 2026-12-02 적용 결과: `has_column_privilege` 확인에서 `authenticated`는 토큰·세션·`ig_link_jti`를 읽을 수 없고 토큰은 수정할 수 없으며(모두 false), `shop_name`은 읽기·수정 가능(true). 프로덕션 관리자 화면 정상(열람·저장). 서비스 키 경로(폴러 복호화·상태 기록, 낙찰 처리 배치 API, 결제 API)는 영향 없고 비로그인 조회는 401.
