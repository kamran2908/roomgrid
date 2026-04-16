import FreeRoomsPanel from '../components/FreeRoomsPanel';
import { DoorOpen } from 'lucide-react';

export default function FreeRoomsPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white flex items-center gap-2">
          <DoorOpen size={24} className="text-indigo-400" />
          Free Rooms
        </h1>
        <p className="text-slate-400 text-sm mt-1">
          Find available rooms for any day and period — hover to assign subjects
        </p>
      </div>
      <FreeRoomsPanel />
    </div>
  );
}
