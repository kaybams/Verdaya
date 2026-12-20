import { ChevronLeft, Globe, LocateFixed, Search } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Toggle } from "@/components/ui/toggle";
import { go, Pill } from "@/components/shell";
import { CROPS, type CropId } from "@/lib/kb";
import { useSettings } from "@/lib/store";
import { searchPlace } from "@/lib/weather";

export const LANGS = ["English", "Nigerian Pidgin", "Yoruba", "Hausa", "Igbo", "French"];

export function Mark({ className = "size-8" }: { className?: string }) {
  return (
    <svg viewBox="0 0 512 512" className={className} aria-hidden="true">
      <rect width="512" height="512" rx="116" fill="#D4F25C" />
      <g fill="#0B2A1A">
        <path d="M246 408 C 170 372 112 290 118 118 C 200 150 252 250 246 408 Z" />
        <path d="M266 408 C 342 372 400 290 394 118 C 312 150 260 250 266 408 Z" />
        <path d="M256 96 C 261 140 272 151 316 156 C 272 161 261 172 256 216 C 251 172 240 161 196 156 C 240 151 251 140 256 96 Z" />
      </g>
    </svg>
  );
}

export function Logo() {
  return (
    <div className="flex items-center gap-2">
      <Mark />
      <span className="font-semibold text-lg">Verdaya</span>
    </div>
  );
}

export function Welcome() {
  const [s, set] = useSettings();
  const i = LANGS.indexOf(s.lang);
  return (
    <div className="relative mx-auto flex min-h-dvh max-w-md flex-col overflow-hidden">
      <img src="./img/field.jpg" alt="" className="absolute inset-0 size-full object-cover" />
      <div className="scrim-b absolute inset-0" />
      <div className="absolute inset-x-0 top-0 h-36 bg-gradient-to-b from-black/55 to-transparent" />
      <div className="relative flex items-center justify-between px-5 pt-safe">
        <Logo />
        <button
          type="button"
          onClick={() => set({ lang: LANGS[(i + 1) % LANGS.length] })}
          aria-label={`Explain results in ${s.lang}. Tap to change.`}
          className="flex min-h-11 items-center gap-1.5 rounded-full bg-black/60 px-3.5 font-medium text-sm text-white backdrop-blur"
        >
          <Globe className="size-4" /> Results in {s.lang}
        </button>
      </div>
      <div className="relative mt-auto flex flex-col gap-4 px-5 pb-safe">
        <Pill variant="default" className="w-fit bg-black/65 text-primary backdrop-blur">
          AI crop doctor · symptom check works offline
        </Pill>
        <h1 className="font-semibold text-[38px] leading-[1.08] tracking-tight">
          See what is hurting your crop, and fix it without extra spray.
        </h1>
        <p className="text-muted-foreground">
          Snap one leaf. Verdaya names the pest or disease, starts with the cheapest safe fix, and
          shows the naira you save.
        </p>
        <div className="mt-4 flex flex-col gap-1.5 pb-4">
          <Button size="xl" className="h-14 rounded-full text-base" onClick={() => go("setup")}>
            Get started
          </Button>
        </div>
      </div>
    </div>
  );
}


/** Shown every time the app opens, then hands over to onboarding or home. */
export function Splash({ onDone }: { onDone: () => void }) {
  useEffect(() => {
    const t = setTimeout(onDone, 1400);
    return () => clearTimeout(t);
  }, [onDone]);
  return (
    <div className="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center gap-4 bg-background" role="status" aria-label="Verdaya is starting">
      <Mark className="size-24 animate-[splash_1.2s_ease-out]" />
      <span className="font-semibold text-3xl tracking-tight">Verdaya</span>
      <span className="text-muted-foreground text-sm">Your crop doctor</span>
    </div>
  );
}

const STEPS = ["You", "Crop", "Field size", "Location"] as const;

export function Setup() {
  const [s, set] = useSettings();
  const [step, setStep] = useState(0);
  const [haText, setHaText] = useState(s.ha > 0 ? String(s.ha) : "");
  const [q, setQ] = useState(s.place ?? "");
  const [hits, setHits] = useState<{ label: string; lat: number; lon: number }[]>([]);
  const [msg, setMsg] = useState("");

  const locate = () => {
    if (!navigator.geolocation) return setMsg("Location is not available on this phone. Search for your town instead.");
    setMsg("Finding your farm…");
    navigator.geolocation.getCurrentPosition(
      (p) => {
        set({ lat: p.coords.latitude, lon: p.coords.longitude, place: "Current location" });
        setQ("Current location");
        setMsg("Location saved.");
      },
      () => setMsg("Location was blocked. Search for your town instead."),
      { enableHighAccuracy: false, timeout: 10000 },
    );
  };
  const find = async () => {
    if (!q.trim()) return;
    setMsg("Searching…");
    try {
      const r = await searchPlace(q);
      setHits(r);
      setMsg(r.length ? "" : "No match. Try a nearby town.");
    } catch {
      setMsg("Search needs internet. You can add your location later.");
    }
  };

  const ha = Number(haText);
  const ok = [s.name.trim().length > 0, s.crop !== "", ha > 0 && ha <= 10000, true][step];
  const next = () => {
    if (step === 2) set({ ha: Math.round(ha * 100) / 100 });
    if (step < STEPS.length - 1) return setStep(step + 1);
    set({ onboarded: true, v: 2 });
    go("home");
  };

  return (
    <div className="mx-auto flex min-h-dvh max-w-md flex-col gap-6 px-5 pt-safe pb-safe">
      <div className="flex items-center gap-3">
        <Button
          aria-label="Back"
          variant="secondary"
          size="icon-xl"
          className="rounded-full"
          onClick={() => (step === 0 ? go("welcome") : setStep(step - 1))}
        >
          <ChevronLeft />
        </Button>
        <div className="flex flex-1 gap-1.5" aria-label={`Step ${step + 1} of ${STEPS.length}: ${STEPS[step]}`}>
          {STEPS.map((x, i) => (
            <span key={x} className={`h-1.5 flex-1 rounded-full ${i <= step ? "bg-primary" : "bg-secondary"}`} />
          ))}
        </div>
      </div>

      {step === 0 && (
        <>
          <div>
            <h1 className="font-semibold text-3xl tracking-tight">What should we call you?</h1>
            <p className="mt-1 text-muted-foreground">Your name stays on this phone.</p>
          </div>
          <Field>
            <FieldLabel>Your name</FieldLabel>
            <Input size="lg" autoFocus value={s.name} onChange={(e) => set({ name: e.target.value })} placeholder="First name" />
          </Field>
          <Field>
            <FieldLabel>Farm name (optional)</FieldLabel>
            <Input size="lg" value={s.farm} onChange={(e) => set({ farm: e.target.value })} placeholder="For example, Oke-Ogun farm" />
          </Field>
        </>
      )}

      {step === 1 && (
        <>
          <div>
            <h1 className="font-semibold text-3xl tracking-tight">What do you grow most?</h1>
            <p className="mt-1 text-muted-foreground">You can scan other crops too. This sets your water advice.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            {(Object.keys(CROPS) as CropId[]).map((c) => (
              <Toggle
                key={c}
                variant="outline"
                pressed={s.crop === c}
                onPressedChange={() => set({ crop: c })}
                className="h-11 rounded-full px-4 data-pressed:border-primary data-pressed:bg-primary dark:data-pressed:bg-primary data-pressed:text-primary-foreground"
              >
                {CROPS[c]}
              </Toggle>
            ))}
          </div>
        </>
      )}

      {step === 2 && (
        <>
          <div>
            <h1 className="font-semibold text-3xl tracking-tight">How big is your field?</h1>
            <p className="mt-1 text-muted-foreground">Used to price your plan and work out water. One hectare is about 2.5 acres.</p>
          </div>
          <Field>
            <FieldLabel>Field size (hectares)</FieldLabel>
            <Input
              size="lg"
              autoFocus
              type="number"
              inputMode="decimal"
              min={0.01}
              step={0.05}
              value={haText}
              onChange={(e) => setHaText(e.target.value)}
              placeholder="For example, 0.5"
            />
          </Field>
          {haText !== "" && !(ha > 0) && <p className="text-destructive-foreground text-sm">Enter a size above 0.</p>}
        </>
      )}

      {step === 3 && (
        <>
          <div>
            <h1 className="font-semibold text-3xl tracking-tight">Where is your farm?</h1>
            <p className="mt-1 text-muted-foreground">For spray windows and daily water needs. You can skip this and add it later.</p>
          </div>
          <div>
            <div className="flex gap-2">
              <Input size="lg" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Town or village" onKeyDown={(e) => e.key === "Enter" && find()} />
              <Button size="icon-xl" variant="secondary" aria-label="Search town" onClick={find}>
                <Search />
              </Button>
              <Button size="icon-xl" variant="secondary" aria-label="Use my location" onClick={locate}>
                <LocateFixed />
              </Button>
            </div>
            {msg && <p className="mt-2 text-muted-foreground text-sm" aria-live="polite">{msg}</p>}
            {hits.length > 0 && (
              <div className="mt-2 flex flex-col gap-1">
                {hits.map((h) => (
                  <button
                    type="button"
                    key={h.label + h.lat}
                    className="min-h-11 rounded-lg px-3 text-left text-sm hover:bg-accent"
                    onClick={() => {
                      set({ lat: h.lat, lon: h.lon, place: h.label });
                      setQ(h.label);
                      setHits([]);
                      setMsg("Location saved.");
                    }}
                  >
                    {h.label}
                  </button>
                ))}
              </div>
            )}
          </div>
        </>
      )}

      <Button size="xl" className="mt-auto h-14 rounded-full text-base" disabled={!ok} onClick={next}>
        {step < STEPS.length - 1 ? "Continue" : s.lat == null ? "Skip for now" : "Finish"}
      </Button>
    </div>
  );
}
