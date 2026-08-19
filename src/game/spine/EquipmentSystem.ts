export type EquipmentSlot = 'head' | 'body' | 'legs' | 'weapon'

export interface EquipmentItemBase {
  id: string
  name: string
  slot: EquipmentSlot
  attachment: string
  color?: number
}

export interface EquipmentItem extends EquipmentItemBase {
  stats?: Record<string, number>
}

export interface WeaponItem extends EquipmentItemBase {
  attackAnim: string
  damage: number
  range: number
  speed: number
}

export const EQUIPMENT_DB: Record<string, EquipmentItem | WeaponItem> = {
  'head_short_hair': { id: 'head_short_hair', name: 'Short Hair', slot: 'head', attachment: 'head_short_hair', color: 0xffd2b4 },
  'head_helmet':     { id: 'head_helmet',     name: 'Iron Helmet', slot: 'head', attachment: 'head_helmet', stats: { defense: 5 }, color: 0x6b8e23 },
  'body_tunic':      { id: 'body_tunic',      name: 'Blue Tunic', slot: 'body', attachment: 'body_tunic', color: 0x4a7c3f },
  'body_armor':      { id: 'body_armor',      name: 'Iron Armor', slot: 'body', attachment: 'body_armor', stats: { defense: 10 }, color: 0x5a5a5a },
  'legs_pants':      { id: 'legs_pants',      name: 'Cloth Pants', slot: 'legs', attachment: 'legs_pants', color: 0x3d6b35 },
  'legs_plate':      { id: 'legs_plate',      name: 'Plate Legs', slot: 'legs', attachment: 'legs_plate', stats: { defense: 7 }, color: 0x2d5a2d },
  'weapon_none':     { id: 'weapon_none',     name: 'Unarmed',    slot: 'weapon', attachment: 'weapon_none', color: 0xffffff },
  'weapon_sword':    { id: 'weapon_sword',    name: 'Iron Sword', slot: 'weapon', attachment: 'weapon_sword', attackAnim: 'attack_slash', damage: 15, range: 1.2, speed: 1.0, color: 0xcd853f },
  'weapon_bow':      { id: 'weapon_bow',      name: 'Bow',        slot: 'weapon', attachment: 'weapon_bow', attackAnim: 'attack_shoot', damage: 10, range: 3.0, speed: 0.8, color: 0xdaa520 },
  'weapon_staff':    { id: 'weapon_staff',    name: 'Magic Staff', slot: 'weapon', attachment: 'weapon_staff', attackAnim: 'attack_cast', damage: 20, range: 2.0, speed: 0.6, color: 0x9370db },
}

export class EquipmentSystem {
  private equipped: Map<EquipmentSlot, string> = new Map()

  constructor() {
    this.equip('head_short_hair')
    this.equip('body_tunic')
    this.equip('legs_pants')
    this.equip('weapon_none')
  }

  equip(itemId: string): boolean {
    const item = EQUIPMENT_DB[itemId]
    if (!item) return false
    this.equipped.set(item.slot, itemId)
    return true
  }

  unequip(slot: EquipmentSlot) {
    this.equipped.delete(slot)
  }

  getEquipped(slot: EquipmentSlot): EquipmentItem | WeaponItem | null {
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
      if (item && 'stats' in item && item.stats) {
        for (const [k, v] of Object.entries(item.stats) as [string, number][]) {
          stats[k] = (stats[k] ?? 0) + v
        }
      }
    }
    return stats
  }

  getAllEquipped(): Record<EquipmentSlot, EquipmentItem | WeaponItem | null> {
    const result: Record<EquipmentSlot, EquipmentItem | WeaponItem | null> = {
      head: null, body: null, legs: null, weapon: null
    }
    for (const [slot, id] of this.equipped) {
      result[slot] = this.getEquipped(slot)
    }
    return result
  }

  // Get available item IDs for a slot
  getItemsForSlot(slot: EquipmentSlot): string[] {
    return Object.keys(EQUIPMENT_DB).filter(id => EQUIPMENT_DB[id].slot === slot)
  }
}