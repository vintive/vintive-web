/**
 * Chrome cookies API 결과 → Playwright storageState 형식 변환
 * Playwright가 에러 없이 사용할 수 있도록 타입을 엄격히 맞춤
 */

/**
 * Chrome sameSite → Playwright sameSite
 * Chrome: "no_restriction" | "lax" | "strict" | "unspecified"
 * Playwright: "Strict" | "Lax" | "None"
 */
function normalizeSameSite(chromeSameSite) {
  if (chromeSameSite === "no_restriction" || chromeSameSite === "unspecified") {
    return "None";
  }
  if (chromeSameSite === "strict") {
    return "Strict";
  }
  if (chromeSameSite === "lax") {
    return "Lax";
  }
  return "Lax";
}

/**
 * Chrome Cookie → Playwright storageState cookie 형식
 * @param {chrome.cookies.Cookie} c - Chrome cookies API 결과
 * @returns {Object} Playwright 호환 cookie 객체
 */
function chromeCookieToPlaywright(c) {
  const expires =
    c.expirationDate != null && typeof c.expirationDate === "number"
      ? Math.floor(Number(c.expirationDate))
      : -1;

  return {
    name: String(c.name ?? ""),
    value: String(c.value ?? ""),
    domain: String(c.domain ?? ""),
    path: String(c.path ?? "/"),
    expires: expires,
    httpOnly: Boolean(c.httpOnly),
    secure: Boolean(c.secure),
    sameSite: normalizeSameSite(c.sameSite),
  };
}

/**
 * Chrome cookies 배열 → Playwright storageState 형식
 * @param {chrome.cookies.Cookie[]} chromeCookies - chrome.cookies.getAll() 결과
 * @returns {Object} Playwright storageState 형식 { cookies, origins }
 */
function toPlaywrightStorageState(chromeCookies) {
  const cookies = Array.isArray(chromeCookies)
    ? chromeCookies.map(chromeCookieToPlaywright)
    : [];

  return {
    cookies,
    origins: [
      {
        origin: "https://www.instagram.com",
        localStorage: [],
      },
      {
        origin: "https://instagram.com",
        localStorage: [],
      },
    ],
  };
}

// Service worker에서 importScripts로 로드 시 사용
if (typeof self !== "undefined") {
  self.VintiveStorageState = { toPlaywrightStorageState };
}
