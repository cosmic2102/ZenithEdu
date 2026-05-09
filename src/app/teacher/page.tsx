'use client';
// src/app/teacher/page.tsx — Teacher Dashboard

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import DashboardLayout from '@/components/layout/DashboardLayout';
import { StatCard, LoadingSpinner } from '@/components/ui';
import { getTeacher, getClassesByTeacher, getStudentsByClass, getTestsByClass } from '@/lib/firestore';
import { ClipboardList, GraduationCap, BookMarked, FileText, ChevronRight } from 'lucide-react';
import type { Class, Teacher } from '@/types';
import Link from 'next/link';
import { format } from 'date-fns';

export default function TeacherDashboard() {
  const { user, isTeacher, loading } = useAuth();
  const router = useRouter();
  const [teacher, setTeacher] = useState<Teacher | null>(null);
  const [classes, setClasses] = useState<Class[]>([]);
  const [totalStudents, setTotalStudents] = useState(0);
  const [totalTests, setTotalTests] = useState(0);
  const [fetching, setFetching] = useState(true);

  useEffect(() => {
    if (!loading && (!user || !isTeacher)) router.replace('/');
  }, [user, isTeacher, loading, router]);

  useEffect(() => {
    if (!user || !isTeacher) return;
    async function load() {
      const t = await getTeacher(user!.uid);
      setTeacher(t);
      if (!t) return;

      const cls = await getClassesByTeacher(user!.uid);
      setClasses(cls);

      let students = 0;
      let tests = 0;
      await Promise.all(cls.map(async (c) => {
        const [s, ts] = await Promise.all([getStudentsByClass(c.id), getTestsByClass(c.id)]);
        students += s.length;
        tests += ts.length;
      }));
      setTotalStudents(students);
      setTotalTests(tests);
      setFetching(false);
    }
    load();
  }, [user, isTeacher]);

  if (loading || fetching) return <DashboardLayout title="Dashboard"><LoadingSpinner /></DashboardLayout>;

  const today = format(new Date(), 'EEEE, d MMMM yyyy');

  return (
    <DashboardLayout title="My Dashboard">
      <div className="space-y-6">
        {/* Welcome banner */}
        <div className="bg-gradient-to-r from-brand-700 to-brand-500 rounded-2xl p-6 text-white">
          <p className="text-brand-200 text-sm mb-1">{today}</p>
          <h2 className="text-2xl font-bold">Hello, {teacher?.name?.split(' ')[0] || 'Teacher'} 👋</h2>
          <p className="text-brand-100 text-sm mt-1">ID: {teacher?.teacherId}</p>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
          <StatCard label="My Classes" value={classes.length} icon={<BookMarked className="w-6 h-6" />} color="bg-violet-50 text-violet-600" />
          <StatCard label="Students" value={totalStudents} icon={<GraduationCap className="w-6 h-6" />} color="bg-emerald-50 text-emerald-600" />
          <StatCard label="Tests Created" value={totalTests} icon={<FileText className="w-6 h-6" />} color="bg-orange-50 text-orange-600" />
        </div>

        {/* Quick actions */}
        <div className="grid grid-cols-2 gap-4">
          <Link href="/teacher/attendance" className="card p-5 flex flex-col items-center gap-3 hover:shadow-md transition-shadow active:scale-95">
            <div className="w-14 h-14 bg-brand-50 rounded-2xl flex items-center justify-center">
              <ClipboardList className="w-7 h-7 text-brand-600" />
            </div>
            <div className="text-center">
              <div className="font-bold text-slate-800">Take Attendance</div>
              <div className="text-xs text-slate-500 mt-0.5">Mark today&apos;s attendance</div>
            </div>
          </Link>
          <Link href="/teacher/marks" className="card p-5 flex flex-col items-center gap-3 hover:shadow-md transition-shadow active:scale-95">
            <div className="w-14 h-14 bg-orange-50 rounded-2xl flex items-center justify-center">
              <FileText className="w-7 h-7 text-orange-500" />
            </div>
            <div className="text-center">
              <div className="font-bold text-slate-800">Upload Marks</div>
              <div className="text-xs text-slate-500 mt-0.5">Create test & enter marks</div>
            </div>
          </Link>
        </div>

        {/* My classes list */}
        <div>
          <h3 className="section-title">My Classes</h3>
          {classes.length === 0 ? (
            <div className="card p-6 text-center text-slate-500 text-sm">
              No classes assigned yet. Contact your admin.
            </div>
          ) : (
            <div className="space-y-3">
              {classes.map((c) => (
                <div key={c.id} className="card p-4 flex items-center gap-3">
                  <div className="w-10 h-10 bg-violet-100 rounded-xl flex items-center justify-center flex-shrink-0">
                    <BookMarked className="w-5 h-5 text-violet-600" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="font-semibold text-slate-800 truncate">{c.className}</div>
                    {c.subject && <div className="text-xs text-slate-500">{c.subject}</div>}
                    {c.schedule && <div className="text-xs text-slate-400">{c.schedule}</div>}
                  </div>
                  <ChevronRight className="w-4 h-4 text-slate-400 flex-shrink-0" />
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}
