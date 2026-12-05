/** Minimal event emitter used as the React <-> Phaser bridge (one per game instance). */
export function createEventBus() {
  const handlers = new Map();
  return {
    on(evt, fn) {
      if (!handlers.has(evt)) handlers.set(evt, new Set());
      handlers.get(evt).add(fn);
      return () => this.off(evt, fn);
    },
    off(evt, fn) {
      handlers.get(evt)?.delete(fn);
    },
    emit(evt, payload) {
      const set = handlers.get(evt);
      if (!set) return;
      for (const fn of [...set]) fn(payload);
    },
    clear() {
      handlers.clear();
    },
  };
}

/**
 * HUD store: Phaser writes, React reads via useSyncExternalStore.
 * Only notifies when a value actually changes, so React re-renders rarely.
 */
export function createHudStore(initial = {}) {
  let state = { ...initial };
  const listeners = new Set();
  return {
    get: () => state,
    set(patch) {
      let changed = false;
      for (const k in patch) {
        if (state[k] !== patch[k]) {
          changed = true;
          break;
        }
      }
      if (!changed) return;
      state = { ...state, ...patch };
      for (const l of listeners) l();
    },
    reset(next = {}) {
      state = { ...next };
      for (const l of listeners) l();
    },
    subscribe(l) {
      listeners.add(l);
      return () => listeners.delete(l);
    },
  };
}
