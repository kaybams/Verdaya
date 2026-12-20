import { Check, ChevronLeft, Info, Pencil, Share2, TriangleAlert, Volume2 } from "lucide-react";
import { useState } from "react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Drawer,
  DrawerDescription,
  DrawerHeader,
  DrawerPanel,
  DrawerPopup,
  DrawerTitle,
} from "@/components/ui/drawer";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Meter, MeterIndicator, MeterLabel, MeterTrack, MeterValue } from "@/components/ui/meter";
import { Switch } from "@/components/ui/switch";
import { toastManager } from "@/components/ui/toast";
import { go, Pill, Screen, SEVERITY, TopBar } from "@/components/shell";
import { useDiag } from "@/lib/diag-context";
import { CROPS } from "@/lib/kb";
import { planFor, savings } from "@/lib/plan";
import { naira, today, useLog, useSettings } from "@/lib/store";
import { cn } from "@/lib/utils";

function NoDiag() {
  return (
    <Screen>
      <TopBar title="No result yet" />
      <div className="flex flex-col gap-3 px-5">
        <p className="text-muted-foreground">Scan a leaf or run the symptom check first.</p>
        <Button size="xl" className="h-12 rounded-full" onClick={() => go("scan")}>Scan a leaf</Button>
      </div>
    </Screen>
  );
}

function speak(text: string, lang: string) {
  if (!("speechSynthesis" in window) || !text) return false;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  const code = { Yoruba: "yo", Hausa: "ha", Igbo: "ig", French: "fr" }[lang] ?? "en";
  const v = speechSynthesis.getVoices().find((x) => x.lang.toLowerCase().startsWith(code));
  if (v) u.voice = v;
  u.lang = v?.lang ?? (code === "en" ? "en-NG" : code);
  u.rate = 0.95;
  speechSynthesis.speak(u);
  return true;
}

export function Diagnosis() {
  const { diag: d } = useDiag();
  const [s] = useSettings();
  if (!d) return <NoDiag />;
  const plan = planFor(d);
  const k = plan.problem;
  const conf = Math.round(d.confidence * 100);
  const explanation =
    d.explanation ||
    (k ? `The signs you ticked match ${k.name.toLowerCase()} on ${CROPS[d.crop].toLowerCase()}. Check a few more plants before you act.` : "");

  if (d.healthy)
    return (
      <Screen>
        <TopBar title="Looks healthy" back="scan" />
        <div className="flex flex-col gap-4 px-5">
          {d.photo && <img src={d.photo} alt="" className="aspect-[4/3] w-full rounded-3xl object-cover" />}
          <Alert variant="success">
            <Check />
            <AlertTitle>No pest or disease found</AlertTitle>
            <AlertDescription>{d.explanation} No spray needed.</AlertDescription>
          </Alert>
          <Button size="xl" className="h-14 rounded-full" onClick={() => go("scan")}>Scan another leaf</Button>
        </div>
      </Screen>
    );

  return (
    <div className="relative mx-auto min-h-dvh max-w-md">
      <div className="relative h-[360px]">
        {d.photo ? (
          <img src={d.photo} alt="Scanned leaf" className="absolute inset-0 size-full object-cover" />
        ) : (
          <div className="absolute inset-0 bg-[url(./img/field.jpg)] bg-cover" />
        )}
        <div className="absolute inset-x-0 top-0 flex justify-between px-5 pt-safe">
          <Button aria-label="Back" size="icon-xl" variant="secondary" className="rounded-full bg-background/60 backdrop-blur" onClick={() => go("scan")}>
            <ChevronLeft />
          </Button>
          <Button
            aria-label="Read aloud"
            size="icon-xl"
            variant="secondary"
            className="rounded-full bg-background/60 backdrop-blur"
            onClick={() => speak(`${d.name}. ${explanation}`, s.lang) || toastManager.add({ title: "Read aloud is not available on this phone" })}
          >
            <Volume2 />
          </Button>
        </div>
      </div>
      <div className="relative -mt-10 flex flex-col gap-4 rounded-t-[32px] bg-background px-5 pt-3 pb-safe">
        <span className="mx-auto h-1.5 w-10 rounded-full bg-border" />
        <div className="flex flex-wrap gap-2">
          <Pill variant={SEVERITY[d.severity]}>{d.severity[0].toUpperCase() + d.severity.slice(1)} severity</Pill>
          <Pill variant="outline">{CROPS[d.crop]} · {s.ha} ha</Pill>
          {d.source === "sample" && <Pill variant="info">Sample</Pill>}
          {d.source === "symptoms" && <Pill variant="info">From symptoms</Pill>}
        </div>
        <div>
          <h1 className="font-semibold text-[30px] leading-tight tracking-tight">{d.name}</h1>
          {(k?.sci || d.scientific) && <p className="text-muted-foreground italic">{k?.sci ?? d.scientific}</p>}
        </div>
        <Meter value={conf}>
          <div className="flex justify-between">
            <MeterLabel className="text-muted-foreground">Confidence</MeterLabel>
            <MeterValue className="font-semibold">{(_, v) => `${v}%`}</MeterValue>
          </div>
          <MeterTrack className="rounded-full">
            <MeterIndicator className="rounded-full" />
          </MeterTrack>
        </Meter>
        {explanation && <p className="text-[15px] text-foreground/90 leading-relaxed">{explanation}</p>}
        {k ? (
          <Alert variant="warning">
            <TriangleAlert />
            <AlertTitle>Should you treat?</AlertTitle>
            <AlertDescription>{k.thr}</AlertDescription>
          </Alert>
        ) : (
          <Alert variant="info">
            <Info />
            <AlertTitle>Not in FarmLens's own guide</AlertTitle>
            <AlertDescription>These steps were written by the AI. Check them with your extension officer.</AlertDescription>
          </Alert>
        )}
        {d.signs.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {d.signs.map((x) => <Pill key={x} variant="outline">{x}</Pill>)}
          </div>
        )}
        {d.alternatives.length > 0 && (
          <p className="text-muted-foreground text-sm">Could also be: {d.alternatives.join(", ")}</p>
        )}
        <Button size="xl" className="mt-1 mb-6 h-14 rounded-full text-base" onClick={() => go("plan")}>
          See treatment plan
        </Button>
      </div>
    </div>
  );
}

const TYPE_BADGE = { cultural: "outline", biological: "info", botanical: "default" } as const;

export function Plan() {
  const { diag: d } = useDiag();
  const [s] = useSettings();
  const [, addLog] = useLog();
  const [useChem, setUseChem] = useState(false);
  const [saved, setSaved] = useState(false);
  const [edit, setEdit] = useState(false);
  const [rounds, setRounds] = useState<number | null>(null);
  const [cost, setCost] = useState<number | null>(null);
  const [ha, setHa] = useState<number | null>(null);
  if (!d) return <NoDiag />;
  const base = planFor(d);
  const plan = { ...base, conv: { ...base.conv, rounds: rounds ?? base.conv.rounds, cost: cost ?? base.conv.cost } };
  const area = ha ?? s.ha;
  const c = savings(plan, area, useChem);

  const save = () => {
    addLog({
      id: crypto.randomUUID?.() ?? String(Date.now()),
      date: today(),
      crop: d.crop,
      name: d.name,
      ha: area,
      conv: c.convCost,
      ipm: c.ipmCost,
      saved: c.saved,
      ai: c.aiSaved,
      days: c.daysSaved,
      chem: useChem,
      source: d.source,
    });
    setSaved(true);
    toastManager.add({ title: "Saved to farm log", description: `You saved ${naira(c.saved)} on this problem.`, type: "success" });
  };

  const share = async () => {
    const text =
      `FarmLens plan: ${d.name} on ${CROPS[d.crop]} (${area} ha)\n` +
      plan.steps.map((x, i) => `${i + 1}. [${x.type}] ${x.action}`).join("\n") +
      (plan.chem ? `\nLast resort: ${plan.chem.action}` : "") +
      `\nSaves about ${naira(c.saved)} and ${c.aiSaved.toFixed(2)} kg of pesticide versus calendar spraying.`;
    try {
      if (navigator.share) await navigator.share({ title: "FarmLens plan", text });
      else {
        await navigator.clipboard.writeText(text);
        toastManager.add({ title: "Plan copied" });
      }
    } catch {
      /* user cancelled */
    }
  };

  return (
    <Screen>
      <TopBar
        title="Treatment plan"
        subtitle={`${d.name} · ${CROPS[d.crop]} · ${area} ha`}
        back="diagnosis"
        right={
          <Button aria-label="Share plan" size="icon-xl" variant="secondary" className="rounded-full" onClick={share}>
            <Share2 />
          </Button>
        }
      />
      <div className="flex flex-col gap-5 px-5">
        <section className="flex flex-col gap-3.5 rounded-3xl bg-primary p-5 text-primary-foreground">
          <div className="flex items-start justify-between">
            <div>
              <p className="font-medium text-primary-foreground/70 text-sm">You save</p>
              <p className="font-semibold text-[40px] leading-none tracking-tight">{naira(Math.max(0, c.saved))}</p>
              <p className="mt-1.5 text-primary-foreground/70 text-[13px]">
                vs {plan.conv.rounds} rounds of {plan.conv.what} ({naira(c.convCost)})
              </p>
            </div>
            <Button aria-label="Edit prices" size="icon-lg" variant="ghost" className="rounded-full text-primary-foreground hover:bg-black/10" onClick={() => setEdit(true)}>
              <Pencil />
            </Button>
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            <div className="rounded-2xl bg-black/10 px-3 py-2.5">
              <div className="font-semibold text-lg">{c.aiSaved.toFixed(2)} kg</div>
              <div className="text-primary-foreground/75 text-xs">pesticide kept out of soil and water</div>
            </div>
            <div className="rounded-2xl bg-black/10 px-3 py-2.5">
              <div className="font-semibold text-lg">{c.daysSaved} {c.daysSaved === 1 ? "day" : "days"}</div>
              <div className="text-primary-foreground/75 text-xs">less spraying for you</div>
            </div>
          </div>
        </section>

        <section>
          <h2 className="mb-3 font-semibold text-[17px]">Least toxic first</h2>
          <ol className="flex flex-col">
            {plan.steps.map((x, i) => (
              <li key={i} className="flex gap-3.5">
                <div className="flex flex-col items-center">
                  <span className={cn("grid size-7 shrink-0 place-items-center rounded-full font-semibold text-[13px]", i === 0 ? "bg-primary text-primary-foreground" : "bg-secondary")}>
                    {i + 1}
                  </span>
                  {i < plan.steps.length - 1 && <span className="w-0.5 flex-1 bg-border" />}
                </div>
                <div className="flex-1 pb-4">
                  <div className="flex items-center justify-between gap-2">
                    <Pill variant={TYPE_BADGE[x.type]} className={x.type === "botanical" ? "bg-primary/15 text-primary" : ""}>
                      {x.alt ? "Or · " : ""}{x.type[0].toUpperCase() + x.type.slice(1)}
                    </Pill>
                    <span className="text-muted-foreground text-[13px]">{x.cost ? `${naira(x.cost)} /ha` : "Free"}</span>
                  </div>
                  <p className="mt-1.5 text-[15px] text-foreground/90">{x.action}</p>
                </div>
              </li>
            ))}
          </ol>
          {plan.chem ? (
            <div className="flex flex-col gap-3 rounded-2xl border border-destructive/35 bg-destructive/8 p-4">
              <div className="flex gap-3">
                <TriangleAlert className="mt-0.5 size-5 shrink-0 text-destructive" />
                <div>
                  <p className="font-semibold text-sm">Last resort: {plan.chem.action}</p>
                  <p className="mt-1 text-muted-foreground text-xs">
                    About {naira(plan.chem.cost)} per ha. Wear gloves, mask and boots, follow the label and its harvest interval, and only buy NAFDAC-registered products.
                  </p>
                </div>
              </div>
              <label className="flex min-h-11 items-center justify-between gap-3 text-sm">
                I needed this step
                <Switch checked={useChem} onCheckedChange={setUseChem} />
              </label>
            </div>
          ) : (
            <Alert variant="success">
              <Check />
              <AlertTitle>No spray recommended</AlertTitle>
              <AlertDescription>Chemicals do not cure this problem or are not worth the cost.</AlertDescription>
            </Alert>
          )}
        </section>

        <div className="flex flex-col gap-2 pb-6">
          <Button size="xl" className="h-14 rounded-full text-base" onClick={save} disabled={saved}>
            {saved ? "Saved to farm log" : "Save to farm log"}
          </Button>
          <Button size="xl" variant="ghost" className="h-12 rounded-full" onClick={() => go("fields")}>
            Check the spray window
          </Button>
        </div>
      </div>

      <Drawer open={edit} onOpenChange={setEdit}>
        <DrawerPopup>
          <DrawerHeader>
            <DrawerTitle>Your local prices</DrawerTitle>
            <DrawerDescription>What calendar spraying costs you, so the savings match your market.</DrawerDescription>
          </DrawerHeader>
          <DrawerPanel>
            <div className="flex flex-col gap-4 pb-6">
              <Field>
                <FieldLabel>Spray rounds per season</FieldLabel>
                <Input size="lg" type="number" inputMode="numeric" min={0} value={String(plan.conv.rounds)} onChange={(e) => setRounds(Math.max(0, Number(e.target.value) || 0))} />
              </Field>
              <Field>
                <FieldLabel>Cost per round per hectare, with labour (₦)</FieldLabel>
                <Input size="lg" type="number" inputMode="numeric" min={0} step={500} value={String(plan.conv.cost)} onChange={(e) => setCost(Math.max(0, Number(e.target.value) || 0))} />
              </Field>
              <Field>
                <FieldLabel>Hectares affected</FieldLabel>
                <Input size="lg" type="number" inputMode="decimal" min={0.05} step={0.05} value={String(area)} onChange={(e) => setHa(Math.max(0.05, Number(e.target.value) || 1))} />
              </Field>
              <Button size="xl" className="h-12 rounded-full" onClick={() => setEdit(false)}>Done</Button>
            </div>
          </DrawerPanel>
        </DrawerPopup>
      </Drawer>
    </Screen>
  );
}
