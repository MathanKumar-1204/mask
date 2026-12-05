import crypto from "node:crypto";
import { promisify } from "node:util";

const scrypt = promisify(crypto.scrypt);

export const SESSION_COOKIE = "tr_session";
export const GUEST_COOKIE = "tr_guest";
const SESSION_TTL_S = 60 * 60 * 24 * 30;
const DEV_SECRET = "temple-rush-dev-only-secret-change-me";

/** Thrown when the server is missing required configuration (reported as 503). */
export class ServerConfigError extends Error {
  constructor(message) {
    super(message);
    this.name = "ServerConfigError";
    this.status = 503;
  }
}

/** Read the signing secret, tolerating stray whitespace or quotes pasted into the dashboard. */
function readSecret() {
  const raw = process.env.AUTH_SECRET ?? process.env.NEXTAUTH_SECRET ?? "";
  return raw.trim().replace(/^(['"])(.*)$/, "$2");
}

/** "ok" | "missing" | "too_short": safe to report, never reveals the value. */
export function authSecretStatus() {
  const s = readSecret();
  if (!s) return "missing";
  return s.length >= 32 ? "ok" : "too_short";
}

function secret() {
  const s = readSecret();
  if (s.length >= 32) return s;
  if (process.env.NODE_ENV === "production") {
    throw new ServerConfigError(`AUTH_SECRET is ${authSecretStatus() === "missing" ? "not set" : "shorter than 32 characters"} in this deployment`);
  }
  return DEV_SECRET;
}

/** Fail fast before any database write if tokens cannot be signed. */
export function assertAuthConfigured() {
  secret();
}

/* ------------------------------------------------------------ passwords */

const SCRYPT = { N: 16384, r: 8, p: 1, keylen: 64 };

export async function hashPassword(password) {
  const salt = crypto.randomBytes(16);
  const key = await scrypt(password, salt, SCRYPT.keylen, { N: SCRYPT.N, r: SCRYPT.r, p: SCRYPT.p });
  return `scrypt$${SCRYPT.N}$${SCRYPT.r}$${SCRYPT.p}$${salt.toString("base64")}$${key.toString("base64")}`;
}

export async function verifyPassword(password, stored) {
  try {
    const [algo, N, r, p, saltB64, keyB64] = String(stored).split("$");
    if (algo !== "scrypt") return false;
    const expected = Buffer.from(keyB64, "base64");
    const key = await scrypt(password, Buffer.from(saltB64, "base64"), expected.length, { N: +N, r: +r, p: +p });
    return crypto.timingSafeEqual(key, expected);
  } catch {
    return false;
  }
}

/* ------------------------------------------------------- signed tokens */

const b64url = (buf) => Buffer.from(buf).toString("base64url");

export function signToken(payload) {
  const body = b64url(JSON.stringify(payload));
  const sig = crypto.createHmac("sha256", secret()).update(body).digest("base64url");
  return `${body}.${sig}`;
}

export function verifyToken(token) {
  if (typeof token !== "string" || token.length > 2048) return null;
  const [body, sig] = token.split(".");
  if (!body || !sig) return null;
  const expected = crypto.createHmac("sha256", secret()).update(body).digest("base64url");
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const payload = JSON.parse(Buffer.from(body, "base64url").toString("utf8"));
    if (payload.exp && Date.now() > payload.exp) return null;
    return payload;
  } catch {
    return null;
  }
}

/* -------------------------------------------------------------- cookies */

const cookieBase = () => ({
  httpOnly: true,
  sameSite: "lax",
  secure: process.env.NODE_ENV === "production",
  path: "/",
});

export function setSessionCookie(res, userId) {
  const token = signToken({ uid: String(userId), exp: Date.now() + SESSION_TTL_S * 1000 });
  res.cookies.set(SESSION_COOKIE, token, { ...cookieBase(), maxAge: SESSION_TTL_S });
}

export function clearSessionCookie(res) {
  res.cookies.set(SESSION_COOKIE, "", { ...cookieBase(), maxAge: 0 });
}

/** Returns the signed-in user id or null. */
export function getSessionUserId(request) {
  const token = request.cookies.get(SESSION_COOKIE)?.value;
  const payload = token ? verifyToken(token) : null;
  return payload?.uid || null;
}

/** Returns the signed guest id from the cookie, or null. */
export function getGuestId(request) {
  const token = request.cookies.get(GUEST_COOKIE)?.value;
  const payload = token ? verifyToken(token) : null;
  return payload?.gid || null;
}

/** Ensure a guest id exists; sets the cookie on `res` when it is new. */
export function ensureGuestId(request, res) {
  const existing = getGuestId(request);
  if (existing) return existing;
  const gid = crypto.randomUUID();
  res.cookies.set(GUEST_COOKIE, signToken({ gid }), { ...cookieBase(), maxAge: 60 * 60 * 24 * 365 });
  return gid;
}

export function clientIp(request) {
  const fwd = request.headers.get("x-forwarded-for");
  return (fwd ? fwd.split(",")[0] : request.headers.get("x-real-ip")) || "local";
}
