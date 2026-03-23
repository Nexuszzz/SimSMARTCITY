import * as THREE from 'three'

export interface CameraMoveOptions {
  position: THREE.Vector3
  target: THREE.Vector3
  duration?: number
}

interface MoveState {
  startTime: number
  duration: number
  fromPosition: THREE.Vector3
  toPosition: THREE.Vector3
  fromTarget: THREE.Vector3
  toTarget: THREE.Vector3
  onComplete?: () => void
}

function easeInOutCubic(t: number) {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2
}

export class CameraDirector {
  private camera: THREE.PerspectiveCamera
  private currentTarget = new THREE.Vector3(0, 2, 0)
  private moveState: MoveState | null = null
  private queue: Array<CameraMoveOptions & { onComplete?: () => void }> = []
  private roaming = false

  constructor(camera: THREE.PerspectiveCamera) {
    this.camera = camera
  }

  setImmediate(position: THREE.Vector3, target: THREE.Vector3) {
    this.camera.position.copy(position)
    this.currentTarget.copy(target)
    this.camera.lookAt(target)
  }

  syncTarget(target: THREE.Vector3) {
    this.currentTarget.copy(target)
  }

  moveTo(options: CameraMoveOptions, onComplete?: () => void) {
    this.roaming = false
    this.moveState = {
      startTime: performance.now(),
      duration: options.duration ?? 2200,
      fromPosition: this.camera.position.clone(),
      toPosition: options.position.clone(),
      fromTarget: this.currentTarget.clone(),
      toTarget: options.target.clone(),
      onComplete,
    }
  }

  playSequence(sequence: CameraMoveOptions[]) {
    this.stop()
    this.roaming = true
    this.queue = sequence.map((step) => ({ ...step }))
    this.playNext()
  }

  stop() {
    this.roaming = false
    this.queue = []
    this.moveState = null
  }

  update() {
    if (!this.moveState) {
      this.camera.lookAt(this.currentTarget)
      return
    }

    const now = performance.now()
    const elapsed = Math.min(1, (now - this.moveState.startTime) / this.moveState.duration)
    const eased = easeInOutCubic(elapsed)

    this.camera.position.lerpVectors(this.moveState.fromPosition, this.moveState.toPosition, eased)
    this.currentTarget.lerpVectors(this.moveState.fromTarget, this.moveState.toTarget, eased)
    this.camera.lookAt(this.currentTarget)

    if (elapsed >= 1) {
      const callback = this.moveState.onComplete
      this.moveState = null
      callback?.()
      if (this.roaming) {
        this.playNext()
      }
    }
  }

  private playNext() {
    if (!this.queue.length) {
      this.roaming = false
      return
    }
    const next = this.queue.shift()!
    this.moveState = {
      startTime: performance.now(),
      duration: next.duration ?? 3000,
      fromPosition: this.camera.position.clone(),
      toPosition: next.position.clone(),
      fromTarget: this.currentTarget.clone(),
      toTarget: next.target.clone(),
      onComplete: next.onComplete,
    }
  }

  getTarget() {
    return this.currentTarget.clone()
  }
}
