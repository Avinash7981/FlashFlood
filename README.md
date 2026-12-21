# FlashGuard AI

[Run the flood scenario simulator](https://flashguard-avinash7981.onrender.com)

FlashGuard is an educational model of how rainfall and soil saturation can change flood scores and response priorities across three fictional villages.

**This simulation cannot issue emergency alerts or establish safe evacuation routes.** All hosted inputs are examples. Follow official local instructions during an emergency.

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
