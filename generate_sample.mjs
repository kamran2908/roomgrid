import XLSX from 'xlsx';

// Section CSE-A — Morning batch
const cseA = [
  { SlotName: 'A1', SubjectName: 'Mathematics',        SubjectCode: 'MA',  Faculty: 'Dr. Rajan',     Section: 'CSE-A', RoomID: 'F1-R01' },
  { SlotName: 'B1', SubjectName: 'Physics',            SubjectCode: 'PH',  Faculty: 'Dr. Sharma',    Section: 'CSE-A', RoomID: 'F1-R02' },
  { SlotName: 'C1', SubjectName: 'Chemistry',          SubjectCode: 'CH',  Faculty: 'Dr. Priya',     Section: 'CSE-A', RoomID: 'F1-R03' },
  { SlotName: 'D1', SubjectName: 'English',            SubjectCode: 'EN',  Faculty: 'Prof. Kumar',   Section: 'CSE-A', RoomID: 'F1-R04' },
  { SlotName: 'E1', SubjectName: 'Data Structures',    SubjectCode: 'DS',  Faculty: 'Dr. Meena',     Section: 'CSE-A', RoomID: 'F1-R05' },
  { SlotName: 'F1', SubjectName: 'Economics',          SubjectCode: 'EC',  Faculty: 'Prof. Anand',   Section: 'CSE-A', RoomID: 'F2-R01' },
  { SlotName: 'G1', SubjectName: 'Statistics',         SubjectCode: 'ST',  Faculty: 'Dr. Lakshmi',   Section: 'CSE-A', RoomID: 'F2-R02' },
  { SlotName: 'H1', SubjectName: 'Technical Drawing',  SubjectCode: 'TD',  Faculty: 'Prof. Venkat',  Section: 'CSE-A', RoomID: 'F2-R03' },
];

// Section CSE-B — Afternoon batch
const cseB = [
  { SlotName: 'A2', SubjectName: 'Mathematics',        SubjectCode: 'MA',  Faculty: 'Dr. Rajan',     Section: 'CSE-B', RoomID: 'F2-R04' },
  { SlotName: 'B2', SubjectName: 'Physics',            SubjectCode: 'PH',  Faculty: 'Dr. Nair',      Section: 'CSE-B', RoomID: 'F2-R05' },
  { SlotName: 'C2', SubjectName: 'Chemistry',          SubjectCode: 'CH',  Faculty: 'Dr. Priya',     Section: 'CSE-B', RoomID: 'F2-R06' },
  { SlotName: 'D2', SubjectName: 'English',            SubjectCode: 'EN',  Faculty: 'Prof. Devi',    Section: 'CSE-B', RoomID: 'F2-R07' },
  { SlotName: 'E2', SubjectName: 'Data Structures',    SubjectCode: 'DS',  Faculty: 'Dr. Meena',     Section: 'CSE-B', RoomID: 'F3-R01' },
  { SlotName: 'F2', SubjectName: 'Economics',          SubjectCode: 'EC',  Faculty: 'Prof. Anand',   Section: 'CSE-B', RoomID: 'F3-R02' },
  { SlotName: 'G2', SubjectName: 'Statistics',         SubjectCode: 'ST',  Faculty: 'Dr. Raj',       Section: 'CSE-B', RoomID: 'F3-R03' },
  { SlotName: 'H2', SubjectName: 'Technical Drawing',  SubjectCode: 'TD',  Faculty: 'Prof. Venkat',  Section: 'CSE-B', RoomID: 'F3-R04' },
];

// Section ECE-A — Mix of morning & afternoon
const eceA = [
  { SlotName: 'A1', SubjectName: 'Signals & Systems',  SubjectCode: 'SS',  Faculty: 'Dr. Mohan',     Section: 'ECE-A', RoomID: 'F3-R05' },
  { SlotName: 'B2', SubjectName: 'Digital Electronics', SubjectCode: 'DE',  Faculty: 'Prof. Rani',    Section: 'ECE-A', RoomID: 'F3-R06' },
  { SlotName: 'C1', SubjectName: 'Electromagnetics',   SubjectCode: 'EM',  Faculty: 'Dr. Suresh',    Section: 'ECE-A', RoomID: 'F3-R07' },
  { SlotName: 'D2', SubjectName: 'Control Systems',    SubjectCode: 'CS',  Faculty: 'Prof. Geetha',  Section: 'ECE-A', RoomID: 'F3-R08' },
  { SlotName: 'E1', SubjectName: 'VLSI Design',        SubjectCode: 'VL',  Faculty: 'Dr. Arjun',     Section: 'ECE-A', RoomID: 'F3-R09' },
  { SlotName: 'F2', SubjectName: 'Communication',      SubjectCode: 'CO',  Faculty: 'Prof. Kala',    Section: 'ECE-A', RoomID: 'F3-R10' },
];

const wb = XLSX.utils.book_new();

function addSheet(name, data) {
  const ws = XLSX.utils.json_to_sheet(data);
  ws['!cols'] = Object.keys(data[0]).map(key => ({
    wch: Math.max(key.length, ...data.map(r => String(r[key]).length)) + 2
  }));
  XLSX.utils.book_append_sheet(wb, ws, name);
}

addSheet('CSE-A', cseA);
addSheet('CSE-B', cseB);
addSheet('ECE-A', eceA);

XLSX.writeFile(wb, './sample_timetable.xlsx');

console.log('✅ Created: sample_timetable.xlsx');
console.log('   3 sheets: CSE-A (8 subjects), CSE-B (8 subjects), ECE-A (6 subjects)');
console.log('   Total: 22 subjects across 3 sections');
