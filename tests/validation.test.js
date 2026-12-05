import { test } from "node:test";
import assert from "node:assert/strict";
import { validateRegister, validateLogin, validateRunStart, validateScoreSubmission, validateNickname } from "../src/lib/validation.js";

test("register validation", () => {
  assert.ok(validateRegister({ username: "Runner_1", email: "A@B.co", password: "longenough" }).ok);
  assert.equal(validateRegister({ username: "Runner_1", email: "A@B.co", password: "x" }).ok, false);
  assert.equal(validateRegister({ username: "a", email: "a@b.co", password: "longenough" }).ok, false);
  assert.equal(validateRegister({ username: "<script>", email: "a@b.co", password: "longenough" }).ok, false);
  assert.equal(validateRegister({ username: "runner", email: "nope", password: "longenough" }).ok, false);
  assert.equal(validateRegister(null).ok, false);
  assert.equal(validateRegister({ username: "runner", email: "a@b.co", password: "x".repeat(73) }).ok, false);
});

test("login and run start validation", () => {
  assert.ok(validateLogin({ identifier: "runner", password: "p" }).ok);
  // Operator objects are coerced to plain strings, so they can never reach a query as an object.
  const inj = validateLogin({ identifier: { $gt: "" }, password: "p" });
  assert.ok(!inj.ok || typeof inj.value.identifier === "string");
  assert.ok(validateRunStart({ mode: "endless" }).ok);
  assert.ok(validateRunStart({ mode: "classic", levelId: "1-1" }).ok);
  assert.equal(validateRunStart({ mode: "classic", levelId: "9-9" }).ok, false);
  assert.equal(validateRunStart({ mode: "hack" }).ok, false);
});

test("score submission shape validation", () => {
  const good = { token: "t", summary: { mode: "endless", coins: 1, orbs: 0, deaths: 1, timeMs: 1000, rows: 3 } };
  assert.ok(validateScoreSubmission(good).ok);
  assert.equal(validateScoreSubmission({ ...good, summary: { ...good.summary, coins: -1 } }).ok, false);
  assert.equal(validateScoreSubmission({ ...good, summary: { ...good.summary, coins: 1.5 } }).ok, false);
  assert.equal(validateScoreSubmission({ ...good, summary: { ...good.summary, timeMs: "1000" } }).ok, false);
  assert.equal(validateScoreSubmission({ summary: good.summary }).ok, false);
  assert.equal(validateScoreSubmission({ ...good, nickname: "bad name!" }).ok, false);
});

test("nickname", () => {
  assert.deepEqual(validateNickname(""), { ok: true, value: null });
  assert.ok(validateNickname("Tomb-Ace").ok);
  assert.equal(validateNickname("x").ok, false);
});
