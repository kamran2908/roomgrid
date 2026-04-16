import BuildingView from '../components/BuildingView';
import { Building2 } from 'lucide-react';

export default function BuildingPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white flex items-center gap-2">
          <Building2 size={24} className="text-indigo-400" />
          Building View
        </h1>
        <p className="text-slate-400 text-sm mt-1">
          3-floor occupancy map — filter by day and period to see room status
        </p>
      </div>
      <BuildingView />
    </div>
  );
}
