import { applyRun, createEmptyProgress, normalizeProgress, purchaseMask, equipMask } from "./progression.js";

const PROGRESS_KEY = "tr_progress_v1";
const NICK_KEY = "tr_nickname_v1";

const hasStorage = () => typeof window !== "undefined" && !!window.localStorage;

/**
 * Guest save system (localStorage). Accounts are persisted server-side; this
 * local copy is only authoritative for guests playing without an account.
 */
export const SaveManager = {
  load() {
    if (!hasStorage()) return createEmptyProgress();
    try {
      return normalizeProgress(JSON.parse(window.localStorage.getItem(PROGRESS_KEY) || "null"));
    } catch {
      return createEmptyProgress();
    }
  },

  save(progress) {
    if (!hasStorage()) return;
    try {
      window.localStorage.setItem(PROGRESS_KEY, JSON.stringify(progress));
    } catch {
      /* quota / private mode */
    }
  },

  applyRun(run) {
    const result = applyRun(this.load(), run, { now: new Date() });
    this.save(result.progress);
    return result;
  },

  buyMask(maskId) {
    const r = purchaseMask(this.load(), maskId);
    if (r.ok) this.save(r.progress);
    return r;
  },

  equipMask(maskId) {
    const r = equipMask(this.load(), maskId);
    if (r.ok) this.save(r.progress);
    return r;
  },

  reset() {
    this.save(createEmptyProgress());
  },

  getNickname() {
    return hasStorage() ? window.localStorage.getItem(NICK_KEY) || "" : "";
  },

  setNickname(nick) {
    if (hasStorage()) window.localStorage.setItem(NICK_KEY, nick);
  },
};
