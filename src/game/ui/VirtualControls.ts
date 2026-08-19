import Phaser from 'phaser'

type EquipmentSlot = 'head' | 'body' | 'legs' | 'weapon'

export class VirtualControls {
  scene: Phaser.Scene

  dirX = 0
  dirY = 0

  // Configuration ratios
  private static DPAD_AREA_RATIO = 0.25
  private static DPAD_MARGIN_RATIO = 0.05
  private static EQ_BUTTON_RATIO = 0.1

  private joyPtr: number | null = null

  // DPad elements
  private pad!: Phaser.GameObjects.Container
  private padBg!: any
  private thumb!: any
  private arrows: Phaser.GameObjects.Text[] = []
  private R_dpad = 55  // 缩小尺寸：80 -> 55

  // EQ Button - fixed position on SCREEN (not world)
  private eqBtn!: any
  private eqLbl!: Phaser.GameObjects.Text
  private eqR = 0
  private eqX = 0
  private eqY = 0

  // State for click-to-move center
  private clickCenterX = 0
  private clickCenterY = 0

  private items: Phaser.GameObjects.GameObject[] = []

  constructor(scene: Phaser.Scene) {
    this.scene = scene
    this.initConfig()
    this.build()
    this.bind()
  }

  private initConfig() {
    this.R_dpad = 55  // 默认尺寸
  }

  private getScreenBounds() {
    const W = this.scene.scale.width
    const H = this.scene.scale.height
    
    // DPad area: bottom-left, 25% width, 5% margin
    const dpadW = W * VirtualControls.DPAD_AREA_RATIO
    const dpadH = H * 0.6
    const dpadX = W * VirtualControls.DPAD_MARGIN_RATIO
    const dpadY = H * (1 - VirtualControls.DPAD_MARGIN_RATIO - 0.3)
    
    // EQ button: fixed top-right, 10% of shorter side
    const minDim = Math.min(W, H)
    const eqSize = minDim * VirtualControls.EQ_BUTTON_RATIO
    
    return {
      dpadX: Number(dpadX),
      dpadY: Number(dpadY),
      dpadW: Number(dpadW),
      dpadH: Number(dpadH),
      eqSize: Number(eqSize)
    }
  }

  private build() {
    this.items.forEach(o => o.destroy())
    this.items = []

    const bounds = this.getScreenBounds()
    const W = this.scene.scale.width
    const H = this.scene.scale.height

    // --- DPAD on LEFT BOTTOM ---
    this.R_dpad = Math.min(55, Math.min(W, H) * 0.18)  // 进一步限制最大尺寸
    
    // DPad background (relative to container)
    this.padBg = this.scene.add.circle(0, 0, this.R_dpad, 0x000000, 0.35)
    this.padBg.setStrokeStyle(2, 0xffffff, 0.4)
    this.items.push(this.padBg)

    // 8 direction arrows (relative to container center)
    const arrowChars = ['\u2191', '\u2197', '\u2192', '\u2198', '\u2193', '\u2199', '\u2190', '\u2196']
    this.arrows = []
    const arrowR = this.R_dpad * 0.75
    const arrowSz = Math.round(this.R_dpad * 0.3)
    const positions = [
      { x: 0, y: -1 }, { x: 1, y: -1 }, { x: 1, y: 0 }, { x: 1, y: 1 },
      { x: 0, y: 1 }, { x: -1, y: 1 }, { x: -1, y: 0 }, { x: -1, y: -1 },
    ]
    for (let i = 0; i < 8; i++) {
      const a = positions[i]
      const t = this.scene.add.text(
        a.x * arrowR,
        a.y * arrowR,
        arrowChars[i],
        { fontSize: arrowSz + 'px', color: '#fff', fontFamily: 'monospace' }
      ).setOrigin(0.5).setAlpha(0.2)
      this.arrows.push(t)
      this.items.push(t)
    }

    // Thumb
    this.thumb = this.scene.add.circle(0, 0, this.R_dpad * 0.25, 0xffffff, 0.5).setStrokeStyle(2, 0xffffff, 0.8)
    this.items.push(this.thumb)

    // DPad container - initially at bottom-left
    this.pad = this.scene.add.container(
      bounds.dpadX + this.R_dpad,
      bounds.dpadY + this.R_dpad,
      [this.padBg, ...this.arrows, this.thumb]
    ).setScrollFactor(0).setDepth(200).setVisible(true)
    this.items.push(this.pad)

    // --- EQ BUTTON - Fixed position on SCREEN (top-right) ---
    this.eqR = Math.min(50, Math.min(W, H) * VirtualControls.EQ_BUTTON_RATIO)
    this.eqX = W - this.eqR - 20
    this.eqY = this.eqR + 20
    
    this.eqBtn = this.scene.add.circle(this.eqX, this.eqY, this.eqR, 0x2ecc71, 0.25)
    this.eqBtn.setStrokeStyle(2, 0x2ecc71, 0.5)
    // CRITICAL: Fix to screen coordinates
    this.eqBtn.setScrollFactor(0).setDepth(200)
    // Make interactive with hit area
    this.eqBtn.setInteractive({ useHandCursor: true })
    this.items.push(this.eqBtn)

    this.eqLbl = this.scene.add.text(this.eqX, this.eqY, 'EQ', {
      font: Math.round(this.eqR * 0.6) + 'px monospace',
      color: '#fff', align: 'center',
    }).setOrigin(0.5).setAlpha(0.7)
    this.eqLbl.setScrollFactor(0).setDepth(201)
    this.items.push(this.eqLbl)

    // EQ button interaction - 使用 Phaser 原生交互，避免坐标系问题
    this.eqBtn.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      console.log('[VirtualControls] EQ pointerdown', pointer.x, pointer.y)
      this.onEqPress()
      // 阻止事件冒泡到场景的 pointerdown
      pointer.event.stopPropagation()
    })
    this.eqBtn.on('pointerup', () => {
      this.eqBtn.setFillStyle(0x2ecc71, 0.25)
      this.eqLbl.setAlpha(0.7)
    })
    this.eqBtn.on('pointerupoutside', () => {
      this.eqBtn.setFillStyle(0x2ecc71, 0.25)
      this.eqLbl.setAlpha(0.7)
    })
  }

  private onEqPress() {
    console.log('[VirtualControls] onEqPress called - opening equipment popup')

    // Open equipment popup
    const gameScene = this.scene as any
    if (gameScene.getEquipmentPopup) {
      const popup = gameScene.getEquipmentPopup()
      if (popup) {
        popup.open()
      }
    }
  }

  private bind() {
    const bounds = this.getScreenBounds()
    const dpadRight = bounds.dpadX + bounds.dpadW
    const dpadBottom = bounds.dpadY + bounds.dpadH

    // DPAD pointer - only activate in left-bottom area
    this.scene.input.on('pointerdown', (p: Phaser.Input.Pointer) => {
      if (this.joyPtr !== null) return
      if ((this.scene as any)._equipmentPopupOpen) return

      // Check if click is in dpad area (left-bottom)
      if (p.x > dpadRight || p.y > dpadBottom) {
        return
      }

      console.log('[VirtualControls] DPad pointerdown at:', p.x, p.y)

      this.joyPtr = p.id
      
      // Set click center - this becomes the dpad center position
      this.clickCenterX = p.x
      this.clickCenterY = p.y
      
      // Position dpad container at click position
      this.pad.x = p.x
      this.pad.y = p.y
      this.pad.setVisible(true)
      
      // Position thumb at center initially
      this.thumb.x = 0
      this.thumb.y = 0
      
      this.dirX = 0
      this.dirY = 0
      this.highlight(-1)
    })

    this.scene.input.on('pointermove', (p: Phaser.Input.Pointer) => {
      if (p.id !== this.joyPtr) return

      // Calculate offset from click center - NO zone restriction once activated
      const dx = p.x - this.clickCenterX
      const dy = p.y - this.clickCenterY
      const dist = Math.sqrt(dx * dx + dy * dy)
      const dead = this.R_dpad * 0.15

      if (dist < dead) {
        this.dirX = 0
        this.dirY = 0
        this.thumb.x = 0
        this.thumb.y = 0
        this.highlight(-1)
        return
      }

      // Snap to 8 directions
      const step = Math.PI / 4
      let idx = Math.round(Math.atan2(dy, dx) / step)
      if (idx < 0) idx += 8

      const dirs: [number, number][] = [
        [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1],
      ]
      const [ddx, ddy] = dirs[idx]
      this.dirX = ddx
      this.dirY = ddy

      // Thumb visual - relative to click center
      const thumbDist = Math.min(dist, this.R_dpad * 0.6)
      const tA = Math.atan2(ddy, ddx)
      this.thumb.x = Math.cos(tA) * thumbDist
      this.thumb.y = Math.sin(tA) * thumbDist

      this.highlight(idx)
    })

    const reset = (p: Phaser.Input.Pointer) => {
      if (p.id !== this.joyPtr) return
      this.joyPtr = null
      this.dirX = 0
      this.dirY = 0
      this.pad.setVisible(false)
      this.thumb.x = 0
      this.thumb.y = 0
      this.highlight(-1)
    }
    this.scene.input.on('pointerup', reset)
    this.scene.input.on('pointerupoutside', reset)
    this.scene.input.on('pointercancel', reset)
  }

  private highlight(dirIdx: number) {
    const map = [6, 7, 0, 1, 2, 3, 4, 5]
    for (let i = 0; i < 8; i++) {
      this.arrows[i].setAlpha(map[i] === dirIdx ? 0.9 : 0.2)
    }
  }

  private resetJoy() {
    this.joyPtr = null
    this.dirX = 0
    this.dirY = 0
    this.pad.setVisible(false)
    this.thumb.x = 0
    this.thumb.y = 0
    this.highlight(-1)
  }
}