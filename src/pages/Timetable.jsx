import { useMemo, useState } from 'react';
import TimetableGrid from '../components/TimetableGrid';
import { useTimetableStore } from '../store/timetableStore';
import { SLOT_NAMES_MORNING, SLOT_NAMES_AFTERNOON, getSlotColors, SLOT_DAYS } from '../constants/slots';
import LiveIndicator from '../components/LiveIndicator';
import { CalendarDays, Sun, Moon, Users, LayoutGrid } from 'lucide-react';

export default function TimetablePage() {
  const subjects = useTimetableStore((s) => s.subjects);

  // Extract unique sections from subjects
  const sections = useMemo(() => {
    const set = new Set(subjects.map((s) => s.section).filter(Boolean));
    return Array.from(set).sort();
  }, [subjects]);

  const [activeTab, setActiveTab] = useState('all');

  // Ensure activeTab is valid
  const validTab = activeTab === 'all' || sections.includes(activeTab) ? activeTab : 'all';

  return (
    <div className="space-y-6">
      {/* Page header */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-2">
            <CalendarDays size={24} className="text-indigo-400" />
            Timetable
          </h1>
          <p className="text-slate-400 text-sm mt-1">
            {subjects.length} subject{subjects.length !== 1 ? 's' : ''} · {sections.length} section{sections.length !== 1 ? 's' : ''}
          </p>
        </div>
        <LiveIndicator />
      </div>

      {/* Slot legend */}
      <div className="bg-slate-800 border border-slate-700 rounded-xl p-4 space-y-2">
        <div className="flex items-center gap-2 flex-wrap">
          <Sun size={13} className="text-amber-400" />
          <span className="text-xs text-amber-300 font-semibold mr-1">Morning:</span>
          {SLOT_NAMES_MORNING.map((s) => {
            const c = getSlotColors(s);
            const days = (SLOT_DAYS[s] || []).join(', ');
            return (
              <span key={s} className="px-2 py-0.5 rounded text-xs font-bold cursor-default"
                style={{ backgroundColor: c.bg, color: c.text }} title={`${s} → ${days}`}>
                {s}
              </span>
            );
          })}
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <Moon size={13} className="text-sky-400" />
          <span className="text-xs text-sky-300 font-semibold mr-1">Afternoon:</span>
          {SLOT_NAMES_AFTERNOON.map((s) => {
            const c = getSlotColors(s);
            const days = (SLOT_DAYS[s] || []).join(', ');
            return (
              <span key={s} className="px-2 py-0.5 rounded text-xs font-bold cursor-default"
                style={{ backgroundColor: c.bg, color: c.text }} title={`${s} → ${days}`}>
                {s}
              </span>
            );
          })}
        </div>
      </div>

      {/* Section tabs */}
      {sections.length > 0 && (
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-xs font-semibold text-slate-400 flex items-center gap-1">
            <Users size={13} /> View:
          </span>
          <button
            onClick={() => setActiveTab('all')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
              validTab === 'all'
                ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-900/40'
                : 'bg-slate-700 text-slate-300 hover:bg-slate-600'
            }`}
          >
            <LayoutGrid size={12} /> All Sections
          </button>
          {sections.map((sec) => {
            const count = subjects.filter((s) => s.section === sec).length;
            return (
              <button key={sec}
                onClick={() => setActiveTab(sec)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                  validTab === sec
                    ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-900/40'
                    : 'bg-slate-700 text-slate-300 hover:bg-slate-600'
                }`}
              >
                {sec}
                <span className="ml-1.5 opacity-60">({count})</span>
              </button>
            );
          })}
        </div>
      )}

      {/* Timetable grids */}
      {validTab === 'all' ? (
        sections.length > 0 ? (
          <div className="space-y-8">
            {sections.map((sec) => (
              <TimetableGrid key={sec} section={sec} />
            ))}
          </div>
        ) : (
          <TimetableGrid />
        )
      ) : (
        <TimetableGrid section={validTab} />
      )}
    </div>
  );
}
