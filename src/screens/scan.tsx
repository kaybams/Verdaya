import { ChevronDown, ImageUp, KeyRound, ListChecks, RotateCcw, Sparkles, X, Zap, ZapOff } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Drawer,
  DrawerDescription,
  DrawerHeader,
  DrawerPanel,
  DrawerPopup,
  DrawerTitle,
} from "@/components/ui/drawer";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { Toggle } from "@/components/ui/toggle";
import { go, Pill, Screen, TopBar } from "@/components/shell";
import { DiagnoseError, diagnosePhoto, hasAI, matchSymptoms, SAMPLE, toJpegBase64 } from "@/lib/ai";
import { useDiag } from "@/lib/diag-context";
import { CROPS, KB, type CropId } from "@/lib/kb";
import { useSettings } from "@/lib/store";
import { cn } from "@/lib/utils";

function CropDrawer({ open, onOpenChange, value, onPick }: { open: boolean; onOpenChange: (o: boolean) => void; value: CropId; onPick: (c: CropId) => void }) {
  return (
    <Drawer open={open} onOpenChange={onOpenChange}>
      <DrawerPopup>
        <DrawerHeader>
          <DrawerTitle>Which crop is this?</DrawerTitle>
          <DrawerDescription>FarmLens checks the pests and diseases of this crop first.</DrawerDescription>
        </DrawerHeader>
        <DrawerPanel>
          <div className="grid grid-cols-2 gap-2 pb-4">
            {(Object.keys(CROPS) as CropId[]).map((c) => (
              <Button
                key={c}
                size="xl"
                variant={c === value ? "default" : "secondary"}
                className="h-12 rounded-xl"
                onClick={() => {
                  onPick(c);
                  onOpenChange(false);
                }}
              >
                {CROPS[c]}
              </Button>
            ))}
          </div>
        </DrawerPanel>
      </DrawerPopup>
    </Drawer>
  );
}

export function Scan() {
  const [s, set] = useSettings();
  const { setDiag } = useDiag();
  const video = useRef<HTMLVideoElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [camErr, setCamErr] = useState("");
  const [torch, setTorch] = useState(false);
  const [shot, setShot] = useState<Blob | null>(null);
  const [shotUrl, setShotUrl] = useState("");
  const [notes, setNotes] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [cropOpen, setCropOpen] = useState(false);
  const [needKey, setNeedKey] = useState(false);

  useEffect(() => {
    if (shot) return;
    let stop = false;
    (async () => {
      try {
        if (!navigator.mediaDevices?.getUserMedia) throw new Error("no camera api");
        const st = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: "environment" }, width: { ideal: 1920 }, height: { ideal: 1080 } },
          audio: false,
        });
        if (stop) return st.getTracks().forEach((t) => t.stop());
        streamRef.current = st;
        if (video.current) {
          video.current.srcObject = st;
          await video.current.play().catch(() => {});
        }
        setCamErr("");
      } catch {
        setCamErr("Camera is not available here. Pick a photo from your gallery instead.");
      }
    })();
    return () => {
      stop = true;
      streamRef.current?.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    };
  }, [shot]);

  const toggleTorch = async () => {
    const t = streamRef.current?.getVideoTracks()[0];
    try {
      // torch is supported on most Android phones
      await t?.applyConstraints({ advanced: [{ torch: !torch } as MediaTrackConstraintSet] });
      setTorch(!torch);
    } catch {
      setErr("This phone does not allow the flash from the browser.");
    }
  };

  const capture = () => {
    const v = video.current;
    if (!v || !v.videoWidth) return fileRef.current?.click();
    const c = document.createElement("canvas");
    c.width = v.videoWidth;
    c.height = v.videoHeight;
    c.getContext("2d")!.drawImage(v, 0, 0);
    c.toBlob((b) => b && takePhoto(b), "image/jpeg", 0.92);
  };
  const takePhoto = (b: Blob) => {
    setShot(b);
    setShotUrl(URL.createObjectURL(b));
    setErr("");
  };

  const diagnose = async () => {
    if (!shot) return;
    if (!hasAI(s)) return setNeedKey(true);
    setBusy(true);
    setErr("");
    try {
      const { b64, url } = await toJpegBase64(shot);
      const d = await diagnosePhoto(b64, url, s.crop, notes, s);
      setDiag(d);
      go("diagnosis");
    } catch (e) {
      const de = e as DiagnoseError;
      setErr(
        de.code === "unclear"
          ? "The photo was hard to read. Retake it in daylight, close to one affected leaf."
          : de.code === "network"
            ? "No internet. Use the offline symptom check, or try again when you have signal."
            : de.message || "Diagnosis failed. Try again.",
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="relative mx-auto flex h-dvh max-w-md flex-col overflow-hidden bg-black">
      <div className="relative flex-1 overflow-hidden">
        {shot ? (
          <img src={shotUrl} alt="Your leaf photo" className="absolute inset-0 size-full object-cover" />
        ) : (
          <video ref={video} playsInline muted className="absolute inset-0 size-full object-cover" />
        )}
        {!shot && camErr && (
          <div className="absolute inset-0 grid place-items-center p-8 text-center text-muted-foreground">{camErr}</div>
        )}
        <div className="absolute inset-x-0 top-0 flex items-center justify-between px-4 pt-safe">
          <Button aria-label="Close" size="icon-xl" variant="secondary" className="rounded-full bg-background/60 backdrop-blur" onClick={() => go("home")}>
            <X />
          </Button>
          <button
            type="button"
            onClick={() => setCropOpen(true)}
            className="flex min-h-11 items-center gap-1.5 rounded-full bg-primary px-4 font-semibold text-primary-foreground"
          >
            {CROPS[s.crop]} <ChevronDown className="size-4" />
          </button>
          <Button aria-label="Flash" size="icon-xl" variant="secondary" className="rounded-full bg-background/60 backdrop-blur" onClick={toggleTorch} disabled={!!shot}>
            {torch ? <Zap /> : <ZapOff />}
          </Button>
        </div>
        {!shot && !camErr && (
          <>
            <div aria-hidden className="pointer-events-none absolute top-1/2 left-1/2 size-[min(72vw,290px)] -translate-x-1/2 -translate-y-[58%]">
              {["top-0 left-0 border-t-[5px] border-l-[5px] rounded-tl-2xl", "top-0 right-0 border-t-[5px] border-r-[5px] rounded-tr-2xl", "bottom-0 left-0 border-b-[5px] border-l-[5px] rounded-bl-2xl", "bottom-0 right-0 border-b-[5px] border-r-[5px] rounded-br-2xl"].map((c) => (
                <span key={c} className={cn("absolute size-10 border-primary", c)} />
              ))}
            </div>
            <div className="absolute bottom-5 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-background/70 px-3.5 py-2.5 font-medium text-[13px] backdrop-blur">
              Fill the frame with one sick leaf, in daylight
            </div>
          </>
        )}
      </div>

      <div className="flex flex-col gap-4 rounded-t-[32px] bg-background px-5 pt-5 pb-safe">
        {shot ? (
          <>
            <Input size="lg" placeholder="Anything else you noticed? (optional)" value={notes} onChange={(e) => setNotes(e.target.value)} />
            {err && <p className="text-destructive-foreground text-sm" aria-live="polite">{err}</p>}
            <div className="flex gap-2 pb-4">
              <Button size="xl" variant="secondary" className="h-14 rounded-full" onClick={() => { setShot(null); setErr(""); }} disabled={busy}>
                <RotateCcw /> Retake
              </Button>
              <Button size="xl" className="h-14 flex-1 rounded-full text-base" onClick={diagnose} loading={busy}>
                Diagnose
              </Button>
            </div>
          </>
        ) : (
          <>
            <div className="flex justify-center gap-6 font-medium text-sm">
              <span className="flex min-h-11 items-center text-primary">Photo</span>
              <button type="button" className="min-h-11 text-muted-foreground" onClick={() => go("symptoms")}>Symptoms</button>
              <button type="button" className="min-h-11 text-muted-foreground" onClick={() => { setDiag(SAMPLE); go("diagnosis"); }}>Sample</button>
            </div>
            {err && <p className="text-center text-destructive-foreground text-sm">{err}</p>}
            <div className="flex items-center justify-between px-6 pb-6">
              <Button aria-label="Choose from gallery" size="icon-xl" variant="secondary" className="size-13 rounded-2xl" onClick={() => fileRef.current?.click()}>
                <ImageUp />
              </Button>
              <button type="button" aria-label="Take photo" onClick={capture} className="grid size-21 place-items-center rounded-full border-4 border-foreground transition active:scale-95">
                <span className="size-16 rounded-full bg-primary" />
              </button>
              <Button aria-label="Offline symptom check" size="icon-xl" variant="secondary" className="size-13 rounded-full" onClick={() => go("symptoms")}>
                <ListChecks />
              </Button>
            </div>
          </>
        )}
        <input ref={fileRef} type="file" accept="image/*" capture="environment" hidden onChange={(e) => { const f = e.target.files?.[0]; if (f) takePhoto(f); e.target.value = ""; }} />
      </div>

      {busy && (
        <div className="absolute inset-0 z-20 grid place-items-center bg-background/70 backdrop-blur-sm">
          <div className="flex flex-col items-center gap-3 text-center">
            <Spinner className="size-8 text-primary" />
            <p className="font-medium">Looking at the leaf…</p>
          </div>
        </div>
      )}

      <CropDrawer open={cropOpen} onOpenChange={setCropOpen} value={s.crop} onPick={(c) => set({ crop: c })} />

      <Drawer open={needKey} onOpenChange={setNeedKey}>
        <DrawerPopup>
          <DrawerHeader>
            <DrawerTitle>Photo AI is not set up yet</DrawerTitle>
            <DrawerDescription>
              Photo diagnosis uses Claude's vision model. Add a key or a FarmLens server in Settings, or keep going without it.
            </DrawerDescription>
          </DrawerHeader>
          <DrawerPanel>
            <div className="flex flex-col gap-2 pb-6">
              <Button size="xl" className="h-12 rounded-full" onClick={() => go("settings")}><KeyRound /> Add AI key</Button>
              <Button size="xl" variant="secondary" className="h-12 rounded-full" onClick={() => go("symptoms")}><ListChecks /> Offline symptom check</Button>
              <Button size="xl" variant="ghost" className="h-12 rounded-full" onClick={() => { setDiag({ ...SAMPLE, photo: shotUrl || SAMPLE.photo }); go("diagnosis"); }}><Sparkles /> See a sample result</Button>
            </div>
          </DrawerPanel>
        </DrawerPopup>
      </Drawer>
    </div>
  );
}

export function Symptoms() {
  const [s, set] = useSettings();
  const { setDiag } = useDiag();
  const crop = s.crop === "other" ? "maize" : s.crop;
  const [checked, setChecked] = useState<string[]>([]);
  const syms = [...new Set(KB.filter((k) => k.crop === crop).flatMap((k) => k.sym))];
  const matches = matchSymptoms(crop, checked);

  return (
    <Screen>
      <TopBar title="Symptom check" subtitle="Works offline. Tick what you see." back="scan" />
      <div className="flex flex-col gap-5 px-5">
        <div className="no-scrollbar -mx-5 flex gap-2 overflow-x-auto px-5">
          {(Object.keys(CROPS) as CropId[]).filter((c) => c !== "other").map((c) => (
            <Toggle
              key={c}
              variant="outline"
              pressed={crop === c}
              onPressedChange={() => { set({ crop: c }); setChecked([]); }}
              className="h-10 shrink-0 rounded-full px-4 data-pressed:border-primary data-pressed:bg-primary dark:data-pressed:bg-primary data-pressed:text-primary-foreground"
            >
              {CROPS[c]}
            </Toggle>
          ))}
        </div>
        <div className="flex flex-wrap gap-2">
          {syms.map((x) => (
            <Toggle
              key={x}
              variant="outline"
              pressed={checked.includes(x)}
              onPressedChange={(p) => setChecked((c) => (p ? [...c, x] : c.filter((y) => y !== x)))}
              className="h-auto min-h-11 rounded-2xl px-3.5 py-2 text-left whitespace-normal data-pressed:border-primary data-pressed:bg-primary/12 dark:data-pressed:bg-primary/12 data-pressed:text-primary"
            >
              {x}
            </Toggle>
          ))}
        </div>
        <div className="flex flex-col gap-2">
          <h2 className="font-semibold text-[17px]">Most likely</h2>
          {checked.length === 0 && <p className="text-muted-foreground text-sm">Tick at least one sign above.</p>}
          {checked.length > 0 && matches.length === 0 && (
            <p className="text-muted-foreground text-sm">No match. Try a photo scan or ask your extension officer.</p>
          )}
          {matches.map(({ k, hit, score }, i) => (
            <button
              type="button"
              key={k.id}
              onClick={() => {
                setDiag({
                  source: "symptoms",
                  crop: k.crop,
                  kbId: k.id,
                  name: k.name,
                  scientific: k.sci,
                  confidence: Math.min(0.9, 0.35 + score * 0.55),
                  severity: "medium",
                  signs: checked.filter((c) => k.sym.includes(c)),
                  alternatives: matches.filter((m) => m.k.id !== k.id).map((m) => m.k.name),
                  explanation: "",
                });
                go("diagnosis");
              }}
              className={cn("flex items-center gap-3 rounded-2xl border bg-card p-4 text-left", i === 0 && "border-primary/50")}
            >
              <div className="min-w-0 flex-1">
                <div className="font-semibold">{k.name}</div>
                <div className="truncate text-muted-foreground text-[13px] italic">{k.sci}</div>
                <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-muted">
                  <div className="h-full rounded-full bg-primary" style={{ width: `${Math.round(score * 100)}%` }} />
                </div>
              </div>
              <Pill variant="outline" dot={false}>{hit}/{k.sym.length} signs</Pill>
            </button>
          ))}
        </div>
      </div>
    </Screen>
  );
}
