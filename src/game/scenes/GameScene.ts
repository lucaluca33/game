import Phaser from 'phaser'
import { TILE_SIZE, MAP_DATA, MAP_WIDTH, MAP_HEIGHT, PLAYER_START } from '../data/maps'
import { Player } from '../entities/Player'
import { VirtualControls } from '../ui/VirtualControls'
import { SpineCharacter, type SpineCharDef } from '../spine/SpineCharacter'

const SPINE_DEF: SpineCharDef = {
  skeletonPath: 'spine/char.json',
  atlasPath: 'spine/char.atlas',
  texturePath: 'spine/char.png',
  scale: 0.6,
}

export class GameScene extends Phaser.Scene {
  player!: Player
  collisionLayer!: Phaser.Physics.Arcade.StaticGroup
  private virtualControls!: VirtualControls
  private spineChar: SpineCharacter | null = null
  private spineCT: Phaser.Textures.CanvasTexture | null = null
  private spineSprite!: Phaser.GameObjects.Image
  private useSpine = false

  constructor() {
    super({ key: 'GameScene' })
  }

  create() {
    this.collisionLayer = this.physics.add.staticGroup()

    for (let y = 0; y < MAP_HEIGHT; y++) {
      for (let x = 0; x < MAP_WIDTH; x++) {
        const tile = MAP_DATA[y][x]
        const px = x * TILE_SIZE + TILE_SIZE / 2
        const py = y * TILE_SIZE + TILE_SIZE / 2
        this.add.image(px, py, 'tile_grass').setDepth(0)

        if (tile === 2) {
          const s = this.collisionLayer.create(px, py, 'tile_tree').setDepth(1)
          s.setSize(TILE_SIZE * 0.5, TILE_SIZE * 0.3).setOffset(TILE_SIZE * 0.25, TILE_SIZE * 0.7).refreshBody()
        }
      }
    }

    const [tx, ty] = PLAYER_START
    this.player = new Player(this, tx * TILE_SIZE + TILE_SIZE / 2, ty * TILE_SIZE + TILE_SIZE / 2)
    this.physics.add.collider(this.player, this.collisionLayer)

    const cam = this.cameras.main
    const zoom = Math.min(cam.width / (16 * TILE_SIZE), cam.height / (12 * TILE_SIZE))
    cam.startFollow(this.player, true, 0.08, 0.08)
    cam.setZoom(zoom)
    cam.setBounds(0, 0, MAP_WIDTH * TILE_SIZE, MAP_HEIGHT * TILE_SIZE)

    this.virtualControls = new VirtualControls(this)
    this.player.setVirtualControls(this.virtualControls)

    this.physics.world.setBounds(0, 0, MAP_WIDTH * TILE_SIZE, MAP_HEIGHT * TILE_SIZE)

    this.spineSprite = this.add.image(this.player.x, this.player.y, '__DEFAULT')
      .setDepth(11).setVisible(false)

    this.loadSpineAsync()
  }

  private async loadSpineAsync() {
    try {
      const sc = new SpineCharacter()
      await sc.load(SPINE_DEF)
      this.spineChar = sc

      const c = sc.getCanvas()
      const key = 'spine_rt'
      if (this.textures.exists(key)) this.textures.remove(key)
      this.spineCT = this.textures.createCanvas(key, c.width, c.height)
      this.spineCT!.draw(0, 0, c)

      this.spineSprite.setTexture(key)
      this.spineSprite.setVisible(true)
      this.player.setVisible(false)
      this.useSpine = true
    } catch (e: any) {
      console.error('[Spine] load failed:', e)
      this.useSpine = false
    }
  }

  update(_time: number, delta: number) {
    if (this.player?.active) {
      this.player.handleMovement(delta)

      if (this.useSpine && this.spineChar?.ready && this.spineCT) {
        try {
          const moving = Math.abs(this.player.body!.velocity.x) > 1 || Math.abs(this.player.body!.velocity.y) > 1
          this.spineChar.setAnimation(moving ? 'walk' : 'idle', true)
          this.spineChar.setFlipX(
            this.player.facing === 'left' ||
            this.player.facing === 'upleft' ||
            this.player.facing === 'downleft'
          )
          this.spineChar.update(delta / 1000)
          this.spineChar.render()

          this.spineCT.draw(0, 0, this.spineChar.getCanvas())
          this.spineSprite.setPosition(this.player.x, this.player.y)
        } catch (e: any) {
          console.error('[Spine] update error:', e)
          this.useSpine = false
          this.spineSprite.setVisible(false)
          this.player.setVisible(true)
        }
      }
    }
  }
}
