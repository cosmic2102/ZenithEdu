'use client';
// src/app/teacher/attendance/page.tsx

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import DashboardLayout from '@/components/layout/DashboardLayout';
import { LoadingSpinner, EmptyState } from '@/components/ui';
import { getClassesByTeacher, getStudentsByClass, saveAttendance, getAttendanceByClass } from '@/lib/firestore';
import { sendBulkAttendanceNotifications } from '@/lib/notifications';
import toast from 'react-hot-toast';
import { format } from 'date-fns';
import { CheckCircle2, XCircle, Save, Send, Users } from 'lucide-react';
import type { Class, Student, AttendanceStatus } from '@/types';

interface AttendanceEntry {
  student: Student;
  status: AttendanceStatus;
}

export default function AttendancePage() {
  const { user, isTeacher, loading } = useAuth();
  const router = useRouter();

  const [classes, setClasses] = useState<Class[]>([]);
  const [selectedClass, setSelectedClass] = useState('');
  const [selectedDate, setSelectedDate] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [entries, setEntries] = useState<AttendanceEntry[]>([]);
  const [fetching, setFetching] = useState(true);
  const [loadingStudents, setLoadingStudents] = useState(false);
  const [saving, setSaving] = useState(false);
  const [sending, setSending] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (!loading && (!user || !isTeacher)) router.replace('/');
  }, [user, isTeacher, loading, router]);

  useEffect(() => {
    if (!user || !isTeacher) return;
    getClassesByTeacher(user.uid).then((c) => {
      setClasses(c);
      if (c.length === 1) setSelectedClass(c[0].id);
      setFetching(false);
    });
  }, [user, isTeacher]);

  // Load students when class or date changes
  useEffect(() => {
    if (!selectedClass) { setEntries([]); return; }
    setLoadingStudents(true);
    setSaved(false);

    Promise.all([
      getStudentsByClass(selectedClass),
      getAttendanceByClass(selectedClass, selectedDate),
    ]).then(([students, existing]) => {
      const map = new Map(existing.map((r) => [r.studentId, r.status]));
      setEntries(
        students.map((s) => ({
          student: s,
          status: map.get(s.id) || 'Present',
        }))
      );
      setLoadingStudents(false);
    });
  }, [selectedClass, selectedDate]);

  function toggleStatus(studentId: string) {
    setEntries((prev) =>
      prev.map((e) =>
        e.student.id === studentId
          ? { ...e, status: e.status === 'Present' ? 'Absent' : 'Present' }
          : e
      )
    );
    setSaved(false);
  }

  function markAll(status: AttendanceStatus) {
    setEntries((prev) => prev.map((e) => ({ ...e, status })));
    setSaved(false);
  }

  async function handleSave() {
    if (!selectedClass || entries.length === 0) return;
    setSaving(true);
    try {
      await saveAttendance(
        entries.map((e) => ({
          studentId: e.student.id,
          classId: selectedClass,
          date: selectedDate,
          status: e.status,
        }))
      );
      toast.success('Attendance saved!');
      setSaved(true);
    } catch {
      toast.error('Failed to save attendance');
    } finally {
      setSaving(false);
    }
  }

  async function handleSendNotifications() {
    if (!saved) {
      toast.error('Please save attendance first');
      return;
    }
    const cls = classes.find((c) => c.id === selectedClass);
    if (!cls) return;

    setSending(true);
    try {
      const notifications = entries
        .filter((e) => e.student.parentEmail)
        .map((e) => ({
          parentName: e.student.parentName,
          parentEmail: e.student.parentEmail,
          studentName: e.student.name,
          status: e.status,
          date: format(new Date(selectedDate), 'dd MMM yyyy'),
          className: cls.className,
        }));

      if (notifications.length === 0) {
        toast.error('No parent emails found for notifications');
        return;
      }

      const { sent, failed } = await sendBulkAttendanceNotifications(notifications);
      toast.success(`Notifications sent: ${sent} success, ${failed} failed`);
    } catch {
      toast.error('Failed to send notifications. Check EmailJS config.');
    } finally {
      setSending(false);
    }
  }

  const presentCount = entries.filter((e) => e.status === 'Present').length;
  const absentCount = entries.length - presentCount;

  if (loading || fetching) return <DashboardLayout title="Attendance"><LoadingSpinner /></DashboardLayout>;

  return (
    <DashboardLayout title="Take Attendance">
      <div className="space-y-4 max-w-2xl mx-auto">
        {/* Class & Date selectors */}
        <div className="card p-4 space-y-3">
          <div>
            <label className="label">Select Class</label>
            <select className="input" value={selectedClass} onChange={(e) => setSelectedClass(e.target.value)}>
              <option value="">Choose a class...</option>
              {classes.map((c) => <option key={c.id} value={c.id}>{c.className}</option>)}
            </select>
          </div>
          <div>
            <label className="label">Date</label>
            <input type="date" className="input" value={selectedDate} onChange={(e) => setSelectedDate(e.target.value)} max={format(new Date(), 'yyyy-MM-dd')} />
          </div>
        </div>

        {/* Stats bar */}
        {entries.length > 0 && (
          <div className="card p-4 flex items-center gap-4">
            <div className="flex-1 text-center">
              <div className="text-2xl font-bold text-emerald-600">{presentCount}</div>
              <div className="text-xs text-slate-500">Present</div>
            </div>
            <div className="w-px h-10 bg-slate-200" />
            <div className="flex-1 text-center">
              <div className="text-2xl font-bold text-red-500">{absentCount}</div>
              <div className="text-xs text-slate-500">Absent</div>
            </div>
            <div className="w-px h-10 bg-slate-200" />
            <div className="flex-1 text-center">
              <div className="text-2xl font-bold text-slate-700">{entries.length}</div>
              <div className="text-xs text-slate-500">Total</div>
            </div>
          </div>
        )}

        {/* Mark all buttons */}
        {entries.length > 0 && (
          <div className="flex gap-3">
            <button onClick={() => markAll('Present')} className="flex-1 py-2.5 rounded-xl bg-emerald-50 text-emerald-700 font-semibold text-sm hover:bg-emerald-100 transition-colors">
              ✓ Mark All Present
            </button>
            <button onClick={() => markAll('Absent')} className="flex-1 py-2.5 rounded-xl bg-red-50 text-red-600 font-semibold text-sm hover:bg-red-100 transition-colors">
              ✗ Mark All Absent
            </button>
          </div>
        )}

        {/* Student list */}
        {loadingStudents ? (
          <LoadingSpinner text="Loading students..." />
        ) : !selectedClass ? (
          <div className="card">
            <EmptyState icon={<Users className="w-7 h-7" />} title="Select a class" description="Choose a class above to start taking attendance." />
          </div>
        ) : entries.length === 0 ? (
          <div className="card">
            <EmptyState icon={<Users className="w-7 h-7" />} title="No students" description="No students are assigned to this class yet." />
          </div>
        ) : (
          <div className="space-y-2">
            {entries.map((entry, idx) => (
              <button
                key={entry.student.id}
                onClick={() => toggleStatus(entry.student.id)}
                className={`
                  w-full card p-4 flex items-center gap-3 text-left transition-all duration-150 active:scale-95
                  ${entry.status === 'Present'
                    ? 'border-emerald-200 bg-emerald-50/50'
                    : 'border-red-200 bg-red-50/50'
                  }
                `}
              >
                {/* Index number */}
                <div className="w-7 h-7 rounded-lg bg-white flex items-center justify-center text-xs font-bold text-slate-500 flex-shrink-0 shadow-sm">
                  {idx + 1}
                </div>

                {/* Name */}
                <div className="flex-1 min-w-0">
                  <div className="font-semibold text-slate-800 truncate">{entry.student.name}</div>
                  <div className="text-xs text-slate-500">ID: {entry.student.studentId}</div>
                </div>

                {/* Status icon */}
                {entry.status === 'Present' ? (
                  <CheckCircle2 className="w-7 h-7 text-emerald-500 flex-shrink-0" />
                ) : (
                  <XCircle className="w-7 h-7 text-red-400 flex-shrink-0" />
                )}

                {/* Status label */}
                <span className={`text-xs font-bold w-14 text-right flex-shrink-0 ${entry.status === 'Present' ? 'text-emerald-600' : 'text-red-500'}`}>
                  {entry.status}
                </span>
              </button>
            ))}
          </div>
        )}

        {/* Save & Send */}
        {entries.length > 0 && (
          <div className="flex gap-3 pb-6">
            <button
              onClick={handleSave}
              className="flex-1 btn-primary"
              disabled={saving}
            >
              {saving ? <span className="spinner" style={{ width: 18, height: 18 }} /> : <Save className="w-4 h-4" />}
              {saved ? 'Saved ✓' : 'Save Attendance'}
            </button>
            <button
              onClick={handleSendNotifications}
              className={`flex-1 flex items-center justify-center gap-2 py-3 px-4 rounded-xl font-semibold text-sm transition-colors ${
                saved
                  ? 'bg-violet-600 hover:bg-violet-700 text-white'
                  : 'bg-slate-100 text-slate-400 cursor-not-allowed'
              }`}
              disabled={sending || !saved}
            >
              {sending ? <span className="spinner" style={{ width: 18, height: 18 }} /> : <Send className="w-4 h-4" />}
              Notify Parents
            </button>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
