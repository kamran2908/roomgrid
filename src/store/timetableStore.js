import { create } from 'zustand';
import { SLOT_DAYS, SLOT_NAMES, getSlotAssignments } from '../constants/slots';
import { ALL_ROOMS } from '../constants/rooms';
import { supabase, isSupabaseEnabled } from '../lib/supabase';

// ─── helpers ────────────────────────────────────────────────────────────────

function buildAssignments(subject, roomId, subjectId = null) {
  const { slot } = subject;
  // Each slot (A1, B2, etc.) → exactly 3 assignments (1 per day it appears on)
  const slotAssignments = getSlotAssignments(slot);
  return slotAssignments.map(({ day, periodId, slotCode }) => ({
    roomId,
    subject,
    day,
    periodId,
    slotCode,
    subjectId,
  }));
}

function validateNewSubject(subject, roomId, existingSubjects, existingAssignments) {
  const newAssignments = buildAssignments(subject, roomId);

  if (existingSubjects.find((s) => s.slot === subject.slot && s.section === subject.section))
    return `Slot ${subject.slot} is already assigned to section ${subject.section}.`;

  for (const na of newAssignments) {
    const conflict = existingAssignments.find(
      (a) => a.roomId === na.roomId && a.day === na.day && a.periodId === na.periodId
    );
    if (conflict)
      return `Room ${na.roomId} is already occupied on ${na.day} ${na.periodId} by ${conflict.subject.subjectCode} (${conflict.subject.section}).`;
  }

  for (const na of newAssignments) {
    const conflict = existingAssignments.find(
      (a) => a.subject.faculty === na.subject.faculty && a.day === na.day && a.periodId === na.periodId
    );
    if (conflict)
      return `Faculty "${na.subject.faculty}" is already teaching ${conflict.subject.subjectCode} on ${na.day} ${na.periodId}.`;
  }
  return null;
}

// ─── Supabase fetch helpers ──────────────────────────────────────────────────

async function fetchAllFromSupabase() {
  if (!supabase) return null;

  const [{ data: subjectsRaw }, { data: assignmentsRaw }, { data: filesRaw }] =
    await Promise.all([
      supabase.from('subjects').select('*').order('created_at'),
      supabase.from('room_assignments').select('*').order('created_at'),
      supabase.from('uploaded_files').select('*').order('created_at', { ascending: false }),
    ]);

  // Enrich assignments with subject data
  const subjectMap = {};
  (subjectsRaw || []).forEach((s) => { subjectMap[s.id] = s; });

  const subjects = (subjectsRaw || []).map((s) => ({
    id: s.id,
    slot: s.slot_name,
    subjectName: s.subject_name,
    subjectCode: s.subject_code,
    faculty: s.faculty,
    section: s.section,
    roomId: null, // filled from assignments below
  }));

  const assignments = (assignmentsRaw || []).map((a) => {
    const s = subjectMap[a.subject_id];
    return {
      id: a.id,
      roomId: a.room_id,
      day: a.day,
      periodId: a.period_id,
      slotCode: a.slot_code,
      subjectId: a.subject_id,
      subject: s
        ? {
            id: s.id,
            slot: s.slot_name,
            subjectName: s.subject_name,
            subjectCode: s.subject_code,
            faculty: s.faculty,
            section: s.section,
          }
        : null,
    };
  });

  // Attach roomId to each subject from its first assignment
  subjects.forEach((subj) => {
    const firstAssignment = assignments.find(
      (a) => a.subjectId === subj.id
    );
    if (firstAssignment) subj.roomId = firstAssignment.roomId;
  });

  return {
    subjects,
    assignments: assignments.filter((a) => a.subject !== null),
    uploadedFiles: (filesRaw || []).map((f) => ({
      id: f.id,
      fileName: f.file_name,
      uploadedBy: f.uploaded_by,
      rowCount: f.row_count,
      status: f.status,
      createdAt: f.created_at,
    })),
  };
}

// ─── Store ───────────────────────────────────────────────────────────────────

export const useTimetableStore = create((set, get) => ({
  subjects: [],
  assignments: [],
  uploadedFiles: [],
  loading: false,
  connectionStatus: isSupabaseEnabled ? 'connecting' : 'offline', // 'connecting' | 'live' | 'offline'

  // ── fetchAll: load everything from Supabase (or no-op in memory mode) ──
  fetchAll: async () => {
    if (!isSupabaseEnabled) return;
    set({ loading: true });
    try {
      const result = await fetchAllFromSupabase();
      if (result) {
        console.log(`[EduGrid] Loaded ${result.subjects.length} subjects, ${result.assignments.length} assignments from Supabase`);
        set({ ...result, loading: false });
      } else {
        console.log('[EduGrid] fetchAll returned null');
        set({ loading: false });
      }
    } catch (e) {
      console.error('[EduGrid] fetchAll error:', e);
      set({ loading: false });
    }
  },

  // ── addSubject: validate, write to Supabase (or in-memory) ──
  addSubject: async (subject, roomId) => {
    const { subjects, assignments } = get();
    const validationError = validateNewSubject(subject, roomId, subjects, assignments);
    if (validationError) return validationError;

    if (!isSupabaseEnabled) {
      // In-memory fallback
      const newAssignments = buildAssignments(subject, roomId);
      set({
        subjects: [...subjects, { ...subject, roomId }],
        assignments: [...assignments, ...newAssignments],
      });
      return null;
    }

    try {
      // 1. Insert subject
      const { data: subjectRow, error: subjectErr } = await supabase
        .from('subjects')
        .insert({
          slot_name: subject.slot,
          subject_name: subject.subjectName,
          subject_code: subject.subjectCode,
          faculty: subject.faculty,
          section: subject.section,
        })
        .select()
        .single();

      if (subjectErr) return `Database error: ${subjectErr.message}`;

      // 2. Insert all room_assignments
      const newAssignments = buildAssignments(subject, roomId, subjectRow.id);
      const rows = newAssignments.map((a) => ({
        subject_id: subjectRow.id,
        room_id: a.roomId,
        day: a.day,
        period_id: a.periodId,
        slot_code: a.slotCode,
      }));

      const { error: assignErr } = await supabase.from('room_assignments').insert(rows);
      if (assignErr) {
        // Rollback subject insert
        await supabase.from('subjects').delete().eq('id', subjectRow.id);
        return `Database error saving assignments: ${assignErr.message}`;
      }

      // Realtime will trigger fetchAll — but also optimistically update
      set({
        subjects: [...subjects, { ...subject, roomId, id: subjectRow.id }],
        assignments: [...assignments, ...newAssignments.map((a) => ({
          ...a,
          subject: { ...subject, id: subjectRow.id },
        }))],
      });
      return null;
    } catch (e) {
      return `Unexpected error: ${e.message}`;
    }
  },

  // ── removeSubject: delete from Supabase (cascades to room_assignments) ──
  removeSubject: async (slot, section) => {
    const { subjects, assignments } = get();
    const target = subjects.find((s) => s.slot === slot && s.section === section);

    if (!isSupabaseEnabled || !target?.id) {
      // In-memory
      set({
        subjects: subjects.filter((s) => !(s.slot === slot && s.section === section)),
        assignments: assignments.filter(
          (a) => !(a.subject?.slot === slot && a.subject?.section === section)
        ),
      });
      return;
    }

    await supabase.from('subjects').delete().eq('id', target.id);
    // Realtime triggers fetchAll — optimistic update too
    set({
      subjects: subjects.filter((s) => s.id !== target.id),
      assignments: assignments.filter((a) => a.subjectId !== target.id),
    });
  },

  // ── updateSubject ──
  updateSubject: async (oldSlot, oldSection, newSubject, newRoomId) => {
    const state = get();
    const target = state.subjects.find((s) => s.slot === oldSlot && s.section === oldSection);

    const filteredSubjects = state.subjects.filter(
      (s) => !(s.slot === oldSlot && s.section === oldSection)
    );
    const filteredAssignments = state.assignments.filter(
      (a) => !(a.subject?.slot === oldSlot && a.subject?.section === oldSection)
    );

    const validationError = validateNewSubject(newSubject, newRoomId, filteredSubjects, filteredAssignments);
    if (validationError) return validationError;

    if (!isSupabaseEnabled || !target?.id) {
      const newAssignments = buildAssignments(newSubject, newRoomId);
      set({
        subjects: [...filteredSubjects, { ...newSubject, roomId: newRoomId }],
        assignments: [...filteredAssignments, ...newAssignments],
      });
      return null;
    }

    try {
      // Update subject row
      const { error: updErr } = await supabase
        .from('subjects')
        .update({
          slot_name: newSubject.slot,
          subject_name: newSubject.subjectName,
          subject_code: newSubject.subjectCode,
          faculty: newSubject.faculty,
          section: newSubject.section,
        })
        .eq('id', target.id);
      if (updErr) return `Update error: ${updErr.message}`;

      // Delete old assignments, insert new ones
      await supabase.from('room_assignments').delete().eq('subject_id', target.id);
      const newAssignments = buildAssignments(newSubject, newRoomId, target.id);
      await supabase.from('room_assignments').insert(
        newAssignments.map((a) => ({
          subject_id: target.id,
          room_id: a.roomId,
          day: a.day,
          period_id: a.periodId,
          slot_code: a.slotCode,
        }))
      );

      // Optimistic update
      set({
        subjects: [...filteredSubjects, { ...newSubject, roomId: newRoomId, id: target.id }],
        assignments: [...filteredAssignments, ...newAssignments.map((a) => ({
          ...a,
          subjectId: target.id,
          subject: { ...newSubject, id: target.id },
        }))],
      });
      return null;
    } catch (e) {
      return `Unexpected error: ${e.message}`;
    }
  },

  // ── loadFromExcel: upload file + metadata, then insert each row ──
  loadFromExcel: async (file, rows) => {
    const errors = [];
    const { subjects: existingSubjects, assignments: existingAssignments } = get();
    const stagingSubjects = [...existingSubjects];
    const stagingAssignments = [...existingAssignments];
    const newSubjects = [];
    const newAssignments = [];

    if (!isSupabaseEnabled) {
      // In-memory mode — synchronous batch
      rows.forEach((row, i) => {
        const subject = {
          slot: row.SlotName?.trim().toUpperCase(),
          subjectName: row.SubjectName?.trim() || '',
          subjectCode: row.SubjectCode?.trim() || '',
          faculty: row.Faculty?.trim() || '',
          section: row.Section?.trim() || '',
        };
        const roomId = row.RoomID?.trim() || '';
        if (!subject.slot || !roomId) { errors.push(`Row ${i + 2}: Missing slot or room.`); return; }
        if (!SLOT_DAYS[subject.slot]) { errors.push(`Row ${i + 2}: Unknown slot "${subject.slot}".`); return; }
        const err = validateNewSubject(subject, roomId, stagingSubjects, stagingAssignments);
        if (err) { errors.push(`Row ${i + 2}: ${err}`); return; }
        const ra = buildAssignments(subject, roomId);
        stagingSubjects.push({ ...subject, roomId });
        stagingAssignments.push(...ra);
        newSubjects.push({ ...subject, roomId });
        newAssignments.push(...ra);
      });
      set({ subjects: stagingSubjects, assignments: stagingAssignments });
      return errors;
    }

    // ── Supabase mode ──
    // 1. Upload file to storage
    let fileUrl = file?.name || 'unknown';
    if (supabase && file) {
      const { data: storageData } = await supabase.storage
        .from('timetable-files')
        .upload(`uploads/${Date.now()}_${file.name}`, file);
      if (storageData?.path) fileUrl = storageData.path;
    }

    // 2. Insert uploaded_files metadata
    const { data: fileRow } = await supabase
      .from('uploaded_files')
      .insert({ file_name: fileUrl, row_count: rows.length, status: 'processing' })
      .select()
      .single();

    // 3. Save snapshot
    if (fileRow?.id) {
      await supabase.from('timetable_snapshots').insert({
        file_id: fileRow.id,
        snapshot: rows,
      });
    }

    // 4. Process each row
    for (let i = 0; i < rows.length; i++) {
      const row = rows[i];
      const subject = {
        slot: row.SlotName?.trim().toUpperCase(),
        subjectName: row.SubjectName?.trim() || '',
        subjectCode: row.SubjectCode?.trim() || '',
        faculty: row.Faculty?.trim() || '',
        section: row.Section?.trim() || '',
      };
      const roomId = row.RoomID?.trim() || '';

      if (!subject.slot || !roomId) { errors.push(`Row ${i + 2}: Missing slot or room.`); continue; }
      if (!SLOT_DAYS[subject.slot]) { errors.push(`Row ${i + 2}: Unknown slot "${subject.slot}".`); continue; }

      const err = validateNewSubject(subject, roomId, stagingSubjects, stagingAssignments);
      if (err) { errors.push(`Row ${i + 2}: ${err}`); continue; }

      const { data: sRow, error: sErr } = await supabase
        .from('subjects')
        .insert({
          slot_name: subject.slot,
          subject_name: subject.subjectName,
          subject_code: subject.subjectCode,
          faculty: subject.faculty,
          section: subject.section,
        })
        .select()
        .single();

      if (sErr) { errors.push(`Row ${i + 2}: DB error — ${sErr.message}`); continue; }

      const ra = buildAssignments(subject, roomId, sRow.id);
      const { error: aErr } = await supabase.from('room_assignments').insert(
        ra.map((a) => ({
          subject_id: sRow.id,
          room_id: a.roomId,
          day: a.day,
          period_id: a.periodId,
          slot_code: a.slotCode,
        }))
      );
      if (aErr) {
        await supabase.from('subjects').delete().eq('id', sRow.id);
        errors.push(`Row ${i + 2}: Assignment error — ${aErr.message}`);
        continue;
      }

      stagingSubjects.push({ ...subject, roomId, id: sRow.id });
      stagingAssignments.push(...ra.map((a) => ({
        ...a,
        subjectId: sRow.id,
        subject: { ...subject, id: sRow.id },
      })));
      newSubjects.push({ ...subject, roomId, id: sRow.id });
      newAssignments.push(...ra);
    }

    // 5. Update file status
    if (fileRow?.id) {
      await supabase
        .from('uploaded_files')
        .update({ status: errors.length === 0 ? 'processed' : 'partial', row_count: newSubjects.length })
        .eq('id', fileRow.id);
    }

    set({ subjects: stagingSubjects, assignments: stagingAssignments });
    // Refresh uploaded_files list
    const { data: filesRaw } = await supabase
      .from('uploaded_files')
      .select('*')
      .order('created_at', { ascending: false });
    if (filesRaw) {
      set({
        uploadedFiles: filesRaw.map((f) => ({
          id: f.id,
          fileName: f.file_name,
          uploadedBy: f.uploaded_by,
          rowCount: f.row_count,
          status: f.status,
          createdAt: f.created_at,
        })),
      });
    }

    return errors;
  },

  clearAll: async () => {
    if (isSupabaseEnabled && supabase) {
      // Delete all subjects — cascade deletes room_assignments
      const { data: allSubjects } = await supabase.from('subjects').select('id');
      if (allSubjects?.length) {
        await supabase.from('subjects').delete().in('id', allSubjects.map((s) => s.id));
      }
    }
    set({ subjects: [], assignments: [] });
  },

  // ── Real-time subscription ──
  subscribeRealtime: () => {
    if (!supabase) {
      console.log('[EduGrid] No Supabase client — running in local mode');
      set({ connectionStatus: 'offline' });
      return () => {};
    }

    console.log('[EduGrid] Connecting to Supabase real-time...');
    set({ connectionStatus: 'connecting' });

    let connected = false;

    // Timeout: if realtime doesn't connect within 15s, fall back to 'offline' (DB Connected)
    const fallbackTimer = setTimeout(() => {
      if (!connected) {
        console.warn('[EduGrid] ⏱ Real-time timed out — falling back to DB Connected mode');
        set({ connectionStatus: 'offline' });
      }
    }, 15000);

    const channel = supabase
      .channel('edugrid-realtime')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'subjects' }, (payload) => {
        console.log('[EduGrid] Real-time: subjects changed', payload.eventType);
        get().fetchAll();
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'room_assignments' }, (payload) => {
        console.log('[EduGrid] Real-time: room_assignments changed', payload.eventType);
        get().fetchAll();
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'uploaded_files' }, (payload) => {
        console.log('[EduGrid] Real-time: uploaded_files changed', payload.eventType);
        get().fetchAll();
      })
      .subscribe((status, err) => {
        console.log('[EduGrid] Real-time status:', status, err || '');
        if (status === 'SUBSCRIBED') {
          connected = true;
          clearTimeout(fallbackTimer);
          console.log('[EduGrid] ✅ Real-time connected!');
          set({ connectionStatus: 'live' });
        } else if (status === 'CLOSED') {
          set({ connectionStatus: 'offline' });
        } else if (status === 'CHANNEL_ERROR') {
          clearTimeout(fallbackTimer);
          console.error('[EduGrid] ❌ Real-time channel error:', err);
          set({ connectionStatus: 'offline' });
        }
      });

    return () => {
      clearTimeout(fallbackTimer);
      supabase.removeChannel(channel);
    };
  },

  // ── Selectors ──
  getOccupied: (day, periodId) =>
    get().assignments.filter((a) => a.day === day && a.periodId === periodId),

  getFreeRooms: (day, periodId) => {
    const occupiedRooms = new Set(
      get().assignments
        .filter((a) => a.day === day && a.periodId === periodId)
        .map((a) => a.roomId)
    );
    return ALL_ROOMS.filter((r) => !occupiedRooms.has(r));
  },
}));
