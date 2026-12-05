import { isDbConfigured } from "@/lib/mongodb";
import { json } from "@/lib/api";

export async function GET() {
  return json({ ok: true, online: isDbConfigured() });
}
