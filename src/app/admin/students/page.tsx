'use client';
// src/app/admin/students/page.tsx

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { getAllStudents, addStudent, deleteStudent, getAllClasses } from '@/lib/firestore';
import { useAuth } from '@/context/AuthContext';
import DashboardLayout from '@/components/layout/DashboardLayout';
import { Modal, LoadingSpinner, ConfirmDialog, EmptyState } from '@/components/ui';
import toast from 'react-hot-toast';
import { Plus, Trash2, GraduationCap, Phone, Mail, Search } from 'lucide-react';
import type { Student, Class } from '@/types';

export default function StudentsPage() {
  const { user, isAdmin, loading } = useAuth();
  const router = useRouter();
  const [students, setStudents] = useState<Student[]>([]);
  const [classes, setClasses] = useState<Class[]>([]);
  const [fetching, setFetching] = useState(true);
  const [search, setSearch] = useState('');
  const [filterClass, setFilterClass] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Student | null>(null);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    name: '', studentId: '', classId: '',
    parentName: '', parentPhone: '', parentEmail: '',
  });

  useEffect(() => {
    if (!loading && (!user || !isAdmin)) router.replace('/');
  }, [user, isAdmin, loading, router]);

  async function load() {
    const [s, c] = await Promise.all([getAllStudents(), getAllClasses()]);
    setStudents(s);
    setClasses(c);
    setFetching(false);
  }

  useEffect(() => { if (isAdmin) load(); }, [isAdmin]);

  const filtered = students.filter((s) => {
    const matchSearch = s.name.toLowerCase().includes(search.toLowerCase()) ||
      s.studentId.toLowerCase().includes(search.toLowerCase());
    const matchClass = !filterClass || s.classId === filterClass;
    return matchSearch && matchClass;
  });

  async function handleAdd() {
    if (!form.name || !form.studentId || !form.classId || !form.parentName || !form.parentPhone) {
      toast.error('Please fill all required fields');
      return;
    }
    setSaving(true);
    try {
      await addStudent(form);
      toast.success('Student added!');
      setModalOpen(false);
      setForm({ name: '', studentId: '', classId: '', parentName: '', parentPhone: '', parentEmail: '' });
      load();
    } catch {
      toast.error('Failed to add student');
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    setSaving(true);
    try {
      await deleteStudent(deleteTarget.id);
      toast.success('Student removed');
      setDeleteTarget(null);
      load();
    } catch {
      toast.error('Failed to delete');
    } finally {
      setSaving(false);
    }
  }

  if (loading || fetching) return <DashboardLayout title="Students"><LoadingSpinner /></DashboardLayout>;

  return (
    <DashboardLayout title="Students">
      <div className="space-y-4">
        {/* Controls */}
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input className="input pl-9" placeholder="Search by name or ID..." value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
          <select className="input sm:w-48" value={filterClass} onChange={(e) => setFilterClass(e.target.value)}>
            <option value="">All Classes</option>
            {classes.map((c) => <option key={c.id} value={c.id}>{c.className}</option>)}
          </select>
          <button onClick={() => setModalOpen(true)} className="btn-primary whitespace-nowrap">
            <Plus className="w-4 h-4" /> Add Student
          </button>
        </div>

        <p className="text-slate-500 text-sm">{filtered.length} student{filtered.length !== 1 ? 's' : ''} found</p>

        {filtered.length === 0 ? (
          <div className="card">
            <EmptyState icon={<GraduationCap className="w-7 h-7" />} title="No students found" description="Add students or adjust your search." />
          </div>
        ) : (
          <div className="space-y-3">
            {filtered.map((s) => {
              const cls = classes.find((c) => c.id === s.classId);
              return (
                <div key={s.id} className="card p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-10 h-10 bg-emerald-100 rounded-xl flex items-center justify-center flex-shrink-0 font-bold text-emerald-700">
                        {s.name.charAt(0).toUpperCase()}
                      </div>
                      <div className="min-w-0">
                        <div className="font-semibold text-slate-800 truncate">{s.name}</div>
                        <div className="text-xs text-slate-500">ID: {s.studentId} · {cls?.className || 'No class'}</div>
                      </div>
                    </div>
                    <button onClick={() => setDeleteTarget(s)} className="p-2 rounded-xl text-red-400 hover:bg-red-50 hover:text-red-600 flex-shrink-0 min-h-0">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                  <div className="mt-3 pt-3 border-t border-slate-100 space-y-1">
                    <div className="text-xs text-slate-500 font-medium">Parent: <span className="text-slate-700">{s.parentName}</span></div>
                    <div className="flex items-center gap-2 text-xs text-slate-500"><Phone className="w-3.5 h-3.5" />{s.parentPhone}</div>
                    {s.parentEmail && <div className="flex items-center gap-2 text-xs text-slate-500"><Mail className="w-3.5 h-3.5" />{s.parentEmail}</div>}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Add Modal */}
      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Add New Student" maxWidth="max-w-lg">
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label">Full Name *</label>
              <input className="input" placeholder="Rahul Kumar" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            </div>
            <div>
              <label className="label">Student ID *</label>
              <input className="input" placeholder="S001" value={form.studentId} onChange={(e) => setForm({ ...form, studentId: e.target.value })} />
            </div>
          </div>
          <div>
            <label className="label">Class / Batch *</label>
            <select className="input" value={form.classId} onChange={(e) => setForm({ ...form, classId: e.target.value })}>
              <option value="">Select class...</option>
              {classes.map((c) => <option key={c.id} value={c.id}>{c.className}</option>)}
            </select>
          </div>
          <div className="border-t border-slate-100 pt-4">
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-3">Parent Details</p>
            <div className="space-y-3">
              <div>
                <label className="label">Parent Name *</label>
                <input className="input" placeholder="Mr. Rakesh Kumar" value={form.parentName} onChange={(e) => setForm({ ...form, parentName: e.target.value })} />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="label">Phone *</label>
                  <input className="input" placeholder="9876543210" value={form.parentPhone} onChange={(e) => setForm({ ...form, parentPhone: e.target.value })} />
                </div>
                <div>
                  <label className="label">Email</label>
                  <input className="input" type="email" placeholder="parent@gmail.com" value={form.parentEmail} onChange={(e) => setForm({ ...form, parentEmail: e.target.value })} />
                </div>
              </div>
            </div>
          </div>
          <button onClick={handleAdd} className="btn-primary w-full" disabled={saving}>
            {saving ? <span className="spinner" style={{ width: 18, height: 18 }} /> : 'Add Student'}
          </button>
        </div>
      </Modal>

      <ConfirmDialog open={!!deleteTarget} title="Remove Student" message={`Remove ${deleteTarget?.name} from the system?`} onConfirm={handleDelete} onCancel={() => setDeleteTarget(null)} loading={saving} />
    </DashboardLayout>
  );
}
