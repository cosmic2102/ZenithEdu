'use client';
// src/app/admin/teachers/page.tsx

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { createUserWithEmailAndPassword } from 'firebase/auth';
import { auth } from '@/lib/firebase';
import { getAllTeachers, addTeacher, deleteTeacher, getAllClasses } from '@/lib/firestore';
import { useAuth } from '@/context/AuthContext';
import DashboardLayout from '@/components/layout/DashboardLayout';
import { Modal, LoadingSpinner, ConfirmDialog, EmptyState } from '@/components/ui';
import toast from 'react-hot-toast';
import { Plus, Trash2, Users, Phone, Mail } from 'lucide-react';
import type { Teacher, Class } from '@/types';

export default function TeachersPage() {
  const { user, isAdmin, loading } = useAuth();
  const router = useRouter();
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [classes, setClasses] = useState<Class[]>([]);
  const [fetching, setFetching] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Teacher | null>(null);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({ name: '', email: '', password: '', teacherId: '', phone: '' });

  useEffect(() => {
    if (!loading && (!user || !isAdmin)) router.replace('/');
  }, [user, isAdmin, loading, router]);

  async function load() {
    const [t, c] = await Promise.all([getAllTeachers(), getAllClasses()]);
    setTeachers(t);
    setClasses(c);
    setFetching(false);
  }

  useEffect(() => { if (isAdmin) load(); }, [isAdmin]);

  function getClassNames(assignedClasses: string[]) {
    return assignedClasses
      .map((cid) => classes.find((c) => c.id === cid)?.className || cid)
      .join(', ') || 'None';
  }

  async function handleAdd() {
    if (!form.name || !form.email || !form.password || !form.teacherId) {
      toast.error('Please fill all required fields');
      return;
    }
    setSaving(true);
    try {
      // Create Firebase Auth account for teacher
      const cred = await createUserWithEmailAndPassword(auth, form.email, form.password);
      await addTeacher(cred.user.uid, {
        name: form.name,
        email: form.email,
        teacherId: form.teacherId,
        phone: form.phone,
        assignedClasses: [],
      });
      toast.success('Teacher added successfully!');
      setModalOpen(false);
      setForm({ name: '', email: '', password: '', teacherId: '', phone: '' });
      load();
    } catch (err: unknown) {
      const e = err as { code?: string };
      if (e.code === 'auth/email-already-in-use') toast.error('Email already in use');
      else toast.error('Failed to add teacher');
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    setSaving(true);
    try {
      await deleteTeacher(deleteTarget.id);
      toast.success('Teacher removed');
      setDeleteTarget(null);
      load();
    } catch {
      toast.error('Failed to delete teacher');
    } finally {
      setSaving(false);
    }
  }

  if (loading || fetching) return <DashboardLayout title="Teachers"><LoadingSpinner /></DashboardLayout>;

  return (
    <DashboardLayout title="Teachers">
      <div className="space-y-4">
        {/* Header */}
        <div className="flex items-center justify-between">
          <p className="text-slate-500 text-sm">{teachers.length} teacher{teachers.length !== 1 ? 's' : ''} registered</p>
          <button onClick={() => setModalOpen(true)} className="btn-primary">
            <Plus className="w-4 h-4" /> Add Teacher
          </button>
        </div>

        {/* List */}
        {teachers.length === 0 ? (
          <div className="card">
            <EmptyState icon={<Users className="w-7 h-7" />} title="No teachers yet" description="Add your first teacher to get started." action={<button onClick={() => setModalOpen(true)} className="btn-primary">Add Teacher</button>} />
          </div>
        ) : (
          <div className="space-y-3">
            {teachers.map((t) => (
              <div key={t.id} className="card p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 bg-brand-100 rounded-xl flex items-center justify-center flex-shrink-0 font-bold text-brand-700">
                      {t.name.charAt(0).toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <div className="font-semibold text-slate-800 truncate">{t.name}</div>
                      <div className="text-xs text-slate-500">ID: {t.teacherId}</div>
                    </div>
                  </div>
                  <button
                    onClick={() => setDeleteTarget(t)}
                    className="p-2 rounded-xl text-red-400 hover:bg-red-50 hover:text-red-600 flex-shrink-0 min-h-0"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
                <div className="mt-3 pt-3 border-t border-slate-100 space-y-1">
                  <div className="flex items-center gap-2 text-xs text-slate-500">
                    <Mail className="w-3.5 h-3.5" /> {t.email}
                  </div>
                  {t.phone && <div className="flex items-center gap-2 text-xs text-slate-500"><Phone className="w-3.5 h-3.5" /> {t.phone}</div>}
                  <div className="text-xs text-slate-500">Classes: <span className="text-slate-700 font-medium">{getClassNames(t.assignedClasses)}</span></div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Add Modal */}
      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Add New Teacher">
        <div className="space-y-4">
          <div>
            <label className="label">Full Name *</label>
            <input className="input" placeholder="e.g. Priya Sharma" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          </div>
          <div>
            <label className="label">Teacher ID *</label>
            <input className="input" placeholder="e.g. T001" value={form.teacherId} onChange={(e) => setForm({ ...form, teacherId: e.target.value })} />
          </div>
          <div>
            <label className="label">Email Address *</label>
            <input className="input" type="email" placeholder="teacher@school.com" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          </div>
          <div>
            <label className="label">Password *</label>
            <input className="input" type="password" placeholder="Min 6 characters" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
          </div>
          <div>
            <label className="label">Phone (optional)</label>
            <input className="input" placeholder="9876543210" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
          </div>
          <button onClick={handleAdd} className="btn-primary w-full" disabled={saving}>
            {saving ? <span className="spinner" style={{ width: 18, height: 18 }} /> : 'Add Teacher'}
          </button>
        </div>
      </Modal>

      <ConfirmDialog
        open={!!deleteTarget}
        title="Remove Teacher"
        message={`Are you sure you want to remove ${deleteTarget?.name}? This won't delete their Firebase Auth account.`}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
        loading={saving}
      />
    </DashboardLayout>
  );
}
