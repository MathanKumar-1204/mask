/**
 * Request validation without extra dependencies. Every validator returns
 * { ok: true, value } with a sanitized copy, or { ok: false, error }.
 */
import { LEVEL_ORDER } from "../game/levels/index.js";
import { MASK_BY_ID } from "../game/config/masks.js";

const USERNAME_RE = /^[A-Za-z0-9_]{3,16}$/;
const EMAIL_RE = /^[^\s@]{1,64}@[^\s@]{1,190}\.[^\s@]{2,24}$/;
const NICK_RE = /^[A-Za-z0-9_-]{3,16}$/;

const fail = (error) => ({ ok: false, error });
const isObj = (v) => v && typeof v === "object" && !Array.isArray(v);
const isInt = (v, min, max) => Number.isInteger(v) && v >= min && v <= max;

export function validateRegister(body) {
  if (!isObj(body)) return fail("Invalid request body");
  const username = String(body.username ?? "").trim();
  const email = String(body.email ?? "").trim().toLowerCase();
  const password = String(body.password ?? "");
  if (!USERNAME_RE.test(username)) return fail("Username must be 3-16 letters, numbers or underscores");
  if (!EMAIL_RE.test(email)) return fail("Please enter a valid email address");
  if (password.length < 8 || password.length > 72) return fail("Password must be 8-72 characters");
  return { ok: true, value: { username, email, password } };
}

export function validateLogin(body) {
  if (!isObj(body)) return fail("Invalid request body");
  const identifier = String(body.identifier ?? "").trim();
  const password = String(body.password ?? "");
  if (identifier.length < 3 || identifier.length > 254) return fail("Enter your username or email");
  if (!password || password.length > 72) return fail("Enter your password");
  return { ok: true, value: { identifier, password } };
}

export function validateRunStart(body) {
  if (!isObj(body)) return fail("Invalid request body");
  const mode = body.mode;
  if (mode !== "classic" && mode !== "endless") return fail("Unknown game mode");
  if (mode === "classic" && !LEVEL_ORDER.includes(body.levelId)) return fail("Unknown level");
  return { ok: true, value: { mode, levelId: mode === "classic" ? body.levelId : null } };
}

export function validateNickname(nick) {
  if (nick === undefined || nick === null || nick === "") return { ok: true, value: null };
  const n = String(nick).trim();
  if (!NICK_RE.test(n)) return fail("Nickname must be 3-16 letters, numbers, - or _");
  return { ok: true, value: n };
}

/** Shape-check a run summary; plausibility is checked in scoreVerification. */
export function validateScoreSubmission(body) {
  if (!isObj(body)) return fail("Invalid request body");
  if (typeof body.token !== "string") return fail("Missing run token");
  const s = body.summary;
  if (!isObj(s)) return fail("Missing run summary");
  if (s.mode !== "classic" && s.mode !== "endless") return fail("Unknown game mode");
  const v = {
    mode: s.mode,
    levelId: s.mode === "classic" ? String(s.levelId ?? "") : null,
    completed: s.mode === "classic" ? s.completed === true : false,
    coins: s.coins,
    orbs: s.orbs,
    secrets: s.mode === "classic" ? s.secrets ?? 0 : 0,
    deaths: s.deaths ?? 0,
    timeMs: s.timeMs,
    rows: s.mode === "endless" ? s.rows : 0,
  };
  if (!isInt(v.coins, 0, 100000)) return fail("Invalid coins");
  if (!isInt(v.orbs, 0, 10000)) return fail("Invalid orbs");
  if (!isInt(v.secrets, 0, 100)) return fail("Invalid secrets");
  if (!isInt(v.deaths, 0, 1000)) return fail("Invalid deaths");
  if (!isInt(v.timeMs, 0, 3 * 60 * 60 * 1000)) return fail("Invalid time");
  if (!isInt(v.rows, 0, 1000000)) return fail("Invalid distance");
  const nick = validateNickname(body.nickname);
  if (!nick.ok) return nick;
  return { ok: true, value: { token: body.token, summary: v, nickname: nick.value } };
}

export function validateMaskAction(body) {
  if (!isObj(body)) return fail("Invalid request body");
  if (body.action !== "buy" && body.action !== "equip") return fail("Unknown action");
  if (!MASK_BY_ID[body.maskId]) return fail("Unknown mask");
  return { ok: true, value: { action: body.action, maskId: body.maskId } };
}

export async function readJson(request, maxBytes = 16 * 1024) {
  const text = await request.text();
  if (text.length > maxBytes) throw Object.assign(new Error("Request too large"), { status: 413 });
  try {
    return text ? JSON.parse(text) : {};
  } catch {
    throw Object.assign(new Error("Malformed JSON"), { status: 400 });
  }
}
