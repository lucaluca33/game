import Phaser from 'phaser'
import { PLAYER_FRAME_MAP } from '../scenes/BootScene'
import type { GameScene } from '../scenes/GameScene'
import type { VirtualControls } from '../ui/VirtualControls'
import { EquipmentSystem } from './EquipmentSystem'

export type Dir8 = 'down' | 'downleft' | 'left' | 'upleft' | 'up' | 'upright' | 'right' | 'downright'

const DIR_LIST: Dir8[] = ['right', 'downright', 'down', 'downleft', 'left', 'upleft', 'up', 'upright']
const STEP_TIME = 200

export class SpinePlayer extends Phaser.GameObjects.Sprite {
  private equipment: EquipmentSystem

  speed = 100
  facing: Dir8 = 'down'

  private cursors?: Phaser.Types.Input.Keyboard.CursorKeys
  private wasd: Record<string, Phaser.Input.Keyboard.Key> = {}
  private virtualControls: VirtualControls | null = null
  private stepTimer = 0
  private walkFrameIdx = 0

  constructor(scene: GameScene, x: number, y: number) {
    super(scene, x, y, 'pf_0')
    this.scene.add.existing(this)
    this.equipment = new EquipmentSystem()
    this.setupKeys()
  }

  private setupKeys() {
    const kb = this.scene.input?.keyboard
    if (!kb) return
    try {
      this.cursors = kb.createCursorKeys()
      this.wasd = {
        W: kb.addKey('W'), A: kb.addKey('A'),
        S: kb.addKey('S'), D: kb.addKey('D'),
      }
    } catch {}
  }

  update(delta: number) {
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
      this.updateFacing(vx, vy)

      this.stepTimer += delta
      if (this.stepTimer >= STEP_TIME) {
        this.stepTimer -= STEP_TIME
        this.walkFrameIdx = (this.walkFrameIdx + 1) % 3
      }
      this.drawCurrentFrame()
    } else {
      this.walkFrameIdx = 0
      this.drawCurrentFrame()
    }
  }

  private drawCurrentFrame() {
    const frames = PLAYER_FRAME_MAP[this.facing]
    if (!frames) return

    const isMoving = this.walkFrameIdx > 0
    const frameKey = isMoving ? frames[this.walkFrameIdx] : frames[0]

    this.setTexture(frameKey)
  }

  private updateFacing(vx: number, vy: number) {
    if (Math.abs(vx) > 0.1 || Math.abs(vy) > 0.1) {
      const angle = Math.atan2(vy, vx)
      let idx = Math.round(angle / (Math.PI / 4))
      if (idx < 0) idx += 8
      this.facing = DIR_LIST[idx]
    }
  }

  setVirtualControls(vc: VirtualControls) { this.virtualControls = vc }
  getEquipment() { return this.equipment }
  getDisplayX(): number { return this.x }
  getDisplayY(): number { return this.y }
  destroy() { super.destroy() }
}