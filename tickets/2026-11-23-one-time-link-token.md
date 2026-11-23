# 인스타 연동 토큰을 실제 일회성으로

## Context
`link-token`이 발급하는 연동 토큰은 10분 만료만 있고 사용 여부를 기록하지 않아, 만료 전에는 같은 토큰으로 `save-session`을 몇 번이든 호출해 세션을 덮어쓸 수 있다.
토큰이 유출되면 10분 동안 남의 프로필에 임의 세션을 저장할 수 있으므로, 한 번 쓰면 폐기되도록 바꾼다.

## Checklist
- [x] 발급 시 토큰마다 고유 ID(jti)를 넣고 profiles.ig_link_jti에 저장 (새로 발급하면 이전 토큰은 자동 무효)
- [x] save-session에서 jti가 저장된 값과 같을 때만 저장하고, 같은 UPDATE에서 jti를 비워 재사용 차단 (조건부 UPDATE로 동시 요청도 한 번만 통과)
- [x] 이미 쓴 토큰은 401과 재발급 안내 메시지
- [x] profiles.ig_link_jti 컬럼 추가 SQL 작성
- [x] 타입체크·린트 통과

## Implementation Notes
- 린트: 두 라우트 파일의 `catch (e: any)` 2건(no-explicit-any)은 main에도 있던 기존 에러라 이번 범위에서 제외.
- 실제 DB 동작(1회차 200, 2회차 401)은 004 마이그레이션 적용 후 로컬에서 확인 필요. 이 작업 환경에는 Supabase 접근이 없음.
