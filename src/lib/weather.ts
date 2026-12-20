import { KC, type CropId } from "./kb";

export interface Day { date: string; tmax: number; tmin: number; rain: number; pr: number; wind: number; et0: number }
export interface Forecast { place: string; now: { temp: number; wind: number; code: number }; days: Day[]; fetchedAt: number }

export async function getForecast(lat: number, lon: number, place: string): Promise<Forecast> {
  const u = new URL("https://api.open-meteo.com/v1/forecast");
  u.search = new URLSearchParams({
    // Rounded to about 1 km: enough for weather, not enough to find the farm.
    latitude: lat.toFixed(2),
    longitude: lon.toFixed(2),
    daily: "temperature_2m_max,temperature_2m_min,precipitation_sum,precipitation_probability_max,wind_speed_10m_max,et0_fao_evapotranspiration",
    current: "temperature_2m,wind_speed_10m,weather_code",
    timezone: "auto",
    forecast_days: "5",
  }).toString();
  const r = await fetch(u);
  if (!r.ok) throw new Error("Forecast unavailable");
  const j = await r.json();
  const d = j.daily;
  const f: Forecast = {
    place,
    now: { temp: j.current.temperature_2m, wind: j.current.wind_speed_10m, code: j.current.weather_code },
    days: d.time.map((t: string, i: number) => ({
      date: t,
      tmax: d.temperature_2m_max[i],
      tmin: d.temperature_2m_min[i],
      rain: d.precipitation_sum[i] ?? 0,
      pr: d.precipitation_probability_max[i] ?? 0,
      wind: d.wind_speed_10m_max[i],
      et0: d.et0_fao_evapotranspiration[i] ?? 0,
    })),
    fetchedAt: Date.now(),
  };
  try {
    localStorage.setItem("farmlens.wx.v1", JSON.stringify(f));
  } catch {
    /* ignore */
  }
  return f;
}

export function cachedForecast(): Forecast | null {
  try {
    const v = localStorage.getItem("farmlens.wx.v1");
    return v ? JSON.parse(v) : null;
  } catch {
    return null;
  }
}

export async function searchPlace(name: string) {
  const u = `https://geocoding-api.open-meteo.com/v1/search?count=5&language=en&name=${encodeURIComponent(name)}`;
  const r = await fetch(u);
  const j = await r.json();
  return (j.results ?? []).map((x: { name: string; admin1?: string; country: string; latitude: number; longitude: number }) => ({
    label: [x.name, x.admin1, x.country].filter(Boolean).join(", "),
    lat: x.latitude,
    lon: x.longitude,
  })) as { label: string; lat: number; lon: number }[];
}

export type SprayRating = "good" | "caution" | "no";
/** Spray window: rain chance under 40%, wind 3 to 15 km/h, max temp under 32 °C. */
export function sprayRating(d: Day): SprayRating {
  if (d.pr >= 60 || d.rain >= 5 || d.wind > 20) return "no";
  if (d.pr >= 40 || d.wind > 15 || d.wind < 3 || d.tmax >= 32) return "caution";
  return "good";
}

/** Net irrigation need in mm: FAO-56 ET0 × crop coefficient minus 80% of rain. */
export function waterNeed(d: Day, crop: CropId, stage: "ini" | "mid" | "end") {
  return Math.max(0, d.et0 * KC[crop][stage] - 0.8 * d.rain);
}

export const weekday = (iso: string) =>
  new Date(iso + "T12:00:00").toLocaleDateString("en-GB", { weekday: "short" });
