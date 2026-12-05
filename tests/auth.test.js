import { test } from "node:test";
import assert from "node:assert/strict";
import { hashPassword, verifyPassword, signToken, verifyToken } from "../src/lib/auth.js";
import { rateLimit } from "../src/lib/rateLimit.js";

test("password hashing is salted and verifiable", async () => {
  const a = await hashPassword("correct horse battery");
  const b = await hashPassword("correct horse battery");
  assert.notEqual(a, b, "unique salt per hash");
  assert.ok(!a.includes("correct horse"));
  assert.equal(await verifyPassword("correct horse battery", a), true);
  assert.equal(await verifyPassword("wrong password", a), false);
  assert.equal(await verifyPassword("x", "garbage"), false);
});

test("signed tokens verify and detect tampering", () => {
  const t = signToken({ uid: "abc", exp: Date.now() + 60_000 });
  assert.equal(verifyToken(t).uid, "abc");
  const [body, sig] = t.split(".");
  const forged = Buffer.from(JSON.stringify({ uid: "admin", exp: Date.now() + 60_000 })).toString("base64url");
  assert.equal(verifyToken(`${forged}.${sig}`), null);
  assert.equal(verifyToken(`${body}.AAAA`), null);
  assert.equal(verifyToken("nonsense"), null);
  assert.equal(verifyToken(null), null);
});

test("expired tokens are rejected", () => {
  const t = signToken({ uid: "abc", exp: Date.now() - 1 });
  assert.equal(verifyToken(t), null);
});

test("rate limiter blocks after the limit", () => {
  const key = `test:${Math.random()}`;
  for (let i = 0; i < 3; i++) assert.ok(rateLimit(key, { limit: 3, windowMs: 60_000 }).ok);
  const r = rateLimit(key, { limit: 3, windowMs: 60_000 });
  assert.equal(r.ok, false);
  assert.ok(r.retryAfter > 0);
});
