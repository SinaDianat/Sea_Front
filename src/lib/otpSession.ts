/**
 * OTP Session Persistence
 * ─────────────────────────────────────────────────────────────────────────────
 * Lightweight, non-sensitive persistence for the phone-number OTP login flow.
 *
 * DESIGN PRINCIPLES
 *  - Only temporary OTP *request* metadata is stored. We NEVER store the OTP
 *    code itself, nor any auth tokens. The code is always re-entered by the
 *    user; only the *request* (mobile + expiry) is remembered so the user can
 *    return to the login page and continue the countdown without re-requesting.
 *
 * STORAGE BACKEND
 *  - sessionStorage is used (not localStorage) so that:
 *      * The session survives a full page refresh (sessionStorage is per-tab
 *        and survives reloads).
 *      * It does NOT leak across browser tabs / windows.
 *      * It is automatically cleared when the tab is closed.
 *
 * EXPIRATION
 *  - We always derive the remaining time from the stored `expiresAt` timestamp
 *    (via Date.now()) rather than persisting a "remaining seconds" counter.
 *    This keeps the countdown correct across reloads and navigation, and is
 *    immune to stale manually-decremented values.
 *
 * CONFIGURATION
 *  - OTP window defaults to 60 seconds and can be overridden via the
 *    `VITE_OTP_TTL_SECONDS` environment variable.
 */

const OTP_SESSION_KEY = 'sea_otp_session';

export interface OtpSession {
  mobile: string;
  /** Unix epoch (ms) when the OTP was requested. */
  requestedAt: number;
  /** Unix epoch (ms) when the OTP request expires. */
  expiresAt: number;
  /** TTL in seconds used for this session. */
  ttlSeconds: number;
}

function getDefaultTtlSeconds(): number {
  const raw = import.meta.env.VITE_OTP_TTL_SECONDS;
  if (!raw) return 60;
  const parsed = Number(raw);
  return Number.isFinite(parsed) && parsed > 0 ? Math.floor(parsed) : 60;
}

function getStorage(): Storage | null {
  try {
    if (typeof window === 'undefined') return null;
    return window.sessionStorage;
  } catch {
    // sessionStorage may be unavailable (e.g., privacy mode / sandboxed iframe)
    return null;
  }
}

/**
 * Start a new OTP session for the given mobile number.
 * Returns the created session, or null if storage is unavailable.
 */
export function startOtpSession(mobile: string): OtpSession | null {
  const storage = getStorage();
  if (!storage) return null;

  const ttlSeconds = getDefaultTtlSeconds();
  const now = Date.now();
  const session: OtpSession = {
    mobile,
    requestedAt: now,
    expiresAt: now + ttlSeconds * 1000,
    ttlSeconds,
  };

  try {
    storage.setItem(OTP_SESSION_KEY, JSON.stringify(session));
  } catch {
    return null;
  }
  return session;
}

/**
 * Read the current OTP session (if any). Returns null if none exists or the
 * stored payload is malformed.
 */
export function getOtpSession(): OtpSession | null {
  const storage = getStorage();
  if (!storage) return null;

  let raw: string | null = null;
  try {
    raw = storage.getItem(OTP_SESSION_KEY);
  } catch {
    return null;
  }
  if (!raw) return null;

  try {
    const parsed = JSON.parse(raw) as OtpSession;
    if (
      typeof parsed?.mobile === 'string' &&
      typeof parsed?.expiresAt === 'number' &&
      typeof parsed?.requestedAt === 'number'
    ) {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

/**
 * Returns true if there is a session that is still within its validity window.
 */
export function isOtpSessionActive(): boolean {
  const session = getOtpSession();
  return session !== null && Date.now() < session.expiresAt;
}

/**
 * Remaining time in seconds (floored) for the active session, or 0 if the
 * session is missing/expired. Derived from the stored `expiresAt` timestamp.
 */
export function getOtpRemainingSeconds(): number {
  const session = getOtpSession();
  if (!session) return 0;
  const remainingMs = session.expiresAt - Date.now();
  return Math.max(0, Math.floor(remainingMs / 1000));
}

/**
 * Whether the provided mobile matches the active session's mobile.
 * Used to guard against duplicate OTP requests on mount.
 */
export function isOtpSessionFor(mobile: string): boolean {
  const session = getOtpSession();
  return session !== null && session.mobile === mobile;
}

/** Clear / invalidate any OTP session. */
export function clearOtpSession(): void {
  const storage = getStorage();
  if (!storage) return;
  try {
    storage.removeItem(OTP_SESSION_KEY);
  } catch {
    /* no-op */
  }
}
