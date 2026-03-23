import * as THREE from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import type { SceneAssetMapItem } from '../data/types'

export interface AssetLoadProgress {
  loaded: number
  total: number
  percent: number
  current: string
}

export class AssetManager {
  private loader = new GLTFLoader()
  private cache = new Map<string, THREE.Group>()

  async preload(
    assets: SceneAssetMapItem[],
    onProgress?: (progress: AssetLoadProgress) => void,
  ): Promise<void> {
    const unique = Array.from(new Map(assets.map((item) => [item.asset_path, item])).values())
    const total = unique.length
    let finished = 0

    for (const item of unique) {
      const scene = await this.loadWithProgress(item.asset_path, item.label, total, finished, onProgress)
      this.cache.set(item.asset_path, scene)
      finished += 1
      onProgress?.({
        loaded: finished,
        total,
        percent: Math.round((finished / total) * 100),
        current: item.label,
      })
    }
  }

  instantiate(path: string) {
    const template = this.cache.get(path)
    if (!template) {
      throw new Error(`Asset not preloaded: ${path}`)
    }

    const clone = template.clone(true)
    clone.traverse((child) => {
      if (!(child instanceof THREE.Mesh)) return
      child.castShadow = false
      child.receiveShadow = false
      if (Array.isArray(child.material)) {
        child.material = child.material.map((material) => material.clone())
      } else if (child.material) {
        child.material = child.material.clone()
      }
    })
    return clone
  }

  private loadWithProgress(
    path: string,
    current: string,
    total: number,
    finished: number,
    onProgress?: (progress: AssetLoadProgress) => void,
  ): Promise<THREE.Group> {
    return new Promise((resolve, reject) => {
      this.loader.load(
        path,
        (gltf) => {
          const scene = gltf.scene
          scene.traverse((child) => {
            if (!(child instanceof THREE.Mesh)) return
            child.castShadow = false
            child.receiveShadow = false
            if (Array.isArray(child.material)) {
              child.material = child.material.map((material) => material.clone())
            } else if (child.material) {
              child.material = child.material.clone()
            }
          })
          resolve(scene)
        },
        (event) => {
          const assetRatio = event.total ? event.loaded / event.total : 0
          const ratio = (finished + assetRatio) / total
          onProgress?.({
            loaded: finished,
            total,
            percent: Math.round(ratio * 100),
            current,
          })
        },
        (error) => reject(error),
      )
    })
  }
}
