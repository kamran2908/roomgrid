import { useState } from 'react';
import { useTimetableStore } from '../store/timetableStore';
import { DAYS, ALL_PERIODS, PERIOD_TIMES, getSlotForCell, getSlotColors } from '../constants/slots';
import { ROOMS_BY_FLOOR, FLOORS } from '../constants/rooms';
import SlotBadge from './SlotBadge';
import { Building2 } from 'lucide-react';

export default function BuildingView() {
  const [selectedDay, setSelectedDay] = useState('MON');
  const [selectedPeriod, setSelectedPeriod] = useState('P1');
  const assignments = useTimetableStore((s) => s.assignments);

  const currentSlotCode = getSlotForCell(selectedDay, selectedPeriod);

  const occupancyMap = {};
  assignments
    .filter((a) => a.day === selectedDay && a.periodId === selectedPeriod)
    .forEach((a) => { occupancyMap[a.roomId] = a; });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-4 bg-slate-800 border border-slate-700 rounded-xl p-4">
        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold text-slate-400 w-10">DAY</span>
          <div className="flex gap-1">
            {DAYS.map((d) => (
              <button key={d} onClick={() => setSelectedDay(d)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                  selectedDay === d ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-900/50' : 'bg-slate-700 text-slate-300 hover:bg-slate-600'
                }`}>{d}</button>
            ))}
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold text-slate-400 w-14">PERIOD</span>
          <div className="flex flex-wrap gap-1">
            {ALL_PERIODS.map((p) => (
              <button key={p} onClick={() => setSelectedPeriod(p)}
                className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-all ${
                  selectedPeriod === p ? 'bg-amber-500 text-slate-900 shadow' : 'bg-slate-700 text-slate-300 hover:bg-slate-600'
                }`}>{p}</button>
            ))}
          </div>
        </div>
        <div className="ml-auto flex items-center gap-3 text-xs text-slate-400 font-medium">
          {currentSlotCode ? (
            <span className="flex items-center gap-1.5">
              Active Slot: <SlotBadge code={currentSlotCode} small />
            </span>
          ) : (
            <span className="text-slate-500">No slot</span>
          )}
          <span>{selectedDay} · {selectedPeriod} · {PERIOD_TIMES[selectedPeriod]}</span>
        </div>
      </div>

      {[...FLOORS].reverse().map((floor) => {
        const rooms = ROOMS_BY_FLOOR[floor];
        const occupied = rooms.filter((r) => occupancyMap[r]);
        const free = rooms.filter((r) => !occupancyMap[r]);

        return (
          <div key={floor} className="bg-slate-800 border border-slate-700 rounded-xl overflow-hidden">
            <div className="flex items-center justify-between px-5 py-3 border-b border-slate-700 bg-slate-800/80">
              <div className="flex items-center gap-2">
                <Building2 size={16} className="text-indigo-400" />
                <span className="font-bold text-white text-sm">Floor {floor}</span>
              </div>
              <div className="flex items-center gap-4 text-xs">
                <span className="flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-red-500 inline-block" />
                  <span className="text-slate-400">{occupied.length} occupied</span>
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 inline-block" />
                  <span className="text-slate-400">{free.length} free</span>
                </span>
              </div>
            </div>
            <div className="grid grid-cols-5 sm:grid-cols-10 gap-2 p-4">
              {rooms.map((roomId) => {
                const occ = occupancyMap[roomId];
                return (
                  <div key={roomId} className={`rounded-lg border p-2 text-center transition-all ${
                    occ ? 'bg-red-900/30 border-red-700/60' : 'bg-emerald-900/20 border-emerald-700/40 hover:bg-emerald-900/40'
                  }`}>
                    <div className={`w-2 h-2 rounded-full mx-auto mb-1 ${occ ? 'bg-red-500' : 'bg-emerald-500'}`} />
                    <div className="text-xs font-bold text-white leading-tight">{roomId.split('-')[1]}</div>
                    {occ ? (
                      <div className="mt-1 space-y-0.5">
                        <SlotBadge code={occ.slotCode} small />
                        <div className="text-xs text-red-300 font-semibold truncate">{occ.subject?.subjectCode}</div>
                        <div className="text-xs text-slate-400 truncate">{occ.subject?.section}</div>
                      </div>
                    ) : (
                      <div className="text-xs text-emerald-400 mt-1">FREE</div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
}
