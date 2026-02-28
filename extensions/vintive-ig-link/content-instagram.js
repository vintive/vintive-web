/**
 * 인스타그램 페이지에서 현재 로그인한 username 추출
 */

const RESERVED_PATHS = new Set([
  "direct", "explore", "reels", "accounts", "p", "stories",
  "igtv", "tagged", "emails", "challenge", "legal", "about",
  "stories", "explore", "reel",
]);

function extractUsernameFromPath() {
  const path = window.location.pathname.replace(/^\/|\/$/g, "");
  const first = path.split("/")[0];
  if (first && !RESERVED_PATHS.has(first.toLowerCase()) && /^[a-zA-Z0-9._]+$/.test(first)) {
    return first;
  }
  return null;
}

function extractFromSharedData() {
  try {
    if (window._sharedData?.config?.viewer?.username) {
      return window._sharedData.config.viewer.username;
    }
  } catch (e) {}
  return null;
}

function extractFromScriptTags() {
  try {
    const scripts = document.querySelectorAll('script[type="application/json"]');
    for (const s of scripts) {
      const text = s.textContent;
      if (text && text.includes("viewer")) {
        // viewer 객체 내의 username만 매칭 (다른 게시물 username 제외)
        const match = text.match(/"viewer".*?"username"\s*:\s*"([^"]+)"/);
        if (match) return match[1];
      }
    }
  } catch (e) {}
  return null;
}

/**
 * 네비게이션 바에서만 프로필 링크 탐색 (피드/스토리 링크 제외)
 * 스토리 첫 번째 아이디(floral_girls 등)가 아닌, 로그인한 본인 계정만 추출
 */
function extractFromNavProfileLink() {
  try {
    const nav = document.querySelector('nav');
    if (!nav) return null;
    const links = nav.querySelectorAll('a[href^="/"]');
    for (const a of links) {
      const href = (a.getAttribute("href") || "").split("?")[0];
      const match = href.match(/^\/([a-zA-Z0-9._]+)\/?$/);
      if (match && !RESERVED_PATHS.has(match[1].toLowerCase())) {
        return match[1];
      }
    }
  } catch (e) {}
  return null;
}

function getUsername() {
  return (
    extractFromSharedData() ||
    extractUsernameFromPath() ||
    extractFromScriptTags() ||
    extractFromNavProfileLink()
  );
}

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (msg.type === "GET_INSTAGRAM_USERNAME") {
    sendResponse({ username: getUsername() });
  }
  return false;
});
