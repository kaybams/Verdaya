# Verdaya

**A crop doctor for smallholder farmers.** Photograph one sick leaf and Verdaya names the pest or disease, gives the cheapest low-chemical (IPM) plan, times any spraying to the local weather, and shows the naira and pesticide it saves.

Built for Nigerian smallholders first, as part of an application to the SUSTAGRI Erasmus Mundus master in sustainable agriculture.

**Try it:** https://verdaya.bamidelekay.workers.dev (works best on a phone; on Android, open it in Chrome and choose *Install app*).

**Project page:** https://kaybams.github.io/Verdaya/

<p>
  <img src="docs/screenshots/1-welcome.png" width="180" alt="Welcome screen">
  <img src="docs/screenshots/2-home.png" width="180" alt="Home with weather and savings">
  <img src="docs/screenshots/3-diagnosis.png" width="180" alt="Diagnosis of fall armyworm">
  <img src="docs/screenshots/4-plan.png" width="180" alt="Low-chemical treatment plan with savings">
</p>

## What it does

- **Diagnose from a photo.** A vision model names the problem from a closed list of 19 pests and diseases across 8 crops, says how sure it is, and says when it is unsure instead of guessing.
- **Plan with the least chemical.** Each problem has an IPM ladder: scout and remove first, then biological and cultural control, and a NAFDAC-registered product only when the damage passes the action threshold. The AI never gives pesticide doses.
- **Spray at the right time.** Open-Meteo hourly forecasts give today's spray window (rain chance under 40%, wind 3 to 15 km/h, under 32 °C) and the daily water need from FAO-56 evapotranspiration.
- **Count the savings.** Each plan is priced against calendar spraying at the farmer's own prices, and the season log tracks money saved, pesticide avoided and spray days saved.
- **Works offline.** An installable PWA with an offline symptom checklist. Everything the farmer enters stays on their phone.

## How it is built

| Part | Tech |
|---|---|
| App | React 19, TypeScript, Vite, Tailwind CSS v4, coss ui components, PWA (Workbox) |
| AI server | One Cloudflare Worker (`server/worker.js`) that serves the app and `/api/diagnose`. It uses Cloudflare Workers AI (Llama 4 Scout, free tier) by default, or Claude when an `ANTHROPIC_API_KEY` secret is set. It rate-limits by IP and stores nothing. |
| Weather | Open-Meteo forecast and geocoding APIs (free, no key) |
| Android | Trusted Web Activity wrapper for Google Play |

Key files:

- `src/lib/kb.ts`: knowledge base with 19 problems, 8 crops, IPM ladders and cost baselines
- `src/lib/ai.ts`: photo diagnosis, confidence floor and offline symptom matcher
- `src/lib/plan.ts`: plan and savings maths
- `src/lib/weather.ts`: forecast, spray window and FAO-56 water need
- `src/screens/`: splash and onboarding, home, scan, diagnosis and plan, fields, impact, log, settings

## Run it yourself

```sh
npm install
npm run dev      # http://localhost:5173
```

Photo diagnosis needs the server. To deploy your own: in the Cloudflare dashboard go to Workers & Pages, Create, Import a repository, and pick this repo. The deploy command is `npx wrangler deploy`. Photo scans then work on the free Workers AI allowance (about 100 a day). Secrets go in the Worker's Variables and Secrets settings, never in the code.

## Privacy

Photos are sent to the server only to get a diagnosis and are not stored. Location is rounded to about 1 km before it goes to the weather service. See the [privacy policy](https://verdaya.bamidelekay.workers.dev/privacy).

## Photo credits

- `public/img/field.jpg`: "A Maize Crop with beautiful Corn" by Emma Oruk, [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/), via [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:A_Maize_Crop_with_beautiful_Corn.jpg). Resized.
- `public/img/sample-leaf.jpg`: "Zea mays damaged by Spodoptera frugiperda (200218-0814)" by Wee Hong, [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/), via [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Zea_mays_damaged_by_Spodoptera_frugiperda_(200218-0814).jpg). Cropped and resized.
