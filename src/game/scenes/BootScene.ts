import Phaser from 'phaser'

const SPRITE_COLS = 8
const SPRITE_ROWS = 3

// 8-column grid layout (prompt order):
//   Col0=Down, Col1=DownLeft, Col2=Left, Col3=UpLeft,
//   Col4=Up, Col5=UpRight, Col6=Right, Col7=DownRight
//   Row0=Idle, Row1=WalkA, Row2=WalkB
// Each direction: [idle, walk1, walk2]
export const PLAYER_FRAME_MAP: Record<string, string[]> = {
  down:     ['pf_0',  'pf_8',  'pf_16'],
  downleft: ['pf_1',  'pf_9',  'pf_17'],
  left:     ['pf_2',  'pf_10', 'pf_18'],
  upleft:   ['pf_3',  'pf_11', 'pf_19'],
  up:       ['pf_4',  'pf_12', 'pf_20'],
  upright:  ['pf_5',  'pf_13', 'pf_21'],
  right:    ['pf_6',  'pf_14', 'pf_22'],
  downright:['pf_7',  'pf_15', 'pf_23'],
}

export class BootScene extends Phaser.Scene {
  constructor() {
    super({ key: 'BootScene' })
  }

  preload() {
    this.load.image('_sheet_src', 'spritesheet.png')
  }

  create() {
    this.generateTileTextures()
    this.cropPlayerFrames()
    this.scene.start('GameScene')
  }

  private gen(key: string, w: number, h: number, draw: (ctx: CanvasRenderingContext2D) => void) {
    const tex = this.textures.createCanvas(key, w, h)!
    draw(tex.context)
    tex.refresh()
  }

  private generateTileTextures() {
    const T = 32

    this.gen('tile_grass', T, T, ctx => {
      ctx.fillStyle = '#4a7c3f'; ctx.fillRect(0, 0, T, T)
      ctx.fillStyle = '#3d6b35'
      ctx.fillRect(0, 0, T / 2, T / 2); ctx.fillRect(T / 2, T / 2, T / 2, T / 2)
    })
    this.gen('tile_wall', T, T, ctx => {
      ctx.fillStyle = '#8b7355'; ctx.fillRect(0, 0, T, T)
      ctx.fillStyle = '#6d5a43'
      ctx.fillRect(1, 1, T / 2 - 1, T / 2 - 1); ctx.fillRect(T / 2, T / 2, T / 2 - 1, T / 2 - 1)
    })
    this.gen('tile_water', T, T, ctx => {
      ctx.fillStyle = '#3b7dd8'; ctx.fillRect(0, 0, T, T)
      ctx.fillStyle = '#2d6bc4'
      ctx.fillRect(2, 8, 12, 4); ctx.fillRect(18, 20, 10, 3)
    })
    this.gen('tile_tree', T, T, ctx => {
      ctx.fillStyle = '#4a7c3f'; ctx.fillRect(0, 0, T, T)
      ctx.fillStyle = '#5c3a1e'; ctx.fillRect(13, 18, 6, 14)
      ctx.fillStyle = '#2d8a4e'; ctx.beginPath(); ctx.arc(16, 12, 12, 0, Math.PI * 2); ctx.fill()
      ctx.fillStyle = '#37a85a'; ctx.beginPath(); ctx.arc(13, 10, 8, 0, Math.PI * 2); ctx.fill()
    })

    this.gen('slash', 64, 64, ctx => {
      ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = 4
      ctx.beginPath(); ctx.arc(32, 32, 28, -0.8, 0.8); ctx.stroke()
      ctx.strokeStyle = 'rgba(255,255,100,0.6)'; ctx.lineWidth = 2
      ctx.beginPath(); ctx.arc(32, 32, 22, -0.6, 0.6); ctx.stroke()
    })
  }

  private cropPlayerFrames() {
    const src = this.textures.get('_sheet_src')
    const source = src.source[0].image as HTMLImageElement
    const imgW = source.width
    const imgH = source.height

    const fw = Math.round(imgW / SPRITE_COLS)
    const fh = Math.round(imgH / SPRITE_ROWS)

    // Temp canvas for cropping
    const tmp = document.createElement('canvas')
    tmp.width = fw
    tmp.height = fh
    const ctx = tmp.getContext('2d')!

    for (let r = 0; r < SPRITE_ROWS; r++) {
      for (let c = 0; c < SPRITE_COLS; c++) {
        ctx.clearRect(0, 0, fw, fh)
        const sx = c * fw
        const sy = r * fh
        const sw = Math.min(fw, imgW - sx)
        const sh = Math.min(fh, imgH - sy)
        ctx.drawImage(source, sx, sy, sw, sh, 0, 0, sw, sh)

        const tex = this.textures.createCanvas(`pf_${r * SPRITE_COLS + c}`, fw, fh)!
        tex.context.drawImage(tmp, 0, 0)
        tex.refresh()
      }
    }

    // Free source memory
    this.textures.remove('_sheet_src')
  }
}
