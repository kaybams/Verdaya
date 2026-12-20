import { BarChart3, Camera, ChevronLeft, Droplets, House, ListChecks } from "lucide-react";
import type React from "react";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export type Route =
  | "welcome"
  | "setup"
  | "home"
  | "scan"
  | "symptoms"
  | "diagnosis"
  | "plan"
  | "fields"
  | "impact"
  | "log"
  | "settings";

export const go = (r: Route) => {
  location.hash = r;
};

const TABS: { r: Route; label: string; icon: React.ElementType }[] = [
  { r: "home", label: "Home", icon: House },
  { r: "fields", label: "Fields", icon: Droplets },
  { r: "scan", label: "Scan", icon: Camera },
  { r: "impact", label: "Impact", icon: BarChart3 },
  { r: "log", label: "Log", icon: ListChecks },
];

export function TabBar({ active }: { active: Route }) {
  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-0 bottom-0 z-30 mx-auto max-w-md px-4 pb-safe"
    >
      <div className="mb-2 flex h-[72px] items-center justify-between rounded-full border bg-card/95 px-5 shadow-lg shadow-black/30 backdrop-blur">
        {TABS.map(({ r, label, icon: Icon }) =>
          r === "scan" ? (
            <button
              key={r}
              type="button"
              onClick={() => go("scan")}
              aria-label="Scan a leaf"
              className="grid size-14 place-items-center rounded-full bg-primary text-primary-foreground shadow-lg shadow-primary/20 transition active:scale-95"
            >
              <Icon className="size-6" />
            </button>
          ) : (
            <button
              key={r}
              type="button"
              onClick={() => go(r)}
              aria-current={active === r ? "page" : undefined}
              className={cn(
                "flex min-h-11 min-w-11 flex-col items-center justify-center gap-1 text-[11px] font-medium",
                active === r ? "text-primary" : "text-muted-foreground",
              )}
            >
              <Icon className="size-[22px]" />
              {label}
            </button>
          ),
        )}
      </div>
    </nav>
  );
}

export function Screen({
  children,
  tab,
  className,
}: {
  children: React.ReactNode;
  tab?: Route;
  className?: string;
}) {
  return (
    <div className={cn("mx-auto min-h-dvh max-w-md", tab ? "pb-32" : "pb-8", className)}>
      {children}
      {tab && <TabBar active={tab} />}
    </div>
  );
}

export function TopBar({
  title,
  subtitle,
  back = "home",
  right,
}: {
  title: string;
  subtitle?: string;
  back?: Route;
  right?: React.ReactNode;
}) {
  return (
    <header className="flex items-center gap-3 px-5 pt-safe pb-4">
      <Button
        aria-label="Back"
        variant="secondary"
        size="icon-xl"
        className="rounded-full"
        onClick={() => go(back)}
      >
        <ChevronLeft />
      </Button>
      <div className="min-w-0 flex-1">
        <h1 className="truncate font-semibold text-xl">{title}</h1>
        {subtitle && <p className="truncate text-muted-foreground text-sm">{subtitle}</p>}
      </div>
      {right}
    </header>
  );
}

/** Pill badge sized for touch screens, on top of coss ui Badge. */
export function Pill({
  variant = "outline",
  children,
  className,
  dot = true,
}: {
  variant?: "success" | "warning" | "error" | "info" | "outline" | "secondary" | "default";
  children: React.ReactNode;
  className?: string;
  dot?: boolean;
}) {
  return (
    <Badge
      variant={variant}
      className={cn("h-7 gap-1.5 rounded-full px-2.5 text-[13px] sm:h-7 sm:text-[13px]", className)}
    >
      {dot && <span className="size-1.5 rounded-full bg-current" />}
      {children}
    </Badge>
  );
}

export function Stat({ value, label, className }: { value: string; label: string; className?: string }) {
  return (
    <div className={cn("rounded-2xl border bg-card p-3.5", className)}>
      <div className="font-semibold text-[22px] text-primary leading-tight">{value}</div>
      <div className="mt-1 text-muted-foreground text-xs leading-snug">{label}</div>
    </div>
  );
}

export const SEVERITY: Record<string, "success" | "warning" | "error"> = {
  low: "success",
  medium: "warning",
  high: "error",
};
