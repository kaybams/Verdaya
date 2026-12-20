import { CROPS, KB, type CropId } from "./kb";
import type { Diagnosis } from "./plan";
import type { Settings } from "./store";

/** Downscale a photo to max 1024px JPEG and return base64 (no data: prefix). */
export async function toJpegBase64(file: Blob, max = 1024): Promise<{ b64: string; url: string }> {
  const url = URL.createObjectURL(file);
  const img = await new Promise<HTMLImageElement>((res, rej) => {
    const i = new Image();
    i.onload = () => res(i);
    i.onerror = rej;
    i.src = url;
  });
  const s = Math.min(1, max / Math.max(img.width, img.height));
  const c = document.createElement("canvas");
  c.width = Math.round(img.width * s);
  c.height = Math.round(img.height * s);
  c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
  const dataUrl = c.toDataURL("image/jpeg", 0.85);
  return { b64: dataUrl.split(",")[1], url: dataUrl };
}

function prompt(crop: CropId, notes: string, lang: string) {
  const known = KB.filter((k) => k.crop === crop || crop === "other");
  return `You are an agronomist and plant pathologist supporting smallholder farmers in Nigeria and West Africa.
Look at the attached photo of a ${CROPS[crop]} plant. Farmer's note: "${notes.slice(0, 400)}".
Known problems for this crop (id: name): ${known.map((k) => k.id + ": " + k.name).join("; ") || "none"}.
Decide the single most likely cause. If it matches a known problem use its id, else kb_id null.
If the image is not a plant, or is too blurry to judge, set unclear true.
Reply with JSON only, no prose, with keys:
{"unclear":bool,"healthy":bool,"kb_id":string|null,"name":string,"scientific":string,"confidence":number 0-1,"severity":"low"|"medium"|"high","signs_seen":[up to 4 short strings],"alternatives":[up to 2 other possible causes],
"explanation":"2-3 short sentences for the farmer in ${lang}, plain words",
"plan":[only if kb_id is null: up to 5 objects {"type":"cultural"|"biological"|"botanical"|"chemical","action":string,"cost_ngn_per_ha":number}, cheapest and least toxic first, chemical last]}`;
}

/** Built-in AI server when the app is hosted on the FarmLens Cloudflare Worker (set at build time). */
const BUILTIN = import.meta.env.VITE_BUILTIN_AI === "1" ? "./api/diagnose" : "";
export const aiEndpoint = (s: Settings) => s.proxyUrl || BUILTIN;
export const hasAI = (s: Settings) => !!(aiEndpoint(s) || s.apiKey);

/** Minimum AI confidence before FarmLens gives a plan. */
export const MIN_CONFIDENCE = 0.45;

export class DiagnoseError extends Error {
  code: "no_key" | "unclear" | "network" | "api";
  constructor(code: DiagnoseError["code"], message: string) {
    super(message);
    this.code = code;
  }
}

/** Sends the photo to Claude (directly with the farmer's key, or via a proxy) and maps the answer to a Diagnosis. */
export async function diagnosePhoto(
  b64: string,
  photoUrl: string,
  crop: CropId,
  notes: string,
  s: Settings,
): Promise<Diagnosis> {
  if (!navigator.onLine) throw new DiagnoseError("network", "You are offline.");
  const text = prompt(crop, notes, s.lang);
  const body = {
    model: "claude-sonnet-5-5",
    max_tokens: 1200,
    messages: [
      {
        role: "user",
        content: [
          { type: "image", source: { type: "base64", media_type: "image/jpeg", data: b64 } },
          { type: "text", text },
        ],
      },
    ],
  };
  let res: Response;
  try {
    if (aiEndpoint(s)) {
      res = await fetch(aiEndpoint(s), { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
    } else if (s.apiKey) {
      res = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-api-key": s.apiKey,
          "anthropic-version": "2023-06-01",
          "anthropic-dangerous-direct-browser-access": "true",
        },
        body: JSON.stringify(body),
      });
    } else throw new DiagnoseError("no_key", "Add an AI key or proxy in Settings to scan photos.");
  } catch (e) {
    if (e instanceof DiagnoseError) throw e;
    throw new DiagnoseError("network", "Could not reach the AI service.");
  }
  if (res.status === 429) throw new DiagnoseError("api", "Daily scan limit reached. Try again tomorrow, or use the symptom check.");
  if (!res.ok) throw new DiagnoseError("api", `AI service error ${res.status}.`);
  const data = await res.json();
  const out: string = (data.content ?? []).map((c: { text?: string }) => c.text ?? "").join("");
  const m = out.match(/\{[\s\S]*\}/);
  if (!m) throw new DiagnoseError("api", "The AI answer could not be read.");
  const r = JSON.parse(m[0]);
  if (r.unclear) throw new DiagnoseError("unclear", "The photo was hard to read.");
  const kbId = r.kb_id && KB.some((k) => k.id === r.kb_id) ? String(r.kb_id) : null;
  // Below this confidence the app does not advise: it asks for a retake or the symptom check.
  if (!r.healthy && Number(r.confidence) < MIN_CONFIDENCE) throw new DiagnoseError("unclear", "FarmLens is not sure what this is.");
  return {
    source: "photo",
    crop,
    healthy: !!r.healthy,
    kbId,
    name: String(r.name ?? "Unknown problem"),
    scientific: r.scientific ? String(r.scientific) : undefined,
    confidence: Math.max(0, Math.min(1, Number(r.confidence) || 0.5)),
    severity: ["low", "medium", "high"].includes(r.severity) ? r.severity : "medium",
    signs: Array.isArray(r.signs_seen) ? r.signs_seen.slice(0, 4).map(String) : [],
    alternatives: Array.isArray(r.alternatives)
      ? r.alternatives
          .slice(0, 2)
          .map(String)
          // Models sometimes answer with knowledge-base ids; show the farmer the name.
          .map((a: string) => KB.find((k) => k.id === a)?.name ?? a)
          .filter((a: string) => a.toLowerCase() !== String(r.name ?? "").toLowerCase())
      : [],
    explanation: String(r.explanation ?? ""),
    photo: photoUrl,
    aiPlan: Array.isArray(r.plan)
      ? r.plan
          // Doses and products come only from the vetted knowledge base, never from the AI.
          .filter((x: { type: string }) => x.type !== "chemical")
          .slice(0, 5)
          .map((x: { type: string; action: string; cost_ngn_per_ha: number }) => ({
          type: ["cultural", "biological", "botanical", "chemical"].includes(x.type) ? x.type : "cultural",
          action: String(x.action ?? ""),
          cost: Number(x.cost_ngn_per_ha) || 0,
        }))
      : undefined,
  } as Diagnosis;
}

/** Offline matcher: scores known problems for a crop by ticked symptoms. */
export function matchSymptoms(crop: CropId, checked: string[]) {
  return KB.filter((k) => k.crop === crop)
    .map((k) => {
      const hit = k.sym.filter((s) => checked.includes(s)).length;
      return { k, hit, score: checked.length ? (hit / k.sym.length) * 0.6 + (hit / checked.length) * 0.4 : 0 };
    })
    .filter((x) => x.hit)
    .sort((a, b) => b.score - a.score)
    .slice(0, 3);
}

export const SAMPLE: Diagnosis = {
  source: "sample",
  crop: "maize",
  kbId: "faw",
  name: "Fall armyworm",
  scientific: "Spodoptera frugiperda",
  confidence: 0.86,
  severity: "medium",
  signs: ["Windowpane holes", "Frass in whorl", "Ragged leaves"],
  alternatives: ["Stem borer"],
  explanation:
    "Your maize has fall armyworm caterpillars feeding in the whorl. The damage is still on young leaves, so cheap whorl treatments can work if you start this week.",
  photo: "./img/sample-leaf.jpg",
};
