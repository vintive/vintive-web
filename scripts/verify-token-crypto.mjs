// 테스트 러너 없이 실행하는 검증 스크립트: node scripts/verify-token-crypto.mjs
import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { decryptToken, encryptToken, isEncryptedToken } from "../src/lib/token-crypto.ts";

process.env.TOKEN_ENCRYPTION_KEY = randomBytes(32).toString("base64");

const token = "EAAB-test-token-" + "x".repeat(300);
const enc = encryptToken(token, "17841400000000000");

assert.ok(isEncryptedToken(enc) && enc.startsWith("enc:v1:"));
assert.ok(!enc.includes("EAAB-test-token"), "암호문에 평문이 보이면 안 됨");
assert.equal(decryptToken(enc, "17841400000000000"), token, "왕복");
assert.notEqual(encryptToken(token, "a"), encryptToken(token, "a"), "같은 입력도 매번 다른 암호문(iv)");

// 다른 계정 ID(AAD)로는 복호화 실패 — 행 바꿔치기 방지
assert.throws(() => decryptToken(enc, "17841499999999999"));

// 암호문 변조 감지
const parts = enc.split(":");
const bytes = Buffer.from(parts[4], "base64");
bytes[0] ^= 1;
parts[4] = bytes.toString("base64");
assert.throws(() => decryptToken(parts.join(":"), "17841400000000000"));

// 접두사 없는 값은 평문(전환 기간)으로 그대로
assert.equal(decryptToken("plain-legacy-token", "x"), "plain-legacy-token");

// 키 누락·길이 오류는 오류를 낸다(평문 폴백 금지)
const good = process.env.TOKEN_ENCRYPTION_KEY;
delete process.env.TOKEN_ENCRYPTION_KEY;
assert.throws(() => encryptToken("t", "x"), /TOKEN_ENCRYPTION_KEY/);
process.env.TOKEN_ENCRYPTION_KEY = Buffer.from("short").toString("base64");
assert.throws(() => encryptToken("t", "x"), /32바이트/);
process.env.TOKEN_ENCRYPTION_KEY = good;

console.log("통과: 토큰 암호화 검증 9건");
