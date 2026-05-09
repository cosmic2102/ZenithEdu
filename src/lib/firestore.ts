// src/lib/firestore.ts
// All Firestore read/write functions for the app.

import {
  collection,
  doc,
  addDoc,
  setDoc,
  getDoc,
  getDocs,
  query,
  where,
  orderBy,
  updateDoc,
  deleteDoc,
  serverTimestamp,
  Timestamp,
} from 'firebase/firestore';
import { db } from './firebase';
import type {
  Teacher,
  Student,
  Class,
  AttendanceRecord,
  Test,
  Mark,
} from '@/types';

// ─── TEACHERS ────────────────────────────────────────────────────────────────

export async function getTeacher(uid: string): Promise<Teacher | null> {
  const snap = await getDoc(doc(db, 'teachers', uid));
  return snap.exists() ? ({ id: snap.id, ...snap.data() } as Teacher) : null;
}

export async function getAllTeachers(): Promise<Teacher[]> {
  const snap = await getDocs(collection(db, 'teachers'));
  return snap.docs.map((d) => ({ id: d.id, ...d.data() } as Teacher));
}

export async function addTeacher(uid: string, data: Omit<Teacher, 'id'>): Promise<void> {
  await setDoc(doc(db, 'teachers', uid), { ...data, createdAt: serverTimestamp() });
}

export async function updateTeacher(uid: string, data: Partial<Teacher>): Promise<void> {
  await updateDoc(doc(db, 'teachers', uid), data);
}

export async function deleteTeacher(uid: string): Promise<void> {
  await deleteDoc(doc(db, 'teachers', uid));
}

// ─── STUDENTS ─────────────────────────────────────────────────────────────────

export async function getAllStudents(): Promise<Student[]> {
  const snap = await getDocs(collection(db, 'students'));
  return snap.docs.map((d) => ({ id: d.id, ...d.data() } as Student));
}

export async function getStudentsByClass(classId: string): Promise<Student[]> {
  const q = query(collection(db, 'students'), where('classId', '==', classId));
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...d.data() } as Student));
}

export async function addStudent(data: Omit<Student, 'id'>): Promise<string> {
  const ref = await addDoc(collection(db, 'students'), { ...data, createdAt: serverTimestamp() });
  return ref.id;
}

export async function updateStudent(id: string, data: Partial<Student>): Promise<void> {
  await updateDoc(doc(db, 'students', id), data);
}

export async function deleteStudent(id: string): Promise<void> {
  await deleteDoc(doc(db, 'students', id));
}

// ─── CLASSES ──────────────────────────────────────────────────────────────────

export async function getAllClasses(): Promise<Class[]> {
  const snap = await getDocs(collection(db, 'classes'));
  return snap.docs.map((d) => ({ id: d.id, ...d.data() } as Class));
}

export async function getClassesByTeacher(teacherId: string): Promise<Class[]> {
  const q = query(collection(db, 'classes'), where('teacherId', '==', teacherId));
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...d.data() } as Class));
}

export async function addClass(data: Omit<Class, 'id'>): Promise<string> {
  const ref = await addDoc(collection(db, 'classes'), { ...data, createdAt: serverTimestamp() });
  return ref.id;
}

export async function updateClass(id: string, data: Partial<Class>): Promise<void> {
  await updateDoc(doc(db, 'classes', id), data);
}

export async function deleteClass(id: string): Promise<void> {
  await deleteDoc(doc(db, 'classes', id));
}

// ─── ATTENDANCE ───────────────────────────────────────────────────────────────

export async function saveAttendance(records: Omit<AttendanceRecord, 'id'>[]): Promise<void> {
  // Save each attendance record; use studentId+date as key to avoid duplicates
  const promises = records.map((record) => {
    const key = `${record.studentId}_${record.date}`;
    return setDoc(doc(db, 'attendance', key), { ...record, savedAt: serverTimestamp() });
  });
  await Promise.all(promises);
}

export async function getAttendanceByClass(classId: string, date: string): Promise<AttendanceRecord[]> {
  const q = query(
    collection(db, 'attendance'),
    where('classId', '==', classId),
    where('date', '==', date)
  );
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...d.data() } as AttendanceRecord));
}

export async function getAttendanceByStudent(studentId: string): Promise<AttendanceRecord[]> {
  const q = query(
    collection(db, 'attendance'),
    where('studentId', '==', studentId),
    orderBy('date', 'desc')
  );
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...d.data() } as AttendanceRecord));
}

export async function getAttendanceByClassRange(classId: string, startDate: string, endDate: string): Promise<AttendanceRecord[]> {
  const q = query(
    collection(db, 'attendance'),
    where('classId', '==', classId),
    where('date', '>=', startDate),
    where('date', '<=', endDate)
  );
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...d.data() } as AttendanceRecord));
}

// ─── TESTS ────────────────────────────────────────────────────────────────────

export async function addTest(data: Omit<Test, 'id'>): Promise<string> {
  const ref = await addDoc(collection(db, 'tests'), { ...data, createdAt: serverTimestamp() });
  return ref.id;
}

export async function getTestsByClass(classId: string): Promise<Test[]> {
  const q = query(collection(db, 'tests'), where('classId', '==', classId), orderBy('date', 'desc'));
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...d.data() } as Test));
}

export async function getAllTests(): Promise<Test[]> {
  const snap = await getDocs(collection(db, 'tests'));
  return snap.docs.map((d) => ({ id: d.id, ...d.data() } as Test));
}

// ─── MARKS ────────────────────────────────────────────────────────────────────

export async function saveMarks(testId: string, marksData: Omit<Mark, 'id'>[]): Promise<void> {
  const promises = marksData.map((mark) => {
    const key = `${mark.studentId}_${testId}`;
    return setDoc(doc(db, 'marks', key), { ...mark, savedAt: serverTimestamp() });
  });
  await Promise.all(promises);
}

export async function getMarksByTest(testId: string): Promise<Mark[]> {
  const q = query(collection(db, 'marks'), where('testId', '==', testId));
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...d.data() } as Mark));
}

export async function getMarksByStudent(studentId: string): Promise<Mark[]> {
  const q = query(collection(db, 'marks'), where('studentId', '==', studentId));
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...d.data() } as Mark));
}
