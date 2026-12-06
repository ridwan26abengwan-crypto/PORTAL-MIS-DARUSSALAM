import React, { createContext, useContext, useEffect, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import { auth, db, googleProvider } from './config';
import { BOOTSTRAP_SUPER_ADMIN_EMAIL } from '../data/defaults';
import type { UserProfile } from '../types/models';
import { OperationType, handleFirestoreError } from './errors';

interface AuthContextValue {
  authReady: boolean;
  user: User | null;
  userProfile: UserProfile | null;
  isAdmin: boolean;
  authError: string | null;
  signInWithGoogle: () => Promise<void>;
  logout: () => Promise<void>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue>({
  authReady: false,
  user: null,
  userProfile: null,
  isAdmin: false,
  authError: null,
  signInWithGoogle: async () => {},
  logout: async () => {},
  refreshProfile: async () => {},
});

export function FirebaseProvider({ children }: { children: React.ReactNode }) {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const syncUserRecord = async (firebaseUser: User | null) => {
    if (!firebaseUser) {
      setUserProfile(null);
      setIsAdmin(false);
      return;
    }

    const uid = firebaseUser.uid;
    const email = (firebaseUser.email || '').trim().toLowerCase();
    const isBootstrap = email === BOOTSTRAP_SUPER_ADMIN_EMAIL.toLowerCase() && Boolean(firebaseUser.emailVerified);

    let adminAccess = isBootstrap;
    if (isBootstrap) {
      setIsAdmin(true);
    }

    try {
      const adminSnap = await getDoc(doc(db, 'admins', uid));
      if (adminSnap.exists()) {
        adminAccess = Boolean(firebaseUser.emailVerified);
      } else if (isBootstrap) {
        await setDoc(doc(db, 'admins', uid), {
          uid,
          email: firebaseUser.email || BOOTSTRAP_SUPER_ADMIN_EMAIL,
          role: 'super_admin',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        adminAccess = true;
      }

      const userRef = doc(db, 'users', uid);
      const userSnap = await getDoc(userRef);
      if (userSnap.exists()) {
        const data = userSnap.data() as Omit<UserProfile, 'id'>;
        if (isBootstrap && (data.role !== 'super_admin' || data.status !== 'active')) {
          await setDoc(
            userRef,
            {
              role: 'super_admin',
              status: 'active',
              displayName: firebaseUser.displayName || data.displayName || 'Administrator',
              photoUrl: firebaseUser.photoURL || data.photoUrl || '',
              updatedAt: serverTimestamp(),
            },
            { merge: true },
          );
          setUserProfile({ id: userSnap.id, ...data, role: 'super_admin', status: 'active' });
        } else {
          setUserProfile({ id: userSnap.id, ...data });
        }
      } else if (firebaseUser.emailVerified) {
        const newProfile: Omit<UserProfile, 'id'> = {
          uid,
          email: firebaseUser.email || '',
          displayName: firebaseUser.displayName || 'Administrator',
          photoUrl: firebaseUser.photoURL || '',
          role: isBootstrap ? 'super_admin' : adminAccess ? 'admin' : 'operator',
          status: 'active',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        };
        await setDoc(userRef, newProfile);
        setUserProfile({ id: uid, ...newProfile });
      }

      setIsAdmin(adminAccess);
      setAuthError(null);
    } catch (err) {
      setIsAdmin(isBootstrap);
      console.error('Gagal menyinkronkan profil pengguna:', err);
    }
  };

  useEffect(() => {
    let active = true;
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (!active) return;
      setAuthReady(false);
      await syncUserRecord(firebaseUser);
      if (!active) return;
      setUser(firebaseUser);
      setAuthReady(true);
    });
    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  const signInWithGoogle = async () => {
    setAuthError(null);
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      if (!cred.user.emailVerified) {
        await signOut(auth);
        setAuthError('Email Google Anda belum terverifikasi.');
        return;
      }
      setAuthReady(false);
      await syncUserRecord(cred.user);
      setUser(cred.user);
      setAuthReady(true);
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Gagal masuk dengan akun Google.';
      setAuthError(msg);
      throw error;
    }
  };

  const logout = async () => {
    try {
      await signOut(auth);
      setUser(null);
      setUserProfile(null);
      setIsAdmin(false);
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'auth/signOut');
    }
  };

  const refreshProfile = async () => {
    setAuthReady(false);
    await syncUserRecord(auth.currentUser);
    setAuthReady(true);
  };

  return (
    <AuthContext.Provider
      value={{
        authReady,
        user,
        userProfile,
        isAdmin,
        authError,
        signInWithGoogle,
        logout,
        refreshProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
