'use client';
// src/components/layout/Navbar.tsx

import { Menu } from 'lucide-react';

interface NavbarProps {
  title: string;
  onMenuClick: () => void;
}

export default function Navbar({ title, onMenuClick }: NavbarProps) {
  return (
    <header className="bg-white border-b border-slate-200 px-4 py-3 flex items-center gap-3 sticky top-0 z-20">
      <button
        onClick={onMenuClick}
        className="lg:hidden p-2 rounded-xl hover:bg-slate-100 text-slate-600 min-h-0"
        aria-label="Open menu"
      >
        <Menu className="w-6 h-6" />
      </button>
      <h1 className="text-lg font-bold text-slate-800 flex-1">{title}</h1>
    </header>
  );
}
