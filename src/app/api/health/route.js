import { isDbConfigured } from "@/lib/mongodb";
import { authSecretStatus } from "@/lib/auth";
import { json } from "@/lib/api";

export const dynamic = "force-dynamic";

/** Configuration check. Reports only whether settings are present, never their values. */
export async function GET() {
  return json({ ok: true, online: isDbConfigured(), auth: authSecretStatus() });
}
