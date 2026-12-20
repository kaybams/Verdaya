import { Droplets, LocateFixed, MapPin, RefreshCw, Search } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Progress, ProgressIndicator, ProgressTrack } from "@/components/ui/progress";
import { SegmentedControl, SegmentedControlItem } from "@/components/ui/segmented-control";
import { Skeleton } from "@/components/ui/skeleton";
import { toastManager } from "@/components/ui/toast";
import { Pill, Screen } from "@/components/shell";
import { farmLine, useSettings } from "@/lib/store";
import { cn } from "@/lib/utils";
import { getForecast, searchPlace, sprayRating, waterNeed, weekday, windowText } from "@/lib/weather";
import { useForecast } from "./home";

const DOT = { good: "bg-success", caution: "bg-warning", no: "bg-destructive" };
const STAGES = [
  ["ini", "Early"],
  ["mid", "Mid-season"],
  ["end", "Late"],
] as const;

export function Fields() {
  const [s, set] = useSettings();
  const { f, err } = useForecast();
  const [sel, setSel] = useState(0);
  const [q, setQ] = useState("");
  const [hits, setHits] = useState<{ label: string; lat: number; lon: number }[]>([]);
  const [busy, setBusy] = useState(false);

  const d = f?.days[sel];
  const need = d ? waterNeed(d, s.crop || "other", s.stage) : 0;
  const week = f ? f.days.reduce((a, x) => a + waterNeed(x, s.crop || "other", s.stage), 0) : 0;
  const r = d ? sprayRating(d) : null;

  const refresh = async () => {
    if (s.lat == null || s.lon == null) return;
    setBusy(true);
    try {
      await getForecast(s.lat, s.lon, s.place ?? "");
      set({}); // re-render listeners
      location.reload();
    } catch {
      toastManager.add({ title: "No connection", description: "Showing the last saved forecast.", type: "warning" });
    } finally {
      setBusy(false);
    }
  };

  const locate = () =>
    navigator.geolocation?.getCurrentPosition(
      (p) => set({ lat: p.coords.latitude, lon: p.coords.longitude, place: "Current location" }),
      () => toastManager.add({ title: "Location blocked", description: "Search for your town instead." }),
    );

  return (
    <Screen tab="fields">
      <div className="relative h-[300px]">
        <img src="./img/field.jpg" alt="" className="absolute inset-0 size-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-b from-transparent via-background/20 to-background" />
        <div className="absolute inset-x-5 bottom-4">
          <h1 className="font-semibold text-[28px] tracking-tight">{s.farm || (s.name ? `${s.name}’s farm` : "Your farm")}</h1>
          <p className="flex items-center gap-1.5 text-muted-foreground text-sm">
            <MapPin className="size-4" /> {[s.place ?? "No location yet", farmLine(s, false)].filter(Boolean).join(" · ")}
          </p>
        </div>
        {f && (
          <Button aria-label="Refresh forecast" size="icon-xl" variant="secondary" className="absolute top-[max(env(safe-area-inset-top),12px)] right-5 rounded-full bg-background/80 backdrop-blur" onClick={refresh} loading={busy}>
            <RefreshCw />
          </Button>
        )}
      </div>

      <div className="flex flex-col gap-3 px-5">
        {s.lat == null ? (
          <section className="flex flex-col gap-3 rounded-3xl border bg-card p-4.5">
            <p className="font-semibold">Where is your farm?</p>
            <div className="flex gap-2">
              <Input size="lg" placeholder="Town or village" value={q} onChange={(e) => setQ(e.target.value)} />
              <Button size="icon-xl" variant="secondary" aria-label="Search" onClick={async () => setHits(await searchPlace(q).catch(() => []))}>
                <Search />
              </Button>
              <Button size="icon-xl" variant="secondary" aria-label="Use my location" onClick={locate}>
                <LocateFixed />
              </Button>
            </div>
            {hits.map((h) => (
              <button type="button" key={h.label + h.lat} className="min-h-11 rounded-lg px-2 text-left text-sm hover:bg-accent" onClick={() => set({ lat: h.lat, lon: h.lon, place: h.label })}>
                {h.label}
              </button>
            ))}
          </section>
        ) : !f && !err ? (
          <Skeleton className="h-48 rounded-3xl" />
        ) : !f ? (
          <section className="flex flex-col items-start gap-3 rounded-3xl border bg-card p-4.5">
            <p className="font-semibold">You are offline</p>
            <p className="text-muted-foreground text-sm">Spray and water advice needs one download of the 5-day forecast. Connect to mobile data or Wi-Fi once, and Verdaya keeps it for offline use.</p>
            <Button variant="secondary" onClick={refresh} loading={busy}>
              <RefreshCw /> Try again
            </Button>
          </section>
        ) : (
          <>
            {err && <p className="text-muted-foreground text-xs">{err}</p>}
            <section className="flex flex-col gap-3.5 rounded-3xl border bg-card p-4.5">
              <div className="flex items-start justify-between">
                <div>
                  <p className="font-semibold">Spray window</p>
                  <p className="text-muted-foreground text-xs">Hours with rain chance under 40%, wind 3 to 15 km/h, under 32°C</p>
                </div>
                <span className="font-semibold text-[34px] leading-none">{Math.round(f.now.temp)}°</span>
              </div>
              <div className="grid grid-cols-5 gap-1.5">
                {f.days.map((x, i) => {
                  const rr = sprayRating(x);
                  return (
                    <button
                      type="button"
                      key={x.date}
                      onClick={() => setSel(i)}
                      aria-pressed={sel === i}
                      className={cn("flex flex-col items-center gap-1.5 rounded-2xl border border-transparent py-2.5", sel === i && "border-primary/50 bg-primary/10")}
                    >
                      <span className="text-muted-foreground text-xs">{i === 0 ? "Today" : weekday(x.date)}</span>
                      <span className="font-semibold text-[15px]">{Math.round(x.tmax)}°</span>
                      <span className={cn("size-2 rounded-full", DOT[rr])} />
                    </button>
                  );
                })}
              </div>
              {d && r && (
                <div className="flex flex-wrap items-center gap-2 text-sm">
                  <Pill variant={r === "good" ? "success" : r === "caution" ? "warning" : "error"}>
                    {r === "good" ? `Spray ${windowText(d)}` : r === "caution" ? `Short window: ${windowText(d) ?? "check wind"}` : "Do not spray"}
                  </Pill>
                  <span className="text-muted-foreground">
                    Rain {d.pr}% · {d.rain.toFixed(1)} mm · wind {Math.round(d.wind)} km/h
                  </span>
                </div>
              )}
            </section>

            <section className="flex flex-col gap-3.5 rounded-3xl border bg-card p-4.5">
              <div className="flex items-center gap-3">
                <span className="grid size-10 place-items-center rounded-full bg-info/16 text-info">
                  <Droplets className="size-5" />
                </span>
                <div className="flex-1">
                  <p className="font-semibold">
                    {need < 0.5 ? "No watering needed" : `Irrigate ${need.toFixed(1)} mm`} {sel === 0 ? "today" : `on ${weekday(d!.date)}`}
                  </p>
                  <p className="text-muted-foreground text-xs">
                    {Math.round(need * 10000 * s.ha).toLocaleString()} L for {s.ha} ha · FAO-56 ET₀ {d!.et0.toFixed(1)} mm
                  </p>
                </div>
              </div>
              <Progress value={Math.min(100, (need / 8) * 100)}>
                <ProgressTrack className="h-2 rounded-full">
                  <ProgressIndicator className="rounded-full bg-info" />
                </ProgressTrack>
              </Progress>
              <p className="text-muted-foreground text-sm">
                Next 5 days: about <span className="font-semibold text-foreground">{week.toFixed(0)} mm</span>, or {Math.round(week * 10 * s.ha).toLocaleString()} m³ for your field.
              </p>
              <SegmentedControl className="w-full">
                {STAGES.map(([k, l]) => (
                  <SegmentedControlItem key={k} className="h-10 flex-1" aria-current={s.stage === k ? "page" : undefined} onClick={() => set({ stage: k })}>
                    {l}
                  </SegmentedControlItem>
                ))}
              </SegmentedControl>
            </section>
            <p className="pb-2 text-center text-muted-foreground text-xs">Forecast by Open-Meteo</p>
          </>
        )}
      </div>
    </Screen>
  );
}
