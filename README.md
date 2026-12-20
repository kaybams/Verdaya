# FarmLens

Phone app for smallholder farmers: photograph a sick leaf, get the problem and a costed,
low-chemical (IPM) plan timed to local weather. Installable, works offline.

## Run
    npm install
    npm run dev        # http://localhost:5173
    npm run build      # static site in dist/, host anywhere (Netlify, Vercel, GitHub Pages)

## Deploy (one Cloudflare Worker serves the app and the AI endpoint)
Cloudflare dashboard > Workers & Pages > Create > Import a repository > this repo.
Deploy command: `npx wrangler deploy` (it runs `npm run build:cf` first).
Photo scans work straight away with Cloudflare's free Workers AI vision model (Llama 4 Scout, about 100 scans a day on the free allowance). For better accuracy, add the secret `ANTHROPIC_API_KEY` under Settings > Variables and Secrets and the server switches to Claude.

Limits: 10 scans a minute per IP (rate-limit binding); add a KV namespace bound as `SCANS`
for the 30-a-day limit. Set a monthly spend limit in the Anthropic console too.
Without the server, the offline symptom check and the sample scan still work.

## Where things are
- src/lib/kb.ts        knowledge base: 19 problems, 8 crops, IPM ladders, baselines
- src/lib/ai.ts        photo diagnosis, confidence floor, offline symptom matcher
- src/lib/plan.ts      plan and savings maths
- src/lib/weather.ts   Open-Meteo forecast, spray window, FAO-56 water need
- src/screens/         onboarding, home, scan, diagnosis and plan, fields, impact, log, settings
- server/worker.js     Cloudflare Worker AI proxy (key, limits, no storage)

Images in public/img are generated placeholders; replace with real field photos.

## Photo credits

- `public/img/field.jpg`: "A Maize Crop with beautiful Corn" by Emma Oruk, [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/), via [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:A_Maize_Crop_with_beautiful_Corn.jpg). Resized.
- `public/img/sample-leaf.jpg`: "Zea mays damaged by Spodoptera frugiperda (200218-0814)" by Wee Hong, [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/), via [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Zea_mays_damaged_by_Spodoptera_frugiperda_(200218-0814).jpg). Cropped and resized.
