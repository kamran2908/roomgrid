import React, { useState, useMemo, useEffect } from 'react';
import * as XLSX from 'xlsx';

// ─── Constants ────────────────────────────────────────────────────────────────
const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];
const SLOTS = [
  { id: 'T1', label: 'T1', time: '8:00–9:00 AM', isLunch: false },
  { id: 'T2', label: 'T2', time: '9:00–10:00 AM', isLunch: false },
  { id: 'T3', label: 'T3', time: '10:00–11:00 AM', isLunch: false },
  { id: 'T4', label: 'T4', time: '11:00–12:00 PM', isLunch: false },
  { id: 'T5', label: 'T5', time: '12:00–1:00 PM', isLunch: false },
  { id: 'LUNCH', label: 'LUNCH', time: '1:00–2:00 PM', isLunch: true },
  { id: 'T6', label: 'T6', time: '2:00–3:00 PM', isLunch: false },
  { id: 'T7', label: 'T7', time: '3:00–4:00 PM', isLunch: false },
  { id: 'T8', label: 'T8', time: '4:00–5:00 PM', isLunch: false },
  { id: 'T9', label: 'T9', time: '5:00–6:00 PM', isLunch: false },
  { id: 'T10', label: 'T10', time: '6:00–7:00 PM', isLunch: false },
];
const WORK_SLOTS = SLOTS.filter(s => !s.isLunch);
const MORNING_SLOTS = WORK_SLOTS.filter(s => ['T1','T2','T3','T4','T5'].includes(s.id));
const AFTERNOON_SLOTS = WORK_SLOTS.filter(s => ['T6','T7','T8','T9','T10'].includes(s.id));

// Session rules:
// Morning Session → Theory: T1-T5 | Lab: T6-T10
// Evening Session → Lab: T1-T5   | Theory: T6-T10
function getSlotsForType(type, session) {
  if (session === 'Morning') return type === 'Theory' ? MORNING_SLOTS : AFTERNOON_SLOTS;
  return type === 'Theory' ? AFTERNOON_SLOTS : MORNING_SLOTS;
}

// Returns display label for a slot: lab-band slots show L1, L2... theory-band show T1, T2...
function getSlotDisplayLabel(slotId, session) {
  const isMorning = ['T1','T2','T3','T4','T5'].includes(slotId);
  const isLabBand = (session === 'Morning' && !isMorning) || (session === 'Evening' && isMorning);
  if (isLabBand) {
    const labBand = session === 'Morning'
      ? ['T6','T7','T8','T9','T10']
      : ['T1','T2','T3','T4','T5'];
    return `L${labBand.indexOf(slotId) + 1}`;
  }
  const theoryBand = session === 'Morning'
    ? ['T1','T2','T3','T4','T5']
    : ['T6','T7','T8','T9','T10'];
  return `T${theoryBand.indexOf(slotId) + 1}`;
}
const FLOORS = [3, 2, 1];
const ROOMS_PER_FLOOR = 10;
const SECTIONS = ['Section A', 'Section B'];

const PRELOAD = [
  { id: 'A1', section: 'Section A', subject: 'Math', type: 'Theory', faculty: 'Dr. Smith', count: 3 },
  { id: 'A2', section: 'Section A', subject: 'Physics', type: 'Theory', faculty: 'Dr. Jones', count: 3 },
  { id: 'A3', section: 'Section A', subject: 'Chemistry', type: 'Theory', faculty: 'Dr. Lee', count: 3 },
  { id: 'A4', section: 'Section A', subject: 'CS Lab', type: 'Lab', faculty: 'Prof. Turing', count: 1 },
  { id: 'A5', section: 'Section A', subject: 'Electronics Lab', type: 'Lab', faculty: 'Dr. Ohm', count: 1 },
  { id: 'B1', section: 'Section B', subject: 'English', type: 'Theory', faculty: 'Dr. Clark', count: 3 },
  { id: 'B2', section: 'Section B', subject: 'Biology', type: 'Theory', faculty: 'Dr. Darwin', count: 3 },
  { id: 'B3', section: 'Section B', subject: 'Statistics', type: 'Theory', faculty: 'Dr. Euler', count: 3 },
  { id: 'B4', section: 'Section B', subject: 'Bio Lab', type: 'Lab', faculty: 'Dr. Darwin', count: 1 },
  { id: 'B5', section: 'Section B', subject: 'Physics Lab', type: 'Lab', faculty: 'Dr. Jones', count: 1 },
];

const SUBJECT_COLORS = {
  'Math': '#3B82F6', 'Physics': '#8B5CF6', 'Chemistry': '#EC4899',
  'CS Lab': '#06B6D4', 'Electronics Lab': '#F59E0B',
  'English': '#10B981', 'Biology': '#84CC16', 'Statistics': '#F97316',
  'Bio Lab': '#14B8A6', 'Physics Lab': '#A78BFA',
};
const getSubjectColor = (subject) => SUBJECT_COLORS[subject] || '#64748B';

// ─── Auto Scheduler ─────────────────────────────────────────────────────────
function generateSchedule(session = 'Morning') {
  const schedule = [];
  const allRooms = [];
  FLOORS.forEach(f => {
    for (let r = 1; r <= ROOMS_PER_FLOOR; r++) {
      allRooms.push({ id: `F${f}-R${String(r).padStart(2,'0')}`, floor: f, isLab: f === 3 });
    }
  });

  let labCounter = 1;
  for (const req of PRELOAD) {
    let placed = 0;
    const usedDays = new Set();
    const code = req.type === 'Lab' ? `L${labCounter++}` : null;
    // Strictly pick slots from the correct session band — NO mixing
    const allowedSlots = getSlotsForType(req.type, session);

    for (const day of DAYS) {
      if (placed >= req.count) break;
      if (req.type === 'Theory' && usedDays.has(day)) continue;

      for (const slot of allowedSlots) {
        if (placed >= req.count) break;
        const sectionClash = schedule.some(d => d.Section === req.section && d.Day === day && d.Slot === slot.id);
        const facultyClash = schedule.some(d => d.Faculty === req.faculty && d.Day === day && d.Slot === slot.id);
        if (sectionClash || facultyClash) continue;

        const validFloors = req.type === 'Theory' ? [1, 2] : [3];
        let assignedRoom = null;
        for (const r of allRooms) {
          if (!validFloors.includes(r.floor)) continue;
          const roomBusy = schedule.some(d => d.Room === r.id && d.Day === day && d.Slot === slot.id);
          if (!roomBusy) { assignedRoom = r.id; break; }
        }

        if (assignedRoom) {
          // Compute the display code based on position in its session band
          const labBandSlots = session === 'Morning'
            ? ['T6','T7','T8','T9','T10']
            : ['T1','T2','T3','T4','T5'];
          const theoryBandSlots = session === 'Morning'
            ? ['T1','T2','T3','T4','T5']
            : ['T6','T7','T8','T9','T10'];
          const displayCode = req.type === 'Lab'
            ? `L${labBandSlots.indexOf(slot.id) + 1}`
            : `T${theoryBandSlots.indexOf(slot.id) + 1}`;
          schedule.push({
            Section: req.section, Subject: req.subject, Type: req.type,
            Faculty: req.faculty, Room: assignedRoom, Day: day, Slot: slot.id,
            Session: session,
            Code: displayCode,
          });
          usedDays.add(day);
          placed++;
          break;
        }
      }
    }
  }
  return schedule;
}

// ─── Main Component ──────────────────────────────────────────────────────────
export default function EduGrid() {
  const [activeTab, setActiveTab] = useState('grid');
  const [scheduleData, setScheduleData] = useState([]);
  const [selectedDay, setSelectedDay] = useState('Monday');
  const [selectedSlot, setSelectedSlot] = useState('T1');
  const [viewSection, setViewSection] = useState('Section A');
  const [session, setSession] = useState('Morning'); // 'Morning' | 'Evening'
  const [logs, setLogs] = useState([]);
  const [hoveredRoom, setHoveredRoom] = useState(null);

  // Build allRooms once
  const allRooms = useMemo(() => {
    const rooms = [];
    FLOORS.forEach(f => {
      for (let r = 1; r <= ROOMS_PER_FLOOR; r++) {
        rooms.push({ id: `F${f}-R${String(r).padStart(2, '0')}`, floor: f, isLab: f === 3 });
      }
    });
    return rooms;
  }, []);

  // Seed on mount
  useEffect(() => {
    const data = generateSchedule('Morning');
    setScheduleData(data);
    setLogs(['Auto-scheduler initialized (Morning Session).', `${data.length} blocks scheduled.`]);
  }, []);

  // Occupied rooms for current filter
  const occupiedMap = useMemo(() => {
    const map = {};
    scheduleData.filter(d => d.Day === selectedDay && d.Slot === selectedSlot).forEach(d => map[d.Room] = d);
    return map;
  }, [scheduleData, selectedDay, selectedSlot]);

  const freeRooms = useMemo(() => allRooms.filter(r => !occupiedMap[r.id]), [allRooms, occupiedMap]);

  const runGenerator = () => {
    const data = generateSchedule(session);
    setScheduleData(data);
    const theoryBand = session === 'Morning' ? 'T1–T5 (Morning)' : 'T6–T10 (Afternoon)';
    const labBand = session === 'Morning' ? 'T6–T10 (Afternoon)' : 'T1–T5 (Morning)';
    setLogs([
      `Session: ${session}`,
      `Theory classes → ${theoryBand}`,
      `Lab classes    → ${labBand}`,
      `${data.filter(d=>d.Type==='Theory').length} theory blocks + ${data.filter(d=>d.Type==='Lab').length} lab blocks scheduled.`,
    ]);
  };

  const handleUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (evt) => {
      const wb = XLSX.read(evt.target.result, { type: 'binary' });
      const data = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]]);
      setScheduleData(data);
      setLogs(['File uploaded.', `${data.length} entries loaded.`]);
    };
    reader.readAsBinaryString(file);
  };

  const handleExport = () => {
    const ws = XLSX.utils.json_to_sheet(scheduleData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Timetable');
    XLSX.writeFile(wb, 'EduGrid_Export.xlsx');
  };

  // Stats
  const totalOccupied = Object.keys(occupiedMap).length;
  const totalFree = allRooms.length - totalOccupied;

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&family=Space+Mono:wght@400;700&display=swap');

        *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }

        :root {
          --bg: #0F172A;
          --surface: #1E293B;
          --surface2: #162032;
          --border: rgba(99,130,179,0.15);
          --border2: rgba(99,130,179,0.08);
          --blue: #3B82F6;
          --purple: #8B5CF6;
          --red: #EF4444;
          --green: #22C55E;
          --amber: #F59E0B;
          --text: #E2E8F0;
          --muted: #94A3B8;
          --dim: #475569;
          --font: 'DM Sans', sans-serif;
          --mono: 'Space Mono', monospace;
          --radius: 10px;
          --shadow: 0 4px 24px rgba(0,0,0,0.35);
        }

        body { background: var(--bg); color: var(--text); font-family: var(--font); -webkit-font-smoothing: antialiased; }

        /* ── Layout ── */
        .eg-root { display: flex; flex-direction: column; height: 100vh; overflow: hidden; }
        .eg-nav {
          display: flex; align-items: center; justify-content: space-between;
          padding: 0 28px; height: 60px;
          background: var(--surface); border-bottom: 1px solid var(--border);
          flex-shrink: 0; gap: 16px;
          box-shadow: 0 2px 12px rgba(0,0,0,0.3);
        }
        .eg-brand { display: flex; align-items: center; gap: 12px; }
        .eg-brand-icon {
          width: 34px; height: 34px; border-radius: 8px;
          background: linear-gradient(135deg, var(--blue), var(--purple));
          display: flex; align-items: center; justify-content: center;
          font-weight: 700; font-size: 13px; color: white;
          box-shadow: 0 0 20px rgba(59,130,246,0.4);
        }
        .eg-brand-text { font-size: 17px; font-weight: 700; color: white; letter-spacing: -0.3px; }
        .eg-brand-sub { font-size: 10px; color: var(--muted); letter-spacing: 0.5px; margin-top: 1px; }

        .eg-tabs { display: flex; gap: 4px; background: rgba(255,255,255,0.04); border: 1px solid var(--border); border-radius: 8px; padding: 4px; }
        .eg-tab {
          padding: 7px 18px; border-radius: 6px; font-size: 13px; font-weight: 500;
          color: var(--muted); cursor: pointer; border: none; background: none;
          font-family: var(--font); transition: all 0.18s ease; white-space: nowrap;
        }
        .eg-tab:hover { color: var(--text); background: rgba(255,255,255,0.06); }
        .eg-tab.active { background: var(--blue); color: white; font-weight: 600; box-shadow: 0 0 16px rgba(59,130,246,0.35); }

        .eg-nav-actions { display: flex; align-items: center; gap: 10px; }
        .eg-btn {
          display: inline-flex; align-items: center; gap: 7px;
          padding: 7px 16px; border-radius: 7px; font-size: 13px; font-weight: 500;
          cursor: pointer; border: 1px solid var(--border); font-family: var(--font);
          transition: all 0.18s ease; white-space: nowrap;
        }
        .eg-btn-ghost { background: transparent; color: var(--muted); }
        .eg-btn-ghost:hover { background: rgba(255,255,255,0.06); color: var(--text); }
        .eg-btn-primary { background: var(--blue); color: white; border-color: var(--blue); font-weight: 600; }
        .eg-btn-primary:hover { background: #2563EB; box-shadow: 0 0 20px rgba(59,130,246,0.4); }
        .eg-btn-outline { background: transparent; color: var(--blue); border-color: rgba(59,130,246,0.35); }
        .eg-btn-outline:hover { background: rgba(59,130,246,0.1); }

        .eg-main { flex: 1; display: flex; overflow: hidden; }

        /* ── Sidebar ── */
        .eg-sidebar {
          width: 240px; flex-shrink: 0;
          background: var(--surface2); border-right: 1px solid var(--border);
          display: flex; flex-direction: column;
          padding: 20px 16px; gap: 24px; overflow-y: auto;
        }
        .eg-section-label { font-size: 10px; font-weight: 700; color: var(--dim); letter-spacing: 1px; text-transform: uppercase; margin-bottom: 10px; }

        /* Day buttons */
        .eg-day-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 6px; }
        .eg-day-btn {
          padding: 8px 6px; border-radius: 7px; font-size: 12px; font-weight: 600;
          letter-spacing: 0.5px; border: 1px solid var(--border2); background: rgba(255,255,255,0.03);
          color: var(--muted); cursor: pointer; font-family: var(--font); transition: all 0.18s;
          text-align: center;
        }
        .eg-day-btn:hover { background: rgba(99,130,179,0.12); color: var(--text); }
        .eg-day-btn.active { background: rgba(59,130,246,0.15); border-color: rgba(59,130,246,0.5); color: var(--blue); }

        /* Slot list */
        .eg-slot-list { display: flex; flex-direction: column; gap: 4px; }
        .eg-slot-btn {
          display: flex; justify-content: space-between; align-items: center;
          padding: 8px 10px; border-radius: 7px; font-size: 12px;
          border: 1px solid transparent; background: none; color: var(--muted);
          cursor: pointer; font-family: var(--mono); transition: all 0.18s;
        }
        .eg-slot-btn:hover { background: rgba(255,255,255,0.04); color: var(--text); }
        .eg-slot-btn.active { background: rgba(59,130,246,0.12); border-color: rgba(59,130,246,0.4); color: #93C5FD; }
        .eg-slot-code { font-weight: 700; font-size: 11px; min-width: 28px; }
        .eg-slot-time { font-size: 10px; opacity: 0.7; }

        /* ── Content ── */
        .eg-content { flex: 1; overflow-y: auto; padding: 24px 28px; background: var(--bg); }

        /* ── Right Panel ── */
        .eg-rightpanel {
          width: 224px; flex-shrink: 0;
          background: var(--surface2); border-left: 1px solid var(--border);
          display: flex; flex-direction: column; overflow: hidden;
        }
        .eg-rp-header { padding: 18px 16px 14px; border-bottom: 1px solid var(--border); }
        .eg-rp-title { font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.8px; color: var(--green); display: flex; align-items: center; gap: 8px; margin-bottom: 6px; }
        .eg-rp-dot { width: 7px; height: 7px; border-radius: 50%; background: var(--green); box-shadow: 0 0 8px var(--green); animation: pulse 2s infinite; }
        @keyframes pulse { 0%,100%{opacity:1;transform:scale(1)} 50%{opacity:.7;transform:scale(1.2)} }
        .eg-rp-context { font-size: 12px; color: var(--muted); }
        .eg-rp-count { font-family: var(--mono); font-size: 28px; font-weight: 700; color: white; margin-top: 8px; }
        .eg-rp-count span { font-family: var(--font); font-size: 12px; color: var(--muted); font-weight: 400; margin-left: 4px; }

        .eg-rp-list { flex: 1; overflow-y: auto; padding: 12px; display: flex; flex-direction: column; gap: 5px; }
        .eg-rp-item {
          display: flex; justify-content: space-between; align-items: center;
          padding: 9px 10px; border-radius: 7px;
          border: 1px solid var(--border2); background: rgba(255,255,255,0.02);
          transition: background 0.15s;
        }
        .eg-rp-item:hover { background: rgba(255,255,255,0.05); }
        .eg-rp-id { font-family: var(--mono); font-size: 12px; font-weight: 700; color: var(--text); }
        .eg-rp-badge {
          font-size: 9px; font-weight: 700; letter-spacing: 0.5px; text-transform: uppercase;
          padding: 3px 7px; border-radius: 20px;
        }
        .eg-rp-badge.lab { background: rgba(139,92,246,0.15); color: #A78BFA; border: 1px solid rgba(139,92,246,0.3); }
        .eg-rp-badge.theory { background: rgba(59,130,246,0.12); color: #93C5FD; border: 1px solid rgba(59,130,246,0.25); }
        .eg-empty { text-align: center; padding: 32px 16px; color: var(--dim); font-size: 12px; font-style: italic; }

        /* ── Building Grid ── */
        .eg-building { display: flex; flex-direction: column; gap: 20px; }
        .eg-floor-card {
          background: var(--surface); border: 1px solid var(--border);
          border-radius: var(--radius); padding: 20px;
          box-shadow: var(--shadow);
        }
        .eg-floor-header { display: flex; align-items: center; gap: 12px; margin-bottom: 18px; }
        .eg-floor-tag {
          font-family: var(--mono); font-size: 12px; font-weight: 700;
          color: var(--blue); background: rgba(59,130,246,0.1);
          border: 1px solid rgba(59,130,246,0.3); border-radius: 6px;
          padding: 5px 12px; letter-spacing: 0.8px;
        }
        .eg-floor-tag.lab { color: #A78BFA; background: rgba(139,92,246,0.1); border-color: rgba(139,92,246,0.3); }
        .eg-floor-type { font-size: 12px; color: var(--muted); font-weight: 500; }
        .eg-floor-divider { flex: 1; height: 1px; background: linear-gradient(to right, var(--border), transparent); }

        .eg-rooms-grid { display: grid; grid-template-columns: repeat(10, 1fr); gap: 8px; }

        .eg-room {
          height: 80px; border-radius: 8px; border: 1.5px solid;
          padding: 8px 10px; display: flex; flex-direction: column;
          position: relative; overflow: hidden; cursor: default;
          transition: transform 0.18s, box-shadow 0.18s;
        }
        .eg-room:hover { transform: translateY(-2px); }
        .eg-room.free { border-color: rgba(34,197,94,0.25); background: rgba(34,197,94,0.04); }
        .eg-room.free:hover { border-color: rgba(34,197,94,0.5); box-shadow: 0 4px 16px rgba(34,197,94,0.12); }
        .eg-room.occupied-theory { border-color: rgba(59,130,246,0.4); background: rgba(59,130,246,0.07); }
        .eg-room.occupied-theory:hover { box-shadow: 0 4px 16px rgba(59,130,246,0.18); }
        .eg-room.occupied-lab { border-color: rgba(139,92,246,0.4); background: rgba(139,92,246,0.08); }
        .eg-room.occupied-lab:hover { box-shadow: 0 4px 16px rgba(139,92,246,0.18); }

        .eg-room-top { display: flex; justify-content: space-between; align-items: flex-start; }
        .eg-room-id { font-family: var(--mono); font-size: 11px; font-weight: 700; }
        .eg-room.free .eg-room-id { color: rgba(34,197,94,0.8); }
        .eg-room.occupied-theory .eg-room-id { color: #93C5FD; }
        .eg-room.occupied-lab .eg-room-id { color: #C4B5FD; }
        .eg-room-indicator { width: 7px; height: 7px; border-radius: 50%; }
        .eg-room.free .eg-room-indicator { background: var(--green); box-shadow: 0 0 6px var(--green); }
        .eg-room.occupied-theory .eg-room-indicator { background: var(--blue); box-shadow: 0 0 6px var(--blue); animation: pulse 2s infinite; }
        .eg-room.occupied-lab .eg-room-indicator { background: var(--purple); box-shadow: 0 0 6px var(--purple); animation: pulse 2s infinite; }

        .eg-room-body { margin-top: auto; }
        .eg-room-subject { font-size: 10px; font-weight: 600; color: var(--text); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
        .eg-room-free-label { font-size: 9px; color: rgba(34,197,94,0.5); letter-spacing: 1px; text-transform: uppercase; font-family: var(--mono); }
        
        /* Tooltip */
        .eg-room-tooltip {
          position: absolute; inset: 0; border-radius: 8px;
          background: rgba(15,23,42,0.96); backdrop-filter: blur(4px);
          border: 1px solid var(--border);
          display: flex; flex-direction: column; justify-content: center; align-items: center;
          padding: 8px; text-align: center; z-index: 5;
          opacity: 0; transition: opacity 0.2s;
        }
        .eg-room:hover .eg-room-tooltip { opacity: 1; }
        .eg-tt-type { font-size: 9px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.5px; padding: 2px 8px; border-radius: 20px; margin-bottom: 5px; }
        .eg-tt-type.theory { background: rgba(59,130,246,0.2); color: #93C5FD; }
        .eg-tt-type.lab { background: rgba(139,92,246,0.2); color: #C4B5FD; }
        .eg-tt-subject { font-size: 11px; font-weight: 700; color: white; margin-bottom: 2px; }
        .eg-tt-faculty { font-size: 10px; color: var(--muted); margin-bottom: 1px; }
        .eg-tt-section { font-size: 9px; color: var(--dim); }

        /* ── Stats Bar ── */
        .eg-stats-bar {
          display: flex; gap: 12px; margin-bottom: 20px;
        }
        .eg-stat {
          background: var(--surface); border: 1px solid var(--border); border-radius: 9px;
          padding: 14px 18px; display: flex; align-items: center; gap: 12px;
          flex: 1; max-width: 200px;
        }
        .eg-stat-icon { width: 36px; height: 36px; border-radius: 8px; display: flex; align-items: center; justify-content: center; font-size: 16px; flex-shrink: 0; }
        .eg-stat-val { font-family: var(--mono); font-size: 22px; font-weight: 700; color: white; line-height: 1; }
        .eg-stat-label { font-size: 11px; color: var(--muted); margin-top: 2px; font-weight: 500; }

        /* ── Timetable ── */
        .eg-timetable-wrap { display: flex; flex-direction: column; height: 100%; gap: 16px; }
        .eg-timetable-toolbar { display: flex; align-items: center; justify-content: space-between; }
        .eg-timetable-title { font-size: 18px; font-weight: 700; color: white; }
        .eg-timetable-title span { font-family: var(--mono); color: var(--blue); }

        .eg-select {
          background: var(--surface); border: 1px solid var(--border); color: var(--text);
          padding: 8px 14px; border-radius: 7px; font-size: 13px; font-family: var(--font);
          outline: none; cursor: pointer; transition: border-color 0.18s;
        }
        .eg-select:focus { border-color: var(--blue); }

        .eg-table-wrap { background: var(--surface); border: 1px solid var(--border); border-radius: var(--radius); overflow: auto; box-shadow: var(--shadow); }
        table { border-collapse: collapse; width: 100%; }
        table th, table td { border-bottom: 1px solid var(--border2); }
        
        .eg-th-day { padding: 14px 18px; font-size: 10px; font-weight: 700; text-transform: uppercase; letter-spacing: 1px; color: var(--dim); background: rgba(0,0,0,0.3); position: sticky; left: 0; z-index: 2; }
        .eg-th-slot { padding: 12px 10px; font-family: var(--mono); font-size: 11px; font-weight: 700; color: var(--muted); text-align: center; min-width: 100px; background: rgba(0,0,0,0.15); border-left: 1px solid var(--border2); }
        .eg-th-slot.lunch { background: rgba(245,158,11,0.06); color: var(--amber); }
        .eg-th-time { font-size: 9px; font-weight: 400; opacity: 0.6; margin-top: 3px; font-family: var(--font); display: block; }

        .eg-td-day { padding: 0 18px; font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 1.2px; color: var(--dim); background: rgba(0,0,0,0.25); position: sticky; left: 0; z-index: 1; white-space: nowrap; }
        .eg-td-empty { padding: 12px 10px; border-left: 1px solid var(--border2); background: rgba(0,0,0,0.05); min-height: 72px; min-width: 100px; }
        .eg-td-lunch { background: repeating-linear-gradient(45deg, rgba(245,158,11,0.03), rgba(245,158,11,0.03) 8px, transparent 8px, transparent 16px); border-left: 1px solid rgba(245,158,11,0.15); }
        .eg-td-entry { padding: 10px 10px; border-left: 3px solid; min-height: 72px; min-width: 100px; vertical-align: top; }

        .eg-cell { display: flex; flex-direction: column; gap: 3px; height: 100%; }
        .eg-cell-code { font-family: var(--mono); font-size: 10px; font-weight: 700; opacity: 0.7; }
        .eg-cell-subject { font-size: 12px; font-weight: 600; color: white; line-height: 1.3; }
        .eg-cell-faculty { font-size: 10px; color: var(--muted); margin-top: auto; }
        .eg-cell-room { font-family: var(--mono); font-size: 10px; color: var(--dim); }

        /* Legend */
        .eg-legend { display: flex; align-items: center; gap: 16px; }
        .eg-legend-item { display: flex; align-items: center; gap: 6px; font-size: 11px; color: var(--muted); }
        .eg-legend-dot { width: 10px; height: 10px; border-radius: 3px; }

        /* ── Generator ── */
        .eg-gen-wrap { max-width: 680px; margin: 0 auto; display: flex; flex-direction: column; gap: 20px; }
        .eg-card { background: var(--surface); border: 1px solid var(--border); border-radius: var(--radius); padding: 24px; box-shadow: var(--shadow); }
        .eg-card-title { font-size: 16px; font-weight: 700; color: white; margin-bottom: 6px; display: flex; align-items: center; gap: 10px; }
        .eg-card-desc { font-size: 13px; color: var(--muted); line-height: 1.6; margin-bottom: 20px; }
        .eg-subjects-table { width: 100%; border-collapse: collapse; margin-bottom: 20px; }
        .eg-subjects-table th { font-size: 10px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.8px; color: var(--dim); padding: 8px 10px; border-bottom: 1px solid var(--border); text-align: left; }
        .eg-subjects-table td { font-size: 12px; padding: 10px 10px; border-bottom: 1px solid var(--border2); color: var(--text); }
        .eg-pill { display: inline-block; padding: 2px 8px; border-radius: 20px; font-size: 10px; font-weight: 700; letter-spacing: 0.3px; }
        .eg-pill.theory { background: rgba(59,130,246,0.15); color: #93C5FD; }
        .eg-pill.lab { background: rgba(139,92,246,0.15); color: #C4B5FD; }

        .eg-terminal {
          background: rgba(0,0,0,0.4); border: 1px solid rgba(255,255,255,0.06);
          border-radius: 8px; padding: 16px; max-height: 200px; overflow-y: auto;
          font-family: var(--mono); font-size: 12px; line-height: 1.7;
        }
        .eg-log { display: flex; gap: 8px; }
        .eg-log-arrow { color: var(--dim); user-select: none; }
        .eg-log.success .eg-log-text { color: var(--green); }
        .eg-log.error .eg-log-text { color: var(--red); }
        .eg-log.info .eg-log-text { color: var(--blue); }

        /* Scrollbar */
        ::-webkit-scrollbar { width: 5px; height: 5px; }
        ::-webkit-scrollbar-track { background: transparent; }
        ::-webkit-scrollbar-thumb { background: rgba(99,130,179,0.25); border-radius: 99px; }
        ::-webkit-scrollbar-thumb:hover { background: rgba(99,130,179,0.45); }
      `}</style>

      <div className="eg-root">
        {/* ── Nav ─────────────────────────────── */}
        <nav className="eg-nav">
          <div className="eg-brand">
            <div className="eg-brand-icon">EG</div>
            <div>
              <div className="eg-brand-text">EduGrid</div>
              <div className="eg-brand-sub">Academic Timetable Scheduler</div>
            </div>
          </div>

          <div className="eg-tabs">
            <button className={`eg-tab ${activeTab === 'grid' ? 'active' : ''}`} onClick={() => setActiveTab('grid')}>🏢 Building Grid</button>
            <button className={`eg-tab ${activeTab === 'timetable' ? 'active' : ''}`} onClick={() => setActiveTab('timetable')}>📅 Timetable</button>
            <button className={`eg-tab ${activeTab === 'generator' ? 'active' : ''}`} onClick={() => setActiveTab('generator')}>⚙️ Generator</button>
          </div>

          <div className="eg-nav-actions">
            <label className="eg-btn eg-btn-ghost" style={{ cursor: 'pointer' }}>
              📁 Upload
              <input type="file" accept=".xlsx" style={{ display: 'none' }} onChange={handleUpload} />
            </label>
            <button className="eg-btn eg-btn-outline" onClick={handleExport}>📥 Export</button>
          </div>
        </nav>

        {/* ── Body ─────────────────────────────── */}
        <div className="eg-main">

          {/* ━━ BUILDING GRID TAB ━━ */}
          {activeTab === 'grid' && (
            <>
              {/* Left Sidebar */}
              <aside className="eg-sidebar">
                <div>
                  <div className="eg-section-label">Day</div>
                  <div className="eg-day-grid">
                    {DAYS.map(d => (
                      <button key={d} className={`eg-day-btn ${selectedDay === d ? 'active' : ''}`} onClick={() => setSelectedDay(d)}>
                        {d.slice(0, 3).toUpperCase()}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <div className="eg-section-label">Session</div>
                  <div style={{ display: 'flex', gap: 6, marginBottom: 4 }}>
                    <button
                      onClick={() => setSession('Morning')}
                      style={{
                        flex: 1, padding: '8px 4px', borderRadius: 7, fontSize: 11, fontWeight: 700,
                        border: `1px solid ${session==='Morning' ? 'rgba(251,191,36,0.6)' : 'rgba(99,130,179,0.12)'}`,
                        background: session==='Morning' ? 'rgba(251,191,36,0.1)' : 'rgba(255,255,255,0.03)',
                        color: session==='Morning' ? '#FCD34D' : 'var(--muted)', cursor: 'pointer',
                        fontFamily: 'var(--font)', letterSpacing: '0.3px',
                      }}
                    >☀️ Morning</button>
                    <button
                      onClick={() => setSession('Evening')}
                      style={{
                        flex: 1, padding: '8px 4px', borderRadius: 7, fontSize: 11, fontWeight: 700,
                        border: `1px solid ${session==='Evening' ? 'rgba(139,92,246,0.6)' : 'rgba(99,130,179,0.12)'}`,
                        background: session==='Evening' ? 'rgba(139,92,246,0.12)' : 'rgba(255,255,255,0.03)',
                        color: session==='Evening' ? '#C4B5FD' : 'var(--muted)', cursor: 'pointer',
                        fontFamily: 'var(--font)', letterSpacing: '0.3px',
                      }}
                    >🌙 Evening</button>
                  </div>
                  <div style={{ fontSize: 10, color: 'var(--dim)', lineHeight: 1.6, padding: '6px 2px' }}>
                    {session === 'Morning'
                      ? <>Theory → <b style={{color:'#93C5FD'}}>T1–T5</b> &nbsp;|&nbsp; Lab → <b style={{color:'#C4B5FD'}}>T6–T10</b></>
                      : <>Lab → <b style={{color:'#C4B5FD'}}>T1–T5</b> &nbsp;|&nbsp; Theory → <b style={{color:'#93C5FD'}}>T6–T10</b></>
                    }
                  </div>
                </div>
                <div>
                  <div className="eg-section-label">Time Slot</div>
                  <div className="eg-slot-list">
                    {WORK_SLOTS.map(t => {
                      const isMorning = ['T1','T2','T3','T4','T5'].includes(t.id);
                      const isTheoryBand = (session === 'Morning' && isMorning) || (session === 'Evening' && !isMorning);
                      const isLabBand = !isTheoryBand;
                      const bandColor = isTheoryBand ? 'rgba(59,130,246,0.15)' : 'rgba(139,92,246,0.12)';
                      const bandBorder = isTheoryBand ? 'rgba(59,130,246,0.3)' : 'rgba(139,92,246,0.3)';
                      return (
                        <button key={t.id}
                          className={`eg-slot-btn ${selectedSlot === t.id ? 'active' : ''}`}
                          onClick={() => setSelectedSlot(t.id)}
                          style={selectedSlot !== t.id ? { borderLeft: `3px solid ${isTheoryBand ? 'rgba(59,130,246,0.4)' : 'rgba(139,92,246,0.4)'}` } : {}}
                        >
                          <span className="eg-slot-code">{t.id}</span>
                          <span className="eg-slot-time">{t.time}</span>
                          <span style={{ fontSize: 8, fontFamily: 'var(--font)', color: isTheoryBand ? '#93C5FD' : '#C4B5FD', marginLeft: 4 }}>{isTheoryBand ? 'Th' : 'Lab'}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </aside>

              {/* Center */}
              <main className="eg-content">
                {/* Stats Row */}
                <div className="eg-stats-bar">
                  <div className="eg-stat">
                    <div className="eg-stat-icon" style={{ background: 'rgba(59,130,246,0.15)' }}>🏫</div>
                    <div>
                      <div className="eg-stat-val">{allRooms.length}</div>
                      <div className="eg-stat-label">Total Rooms</div>
                    </div>
                  </div>
                  <div className="eg-stat">
                    <div className="eg-stat-icon" style={{ background: 'rgba(239,68,68,0.15)' }}>🔴</div>
                    <div>
                      <div className="eg-stat-val" style={{ color: '#F87171' }}>{totalOccupied}</div>
                      <div className="eg-stat-label">Occupied</div>
                    </div>
                  </div>
                  <div className="eg-stat">
                    <div className="eg-stat-icon" style={{ background: 'rgba(34,197,94,0.12)' }}>🟢</div>
                    <div>
                      <div className="eg-stat-val" style={{ color: '#4ADE80' }}>{totalFree}</div>
                      <div className="eg-stat-label">Available</div>
                    </div>
                  </div>
                </div>

                {/* Building Floors */}
                <div className="eg-building">
                  {[3, 2, 1].map(floor => {
                    const isLab = floor === 3;
                    return (
                      <div key={floor} className="eg-floor-card">
                        <div className="eg-floor-header">
                          <div className={`eg-floor-tag ${isLab ? 'lab' : ''}`}>FLOOR {floor}</div>
                          <div className="eg-floor-type">{isLab ? 'Laboratory Rooms' : 'Theory Classrooms'}</div>
                          <div className="eg-floor-divider" />
                        </div>
                        <div className="eg-rooms-grid">
                          {allRooms.filter(r => r.floor === floor).map(room => {
                            const occ = occupiedMap[room.id];
                            let cls = 'eg-room free';
                            if (occ) cls = occ.Type === 'Lab' ? 'eg-room occupied-lab' : 'eg-room occupied-theory';

                            return (
                              <div key={room.id} className={cls}>
                                <div className="eg-room-top">
                                  <span className="eg-room-id">{room.id.split('-')[1]}</span>
                                  <div className="eg-room-indicator" />
                                </div>
                                <div className="eg-room-body">
                                  {occ
                                    ? <div className="eg-room-subject">{occ.Subject}</div>
                                    : <div className="eg-room-free-label">Free</div>
                                  }
                                </div>
                                {occ && (
                                  <div className="eg-room-tooltip">
                                    <div className={`eg-tt-type ${occ.Type === 'Lab' ? 'lab' : 'theory'}`}>{occ.Type}</div>
                                    <div className="eg-tt-subject">{occ.Subject}</div>
                                    <div className="eg-tt-faculty">{occ.Faculty}</div>
                                    <div className="eg-tt-section">{occ.Section}</div>
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </main>

              {/* Right: Free Rooms */}
              <aside className="eg-rightpanel">
                <div className="eg-rp-header">
                  <div className="eg-rp-title">
                    <div className="eg-rp-dot" />
                    Available
                  </div>
                  <div className="eg-rp-context">{selectedDay.slice(0, 3)} · {selectedSlot}</div>
                  <div className="eg-rp-count">{freeRooms.length}<span>rooms</span></div>
                </div>
                <div className="eg-rp-list">
                  {freeRooms.length > 0 ? freeRooms.map(r => (
                    <div key={r.id} className="eg-rp-item">
                      <span className="eg-rp-id">{r.id}</span>
                      <span className={`eg-rp-badge ${r.isLab ? 'lab' : 'theory'}`}>{r.isLab ? 'Lab' : 'Theory'}</span>
                    </div>
                  )) : (
                    <div className="eg-empty">All rooms occupied.</div>
                  )}
                </div>
              </aside>
            </>
          )}

          {/* ━━ TIMETABLE TAB ━━ */}
          {activeTab === 'timetable' && (
            <main className="eg-content">
              <div className="eg-timetable-wrap">
                <div className="eg-timetable-toolbar">
                  <div>
                    <div className="eg-timetable-title">Weekly <span>Timetable</span></div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <div className="eg-legend">
                      <div className="eg-legend-item"><div className="eg-legend-dot" style={{ background: '#3B82F6' }} />Theory</div>
                      <div className="eg-legend-item"><div className="eg-legend-dot" style={{ background: '#8B5CF6' }} />Lab</div>
                      <div className="eg-legend-item"><div className="eg-legend-dot" style={{ background: '#F59E0B' }} />Lunch</div>
                    </div>
                    <select className="eg-select" value={viewSection} onChange={e => setViewSection(e.target.value)}>
                      {SECTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </div>
                </div>

                <div className="eg-table-wrap">
                  <table>
                    <thead>
                      <tr>
                        <th className="eg-th-day">Day</th>
                        {SLOTS.map(s => {
                          const isLabBand = !s.isLunch && (
                            (session === 'Morning' && ['T6','T7','T8','T9','T10'].includes(s.id)) ||
                            (session === 'Evening' && ['T1','T2','T3','T4','T5'].includes(s.id))
                          );
                          const displayLabel = s.isLunch ? 'LUNCH' : getSlotDisplayLabel(s.id, session);
                          return (
                            <th key={s.id} className={`eg-th-slot ${s.isLunch ? 'lunch' : ''}`}
                              style={!s.isLunch ? { borderTop: `3px solid ${isLabBand ? 'rgba(139,92,246,0.5)' : 'rgba(59,130,246,0.4)'}` } : {}}>
                              <span style={{ color: isLabBand ? '#C4B5FD' : undefined }}>{displayLabel}</span>
                              <span className="eg-th-time">{s.time.split('–')[0]}</span>
                            </th>
                          );
                        })}
                      </tr>
                    </thead>
                    <tbody>
                      {DAYS.map(day => (
                        <tr key={day}>
                          <td className="eg-td-day">{day.slice(0, 3).toUpperCase()}</td>
                          {SLOTS.map(slot => {
                            if (slot.isLunch) return <td key={slot.id} className="eg-td-empty eg-td-lunch" style={{ textAlign: 'center', verticalAlign: 'middle', fontSize: 10, color: 'rgba(245,158,11,0.5)', letterSpacing: 1 }}>LUNCH</td>;

                            const entry = scheduleData.find(d => d.Day === day && d.Slot === slot.id && d.Section === viewSection);
                            if (!entry) return <td key={slot.id} className="eg-td-empty" />;

                            const isLab = entry.Type === 'Lab';
                            const color = isLab ? '#8B5CF6' : '#3B82F6';
                            const bodyBg = isLab ? 'rgba(139,92,246,0.08)' : 'rgba(59,130,246,0.07)';
                            return (
                              <td key={slot.id} className="eg-td-entry" style={{ borderLeftColor: color, background: bodyBg }}>
                                <div className="eg-cell">
                                  <div className="eg-cell-code" style={{ color }}>{entry.Code}</div>
                                  <div className="eg-cell-subject">{entry.Subject}</div>
                                  <div className="eg-cell-faculty">{entry.Faculty}</div>
                                  <div className="eg-cell-room">{entry.Room}</div>
                                </div>
                              </td>
                            );
                          })}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </main>
          )}

          {/* ━━ GENERATOR TAB ━━ */}
          {activeTab === 'generator' && (
            <main className="eg-content">
              <div className="eg-gen-wrap">
                <div className="eg-card">
                  <div className="eg-card-title">⚙️ Auto-Scheduler Engine</div>
                  <div className="eg-card-desc">
                    Generates a full weekly timetable with strict session banding. Theory &amp; Lab are never mixed in the same time band.
                  </div>

                  <div className="eg-section-label" style={{ marginBottom: 8 }}>Session Mode</div>
                  <div style={{ display: 'flex', gap: 8, marginBottom: 20 }}>
                    {['Morning', 'Evening'].map(s => (
                      <button key={s} onClick={() => setSession(s)} style={{
                        flex: 1, padding: '10px 8px', borderRadius: 8, fontSize: 13, fontWeight: 600,
                        border: `1px solid ${session===s ? (s==='Morning' ? 'rgba(251,191,36,0.6)' : 'rgba(139,92,246,0.6)') : 'rgba(99,130,179,0.15)'}`,
                        background: session===s ? (s==='Morning' ? 'rgba(251,191,36,0.1)' : 'rgba(139,92,246,0.12)') : 'rgba(255,255,255,0.03)',
                        color: session===s ? (s==='Morning' ? '#FCD34D' : '#C4B5FD') : 'var(--muted)',
                        cursor: 'pointer', fontFamily: 'var(--font)',
                      }}>
                        {s === 'Morning' ? '☀️' : '🌙'} {s} Session
                      </button>
                    ))}
                  </div>
                  <div style={{ background: 'rgba(0,0,0,0.3)', border: '1px solid var(--border2)', borderRadius: 8, padding: '12px 14px', marginBottom: 20, fontSize: 12, lineHeight: 1.9 }}>
                    {session === 'Morning' ? (
                      <><span style={{color:'#93C5FD'}}>Theory</span> classes → <b>T1–T5</b> (8 AM – 1 PM) &nbsp;·&nbsp; <span style={{color:'#C4B5FD'}}>Lab</span> classes → <b>T6–T10</b> (2 PM – 7 PM)</>
                    ) : (
                      <><span style={{color:'#C4B5FD'}}>Lab</span> classes → <b>T1–T5</b> (8 AM – 1 PM) &nbsp;·&nbsp; <span style={{color:'#93C5FD'}}>Theory</span> classes → <b>T6–T10</b> (2 PM – 7 PM)</>
                    )}
                  </div>

                  <div className="eg-section-label" style={{ marginBottom: 12 }}>Loaded Subjects</div>
                  <table className="eg-subjects-table">
                    <thead>
                      <tr>
                        <th>Section</th>
                        <th>Subject</th>
                        <th>Type</th>
                        <th>Faculty</th>
                        <th>Freq/Week</th>
                      </tr>
                    </thead>
                    <tbody>
                      {PRELOAD.map(s => (
                        <tr key={s.id}>
                          <td style={{ color: 'var(--muted)' }}>{s.section}</td>
                          <td style={{ fontWeight: 600 }}>{s.subject}</td>
                          <td><span className={`eg-pill ${s.type === 'Lab' ? 'lab' : 'theory'}`}>{s.type}</span></td>
                          <td style={{ color: 'var(--muted)' }}>{s.faculty}</td>
                          <td style={{ textAlign: 'center', fontFamily: 'var(--mono)', fontSize: 13, color: 'var(--muted)' }}>{s.count}×</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>

                  <button className="eg-btn eg-btn-primary" style={{ width: '100%', justifyContent: 'center', padding: '12px' }} onClick={runGenerator}>
                    🔄 Generate New Timetable
                  </button>
                </div>

                <div className="eg-card">
                  <div className="eg-card-title">🖥️ Diagnostics</div>
                  <div className="eg-terminal">
                    {logs.length === 0 && <div className="eg-log info"><span className="eg-log-arrow">›</span><span className="eg-log-text">Waiting for generator run...</span></div>}
                    {logs.map((log, i) => (
                      <div key={i} className={`eg-log ${log.includes('Fail') || log.includes('error') ? 'error' : 'success'}`}>
                        <span className="eg-log-arrow">›</span>
                        <span className="eg-log-text">{log}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </main>
          )}
        </div>
      </div>
    </>
  );
}
