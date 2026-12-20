import { createContext, useContext, useState, type ReactNode } from "react";
import type { Diagnosis } from "./plan";

const Ctx = createContext<{ diag: Diagnosis | null; setDiag: (d: Diagnosis | null) => void }>({
  diag: null,
  setDiag: () => {},
});

function load(): Diagnosis | null {
  try {
    const v = sessionStorage.getItem("farmlens.diag");
    return v ? JSON.parse(v) : null;
  } catch {
    return null;
  }
}

export function DiagProvider({ children }: { children: ReactNode }) {
  const [diag, set] = useState<Diagnosis | null>(load);
  const setDiag = (d: Diagnosis | null) => {
    set(d);
    try {
      sessionStorage.setItem("farmlens.diag", JSON.stringify(d));
    } catch {
      /* photo may be too large to keep; fine */
    }
  };
  return <Ctx.Provider value={{ diag, setDiag }}>{children}</Ctx.Provider>;
}

export const useDiag = () => useContext(Ctx);
