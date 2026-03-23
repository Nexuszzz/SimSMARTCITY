# Component Structure

## App shell

- `src/App.vue`
  - loads local JSON data
  - tracks active mode, selected hotspot, loading state, and active zone
  - connects dashboard UI to the 3D viewport

## Main components

- `src/components/SceneViewport.vue`
  - mounts the Three.js renderer
  - exposes scene actions to the app shell
- `src/components/LoadingScreen.vue`
  - cinematic boot overlay for the single-city asset load
- `src/components/AppHeader.vue`
  - top title and system status strip
- `src/components/LeftPanel.vue`
  - overview summary and zone navigation
- `src/components/RightPanel.vue`
  - chart stack and alarm queue
- `src/components/FooterControls.vue`
  - overview, roaming, alarm, focus-zone, reset controls
- `src/components/DetailPopup.vue`
  - selected hotspot metrics and notes

## Scene modules

- `src/modules/scene/AssetManager.ts`
  - preloads the single GLB asset with progress reporting
- `src/modules/scene/SceneController.ts`
  - owns camera framing, city placement, hotspot generation, WSN links, and interaction
- `src/modules/camera/CameraDirector.ts`
  - lightweight camera tween system
- `src/modules/interaction/InteractionManager.ts`
  - raycasting for hotspot selection

## Data modules

- `src/modules/data/dataService.ts`
  - fetches local JSON files from `public/data/`
- `src/modules/data/types.ts`
  - shared contracts for devices, alarms, zones, cameras, and asset map
- `src/modules/ui/chartOptions.ts`
  - transforms local stats into ECharts configuration

## Data files

- `public/data/scene-asset-map.json`
  - one city asset plus overlay hotspot definitions
- `public/data/devices.json`
  - smart-city device status and metric mapping
- `public/data/alarms.json`
  - alarm feed for demo mode
- `public/data/stats.json`
  - city-wide KPIs and chart data
- `public/data/camera-points.json`
  - cinematic camera routes and focus points
- `public/data/zones.json`
  - storytelling districts for focus mode
