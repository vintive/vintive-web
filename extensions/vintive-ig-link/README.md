# Vintive 인스타 연동 - Chrome 확장 프로그램

## 로컬에서 설치 및 테스트

### 1. 확장 프로그램 로드

1. Chrome 주소창에 `chrome://extensions/` 입력 후 접속
2. 우측 상단 **개발자 모드** 켜기
3. **압축해제된 확장 프로그램을 로드합니다** 클릭
4. `vintive_adminweb/extensions/vintive-ig-link` 폴더 선택
5. 확장 프로그램이 목록에 추가됨

### 2. 테스트 흐름

1. **adminweb** 실행: `cd vintive_adminweb && npm run dev`
2. 브라우저에서 `http://localhost:3000` 접속 후 로그인
3. **가게 설정** 탭 → **인스타그램 연동** 섹션
4. **연동하기** 버튼 클릭
5. "확장 프로그램 아이콘을 클릭하세요" 안내 확인
6. **인스타그램** (`instagram.com`)에 먼저 로그인
7. Chrome 툴바에서 **Vintive 확장 프로그램 아이콘** 클릭
8. **인스타그램 연동하기** 버튼 클릭
9. 연동 완료 확인

### 3. 아이콘 교체

`icons/` 폴더의 `icon16.png`, `icon48.png`, `icon128.png`를 원하는 이미지로 교체한 뒤, `chrome://extensions`에서 확장 프로그램 **새로고침** 버튼 클릭.

### 4. Chrome Web Store 배포 (추후)

1. `zip` 파일로 패키징 (manifest.json, popup, background, content, utils, icons 포함)
2. [Chrome Developer Dashboard](https://chrome.google.com/webstore/devconsole)에서 업로드
3. 심사 제출
