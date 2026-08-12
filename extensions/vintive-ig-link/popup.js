/**
 * Vintive 인스타 연동 - Popup UI 로직
 */

const statusEl = document.getElementById("status");
const btnConnect = document.getElementById("btnConnect");

const STATUS = {
  IDLE: "idle",
  LOADING: "loading",
  SUCCESS: "success",
  ERROR: "error",
  NO_TOKEN: "no_token",
};

function setStatus(type, text) {
  statusEl.className = "status-box";
  statusEl.innerHTML = text;

  switch (type) {
    case STATUS.LOADING:
      statusEl.classList.add("status-loading");
      break;
    case STATUS.SUCCESS:
      statusEl.classList.add("status-success");
      break;
    case STATUS.ERROR:
      statusEl.classList.add("status-error");
      break;
    case STATUS.NO_TOKEN:
      statusEl.classList.add("status-warning");
      break;
    default:
      statusEl.classList.add("status-idle");
  }
}

const ADMINWEB_URL_PATTERNS = [
  "https://vintive-adminweb.vercel.app/*",
  "https://*.vercel.app/*",
  "http://localhost:3000/*",
  "http://127.0.0.1:3000/*",
];

async function readTokenFromTab(tabId) {
  try {
    const res = await chrome.tabs.sendMessage(tabId, { type: "GET_LINK_TOKEN" });
    if (res?.token) {
      return { token: res.token, apiUrl: res.apiUrl || "", tabId };
    }
  } catch {}
  return null;
}

/**
 * adminweb 페이지에서 연동 토큰 읽기
 * - 활성 탭 우선, 없으면 열려있는 모든 adminweb 탭을 탐색
 *   → 인스타그램 탭을 활성화한 채 아이콘을 눌러도 동작
 */
async function getTokenFromAdminweb() {
  const [activeTab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (activeTab?.id) {
    const r = await readTokenFromTab(activeTab.id);
    if (r) return r;
  }

  try {
    const tabs = await chrome.tabs.query({ url: ADMINWEB_URL_PATTERNS });
    for (const tab of tabs) {
      if (tab.id && tab.id !== activeTab?.id) {
        const r = await readTokenFromTab(tab.id);
        if (r) return r;
      }
    }
  } catch {}

  return { token: "", apiUrl: "", tabId: null };
}

async function doLink() {
  btnConnect.disabled = true;
  setStatus(
    STATUS.LOADING,
    '<span class="spinner"></span>연동 중...'
  );

  const { token, apiUrl, tabId } = await getTokenFromAdminweb();

  if (!token) {
    setStatus(
      STATUS.NO_TOKEN,
      '<span class="icon-warning">⚠️</span><br>관리자 웹에서 먼저<br>"연동하기"를 눌러주세요.<br><br>그 다음 이 아이콘을 클릭하세요.'
    );
    btnConnect.disabled = false;
    return;
  }

  // apiUrl이 없으면 현재 탭의 origin 사용 (adminweb과 동일 도메인)
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  const baseUrl = apiUrl || (tab?.url ? new URL(tab.url).origin : "http://localhost:3000");

  try {
    const res = await chrome.runtime.sendMessage({
      type: "LINK_INSTAGRAM",
      token,
      apiUrl: baseUrl,
      tabId,
    });

    if (res?.success) {
      const msg = res?.needsManualId
        ? '<span class="icon-success">✅</span><br>연동 완료!<br><br>인스타그램 ID를 자동으로 가져오지 못했습니다.<br>관리자 웹에서 <strong>인스타그램 ID</strong>를 수동으로 입력해 주세요.'
        : '<span class="icon-success">✅</span><br>연동 완료!<br><br>관리자 웹에서 확인하세요.';
      setStatus(STATUS.SUCCESS, msg);
    } else {
      const errMsg =
        typeof res?.error === "string"
          ? res.error
          : res?.error?.message || JSON.stringify(res?.error || "연동 실패");
      setStatus(STATUS.ERROR, `<span class="icon-error">❌</span><br>${errMsg}`);
    }
  } catch (err) {
    const errMsg =
      err?.message || (typeof err === "object" ? JSON.stringify(err) : "오류 발생");
    setStatus(STATUS.ERROR, `<span class="icon-error">❌</span><br>${errMsg}`);
  }

  btnConnect.disabled = false;
}

async function init() {
  const { token } = await getTokenFromAdminweb();

  if (token) {
    btnConnect.disabled = false;
    btnConnect.textContent = "인스타그램 연동하기";
    setStatus(
      STATUS.IDLE,
      "토큰이 확인되었습니다.<br>아래 버튼을 눌러 연동하세요."
    );
  } else {
    btnConnect.disabled = true;
    btnConnect.textContent = "연동하기 (먼저 웹에서 클릭)";
    setStatus(
      STATUS.IDLE,
      "관리자 웹에서 '연동하기'를 누른 뒤<br>이 아이콘을 클릭하세요"
    );
  }
}

btnConnect.addEventListener("click", doLink);
init();
