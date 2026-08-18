import * as spine from '@esotericsoftware/spine-canvas'

export type EquipmentSlot = 'head' | 'body' | 'legs' | 'weapon'

export interface SpineCharDef {
  skeletonPath: string
  atlasPath: string
  texturePath: string
  scale?: number
}

export class SpineCharacter {
  skeleton!: spine.Skeleton
  skeletonData!: spine.SkeletonData
  state!: spine.AnimationState
  stateData!: spine.AnimationStateData

  private offCanvas: HTMLCanvasElement
  private offCtx: CanvasRenderingContext2D
  private renderer: spine.SkeletonRenderer

  ready = false

  constructor() {
    this.offCanvas = document.createElement('canvas')
    this.offCanvas.width = 512
    this.offCanvas.height = 512
    this.offCtx = this.offCanvas.getContext('2d')!
    this.renderer = new spine.SkeletonRenderer(this.offCtx)
  }

  async load(def: SpineCharDef): Promise<void> {
    const [jsonText, atlasText, img] = await Promise.all([
      fetch(def.skeletonPath).then(r => r.text()),
      fetch(def.atlasPath).then(r => r.text()),
      new Promise<HTMLImageElement>((resolve, reject) => {
        const im = new Image()
        im.onload = () => resolve(im)
        im.onerror = () => reject(new Error('Failed to load image: ' + def.texturePath))
        im.src = def.texturePath
      }),
    ])

    const atlas = new spine.TextureAtlas(atlasText)
    const canvasTex = new spine.CanvasTexture(img)
    for (const page of atlas.pages) {
      page.setTexture(canvasTex)
    }

    const attachmentLoader = new spine.AtlasAttachmentLoader(atlas)
    const jsonLoader = new spine.SkeletonJson(attachmentLoader)
    jsonLoader.scale = def.scale ?? 1
    this.skeletonData = jsonLoader.readSkeletonData(jsonText)

    this.skeleton = new spine.Skeleton(this.skeletonData)
    this.skeleton.setupPoseSlots()

    this.stateData = new spine.AnimationStateData(this.skeletonData)
    this.stateData.defaultMix = 0.2
    this.state = new spine.AnimationState(this.stateData)
    this.state.setAnimation(0, 'idle', true)

    // Fixed canvas size, center skeleton
    this.offCanvas.width = 256
    this.offCanvas.height = 256
    this.skeleton.x = 128
    this.skeleton.y = 200
    this.skeleton.updateWorldTransform(spine.Physics.none)

    this.ready = true
  }

  setAnimation(name: string, loop: boolean = true) {
    if (!this.ready) return
    const current = this.state.tracks[0]
    if (current && current.animation?.name === name) return
    this.state.setAnimation(0, name, loop)
  }

  setFlipX(flip: boolean) {
    if (!this.ready) return
    this.skeleton.scaleX = flip ? -1 : 1
  }

  setEquip(slotName: string, attachmentName: string) {
    if (!this.ready) return
    this.skeleton.setAttachment(slotName, attachmentName || null)
  }

  update(deltaSec: number) {
    if (!this.ready) return
    this.state.update(deltaSec)
    this.state.apply(this.skeleton)
    this.skeleton.updateWorldTransform(spine.Physics.none)
  }

  render() {
    if (!this.ready) return
    this.offCtx.clearRect(0, 0, this.offCanvas.width, this.offCanvas.height)
    this.renderer.draw(this.skeleton)
  }

  private _warned = false

  getCanvas(): HTMLCanvasElement {
    return this.offCanvas
  }
}
