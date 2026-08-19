import Phaser from 'phaser'
import { PLAYER_FRAME_MAP } from '../scenes/BootScene'

const DIR_LIST = ['right', 'downright', 'down', 'downleft', 'left', 'upleft', 'up', 'upright'] as const
type Dir8 = typeof DIR_LIST[number]

const FONT_FAMILY = 'Segoe UI, Helvetica Neue, Arial, sans-serif'

export class EquipmentPopup {
  private static DRAG_THRESHOLD = 15

  private scene: Phaser.Scene
  private player: any
  private container!: Phaser.GameObjects.Container
  private isOpen = false
  private charSprite!: Phaser.GameObjects.Sprite
  private facing: Dir8 = 'down'
  private onClose: () => void
  private dragLastX = 0
  private dragAccum = 0

  constructor(scene: Phaser.Scene, player: any, onClose: () => void) {
    this.scene = scene
    this.player = player
    this.onClose = onClose
    this.build()
  }

  private generateTextures() {
    const W = this.scene.scale.width
    const H = this.scene.scale.height

    if (this.scene.textures.exists('eq_panel_bg')) return

    const pw = Math.round(W * 0.65)
    const ph = Math.round(H * 0.6)
    const t = this.scene.textures.createCanvas('eq_panel_bg', pw, ph)
    if (!t) return
    const ctx = t.context

    const grd = ctx.createLinearGradient(0, 0, 0, ph)
    grd.addColorStop(0, '#1c2440')
    grd.addColorStop(0.15, '#141c35')
    grd.addColorStop(0.5, '#0f1628')
    grd.addColorStop(0.85, '#141c35')
    grd.addColorStop(1, '#1c2440')
    ctx.fillStyle = grd
    ctx.fillRect(0, 0, pw, ph)

    const sGrd = ctx.createRadialGradient(pw / 2, ph * 0.35, 0, pw / 2, ph * 0.35, pw * 0.5)
    sGrd.addColorStop(0, 'rgba(120,160,220,0.06)')
    sGrd.addColorStop(1, 'rgba(0,0,0,0)')
    ctx.fillStyle = sGrd
    ctx.fillRect(0, 0, pw, ph)

    t.refresh()

    const frameW = pw
    const frameH = ph
    const ft = this.scene.textures.createCanvas('eq_frame', frameW, frameH)
    if (!ft) return
    const fc = ft.context

    fc.clearRect(0, 0, frameW, frameH)

    const bw = 3
    const br = 10

    const drawRoundedRect = (c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) => {
      c.beginPath()
      c.moveTo(x + r, y)
      c.lineTo(x + w - r, y)
      c.arcTo(x + w, y, x + w, y + r, r)
      c.lineTo(x + w, y + h - r)
      c.arcTo(x + w, y + h, x + w - r, y + h, r)
      c.lineTo(x + r, y + h)
      c.arcTo(x, y + h, x, y + h - r, r)
      c.lineTo(x, y + r)
      c.arcTo(x, y, x + r, y, r)
      c.closePath()
    }

    fc.strokeStyle = 'rgba(180,155,100,0.9)'
    fc.lineWidth = bw
    drawRoundedRect(fc, bw / 2, bw / 2, frameW - bw, frameH - bw, br)
    fc.stroke()

    fc.strokeStyle = 'rgba(100,85,50,0.5)'
    fc.lineWidth = 1
    drawRoundedRect(fc, bw + 3, bw + 3, frameW - (bw + 3) * 2, frameH - (bw + 3) * 2, br - 2)
    fc.stroke()

    fc.strokeStyle = 'rgba(200,175,110,0.35)'
    fc.lineWidth = 1
    drawRoundedRect(fc, bw + 6, bw + 6, frameW - (bw + 6) * 2, frameH - (bw + 6) * 2, br - 4)
    fc.stroke()

    const cornerLen = 18
    fc.strokeStyle = 'rgba(220,195,130,0.95)'
    fc.lineWidth = 2.5
    const corners = [
      [8, 8, 1, 1], [frameW - 8, 8, -1, 1],
      [8, frameH - 8, 1, -1], [frameW - 8, frameH - 8, -1, -1],
    ] as const
    for (const [cx, cy, dx, dy] of corners) {
      fc.beginPath()
      fc.moveTo(cx, cy + cornerLen * dy)
      fc.lineTo(cx, cy)
      fc.lineTo(cx + cornerLen * dx, cy)
      fc.stroke()
    }

    ft.refresh()

    const titleH = Math.round(H * 0.045)
    const titleW = Math.round(pw * 0.55)
    const tt = this.scene.textures.createCanvas('eq_title_bg', titleW, titleH)
    if (!tt) return
    const tc = tt.context

    const tGrd = tc.createLinearGradient(0, 0, titleW, 0)
    tGrd.addColorStop(0, 'rgba(74,124,63,0)')
    tGrd.addColorStop(0.15, 'rgba(74,124,63,0.3)')
    tGrd.addColorStop(0.5, 'rgba(90,145,75,0.45)')
    tGrd.addColorStop(0.85, 'rgba(74,124,63,0.3)')
    tGrd.addColorStop(1, 'rgba(74,124,63,0)')
    tc.fillStyle = tGrd
    tc.fillRect(0, 0, titleW, titleH)

    tc.strokeStyle = 'rgba(120,190,100,0.4)'
    tc.lineWidth = 1
    tc.beginPath()
    tc.moveTo(titleW * 0.05, titleH - 1)
    tc.lineTo(titleW * 0.95, titleH - 1)
    tc.stroke()

    tt.refresh()
  }

  private build() {
    this.generateTextures()

    const W = this.scene.scale.width
    const H = this.scene.scale.height

    const panelW = Math.round(W * 0.65)
    const panelH = Math.round(H * 0.6)
    const panelX = Math.round((W - panelW) / 2)
    const panelY = Math.round((H - panelH) / 2)
    const padX = Math.round(panelW * 0.025)
    const padY = Math.round(panelH * 0.025)
    const closeBtnSize = Math.round(H * 0.035)

    const overlay = this.scene.add.rectangle(0, 0, W, H, 0x000000, 0)
      .setOrigin(0).setScrollFactor(0).setDepth(500)

    const bg = this.scene.add.image(panelX + panelW / 2, panelY + panelH / 2, 'eq_panel_bg')
      .setScrollFactor(0).setDepth(501)

    const frame = this.scene.add.image(panelX + panelW / 2, panelY + panelH / 2, 'eq_frame')
      .setScrollFactor(0).setDepth(502)

    const titleBg = this.scene.add.image(panelX + panelW / 2, panelY + padY + Math.round(H * 0.045) / 2, 'eq_title_bg')
      .setScrollFactor(0).setDepth(502)

    const title = this.scene.add.text(panelX + panelW / 2, panelY + padY + Math.round(H * 0.022), 'EQUIPMENT', {
      font: `600 ${Math.round(H * 0.024)}px ${FONT_FAMILY}`,
      color: '#c8d8a0',
      fontFamily: FONT_FAMILY,
      resolution: 3,
      padding: { x: 2, y: 2 },
    }).setOrigin(0.5).setScrollFactor(0).setDepth(503)

    const titleUnderline = this.scene.add.rectangle(panelX + panelW / 2, panelY + padY + Math.round(H * 0.045) + 2, panelW * 0.6, 1, 0xc8b070, 0.3)
      .setOrigin(0.5).setScrollFactor(0).setDepth(502)

    const closeBtn = this.scene.add.circle(
      panelX + panelW - padX - closeBtnSize, panelY + padY + closeBtnSize,
      closeBtnSize / 2, 0x3a1a1a, 0.8
    ).setScrollFactor(0).setDepth(503).setStrokeStyle(1.5, 0x8b4444, 0.7)
      .setInteractive({ useHandCursor: true })
      .on('pointerdown', () => this.close())
      .on('pointerover', () => closeBtn.setFillStyle(0x5a2020, 0.9))
      .on('pointerout', () => closeBtn.setFillStyle(0x3a1a1a, 0.8))

    const closeText = this.scene.add.text(
      panelX + panelW - padX - closeBtnSize, panelY + padY + closeBtnSize, '✕', {
        font: `300 ${Math.round(closeBtnSize * 0.5)}px ${FONT_FAMILY}`,
        color: '#cc8888',
        fontFamily: FONT_FAMILY,
        resolution: 3,
        padding: { x: 1, y: 1 },
      }).setOrigin(0.5).setScrollFactor(0).setDepth(504)

    const contentY = panelY + padY + Math.round(H * 0.055)
    const contentH = panelH - padY * 2 - Math.round(H * 0.055)
    const contentX = panelX + padX
    const contentW = panelW - padX * 2

    const charAreaW = contentW
    const charAreaH = contentH - Math.round(H * 0.03)
    const charAreaX = contentX
    const charAreaY = contentY

    const charBg = this.scene.add.rectangle(charAreaX + charAreaW / 2, charAreaY + charAreaH / 2, charAreaW, charAreaH, 0x0a0e1a, 0.6)
      .setOrigin(0.5).setScrollFactor(0).setDepth(501)
      .setStrokeStyle(1, 0x334466, 0.3)

    const charAreaCenterX = charAreaX + charAreaW / 2

    this.charSprite = this.scene.add.sprite(charAreaCenterX, charAreaY + charAreaH * 0.65, 'pf_0')
      .setScrollFactor(0).setDepth(502).setScale(0.9)

    this.facing = 'down'
    this.charSprite.setTint(this.player.tintTopLeft)

    const dragZone = this.scene.add.rectangle(charAreaCenterX, charAreaY + charAreaH / 2, charAreaW, charAreaH, 0x000000, 0)
      .setOrigin(0.5).setScrollFactor(0).setDepth(510).setInteractive()

    dragZone.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      this.dragLastX = pointer.x
      this.dragAccum = 0
    })

    dragZone.on('pointermove', (pointer: Phaser.Input.Pointer) => {
      if (!pointer.isDown) return
      const dx = pointer.x - this.dragLastX
      this.dragLastX = pointer.x
      this.dragAccum += dx

      if (Math.abs(this.dragAccum) >= EquipmentPopup.DRAG_THRESHOLD) {
        this.rotateBy(this.dragAccum > 0 ? -1 : 1)
        this.dragAccum = 0
      }
    })

    this.container = this.scene.add.container(0, 0).setScrollFactor(0).setDepth(500)
    this.container.add([
      overlay, bg, frame, charBg, titleBg, title, titleUnderline,
      closeBtn, closeText, this.charSprite, dragZone,
    ])
    this.container.setVisible(false)

    this.scene.input.keyboard?.on('keydown-ESC', () => { if (this.isOpen) this.close() })
    this.scene.input.keyboard?.on('keydown-E', () => { if (this.isOpen) this.close() })
  }

  private rotateBy(step: number) {
    let idx = DIR_LIST.indexOf(this.facing)
    idx = (idx + step + 8) % 8
    const newDir: Dir8 = DIR_LIST[idx]
    if (newDir !== this.facing) {
      this.facing = newDir
      const frames = PLAYER_FRAME_MAP[this.facing]
      if (frames) {
        this.charSprite.setTexture(frames[0])
        this.charSprite.setTint(this.player.tintTopLeft)
      }
    }
  }

  update() {
    if (!this.isOpen) return

    const vc = (this.scene as any).virtualControls
    if (!vc) return

    const vx = vc.dirX ?? 0
    const vy = vc.dirY ?? 0
    if (vx === 0 && vy === 0) return

    const angle = Math.atan2(vy, vx)
    let idx = Math.round(angle / (Math.PI / 4))
    if (idx < 0) idx += 8
    const newDir: Dir8 = DIR_LIST[idx]

    if (newDir !== this.facing) {
      this.facing = newDir
      const frames = PLAYER_FRAME_MAP[this.facing]
      if (frames) {
        this.charSprite.setTexture(frames[0])
        this.charSprite.setTint(this.player.tintTopLeft)
      }
    }
  }

  open() {
    if (this.isOpen) return
    this.isOpen = true
    this.container.setVisible(true)
    this.facing = 'down'
    const frames = PLAYER_FRAME_MAP[this.facing]
    if (frames) {
      this.charSprite.setTexture(frames[0])
      this.charSprite.setTint(this.player.tintTopLeft)
    }
    ;(this.scene as any)._equipmentPopupOpen = true
  }

  close() {
    if (!this.isOpen) return
    this.isOpen = false
    this.container.setVisible(false)
    ;(this.scene as any)._equipmentPopupOpen = false
    this.onClose()
  }

  isOpened() {
    return this.isOpen
  }

  destroy() {
    this.container.destroy()
  }
}
