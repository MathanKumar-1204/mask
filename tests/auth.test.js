import { test } from "node:test";
import assert from "node:assert/strict";
import { hashPassword, verifyPassword, signToken, verifyToken, assertAuthConfigured, ServerConfigError } from "../src/lib/auth.js";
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

test("production without AUTH_SECRET fails with a config error before anything is signed", () => {
  const env = { ...process.env };
  try {
    process.env.NODE_ENV = "production";
    delete process.env.AUTH_SECRET;
    assert.throws(() => assertAuthConfigured(), ServerConfigError);
    assert.throws(() => signToken({ a: 1 }), ServerConfigError);
    process.env.AUTH_SECRET = "short";
    assert.throws(() => assertAuthConfigured(), ServerConfigError);
    process.env.AUTH_SECRET = "x".repeat(32);
    assert.doesNotThrow(() => assertAuthConfigured());
  } finally {
    process.env = env;
  }
});

test("secret tolerates surrounding whitespace/quotes and reports status", async () => {
  const { authSecretStatus } = await import("../src/lib/auth.js");
  const env = { ...process.env };
  try {
    delete process.env.NEXTAUTH_SECRET;
    delete process.env.AUTH_SECRET;
    assert.equal(authSecretStatus(), "missing");
    process.env.AUTH_SECRET = "abc";
    assert.equal(authSecretStatus(), "too_short");
    process.env.AUTH_SECRET = `  "${"y".repeat(40)}"\n`;
    assert.equal(authSecretStatus(), "ok");
  } finally {
    process.env = env;
  }
});
