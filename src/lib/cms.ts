import { getAdminAuthToken } from '@/lib/auth/AuthContext';

export async function fetchCmsDoc<T>(key: string, localKey?: string): Promise<T | null> {
  // 1. Fetch authoritative live state from Cloudflare D1 first
  try {
    const res = await fetch(`/api/cms/${encodeURIComponent(key)}`, { cache: 'no-store' });
    if (res.ok) {
      const payload = (await res.json()) as { exists?: boolean; value?: T | null };
      if (payload?.exists && payload.value !== undefined && payload.value !== null) {
        if (localKey && typeof window !== 'undefined') {
          try {
            localStorage.setItem(localKey, JSON.stringify(payload.value));
          } catch {
            // ignore storage quota errors
          }
        }
        return payload.value;
      }
      return null;
    }
  } catch {
    // API unavailable (e.g. local Vite dev without Wrangler Functions); fall back below
  }

  // 2. Fallback to browser cache during pure local dev
  if (localKey && typeof window !== 'undefined') {
    try {
      const raw = localStorage.getItem(localKey);
      if (raw) {
        return JSON.parse(raw) as T;
      }
    } catch {
      // ignore
    }
  }

  return null;
}

export async function saveCmsDoc<T>(
  key: string,
  value: T,
  localKey?: string
): Promise<{ error: string | null }> {
  if (localKey && typeof window !== 'undefined') {
    try {
      localStorage.setItem(localKey, JSON.stringify(value));
    } catch {
      // ignore local storage failures; D1 save is primary
    }
  }

  const token = getAdminAuthToken();
  try {
    const res = await fetch(`/api/cms/${encodeURIComponent(key)}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify({ value }),
    });

    if (res.ok) {
      return { error: null };
    }

    if (res.status === 401) {
      return {
        error: 'Admin session expired or missing. Please log out and sign in again to save to database.',
      };
    }

    if (res.status !== 404 && res.status !== 405) {
      const errBody = (await res.json().catch(() => null)) as { error?: string } | null;
      return { error: errBody?.error || `Database save error (HTTP ${res.status})` };
    }
  } catch {
    // Only reached when /api/cms is absent (e.g. local Vite dev without Wrangler)
  }

  return { error: null };
}
