/** Small fetch wrapper: always resolves to { ok, status, data } and never throws. */
export async function api(path, { method = "GET", body } = {}) {
  try {
    const res = await fetch(path, {
      method,
      headers: body ? { "Content-Type": "application/json" } : undefined,
      body: body ? JSON.stringify(body) : undefined,
      credentials: "same-origin",
      cache: "no-store",
    });
    let data = null;
    try {
      data = await res.json();
    } catch {
      data = null;
    }
    return { ok: res.ok && data?.ok !== false, status: res.status, data, error: data?.error };
  } catch {
    return { ok: false, status: 0, data: null, error: "Network unavailable" };
  }
}
