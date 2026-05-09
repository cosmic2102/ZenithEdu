// src/types/index.ts
// All shared TypeScript types used across the app.

export type UserRole = 'admin' | 'teacher';

export interface AuthUser {
  uid: string;
  email: string | null;
  role: UserRole;
}

// ─── TEACHER ──────────────────────────────────────────────────────────────────
export interface Teacher {
  id: string;
  name: string;
  email: string;
  teacherId: string;          // Human-readable ID like "T001"
  phone?: string;
  assignedClasses: string[];  // Array of classIds
  createdAt?: unknown;
}

// ─── STUDENT ──────────────────────────────────────────────────────────────────
export interface Student {
  id: string;
  name: string;
  classId: string;
  studentId: string;          // Human-readable ID like "S001"
  parentName: string;
  parentPhone: string;
  parentEmail: string;
  createdAt?: unknown;
}

// ─── CLASS / BATCH ────────────────────────────────────────────────────────────
export interface Class {
  id: string;
  className: string;          // e.g. "Class 10 - Science", "JEE Batch A"
  teacherId: string;
  subject?: string;
  schedule?: string;          // e.g. "Mon, Wed, Fri - 4PM"
  createdAt?: unknown;
}

// ─── ATTENDANCE ───────────────────────────────────────────────────────────────
export type AttendanceStatus = 'Present' | 'Absent';

export interface AttendanceRecord {
  id?: string;
  studentId: string;
  classId: string;
  date: string;               // ISO date string "YYYY-MM-DD"
  status: AttendanceStatus;
  savedAt?: unknown;
}

// ─── TEST ─────────────────────────────────────────────────────────────────────
export interface Test {
  id: string;
  classId: string;
  subject: string;
  totalMarks: number;
  date: string;               // ISO date string "YYYY-MM-DD"
  title: string;              // e.g. "Chapter 5 Quiz", "Unit Test 1"
  teacherId: string;
  createdAt?: unknown;
}

// ─── MARKS ────────────────────────────────────────────────────────────────────
export interface Mark {
  id?: string;
  studentId: string;
  testId: string;
  obtainedMarks: number;
  remarks?: string;
  savedAt?: unknown;
}

// ─── COMBINED FOR UI ──────────────────────────────────────────────────────────
export interface StudentWithAttendance extends Student {
  attendanceStatus?: AttendanceStatus;
}

export interface StudentWithMark extends Student {
  obtainedMarks?: number;
  remarks?: string;
}

export interface AttendanceSummary {
  studentId: string;
  studentName: string;
  totalDays: number;
  presentDays: number;
  percentage: number;
}
