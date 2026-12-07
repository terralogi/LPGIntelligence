import { DEMO_STORAGE_PREFIX } from '@/lib/app-mode';

/** Browser-only helpers. Demo keys are versioned and never share live keys. */
export function readDemoValue<T>(key: string): T | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(`${DEMO_STORAGE_PREFIX}${key}`);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

export function writeDemoValue(key: string, value: unknown): void {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(`${DEMO_STORAGE_PREFIX}${key}`, JSON.stringify(value));
}

export function clearDemoStorage(): void {
  if (typeof window === 'undefined') return;
  for (const store of [window.localStorage, window.sessionStorage]) {
    const keys: string[] = [];
    for (let index = 0; index < store.length; index += 1) {
      const key = store.key(index);
      if (key?.startsWith(DEMO_STORAGE_PREFIX)) keys.push(key);
    }
    keys.forEach((key) => store.removeItem(key));
  }
}
