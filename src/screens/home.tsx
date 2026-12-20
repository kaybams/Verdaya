import { ArrowRight, Camera, MapPin, Settings, Sun } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { go, Pill, Screen, Stat } from "@/components/shell";
import { CROPS } from "@/lib/kb";
import { farmLine, naira, nairaShort, useLog, useSettings } from "@/lib/store";
import { cachedForecast, type Forecast, getForecast, sprayRating, waterNeed, windowText } from "@/lib/weather";

export function useForecast() {
  const [s] = useSettings();
  // Only show a saved forecast if it belongs to the farm location this farmer set.
  const mine = (x: Forecast | null) => (x && s.lat != null && x.place === (s.place ?? "") ? x : null);
  const [raw, setF] = useState<Forecast | null>(() => cachedForecast());
  const f = mine(raw);
  const [err, setErr] = useState("");
  useEffect(() => {
    if (s.lat == null || s.lon == null) return;
    const fresh = f && Date.now() - f.fetchedAt < 3 * 3600e3 && f.place === (s.place ?? "");
    if (fresh) return;
    getForecast(s.lat, s.lon, s.place ?? "")
      .then((x) => {
        setF(x);
        setErr("");
      })
      .catch(() => setErr("Showing the last saved forecast. Connect to refresh."));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [s.lat, s.lon, s.place]);
  return { f, err };
}

const greeting = () => {
  const h = new Date().getHours();
  return h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
};

export function Home() {
  const [s] = useSettings();
  const [log] = useLog();
  const { f } = useForecast();
  const d0 = f?.days[0];
  const rating = d0 ? sprayRating(d0) : null;
  const need = d0 ? waterNeed(d0, s.crop || "other", s.stage) : null;
  const saved = log.reduce((a, x) => a + x.saved, 0);
  const ai = log.reduce((a, x) => a + x.ai, 0);
  const days = log.reduce((a, x) => a + x.days, 0);

  return (
    <Screen tab="home">
      <header className="flex items-center justify-between px-5 pt-safe pb-4">
        <div>
          <h1 className="font-semibold text-[22px]">
            {greeting()}
            {s.name ? `, ${s.name}` : ""}
          </h1>
          <p className="text-muted-foreground text-sm">
            {farmLine(s) || "Add your farm details in Settings"}
          </p>
        </div>
        <Button aria-label="Settings" variant="secondary" size="icon-xl" className="rounded-full" onClick={() => go("settings")}>
          <Settings />
        </Button>
      </header>

      <div className="flex flex-col gap-4 px-5">
        <button
          type="button"
          onClick={() => go("fields")}
          className="relative h-[190px] overflow-hidden rounded-3xl text-left"
        >
          <img src="./img/field.jpg" alt="" className="absolute inset-0 size-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-b from-transparent via-background/30 to-background/95" />
          {f && d0 ? (
            <>
              <div className="absolute top-3.5 left-3.5 flex items-center gap-2 rounded-full bg-background/80 px-3 py-2 font-medium text-[13px] backdrop-blur">
                <Sun className="size-[18px] text-warning" />
                {Math.round(f.now.temp)}° · Wind {Math.round(f.now.wind)} km/h · Rain {d0.pr}%
              </div>
              <div className="absolute bottom-4 left-4 flex flex-col gap-1.5">
                <Pill variant={rating === "good" ? "success" : rating === "caution" ? "warning" : "error"} className="w-fit bg-background/85">
                  {rating === "good" ? (windowText(d0) ? `Spray today ${windowText(d0)}` : "Good spray day") : rating === "caution" ? (windowText(d0) ? `Short spray window ${windowText(d0)}` : "Spray with care today") : "Do not spray today"}
                </Pill>
                <span className="font-semibold text-[17px]">Water need today: {need!.toFixed(1)} mm</span>
                <span className="text-muted-foreground text-[13px]">
                  {Math.round(need! * 10000 * s.ha).toLocaleString()} litres for your {s.ha} ha
                </span>
              </div>
            </>
          ) : (
            <div className="absolute bottom-4 left-4 flex flex-col gap-1.5">
              <span className="flex items-center gap-2 font-semibold text-[17px]">
                <MapPin className="size-5 text-primary" /> {s.lat == null ? "Add your farm location" : s.place ?? "Your farm"}
              </span>
              <span className="text-muted-foreground text-[13px]">
                {s.lat == null ? "Get spray windows and daily water needs" : "Forecast loads when you are online"}
              </span>
            </div>
          )}
        </button>

        <button
          type="button"
          onClick={() => go("scan")}
          className="flex items-center gap-3.5 rounded-3xl bg-primary p-4.5 text-left text-primary-foreground transition active:scale-[.99]"
        >
          <span className="grid size-14 place-items-center rounded-[18px] bg-background text-primary">
            <Camera className="size-[26px]" />
          </span>
          <span className="flex-1">
            <span className="block font-semibold text-[19px]">Scan a sick leaf</span>
            <span className="block text-primary-foreground/70 text-sm">Diagnosis + low-chemical plan</span>
          </span>
          <ArrowRight className="size-[22px]" />
        </button>

        <div className="grid grid-cols-3 gap-2.5">
          <Stat value={nairaShort(saved)} label="saved this season" />
          <Stat value={`${ai.toFixed(1)} kg`} label="pesticide avoided" />
          <Stat value={String(days)} label="spray days saved" />
        </div>

        <div className="flex items-center justify-between pt-2">
          <h2 className="font-semibold text-[17px]">Recent scans</h2>
          {log.length > 0 && (
            <button type="button" className="min-h-11 font-medium text-primary text-sm" onClick={() => go("log")}>
              See all
            </button>
          )}
        </div>
        {log.length === 0 ? (
          <div className="rounded-2xl border border-dashed p-5 text-center text-muted-foreground text-sm">
            No scans yet. Your plans and savings will show here.
            <Button variant="outline" className="mt-3 w-full rounded-full" size="lg" onClick={() => go("symptoms")}>
              Try the offline symptom check
            </Button>
          </div>
        ) : (
          <div className="flex flex-col gap-2">
            {log.slice(0, 3).map((x) => (
              <div key={x.id} className="flex items-center gap-3 rounded-2xl border bg-card p-3">
                <span className="grid size-11 place-items-center rounded-xl bg-secondary font-semibold text-primary text-sm">
                  {CROPS[x.crop]?.[0] ?? "?"}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="truncate font-semibold text-[15px]">{x.name}</div>
                  <div className="truncate text-muted-foreground text-[13px]">
                    {CROPS[x.crop]} · {x.date} · saved {naira(x.saved)}
                  </div>
                </div>
                <Pill variant={x.chem ? "warning" : "success"}>{x.chem ? "Spray used" : "No spray"}</Pill>
              </div>
            ))}
          </div>
        )}
      </div>
    </Screen>
  );
}
