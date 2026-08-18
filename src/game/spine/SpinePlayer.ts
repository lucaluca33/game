import Phaser from 'phaser'
import type { GameScene } from '../scenes/GameScene'
import type { VirtualControls } from '../ui/VirtualControls'
import { SpineCharacter, type SpineCharDef } from './SpineCharacter'
import { EquipmentSystem } from './EquipmentSystem'

export type Dir8 = 'down' | 'downleft' | 'left' | 'upleft' | 'up' | 'upright' | 'right' | 'downright'

const DIR_LIST: Dir8[] = ['right', 'downright', 'down', 'downleft', 'left', 'upleft', 'up', 'upright']
const STEP_TIME = 200

export class SpinePlayer {
  private scene: GameScene
  private spineChar: SpineCharacter
  private equipment: EquipmentSystem
  private textureKey: string

  speed = 100
  facing: Dir8 = 'down'

  private cursors?: Phaser.Types.Input.Keyboard.CursorKeys
  private wasd: Record<string, Phaser.Input.Keyboard.Key> = {}
  private virtualControls: VirtualControls | null = null
  private stepTimer = 0
  private walkFrameIdx = 0
  private sprite!: Phaser.GameObjects.Image

  constructor(scene: GameScene, x: number, y: number) {
    this.scene = scene
    this.spineChar = new SpineCharacter()
    this.equipment = new EquipmentSystem(this.spineChar)
    this.textureKey = 'spine_player_' + Date.now()
    this.sprite = scene.add.image(x, y, 'pf_0').setDepth(10).setScale(0.36)
    this.setupKeys()
  }

  async loadSpine(def: SpineCharDef): Promise<void> {
    await this.spineChar.load(def)
    const c = this.spineChar.getCanvas()
    const tex = this.scene.textures.createCanvas(this.textureKey, c.width, c.height)
    if (tex) {
      tex.context.drawImage(c, 0, 0)
      tex.refresh()
    }
    this.sprite.setTexture(this.textureKey)
  }

  getEquipment(): EquipmentSystem { return this.equipment }

  setVirtualControls(vc: VirtualControls) { this.virtualControls = vc }

  private setupKeys() {
    const kb = this.scene.input?.keyboard
    if (!kb) return
    try {
      this.cursors = kb.createCursorKeys()
      this.wasd = { W: kb.addKey('W'), A: kb.addKey('A'), S: kb.addKey('S'), D: kb.addKey('D') }
    } catch {}
  }

  update(delta: number, x: number, y: number) {
    let vx = 0, vy = 0

    if (this.cursors) {
      if (this.cursors.left?.isDown || this.wasd.A?.isDown) vx = -1
      else if (this.cursors.right?.isDown || this.wasd.D?.isDown) vx = 1
      if (this.cursors.up?.isDown || this.wasd.W?.isDown) vy = -1
      else if (this.cursors.down?.isDown || this.wasd.S?.isDown) vy = 1
    }
    if (this.virtualControls) {
      if (this.virtualControls.dirX !== 0 || this.virtualControls.dirY !== 0) {
        vx = this.virtualControls.dirX
        vy = this.virtualControls.dirY
      }
    }

    const len = Math.sqrt(vx * vx + vy * vy)
    const wantingMove = len > 0.1

    if (wantingMove) {
      const angle = Math.atan2(vy, vx)
      let idx = Math.round(angle / (Math.PI / 4))
      if (idx < 0) idx += 8
      this.facing = DIR_LIST[idx]

      this.spineChar.setFlipX(this.facing === 'left' || this.facing === 'upleft' || this.facing === 'downleft')
      this.spineChar.setAnimation('walk', true)

      this.stepTimer += delta
      if (this.stepTimer >= STEP_TIME) {
        this.stepTimer -= STEP_TIME
        this.walkFrameIdx = (this.walkFrameIdx + 1) % 3
      }
    } else {
      this.spineChar.setAnimation('idle', true)
      this.stepTimer = 0
      this.walkFrameIdx = 0
    }

    this.spineChar.update(delta / 1000)

    if (this.spineChar.ready) {
      this.spineChar.render()
      const c = this.spineChar.getCanvas()
      const tex = this.scene.textures.get(this.textureKey)
      if (tex && tex.source[0]) {
        const src = tex.source[0] as any
        const ctx = src.context as CanvasRenderingContext2D | undefined
        if (ctx) {
          ctx.clearRect(0, 0, src.width, src.height)
          ctx.drawImage(c, 0, 0)
          if (typeof src.refresh === 'function') src.refresh()
          else if (typeof src.update === 'function') src.update()
        }
      }
    }

    this.sprite.setPosition(x, y)
  }

  getDisplayX(): number { return this.sprite.x }
  getDisplayY(): number { return this.sprite.y }
  destroy() { this.sprite?.destroy() }
}
