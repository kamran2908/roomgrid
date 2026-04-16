import { useEffect } from 'react';
import { BrowserRouter, Routes, Route, NavLink, Navigate } from 'react-router-dom';
import TimetablePage from './pages/Timetable';
import BuildingPage from './pages/Building';
import FreeRoomsPage from './pages/FreeRooms';
import SubjectsPage from './pages/Subjects';
import { useTimetableStore } from './store/timetableStore';
import LiveIndicator from './components/LiveIndicator';
import { CalendarDays, Building2, DoorOpen, BookOpen, GraduationCap } from 'lucide-react';

const NAV = [
  { to: '/timetable',  label: 'Timetable',  icon: CalendarDays },
  { to: '/building',   label: 'Building',   icon: Building2 },
  { to: '/free-rooms', label: 'Free Rooms', icon: DoorOpen },
  { to: '/subjects',   label: 'Subjects',   icon: BookOpen },
];

function AppShell() {
  const subjectCount = useTimetableStore((s) => s.subjects.length);
  const assignmentCount = useTimetableStore((s) => s.assignments.length);
  const fetchAll = useTimetableStore((s) => s.fetchAll);
  const subscribeRealtime = useTimetableStore((s) => s.subscribeRealtime);

  useEffect(() => {
    fetchAll();
    const unsub = subscribeRealtime();
    return unsub;
  }, []);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col">
      {/* ── Top navbar ── */}
      <header className="sticky top-0 z-40 bg-slate-900/95 backdrop-blur border-b border-slate-800 shadow-xl">
        <div className="max-w-screen-xl mx-auto px-4 sm:px-6 flex items-center h-16 gap-6">
          {/* Logo */}
          <div className="flex items-center gap-2.5 shrink-0">
            <div className="w-8 h-8 rounded-lg bg-indigo-600 flex items-center justify-center shadow-lg shadow-indigo-900/50">
              <GraduationCap size={18} className="text-white" />
            </div>
            <div className="leading-tight">
              <div className="text-white font-extrabold text-base tracking-tight">EduGrid</div>
              <div className="text-slate-500 text-xs">Academic Scheduler</div>
            </div>
          </div>

          {/* Nav links */}
          <nav className="flex items-center gap-1 flex-wrap">
            {NAV.map(({ to, label, icon: Icon }) => (
              <NavLink
                key={to}
                to={to}
                className={({ isActive }) =>
                  `flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium transition-all ${
                    isActive
                      ? 'bg-indigo-600 text-white shadow shadow-indigo-900/50'
                      : 'text-slate-400 hover:text-white hover:bg-slate-800'
                  }`
                }
              >
                <Icon size={15} />
                {label}
              </NavLink>
            ))}
          </nav>

          {/* Stats + live indicator */}
          <div className="ml-auto flex items-center gap-3 text-xs">
            <LiveIndicator />
            <span className="bg-slate-800 border border-slate-700 rounded-full px-3 py-1 text-slate-400">
              <span className="text-indigo-400 font-bold">{subjectCount}</span> subjects
            </span>
            <span className="bg-slate-800 border border-slate-700 rounded-full px-3 py-1 text-slate-400">
              <span className="text-amber-400 font-bold">{assignmentCount}</span> slots
            </span>
          </div>
        </div>
      </header>

      {/* ── Page content ── */}
      <main className="flex-1 max-w-screen-xl mx-auto w-full px-4 sm:px-6 py-8">
        <Routes>
          <Route path="/" element={<Navigate to="/timetable" replace />} />
          <Route path="/timetable"  element={<TimetablePage />} />
          <Route path="/building"   element={<BuildingPage />} />
          <Route path="/free-rooms" element={<FreeRoomsPage />} />
          <Route path="/subjects"   element={<SubjectsPage />} />
        </Routes>
      </main>

      {/* ── Footer ── */}
      <footer className="border-t border-slate-800 text-center py-4 text-xs text-slate-600">
        EduGrid · Fixed A–H slot system · 30 rooms across 3 floors
      </footer>
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AppShell />
    </BrowserRouter>
  );
}
