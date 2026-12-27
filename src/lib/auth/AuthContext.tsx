import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { supabase, isSupabaseConfigured } from '@/lib/supabase';
import type { AdminProfile } from '@/types/database';
import type { User, Session } from '@supabase/supabase-js';

interface AuthContextType {
  user: User | null;
  session: Session | null;
  adminProfile: AdminProfile | null;
  isLoading: boolean;
  isAdmin: boolean;
  signIn: (email: string, password: string) => Promise<{ error: string | null }>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | null>(null);

const LOCAL_ADMIN_STORAGE_KEY = 'bb_admin_session_v1';
const PORTAL_ADMIN_EMAIL = 'admin@balabhegade.com';
const PORTAL_ADMIN_PASSWORD_HASH =
  '19e715539d15b80299a06e260982ef26b3ba53615b65a82dfa3610810d48d2bf';

const PORTAL_ADMIN_PROFILE: AdminProfile = {
  id: 'portal-admin',
  user_id: 'portal-admin-user',
  display_name: 'Administrator',
  role: 'super_admin',
  is_active: true,
  created_at: new Date().toISOString(),
  updated_at: new Date().toISOString(),
};

async function sha256Hex(input: string): Promise<string> {
  if (typeof window !== 'undefined' && window.crypto?.subtle) {
    const data = new TextEncoder().encode(input);
    const hashBuffer = await window.crypto.subtle.digest('SHA-256', data);
    return Array.from(new Uint8Array(hashBuffer))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  return '';
}

async function verifyPortalAdminCredentials(email: string, password: string): Promise<boolean> {
  if (email.trim().toLowerCase() !== PORTAL_ADMIN_EMAIL) {
    return false;
  }
  const digest = await sha256Hex(password);
  return digest === PORTAL_ADMIN_PASSWORD_HASH;
}

export function getAdminAuthToken(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    const stored = localStorage.getItem(LOCAL_ADMIN_STORAGE_KEY);
    if (!stored) return null;
    const parsed = JSON.parse(stored) as { token?: string };
    return parsed?.token || null;
  } catch {
    return null;
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [adminProfile, setAdminProfile] = useState<AdminProfile | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    // Restore verified portal admin session across reloads
    if (typeof window !== 'undefined') {
      try {
        const stored = localStorage.getItem(LOCAL_ADMIN_STORAGE_KEY);
        if (stored) {
          const parsed = JSON.parse(stored) as { email?: string; token?: string };
          if (parsed?.email === PORTAL_ADMIN_EMAIL && parsed?.token) {
            setUser({ id: 'portal-admin-user', email: PORTAL_ADMIN_EMAIL } as User);
            setAdminProfile(PORTAL_ADMIN_PROFILE);
            setIsLoading(false);
            return;
          }
          // Clear legacy session objects that lack a server session token
          localStorage.removeItem(LOCAL_ADMIN_STORAGE_KEY);
        }
      } catch {
        // ignore invalid storage payload
      }
    }

    if (!isSupabaseConfigured || !supabase) {
      setIsLoading(false);
      return;
    }

    // Get initial session
    supabase.auth.getSession().then(({ data: { session: s } }) => {
      setSession(s);
      setUser(s?.user ?? null);
      if (s?.user) {
        fetchAdminProfile(s.user.id);
      } else {
        setIsLoading(false);
      }
    }).catch(() => {
      setIsLoading(false);
    });

    // Listen for auth changes
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, s) => {
      if (typeof window !== 'undefined' && localStorage.getItem(LOCAL_ADMIN_STORAGE_KEY)) {
        return;
      }
      setSession(s);
      setUser(s?.user ?? null);
      if (s?.user) {
        fetchAdminProfile(s.user.id);
      } else {
        setAdminProfile(null);
        setIsLoading(false);
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  async function fetchAdminProfile(userId: string) {
    if (!supabase) return;
    try {
      const { data, error } = await supabase
        .from('admin_profiles')
        .select('*')
        .eq('user_id', userId)
        .eq('is_active', true)
        .single();

      if (error || !data) {
        setAdminProfile(null);
      } else {
        setAdminProfile(data as AdminProfile);
      }
    } catch {
      setAdminProfile(null);
    } finally {
      setIsLoading(false);
    }
  }

  async function signIn(email: string, password: string): Promise<{ error: string | null }> {
    const trimmedEmail = email.trim().toLowerCase();

    // 1. Authenticate via Cloudflare Pages Function (/api/admin/login) when available
    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: trimmedEmail, password }),
      });

      if (res.ok) {
        const data = (await res.json()) as { token: string; email: string };
        if (typeof window !== 'undefined') {
          try {
            localStorage.setItem(
              LOCAL_ADMIN_STORAGE_KEY,
              JSON.stringify({
                email: data.email || PORTAL_ADMIN_EMAIL,
                token: data.token,
                signedInAt: new Date().toISOString(),
              })
            );
          } catch {
            // ignore
          }
        }
        setUser({ id: 'portal-admin-user', email: data.email || PORTAL_ADMIN_EMAIL } as User);
        setAdminProfile(PORTAL_ADMIN_PROFILE);
        return { error: null };
      }

      if (res.status === 400 || res.status === 401) {
        const errData = (await res.json().catch(() => null)) as { error?: string } | null;
        return { error: errData?.error || 'Invalid email or password.' };
      }
    } catch {
      // /api/admin/login unavailable (e.g. local vite dev without Wrangler Functions); fall back below
    }

    // 2. Local fallback verification when running Vite without Cloudflare Pages Functions
    const isPortalAdmin = await verifyPortalAdminCredentials(trimmedEmail, password);
    if (isPortalAdmin) {
      if (typeof window !== 'undefined') {
        try {
          localStorage.setItem(
            LOCAL_ADMIN_STORAGE_KEY,
            JSON.stringify({
              email: PORTAL_ADMIN_EMAIL,
              token: 'local-dev-token',
              signedInAt: new Date().toISOString(),
            })
          );
        } catch {
          // ignore
        }
      }
      setUser({ id: 'portal-admin-user', email: PORTAL_ADMIN_EMAIL } as User);
      setAdminProfile(PORTAL_ADMIN_PROFILE);
      return { error: null };
    }

    if (!isSupabaseConfigured || !supabase) {
      return { error: 'Invalid email or password.' };
    }

    try {
      const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
      if (error) {
        return { error: error.message };
      }
      return { error: null };
    } catch {
      return { error: 'Invalid email or password.' };
    }
  }

  async function signOut() {
    const token = getAdminAuthToken();
    if (token && token !== 'local-dev-token') {
      try {
        await fetch('/api/admin/logout', {
          method: 'POST',
          headers: { Authorization: `Bearer ${token}` },
        });
      } catch {
        // ignore network errors on logout
      }
    }
    if (typeof window !== 'undefined') {
      try {
        localStorage.removeItem(LOCAL_ADMIN_STORAGE_KEY);
      } catch {
        // ignore
      }
    }
    if (isSupabaseConfigured && supabase) {
      try {
        await supabase.auth.signOut();
      } catch {
        // ignore network errors when clearing session
      }
    }
    setSession(null);
    setUser(null);
    setAdminProfile(null);
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        session,
        adminProfile,
        isLoading,
        isAdmin: Boolean(adminProfile && adminProfile.is_active),
        signIn,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
