import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { AssetManager, type AssetLoadProgress } from './AssetManager'
import { CameraDirector } from '../camera/CameraDirector'
import { InteractionManager } from '../interaction/InteractionManager'
import type {
  CameraPoint,
  DeviceRecord,
  DeviceStatus,
  LoadedData,
  SelectedObjectInfo,
} from '../data/types'

interface SceneControllerOptions {
  container: HTMLElement
  data: LoadedData
  onSelect?: (info: SelectedObjectInfo | null) => void
}

interface HotspotVisual {
  group: THREE.Group
  ring: THREE.Mesh
  core: THREE.Mesh
  beam: THREE.Mesh
  light: THREE.PointLight
  halo: THREE.Mesh
}

interface FlowPulse {
  curve: THREE.CatmullRomCurve3
  pulse: THREE.Mesh
  speed: number
  offset: number
}

const STATUS_COLORS: Record<DeviceStatus, number> = {
  normal: 0x47dcff,
  warning: 0xffc45a,
  alarm: 0xff566f,
}

export class SceneController {
  private container: HTMLElement
  private data: LoadedData
  private onSelect?: (info: SelectedObjectInfo | null) => void

  private scene = new THREE.Scene()
  private renderer: THREE.WebGLRenderer
  private camera: THREE.PerspectiveCamera
  private controls: OrbitControls
  private assetManager = new AssetManager()
  private cameraDirector: CameraDirector
  private interaction: InteractionManager
  private resizeObserver: ResizeObserver
  private animationHandle = 0
  private clock = new THREE.Clock()

  private cityRoot: THREE.Group | null = null
  private cityBox = new THREE.Box3()
  private citySize = new THREE.Vector3(18, 8, 18)
  private cityCenter = new THREE.Vector3(0, 3, 0)
  private citySpan = 18
  private cityHeight = 8
  private cityFloatBase = 0

  private deviceMap = new Map<string, DeviceRecord>()
  private objectRoots = new Map<string, THREE.Object3D>()
  private hotspotVisuals = new Map<string, HotspotVisual>()
  private hotspotPositions = new Map<string, THREE.Vector3>()
  private flowPulses: FlowPulse[] = []
  private selectionHalo: THREE.Mesh | null = null
  private activeObjectId: string | null = null
  private zoneFocusIndex = 0
  private modeTimer = 0
  private adaptiveDpr = 1
  private fpsSamples: number[] = []
  private fpsAccumulator = 0
  private lastFrameTime = performance.now()

  constructor(options: SceneControllerOptions) {
    this.container = options.container
    this.data = options.data
    this.onSelect = options.onSelect
    this.deviceMap = new Map(this.data.devices.map((device) => [device.object_id, device]))

    this.camera = new THREE.PerspectiveCamera(42, 1, 0.1, 300)
    this.camera.position.set(24, 18, 24)

    this.renderer = this.createRenderer()
    this.adaptiveDpr = Math.min(window.devicePixelRatio, 1.05)
    this.renderer.setPixelRatio(this.adaptiveDpr)
    this.renderer.outputColorSpace = THREE.SRGBColorSpace
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping
    this.renderer.toneMappingExposure = 1
    this.renderer.shadowMap.enabled = false
    this.container.appendChild(this.renderer.domElement)

    this.controls = new OrbitControls(this.camera, this.renderer.domElement)
    this.controls.enableDamping = true
    this.controls.enablePan = false
    this.controls.maxDistance = 48
    this.controls.minDistance = 10
    this.controls.target.set(0, 3, 0)

    this.cameraDirector = new CameraDirector(this.camera)
    this.cameraDirector.setImmediate(this.camera.position.clone(), new THREE.Vector3(0, 3, 0))
    this.interaction = new InteractionManager(this.renderer.domElement, this.camera)
    this.resizeObserver = new ResizeObserver(() => this.resize())
    this.resizeObserver.observe(this.container)

    this.renderer.domElement.addEventListener('click', this.handleClick)
    this.renderer.domElement.addEventListener('pointermove', this.handlePointerMove)
  }

  private createRenderer() {
    const attempts: Array<THREE.WebGLRendererParameters> = [
      { antialias: false, alpha: true, powerPreference: 'high-performance' },
      { antialias: false, alpha: true, powerPreference: 'low-power' },
      { antialias: false, alpha: false, powerPreference: 'default' },
      { antialias: false, alpha: false },
    ]

    let lastError: unknown = null
    for (const options of attempts) {
      try {
        const renderer = new THREE.WebGLRenderer(options)
        renderer.domElement.addEventListener('webglcontextlost', (event) => {
          event.preventDefault()
        })
        return renderer
      } catch (error) {
        lastError = error
      }
    }

    throw new Error(`Unable to create WebGL renderer: ${String(lastError)}`)
  }

  async init(onLoading?: (progress: AssetLoadProgress) => void) {
    this.setupSceneShell()
    await this.assetManager.preload(this.data.assetMap, onLoading)
    this.buildScene()
    this.resize()
    this.playIntro()
    this.animate()
  }

  dispose() {
    cancelAnimationFrame(this.animationHandle)
    window.clearTimeout(this.modeTimer)
    this.resizeObserver.disconnect()
    this.controls.dispose()
    this.renderer.domElement.removeEventListener('click', this.handleClick)
    this.renderer.domElement.removeEventListener('pointermove', this.handlePointerMove)
    this.renderer.dispose()
    this.container.removeChild(this.renderer.domElement)
  }

  playOverview() {
    window.clearTimeout(this.modeTimer)
    const point = this.findCameraPoint('overview-hero')
    if (!point) return
    const resolved = this.resolveCameraPoint(point)
    this.controls.enabled = true
    this.cameraDirector.syncTarget(this.controls.target.clone())
    this.cameraDirector.moveTo(resolved, () => {
      this.controls.target.copy(resolved.target)
      this.cameraDirector.syncTarget(this.controls.target.clone())
    })
  }

  playRoaming() {
    window.clearTimeout(this.modeTimer)
    const sequence = this.data.cameraPoints
      .filter((point) => point.mode === 'roaming')
      .map((point) => this.resolveCameraPoint(point))
    this.controls.enabled = false
    this.cameraDirector.syncTarget(this.controls.target.clone())
    this.cameraDirector.playSequence(sequence)
    const totalDuration = sequence.reduce((sum, item) => sum + (item.duration ?? 0), 0)
    this.modeTimer = window.setTimeout(() => {
      this.controls.enabled = true
      this.cameraDirector.syncTarget(this.controls.target.clone())
    }, totalDuration + 120)
  }

  applyAlarmPreset() {
    window.clearTimeout(this.modeTimer)
    this.clearStatuses()
    const ranked = [...this.data.devices].sort((a, b) => this.statusRank(b.status) - this.statusRank(a.status))
    const critical = ranked.find((device) => device.status === 'alarm') ?? ranked.find((device) => device.status === 'warning')
    if (critical) {
      const alarmPoint = this.findCameraPoint('alarm-air-quality')
      if (alarmPoint && critical.object_id === 'air_quality_node') {
        const resolved = this.resolveCameraPoint(alarmPoint)
        this.controls.enabled = true
        this.cameraDirector.syncTarget(this.controls.target.clone())
        this.cameraDirector.moveTo(resolved, () => {
          this.controls.target.copy(resolved.target)
          this.cameraDirector.syncTarget(this.controls.target.clone())
        })
      } else {
        this.focusObject(critical.object_id)
      }
    }
  }

  focusNextZone() {
    const zones = this.data.zones
    if (!zones.length) return
    const zone = zones[this.zoneFocusIndex % zones.length]
    this.zoneFocusIndex += 1
    this.focusZone(zone.id)
  }

  focusZone(zoneId: string) {
    window.clearTimeout(this.modeTimer)
    const zone = this.data.zones.find((entry) => entry.id === zoneId)
    if (!zone) return
    const point = this.findCameraPoint(zone.focus_camera_id)
    if (!point) return
    const resolved = this.resolveCameraPoint(point)
    this.controls.enabled = true
    this.cameraDirector.syncTarget(this.controls.target.clone())
    this.cameraDirector.moveTo(resolved, () => {
      this.controls.target.copy(resolved.target)
      this.cameraDirector.syncTarget(this.controls.target.clone())
    })
  }

  resetView() {
    window.clearTimeout(this.modeTimer)
    const point = this.findCameraPoint('reset-home')
    if (!point) return
    this.activeObjectId = null
    this.onSelect?.(null)
    if (this.selectionHalo) this.selectionHalo.visible = false
    const resolved = this.resolveCameraPoint(point)
    this.controls.enabled = true
    this.cameraDirector.syncTarget(this.controls.target.clone())
    this.cameraDirector.moveTo(resolved, () => {
      this.controls.target.copy(resolved.target)
      this.cameraDirector.syncTarget(this.controls.target.clone())
    })
  }

  focusObject(objectId: string) {
    window.clearTimeout(this.modeTimer)
    const position = this.hotspotPositions.get(objectId)
    if (!position) return
    const offset = new THREE.Vector3(this.citySpan * 0.38, this.cityHeight * 0.32 + 1.4, this.citySpan * 0.4)
    const target = position.clone().add(new THREE.Vector3(0, 0.6, 0))
    this.controls.enabled = true
    this.cameraDirector.syncTarget(this.controls.target.clone())
    this.cameraDirector.moveTo(
      {
        position: position.clone().add(offset),
        target,
        duration: 2000,
      },
      () => {
        this.controls.target.copy(target)
        this.cameraDirector.syncTarget(this.controls.target.clone())
      },
    )
    this.emitSelection(objectId)
  }

  getObjectScreenPosition(objectId: string) {
    const root = this.objectRoots.get(objectId)
    if (!root) return null
    const position = new THREE.Vector3()
    root.getWorldPosition(position)
    position.project(this.camera)
    const rect = this.renderer.domElement.getBoundingClientRect()
    return {
      x: ((position.x + 1) / 2) * rect.width,
      y: ((-position.y + 1) / 2) * rect.height,
      visible: position.z < 1 && position.z > -1,
    }
  }

  getHotspotScreenStates() {
    return this.data.assetMap
      .filter((item) => item.placement_role === 'hotspot')
      .map((item) => {
        const visual = this.objectRoots.get(item.object_id)
        const device = this.deviceMap.get(item.object_id)
        if (!visual) return null
        const world = new THREE.Vector3()
        visual.getWorldPosition(world)
        world.project(this.camera)
        const rect = this.renderer.domElement.getBoundingClientRect()
        return {
          objectId: item.object_id,
          label: item.label,
          status: device?.status ?? 'normal',
          x: ((world.x + 1) / 2) * rect.width,
          y: ((-world.y + 1) / 2) * rect.height,
          visible: world.z < 1 && world.z > -1,
        }
      })
      .filter(Boolean)
  }

  private setupSceneShell() {
    this.scene.background = new THREE.Color(0x030a12)
    this.scene.fog = new THREE.FogExp2(0x05111b, 0.018)

    const hemi = new THREE.HemisphereLight(0xa7d7ff, 0x031019, 1.15)
    const sun = new THREE.DirectionalLight(0xd9f4ff, 0.95)
    sun.position.set(18, 26, 14)

    const rimA = new THREE.PointLight(0x1ce1ff, 0.95, 60, 2)
    rimA.position.set(-26, 16, 18)
    const rimB = new THREE.PointLight(0x72ffc3, 0.55, 46, 2)
    rimB.position.set(22, 9, -20)

    const floor = new THREE.Mesh(
      new THREE.CircleGeometry(36, 64),
      new THREE.MeshStandardMaterial({
        color: 0x061018,
        roughness: 0.96,
        metalness: 0.18,
        transparent: true,
        opacity: 0.92,
      }),
    )
    floor.rotation.x = -Math.PI / 2
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(14, 30, 72),
      new THREE.MeshBasicMaterial({ color: 0x0e3448, transparent: true, opacity: 0.42, side: THREE.DoubleSide }),
    )
    ring.rotation.x = -Math.PI / 2
    ring.position.y = 0.01

    const grid = new THREE.GridHelper(60, 40, 0x2de1ff, 0x16394b)
    grid.position.y = 0.02
    ;(grid.material as THREE.Material).transparent = true
    ;(grid.material as THREE.Material).opacity = 0.16

    this.scene.add(hemi, sun, rimA, rimB, floor, ring, grid)
    this.selectionHalo = new THREE.Mesh(
      new THREE.TorusGeometry(0.7, 0.06, 12, 48),
      new THREE.MeshBasicMaterial({ color: 0x7defff, transparent: true, opacity: 0.85 }),
    )
    this.selectionHalo.rotation.x = Math.PI / 2
    this.selectionHalo.visible = false
    this.scene.add(this.selectionHalo)
    this.spawnAtmosphereParticles()
  }

  private buildScene() {
    this.buildCityAsset()
    this.buildHotspots()
    this.buildNetworkFlows()
    this.clearStatuses()
    this.interaction.setClickableObjects(Array.from(this.objectRoots.entries()))
  }

  private buildCityAsset() {
    const cityItem = this.data.assetMap.find((item) => item.placement_role === 'city-root')
    if (!cityItem) throw new Error('City root asset definition is missing')

    const city = this.assetManager.instantiate(cityItem.asset_path)
    const rawBox = new THREE.Box3().setFromObject(city)
    const rawSize = rawBox.getSize(new THREE.Vector3())
    const maxDim = Math.max(rawSize.x, rawSize.z)
    const scale = maxDim > 0 ? cityItem.default_scale / maxDim : 1
    city.scale.setScalar(scale)
    city.rotation.y = -0.58

    let box = new THREE.Box3().setFromObject(city)
    const center = box.getCenter(new THREE.Vector3())
    city.position.sub(center)
    box = new THREE.Box3().setFromObject(city)
    city.position.y -= box.min.y
    city.position.y += 0.18

    city.traverse((child) => {
      if (!(child instanceof THREE.Mesh)) return
      const materials = Array.isArray(child.material) ? child.material : [child.material]
      materials.forEach((material) => {
        const typed = material as THREE.MeshStandardMaterial
        typed.roughness = Math.min(typed.roughness ?? 1, 0.92)
        typed.metalness = Math.min(typed.metalness ?? 0.15, 0.28)
        if (typed.color) {
          typed.color.offsetHSL(0, 0.02, 0.01)
        }
      })
    })

    this.scene.add(city)
    this.cityRoot = city
    this.cityFloatBase = city.position.y
    this.cityBox.setFromObject(city)
    this.citySize = this.cityBox.getSize(new THREE.Vector3())
    this.cityCenter = this.cityBox.getCenter(new THREE.Vector3())
    this.citySpan = Math.max(this.citySize.x, this.citySize.z)
    this.cityHeight = this.citySize.y

    const platformGlow = new THREE.Mesh(
      new THREE.CylinderGeometry(this.citySpan * 0.68, this.citySpan * 0.75, 0.5, 48),
      new THREE.MeshStandardMaterial({
        color: 0x0b1f2b,
        emissive: 0x0f3144,
        emissiveIntensity: 0.45,
        roughness: 0.9,
        metalness: 0.15,
        transparent: true,
        opacity: 0.65,
      }),
    )
    platformGlow.position.set(0, 0.12, 0)
    platformGlow.receiveShadow = true
    this.scene.add(platformGlow)
  }

  private buildHotspots() {
    const hotspots = this.data.assetMap.filter((item) => item.placement_role === 'hotspot')
    hotspots.forEach((item) => {
      const position = this.resolveNormalizedPosition(item.normalized_position ?? [0.5, 0.3, 0.5])
      const visual = this.createHotspotVisual(item.object_id, position)
      visual.group.userData.objectId = item.object_id
      visual.group.userData.label = item.label
      this.scene.add(visual.group)
      this.objectRoots.set(item.object_id, visual.group)
      this.hotspotVisuals.set(item.object_id, visual)
      this.hotspotPositions.set(item.object_id, position)
    })
  }

  private buildNetworkFlows() {
    const created = new Set<string>()
    const hotspots = this.data.assetMap.filter((item) => item.placement_role === 'hotspot')

    hotspots.forEach((item) => {
      const origin = this.hotspotPositions.get(item.object_id)
      if (!origin) return
      for (const targetId of item.connection_ids ?? []) {
        const key = [item.object_id, targetId].sort().join(':')
        if (created.has(key)) continue
        created.add(key)
        const target = this.hotspotPositions.get(targetId)
        if (!target) continue

        const mid = origin.clone().lerp(target, 0.5)
        mid.y += this.cityHeight * 0.22
        const curve = new THREE.CatmullRomCurve3([origin, mid, target])
        const points = curve.getPoints(32)
        const geometry = new THREE.BufferGeometry().setFromPoints(points)
        const line = new THREE.Line(
          geometry,
          new THREE.LineBasicMaterial({ color: 0x2acfff, transparent: true, opacity: 0.38 }),
        )
        this.scene.add(line)

        const pulse = new THREE.Mesh(
          new THREE.SphereGeometry(0.09, 12, 12),
          new THREE.MeshBasicMaterial({ color: 0x6cfff0 }),
        )
        this.scene.add(pulse)
        this.flowPulses.push({
          curve,
          pulse,
          speed: 0.15 + Math.random() * 0.08,
          offset: Math.random(),
        })
      }
    })
  }

  private createHotspotVisual(objectId: string, position: THREE.Vector3): HotspotVisual {
    const status = this.deviceMap.get(objectId)?.status ?? 'normal'
    const color = STATUS_COLORS[status]
    const group = new THREE.Group()
    group.position.copy(position)

    const halo = new THREE.Mesh(
      new THREE.RingGeometry(0.24, 0.42, 32),
      new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.34, side: THREE.DoubleSide }),
    )
    halo.rotation.x = -Math.PI / 2

    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.36, 0.045, 10, 42),
      new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.92 }),
    )
    ring.rotation.x = Math.PI / 2

    const core = new THREE.Mesh(
      new THREE.SphereGeometry(0.13, 16, 16),
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        emissive: color,
        emissiveIntensity: 1.25,
        roughness: 0.2,
        metalness: 0.4,
      }),
    )
    core.position.y = 0.22

    const beam = new THREE.Mesh(
      new THREE.CylinderGeometry(0.035, 0.11, 1.35, 10),
      new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.22 }),
    )
    beam.position.y = 0.64

    const light = new THREE.PointLight(color, 1.5, 6, 2)
    light.position.y = 0.65

    group.add(halo, ring, beam, core, light)
    return { group, ring, core, beam, light, halo }
  }

  private resolveNormalizedPosition(point: [number, number, number]) {
    const x = THREE.MathUtils.lerp(this.cityBox.min.x, this.cityBox.max.x, point[0])
    const y = this.cityBox.min.y + this.cityHeight * point[1]
    const z = THREE.MathUtils.lerp(this.cityBox.min.z, this.cityBox.max.z, point[2])
    return new THREE.Vector3(x, y, z)
  }

  private resolveCameraPoint(point: CameraPoint) {
    const position = this.cityCenter.clone().add(
      new THREE.Vector3(point.position[0] * this.citySpan, point.position[1] * this.cityHeight + 2, point.position[2] * this.citySpan),
    )
    const target = new THREE.Vector3(
      THREE.MathUtils.lerp(this.cityBox.min.x, this.cityBox.max.x, point.target[0]),
      this.cityBox.min.y + this.cityHeight * point.target[1],
      THREE.MathUtils.lerp(this.cityBox.min.z, this.cityBox.max.z, point.target[2]),
    )
    return {
      position,
      target,
      duration: point.duration,
    }
  }

  private clearStatuses() {
    for (const device of this.data.devices) {
      this.setHotspotStatus(device.object_id, device.status)
    }
  }

  private setHotspotStatus(objectId: string, status: DeviceStatus) {
    const visual = this.hotspotVisuals.get(objectId)
    if (!visual) return
    const color = STATUS_COLORS[status]
    ;(visual.ring.material as THREE.MeshBasicMaterial).color.setHex(color)
    ;(visual.halo.material as THREE.MeshBasicMaterial).color.setHex(color)
    ;(visual.beam.material as THREE.MeshBasicMaterial).color.setHex(color)
    ;(visual.core.material as THREE.MeshStandardMaterial).emissive.setHex(color)
    visual.light.color.setHex(color)
    visual.light.intensity = status === 'alarm' ? 2.1 : status === 'warning' ? 1.5 : 1.1
  }

  private emitSelection(objectId: string | null) {
    this.activeObjectId = objectId
    if (!objectId) {
      if (this.selectionHalo) this.selectionHalo.visible = false
      this.onSelect?.(null)
      return
    }

    const asset = this.data.assetMap.find((item) => item.object_id === objectId)
    const device = this.deviceMap.get(objectId)
    const position = this.hotspotPositions.get(objectId)
    if (!asset || !device || !position) return

    if (this.selectionHalo) {
      this.selectionHalo.visible = true
      this.selectionHalo.position.copy(position.clone().setY(this.cityBox.min.y + 0.08))
    }

    this.onSelect?.({
      objectId,
      label: asset.label,
      category: asset.category,
      zone: asset.zone,
      status: device.status,
      type: device.type,
      metrics: device.metric_summary,
      notes: asset.notes,
    })
  }

  private playIntro() {
    const first = this.findCameraPoint('intro-wide')
    const second = this.findCameraPoint('overview-hero')
    if (!first || !second) return
    this.controls.enabled = false
    this.cameraDirector.syncTarget(this.controls.target.clone())
    this.cameraDirector.moveTo(this.resolveCameraPoint(first), () => {
      this.cameraDirector.moveTo(this.resolveCameraPoint(second), () => {
        this.controls.enabled = true
        this.controls.target.copy(this.resolveCameraPoint(second).target)
        this.cameraDirector.syncTarget(this.controls.target.clone())
      })
    })
  }

  private spawnAtmosphereParticles() {
    const geometry = new THREE.BufferGeometry()
    const count = 48
    const positions = new Float32Array(count * 3)
    for (let i = 0; i < count; i += 1) {
      const radius = 10 + Math.random() * 20
      const angle = Math.random() * Math.PI * 2
      positions[i * 3] = Math.cos(angle) * radius
      positions[i * 3 + 1] = 4 + Math.random() * 18
      positions[i * 3 + 2] = Math.sin(angle) * radius
    }
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3))
    const material = new THREE.PointsMaterial({ color: 0x78dfff, size: 0.07, transparent: true, opacity: 0.34 })
    const particles = new THREE.Points(geometry, material)
    this.scene.add(particles)
  }

  private statusRank(status: DeviceStatus) {
    return status === 'alarm' ? 3 : status === 'warning' ? 2 : 1
  }

  private findCameraPoint(id: string) {
    return this.data.cameraPoints.find((point) => point.id === id)
  }

  private handleClick = (event: MouseEvent) => {
    const objectId = this.interaction.pick(event.clientX, event.clientY)
    if (!objectId) {
      this.emitSelection(null)
      return
    }
    this.focusObject(objectId)
  }

  private handlePointerMove = (event: PointerEvent) => {
    const objectId = this.interaction.pick(event.clientX, event.clientY)
    this.renderer.domElement.style.cursor = objectId ? 'pointer' : 'default'
  }

  private animate = () => {
    this.animationHandle = requestAnimationFrame(this.animate)
    if (document.hidden) return
    const now = performance.now()
    const frameDelta = Math.max((now - this.lastFrameTime) / 1000, 0.0001)
    this.lastFrameTime = now
    const elapsed = this.clock.getElapsedTime()

    if (this.cityRoot) {
      this.cityRoot.position.y = this.cityFloatBase + Math.sin(elapsed * 0.6) * 0.05
    }

    for (const [objectId, visual] of this.hotspotVisuals.entries()) {
      const device = this.deviceMap.get(objectId)
      const factor = device?.status === 'alarm' ? 1.45 : device?.status === 'warning' ? 1.15 : 0.95
      const pulse = 1 + Math.sin(elapsed * (2.4 + factor)) * 0.18 * factor
      visual.ring.scale.setScalar(pulse)
      visual.halo.scale.setScalar(1 + Math.cos(elapsed * 2.1) * 0.12 * factor)
      visual.core.position.y = 0.2 + Math.sin(elapsed * 1.8 + factor) * 0.04
      ;(visual.halo.material as THREE.MeshBasicMaterial).opacity = 0.18 + Math.abs(Math.sin(elapsed * 2.8)) * 0.2 * factor
    }

    this.flowPulses.forEach((flow) => {
      const t = (elapsed * flow.speed + flow.offset) % 1
      flow.pulse.position.copy(flow.curve.getPointAt(t))
    })

    if (this.selectionHalo && this.selectionHalo.visible) {
      this.selectionHalo.rotation.z += 0.015
      this.selectionHalo.scale.setScalar(1 + Math.sin(elapsed * 3.4) * 0.05)
    }

    this.fpsAccumulator += 1
    if (this.fpsAccumulator % 45 === 0) {
      this.adjustPerformance(1 / frameDelta)
    }

    this.cameraDirector.update()
    if (this.controls.enabled) {
      this.controls.update()
      this.cameraDirector.syncTarget(this.controls.target.clone())
    }
    this.renderer.render(this.scene, this.camera)
  }

  private resize() {
    const width = Math.max(this.container.clientWidth, 1)
    const height = Math.max(this.container.clientHeight, 1)
    this.camera.aspect = width / height
    this.camera.updateProjectionMatrix()
    this.renderer.setSize(width, height)
  }

  private adjustPerformance(fps: number) {
    this.fpsSamples.push(fps)
    if (this.fpsSamples.length > 12) {
      this.fpsSamples.shift()
    }
    const average = this.fpsSamples.reduce((sum, value) => sum + value, 0) / this.fpsSamples.length
    let nextDpr = this.adaptiveDpr
    if (average < 42) {
      nextDpr = Math.max(0.72, this.adaptiveDpr - 0.08)
    } else if (average > 57) {
      nextDpr = Math.min(Math.min(window.devicePixelRatio, 1.05), this.adaptiveDpr + 0.04)
    }
    if (Math.abs(nextDpr - this.adaptiveDpr) > 0.03) {
      this.adaptiveDpr = nextDpr
      this.renderer.setPixelRatio(this.adaptiveDpr)
      this.resize()
    }
  }
}
