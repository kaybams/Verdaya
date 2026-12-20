import { useEffect, useState } from "react";
import { ToastProvider } from "@/components/ui/toast";
import type { Route } from "@/components/shell";
import { DiagProvider } from "@/lib/diag-context";
import { useSettings } from "@/lib/store";
import { Diagnosis, Plan } from "@/screens/diagnosis";
import { Fields } from "@/screens/fields";
import { Home } from "@/screens/home";
import { Impact, Log, Settings } from "@/screens/impact";
import { Setup, Welcome } from "@/screens/onboarding";
import { Scan, Symptoms } from "@/screens/scan";

const ROUTES: Route[] = ["welcome", "setup", "home", "scan", "symptoms", "diagnosis", "plan", "fields", "impact", "log", "settings"];

function useRoute(): Route {
  const read = () => {
    const h = location.hash.slice(1) as Route;
    return ROUTES.includes(h) ? h : "home";
  };
  const [r, setR] = useState<Route>(read);
  useEffect(() => {
    const f = () => {
      setR(read());
      window.scrollTo(0, 0);
    };
    addEventListener("hashchange", f);
    return () => removeEventListener("hashchange", f);
  }, []);
  return r;
}

export default function App() {
  const [s] = useSettings();
  let r = useRoute();
  if (!s.onboarded && r !== "setup" && r !== "symptoms") r = "welcome";
  const view = {
    welcome: <Welcome />,
    setup: <Setup />,
    home: <Home />,
    scan: <Scan />,
    symptoms: <Symptoms />,
    diagnosis: <Diagnosis />,
    plan: <Plan />,
    fields: <Fields />,
    impact: <Impact />,
    log: <Log />,
    settings: <Settings />,
  }[r];
  return (
    <ToastProvider position="top-center">
      <DiagProvider>{view}</DiagProvider>
    </ToastProvider>
  );
}
