// Generate a sample Excel file for EduGrid testing
const XLSX = require('xlsx');

const data = [
  // Morning slots (x1)
  { SlotName: 'A1', SubjectName: 'Mathematics',        SubjectCode: 'MA',  Faculty: 'Dr. Rajan',     Section: 'CSE-A', RoomID: 'F1-R01' },
  { SlotName: 'B1', SubjectName: 'Physics',            SubjectCode: 'PH',  Faculty: 'Dr. Sharma',    Section: 'CSE-A', RoomID: 'F1-R02' },
  { SlotName: 'C1', SubjectName: 'Chemistry',          SubjectCode: 'CH',  Faculty: 'Dr. Priya',     Section: 'CSE-A', RoomID: 'F1-R03' },
  { SlotName: 'D1', SubjectName: 'English',            SubjectCode: 'EN',  Faculty: 'Prof. Kumar',   Section: 'CSE-A', RoomID: 'F1-R04' },
  { SlotName: 'E1', SubjectName: 'Data Structures',    SubjectCode: 'DS',  Faculty: 'Dr. Meena',     Section: 'CSE-A', RoomID: 'F1-R05' },
  { SlotName: 'F1', SubjectName: 'Economics',          SubjectCode: 'EC',  Faculty: 'Prof. Anand',   Section: 'CSE-A', RoomID: 'F2-R01' },
  { SlotName: 'G1', SubjectName: 'Statistics',         SubjectCode: 'ST',  Faculty: 'Dr. Lakshmi',   Section: 'CSE-A', RoomID: 'F2-R02' },
  { SlotName: 'H1', SubjectName: 'Technical Drawing',  SubjectCode: 'TD',  Faculty: 'Prof. Venkat',  Section: 'CSE-A', RoomID: 'F2-R03' },

  // Afternoon slots (x2) — different batch (CSE-B)
  { SlotName: 'A2', SubjectName: 'Mathematics',        SubjectCode: 'MA',  Faculty: 'Dr. Rajan',     Section: 'CSE-B', RoomID: 'F2-R04' },
  { SlotName: 'B2', SubjectName: 'Physics',            SubjectCode: 'PH',  Faculty: 'Dr. Nair',      Section: 'CSE-B', RoomID: 'F2-R05' },
  { SlotName: 'C2', SubjectName: 'Chemistry',          SubjectCode: 'CH',  Faculty: 'Dr. Priya',     Section: 'CSE-B', RoomID: 'F2-R06' },
  { SlotName: 'D2', SubjectName: 'English',            SubjectCode: 'EN',  Faculty: 'Prof. Devi',    Section: 'CSE-B', RoomID: 'F2-R07' },
  { SlotName: 'E2', SubjectName: 'Data Structures',    SubjectCode: 'DS',  Faculty: 'Dr. Meena',     Section: 'CSE-B', RoomID: 'F3-R01' },
  { SlotName: 'F2', SubjectName: 'Economics',          SubjectCode: 'EC',  Faculty: 'Prof. Anand',   Section: 'CSE-B', RoomID: 'F3-R02' },
  { SlotName: 'G2', SubjectName: 'Statistics',         SubjectCode: 'ST',  Faculty: 'Dr. Raj',       Section: 'CSE-B', RoomID: 'F3-R03' },
  { SlotName: 'H2', SubjectName: 'Technical Drawing',  SubjectCode: 'TD',  Faculty: 'Prof. Venkat',  Section: 'CSE-B', RoomID: 'F3-R04' },
];

const ws = XLSX.utils.json_to_sheet(data);

// Auto-width columns
const colWidths = Object.keys(data[0]).map(key => ({
  wch: Math.max(key.length, ...data.map(r => String(r[key]).length)) + 2
}));
ws['!cols'] = colWidths;

const wb = XLSX.utils.book_new();
XLSX.utils.book_append_sheet(wb, ws, 'Timetable');

const outputPath = './sample_timetable.xlsx';
XLSX.writeFile(wb, outputPath);
console.log(`✅ Sample Excel file created: ${outputPath}`);
console.log(`   ${data.length} rows (8 morning + 8 afternoon slots)`);
console.log(`   Rooms used: F1-R01 to F1-R05, F2-R01 to F2-R07, F3-R01 to F3-R04`);
console.log(`   Free rooms: F1-R06 to F1-R10, F2-R08 to F2-R10, F3-R05 to F3-R10`);
