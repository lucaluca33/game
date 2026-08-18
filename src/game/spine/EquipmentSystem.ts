import type { SpineCharacter } from './SpineCharacter'

export type EquipmentSlot = 'head' | 'body' | 'legs' | 'weapon'

export interface EquipmentItem {
  id: string
  name: string
  slot: EquipmentSlot
  attachment: string
  stats?: Record<string, number>
}

export interface WeaponItem extends EquipmentItem {
  slot: 'weapon'
  attackAnim: string
  damage: number
  range: number
  speed: number
}

export const EQUIPMENT_DB: Record<string, EquipmentItem> = {
  'head_short_hair': { id: 'head_short_hair', name: 'Short Hair', slot: 'head', attachment: 'head_short_hair' },
  'head_helmet':     { id: 'head_helmet',     name: 'Iron Helmet', slot: 'head', attachment: 'head_helmet', stats: { defense: 5 } },
  'body_tunic':      { id: 'body_tunic',      name: 'Blue Tunic', slot: 'body', attachment: 'body_tunic' },
  'body_armor':      { id: 'body_armor',      name: 'Iron Armor', slot: 'body', attachment: 'body_armor', stats: { defense: 10 } },
  'legs_pants':      { id: 'legs_pants',      name: 'Cloth Pants', slot: 'legs', attachment: 'legs_pants' },
  'legs_plate':      { id: 'legs_plate',      name: 'Plate Legs', slot: 'legs', attachment: 'legs_plate', stats: { defense: 7 } },
  'weapon_none':     { id: 'weapon_none',     name: 'Unarmed',    slot: 'weapon', attachment: 'weapon_none' },
  'weapon_sword':    { id: 'weapon_sword',    name: 'Iron Sword', slot: 'weapon', attachment: 'weapon_sword', attackAnim: 'attack_slash', damage: 15, range: 1.2, speed: 1.0 } as WeaponItem,
  'weapon_bow':      { id: 'weapon_bow',      name: 'Bow',        slot: 'weapon', attachment: 'weapon_bow', attackAnim: 'attack_shoot', damage: 10, range: 3.0, speed: 0.8 } as WeaponItem,
  'weapon_staff':    { id: 'weapon_staff',    name: 'Magic Staff', slot: 'weapon', attachment: 'weapon_staff', attackAnim: 'attack_cast', damage: 20, range: 2.0, speed: 0.6 } as WeaponItem,
}

export class EquipmentSystem {
  private character: SpineCharacter
  private equipped: Map<EquipmentSlot, string> = new Map()

  constructor(character: SpineCharacter) {
    this.character = character
    this.equip('head_short_hair')
    this.equip('body_tunic')
    this.equip('legs_pants')
    this.equip('weapon_none')
  }

  equip(itemId: string): boolean {
    const item = EQUIPMENT_DB[itemId]
    if (!item) return false
    this.equipped.set(item.slot, itemId)
    this.character.setEquip(item.slot, item.attachment)
    return true
  }

  unequip(slot: EquipmentSlot) {
    this.equipped.delete(slot)
    this.character.setEquip(slot, '')
  }

  getEquipped(slot: EquipmentSlot): EquipmentItem | null {
    const id = this.equipped.get(slot)
    if (!id) return null
    return EQUIPMENT_DB[id] ?? null
  }

  getWeapon(): WeaponItem | null {
    const item = this.getEquipped('weapon')
    if (!item || !('damage' in item)) return null
    return item as WeaponItem
  }

  getTotalStats(): Record<string, number> {
    const stats: Record<string, number> = {}
    for (const [, id] of this.equipped) {
      const item = EQUIPMENT_DB[id]
      if (item?.stats) {
        for (const [k, v] of Object.entries(item.stats)) {
          stats[k] = (stats[k] ?? 0) + v
        }
      }
    }
    return stats
  }
}
