import { json } from "@/lib/api";
import { clearSessionCookie } from "@/lib/auth";

export async function POST() {
  const res = json({ ok: true });
  clearSessionCookie(res);
  return res;
}
