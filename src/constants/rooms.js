// Generate all 30 room IDs grouped by floor
export const FLOORS = [1, 2, 3];

export const ROOMS_BY_FLOOR = {
  1: Array.from({ length: 10 }, (_, i) => `F1-R${String(i + 1).padStart(2, '0')}`),
  2: Array.from({ length: 10 }, (_, i) => `F2-R${String(i + 1).padStart(2, '0')}`),
  3: Array.from({ length: 10 }, (_, i) => `F3-R${String(i + 1).padStart(2, '0')}`),
};

export const ALL_ROOMS = [
  ...ROOMS_BY_FLOOR[1],
  ...ROOMS_BY_FLOOR[2],
  ...ROOMS_BY_FLOOR[3],
];

export function getFloorForRoom(roomId) {
  if (roomId.startsWith('F1')) return 1;
  if (roomId.startsWith('F2')) return 2;
  if (roomId.startsWith('F3')) return 3;
  return null;
}
