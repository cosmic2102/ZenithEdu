'use client';
// src/components/layout/Sidebar.tsx

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { signOut } from 'firebase/auth';
import { auth } from '@/lib/firebase';
import { useAuth } from '@/context/AuthContext';
import toast from 'react-hot-toast';
import {
  BookOpen,
  LayoutDashboard,
  Users,
  GraduationCap,
  BookMarked,
  ClipboardList,
  FileText,
  LogOut,
  X,
} from 'lucide-react';

interface NavItem {
  label: string;
  href: string;
  icon: React.ReactNode;
}

const adminNav: NavItem[] = [
  { label: 'Dashboard', href: '/admin', icon: <LayoutDashboard className="w-5 h-5" /> },
  { label: 'Teachers', href: '/admin/teachers', icon: <Users className="w-5 h-5" /> },
  { label: 'Students', href: '/admin/students', icon: <GraduationCap className="w-5 h-5" /> },
  { label: 'Classes', href: '/admin/classes', icon: <BookMarked className="w-5 h-5" /> },
];

const teacherNav: NavItem[] = [
  { label: 'Dashboard', href: '/teacher', icon: <LayoutDashboard className="w-5 h-5" /> },
  { label: 'Attendance', href: '/teacher/attendance', icon: <ClipboardList className="w-5 h-5" /> },
  { label: 'Marks', href: '/teacher/marks', icon: <FileText className="w-5 h-5" /> },
];

interface SidebarProps {
  open: boolean;
  onClose: () => void;
}

export default function Sidebar({ open, onClose }: SidebarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, isAdmin } = useAuth();
  const navItems = isAdmin ? adminNav : teacherNav;

  async function handleLogout() {
    await signOut(auth);
    toast.success('Logged out');
    router.push('/');
  }

  return (
    <>
      {/* Overlay for mobile */}
      {open && (
        <div
          className="fixed inset-0 bg-black/40 z-30 lg:hidden"
          onClick={onClose}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`
          fixed top-0 left-0 h-full w-64 bg-brand-900 text-white z-40 flex flex-col
          transform transition-transform duration-250 ease-in-out
          ${open ? 'translate-x-0' : '-translate-x-full'}
          lg:translate-x-0 lg:static lg:z-auto
        `}
      >
        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b border-brand-700">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 bg-white rounded-xl flex items-center justify-center">
              <BookOpen className="w-5 h-5 text-brand-700" />
            </div>
            <span className="font-bold text-lg tracking-tight">CoachPro</span>
          </div>
          <button
            onClick={onClose}
            className="lg:hidden p-1 rounded-lg hover:bg-brand-700 min-h-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* User info */}
        <div className="px-5 py-4 border-b border-brand-700">
          <div className="text-xs text-brand-300 uppercase tracking-wider font-semibold mb-1">
            {isAdmin ? 'Administrator' : 'Teacher'}
          </div>
          <div className="text-sm text-white font-medium truncate">{user?.email}</div>
        </div>

        {/* Nav */}
        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          {navItems.map((item) => {
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={onClose}
                className={`
                  flex items-center gap-3 px-3 py-2.5 rounded-xl font-medium text-sm
                  transition-colors duration-150
                  ${active
                    ? 'bg-white text-brand-700'
                    : 'text-brand-100 hover:bg-brand-700 hover:text-white'
                  }
                `}
              >
                {item.icon}
                {item.label}
              </Link>
            );
          })}
        </nav>

        {/* Logout */}
        <div className="p-4 border-t border-brand-700">
          <button
            onClick={handleLogout}
            className="flex items-center gap-3 w-full px-3 py-2.5 rounded-xl text-brand-200 hover:bg-brand-700 hover:text-white text-sm font-medium transition-colors duration-150 min-h-0"
          >
            <LogOut className="w-5 h-5" />
            Sign Out
          </button>
        </div>
      </aside>
    </>
  );
}
