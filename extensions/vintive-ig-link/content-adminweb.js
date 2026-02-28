/**
 * Vintive adminweb 페이지용 Content Script
 * - DOM에서 연동 토큰 읽기
 * - popup에서 요청 시 토큰 반환
 * - save-session API 호출 (페이지 컨텍스트 → Vercel Protected deployment 통과)
 */

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === "GET_LINK_TOKEN") {
    const el = document.getElementById("vintive-ig-token");
    const token = el?.getAttribute("data-token") || el?.dataset?.token || "";
    const apiUrl = el?.getAttribute("data-api-url") || el?.dataset?.apiUrl || "";
    sendResponse({ token: token.trim(), apiUrl: apiUrl.trim() });
    return false;
  }
  if (message.type === "SAVE_SESSION") {
    const { token, session, instagramId } = message;
    const body = { token, session };
    if (instagramId) body.instagram_id = instagramId;
    fetch("/api/instagram/save-session", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      credentials: "include",
    })
      .then(async (res) => {
        const data = await res.json().catch(() => ({}));
        sendResponse({ ok: res.ok, data, status: res.status });
      })
      .catch((err) => {
        sendResponse({ ok: false, data: { error: err?.message || "요청 실패" }, status: 0 });
      });
    return true; // 비동기 응답
  }
  return false;
});
