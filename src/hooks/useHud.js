"use client";

import { useSyncExternalStore } from "react";

const EMPTY = {};
const noop = () => () => {};

/** Subscribe to the Phaser HUD store without re-rendering the canvas host. */
export function useHud(store) {
  return useSyncExternalStore(store ? store.subscribe : noop, store ? store.get : () => EMPTY, () => EMPTY);
}
