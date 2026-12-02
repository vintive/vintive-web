> **보관 문서:** 쿠키·크롬 확장 방식의 인스타 연동 설명입니다. 이 방식은 공식 API(OAuth)와 폴러로 대체되어 코드에서 제거되었고, 제거 직전 코드는 태그 [`archive/cookie-link-extension`](https://github.com/vintive/vintive-web/tree/archive/cookie-link-extension)에서 볼 수 있습니다.

# 인스타그램 연동 설정

## 환경 변수 (adminweb)

`.env.local`에 다음을 추가하세요:

```env
# 인스타그램 연동용 JWT 서명 비밀키 (32자 이상 랜덤 문자열 권장)
INSTAGRAM_LINK_SECRET=your-random-secret-at-least-32-chars

# Supabase Service Role Key (save-session API에서 profiles 업데이트용)
# Supabase 대시보드 > Project Settings > API > service_role key
SUPABASE_SERVICE_ROLE_KEY=eyJ...
```

- `INSTAGRAM_LINK_SECRET`: `openssl rand -hex 32` 등으로 생성
- `SUPABASE_SERVICE_ROLE_KEY`: RLS를 우회하여 profiles 업데이트에 필요

---

## 사장님 사용 흐름 (권장: Chrome 확장 프로그램)

1. **Chrome 확장 프로그램** 설치 (Chrome Web Store 또는 개발자 제공 링크)
2. 관리자 웹에 로그인
3. **가게 설정** > **인스타그램 연동** 섹션
4. **인스타그램 ID** 입력 (예: `my_shop`) — 연동 시 자동 입력되므로 생략 가능
5. **연동하기** 버튼 클릭
6. **인스타그램**에 먼저 로그인 (instagram.com)
7. Chrome 툴바의 **Vintive 확장 프로그램 아이콘** 클릭
8. **인스타그램 연동하기** 버튼 클릭
9. 연동 완료!

### 다른 계정으로 연동하려면

- **인스타그램 탭**을 열고, 연동할 계정으로 로그인
- **인스타그램 탭을 활성화**한 상태에서 확장 프로그램 클릭 (현재 보고 있는 계정이 우선 적용됨)
- 또는 연동 후 관리자 웹에서 **인스타그램 ID**를 수동으로 입력

---

## 로컬에서 확장 프로그램 테스트

1. Chrome에서 `chrome://extensions/` 접속
2. **개발자 모드** 켜기
3. **압축해제된 확장 프로그램을 로드합니다** 클릭
4. `vintive_adminweb/extensions/vintive-ig-link` 폴더 선택

자세한 내용은 `extensions/vintive-ig-link/README.md` 참고.

---

## 대안: 터미널 스크립트 (vintive_Saas)

확장 프로그램을 사용할 수 없는 경우:

1. 관리자 웹에서 **연동하기** 클릭 후 표시된 명령어 복사
2. **vintive_Saas** 폴더에서 터미널 실행:

```bash
cd vintive_Saas
npx ts-node scripts/link-instagram.ts --token=<발급받은토큰> --api-url=https://your-adminweb.com
```

3. 브라우저가 열리면 인스타그램 로그인
4. 로그인 완료 시 자동으로 세션 저장

- 토큰 유효 시간: 10분
- Node.js, Playwright 필요 (`npm install` 완료 상태)
