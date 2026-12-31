import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { doc, onSnapshot } from 'firebase/firestore';
import { auth, db, firebaseStatus } from '../firebase';
import { initializeUserProfile, signOutUser } from '../services/authService';
import type { UserProfile, UserRole } from '../types/models';
import { isValidRole } from '../utils/rbac';

interface AuthContextValue {
  authReady: boolean;
  firebaseConfigured: boolean;
  user: User | null;
  profile: UserProfile | null;
  role: UserRole;
  profileError: string | null;
  refreshProfile: () => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [profileError, setProfileError] = useState<string | null>(null);

  useEffect(() => {
    if (!auth) {
      setAuthReady(true);
      return;
    }

    const unsubscribeAuth = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      setProfileError(null);
      if (!firebaseUser) {
        setProfile(null);
        setAuthReady(true);
      }
    });

    return () => unsubscribeAuth();
  }, []);

  useEffect(() => {
    if (!user || !db) {
      return;
    }

    let cancelled = false;
    const userRef = doc(db, 'users', user.uid);

    const unsubscribeProfile = onSnapshot(
      userRef,
      async (snapshot) => {
        if (cancelled) return;
        if (snapshot.exists()) {
          setProfile(snapshot.data() as UserProfile);
          setProfileError(null);
          setAuthReady(true);
        } else {
          try {
            const created = await initializeUserProfile(user);
            if (!cancelled) {
              setProfile(created);
              setAuthReady(true);
            }
          } catch (err) {
            if (!cancelled) {
              setProfileError(
                err instanceof Error
                  ? 'Could not initialize your profile record in Firestore. Check security rules or email verification.'
                  : 'Unable to load profile.'
              );
              setAuthReady(true);
            }
          }
        }
      },
      () => {
        if (!cancelled) {
          setProfileError(
            'Unable to sync your profile from Firestore. Ensure Firestore security rules are deployed.'
          );
          setAuthReady(true);
        }
      }
    );

    return () => {
      cancelled = true;
      unsubscribeProfile();
    };
  }, [user]);

  const refreshProfile = useCallback(async () => {
    if (!user) return;
    const ensured = await initializeUserProfile(user);
    setProfile(ensured);
  }, [user]);

  const logout = useCallback(async () => {
    await signOutUser();
    setProfile(null);
    setUser(null);
  }, []);

  const role: UserRole =
    profile?.role && isValidRole(profile.role) ? profile.role : 'student';

  const value = useMemo<AuthContextValue>(
    () => ({
      authReady,
      firebaseConfigured: firebaseStatus.configured,
      user,
      profile,
      role,
      profileError,
      refreshProfile,
      logout,
    }),
    [authReady, user, profile, role, profileError, refreshProfile, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return ctx;
}
