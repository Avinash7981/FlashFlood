# FlashGuard AI

[Run the flood scenario simulator](https://flashguard-avinash7981.onrender.com)

Change rainfall and soil saturation to see how flood scores and response priorities shift across three fictional villages.

![FlashGuard AI — The simulation plots village scores on OpenStreetMap and ranks response priorities.](docs/screenshots/flashguard.png)

*The simulation plots village scores on OpenStreetMap and ranks response priorities.*

**This simulation cannot issue emergency alerts or establish safe evacuation routes.** All hosted inputs are examples. Follow official local instructions during an emergency.

## Technology stack

| Layer | Technology | Role |
| --- | --- | --- |
| Dashboard | Next.js 16, React 19 and TypeScript | Serve the training interface and API on Render |
| Interface | Tailwind CSS 4, Lucide and SWR | Style controls and refresh village data |
| Map | MapLibre GL JS 6 and OpenStreetMap | Draw interactive locations over raster tiles |
| Simulation | Next.js App Router | Calculate scenario scores from example inputs |
| Optional spatial service | FastAPI, SQLAlchemy, GeoAlchemy2 and PostGIS | Support the separate Python prototype |

## How it works

The [API handler](frontend/src/app/api/[...path]/route.ts) supplies village scores through `/api/risk`, alert examples through `/api/alerts` and response rankings through `/api/priorities`. The [risk map](frontend/src/components/map/RiskMap.tsx) connects each village to its catchment details. Select a marker with the mouse or keyboard to explore the factors behind a score.

A scenario submits two multipliers to `/api/scenarios/run`. Compare each village with its own baseline. Acknowledging an alert changes browser cookie state and sends no notification to responders.

## Try a scenario

1. Open **Scenarios**. Run the baseline with both multipliers at 1.
2. Increase rainfall to 1.3 and saturation to 1.1, then run it again.
3. Compare the score changes and priority ranks. **Risk Map** shows locations, and **Alerts** lets you acknowledge an example alert in your own browser.

## How scores work

The hosted calculation combines normalized rainfall (40%), soil saturation (35%), slope (15%) and historical susceptibility (10%). Priority also considers exposure, vulnerability and a time factor. These are illustrative weights. They have not been validated for operational forecasting.

## Run the public version locally

Use Node.js 22 and npm.

```sh
cd frontend
npm ci
npm run build -- --webpack
npm start
```

Open [localhost](http://localhost:3000/). Next.js serves the dashboard and same-origin API. The simulator is implemented in `frontend/src/app/api/[...path]/route.ts`. No database or third-party credentials are required for this version.

## Check the API

```sh
curl http://localhost:3000/api/dashboard/summary
curl -H 'Content-Type: application/json' \
  -d '{"rainfall_modifier":1.3,"saturation_modifier":1.1}' \
  http://localhost:3000/api/scenarios/run
```

The scenario request returns three rows with baseline and adjusted scores. The separate Python prototype under `backend/` uses FastAPI, PostgreSQL and PostGIS. Its data ingestion and routing features are outside the hosted simulation. Its seed script drops and recreates tables, so use a disposable database only.

## Checks and troubleshooting

Open Risk Map, select Village A and look for **Catchment Summary**. If WebGL is unavailable, use the village controls. Missing background tiles can indicate a blocked OpenStreetMap request. The browser requests standard tiles directly without an API key. Follow the [tile usage policy](https://operations.osmfoundation.org/policies/tiles/) and use a dedicated provider for heavy traffic. Check the API separately using the commands above. At baseline the adjusted scores should equal the originals. With increased rainfall, check all three rows for changes.
