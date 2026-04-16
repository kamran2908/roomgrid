import { useState } from 'react';
import { useTimetableStore } from '../store/timetableStore';
import {
  SLOT_NAMES_MORNING, SLOT_NAMES_AFTERNOON, SLOT_DAYS, DAYS,
  getSlotAssignments, getSlotColors, PERIOD_TIMES,
} from '../constants/slots';
import SlotBadge from '../components/SlotBadge';
import SubjectForm from '../components/SubjectForm';
import ExcelUpload from '../components/ExcelUpload';
import { ROOMS_BY_FLOOR, FLOORS } from '../constants/rooms';
import { BookOpen, Pencil, Trash2, Plus, Upload, X, Check, Loader2, Sun, Moon } from 'lucide-react';

function EditModal({ subject, onClose }) {
  const updateSubject = useTimetableStore((s) => s.updateSubject);
  const [form, setForm] = useState({
    subjectName: subject.subjectName,
    subjectCode: subject.subjectCode,
    faculty: subject.faculty,
    section: subject.section,
    slot: subject.slot,
    roomId: subject.roomId || 'F1-R01',
  });
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const handleChange = (e) => {
    setForm((f) => ({ ...f, [e.target.name]: e.target.value }));
    setError('');
  };

  const handleSave = async () => {
    const { roomId, ...newSubject } = form;
    setSaving(true);
    try {
      const err = await updateSubject(subject.slot, subject.section, newSubject, roomId);
      if (err) setError(err);
      else onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm">
      <div className="w-full max-w-lg mx-4 bg-slate-800 rounded-xl border border-slate-700 p-6 space-y-4 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between">
          <h3 className="font-bold text-white flex items-center gap-2">
            <Pencil size={16} className="text-amber-400" /> Edit Subject
          </h3>
          <button onClick={onClose} disabled={saving} className="text-slate-400 hover:text-white disabled:opacity-50"><X size={18} /></button>
        </div>

        {/* Slot selector */}
        <div>
          <label className="text-xs text-slate-400 block mb-1.5">Slot</label>
          <div className="space-y-2">
            <div className="flex flex-wrap gap-1">
              <Sun size={12} className="text-amber-400 mt-1" />
              {SLOT_NAMES_MORNING.map((s) => {
                const c = getSlotColors(s);
                return (
                  <button key={s} type="button" onClick={() => { setForm((f) => ({ ...f, slot: s })); setError(''); }}
                    disabled={saving}
                    className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all border-2 ${
                      form.slot === s ? 'border-white shadow-lg scale-105' : 'border-transparent opacity-60 hover:opacity-100'
                    }`} style={{ backgroundColor: c.bg, color: c.text }}>{s}</button>
                );
              })}
            </div>
            <div className="flex flex-wrap gap-1">
              <Moon size={12} className="text-sky-400 mt-1" />
              {SLOT_NAMES_AFTERNOON.map((s) => {
                const c = getSlotColors(s);
                return (
                  <button key={s} type="button" onClick={() => { setForm((f) => ({ ...f, slot: s })); setError(''); }}
                    disabled={saving}
                    className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all border-2 ${
                      form.slot === s ? 'border-white shadow-lg scale-105' : 'border-transparent opacity-60 hover:opacity-100'
                    }`} style={{ backgroundColor: c.bg, color: c.text }}>{s}</button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Schedule preview */}
        <div className="bg-slate-900/80 rounded-lg p-2.5 border border-slate-700">
          {getSlotAssignments(form.slot).map(({ day, periodId, slotCode }) => {
            const c = getSlotColors(slotCode);
            return (
              <div key={`${day}-${periodId}`} className="flex items-center gap-2 py-0.5">
                <span className="text-xs font-bold text-white w-8">{day}</span>
                <span className="px-1.5 py-0.5 rounded text-xs font-bold" style={{ backgroundColor: c.bg, color: c.text }}>{slotCode}</span>
                <span className="text-xs text-slate-500">{periodId} · {PERIOD_TIMES[periodId]}</span>
              </div>
            );
          })}
        </div>

        <div className="grid grid-cols-2 gap-3">
          {[{ name: 'subjectCode', label: 'Code' }, { name: 'section', label: 'Section' }].map(({ name, label }) => (
            <div key={name}>
              <label className="text-xs text-slate-400">{label}</label>
              <input name={name} value={form[name]} onChange={handleChange} disabled={saving}
                className="w-full bg-slate-900 border border-slate-600 rounded-lg px-3 py-2 text-white text-sm mt-1 focus:outline-none focus:ring-2 focus:ring-indigo-500 disabled:opacity-60" />
            </div>
          ))}
          {[{ name: 'subjectName', label: 'Subject Name' }, { name: 'faculty', label: 'Faculty' }].map(({ name, label }) => (
            <div key={name} className="col-span-2">
              <label className="text-xs text-slate-400">{label}</label>
              <input name={name} value={form[name]} onChange={handleChange} disabled={saving}
                className="w-full bg-slate-900 border border-slate-600 rounded-lg px-3 py-2 text-white text-sm mt-1 focus:outline-none focus:ring-2 focus:ring-indigo-500 disabled:opacity-60" />
            </div>
          ))}
          <div>
            <label className="text-xs text-slate-400">Room</label>
            <select name="roomId" value={form.roomId} onChange={handleChange} disabled={saving}
              className="w-full bg-slate-900 border border-slate-600 rounded-lg px-3 py-2 text-white text-sm mt-1 focus:outline-none focus:ring-2 focus:ring-indigo-500 disabled:opacity-60">
              {FLOORS.map((floor) => (
                <optgroup key={floor} label={`Floor ${floor}`}>
                  {ROOMS_BY_FLOOR[floor].map((r) => <option key={r} value={r}>{r}</option>)}
                </optgroup>
              ))}
            </select>
          </div>
        </div>

        {error && <div className="bg-red-900/40 border border-red-700 rounded-lg px-3 py-2 text-red-300 text-sm">{error}</div>}

        <div className="flex gap-3 pt-2">
          <button onClick={onClose} disabled={saving} className="flex-1 bg-slate-700 hover:bg-slate-600 disabled:opacity-50 text-white rounded-lg py-2 text-sm font-semibold transition-colors">Cancel</button>
          <button onClick={handleSave} disabled={saving}
            className="flex-1 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-60 text-white rounded-lg py-2 text-sm font-semibold transition-colors flex items-center justify-center gap-1.5">
            {saving ? <><Loader2 size={14} className="animate-spin" /> Saving…</> : <><Check size={15} /> Save</>}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function SubjectsPage() {
  const subjects = useTimetableStore((s) => s.subjects);
  const removeSubject = useTimetableStore((s) => s.removeSubject);
  const clearAll = useTimetableStore((s) => s.clearAll);
  const [showForm, setShowForm] = useState(false);
  const [showUpload, setShowUpload] = useState(false);
  const [editSubject, setEditSubject] = useState(null);
  const [confirmClear, setConfirmClear] = useState(false);
  const [deletingKey, setDeletingKey] = useState(null);

  const handleDelete = async (slot, section) => {
    const key = `${slot}-${section}`;
    setDeletingKey(key);
    await removeSubject(slot, section);
    setDeletingKey(null);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-2">
            <BookOpen size={24} className="text-indigo-400" />
            Subject Manager
          </h1>
          <p className="text-slate-400 text-sm mt-1">{subjects.length} subject{subjects.length !== 1 ? 's' : ''} registered</p>
        </div>
        <div className="flex gap-2">
          {subjects.length > 0 && (
            <button onClick={() => setConfirmClear(true)}
              className="flex items-center gap-1.5 px-3 py-2 text-sm bg-red-900/30 border border-red-800 text-red-400 hover:bg-red-900/50 rounded-lg transition-colors font-medium">
              <Trash2 size={14} /> Clear All
            </button>
          )}
          <button onClick={() => { setShowUpload(!showUpload); setShowForm(false); }}
            className="flex items-center gap-1.5 px-4 py-2 text-sm bg-emerald-700 hover:bg-emerald-600 text-white rounded-lg transition-colors font-semibold">
            <Upload size={14} /> Excel Import
          </button>
          <button onClick={() => { setShowForm(!showForm); setShowUpload(false); }}
            className="flex items-center gap-1.5 px-4 py-2 text-sm bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg transition-colors font-semibold">
            <Plus size={14} /> Add Subject
          </button>
        </div>
      </div>

      {showForm && <SubjectForm onClose={() => setShowForm(false)} />}
      {showUpload && <ExcelUpload />}

      {subjects.length === 0 ? (
        <div className="bg-slate-800 border border-slate-700 rounded-xl p-16 text-center">
          <BookOpen size={40} className="mx-auto mb-3 text-slate-600" />
          <p className="text-slate-500 text-sm">No subjects yet. Click "Add Subject" or import an Excel file.</p>
        </div>
      ) : (
        <div className="bg-slate-800 border border-slate-700 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-700 bg-slate-900/50">
                  {['Slot', 'Code', 'Subject Name', 'Faculty', 'Section', 'Room', 'Schedule', 'Actions'].map((h) => (
                    <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-slate-400 uppercase tracking-wide">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {subjects.map((s, i) => {
                  const key = `${s.slot}-${s.section}`;
                  const isDeleting = deletingKey === key;
                  const slotAssignments = getSlotAssignments(s.slot);
                  const colors = getSlotColors(s.slot);

                  return (
                    <tr key={`${key}-${i}`}
                      className={`border-b border-slate-700/50 transition-all ${isDeleting ? 'opacity-40' : 'hover:bg-slate-700/30'}`}>
                      <td className="px-4 py-3"><SlotBadge code={s.slot} /></td>
                      <td className="px-4 py-3 font-mono font-semibold text-white">{s.subjectCode}</td>
                      <td className="px-4 py-3 text-slate-300">{s.subjectName}</td>
                      <td className="px-4 py-3 text-slate-400">{s.faculty}</td>
                      <td className="px-4 py-3 text-slate-300">{s.section}</td>
                      <td className="px-4 py-3 font-mono text-slate-400 text-xs">{s.roomId}</td>
                      <td className="px-4 py-3">
                        <div className="flex flex-wrap gap-1">
                          {slotAssignments.map(({ day, periodId }) => (
                            <span key={`${day}-${periodId}`}
                              className="px-1.5 py-0.5 rounded text-xs font-bold"
                              style={{ backgroundColor: colors.bg, color: colors.text }}
                              title={`${day} ${periodId} · ${PERIOD_TIMES[periodId]}`}>
                              {day.slice(0, 2)}·{periodId}
                            </span>
                          ))}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex gap-2">
                          <button onClick={() => setEditSubject(s)} disabled={isDeleting}
                            className="text-slate-400 hover:text-amber-400 transition-colors disabled:opacity-40" title="Edit">
                            <Pencil size={15} />
                          </button>
                          <button onClick={() => handleDelete(s.slot, s.section)} disabled={isDeleting}
                            className="text-slate-400 hover:text-red-400 transition-colors disabled:opacity-40" title="Delete">
                            {isDeleting ? <Loader2 size={15} className="animate-spin" /> : <Trash2 size={15} />}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {editSubject && <EditModal subject={editSubject} onClose={() => setEditSubject(null)} />}

      {confirmClear && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm">
          <div className="bg-slate-800 border border-slate-700 rounded-xl p-6 w-full max-w-sm mx-4 text-center space-y-4">
            <Trash2 size={32} className="text-red-400 mx-auto" />
            <h3 className="text-white font-bold text-lg">Clear all subjects?</h3>
            <p className="text-slate-400 text-sm">This will remove all {subjects.length} subjects and every room assignment.</p>
            <div className="flex gap-3">
              <button onClick={() => setConfirmClear(false)} className="flex-1 bg-slate-700 hover:bg-slate-600 text-white rounded-lg py-2 text-sm font-semibold">Cancel</button>
              <button onClick={() => { clearAll(); setConfirmClear(false); }} className="flex-1 bg-red-700 hover:bg-red-600 text-white rounded-lg py-2 text-sm font-semibold">Clear All</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
