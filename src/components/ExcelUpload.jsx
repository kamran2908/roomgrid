import { useRef, useState } from 'react';
import * as XLSX from 'xlsx';
import { useTimetableStore } from '../store/timetableStore';
import { isSupabaseEnabled } from '../lib/supabase';
import UploadHistory from './UploadHistory';
import { Upload, FileSpreadsheet, CheckCircle, AlertCircle, X, Loader2, CloudUpload } from 'lucide-react';

export default function ExcelUpload() {
  const inputRef = useRef(null);
  const [errors, setErrors] = useState([]);
  const [successCount, setSuccessCount] = useState(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [progress, setProgress] = useState(0);
  const loadFromExcel = useTimetableStore((s) => s.loadFromExcel);

  const processFile = async (file) => {
    if (!file) return;
    setIsLoading(true);
    setErrors([]);
    setSuccessCount(null);
    setProgress(10);

    const reader = new FileReader();
    reader.onload = async (e) => {
      try {
        setProgress(30);
        const data = new Uint8Array(e.target.result);
        const workbook = XLSX.read(data, { type: 'array' });

        // Read ALL sheets — each sheet = one section/batch
        const allRows = [];
        workbook.SheetNames.forEach((sheetName) => {
          const sheet = workbook.Sheets[sheetName];
          const sheetRows = XLSX.utils.sheet_to_json(sheet);
          allRows.push(...sheetRows);
        });
        setProgress(50);

        const errs = await loadFromExcel(file, allRows);
        setProgress(100);
        setErrors(errs || []);
        setSuccessCount(allRows.length - (errs?.length || 0));
      } catch (err) {
        setErrors([`Failed to parse file: ${err.message}`]);
        setSuccessCount(null);
      } finally {
        setIsLoading(false);
        setTimeout(() => setProgress(0), 800);
      }
    };
    reader.readAsArrayBuffer(file);
  };

  const handleFile = (e) => {
    processFile(e.target.files[0]);
    e.target.value = '';
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    processFile(e.dataTransfer.files[0]);
  };

  return (
    <div className="space-y-4">
      <div className="bg-slate-800 rounded-xl border border-slate-700 p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-white flex items-center gap-2">
            <FileSpreadsheet size={20} className="text-emerald-400" />
            Excel Import
          </h2>
          {isSupabaseEnabled && (
            <span className="flex items-center gap-1.5 text-xs text-sky-400">
              <CloudUpload size={13} />
              Files saved to Supabase Storage
            </span>
          )}
        </div>

        {/* Expected format */}
        <div className="bg-slate-900 rounded-lg p-3 text-xs text-slate-400 font-mono">
          <p className="text-slate-300 font-semibold mb-1 font-sans">Expected columns:</p>
          <span className="text-amber-300">SlotName</span> | SubjectName | SubjectCode | Faculty | Section | RoomID
          <p className="text-slate-500 mt-1 font-sans">SlotName = A1, A2, B1, B2, … H1, H2 (x1=morning, x2=afternoon)</p>
        </div>

        {/* Drop zone */}
        <div
          className={`border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-all ${
            isLoading
              ? 'border-indigo-500/50 bg-indigo-900/10 pointer-events-none'
              : isDragging
              ? 'border-indigo-400 bg-indigo-900/20'
              : 'border-slate-600 hover:border-slate-400 hover:bg-slate-700/30'
          }`}
          onClick={() => !isLoading && inputRef.current?.click()}
          onDragOver={(e) => { e.preventDefault(); if (!isLoading) setIsDragging(true); }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={handleDrop}
        >
          {isLoading ? (
            <Loader2 size={32} className="mx-auto mb-2 text-indigo-400 animate-spin" />
          ) : (
            <Upload size={32} className="mx-auto mb-2 text-slate-400" />
          )}
          <p className="text-sm text-slate-300 font-medium">
            {isLoading ? 'Processing…' : 'Click or drag & drop an .xlsx file'}
          </p>
          <p className="text-xs text-slate-500 mt-1">Only the first sheet is processed</p>
          <input
            ref={inputRef}
            type="file"
            accept=".xlsx,.xls"
            className="hidden"
            onChange={handleFile}
          />
        </div>

        {/* Progress bar */}
        {progress > 0 && (
          <div className="w-full bg-slate-700 rounded-full h-1.5 overflow-hidden">
            <div
              className="h-full bg-indigo-500 rounded-full transition-all duration-300"
              style={{ width: `${progress}%` }}
            />
          </div>
        )}

        {/* Success */}
        {successCount !== null && (
          <div className="flex items-center gap-2 bg-green-900/30 border border-green-700 rounded-lg px-4 py-2 text-green-300 text-sm">
            <CheckCircle size={16} />
            <span>
              <strong>{successCount}</strong> row{successCount !== 1 ? 's' : ''} imported successfully.
              {isSupabaseEnabled && ' Saved to Supabase.'}
            </span>
          </div>
        )}

        {/* Errors */}
        {errors.length > 0 && (
          <div className="bg-red-900/20 border border-red-800 rounded-lg p-3 space-y-1.5">
            <div className="flex items-center justify-between mb-1">
              <p className="text-sm font-semibold text-red-300 flex items-center gap-1.5">
                <AlertCircle size={15} /> Validation Errors ({errors.length})
              </p>
              <button onClick={() => setErrors([])} className="text-slate-500 hover:text-white transition-colors">
                <X size={15} />
              </button>
            </div>
            <ul className="space-y-1 max-h-48 overflow-y-auto">
              {errors.map((err, i) => (
                <li key={i} className="text-xs text-red-400 bg-red-900/20 rounded px-2 py-1">{err}</li>
              ))}
            </ul>
          </div>
        )}
      </div>

      {/* Upload history — only shown when Supabase is connected */}
      {isSupabaseEnabled && <UploadHistory />}
    </div>
  );
}
