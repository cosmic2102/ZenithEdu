'use client';
// src/app/admin/classes/page.tsx

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { getAllClasses, addClass, deleteClass, updateClass, getAllTeachers, getStudentsByClass } from '@/lib/firestore';
import { updateTeacher } from '@/lib/firestore';
import { useAuth } from '@/context/AuthContext';
import DashboardLayout from '@/components/layout/DashboardLayout';
import { Modal, LoadingSpinner, ConfirmDialog, EmptyState } from '@/components/ui';
import toast from 'react-hot-toast';
import { Plus, Trash2, BookMarked, Users } from 'lucide-react';
import type { Class, Teacher } from '@/types';

export default function ClassesPage() {
  const { user, isAdmin, loading } = useAuth();
  const router = useRouter();
  const [classes, setClasses] = useState<Class[]>([]);
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [studentCounts, setStudentCounts] = useState<Record<string, number>>({});
  const [fetching, setFetching] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Class | null>(null);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({ className: '', teacherId: '', subject: '', schedule: '' });

  useEffect(() => {
    if (!loading && (!user || !isAdmin)) router.replace('/');
  }, [user, isAdmin, loading, router]);

  async function load() {
    const [c, t] = await Promise.all([getAllClasses(), getAllTeachers()]);
    setClasses(c);
    setTeachers(t);

    // Fetch student counts per class
    const counts: Record<string, number> = {};
    await Promise.all(c.map(async (cls) => {
      const students = await getStudentsByClass(cls.id);
      counts[cls.id] = students.length;
    }));
    setStudentCounts(counts);
    setFetching(false);
  }

  useEffect(() => { if (isAdmin) load(); }, [isAdmin]);

  async function handleAdd() {
    if (!form.className || !form.teacherId) {
      toast.error('Class name and teacher are required');
      return;
    }
    setSaving(true);
    try {
      const classId = await addClass({
        className: form.className,
        teacherId: form.teacherId,
        subject: form.subject,
        schedule: form.schedule,
      });

      // Also update teacher's assignedClasses
      const teacher = teachers.find((t) => t.id === form.teacherId);
      if (teacher) {
        const updatedClasses = [...new Set([...teacher.assignedClasses, classId])];
        await updateTeacher(teacher.id, { assignedClasses: updatedClasses });
      }

      toast.success('Class created!');
      setModalOpen(false);
      setForm({ className: '', teacherId: '', subject: '', schedule: '' });
      load();
    } catch {
      toast.error('Failed to create class');
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    setSaving(true);
    try {
      // Remove from teacher's assignedClasses
      const teacher = teachers.find((t) => t.id === deleteTarget.teacherId);
      if (teacher) {
        await updateTeacher(teacher.id, {
          assignedClasses: teacher.assignedClasses.filter((id) => id !== deleteTarget.id),
        });
      }
      await deleteClass(deleteTarget.id);
      toast.success('Class deleted');
      setDeleteTarget(null);
      load();
    } catch {
      toast.error('Failed to delete class');
    } finally {
      setSaving(false);
    }
  }

  async function handleReassign(classId: string, newTeacherId: string) {
    const cls = classes.find((c) => c.id === classId);
    if (!cls) return;

    // Remove from old teacher
    const oldTeacher = teachers.find((t) => t.id === cls.teacherId);
    if (oldTeacher) {
      await updateTeacher(oldTeacher.id, {
        assignedClasses: oldTeacher.assignedClasses.filter((id) => id !== classId),
      });
    }

    // Add to new teacher
    const newTeacher = teachers.find((t) => t.id === newTeacherId);
    if (newTeacher) {
      await updateTeacher(newTeacher.id, {
        assignedClasses: [...new Set([...newTeacher.assignedClasses, classId])],
      });
    }

    await updateClass(classId, { teacherId: newTeacherId });
    toast.success('Teacher reassigned');
    load();
  }

  if (loading || fetching) return <DashboardLayout title="Classes"><LoadingSpinner /></DashboardLayout>;

  return (
    <DashboardLayout title="Classes / Batches">
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <p className="text-slate-500 text-sm">{classes.length} class{classes.length !== 1 ? 'es' : ''}</p>
          <button onClick={() => setModalOpen(true)} className="btn-primary">
            <Plus className="w-4 h-4" /> Add Class
          </button>
        </div>

        {classes.length === 0 ? (
          <div className="card">
            <EmptyState icon={<BookMarked className="w-7 h-7" />} title="No classes yet" description="Create your first class or batch." action={<button onClick={() => setModalOpen(true)} className="btn-primary">Add Class</button>} />
          </div>
        ) : (
          <div className="space-y-3">
            {classes.map((cls) => {
              const teacher = teachers.find((t) => t.id === cls.teacherId);
              return (
                <div key={cls.id} className="card p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-10 h-10 bg-violet-100 rounded-xl flex items-center justify-center flex-shrink-0">
                        <BookMarked className="w-5 h-5 text-violet-600" />
                      </div>
                      <div className="min-w-0">
                        <div className="font-semibold text-slate-800">{cls.className}</div>
                        {cls.subject && <div className="text-xs text-slate-500">{cls.subject}</div>}
                        {cls.schedule && <div className="text-xs text-slate-400">{cls.schedule}</div>}
                      </div>
                    </div>
                    <button onClick={() => setDeleteTarget(cls)} className="p-2 rounded-xl text-red-400 hover:bg-red-50 hover:text-red-600 flex-shrink-0 min-h-0">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="mt-3 pt-3 border-t border-slate-100 flex items-center gap-4 flex-wrap">
                    <div className="flex items-center gap-1.5 text-xs text-slate-500">
                      <Users className="w-3.5 h-3.5" />
                      <span className="font-medium text-slate-700">{studentCounts[cls.id] || 0}</span> students
                    </div>

                    <div className="flex items-center gap-2 flex-1 min-w-0">
                      <span className="text-xs text-slate-500 whitespace-nowrap">Teacher:</span>
                      <select
                        className="input py-1 text-xs flex-1"
                        value={cls.teacherId}
                        onChange={(e) => handleReassign(cls.id, e.target.value)}
                      >
                        {teachers.map((t) => (
                          <option key={t.id} value={t.id}>{t.name}</option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {!teacher && (
                    <div className="mt-2 text-xs text-amber-600 bg-amber-50 rounded-lg px-3 py-1.5">
                      ⚠️ No teacher assigned
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Add Modal */}
      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Create New Class">
        <div className="space-y-4">
          <div>
            <label className="label">Class / Batch Name *</label>
            <input className="input" placeholder="e.g. JEE Batch A, Class 10 Science" value={form.className} onChange={(e) => setForm({ ...form, className: e.target.value })} />
          </div>
          <div>
            <label className="label">Assign Teacher *</label>
            <select className="input" value={form.teacherId} onChange={(e) => setForm({ ...form, teacherId: e.target.value })}>
              <option value="">Select teacher...</option>
              {teachers.map((t) => <option key={t.id} value={t.id}>{t.name} ({t.teacherId})</option>)}
            </select>
          </div>
          <div>
            <label className="label">Subject (optional)</label>
            <input className="input" placeholder="e.g. Mathematics, Physics" value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} />
          </div>
          <div>
            <label className="label">Schedule (optional)</label>
            <input className="input" placeholder="e.g. Mon, Wed, Fri — 4:00 PM" value={form.schedule} onChange={(e) => setForm({ ...form, schedule: e.target.value })} />
          </div>
          <button onClick={handleAdd} className="btn-primary w-full" disabled={saving}>
            {saving ? <span className="spinner" style={{ width: 18, height: 18 }} /> : 'Create Class'}
          </button>
        </div>
      </Modal>

      <ConfirmDialog open={!!deleteTarget} title="Delete Class" message={`Delete "${deleteTarget?.className}"? Students won't be deleted but will lose their class assignment.`} onConfirm={handleDelete} onCancel={() => setDeleteTarget(null)} loading={saving} />
    </DashboardLayout>
  );
}
