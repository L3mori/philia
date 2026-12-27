const LOCK_PREFIX = "philia-send-lock:";
const LOCK_TTL_MS = 90_000;

interface SendLock {
  id: string;
  at: number;
}

function lockKey(id: string): string {
  return `${LOCK_PREFIX}${id}`;
}

export function acquireSendLock(id: string): boolean {
  if (typeof window === "undefined") return false;
  const now = Date.now();
  try {
    const raw = window.localStorage.getItem(lockKey(id));
    if (raw) {
      const parsed = JSON.parse(raw) as SendLock;
      if (parsed.id === id && now - parsed.at < LOCK_TTL_MS) return false;
    }
    window.localStorage.setItem(lockKey(id), JSON.stringify({ id, at: now } satisfies SendLock));
    return true;
  } catch {
    return true;
  }
}

export function releaseSendLock(id: string): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(lockKey(id));
  } catch {
    // Ignore storage failures; the TTL will expire the lock.
  }
}

export function sendLockAge(id: string): number | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(lockKey(id));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as SendLock;
    if (parsed.id !== id) return null;
    return Date.now() - parsed.at;
  } catch {
    return null;
  }
}
