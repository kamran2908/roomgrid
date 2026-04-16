import { useState } from 'react';
import { useTimetableStore } from '../store/timetableStore';
import { DAYS, ALL_PERIODS, PERIOD_TIMES, getSlotForCell, getSlotColors } from '../constants/slots';
import { ALL_ROOMS, getFloorForRoom } from '../constants/rooms';
import SubjectForm from './SubjectForm';
import SlotBadge from './SlotBadge';
import { DoorOpen } from 'lucide-react';

export default function FreeRoomsPanel() {
  const [selectedDay, setSelectedDay] = useState('MON');
  const [selectedPeriod, setSelectedPeriod] = useState('P1');
  const [assignModal, setAssignModal] = useState(null);
  const assignments = useTimetableStore((s) => s.assignments);

  const currentSlotCode = getSlotForCell(selectedDay, selectedPeriod);

  const occupiedSet = new Set(
    assignments
      .filter((a) => a.day === selectedDay && a.periodId === selectedPeriod)
      .map((a) => a.roomId)
  );
  const freeRooms = ALL_ROOMS.filter((r) => !occupiedSet.has(r));

  const byFloor = { 1: [], 2: [], 3: [] };
  freeRooms.forEach((r) => {
    const floor = getFloorForRoom(r);
    if (floor) byFloor[floor].push(r);
  });

  return (
    <div className="space-y-5">
      <div className="bg-slate-800 border border-slate-700 rounded-xl p-4 flex flex-wrap gap-4 items-center">
        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold text-slate-400">DAY</span>
          <div className="flex gap-1">
            {DAYS.map((d) => (
              <button key={d} onClick={() => setSelectedDay(d)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                  selectedDay === d ? 'bg-indigo-600 text-white' : 'bg-slate-700 text-slate-300 hover:bg-slate-600'
                }`}>{d}</button>
            ))}
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold text-slate-400">PERIOD</span>
          <div className="flex flex-wrap gap-1">
            {ALL_PERIODS.map((p) => (
              <button key={p} onClick={() => setSelectedPeriod(p)}
                className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-all ${
                  selectedPeriod === p ? 'bg-amber-500 text-slate-900' : 'bg-slate-700 text-slate-300 hover:bg-slate-600'
                }`}>{p}</button>
            ))}
          </div>
        </div>
        <div className="ml-auto flex items-center gap-3 text-xs text-slate-400">
          {currentSlotCode ? (
            <span className="flex items-center gap-1.5">Slot: <SlotBadge code={currentSlotCode} small /></span>
          ) : (
            <span className="text-slate-500">No slot (free period)</span>
          )}
          <span>{PERIOD_TIMES[selectedPeriod]}</span>
          <span className="text-emerald-400 font-semibold">{freeRooms.length} free</span>
        </div>
      </div>

      {[3, 2, 1].map((floor) => {
        const rooms = byFloor[floor];
        return (
          <div key={floor} className="bg-slate-800 border border-slate-700 rounded-xl overflow-hidden">
            <div className="flex items-center justify-between px-5 py-3 border-b border-slate-700">
              <span className="text-sm font-bold text-white">Floor {floor}</span>
              <span className="text-xs text-emerald-400">{rooms.length} available</span>
            </div>
            {rooms.length === 0 ? (
              <p className="text-slate-500 text-sm text-center py-6">No free rooms on this floor</p>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2 p-4">
                {rooms.map((roomId) => (
                  <div key={roomId}
                    className="bg-emerald-900/20 border border-emerald-700/40 rounded-lg p-3 flex flex-col items-center gap-2 hover:bg-emerald-900/40 transition-all group">
                    <DoorOpen size={16} className="text-emerald-400" />
                    <span className="text-sm font-bold text-white">{roomId}</span>
                    <span className="text-xs text-slate-400">Floor {floor}</span>
                    <button onClick={() => setAssignModal(roomId)}
                      className="opacity-0 group-hover:opacity-100 transition-opacity text-xs bg-indigo-600 hover:bg-indigo-500 text-white px-2 py-1 rounded-md">
                      Assign
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        );
      })}

      {assignModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm">
          <div className="w-full max-w-md mx-4 max-h-[90vh] overflow-y-auto">
            <SubjectForm prefilledRoom={assignModal} onClose={() => setAssignModal(null)} />
          </div>
        </div>
      )}
    </div>
  );
}
