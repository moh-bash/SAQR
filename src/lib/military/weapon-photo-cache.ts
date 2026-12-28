import {useEffect, useState} from 'react';

const CACHE_KEY = 'saqr:weapon-photos:v1';
const CACHE_TTL_MS = 7 * 24 * 60 * 60 * 1000;

interface CachedEntry {
  url: string | null;
  ts: number;
}

const memoryCache = new Map<string, CachedEntry>();
const inflight = new Map<string, Promise<string | null>>();
let hydrated = false;

function hydrateCache(): void {
  if (hydrated) return;
  hydrated = true;
  try {
    if (typeof localStorage === 'undefined') return;
    const raw = localStorage.getItem(CACHE_KEY);
    if (!raw) return;
    const parsed = JSON.parse(raw) as Record<string, CachedEntry>;
    const now = Date.now();
    for (const [k, v] of Object.entries(parsed)) {
      if (v && typeof v.ts === 'number' && now - v.ts < CACHE_TTL_MS) {
        memoryCache.set(k, v);
      }
    }
  } catch {
    // Ignore storage errors
  }
}

function persistCache(): void {
  try {
    if (typeof localStorage === 'undefined') return;
    const obj: Record<string, CachedEntry> = {};
    for (const [k, v] of memoryCache.entries()) {
      obj[k] = v;
    }
    localStorage.setItem(CACHE_KEY, JSON.stringify(obj));
  } catch {
    // Ignore storage quota errors
  }
}

/**
 * Fetches and caches a verified real-world photograph from the English Wikipedia
 * REST summary API (powered by Wikimedia Commons, CORS-open, no API key).
 */
export function fetchWeaponPhotoUrl(wikipediaTitle: string | null): Promise<string | null> {
  if (!wikipediaTitle) return Promise.resolve(null);
  hydrateCache();

  const cached = memoryCache.get(wikipediaTitle);
  if (cached && Date.now() - cached.ts < CACHE_TTL_MS) {
    return Promise.resolve(cached.url);
  }

  const existing = inflight.get(wikipediaTitle);
  if (existing) return existing;

  const promise = fetch(
    `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(wikipediaTitle)}`,
    {mode: 'cors'},
  )
    .then((res) => (res.ok ? res.json() : null))
    .then((json: {thumbnail?: {source?: string}} | null) => {
      const src = json?.thumbnail?.source;
      const valid = typeof src === 'string' && /^https:\/\//.test(src) ? src : null;
      memoryCache.set(wikipediaTitle, {url: valid, ts: Date.now()});
      persistCache();
      return valid;
    })
    .catch(() => null)
    .finally(() => {
      inflight.delete(wikipediaTitle);
    });

  inflight.set(wikipediaTitle, promise);
  return promise;
}

/**
 * React hook returning the cached real Wikimedia photo URL for a weapon system.
 */
export function useWeaponPhoto(wikipediaTitle: string | null): {
  url: string | null;
  loading: boolean;
} {
  const [state, setState] = useState<{url: string | null; loading: boolean}>(() => {
    if (!wikipediaTitle) return {url: null, loading: false};
    hydrateCache();
    const cached = memoryCache.get(wikipediaTitle);
    if (cached && Date.now() - cached.ts < CACHE_TTL_MS) {
      return {url: cached.url, loading: false};
    }
    return {url: null, loading: true};
  });

  useEffect(() => {
    if (!wikipediaTitle) {
      setState({url: null, loading: false});
      return;
    }
    let cancelled = false;
    hydrateCache();
    const cached = memoryCache.get(wikipediaTitle);
    if (cached && Date.now() - cached.ts < CACHE_TTL_MS) {
      setState({url: cached.url, loading: false});
      return;
    }

    setState({url: null, loading: true});
    void fetchWeaponPhotoUrl(wikipediaTitle).then((url) => {
      if (!cancelled) {
        setState({url, loading: false});
      }
    });

    return () => {
      cancelled = true;
    };
  }, [wikipediaTitle]);

  return state;
}
