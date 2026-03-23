export type DeviceStatus = 'normal' | 'warning' | 'alarm'
export type DemoMode = 'overview' | 'roaming' | 'alarm' | 'focus-zone' | 'object-detail'

export interface SceneAssetMapItem {
  object_id: string
  label: string
  asset_path: string
  category: string
  status_capable: boolean
  clickable: boolean
  default_scale: number
  placement_role: string
  zone: string
  notes: string
  normalized_position?: [number, number, number]
  connection_ids?: string[]
}

export interface DeviceMetricSummary {
  [key: string]: number | string
}

export interface DeviceRecord {
  device_id: string
  name: string
  type: string
  zone: string
  status: DeviceStatus
  metric_summary: DeviceMetricSummary
  object_id: string
}

export interface AlarmRecord {
  id: string
  severity: DeviceStatus
  title: string
  device_id: string
  zone: string
  timestamp: string
  description: string
}

export interface CameraPoint {
  id: string
  position: [number, number, number]
  target: [number, number, number]
  duration: number
  mode: string
  description: string
}

export interface ZoneRecord {
  id: string
  label: string
  description: string
  status: DeviceStatus
  focus_camera_id: string
  accent: string
}

export interface StatsResponse {
  cityName: string
  overview: {
    districts: number
    population_demo: number
    active_devices: number
    online_devices: number
    warning_devices: number
    alarm_devices: number
    network_health: number
    energy_efficiency: number
    wsn_coverage: number
    command_latency_ms: number
  }
  charts: {
    deviceStatus: Array<{ name: string; value: number }>
    sensorHealthTrend: number[]
    airQualityTrend: number[]
    gatewayConnectivity: number[]
    districtSummary: Array<{ name: string; value: number }>
  }
}

export interface LoadedData {
  stats: StatsResponse
  alarms: AlarmRecord[]
  devices: DeviceRecord[]
  cameraPoints: CameraPoint[]
  zones: ZoneRecord[]
  assetMap: SceneAssetMapItem[]
}

export interface SelectedObjectInfo {
  objectId: string
  label: string
  category: string
  zone: string
  status: DeviceStatus | 'info'
  type: string
  metrics: DeviceMetricSummary
  notes: string
}
