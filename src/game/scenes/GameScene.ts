import Phaser from 'phaser'
import { TILE_SIZE, MAP_DATA, MAP_WIDTH, MAP_HEIGHT, PLAYER_START } from '../data/maps'
import { Player } from '../entities/Player'
import { VirtualControls } from '../ui/VirtualControls'
import { EquipmentPopup } from '../ui/EquipmentPopup'

export class GameScene extends Phaser.Scene {
  player!: Player
  collisionLayer!: Phaser.Physics.Arcade.StaticGroup
  virtualControls!: VirtualControls
  public debugText!: Phaser.GameObjects.Text
  private equipmentPopup!: EquipmentPopup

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

    // Debug text
    this.debugText = this.add.text(8, 8, '', {
      fontSize: '14px', color: '#fff', fontFamily: 'monospace',
      backgroundColor: '#000a', padding: { x: 8, y: 4 },
    }).setScrollFactor(0).setDepth(1000).setVisible(false)

    // Equipment popup
    this.equipmentPopup = new EquipmentPopup(this, this.player, () => {
      // onClose callback - resume game input (handled by _equipmentPopupOpen flag)
    })
  }

  getEquipmentPopup(): EquipmentPopup {
    return this.equipmentPopup
  }

  update(_time: number, delta: number) {
    if (this.player?.active) {
      if (!(this as any)._equipmentPopupOpen) {
        this.player.handleMovement(delta)
      }
    }
    this.equipmentPopup?.update()
  }
}