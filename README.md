# 🎓 RoomGrid — Academic Scheduler & Leisure Room Finder

A real-time, constraint-aware academic timetable management system built for university campus scheduling. Upload Excel timetables, visualize room occupancy across buildings, and instantly find free rooms — all synced live via Supabase.

## ✨ Features

- **16-Slot Scheduling Engine** — Supports VIT's A1–H1 (morning) and A2–H2 (afternoon) FFCS slot system with automatic day/period mapping
- **Constraint Validation** — Prevents room double-booking, faculty time conflicts, and duplicate slot-section assignments
- **Excel Import** — Bulk upload timetables via `.xlsx` files with row-by-row validation and error reporting
- **Real-Time Sync** — Powered by Supabase Realtime (PostgreSQL) for instant multi-user updates
- **Building Visualization** — Floor-wise room occupancy view across 3 floors and 30 rooms
- **Free Room Finder** — Cross-references schedules to identify available rooms for any day/period
- **Responsive UI** — Dark-themed, modern interface with smooth animations and mobile support

## 🛠 Tech Stack

| Layer | Technology |
|---|---|
| **Frontend** | React 19, React Router v7 |
| **State Management** | Zustand |
| **Styling** | Tailwind CSS v4 |
| **Backend/Database** | Supabase (PostgreSQL) with Realtime subscriptions |
| **Build Tool** | Vite 8 |
| **Data Parsing** | SheetJS (xlsx) |
| **Icons** | Lucide React |

## 🚀 Getting Started

### Prerequisites
- Node.js 18+
- A [Supabase](https://supabase.com) project (free tier works)

### Installation

```bash
# Clone the repository
git clone https://github.com/kamran2908/roomgrid.git
cd roomgrid

# Install dependencies
npm install

# Set up environment variables
cp .env.example .env
# Edit .env with your Supabase URL and anon key

# Start development server
npm run dev
```

### Environment Variables

```env
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key-here
```

> The app works in **local-only mode** without Supabase credentials — data is stored in memory.

### Database Setup

Create the following tables in your Supabase project:

```sql
-- Subjects table
CREATE TABLE subjects (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  slot_name TEXT NOT NULL,
  subject_name TEXT NOT NULL,
  subject_code TEXT NOT NULL,
  faculty TEXT NOT NULL,
  section TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Room assignments table
CREATE TABLE room_assignments (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  subject_id UUID REFERENCES subjects(id) ON DELETE CASCADE,
  room_id TEXT NOT NULL,
  day TEXT NOT NULL,
  period_id TEXT NOT NULL,
  slot_code TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Uploaded files metadata
CREATE TABLE uploaded_files (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  file_name TEXT NOT NULL,
  uploaded_by TEXT,
  row_count INTEGER DEFAULT 0,
  status TEXT DEFAULT 'processing',
  created_at TIMESTAMPTZ DEFAULT now()
);
```

Enable **Realtime** on all three tables via Database → Publications → `supabase_realtime`.

## 📁 Project Structure

```
src/
├── components/       # Reusable UI components
│   ├── BuildingView.jsx
│   ├── ExcelUpload.jsx
│   ├── FreeRoomsPanel.jsx
│   ├── LiveIndicator.jsx
│   ├── SlotBadge.jsx
│   ├── SubjectForm.jsx
│   ├── TimetableGrid.jsx
│   └── UploadHistory.jsx
├── constants/        # Slot definitions & room data
│   ├── rooms.js
│   └── slots.js
├── lib/              # Supabase client
│   └── supabase.js
├── pages/            # Route pages
│   ├── Building.jsx
│   ├── FreeRooms.jsx
│   ├── Subjects.jsx
│   └── Timetable.jsx
├── store/            # Zustand state management
│   └── timetableStore.js
├── App.jsx           # Root layout & routing
└── main.jsx          # Entry point
```

## 📊 Excel Upload Format

| SlotName | SubjectName | SubjectCode | Faculty | Section | RoomID |
|---|---|---|---|---|---|
| A1 | Mathematics | MA101 | Dr. Rajan | CSE-A | AB1-101 |
| B2 | Physics | PH102 | Dr. Sharma | CSE-B | AB1-202 |

A sample file (`sample_timetable.xlsx`) is included in the repository.

## 📝 License

MIT
