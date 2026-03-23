import type {
  AlarmRecord,
  CameraPoint,
  DeviceRecord,
  LoadedData,
  SceneAssetMapItem,
  StatsResponse,
  ZoneRecord,
} from './types'

async function readJson<T>(path: string): Promise<T> {
  const response = await fetch(path)
  if (!response.ok) {
    throw new Error(`Failed to load ${path}`)
  }
  return response.json() as Promise<T>
}

export async function loadDataBundle(): Promise<LoadedData> {
  const [stats, alarms, devices, cameraPoints, zones, assetMap] = await Promise.all([
    readJson<StatsResponse>('/data/stats.json'),
    readJson<AlarmRecord[]>('/data/alarms.json'),
    readJson<DeviceRecord[]>('/data/devices.json'),
    readJson<CameraPoint[]>('/data/camera-points.json'),
    readJson<ZoneRecord[]>('/data/zones.json'),
    readJson<SceneAssetMapItem[]>('/data/scene-asset-map.json'),
  ])

  return {
    stats,
    alarms,
    devices,
    cameraPoints,
    zones,
    assetMap,
  }
}
