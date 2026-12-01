// 테스트 러너 없이 실행하는 검증 스크립트: node scripts/verify-order-parser.mjs
// (Node 24+는 .ts를 직접 import 가능) 케이스는 vintive-bot의 tests/orderParser.test.ts와 동일.
import assert from "node:assert/strict";
import { findOrderedSlot } from "../src/lib/order-parser.ts";

const slots = [1, 2, 3, 10].map((n) => ({ id: n * 100, slot_number: n }));
const pick = (msg) => findOrderedSlot(msg, slots)?.slot_number ?? null;

const cases = [
  ["1번 저요", 1],
  ["저요 2", 2],
  ["10번 주세요", 10], // '10번'이 1번으로 오탐되지 않음
  ["21번이요", null], // 없는 번호가 1·2번으로 오탐되지 않음
  ["저요1.0", null], // 가격 표기는 슬롯 번호 아님
  ["3번", 3],
  ["너무 예뻐요", null],
  ["2번이랑 3번 중에 2번요", 2], // 먼저 나온 번호
];

for (const [msg, expected] of cases) {
  assert.equal(pick(msg), expected, `"${msg}" → ${pick(msg)} (기대: ${expected})`);
}
assert.equal(findOrderedSlot("1번", []), null);
console.log(`통과: ${cases.length + 1}건`);
