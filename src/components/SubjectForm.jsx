import { useState } from 'react';
import { useTimetableStore } from '../store/timetableStore';
import {
  SLOT_NAMES_MORNING, SLOT_NAMES_AFTERNOON,
  getSlotAssignments, getSlotColors, getSlotLetter, PERIOD_TIMES, DAYS,
} from '../constants/slots';
import { ROOMS_BY_FLOOR, FLOORS } from '../constants/rooms';
import { PlusCircle, X, Loader2, CalendarDays, Sun, Moon } from 'lucide-react';

function SlotPreview({ slot }) {
  const assignments = getSlotAssignments(slot);
  const colors = getSlotColors(slot);
  const isMorning = slot.endsWith('1');

  return (
    <div className="bg-slate-900/80 rounded-lg p-3 border border-slate-700">
      <div className="flex items-center gap-2 mb-2">
        <CalendarDays size={13} className="text-slate-400" />
        <span className="text-xs font-semibold text-slate-300">
          Slot {slot} — {isMorning ? 'Morning' : 'Afternoon'} · {assignments.length} periods/week
        </span>
      </div>
      <div className="space-y-1.5">
        {assignments.map(({ day, periodId, slotCode }) => (
          <div key={`${day}-${periodId}`} className="flex items-center gap-2">
            <span className="text-xs font-bold text-white w-9">{day}</span>
            <span
              className="px-2 py-0.5 rounded text-xs font-bold"
              style={{ backgroundColor: colors.bg, color: colors.text }}
            >
              {slotCode}
            </span>
            <span className="text-xs text-slate-500">{periodId} · {PERIOD_TIMES[periodId]}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function SubjectForm({ prefilledRoom = null, onClose }) {
  const [form, setForm] = useState({
    subjectName: '',
    subjectCode: '',
    faculty: '',
    section: '',
    slot: 'A1',
    roomId: prefilledRoom || 'F1-R01',
  });
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const addSubject = useTimetableStore((s) => s.addSubject);

  const handleChange = (e) => {
    setForm((f) => ({ ...f, [e.target.name]: e.target.value }));
    setError('');
    setSuccess('');
  };

  const selectSlot = (s) => {
    setForm((f) => ({ ...f, slot: s }));
    setError('');
    setSuccess('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const { roomId, ...subject } = form;
    if (!subject.subjectName || !subject.subjectCode || !subject.faculty || !subject.section) {
      setError('All fields are required.');
      return;
    }
    setIsSubmitting(true);
    setError('');
    try {
      const err = await addSubject(subject, roomId);
      if (err) {
        setError(err);
      } else {
        setSuccess(`✓ ${subject.subjectCode} (${subject.section}) added for slot ${subject.slot}.`);
        setForm({ subjectName: '', subjectCode: '', faculty: '', section: '', slot: 'A1', roomId: prefilledRoom || 'F1-R01' });
        if (onClose) setTimeout(onClose, 1200);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="bg-slate-800 rounded-xl border border-slate-700 p-6">
      <div className="flex items-center justify-between mb-5">
        <h2 className="text-lg font-semibold text-white flex items-center gap-2">
          <PlusCircle size={20} className="text-indigo-400" />
          Add Subject
        </h2>
        {onClose && (
          <button onClick={onClose} disabled={isSubmitting} className="text-slate-400 hover:text-white transition-colors disabled:opacity-50">
            <X size={20} />
          </button>
        )}
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Slot selector — grouped Morning / Afternoon */}
        <div>
          <label className="block text-xs font-medium text-slate-400 mb-2">Slot</label>

          {/* Morning slots */}
          <div className="mb-2">
            <div className="flex items-center gap-1.5 mb-1.5">
              <Sun size={12} className="text-amber-400" />
              <span className="text-xs text-amber-300 font-semibold">Morning (x1)</span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {SLOT_NAMES_MORNING.map((s) => {
                const c = getSlotColors(s);
                const isSelected = form.slot === s;
                return (
                  <button key={s} type="button" onClick={() => selectSlot(s)} disabled={isSubmitting}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all border-2 ${
                      isSelected ? 'border-white shadow-lg scale-105' : 'border-transparent opacity-60 hover:opacity-100'
                    }`}
                    style={{ backgroundColor: c.bg, color: c.text }}>
                    {s}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Afternoon slots */}
          <div>
            <div className="flex items-center gap-1.5 mb-1.5">
              <Moon size={12} className="text-sky-400" />
              <span className="text-xs text-sky-300 font-semibold">Afternoon (x2)</span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {SLOT_NAMES_AFTERNOON.map((s) => {
                const c = getSlotColors(s);
                const isSelected = form.slot === s;
                return (
                  <button key={s} type="button" onClick={() => selectSlot(s)} disabled={isSubmitting}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all border-2 ${
                      isSelected ? 'border-white shadow-lg scale-105' : 'border-transparent opacity-60 hover:opacity-100'
                    }`}
                    style={{ backgroundColor: c.bg, color: c.text }}>
                    {s}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Slot schedule preview */}
        <SlotPreview slot={form.slot} />

        {/* Fields */}
        <div className="grid grid-cols-2 gap-3">
          {[
            { name: 'subjectCode', label: 'Subject Code', placeholder: 'e.g. MA' },
            { name: 'section', label: 'Section', placeholder: 'e.g. CSE-A' },
          ].map(({ name, label, placeholder }) => (
            <div key={name}>
              <label className="block text-xs font-medium text-slate-400 mb-1">{label}</label>
              <input type="text" name={name} value={form[name]} onChange={handleChange} placeholder={placeholder}
                disabled={isSubmitting}
                className="w-full bg-slate-900 border border-slate-600 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 placeholder-slate-500 disabled:opacity-60" />
            </div>
          ))}
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-400 mb-1">Subject Name</label>
          <input type="text" name="subjectName" value={form.subjectName} onChange={handleChange}
            placeholder="e.g. Mathematics" disabled={isSubmitting}
            className="w-full bg-slate-900 border border-slate-600 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 placeholder-slate-500 disabled:opacity-60" />
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-400 mb-1">Faculty</label>
          <input type="text" name="faculty" value={form.faculty} onChange={handleChange}
            placeholder="e.g. Dr. Rajan" disabled={isSubmitting}
            className="w-full bg-slate-900 border border-slate-600 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 placeholder-slate-500 disabled:opacity-60" />
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-400 mb-1">Room</label>
          <select name="roomId" value={form.roomId} onChange={handleChange}
            className="w-full bg-slate-900 border border-slate-600 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            disabled={!!prefilledRoom || isSubmitting}>
            {FLOORS.map((floor) => (
              <optgroup key={floor} label={`Floor ${floor}`}>
                {ROOMS_BY_FLOOR[floor].map((r) => <option key={r} value={r}>{r}</option>)}
              </optgroup>
            ))}
          </select>
        </div>

        {error && <div className="bg-red-900/40 border border-red-700 rounded-lg px-3 py-2 text-red-300 text-sm">{error}</div>}
        {success && <div className="bg-green-900/40 border border-green-700 rounded-lg px-3 py-2 text-green-300 text-sm">{success}</div>}

        <button type="submit" disabled={isSubmitting}
          className="w-full bg-indigo-600 hover:bg-indigo-500 active:bg-indigo-700 disabled:opacity-60 disabled:cursor-not-allowed text-white font-semibold rounded-lg py-2.5 text-sm transition-colors flex items-center justify-center gap-2">
          {isSubmitting ? <><Loader2 size={15} className="animate-spin" /> Saving…</> : 'Add Subject'}
        </button>
      </form>
    </div>
  );
}
