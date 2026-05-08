# Air Quality Insight Website

A Next.js dashboard for top 10 Indian cities that shows AQI trends and ML-driven reasons for deterioration.

## Features

- City-wise AQI snapshot and pollutant cards (PM2.5, PM10, NO2, SO2)
- 30-day AQI trend chart
- ML-based deterioration risk and human-readable reason strings
- Data pipeline for ingestion, feature generation, and model training

## Tech Stack

- Next.js (App Router, TypeScript)
- Recharts for visualization
- Random Forest (`ml-random-forest`) for deterioration predictions

## Project Scripts

- `npm run dev` - run local app
- `npm run fetch-data` - ingest air-quality data (fallback synthetic dataset if API URL not provided)
- `npm run prepare-features` - derive AQI and deterioration features
- `npm run train-model` - train model and generate insights
- `npm run refresh-data` - run full data/model pipeline
- `npm run lint` - lint checks
- `npm run build` - production build

## Data Source

Primary reference dataset: [City and location wise ambient air quality](https://www.data.gov.in/catalog/city-and-location-wise-ambient-air-quality)

Optionally set `AIR_QUALITY_API_URL` to a machine-readable endpoint for this dataset or a compatible API shape.

## Local Setup

1. Install dependencies:
   - `npm install`
2. Prepare data + model artifacts:
   - `npm run refresh-data`
3. Start development server:
   - `npm run dev`

## Vercel Deployment

This repo includes `vercel.json` with build command:

- `npm run refresh-data && npm run build`

So every deployment regenerates data artifacts (`public/data/*.json`) before building.

Recommended deployment flow:

1. Import project in Vercel
2. Set framework to Next.js (auto-detected)
3. (Optional) Set `AIR_QUALITY_API_URL` in Vercel environment variables
4. Deploy

## Validation Checklist

- `npm run refresh-data` succeeds
- `npm run lint` passes
- `npm run build` passes
- API routes respond:
  - `/api/cities`
  - `/api/insights?city=Delhi`
