import React, { useState, useMemo } from 'react';
import * as XLSX from 'xlsx';

// Constants
const FLOORS = [3, 2, 1]; // Top to down
const ROOMS_PER_FLOOR = 10;
const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const TIMESLOTS = [
  '8-9 AM', '9-10 AM', '10-11 AM', '11-12 PM', 
  '12-1 PM', '1-2 PM', '2-3 PM', '3-4 PM', '4-5 PM'
];

export default function RoomGrid() {
  const [scheduleData, setScheduleData] = useState([]);
  const [selectedDay, setSelectedDay] = useState('Monday');
  const [selectedTime, setSelectedTime] = useState('9-10 AM');
  const [planMode, setPlanMode] = useState(false);
  
  // Plan form
  const [roomsNeeded, setRoomsNeeded] = useState(1);
  const [planSubject, setPlanSubject] = useState('');
  const [planTeacher, setPlanTeacher] = useState('');
  const [planClass, setPlanClass] = useState('');
  const [planClassType, setPlanClassType] = useState('Theory');
  const [selectedPlanRooms, setSelectedPlanRooms] = useState([]);

  // File Upload
  const handleFileUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (evt) => {
      const bstr = evt.target.result;
      const wb = XLSX.read(bstr, { type: 'binary' });
      const wsname = wb.SheetNames[0];
      const ws = wb.Sheets[wsname];
      const data = XLSX.utils.sheet_to_json(ws);
      setScheduleData(data);
    };
    reader.readAsBinaryString(file);
  };

  // Derived state for current slot
  const currentSlotData = useMemo(() => {
    return scheduleData.filter(
      d => d.Day === selectedDay && (d.TimeSlot === selectedTime || d['Time Slot'] === selectedTime)
    );
  }, [scheduleData, selectedDay, selectedTime]);

  const occupiedRoomsMapping = useMemo(() => {
    const map = {};
    currentSlotData.forEach(d => {
      // Handle both "F1-R01" format and separated "Floor" "Room" columns safely
      let roomId = d.Room;
      if (typeof d.Room === 'number' || (typeof d.Room === 'string' && !String(d.Room).startsWith('F'))) {
         let rNum = String(d.Room).replace(/[^0-9]/g, '');
         roomId = `F${d.Floor}-R${rNum.padStart(2, '0')}`;
      }
      map[roomId] = d;
    });
    return map;
  }, [currentSlotData]);

  const allRooms = useMemo(() => {
    const rooms = [];
    FLOORS.forEach(f => {
      for (let r = 1; r <= ROOMS_PER_FLOOR; r++) {
        rooms.push(`F${f}-R${String(r).padStart(2, '0')}`);
      }
    });
    return Object.freeze(rooms);
  }, []);

  const freeRooms = useMemo(() => {
    let available = allRooms.filter(r => !occupiedRoomsMapping[r]);
    if (planMode) {
      if (planClassType === 'Lab') available = available.filter(r => r.startsWith('F3'));
      if (planClassType === 'Theory') available = available.filter(r => r.startsWith('F1') || r.startsWith('F2'));
    }
    return available;
  }, [allRooms, occupiedRoomsMapping, planMode, planClassType]);

  const totalOccupied = Object.keys(occupiedRoomsMapping).length;
  const totalFree = allRooms.length - totalOccupied;

  // Floor stats
  const floorStats = useMemo(() => {
    const stats = { 1: { occ: 0, free: 10 }, 2: { occ: 0, free: 10 }, 3: { occ: 0, free: 10 } };
    Object.keys(occupiedRoomsMapping).forEach(roomId => {
      const floorStr = roomId.split('-')[0].replace('F', '');
      if (stats[floorStr]) {
        stats[floorStr].occ++;
        stats[floorStr].free--;
      }
    });
    return stats;
  }, [occupiedRoomsMapping]);

  // Handle Planning
  const togglePlanRoom = (roomId) => {
    if (!planMode) return;
    if (occupiedRoomsMapping[roomId]) return;
    if (planClassType === 'Lab' && !roomId.startsWith('F3')) return;
    if (planClassType === 'Theory' && roomId.startsWith('F3')) return;

    setSelectedPlanRooms(prev => {
      if (prev.includes(roomId)) {
        return prev.filter(r => r !== roomId);
      } else {
        if (prev.length < roomsNeeded) {
          return [...prev, roomId];
        }
        return prev;
      }
    });
  };

  const confirmPlan = () => {
    if (selectedPlanRooms.length === 0) return;
    
    const newEntries = selectedPlanRooms.map(roomId => {
      const [floorPart, roomPart] = roomId.split('-');
      return {
        Floor: parseInt(floorPart.replace('F', '')),
        Room: roomId,
        Day: selectedDay,
        'Time Slot': selectedTime,
        TimeSlot: selectedTime,
        Subject: planSubject || 'New Subject',
        Teacher: planTeacher || 'TBD',
        Class: planClass || 'General',
        Type: planClassType
      };
    });

    setScheduleData([...scheduleData, ...newEntries]);
    setSelectedPlanRooms([]);
    setPlanMode(false);
    setPlanSubject('');
    setPlanTeacher('');
    setPlanClass('');
  };

  const exportSchedule = () => {
    const cleanData = scheduleData.map(d => {
      const { TimeSlot, ...rest } = d;
      return { ...rest, 'Time Slot': d['Time Slot'] || d.TimeSlot };
    });
    const ws = XLSX.utils.json_to_sheet(cleanData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Timetable");
    XLSX.writeFile(wb, "Updated_Timetable.xlsx");
  };

  return (
    <div className="rg-app">
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Orbitron:wght@500;700&family=IBM+Plex+Mono:wght@400;500;600&display=swap');
        
        * { box-sizing: border-box; margin: 0; padding: 0; }
        
        .rg-app {
          min-height: 100vh;
          padding: 24px;
          background-color: #0D1B2A;
          color: #E0E1DD;
          font-family: 'IBM Plex Mono', monospace;
          background-image: 
            linear-gradient(rgba(30, 58, 95, 0.4) 1px, transparent 1px),
            linear-gradient(90deg, rgba(30, 58, 95, 0.4) 1px, transparent 1px);
          background-size: 30px 30px;
          display: flex;
          flex-direction: column;
        }

        .rg-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 24px;
          padding-bottom: 16px;
          border-bottom: 1px solid #1E3A5F;
        }

        .rg-title { font-family: 'Orbitron', sans-serif; font-size: 2.25rem; font-weight: bold; color: #00D4FF; letter-spacing: 0.05em; }
        .rg-title span { color: #E0E1DD; }
        .rg-subtitle { font-size: 0.75rem; color: #9ca3af; margin-top: 4px; text-transform: uppercase; letter-spacing: 0.1em; font-weight: bold; }

        .rg-actions { display: flex; gap: 16px; }
        .rg-btn {
          background-color: #1E3A5F;
          color: #00D4FF;
          padding: 8px 16px;
          border-radius: 4px;
          font-weight: bold;
          cursor: pointer;
          border: 1px solid rgba(0, 212, 255, 0.3);
          display: flex;
          align-items: center;
          font-family: inherit;
          font-size: 0.875rem;
          transition: all 0.2s ease;
        }
        .rg-btn-export { color: #E0E1DD; border-color: rgba(224, 225, 221, 0.3); }
        .rg-btn:hover { background-color: #2A4B7C; }

        .rg-main {
          display: flex;
          flex: 1;
          gap: 24px;
          min-height: 0;
        }

        .rg-sidebar-left { width: 280px; display: flex; flex-direction: column; gap: 24px; flex-shrink: 0; overflow-y: auto; padding-right: 8px; }
        .rg-sidebar-right { width: 256px; display: flex; flex-direction: column; background: #0b1622; border: 1px solid #1E3A5F; border-radius: 8px; padding: 20px; flex-shrink: 0; box-shadow: 0 4px 20px rgba(0,0,0,0.5); }
        .rg-center { flex: 1; display: flex; flex-direction: column; min-width: 0; }

        .rg-panel {
          background: #0b1622;
          border: 1px solid #1E3A5F;
          padding: 20px;
          border-radius: 8px;
          box-shadow: 0 4px 20px rgba(0,0,0,0.5);
        }

        .rg-panel-title {
          font-family: 'Orbitron', sans-serif;
          font-size: 1.125rem;
          color: #00D4FF;
          margin-bottom: 16px;
          border-bottom: 1px solid #1E3A5F;
          padding-bottom: 8px;
          display: flex;
          align-items: center;
          font-weight: bold;
        }

        .rg-label { display: block; font-size: 0.625rem; color: #9ca3af; margin-bottom: 4px; font-weight: bold; letter-spacing: 0.05em; }
        .rg-input {
          width: 100%;
          background: #1E3A5F;
          color: #E0E1DD;
          border: 1px solid #2A4B7C;
          padding: 10px;
          border-radius: 4px;
          outline: none;
          font-family: inherit;
          margin-bottom: 16px;
          transition: border-color 0.2s;
        }
        .rg-input:focus { border-color: #00D4FF; }

        .rg-switch-header { display: flex; justify-content: space-between; align-items: center; border-bottom: 1px solid #1E3A5F; padding-bottom: 12px; margin-bottom: 16px; }
        .rg-switch-title { font-family: 'Orbitron', sans-serif; font-size: 1.125rem; font-weight: bold; color: #888; }
        .rg-switch-title.active { color: #FF4757; }

        .rg-dashboard {
          display: flex;
          justify-content: space-between;
          align-items: center;
          background: #0b1622;
          border: 1px solid #1E3A5F;
          padding: 20px;
          border-radius: 8px;
          margin-bottom: 24px;
          flex-shrink: 0;
        }

        .rg-stats { display: flex; gap: 48px; }
        .rg-stat-item { text-align: center; }
        .rg-stat-value { font-family: 'Orbitron', sans-serif; font-size: 2.25rem; font-weight: bold; }
        .rg-stat-label { font-size: 0.625rem; letter-spacing: 0.2em; margin-top: 4px; font-weight: bold; }
        
        .rg-chart { display: flex; align-items: flex-end; height: 56px; background: rgba(30, 58, 95, 0.2); border: 1px solid #1E3A5F; padding: 8px; border-radius: 4px; }
        .rg-chart-item { display: flex; flex-direction: column; align-items: center; padding: 0 16px; border-right: 1px solid #1E3A5F; }
        .rg-chart-item:last-child { border-right: none; }
        .rg-bars { display: flex; gap: 4px; height: 40px; align-items: flex-end; }
        .rg-bar-free { width: 16px; background: #00D4FF; border-radius: 2px 2px 0 0; transition: height 0.5s; }
        .rg-bar-occ { width: 16px; background: #FF4757; border-radius: 2px 2px 0 0; transition: height 0.5s; }
        .rg-chart-label { font-size: 0.5625rem; color: #E0E1DD; margin-top: 6px; font-weight: bold; letter-spacing: 0.1em; }

        .rg-grid-container {
          flex: 1;
          background: #0b1622;
          border: 1px solid #1E3A5F;
          border-radius: 8px;
          padding: 24px;
          overflow-y: auto;
          position: relative;
          display: flex;
          flex-direction: column;
        }

        .rg-watermark {
          position: absolute;
          top: 50%; left: 50%;
          transform: translate(-50%, -50%);
          font-family: 'Orbitron', sans-serif;
          font-size: 6rem;
          color: rgba(30, 58, 95, 0.1);
          pointer-events: none;
          font-weight: bold;
          white-space: nowrap;
        }

        .rg-floor {
          background: rgba(13, 27, 42, 0.5);
          border: 1px solid rgba(30, 58, 95, 0.5);
          border-radius: 4px;
          padding: 16px;
          margin-bottom: 24px;
          position: relative;
          z-index: 10;
        }

        .rg-floor-header { display: flex; align-items: center; margin-bottom: 16px; }
        .rg-floor-tag { background: #1E3A5F; color: #00D4FF; padding: 6px 16px; font-family: 'Orbitron', sans-serif; font-weight: bold; font-size: 0.875rem; letter-spacing: 0.1em; border-radius: 4px; box-shadow: 0 2px 4px rgba(0,0,0,0.3); }
        .rg-floor-line { height: 1px; background: linear-gradient(to right, #1E3A5F, transparent); flex: 1; margin-left: 16px; }

        .rg-rooms {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(130px, 1fr));
          gap: 12px;
        }

        .rg-room {
          border: 2px solid;
          border-radius: 6px;
          padding: 12px;
          height: 100px;
          display: flex;
          flex-direction: column;
          position: relative;
          cursor: default;
          overflow: hidden;
          transition: transform 0.2s, box-shadow 0.2s;
        }

        .rg-room.free { background: rgba(0, 212, 255, 0.05); border-color: rgba(0, 212, 255, 0.2); }
        .rg-room.free:hover { transform: translateY(-2px); box-shadow: 0 4px 12px rgba(0, 212, 255, 0.15); background: rgba(0, 212, 255, 0.1); border-color: rgba(0, 212, 255, 0.4); }
        .rg-room.occupied { background: rgba(255, 71, 87, 0.1); border-color: rgba(255, 71, 87, 0.3); }
        .rg-room.occupied:hover { transform: translateY(-2px); box-shadow: 0 4px 12px rgba(255, 71, 87, 0.15); }
        .rg-room.selected { background: rgba(0, 212, 255, 0.2); border-color: #00D4FF; box-shadow: 0 0 15px rgba(0, 212, 255, 0.3); }

        .rg-room-head { display: flex; justify-content: space-between; align-items: flex-start; z-index: 2; }
        .rg-room-id { font-family: 'Orbitron', sans-serif; font-weight: bold; font-size: 0.875rem; letter-spacing: 0.05em; }
        .rg-room.free .rg-room-id { color: #00D4FF; }
        .rg-room.occupied .rg-room-id { color: #FF4757; }
        
        .rg-dot { width: 10px; height: 10px; border-radius: 2px; }
        .rg-room.free .rg-dot { background: #00D4FF; box-shadow: 0 0 5px #00D4FF; }
        .rg-room.occupied .rg-dot { background: #FF4757; box-shadow: 0 0 5px #FF4757; }

        .rg-room-body { margin-top: auto; text-align: center; z-index: 2; }
        .rg-room-sub {
          font-size: 0.65rem;
          color: white;
          background: #0D1B2A;
          border: 1px solid rgba(255, 71, 87, 0.3);
          padding: 4px;
          border-radius: 4px;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
          font-weight: bold;
        }
        .rg-room-avail {
          font-size: 0.625rem;
          color: rgba(0, 212, 255, 0.6);
          text-transform: uppercase;
          letter-spacing: 0.1em;
          border: 1px dashed rgba(0, 212, 255, 0.3);
          padding: 4px;
          border-radius: 4px;
          font-weight: bold;
        }

        .rg-room-overlay {
          position: absolute;
          inset: 0;
          background: rgba(13, 27, 42, 0.95);
          backdrop-filter: blur(2px);
          border: 1px solid #FF4757;
          opacity: 0;
          transition: opacity 0.2s;
          display: flex;
          flex-direction: column;
          justify-content: center;
          align-items: center;
          padding: 8px;
          z-index: 10;
        }
        .rg-room:hover .rg-room-overlay { opacity: 1; }
        .rg-overlay-sub { color: #FF4757; font-weight: bold; font-size: 0.75rem; border-bottom: 1px solid rgba(255, 71, 87, 0.3); padding-bottom: 4px; margin-bottom: 4px; text-align: center; width: 100%; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
        .rg-overlay-teach { color: white; font-weight: bold; font-size: 0.75rem; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; width: 100%; text-align: center; }
        .rg-overlay-class { color: #9ca3af; font-size: 0.625rem; margin-top: 2px; }

        .rg-legend {
          margin-top: auto;
          border-top: 1px solid #1E3A5F;
          padding-top: 16px;
          display: flex;
          justify-content: center;
          gap: 32px;
          background: rgba(11, 22, 34, 0.8);
          border-radius: 4px;
          z-index: 10;
        }
        .rg-legend-item { display: flex; align-items: center; font-size: 0.625rem; font-weight: bold; color: #9ca3af; letter-spacing: 0.1em; }
        .rg-legend-box { width: 12px; height: 12px; border-radius: 2px; margin-right: 8px; }

        .rg-list-item {
          padding: 12px;
          border: 1px solid #1E3A5F;
          border-radius: 4px;
          display: flex;
          justify-content: space-between;
          align-items: center;
          background: #0D1B2A;
          margin-bottom: 8px;
          transition: all 0.2s;
        }
        .rg-list-item.selected {
          background: rgba(0, 212, 255, 0.2);
          border-color: #00D4FF;
        }
        .rg-list-item:hover { background: #1E3A5F; border-color: rgba(0, 212, 255, 0.5); }
        .rg-list-id { font-family: 'Orbitron', sans-serif; font-weight: bold; color: #00D4FF; }
        .rg-list-item.selected .rg-list-id { color: white; }
        .rg-list-tag { font-size: 0.625rem; font-weight: bold; padding: 4px 8px; border-radius: 4px; background: #1E3A5F; color: #9ca3af; text-transform: uppercase; }
        .rg-list-item.selected .rg-list-tag { background: #00D4FF; color: #0b1622; }

        .rg-btn-primary {
          background: #FF4757; color: white; border: none; padding: 12px; width: 100%; border-radius: 4px; font-weight: bold; cursor: pointer; margin-top: 8px; transition: background 0.2s;
        }
        .rg-btn-primary:hover { background: #ff2a3e; box-shadow: 0 0 15px rgba(255, 71, 87, 0.5); }
        .rg-btn-primary:disabled { background: rgba(30, 58, 95, 0.5); color: #9ca3af; cursor: not-allowed; box-shadow: none; border: 1px solid #1E3A5F; }

        /* Custom Scrollbar */
        ::-webkit-scrollbar { width: 6px; }
        ::-webkit-scrollbar-track { background: #0D1B2A; }
        ::-webkit-scrollbar-thumb { background: #1E3A5F; border-radius: 4px; }
        ::-webkit-scrollbar-thumb:hover { background: #2A4B7C; }
      `}</style>

      {/* Header */}
      <header className="rg-header">
        <div>
          <h1 className="rg-title">ROOM<span>GRID</span></h1>
          <p className="rg-subtitle">Facility Operations & Allocation</p>
        </div>

        <div className="rg-actions">
          <label className="rg-btn">
            <span style={{ marginRight: '8px', fontSize: '1.2em' }}>📁</span>
            UPLOAD .XLSX
            <input type="file" accept=".xlsx, .xls" style={{ display: 'none' }} onChange={handleFileUpload} />
          </label>
          <button onClick={exportSchedule} className="rg-btn rg-btn-export">
            <span style={{ marginRight: '8px', fontSize: '1.2em' }}>📥</span>
            EXPORT
          </button>
        </div>
      </header>

      {/* Main Content */}
      <div className="rg-main">
        
        {/* Left Sidebar */}
        <div className="rg-sidebar-left">
          
          <div className="rg-panel">
            <h2 className="rg-panel-title">⏱ TIME FILTER</h2>
            <div>
              <label className="rg-label">SELECT DAY</label>
              <select className="rg-input" value={selectedDay} onChange={(e) => setSelectedDay(e.target.value)}>
                {DAYS.map(d => <option key={d} value={d}>{d}</option>)}
              </select>
            </div>
            <div style={{ marginTop: '16px' }}>
              <label className="rg-label">SELECT TIME SLOT</label>
              <select className="rg-input" value={selectedTime} onChange={(e) => setSelectedTime(e.target.value)}>
                {TIMESLOTS.map(t => <option key={t} value={t}>{t}</option>)}
              </select>
            </div>
          </div>

          <div className="rg-panel">
            <div className="rg-switch-header">
              <h2 className={`rg-switch-title ${planMode ? 'active' : ''}`}>PLAN MODE</h2>
              <input type="checkbox" checked={planMode} onChange={() => { setPlanMode(!planMode); setSelectedPlanRooms([]); }} style={{ width: '20px', height: '20px', cursor: 'pointer', accentColor: '#FF4757' }} />
            </div>

            {planMode ? (
              <div>
                <label className="rg-label" style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span>ROOMS NEEDED</span>
                  <span style={{ color: '#00D4FF' }}>{selectedPlanRooms.length} / {roomsNeeded}</span>
                </label>
                <input type="number" min="1" max="10" className="rg-input" style={{ textAlign: 'center', fontWeight: 'bold' }} 
                  value={roomsNeeded} onChange={(e) => setRoomsNeeded(parseInt(e.target.value) || 1)} />

                <label className="rg-label">CLASS TYPE</label>
                <select className="rg-input" value={planClassType} onChange={(e) => { setPlanClassType(e.target.value); setSelectedPlanRooms([]); }}>
                  <option value="Theory">Theory (Floors 1 & 2)</option>
                  <option value="Lab">Lab (Floor 3)</option>
                </select>

                <label className="rg-label">SUBJECT</label>
                <input type="text" className="rg-input" placeholder="e.g. Adv. AI" value={planSubject} onChange={(e) => setPlanSubject(e.target.value)} />

                <label className="rg-label">TEACHER</label>
                <input type="text" className="rg-input" placeholder="e.g. Dr. Turing" value={planTeacher} onChange={(e) => setPlanTeacher(e.target.value)} />

                <label className="rg-label">CLASS</label>
                <input type="text" className="rg-input" placeholder="e.g. CS-4A" value={planClass} onChange={(e) => setPlanClass(e.target.value)} />
                
                <button onClick={confirmPlan} disabled={selectedPlanRooms.length === 0} className="rg-btn-primary">
                  CONFIRM ALLOCATION
                </button>
              </div>
            ) : (
              <p style={{ fontSize: '0.75rem', color: '#9ca3af', lineHeight: '1.5', textAlign: 'center' }}>
                Enable plan mode to select free rooms on the grid and assign new classes.
              </p>
            )}
          </div>
        </div>

        {/* Center Canvas */}
        <div className="rg-center">
          
          {/* Dashboard Summary Bar */}
          <div className="rg-dashboard">
            <div className="rg-stats">
              <div className="rg-stat-item">
                <div className="rg-stat-value" style={{ color: 'white' }}>{allRooms.length}</div>
                <div className="rg-stat-label" style={{ color: '#9ca3af' }}>TOTAL ROOMS</div>
              </div>
              <div className="rg-stat-item">
                <div className="rg-stat-value" style={{ color: '#FF4757' }}>{totalOccupied}</div>
                <div className="rg-stat-label" style={{ color: '#FF4757' }}>OCCUPIED</div>
              </div>
              <div className="rg-stat-item">
                <div className="rg-stat-value" style={{ color: '#00D4FF' }}>{totalFree}</div>
                <div className="rg-stat-label" style={{ color: '#00D4FF' }}>AVAILABLE</div>
              </div>
            </div>

            <div className="rg-chart">
              {[1, 2, 3].map((floor) => (
                <div key={floor} className="rg-chart-item">
                  <div className="rg-bars">
                    <div className="rg-bar-free" style={{ height: `${(floorStats[floor].free / 10) * 100}%` }} title={`Free: ${floorStats[floor].free}`}></div>
                    <div className="rg-bar-occ" style={{ height: `${Math.max((floorStats[floor].occ / 10) * 100, 2)}%` }} title={`Occ: ${floorStats[floor].occ}`}></div>
                  </div>
                  <div className="rg-chart-label">FLR {floor}</div>
                </div>
              ))}
            </div>
          </div>

          {/* Building Visual */}
          <div className="rg-grid-container">
            <div className="rg-watermark">BUILDING A</div>
            
            {FLOORS.map(floor => (
              <div key={floor} className="rg-floor">
                <div className="rg-floor-header">
                  <span className="rg-floor-tag">FLOOR {floor} {floor === 3 ? '(LABS)' : '(THEORY)'}</span>
                  <div className="rg-floor-line"></div>
                </div>
                
                <div className="rg-rooms">
                  {Array.from({ length: ROOMS_PER_FLOOR }).map((_, i) => {
                    const roomId = `F${floor}-R${String(i + 1).padStart(2, '0')}`;
                    const isOccupied = !!occupiedRoomsMapping[roomId];
                    const roomData = occupiedRoomsMapping[roomId];
                    const isSelectedPlan = selectedPlanRooms.includes(roomId);

                    let classNames = 'rg-room ' + (isOccupied ? 'occupied' : 'free');
                    if (isSelectedPlan) classNames += ' selected';

                    return (
                      <div key={roomId} className={classNames} onClick={() => togglePlanRoom(roomId)} style={{ cursor: planMode && !isOccupied ? 'pointer' : 'default' }}>
                        <div className="rg-room-head">
                          <span className="rg-room-id">{roomId.replace(`F${floor}-`, '')}</span>
                          <div className="rg-dot"></div>
                        </div>
                        
                        <div className="rg-room-body">
                          {isOccupied ? (
                            <div className="rg-room-sub">{roomData.Subject}</div>
                          ) : (
                            <div className="rg-room-avail">{isSelectedPlan ? 'SELECTED' : 'FREE'}</div>
                          )}
                        </div>

                        {isOccupied && (
                          <div className="rg-room-overlay">
                            <span className="rg-overlay-sub">{roomData.Subject}</span>
                            <span className="rg-overlay-teach">{roomData.Teacher}</span>
                            <span className="rg-overlay-class">{roomData.Class}</span>
                          </div>
                        )}
                      </div>
                    )
                  })}
                </div>
              </div>
            ))}
            
            <div className="rg-legend">
              <div className="rg-legend-item">
                <div className="rg-legend-box" style={{ background: '#00D4FF', boxShadow: '0 0 5px #00D4FF' }}></div> AVAILABLE
              </div>
              <div className="rg-legend-item">
                <div className="rg-legend-box" style={{ background: '#FF4757', boxShadow: '0 0 5px #FF4757' }}></div> OCCUPIED
              </div>
              <div className="rg-legend-item">
                <div className="rg-legend-box" style={{ background: 'rgba(0, 212, 255, 0.2)', border: '2px solid #00D4FF' }}></div> SELECTED
              </div>
            </div>
          </div>
        </div>

        {/* Right Sidebar */}
        <div className="rg-sidebar-right">
          <h2 className="rg-panel-title">✔️ AVAILABLE ({freeRooms.length})</h2>
          
          <div style={{ flex: 1, overflowY: 'auto', paddingRight: '4px' }}>
            {freeRooms.length > 0 ? (
              freeRooms.map(room => {
                const isSelected = selectedPlanRooms.includes(room);
                return (
                  <div key={room} className={`rg-list-item ${isSelected ? 'selected' : ''}`}
                    onClick={() => planMode && togglePlanRoom(room)} style={{ cursor: planMode ? 'pointer' : 'default' }}>
                    <span className="rg-list-id">{room}</span>
                    {planMode && (
                      <span className="rg-list-tag">{isSelected ? 'ADDED' : '+ ADD'}</span>
                    )}
                  </div>
                )
              })
            ) : (
              <div style={{ color: '#9ca3af', fontSize: '0.75rem', fontStyle: 'italic', textAlign: 'center', marginTop: '40px', background: 'rgba(30,58,95,0.2)', padding: '16px', borderRadius: '4px' }}>
                No rooms available for the selected time slot.
              </div>
            )}
          </div>
        </div>

      </div>
    </div>
  );
}
