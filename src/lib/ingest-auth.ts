import { timingSafeEqual } from "crypto";

/** ingest 계열 API 공통 인증: Authorization: Bearer <INGEST_SECRET> */
export function isIngestAuthorized(header: string | null) {
  const secret = process.env.INGEST_SECRET;
  if (!secret || !header?.startsWith("Bearer ")) return false;
  const received = Buffer.from(header.slice("Bearer ".length));
  const expected = Buffer.from(secret);
  return (
    received.length === expected.length && timingSafeEqual(received, expected)
  );
}
