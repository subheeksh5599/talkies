"use client";

import { useSyncExternalStore } from "react";

let clock = 0;
const tick = (changed: () => void) => {
  clock = Date.now();
  const t = setInterval(() => { clock = Date.now(); changed(); }, 5000);
  return () => clearInterval(t);
};
/** The time, refreshed often enough that a question turns up when it is due. */
export const useNow = () => useSyncExternalStore(tick, () => clock, () => 0);
