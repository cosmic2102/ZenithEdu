'use client';
// src/app/admin/page.tsx — Admin Dashboard

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import DashboardLayout from '@/components/layout/DashboardLayout';
import { StatCard, LoadingSpinner } from '@/components/ui';
import { getAllTeachers, getAllStudents, getAllClasses, getAllTests } from '@/lib/firestore';
import { Users, GraduationCap, BookMarked, FileText, TrendingUp } from 'lucide-react';

export default function AdminDashboard() {
  const { user, isAdmin, loading } = useAuth();
  const router = useRouter();
  const [stats, setStats] = useState({ teachers: 0, students: 0, classes: 0, tests: 0 });
  const [fetching, setFetching] = useState(true);

  useEffect(() => {
    if (!loading && (!user || !isAdmin)) router.replace('/');
  }, [user, isAdmin, loading, router]);

  useEffect(() => {
    if (!isAdmin) return;
    Promise.all([getAllTeachers(), getAllStudents(), getAllClasses(), getAllTests()])
      .then(([teachers, students, classes, tests]) => {
        setStats({ teachers: teachers.length, students: students.length, classes: classes.length, tests: tests.length });
      })
      .finally(() => setFetching(false));
  }, [isAdmin]);

  if (loading || fetching) return (
    <DashboardLayout title="Dashboard">
      <LoadingSpinner />
    </DashboardLayout>
  );

  return (
    <DashboardLayout title="Admin Dashboard">
      <div className="space-y-6">
        {/* Welcome */}
        <div className="bg-gradient-to-r from-brand-700 to-brand-500 rounded-2xl p-6 text-white">
          <div className="flex items-center gap-3 mb-1">
            <TrendingUp className="w-5 h-5 opacity-80" />
            <span className="text-sm font-medium opacity-80">Overview</span>
          </div>
          <h2 className="text-2xl font-bold">Welcome, Admin 👋</h2>
          <p className="text-brand-100 text-sm mt-1">Here&apos;s what&apos;s happening at your institute today.</p>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard label="Teachers" value={stats.teachers} icon={<Users className="w-6 h-6" />} color="bg-blue-50 text-blue-600" />
          <StatCard label="Students" value={stats.students} icon={<GraduationCap className="w-6 h-6" />} color="bg-emerald-50 text-emerald-600" />
          <StatCard label="Classes" value={stats.classes} icon={<BookMarked className="w-6 h-6" />} color="bg-violet-50 text-violet-600" />
          <StatCard label="Tests" value={stats.tests} icon={<FileText className="w-6 h-6" />} color="bg-orange-50 text-orange-600" />
        </div>

        {/* Quick Links */}
        <div className="card p-5">
          <h3 className="section-title">Quick Actions</h3>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {[
              { label: 'Add Teacher', href: '/admin/teachers', color: 'bg-blue-50 text-blue-700 hover:bg-blue-100', icon: <Users className="w-5 h-5" /> },
              { label: 'Add Student', href: '/admin/students', color: 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100', icon: <GraduationCap className="w-5 h-5" /> },
              { label: 'Add Class', href: '/admin/classes', color: 'bg-violet-50 text-violet-700 hover:bg-violet-100', icon: <BookMarked className="w-5 h-5" /> },
              { label: 'View Tests', href: '/admin/classes', color: 'bg-orange-50 text-orange-700 hover:bg-orange-100', icon: <FileText className="w-5 h-5" /> },
            ].map((item) => (
              <a
                key={item.label}
                href={item.href}
                className={`flex flex-col items-center gap-2 p-4 rounded-xl font-semibold text-sm transition-colors ${item.color}`}
              >
                {item.icon}
                {item.label}
              </a>
            ))}
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
