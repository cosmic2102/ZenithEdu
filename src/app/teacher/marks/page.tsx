'use client';
// src/app/teacher/marks/page.tsx

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import DashboardLayout from '@/components/layout/DashboardLayout';
import { LoadingSpinner, Modal, EmptyState } from '@/components/ui';
import {
  getClassesByTeacher, getStudentsByClass, addTest, saveMarks,
  getTestsByClass, getMarksByTest,
} from '@/lib/firestore';
import { sendMarksNotification } from '@/lib/notifications';
import toast from 'react-hot-toast';
import { format } from 'date-fns';
import { Plus, Send, ChevronDown, ChevronUp, FileText } from 'lucide-react';
import type { Class, Student, Test, Mark } from '@/types';

interface MarkEntry { student: Student; obtained: string; remarks: string; }

export default function MarksPage() {
  const { user, isTeacher, loading } = useAuth();
  const router = useRouter();

  const [classes, setClasses] = useState<Class[]>([]);
  const [selectedClass, setSelectedClass] = useState('');
  const [students, setStudents] = useState<Student[]>([]);
  const [tests, setTests] = useState<Test[]>([]);
  const [expandedTest, setExpandedTest] = useState<string | null>(null);
  const [testMarks, setTestMarks] = useState<Map<string, Mark[]>>(new Map());
  const [fetching, setFetching] = useState(true);
  const [loadingStudents, setLoadingStudents] = useState(false);
  const [saving, setSaving] = useState(false);
  const [sending, setSending] = useState<string | null>(null);

  // New test form
  const [testModalOpen, setTestModalOpen] = useState(false);
  const [testForm, setTestForm] = useState({ title: '', subject: '', totalMarks: '', date: format(new Date(), 'yyyy-MM-dd') });

  // Mark entries for active session
  const [markEntries, setMarkEntries] = useState<MarkEntry[]>([]);
  const [activeTestId, setActiveTestId] = useState<string | null>(null);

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

  useEffect(() => {
    if (!selectedClass) { setStudents([]); setTests([]); return; }
    setLoadingStudents(true);
    Promise.all([getStudentsByClass(selectedClass), getTestsByClass(selectedClass)]).then(([s, t]) => {
      setStudents(s);
      setTests(t);
      setLoadingStudents(false);
    });
  }, [selectedClass]);

  async function loadTestMarks(testId: string) {
    const marks = await getMarksByTest(testId);
    setTestMarks((prev) => new Map(prev).set(testId, marks));
    return marks;
  }

  async function handleCreateTest() {
    if (!testForm.title || !testForm.subject || !testForm.totalMarks) {
      toast.error('Fill all required fields');
      return;
    }
    setSaving(true);
    try {
      const testId = await addTest({
        classId: selectedClass,
        title: testForm.title,
        subject: testForm.subject,
        totalMarks: Number(testForm.totalMarks),
        date: testForm.date,
        teacherId: user!.uid,
      });

      // Initialize mark entries for this test
      const entries: MarkEntry[] = students.map((s) => ({ student: s, obtained: '', remarks: '' }));
      setMarkEntries(entries);
      setActiveTestId(testId);

      toast.success('Test created! Enter marks below.');
      setTestModalOpen(false);
      setTestForm({ title: '', subject: '', totalMarks: '', date: format(new Date(), 'yyyy-MM-dd') });

      // Refresh tests list
      const updatedTests = await getTestsByClass(selectedClass);
      setTests(updatedTests);
    } catch {
      toast.error('Failed to create test');
    } finally {
      setSaving(false);
    }
  }

  async function handleSaveMarks() {
    if (!activeTestId) return;
    const test = tests.find((t) => t.id === activeTestId);
    if (!test) return;

    // Validate marks
    for (const entry of markEntries) {
      const val = Number(entry.obtained);
      if (entry.obtained === '' || isNaN(val) || val < 0 || val > test.totalMarks) {
        toast.error(`Invalid marks for ${entry.student.name}. Must be 0–${test.totalMarks}`);
        return;
      }
    }

    setSaving(true);
    try {
      await saveMarks(
        activeTestId,
        markEntries.map((e) => ({
          studentId: e.student.id,
          testId: activeTestId,
          obtainedMarks: Number(e.obtained),
          remarks: e.remarks,
        }))
      );
      toast.success('Marks saved!');
      setActiveTestId(null);
      setMarkEntries([]);
      await loadTestMarks(activeTestId);
    } catch {
      toast.error('Failed to save marks');
    } finally {
      setSaving(false);
    }
  }

  async function handleSendMarkNotifications(testId: string) {
    const test = tests.find((t) => t.id === testId);
    const cls = classes.find((c) => c.id === selectedClass);
    if (!test || !cls) return;

    let marks = testMarks.get(testId);
    if (!marks) marks = await loadTestMarks(testId);

    setSending(testId);
    let sent = 0, failed = 0;
    for (const mark of marks) {
      const student = students.find((s) => s.id === mark.studentId);
      if (!student?.parentEmail) continue;
      try {
        await sendMarksNotification({
          parentName: student.parentName,
          parentEmail: student.parentEmail,
          studentName: student.name,
          subject: test.subject,
          obtainedMarks: mark.obtainedMarks,
          totalMarks: test.totalMarks,
          date: format(new Date(test.date), 'dd MMM yyyy'),
          className: cls.className,
          remarks: mark.remarks,
        });
        sent++;
        await new Promise((r) => setTimeout(r, 300));
      } catch { failed++; }
    }
    toast.success(`Notifications: ${sent} sent, ${failed} failed`);
    setSending(null);
  }

  function getGradeColor(obtained: number, total: number) {
    const pct = (obtained / total) * 100;
    if (pct >= 80) return 'text-emerald-600 bg-emerald-50';
    if (pct >= 60) return 'text-blue-600 bg-blue-50';
    if (pct >= 40) return 'text-amber-600 bg-amber-50';
    return 'text-red-600 bg-red-50';
  }

  if (loading || fetching) return <DashboardLayout title="Marks"><LoadingSpinner /></DashboardLayout>;

  return (
    <DashboardLayout title="Upload Marks">
      <div className="space-y-4 max-w-2xl mx-auto">
        {/* Class selector */}
        <div className="card p-4">
          <label className="label">Select Class</label>
          <select className="input" value={selectedClass} onChange={(e) => setSelectedClass(e.target.value)}>
            <option value="">Choose a class...</option>
            {classes.map((c) => <option key={c.id} value={c.id}>{c.className}</option>)}
          </select>
        </div>

        {selectedClass && (
          <div className="flex items-center justify-between">
            <span className="text-sm text-slate-500">{tests.length} test{tests.length !== 1 ? 's' : ''} created</span>
            <button onClick={() => setTestModalOpen(true)} className="btn-primary" disabled={students.length === 0}>
              <Plus className="w-4 h-4" /> Create Test
            </button>
          </div>
        )}

        {/* Active mark entry session */}
        {activeTestId && (
          <div className="card border-2 border-brand-200">
            <div className="p-4 bg-brand-50 rounded-t-2xl border-b border-brand-100">
              <h3 className="font-bold text-brand-800">
                Entering marks: {tests.find((t) => t.id === activeTestId)?.title}
              </h3>
              <p className="text-xs text-brand-600 mt-0.5">
                Total: {tests.find((t) => t.id === activeTestId)?.totalMarks} marks · Tap a field to enter
              </p>
            </div>
            <div className="divide-y divide-slate-100">
              {markEntries.map((entry, idx) => (
                <div key={entry.student.id} className="p-3 flex items-center gap-3">
                  <div className="w-6 text-xs text-slate-400 font-medium text-center">{idx + 1}</div>
                  <div className="flex-1 min-w-0">
                    <div className="font-semibold text-slate-800 text-sm truncate">{entry.student.name}</div>
                    <input
                      placeholder="Remarks (optional)"
                      className="text-xs text-slate-400 bg-transparent outline-none w-full mt-0.5"
                      value={entry.remarks}
                      onChange={(e) => {
                        const updated = [...markEntries];
                        updated[idx].remarks = e.target.value;
                        setMarkEntries(updated);
                      }}
                    />
                  </div>
                  <input
                    type="number"
                    min="0"
                    max={tests.find((t) => t.id === activeTestId)?.totalMarks}
                    placeholder="—"
                    className="w-20 text-center border-2 border-slate-200 rounded-xl px-2 py-2 text-lg font-bold text-slate-700 focus:border-brand-400 focus:outline-none"
                    value={entry.obtained}
                    onChange={(e) => {
                      const updated = [...markEntries];
                      updated[idx].obtained = e.target.value;
                      setMarkEntries(updated);
                    }}
                  />
                </div>
              ))}
            </div>
            <div className="p-4 flex gap-3 border-t border-slate-100">
              <button onClick={() => { setActiveTestId(null); setMarkEntries([]); }} className="btn-secondary flex-1">Cancel</button>
              <button onClick={handleSaveMarks} className="btn-primary flex-1" disabled={saving}>
                {saving ? <span className="spinner" style={{ width: 18, height: 18 }} /> : 'Save Marks'}
              </button>
            </div>
          </div>
        )}

        {/* Past tests */}
        {loadingStudents ? (
          <LoadingSpinner text="Loading..." />
        ) : !selectedClass ? null : tests.length === 0 ? (
          <div className="card">
            <EmptyState icon={<FileText className="w-7 h-7" />} title="No tests yet" description="Create a test to start entering marks." />
          </div>
        ) : (
          <div className="space-y-3">
            <h3 className="text-sm font-semibold text-slate-500 uppercase tracking-wider">Past Tests</h3>
            {tests.map((test) => {
              const marks = testMarks.get(test.id) || [];
              const isExpanded = expandedTest === test.id;

              return (
                <div key={test.id} className="card overflow-hidden">
                  <button
                    onClick={async () => {
                      if (!isExpanded) {
                        setExpandedTest(test.id);
                        await loadTestMarks(test.id);
                      } else {
                        setExpandedTest(null);
                      }
                    }}
                    className="w-full p-4 flex items-center gap-3 text-left min-h-0"
                  >
                    <div className="w-10 h-10 bg-orange-100 rounded-xl flex items-center justify-center flex-shrink-0">
                      <FileText className="w-5 h-5 text-orange-500" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="font-semibold text-slate-800">{test.title}</div>
                      <div className="text-xs text-slate-500">{test.subject} · {test.totalMarks} marks · {format(new Date(test.date), 'dd MMM yyyy')}</div>
                    </div>
                    {isExpanded ? <ChevronUp className="w-4 h-4 text-slate-400 flex-shrink-0" /> : <ChevronDown className="w-4 h-4 text-slate-400 flex-shrink-0" />}
                  </button>

                  {isExpanded && (
                    <div className="border-t border-slate-100">
                      {marks.length === 0 ? (
                        <div className="p-4 text-center text-sm text-slate-500">
                          No marks entered yet.{' '}
                          <button onClick={() => {
                            setActiveTestId(test.id);
                            setMarkEntries(students.map((s) => ({ student: s, obtained: '', remarks: '' })));
                          }} className="text-brand-600 font-semibold">Enter marks</button>
                        </div>
                      ) : (
                        <>
                          <div className="divide-y divide-slate-100">
                            {marks.map((mark) => {
                              const student = students.find((s) => s.id === mark.studentId);
                              if (!student) return null;
                              return (
                                <div key={mark.studentId} className="px-4 py-3 flex items-center gap-3">
                                  <div className="flex-1 min-w-0">
                                    <div className="font-medium text-slate-800 text-sm truncate">{student.name}</div>
                                    {mark.remarks && <div className="text-xs text-slate-400">{mark.remarks}</div>}
                                  </div>
                                  <span className={`text-sm font-bold px-2.5 py-1 rounded-lg ${getGradeColor(mark.obtainedMarks, test.totalMarks)}`}>
                                    {mark.obtainedMarks}/{test.totalMarks}
                                  </span>
                                </div>
                              );
                            })}
                          </div>
                          <div className="p-3 border-t border-slate-100">
                            <button
                              onClick={() => handleSendMarkNotifications(test.id)}
                              disabled={sending === test.id}
                              className="w-full flex items-center justify-center gap-2 py-2.5 bg-violet-50 hover:bg-violet-100 text-violet-700 font-semibold text-sm rounded-xl transition-colors"
                            >
                              {sending === test.id ? <span className="spinner" style={{ width: 16, height: 16 }} /> : <Send className="w-4 h-4" />}
                              Send Marks to Parents
                            </button>
                          </div>
                        </>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Create Test Modal */}
      <Modal open={testModalOpen} onClose={() => setTestModalOpen(false)} title="Create New Test">
        <div className="space-y-4">
          <div>
            <label className="label">Test Title *</label>
            <input className="input" placeholder="e.g. Chapter 5 Quiz, Unit Test 1" value={testForm.title} onChange={(e) => setTestForm({ ...testForm, title: e.target.value })} />
          </div>
          <div>
            <label className="label">Subject *</label>
            <input className="input" placeholder="e.g. Mathematics, Physics" value={testForm.subject} onChange={(e) => setTestForm({ ...testForm, subject: e.target.value })} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label">Total Marks *</label>
              <input className="input" type="number" placeholder="100" value={testForm.totalMarks} onChange={(e) => setTestForm({ ...testForm, totalMarks: e.target.value })} />
            </div>
            <div>
              <label className="label">Date</label>
              <input className="input" type="date" value={testForm.date} onChange={(e) => setTestForm({ ...testForm, date: e.target.value })} />
            </div>
          </div>
          <button onClick={handleCreateTest} className="btn-primary w-full" disabled={saving}>
            {saving ? <span className="spinner" style={{ width: 18, height: 18 }} /> : 'Create & Enter Marks'}
          </button>
        </div>
      </Modal>
    </DashboardLayout>
  );
}
