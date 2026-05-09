'use client';
// src/context/AuthContext.tsx
// Provides authentication state to the entire app.

import React, { createContext, useContext, useEffect, useState } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import { auth } from '@/lib/firebase';
import { getTeacher } from '@/lib/firestore';
import type { AuthUser, UserRole } from '@/types';

// Admin UIDs — add your admin Firebase UID here after you create the admin account.
// Alternatively store role in Firestore under a "users" collection.
const ADMIN_EMAILS = ['neelayjain307@gmail.com']; // 🔴 Replace with actual admin email

interface AuthContextType {
  user: AuthUser | null;
  loading: boolean;
  isAdmin: boolean;
  isTeacher: boolean;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  loading: true,
  isAdmin: false,
  isTeacher: false,
});

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser: User | null) => {
      if (firebaseUser) {
        // Determine role: check if email is in admin list OR check Firestore teacher doc
        let role: UserRole = 'teacher';
        if (firebaseUser.email && ADMIN_EMAILS.includes(firebaseUser.email)) {
          role = 'admin';
        } else {
          // Verify they are a registered teacher
          const teacher = await getTeacher(firebaseUser.uid).catch(() => null);
          if (!teacher) {
            // Not a teacher OR admin — sign them out
            await auth.signOut();
            setUser(null);
            setLoading(false);
            return;
          }
        }

        setUser({
          uid: firebaseUser.uid,
          email: firebaseUser.email,
          role,
        });
      } else {
        setUser(null);
      }
      setLoading(false);
    });

    return unsubscribe;
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isAdmin: user?.role === 'admin',
        isTeacher: user?.role === 'teacher',
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
