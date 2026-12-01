# 인스타 연동 OAuth를 Unified Login 기준으로 재작성

## Context

새 Meta 앱은 Instagram Login(`instagram_business_*`, `api.instagram.com`)을 쓸 수 없고 Unified Login(Facebook Login for Business 구성, `config_id`)만 가능하다. 1단계 OAuth 코드는 이전 방식이라 새 앱에서 동작하지 않으므로 셀러가 사이트에서 "공식 API로 연동"을 누르면 토큰이 저장되도록 다시 만든다. 시험 중 DB에 직접 넣은 토큰(노출 가능성이 있었던 값)도 이 흐름으로 새로 발급해 교체한다.

## Checklist

- [ ] `instagram-oauth.ts`: Meta 앱 ID/시크릿/`config_id` 로드, 로그인 URL(`facebook.com/dialog/oauth?...&config_id=`) 생성, 코드→토큰 교환(`graph.facebook.com`), `/me/assigned_instagram_accounts` 조회
- [ ] `oauth/start`: 새 로그인 URL 반환
- [ ] `oauth/callback`: 토큰·인스타 계정 ID·사용자 이름 저장(만료 없는 토큰이면 만료일 null), 웹훅 구독 실패는 치명 오류로 취급하지 않음
- [ ] Vercel Preview에 `META_APP_ID`, `INSTAGRAM_CONFIG_ID` 추가 후 시험 계정으로 연동 시험
- [ ] 연동 전후 `profiles` 토큰 값이 바뀐 것 확인(값은 출력하지 않고 해시 앞부분만 비교)
- [ ] 옛 토큰(노출 가능성)이 무효인지 확인, 아니면 앱 접근 제거 후 재연동
- [ ] 테스트 프로필의 쿠키 세션(`instagram_session`) 정리

## Implementation Notes

- 개발 모드에서는 앱에 Instagram 테스터로 등록된 계정만 연동을 마칠 수 있다. 일반 셀러의 셀프서비스 연동은 Advanced Access(사업자 인증 + App Review) 이후.
- 토큰 교체는 OAuth 재작성과 함께 진행하기로 결정(2026-12-02). 연동 흐름에서 새 토큰이 만들어지므로 따로 수동 발급하지 않는다.
