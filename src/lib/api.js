import { NextResponse } from "next/server";
import { DbUnavailableError } from "./mongodb.js";
import { ServerConfigError } from "./auth.js";

export function json(data, init = {}) {
  return NextResponse.json(data, { ...init, headers: { "Cache-Control": "no-store", ...(init.headers || {}) } });
}

export function error(message, status = 400, extra = {}) {
  return json({ ok: false, error: message, ...extra }, { status });
}

/** Wrap a route handler with uniform error handling (never leaks internals). */
export function handler(fn) {
  return async (request, ctx) => {
    try {
      return await fn(request, ctx);
    } catch (err) {
      if (err instanceof DbUnavailableError) return error("Online features are unavailable right now", 503, { offline: true });
      if (err instanceof ServerConfigError) {
        console.error("[api] server misconfigured:", err.message);
        return error("Accounts are not configured on this server yet", 503, { offline: true });
      }
      if (err?.status && err.status < 500) return error(err.message, err.status);
      console.error("[api]", err);
      return error("Something went wrong", 500);
    }
  };
}
