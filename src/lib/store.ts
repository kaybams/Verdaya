import { useCallback, useEffect, useState } from "react";
import { CROPS, type CropId } from "./kb";

export interface Settings {
  name: string;
  farm: string;
  /** Empty until the farmer picks a crop in onboarding. */
  crop: CropId | "";
  /** 0 until the farmer enters a field size in onboarding. */
  ha: number;
  lang: string;
  lat?: number;
  lon?: number;
  place?: string;
  stage: "ini" | "mid" | "end";
  /** Anthropic API key kept only on this device (prototype). */
  apiKey: string;
  /** Optional URL of a Verdaya proxy that holds the key server-side. */
  proxyUrl: string;
  onboarded: boolean;
  /** Settings format. 2 = no made-up defaults (farm, crop, size come only from the farmer). */
  v?: number;
}

export interface LogEntry {
  id: string;
  date: string;
  crop: CropId;
  name: string;
  ha: number;
  conv: number;
  ipm: number;
  saved: number;
  ai: number;
  days: number;
  chem: boolean;
  source: "photo" | "symptoms" | "sample";
}

export const DEFAULT_SETTINGS: Settings = {
  name: "",
  farm: "",
  crop: "",
  ha: 0,
  lang: "English",
  stage: "mid",
  apiKey: "",
  proxyUrl: "",
  onboarded: false,
  v: 2,
};

/** Older versions filled in "My farm", maize and 1 ha for everyone. Drop those
 *  made-up values and ask the farmer again, keeping anything they really typed. */
function migrate(raw: Partial<Settings>): Settings {
  const s = { ...DEFAULT_SETTINGS, ...raw };
  if (raw.v !== 2) {
    if (s.farm === "My farm") s.farm = "";
    s.ha = 0;
    s.onboarded = false;
    s.v = 2;
  }
  return s;
}

function readSettings(): Settings {
  try {
    const v = localStorage.getItem("verdaya.settings.v1");
    return v ? migrate(JSON.parse(v)) : DEFAULT_SETTINGS;
  } catch {
    return DEFAULT_SETTINGS;
  }
}

/** Short line about the farm built only from what the farmer entered. */
export function farmLine(s: Settings, withName = true): string {
  return [withName ? s.farm : "", s.crop ? CROPS[s.crop] : "", s.ha > 0 ? `${s.ha} ha` : ""].filter(Boolean).join(" · ");
}

function readArr<T>(key: string): T[] {
  try {
    const v = localStorage.getItem(key);
    const a = v ? JSON.parse(v) : [];
    return Array.isArray(a) ? a : [];
  } catch {
    return [];
  }
}

// Earlier builds saved data under "farmlens.*" keys. Move it once so nobody loses their log.
try {
  for (const k of ["settings.v1", "log.v1", "wx.v1"]) {
    const old = localStorage.getItem("farmlens." + k);
    if (old != null && localStorage.getItem("verdaya." + k) == null) localStorage.setItem("verdaya." + k, old);
    if (old != null) localStorage.removeItem("farmlens." + k);
  }
} catch {
  /* storage blocked */
}

const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

export function useSettings(): [Settings, (p: Partial<Settings>) => void] {
  const [s, setS] = useState(() => readSettings());
  useEffect(() => {
    const l = () => setS(readSettings());
    listeners.add(l);
    return () => void listeners.delete(l);
  }, []);
  const update = useCallback((p: Partial<Settings>) => {
    const next = { ...readSettings(), ...p };
    try {
      localStorage.setItem("verdaya.settings.v1", JSON.stringify(next));
    } catch {
      /* storage full or blocked */
    }
    emit();
  }, []);
  return [s, update];
}

export function useLog(): [LogEntry[], (e: LogEntry) => void, () => void] {
  const [log, setLog] = useState(() => readArr<LogEntry>("verdaya.log.v1"));
  useEffect(() => {
    const l = () => setLog(readArr<LogEntry>("verdaya.log.v1"));
    listeners.add(l);
    return () => void listeners.delete(l);
  }, []);
  const add = useCallback((e: LogEntry) => {
    const next = [e, ...readArr<LogEntry>("verdaya.log.v1")];
    try {
      localStorage.setItem("verdaya.log.v1", JSON.stringify(next));
    } catch {
      /* ignore */
    }
    emit();
  }, []);
  const clear = useCallback(() => {
    try {
      localStorage.setItem("verdaya.log.v1", "[]");
    } catch {
      /* ignore */
    }
    emit();
  }, []);
  return [log, add, clear];
}

export const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};
export const naira = (n: number) => "₦" + Math.round(n).toLocaleString("en-NG");
export const nairaShort = (n: number) =>
  n >= 1e6 ? "₦" + (n / 1e6).toFixed(1) + "m" : n >= 1e4 ? "₦" + Math.round(n / 1000) + "k" : naira(n);
