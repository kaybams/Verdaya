import { Coins, Copy, KeyRound, Leaf, Server, Share2, Trash2, UserRound } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "@/components/ui/empty";
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Progress, ProgressIndicator, ProgressTrack } from "@/components/ui/progress";
import { toastManager } from "@/components/ui/toast";
import { Toggle } from "@/components/ui/toggle";
import { go, Pill, Screen, TopBar } from "@/components/shell";
import { CROPS } from "@/lib/kb";
import { naira, nairaShort, useLog, useSettings } from "@/lib/store";
import { LANGS } from "./onboarding";

export function Impact() {
  const [log] = useLog();
  const sum = (k: "saved" | "ai" | "days" | "conv" | "ipm") => log.reduce((a, x) => a + (x[k] || 0), 0);
  const noChem = log.filter((x) => !x.chem).length;
  const months = new Map<string, { conv: number; ipm: number }>();
  for (const x of [...log].reverse()) {
    const m = new Date(x.date + "T12:00:00").toLocaleDateString("en-GB", { month: "short" });
    const v = months.get(m) ?? { conv: 0, ipm: 0 };
    v.conv += x.conv;
    v.ipm += x.ipm;
    months.set(m, v);
  }
  const bars = [...months.entries()].slice(-6);
  const max = Math.max(1, ...bars.map(([, v]) => v.conv));

  const share = async () => {
    const text = `Verdaya season report\nMoney saved: ${naira(sum("saved"))}\nPesticide avoided: ${sum("ai").toFixed(2)} kg\nSpray days avoided: ${sum("days")}\nProblems solved without chemicals: ${noChem} of ${log.length}`;
    try {
      if (navigator.share) await navigator.share({ title: "Verdaya report", text });
      else {
        await navigator.clipboard.writeText(text);
        toastManager.add({ title: "Report copied" });
      }
    } catch {
      /* cancelled */
    }
  };

  return (
    <Screen tab="impact">
      <header className="px-5 pt-safe pb-5">
        <p className="font-medium text-muted-foreground text-sm">This season</p>
        <p className="font-semibold text-[48px] text-primary leading-none tracking-tight">{naira(sum("saved"))}</p>
        <p className="mt-2 text-muted-foreground text-sm">
          saved across {log.length} {log.length === 1 ? "plan" : "plans"} compared with calendar spraying
        </p>
      </header>
      <div className="flex flex-col gap-3 px-5">
        <div className="grid grid-cols-3 gap-2.5">
          {[
            [Leaf, "text-success bg-success/16", `${sum("ai").toFixed(1)} kg`, "pesticide avoided"],
            [Coins, "text-primary bg-primary/16", nairaShort(sum("saved")), "money saved"],
            [UserRound, "text-info bg-info/16", `${sum("days")} days`, "less spraying"],
          ].map(([Icon, cls, v, l]) => {
            const I = Icon as typeof Leaf;
            return (
              <div key={l as string} className="flex flex-col gap-2 rounded-2xl border bg-card p-3.5">
                <span className={`grid size-8 place-items-center rounded-[10px] ${cls}`}>
                  <I className="size-[18px]" />
                </span>
                <span className="font-semibold text-xl">{v as string}</span>
                <span className="text-muted-foreground text-xs">{l as string}</span>
              </div>
            );
          })}
        </div>

        <section className="flex flex-col gap-4 rounded-3xl border bg-card p-4.5">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold">Spend per month</h2>
            <div className="flex items-center gap-3 text-muted-foreground text-xs">
              <span className="flex items-center gap-1.5"><span className="size-2 rounded-full bg-soil" />Calendar</span>
              <span className="flex items-center gap-1.5"><span className="size-2 rounded-full bg-primary" />Verdaya</span>
            </div>
          </div>
          {bars.length === 0 ? (
            <p className="py-6 text-center text-muted-foreground text-sm">Save a plan to see your spending here.</p>
          ) : (
            <div className="flex h-40 items-end justify-around">
              {bars.map(([m, v]) => (
                <div key={m} className="flex flex-col items-center gap-1.5">
                  <div className="flex h-32 items-end gap-1">
                    <div className="w-5 rounded-t-md bg-soil" style={{ height: `${(v.conv / max) * 100}%` }} title={naira(v.conv)} />
                    <div className="w-5 rounded-t-md bg-primary" style={{ height: `${Math.max(2, (v.ipm / max) * 100)}%` }} title={naira(v.ipm)} />
                  </div>
                  <span className="text-muted-foreground text-xs">{m}</span>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="flex flex-col gap-2.5 rounded-2xl border bg-card p-4">
          <div className="flex justify-between text-sm">
            <span className="font-medium">Solved without chemicals</span>
            <span className="font-semibold text-success">{noChem} of {log.length}</span>
          </div>
          <Progress value={log.length ? (noChem / log.length) * 100 : 0}>
            <ProgressTrack className="h-2 rounded-full"><ProgressIndicator className="rounded-full bg-success" /></ProgressTrack>
          </Progress>
        </section>
        <Button size="xl" variant="outline" className="h-14 rounded-full" onClick={share} disabled={!log.length}>
          <Share2 /> Share report with extension officer
        </Button>
      </div>
    </Screen>
  );
}

export function Log() {
  const [log, , clear] = useLog();
  const [armed, setArmed] = useState(false);
  const copyCsv = async () => {
    const csv =
      "date,crop,problem,hectares,calendar_cost_ngn,verdaya_cost_ngn,saved_ngn,ai_avoided_kg,spray_days_avoided,chemical_used\n" +
      log
        .map((x) => [x.date, x.crop, `"${x.name.replace(/"/g, '""')}"`, x.ha, Math.round(x.conv), Math.round(x.ipm), Math.round(x.saved), x.ai.toFixed(3), x.days, x.chem].join(","))
        .join("\n");
    try {
      await navigator.clipboard.writeText(csv);
      toastManager.add({ title: "Log copied as CSV" });
    } catch {
      toastManager.add({ title: "Copy was blocked", type: "error" });
    }
  };
  return (
    <Screen tab="log">
      <header className="flex items-end justify-between px-5 pt-safe pb-4">
        <div>
          <h1 className="font-semibold text-[28px] tracking-tight">Farm log</h1>
          <p className="text-muted-foreground text-sm">Every scan and plan, saved on this phone</p>
        </div>
        <Button aria-label="Copy as CSV" size="icon-xl" variant="secondary" className="rounded-full" onClick={copyCsv} disabled={!log.length}>
          <Copy />
        </Button>
      </header>
      <div className="flex flex-col gap-2 px-5">
        {log.length === 0 ? (
          <Empty className="rounded-3xl border border-dashed">
            <EmptyHeader>
              <EmptyTitle>No entries yet</EmptyTitle>
              <EmptyDescription>Scan a leaf and save the plan. It will appear here with the money it saved.</EmptyDescription>
            </EmptyHeader>
            <Button size="xl" className="h-12 rounded-full" onClick={() => go("scan")}>Scan a leaf</Button>
          </Empty>
        ) : (
          log.map((x) => (
            <div key={x.id} className="flex flex-col gap-2 rounded-2xl border bg-card p-4">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="truncate font-semibold">{x.name}</div>
                  <div className="text-muted-foreground text-[13px]">{CROPS[x.crop]} · {x.ha} ha · {x.date}</div>
                </div>
                <Pill variant={x.chem ? "warning" : "success"}>{x.chem ? "Spray used" : "No spray"}</Pill>
              </div>
              <div className="grid grid-cols-3 gap-2 text-sm">
                <div><div className="font-semibold text-primary">{naira(x.saved)}</div><div className="text-muted-foreground text-xs">saved</div></div>
                <div><div className="font-semibold">{x.ai.toFixed(2)} kg</div><div className="text-muted-foreground text-xs">pesticide avoided</div></div>
                <div><div className="font-semibold">{x.days}</div><div className="text-muted-foreground text-xs">spray days saved</div></div>
              </div>
            </div>
          ))
        )}
        {log.length > 0 && (
          <Button
            variant={armed ? "destructive" : "ghost"}
            size="xl"
            className="mt-2 h-12 rounded-full"
            onClick={() => {
              if (!armed) {
                setArmed(true);
                setTimeout(() => setArmed(false), 4000);
                return;
              }
              clear();
              setArmed(false);
            }}
          >
            <Trash2 /> {armed ? "Tap again to clear the log" : "Clear log"}
          </Button>
        )}
      </div>
    </Screen>
  );
}

export function Settings() {
  const [s, set] = useSettings();
  return (
    <Screen>
      <TopBar title="Settings" subtitle="Saved only on this phone" />
      <div className="flex flex-col gap-5 px-5">
        <Field>
          <FieldLabel>Your name</FieldLabel>
          <Input size="lg" value={s.name} onChange={(e) => set({ name: e.target.value })} />
        </Field>
        <Field>
          <FieldLabel>Farm name</FieldLabel>
          <Input size="lg" value={s.farm} onChange={(e) => set({ farm: e.target.value })} />
        </Field>
        <Field>
          <FieldLabel>Field size (hectares)</FieldLabel>
          <Input size="lg" type="number" inputMode="decimal" min={0.01} step={0.05} defaultValue={s.ha > 0 ? String(s.ha) : ""} onChange={(e) => { const v = Number(e.target.value); if (v > 0) set({ ha: Math.round(v * 100) / 100 }); }} />
        </Field>
        <div>
          <p className="mb-2 font-medium text-sm">Explain results in</p>
          <div className="flex flex-wrap gap-2">
            {LANGS.map((l) => (
              <Toggle key={l} variant="outline" pressed={s.lang === l} onPressedChange={() => set({ lang: l })} className="h-10 rounded-full px-4 data-pressed:border-primary data-pressed:bg-primary dark:data-pressed:bg-primary data-pressed:text-primary-foreground">
                {l}
              </Toggle>
            ))}
          </div>
        </div>
        <section className="flex flex-col gap-4 rounded-3xl border bg-card p-4.5">
          <div className="flex items-center gap-2 font-semibold"><KeyRound className="size-5 text-primary" /> Photo AI</div>
          <Field>
            <FieldLabel>Verdaya server URL</FieldLabel>
            <Input size="lg" inputMode="url" placeholder="https://your-proxy.workers.dev" value={s.proxyUrl} onChange={(e) => set({ proxyUrl: e.target.value.trim() })} />
            <FieldDescription>Recommended. The server keeps the AI key safe and can be shared by a cooperative.</FieldDescription>
          </Field>
          <Field>
            <FieldLabel>Or your own Anthropic API key</FieldLabel>
            <Input size="lg" type="password" autoComplete="off" placeholder="sk-ant-…" value={s.apiKey} onChange={(e) => set({ apiKey: e.target.value.trim() })} />
            <FieldDescription>Stored only on this phone, for testing.</FieldDescription>
          </Field>
          <p className="flex items-center gap-2 text-muted-foreground text-xs"><Server className="size-4" />{import.meta.env.VITE_BUILTIN_AI === "1" ? "Leave both empty to use the built-in Verdaya server." : "Without either, use the offline symptom check."}</p>
        </section>
        <Button size="xl" variant="outline" className="h-12 rounded-full" onClick={() => { set({ onboarded: false }); go("welcome"); }}>
          Run setup again
        </Button>
        <p className="px-2 text-center text-muted-foreground text-xs leading-relaxed">
          Photos: maize field by Emma Oruk, armyworm damage by Wee Hong, both{" "}
          <a className="underline" href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noreferrer">CC BY-SA 4.0</a>{" "}
          via Wikimedia Commons. Forecast by Open-Meteo.{" "}
          <a className="underline" href="./privacy.html" target="_blank" rel="noreferrer">Privacy policy</a>
        </p>
      </div>
    </Screen>
  );
}
