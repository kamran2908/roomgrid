import { useTimetableStore } from '../store/timetableStore';
import { FileSpreadsheet, CheckCircle, AlertCircle, Clock } from 'lucide-react';

const STATUS_CONFIG = {
  processed: { icon: CheckCircle, color: 'text-emerald-400', bg: 'bg-emerald-900/20 border-emerald-700/50', label: 'Processed' },
  partial: { icon: AlertCircle, color: 'text-amber-400', bg: 'bg-amber-900/20 border-amber-700/50', label: 'Partial' },
  processing: { icon: Clock, color: 'text-blue-400', bg: 'bg-blue-900/20 border-blue-700/50', label: 'Processing' },
};

function formatDate(iso) {
  if (!iso) return '—';
  return new Date(iso).toLocaleString('en-IN', {
    day: '2-digit', month: 'short', year: 'numeric',
    hour: '2-digit', minute: '2-digit',
  });
}

export default function UploadHistory() {
  const uploadedFiles = useTimetableStore((s) => s.uploadedFiles);

  if (uploadedFiles.length === 0) return null;

  return (
    <div className="bg-slate-800 rounded-xl border border-slate-700 overflow-hidden">
      <div className="px-5 py-3 border-b border-slate-700 flex items-center gap-2">
        <FileSpreadsheet size={15} className="text-slate-400" />
        <h3 className="text-sm font-semibold text-white">Upload History</h3>
        <span className="ml-auto text-xs text-slate-500">{uploadedFiles.length} file{uploadedFiles.length !== 1 ? 's' : ''}</span>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-xs">
          <thead>
            <tr className="border-b border-slate-700 bg-slate-900/40">
              <th className="px-4 py-2.5 text-left text-slate-400 font-semibold">File</th>
              <th className="px-4 py-2.5 text-left text-slate-400 font-semibold">Rows</th>
              <th className="px-4 py-2.5 text-left text-slate-400 font-semibold">Status</th>
              <th className="px-4 py-2.5 text-left text-slate-400 font-semibold">Uploaded</th>
            </tr>
          </thead>
          <tbody>
            {uploadedFiles.map((f) => {
              const cfg = STATUS_CONFIG[f.status] || STATUS_CONFIG.processing;
              const Icon = cfg.icon;
              const shortName = f.fileName?.split('/').pop() || f.fileName;
              return (
                <tr key={f.id} className="border-b border-slate-700/50 hover:bg-slate-700/20 transition-colors">
                  <td className="px-4 py-2.5 text-slate-300 font-mono max-w-[200px] truncate" title={f.fileName}>
                    {shortName}
                  </td>
                  <td className="px-4 py-2.5 text-slate-400">{f.rowCount ?? '—'}</td>
                  <td className="px-4 py-2.5">
                    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-xs font-semibold ${cfg.bg} ${cfg.color}`}>
                      <Icon size={11} />
                      {cfg.label}
                    </span>
                  </td>
                  <td className="px-4 py-2.5 text-slate-500">{formatDate(f.createdAt)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
