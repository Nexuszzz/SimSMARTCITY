# Setup

## Stack

- Vue 3
- Vite
- TypeScript
- Three.js
- ECharts
- SCSS

## Local run

```bash
npm install
npm run dev
```

Open the Vite URL shown in terminal, usually `http://localhost:5173/`.

## Production build

```bash
npm run build
npm run preview
```

## Asset model

This version intentionally uses a single city asset only:

- `low_poly_city.glb`

The file is copied into the app build as:

- `/assets/city/low_poly_city.glb`

All smart city, IoT, and WSN storytelling is created through overlays, hotspots, camera framing, dashboard data, and local simulation logic.
