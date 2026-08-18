import Phaser from 'phaser'
import type { GameScene } from '../scenes/GameScene'
import type { VirtualControls } from '../ui/VirtualControls'
import { PLAYER_FRAME_MAP } from '../scenes/BootScene'

export type Dir8 = 'down' | 'downleft' | 'left' | 'upleft' | 'up' | 'upright' | 'right' | 'downright'

const DIR_LIST: Dir8[] = ['right', 'downright', 'down', 'downleft', 'left', 'upleft', 'up', 'upright']
const STEP_TIME = 200

export class Player extends Phaser.Physics.Arcade.Sprite {
  speed = 100
  facing: Dir8 = 'down'

  private cursors?: Phaser.Types.Input.Keyboard.CursorKeys
  private wasd: Record<string, Phaser.Input.Keyboard.Key> = {}
  private virtualControls: VirtualControls | null = null

  private stepTimer = 0
  private walkFrameIdx = 0

  constructor(scene: GameScene, x: number, y: number) {
    super(scene, x, y, 'pf_0')
    scene.add.existing(this)
    scene.physics.add.existing(this)

    this.setDepth(10)
    this.setScale(0.36)
    this.setSize(150, 180)
    this.setOffset(82, 180)
    this.setCollideWorldBounds(true)

    this.setupKeys()
  }

  setVirtualControls(vc: VirtualControls) {
    this.virtualControls = vc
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

  handleMovement(delta: number) {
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

      const nx = vx / len, ny = vy / len
      this.setVelocity(nx * this.speed, ny * this.speed)
      this.setTexture(PLAYER_FRAME_MAP[this.facing][this.walkFrameIdx])

    } else {
      this.setVelocity(0, 0)
      this.stepTimer = 0
      this.walkFrameIdx = 0
      this.setTexture(PLAYER_FRAME_MAP[this.facing][0])
    }
  }

  private updateFacing(vx: number, vy: number) {
    if (Math.abs(vx) > 0.1 || Math.abs(vy) > 0.1) {
      const angle = Math.atan2(vy, vx)
      let idx = Math.round(angle / (Math.PI / 4))
      if (idx < 0) idx += 8
      this.facing = DIR_LIST[idx]
    }
  }
}
