export function formatTime(ms) {
  if (ms === null || ms === undefined || !Number.isFinite(ms)) return "--:--";
  const total = Math.max(0, Math.floor(ms / 100));
  const m = Math.floor(total / 600);
  const s = Math.floor((total % 600) / 10);
  const t = total % 10;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}.${t}`;
}

export function formatNumber(n) {
  return new Intl.NumberFormat("en-US").format(n ?? 0);
}
