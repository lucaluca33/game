import Phaser from 'phaser'

export class VirtualControls {
  scene: Phaser.Scene

  dirX = 0
  dirY = 0
  attackPressed = false

  private joyPtr: number | null = null

  // d-pad
  private pad!: Phaser.GameObjects.Container
  private padBg!: Phaser.GameObjects.Arc
  private thumb!: Phaser.GameObjects.Arc
  private arrows: Phaser.GameObjects.Text[] = []
  private R = 64

  // attack
  private atkBtn!: Phaser.GameObjects.Arc
  private atkLbl!: Phaser.GameObjects.Text
  private ax = 0
  private ay = 0
  private aR = 36

  private items: Phaser.GameObjects.GameObject[] = []

  constructor(scene: Phaser.Scene) {
    this.scene = scene
    this.build()
    this.bind()
  }

  private build() {
    this.items.forEach(o => o.destroy())
    this.items = []

    const W = this.scene.scale.width
    const H = this.scene.scale.height

    this.R = Math.min(68, Math.min(W, H) * 0.16)
    this.aR = this.R * 0.58
    this.ax = W - this.aR - 32
    this.ay = H - this.aR - 32

    // D-pad base circle
    this.padBg = this.scene.add.circle(0, 0, this.R, 0x000000, 0.35)
      .setStrokeStyle(2, 0xffffff, 0.4)

    // Cross lines
    const lw = this.R * 0.22
    const cu = this.scene.add.rectangle(0, -this.R * 0.22, lw, this.R * 0.56, 0xffffff, 0.15)
    const cd = this.scene.add.rectangle(0, this.R * 0.22, lw, this.R * 0.56, 0xffffff, 0.15)
    const cl = this.scene.add.rectangle(-this.R * 0.22, 0, this.R * 0.56, lw, 0xffffff, 0.15)
    const cr = this.scene.add.rectangle(this.R * 0.22, 0, this.R * 0.56, lw, 0xffffff, 0.15)

    // 8 direction arrows
    const arrowChars = ['\u2191','\u2197','\u2192','\u2198','\u2193','\u2199','\u2190','\u2196']
    this.arrows = []
    const arrowR = this.R * 0.78
    const arrowSz = Math.round(this.R * 0.28)
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI * 2) / 8 - Math.PI / 2
      const t = this.scene.add.text(Math.cos(a) * arrowR, Math.sin(a) * arrowR, arrowChars[i], {
        fontSize: arrowSz + 'px', color: '#fff', fontFamily: 'monospace',
      }).setOrigin(0.5).setAlpha(0.2)
      this.arrows.push(t)
    }

    // Thumb
    this.thumb = this.scene.add.circle(0, 0, this.R * 0.22, 0xffffff, 0.45)
      .setStrokeStyle(2, 0xffffff, 0.7)

    this.pad = this.scene.add.container(-200, -200, [
      this.padBg, cu, cd, cl, cr, ...this.arrows, this.thumb,
    ]).setScrollFactor(0).setDepth(200).setVisible(false)
    this.items.push(this.pad)

    // Attack button
    const atkBg = this.scene.add.circle(0, 0, this.aR, 0xe74c3c, 0.2)
      .setStrokeStyle(2, 0xe74c3c, 0.4)
    this.atkBtn = atkBg
    this.atkLbl = this.scene.add.text(0, 0, 'ATK', {
      fontSize: Math.round(this.aR * 0.5) + 'px',
      color: '#fff', fontFamily: 'monospace', fontStyle: 'bold',
    }).setOrigin(0.5).setAlpha(0.5)

    const atkC = this.scene.add.container(this.ax, this.ay, [atkBg, this.atkLbl])
      .setScrollFactor(0).setDepth(200)
    atkC.setSize(this.aR * 2.5, this.aR * 2.5)
    atkC.setInteractive()
    this.items.push(atkC)

    atkC.on('pointerdown', () => {
      this.attackPressed = true
      this.atkBtn.setFillStyle(0xff6b6b, 0.5)
      this.atkLbl.setAlpha(1)
    })
    atkC.on('pointerup', () => {
      this.attackPressed = false
      this.atkBtn.setFillStyle(0xe74c3c, 0.2)
      this.atkLbl.setAlpha(0.5)
    })
    atkC.on('pointerupoutside', () => {
      this.attackPressed = false
      this.atkBtn.setFillStyle(0xe74c3c, 0.2)
      this.atkLbl.setAlpha(0.5)
    })
  }

  private bind() {
    this.scene.input.on('pointerdown', (p: Phaser.Input.Pointer) => {
      if (this.joyPtr !== null) return
      // Don't steal the attack button's pointer
      const dx = p.x - this.ax, dy = p.y - this.ay
      if (Math.sqrt(dx * dx + dy * dy) < this.aR * 2.5) return

      // Only activate in left half + bottom half of screen
      const W = this.scene.scale.width
      const H = this.scene.scale.height
      if (p.x > W * 0.5 || p.y < H * 0.4) return

      this.joyPtr = p.id
      this.pad.setPosition(p.x, p.y).setVisible(true)
      this.dirX = 0
      this.dirY = 0
      this.thumb.setPosition(0, 0)
      this.highlight(-1)
    })

    this.scene.input.on('pointermove', (p: Phaser.Input.Pointer) => {
      if (p.id !== this.joyPtr) return

      // Get offset from pad center
      const cx = this.pad.x, cy = this.pad.y
      const dx = p.x - cx
      const dy = p.y - cy
      const dist = Math.sqrt(dx * dx + dy * dy)
      const dead = this.R * 0.15

      if (dist < dead) {
        this.dirX = 0
        this.dirY = 0
        this.thumb.setPosition(0, 0)
        this.highlight(-1)
        return
      }

      // Snap to 8 directions
      const step = Math.PI / 4
      let idx = Math.round(Math.atan2(dy, dx) / step)
      if (idx < 0) idx += 8

      const dirs: [number, number][] = [
        [1, 0], [1, 1], [0, 1], [-1, 1],
        [-1, 0], [-1, -1], [0, -1], [1, -1],
      ]
      const [ddx, ddy] = dirs[idx]
      this.dirX = ddx
      this.dirY = ddy

      // Thumb visual
      const thumbDist = Math.min(dist, this.R * 0.6)
      const tA = Math.atan2(ddy, ddx)
      this.thumb.setPosition(Math.cos(tA) * thumbDist, Math.sin(tA) * thumbDist)

      this.highlight(idx)
    })

    const reset = (p: Phaser.Input.Pointer) => {
      if (p.id !== this.joyPtr) return
      this.joyPtr = null
      this.dirX = 0
      this.dirY = 0
      this.pad.setVisible(false)
      this.thumb.setPosition(0, 0)
      this.highlight(-1)
    }
    this.scene.input.on('pointerup', reset)
    this.scene.input.on('pointerupoutside', reset)
    this.scene.input.on('pointercancel', reset)
  }

  private highlight(dirIdx: number) {
    // arrow order: up(6), up-right(7), right(0), down-right(1), down(2), down-left(3), left(4), up-left(5)
    const map = [6, 7, 0, 1, 2, 3, 4, 5]
    for (let i = 0; i < 8; i++) {
      this.arrows[i].setAlpha(map[i] === dirIdx ? 0.9 : 0.2)
    }
  }
}
