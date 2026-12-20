import { useCallback, useEffect, useState } from "react";
import type { CropId } from "./kb";

export interface Settings {
  name: string;
  farm: string;
  crop: CropId;
  ha: number;
  lang: string;
  lat?: number;
  lon?: number;
  place?: string;
  stage: "ini" | "mid" | "end";
  /** Anthropic API key kept only on this device (prototype). */
  apiKey: string;
  /** Optional URL of a FarmLens proxy that holds the key server-side. */
  proxyUrl: string;
  onboarded: boolean;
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
  farm: "My farm",
  crop: "maize",
  ha: 1,
  lang: "English",
  stage: "mid",
  apiKey: "",
  proxyUrl: "",
  onboarded: false,
};

function read<T>(key: string, fallback: T): T {
  try {
    const v = localStorage.getItem(key);
    return v ? { ...fallback, ...JSON.parse(v) } : fallback;
  } catch {
    return fallback;
  }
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

const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

export function useSettings(): [Settings, (p: Partial<Settings>) => void] {
  const [s, setS] = useState(() => read("farmlens.settings.v1", DEFAULT_SETTINGS));
  useEffect(() => {
    const l = () => setS(read("farmlens.settings.v1", DEFAULT_SETTINGS));
    listeners.add(l);
    return () => void listeners.delete(l);
  }, []);
  const update = useCallback((p: Partial<Settings>) => {
    const next = { ...read("farmlens.settings.v1", DEFAULT_SETTINGS), ...p };
    try {
      localStorage.setItem("farmlens.settings.v1", JSON.stringify(next));
    } catch {
      /* storage full or blocked */
    }
    emit();
  }, []);
  return [s, update];
}

export function useLog(): [LogEntry[], (e: LogEntry) => void, () => void] {
  const [log, setLog] = useState(() => readArr<LogEntry>("farmlens.log.v1"));
  useEffect(() => {
    const l = () => setLog(readArr<LogEntry>("farmlens.log.v1"));
    listeners.add(l);
    return () => void listeners.delete(l);
  }, []);
  const add = useCallback((e: LogEntry) => {
    const next = [e, ...readArr<LogEntry>("farmlens.log.v1")];
    try {
      localStorage.setItem("farmlens.log.v1", JSON.stringify(next));
    } catch {
      /* ignore */
    }
    emit();
  }, []);
  const clear = useCallback(() => {
    try {
      localStorage.setItem("farmlens.log.v1", "[]");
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
