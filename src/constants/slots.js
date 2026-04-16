// 16 independent slots: 8 morning (x1) + 8 afternoon (x2)
// Each slot has exactly 3 periods per week — one per day it appears on.
// A1 and A2 are SEPARATE slots for different sections/batches.

export const SLOT_NAMES_MORNING = ['A1', 'B1', 'C1', 'D1', 'E1', 'F1', 'G1', 'H1'];
export const SLOT_NAMES_AFTERNOON = ['A2', 'B2', 'C2', 'D2', 'E2', 'F2', 'G2', 'H2'];
export const SLOT_NAMES = [...SLOT_NAMES_MORNING, ...SLOT_NAMES_AFTERNOON];

export const DAYS = ['MON', 'TUE', 'WED', 'THU', 'FRI'];
export const MORNING_PERIODS = ['P1', 'P2', 'P3', 'P4', 'P5'];
export const AFTERNOON_PERIODS = ['P6', 'P7', 'P8', 'P9', 'P10'];
export const ALL_PERIODS = [...MORNING_PERIODS, ...AFTERNOON_PERIODS];

export const PERIOD_TIMES = {
  P1:  '8:00 – 9:00 AM',
  P2:  '9:00 – 10:00 AM',
  P3:  '10:00 – 11:00 AM',
  P4:  '11:00 AM – 12:00 PM',
  P5:  '12:00 – 1:00 PM',
  P6:  '2:00 – 3:00 PM',
  P7:  '3:00 – 4:00 PM',
  P8:  '4:00 – 5:00 PM',
  P9:  '5:00 – 6:00 PM',
  P10: '6:00 – 7:00 PM',
};

// ═══════════════════════════════════════════════════════════════════════
// FULL TIMETABLE GRID
// Each slot code (A1, A2, B1, B2, ...) appears in exactly 3 cells.
// A1 ≠ A2 — they are independent slots for different batches.
// ═══════════════════════════════════════════════════════════════════════

export const TIMETABLE_GRID = {
  MON: { P1: 'A1', P2: 'B1', P3: 'D1', P4: 'F1', P5: 'H1',    P6: 'A2', P7: 'B2', P8: 'D2', P9: 'F2',  P10: 'H2' },
  TUE: { P1: 'B1', P2: 'C1', P3: 'E1', P4: 'F1', P5: 'H1',    P6: 'B2', P7: 'C2', P8: 'E2', P9: 'F2',  P10: 'H2' },
  WED: { P1: 'A1', P2: 'C1', P3: 'D1', P4: 'G1', P5: 'H1',    P6: 'A2', P7: 'C2', P8: 'D2', P9: 'G2',  P10: 'H2' },
  THU: { P1: 'B1', P2: 'D1', P3: 'E1', P4: 'G1',               P6: 'B2', P7: 'D2', P8: 'E2', P9: 'G2' },
  FRI: { P1: 'A1', P2: 'C1', P3: 'E1', P4: 'F1', P5: 'G1',    P6: 'A2', P7: 'C2', P8: 'E2', P9: 'F2',  P10: 'G2' },
};

// Slot days: which days each slot appears on (derived from grid)
export const SLOT_DAYS = {};
SLOT_NAMES.forEach((slot) => {
  SLOT_DAYS[slot] = DAYS.filter((day) =>
    Object.values(TIMETABLE_GRID[day]).includes(slot)
  );
});

/**
 * Given a full slot code (e.g. 'A1' or 'B2'), return all (day, periodId) combos.
 * Each slot → exactly 3 assignments (one per day).
 */
export function getSlotAssignments(slotCode) {
  const assignments = [];
  DAYS.forEach((day) => {
    const dayGrid = TIMETABLE_GRID[day];
    Object.entries(dayGrid).forEach(([periodId, code]) => {
      if (code === slotCode) {
        assignments.push({ day, periodId, slotCode });
      }
    });
  });
  return assignments;
}

/**
 * Get the slot code for a specific day + period cell.
 * Returns null for empty cells (e.g. THU P5, THU P10).
 */
export function getSlotForCell(day, periodId) {
  return TIMETABLE_GRID[day]?.[periodId] || null;
}

/**
 * Get the base letter for a slot code (A1→A, B2→B).
 */
export function getSlotLetter(slotCode) {
  return slotCode ? slotCode.charAt(0) : null;
}

/**
 * Is this a morning slot? (x1 = morning, x2 = afternoon)
 */
export function isMorningSlot(slotCode) {
  return slotCode?.endsWith('1');
}

export const SLOT_COLORS = {
  A: { bg: '#185FA5', text: '#E6F1FB' },
  B: { bg: '#3B6D11', text: '#EAF3DE' },
  C: { bg: '#854F0B', text: '#FAEEDA' },
  D: { bg: '#993556', text: '#FBEAF0' },
  E: { bg: '#534AB7', text: '#EEEDFE' },
  F: { bg: '#0F6E56', text: '#E1F5EE' },
  G: { bg: '#993C1D', text: '#FAECE7' },
  H: { bg: '#5F5E5A', text: '#F1EFE8' },
};

/**
 * Get colors for any slot code — extracts base letter.
 */
export function getSlotColors(slotCode) {
  const letter = getSlotLetter(slotCode);
  return SLOT_COLORS[letter] || { bg: '#444', text: '#fff' };
}
