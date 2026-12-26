"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { resolveTheme } from "@/lib/storage";
import {
  getClientState,
  getHydratedSnapshot,
  getServerHydratedSnapshot,
  getServerState,
  resetStore,
  subscribeStore,
  writeState,
} from "@/lib/store";
import type { AppState } from "@/lib/types";

interface PhiliaContextValue {
  ready: boolean;
  state: AppState;
  theme: "light" | "dark";
  setState: (updater: (prev: AppState) => AppState) => void;
  patch: (partial: Partial<AppState>) => void;
  reset: () => void;
}

const PhiliaContext = createContext<PhiliaContextValue | null>(null);

function subscribeTheme(listener: () => void) {
  const media = window.matchMedia("(prefers-color-scheme: dark)");
  media.addEventListener("change", listener);
  return () => media.removeEventListener("change", listener);
}

function getSystemDark() {
  return window.matchMedia("(prefers-color-scheme: dark)").matches;
}

export function PhiliaProvider({ children }: { children: ReactNode }) {
  const ready = useSyncExternalStore(
    subscribeStore,
    getHydratedSnapshot,
    getServerHydratedSnapshot,
  );
  const state = useSyncExternalStore(subscribeStore, getClientState, getServerState);
  const systemDark = useSyncExternalStore(subscribeTheme, getSystemDark, () => false);
  const theme = state.theme === "system" ? (systemDark ? "dark" : "light") : resolveTheme(state.theme);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    document.documentElement.lang = state.lang;
  }, [theme, state.lang]);

  const setState = useCallback((updater: (prev: AppState) => AppState) => {
    writeState(updater(getClientState()));
  }, []);

  const patch = useCallback(
    (partial: Partial<AppState>) => {
      setState((prev) => ({ ...prev, ...partial }));
    },
    [setState],
  );

  const reset = useCallback(() => {
    resetStore();
  }, []);

  const value = useMemo(
    () => ({ ready, state, theme, setState, patch, reset }),
    [ready, state, theme, setState, patch, reset],
  );

  return <PhiliaContext.Provider value={value}>{children}</PhiliaContext.Provider>;
}

export function usePhilia(): PhiliaContextValue {
  const ctx = useContext(PhiliaContext);
  if (!ctx) throw new Error("usePhilia must be used within PhiliaProvider");
  return ctx;
}
