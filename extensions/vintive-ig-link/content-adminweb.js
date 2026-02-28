/**
 * Vintive adminweb 페이지용 Content Script
 * - DOM에서 연동 토큰 읽기
 * - popup에서 요청 시 토큰 반환
 */

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === "GET_LINK_TOKEN") {
    const el = document.getElementById("vintive-ig-token");
    const token = el?.getAttribute("data-token") || el?.dataset?.token || "";
    const apiUrl = el?.getAttribute("data-api-url") || el?.dataset?.apiUrl || "";
    sendResponse({ token: token.trim(), apiUrl: apiUrl.trim() });
  }
  return false;
});
