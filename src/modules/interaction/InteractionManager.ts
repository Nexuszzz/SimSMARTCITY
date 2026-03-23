import * as THREE from 'three'

export class InteractionManager {
  private raycaster = new THREE.Raycaster()
  private pointer = new THREE.Vector2()
  private root: HTMLElement
  private camera: THREE.Camera
  private clickableRoots = new Map<string, THREE.Object3D>()

  constructor(root: HTMLElement, camera: THREE.Camera) {
    this.root = root
    this.camera = camera
  }

  setClickableObjects(entries: Array<[string, THREE.Object3D]>) {
    this.clickableRoots = new Map(entries)
  }

  pick(clientX: number, clientY: number): string | null {
    const rect = this.root.getBoundingClientRect()
    this.pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1
    this.pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1

    this.raycaster.setFromCamera(this.pointer, this.camera)
    const targets = Array.from(this.clickableRoots.values())
    const hits = this.raycaster.intersectObjects(targets, true)
    if (!hits.length) return null

    let current: THREE.Object3D | null = hits[0].object
    while (current) {
      const objectId = current.userData.objectId as string | undefined
      if (objectId) return objectId
      current = current.parent
    }

    return null
  }
}
