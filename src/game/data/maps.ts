export const TILE_SIZE = 32
export const MAP_WIDTH = 40
export const MAP_HEIGHT = 30

export const MAP_DATA: number[][] = (() => {
  const m: number[][] = []
  for (let y = 0; y < MAP_HEIGHT; y++) {
    const row: number[] = []
    for (let x = 0; x < MAP_WIDTH; x++) {
      row.push(0)
    }
    m.push(row)
  }

  const addTree = (x: number, y: number) => { if (y >= 0 && y < MAP_HEIGHT && x >= 0 && x < MAP_WIDTH) m[y][x] = 2 }

  // scattered trees
  const trees = [
    [5,3],[6,4],[12,2],[13,3],[20,5],[21,6],[30,3],[31,4],
    [3,10],[4,11],[10,15],[11,16],[18,12],[19,13],[25,10],[26,11],
    [35,8],[36,9],[8,22],[9,23],[15,20],[16,21],[22,25],[23,26],
    [32,18],[33,19],[7,7],[30,22],[31,23],[37,15],[38,16],
    [2,25],[3,26],[14,8],[28,12],[34,25],[35,26],
  ]
  trees.forEach(([x, y]) => addTree(x, y))

  return m
})()

export const PLAYER_START: [number, number] = [20, 15]
