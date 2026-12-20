import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import App from "./App.tsx";
import { registerSW } from "virtual:pwa-register";

// Take new versions straight away: the new service worker activates and the page
// reloads itself, so nobody is left on an old build. Check again whenever the app
// comes back to the foreground and every 30 minutes while it stays open.
const check = registerSW({
  immediate: true,
  onRegisteredSW(_url, reg) {
    if (!reg) return;
    const update = () => reg.update().catch(() => {});
    addEventListener("visibilitychange", () => document.visibilityState === "visible" && update());
    setInterval(update, 30 * 60 * 1000);
  },
});
void check;

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
