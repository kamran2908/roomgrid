import { useState } from 'react';
import { useTimetableStore } from '../store/timetableStore';
import {
  DAYS, MORNING_PERIODS, AFTERNOON_PERIODS, PERIOD_TIMES,
  TIMETABLE_GRID, getSlotForCell, getSlotColors,
  SLOT_NAMES_MORNING, SLOT_NAMES_AFTERNOON, SLOT_DAYS,
} from '../constants/slots';
import SlotBadge from './SlotBadge';
import LiveIndicator from './LiveIndicator';

const COLUMNS = [...MORNING_PERIODS, 'LUNCH', ...AFTERNOON_PERIODS];

export default function TimetableGrid({ section = null }) {
  const assignments = useTimetableStore((s) => s.assignments);
  const [tooltip, setTooltip] = useState(null);

  // Filter assignments by section if provided
  const filtered = section
    ? assignments.filter((a) => a.subject?.section === section)
    : assignments;

  // Build lookup
  const lookup = {};
  filtered.forEach((a) => {
    lookup[`${a.day}|${a.periodId}`] = a;
  });

  // Count assigned slots for this section
  const assignedSlots = new Set(filtered.map((a) => a.slotCode));

  return (
    <div className="w-full space-y-3">
      {/* Header */}
      <div className="flex items-center justify-between px-1">
        <div className="flex items-center gap-3">
          <h3 className="text-sm font-bold text-slate-300">
            {section ? (
              <>
                <span className="text-indigo-400">{section}</span> — Timetable
              </>
            ) : (
              'EduGrid — All Sections Combined'
            )}
          </h3>
          <span className="text-xs text-slate-500">
            {assignedSlots.size} slot{assignedSlots.size !== 1 ? 's' : ''} filled
          </span>
        </div>
        <div className="flex items-center gap-3">
          {!section && <LiveIndicator />}
          <span className="text-xs text-slate-500">
            <span className="text-amber-300 font-semibold">x1</span> Morning
            {' · '}
            <span className="text-sky-300 font-semibold">x2</span> Afternoon
          </span>
        </div>
      </div>

      {/* Grid */}
      <div className="overflow-x-auto rounded-xl border border-slate-700">
        <table className="w-full border-collapse text-xs min-w-[1000px]">
          <thead>
            <tr className="bg-slate-800">
              <th className="px-3 py-3 text-left text-slate-400 font-semibold border-b border-r border-slate-700 w-16 sticky left-0 bg-slate-800 z-10">
                Day
              </th>
              {COLUMNS.map((col) => {
                if (col === 'LUNCH') {
                  return (
                    <th key="LUNCH" className="px-2 py-3 text-center text-slate-500 font-medium border-b border-r border-slate-700 bg-slate-900/80 w-12">
                      <div className="text-xs font-bold text-orange-400/60">LUNCH</div>
                      <div className="text-slate-600 text-xs">1–2 PM</div>
                    </th>
                  );
                }
                const isMorning = MORNING_PERIODS.includes(col);
                return (
                  <th key={col} className={`px-2 py-3 text-center font-semibold border-b border-r border-slate-700 ${isMorning ? 'text-amber-300' : 'text-sky-300'}`}>
                    <div>Period {col.replace('P', '')}</div>
                    <div className="text-slate-500 font-normal text-xs mt-0.5 whitespace-nowrap">{PERIOD_TIMES[col]}</div>
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {DAYS.map((day, di) => (
              <tr key={day} className={di % 2 === 0 ? 'bg-slate-900/80' : 'bg-slate-800/50'}>
                <td className="px-3 py-3 font-bold text-white border-r border-b border-slate-700 sticky left-0 bg-inherit z-10 text-sm">
                  {day}
                </td>
                {COLUMNS.map((col) => {
                  if (col === 'LUNCH') {
                    return <td key="LUNCH" className="border-r border-b border-slate-700 bg-slate-900/60 text-center text-slate-600 py-3">🍽</td>;
                  }

                  const slotCode = getSlotForCell(day, col);
                  if (!slotCode) {
                    return <td key={col} className="border-r border-b border-slate-700 text-center text-slate-600 py-3">—</td>;
                  }

                  const colors = getSlotColors(slotCode);
                  const assignment = lookup[`${day}|${col}`];

                  return (
                    <td key={col} className="border-r border-b border-slate-700 py-1 px-1 relative cursor-pointer"
                      onMouseEnter={(e) => {
                        if (assignment) {
                          const rect = e.currentTarget.getBoundingClientRect();
                          setTooltip({ assignment, x: rect.left, y: rect.bottom });
                        }
                      }}
                      onMouseLeave={() => setTooltip(null)}>
                      <div
                        className={`rounded-md px-2 py-2 text-center min-h-[48px] flex flex-col items-center justify-center transition-all hover:brightness-110 ${
                          !assignment ? 'opacity-30' : ''
                        }`}
                        style={{ backgroundColor: colors.bg, color: colors.text }}>
                        <div className="font-extrabold text-sm leading-tight">{slotCode}</div>
                        {assignment ? (
                          <div className="text-xs opacity-90 truncate leading-tight mt-0.5 font-semibold">
                            {assignment.subject?.subjectCode || '—'}
                          </div>
                        ) : (
                          <div className="text-xs opacity-50 leading-tight mt-0.5">—</div>
                        )}
                      </div>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>

        {tooltip && (
          <div className="fixed z-50 pointer-events-none" style={{ left: tooltip.x, top: tooltip.y + 4 }}>
            <div className="bg-slate-900 border border-slate-600 rounded-xl shadow-2xl p-3 text-xs w-56">
              <div className="flex items-center gap-2 mb-2">
                <SlotBadge code={tooltip.assignment.slotCode} small />
                <span className="font-bold text-white">{tooltip.assignment.subject?.subjectCode}</span>
              </div>
              <div className="space-y-0.5 text-slate-400">
                <p><span className="text-slate-300">Subject:</span> {tooltip.assignment.subject?.subjectName}</p>
                <p><span className="text-slate-300">Faculty:</span> {tooltip.assignment.subject?.faculty}</p>
                <p><span className="text-slate-300">Section:</span> {tooltip.assignment.subject?.section}</p>
                <p><span className="text-slate-300">Room:</span> {tooltip.assignment.roomId}</p>
                <p><span className="text-slate-300">Time:</span> {PERIOD_TIMES[tooltip.assignment.periodId]}</p>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
