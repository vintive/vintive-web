/**
 * Vintive 인스타 연동 - Background Service Worker
 * - instagram.com 쿠키 읽기
 * - storageState 형식 변환
 * - save-session API 호출
 */

importScripts("utils/storageState.js");

/**
 * instagram.com 쿠키 읽기
 * - domain 기반 조회(서브도메인 포함)를 우선 사용해 누락을 방지
 * - 각 조회를 개별 try/catch로 감싸 하나가 실패해도 전체가 중단되지 않도록 함
 */
async function getInstagramCookies() {
  const allCookies = [];

  // 1) domain 기반: instagram.com 및 모든 서브도메인 쿠키를 한 번에 (가장 확실)
  try {
    const byDomain = await chrome.cookies.getAll({ domain: "instagram.com" });
    allCookies.push(...byDomain);
  } catch (e) {
    console.warn("[getInstagramCookies] domain 조회 실패:", e);
  }

  // 2) url 기반 보강
  for (const url of ["https://www.instagram.com", "https://instagram.com"]) {
    try {
      const cookies = await chrome.cookies.getAll({ url });
      allCookies.push(...cookies);
    } catch (e) {
      console.warn(`[getInstagramCookies] url 조회 실패 (${url}):`, e);
    }
  }

  // 중복 제거 (name + domain + path 기준)
  const seen = new Set();
  return allCookies.filter((c) => {
    const key = `${c.name}:${c.domain}:${c.path}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

/**
 * 인스타그램 탭에서 username 추출
 * - 활성 탭을 먼저 확인 (다른 계정으로 연동 시 현재 보고 있는 계정 우선)
 */
async function getInstagramUsername() {
  // 1) 활성 탭이 인스타면 먼저 사용 (현재 로그인한 계정과 일치 가능성 높음)
  const [activeTab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (activeTab?.id && /instagram\.com/.test(activeTab.url || "")) {
    try {
      const res = await chrome.tabs.sendMessage(activeTab.id, { type: "GET_INSTAGRAM_USERNAME" });
      if (res?.username) return res.username;
    } catch (e) {}
  }
  // 2) 그 외 인스타 탭들에서 찾기
  const tabs = await chrome.tabs.query({ url: ["https://www.instagram.com/*", "https://instagram.com/*"] });
  for (const tab of tabs) {
    if (tab.id && tab.id !== activeTab?.id) {
      try {
        const res = await chrome.tabs.sendMessage(tab.id, { type: "GET_INSTAGRAM_USERNAME" });
        if (res?.username) return res.username;
      } catch (e) {}
    }
  }
  return null;
}

/** adminweb이 열려있는 탭 ID 찾기 (content script로 save-session 호출용) */
const ADMINWEB_URL_PATTERNS = [
  "https://vintive-adminweb.vercel.app/*",
  "https://*.vercel.app/*",
  "http://localhost:3000/*",
  "http://127.0.0.1:3000/*",
];

async function findAdminwebTabId(apiUrl) {
  // apiUrl과 동일 origin인 탭을 우선
  let preferredOrigin = "";
  try {
    preferredOrigin = new URL(apiUrl).origin;
  } catch (e) {}

  try {
    const tabs = await chrome.tabs.query({ url: ADMINWEB_URL_PATTERNS });
    if (tabs.length === 0) return null;
    if (preferredOrigin) {
      const match = tabs.find((t) => {
        try {
          return new URL(t.url).origin === preferredOrigin;
        } catch (e) {
          return false;
        }
      });
      if (match?.id) return match.id;
    }
    return tabs[0]?.id ?? null;
  } catch (e) {
    return null;
  }
}

/**
 * save-session API 호출
 */
async function sendSessionToApi(apiUrl, token, session, instagramId) {
  const saveUrl = `${apiUrl.replace(/\/$/, "")}/api/instagram/save-session`;
  const body = { token, session };
  if (instagramId) body.instagram_id = instagramId;
  const res = await fetch(saveUrl, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  return { ok: res.ok, data, status: res.status };
}

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === "LINK_INSTAGRAM") {
    handleLinkInstagram(message.token, message.apiUrl, message.tabId)
      .then(sendResponse)
      .catch((err) => sendResponse({ success: false, error: err.message }));
    return true; // 비동기 응답
  }
});

async function handleLinkInstagram(token, apiUrl, tabId) {
  if (!token || !apiUrl) {
    return { success: false, error: "토큰과 API URL이 필요합니다." };
  }

  const cookies = await getInstagramCookies();

  const hasSession = cookies.some(
    (c) => c.name === "sessionid" || c.name === "ds_user_id"
  );

  if (!hasSession) {
    return {
      success: false,
      error:
        `인스타그램 로그인 세션을 찾을 수 없습니다 (쿠키 ${cookies.length}개 발견). ` +
        "instagram.com에 먼저 로그인한 뒤 다시 시도해주세요.",
    };
  }

  const session = self.VintiveStorageState.toPlaywrightStorageState(cookies);
  const instagramId = await getInstagramUsername();

  let ok, data, status;

  // content script(adminweb 페이지 컨텍스트)로 호출하면 Vercel 배포 보호를 통과.
  // 전달받은 tabId가 adminweb이 아닐 수 있으므로, adminweb 탭을 찾아 우선 사용.
  const saveTabId = (await findAdminwebTabId(apiUrl)) ?? tabId;

  if (saveTabId) {
    try {
      const res = await chrome.tabs.sendMessage(saveTabId, {
        type: "SAVE_SESSION",
        token,
        session,
        instagramId,
      });
      ok = res?.ok;
      data = res?.data;
      status = res?.status ?? 0;
    } catch (e) {
      // content script 없음(다른 탭) → 직접 fetch로 폴백
      const result = await sendSessionToApi(apiUrl, token, session, instagramId);
      ok = result.ok;
      data = result.data;
      status = result.status;
    }
  } else {
    const result = await sendSessionToApi(apiUrl, token, session, instagramId);
    ok = result.ok;
    data = result.data;
    status = result.status;
  }

  if (!ok) {
    const err =
      typeof data?.error === "string"
        ? data.error
        : data?.error?.message || `서버 오류 (${status})`;
    return { success: false, error: err };
  }

  return {
    success: true,
    message: data?.message || "연동 완료",
    needsManualId: !instagramId, // username 못 가져옴 → 수동 입력 필요
  };
}
