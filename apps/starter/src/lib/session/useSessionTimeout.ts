import { useState, useEffect, useCallback, useRef } from 'react';

export type SessionTimeoutConfig = {
  idleTimeoutMinutes: number;
  warningBeforeLogoutSeconds: number;
};

const activityEvents = [
  'mousedown',
  'keydown',
  'scroll',
  'touchstart',
] as const;

export type SessionTimeoutResult = {
  showWarning: boolean;
  secondsLeft: number;
  extendSession: () => void;
  logout: () => void;
};

export function useSessionTimeout(
  config: Partial<SessionTimeoutConfig> | null | undefined,
  onLogout: () => void,
  isActive: boolean
): SessionTimeoutResult {
  const idleMs = (config?.idleTimeoutMinutes ?? 15) * 60_000;
  const warningMs = (config?.warningBeforeLogoutSeconds ?? 60) * 1000;
  const [showWarning, setShowWarning] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(warningMs / 1000);
  const warningAtRef = useRef<number | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const checkRef = useRef<(() => void) | null>(null);

  const clearTimer = useCallback(() => {
    if (timer.current !== null) clearTimeout(timer.current);
    timer.current = null;
  }, []);

  const logout = useCallback(() => {
    if (warningAtRef.current === null) return;
    warningAtRef.current = null;
    clearTimer();
    setShowWarning(false);
    onLogout();
  }, [clearTimer, onLogout]);

  const extendSession = useCallback(() => {
    const warningAt = warningAtRef.current;
    if (warningAt === null) return;
    const now = Date.now();
    if (now >= warningAt + warningMs) {
      logout();
      return;
    }
    warningAtRef.current = now + idleMs;
    checkRef.current?.();
  }, [idleMs, warningMs, logout]);

  useEffect(() => {
    if (!isActive) return;
    warningAtRef.current = Date.now() + idleMs;

    function check() {
      clearTimer();
      const warningAt = warningAtRef.current;
      if (warningAt === null) return;
      const untilWarning = warningAt - Date.now();
      if (untilWarning > 0) {
        setShowWarning(false);
        timer.current = setTimeout(check, untilWarning);
        return;
      }
      const untilLogout = untilWarning + warningMs;
      if (untilLogout <= 0) {
        logout();
        return;
      }
      setShowWarning(true);
      setSecondsLeft(Math.ceil(untilLogout / 1000));
      timer.current = setTimeout(check, Math.min(1000, untilLogout));
    }

    function onActivity() {
      const now = Date.now();
      const warningAt = warningAtRef.current;
      if (warningAt !== null && now < warningAt) {
        warningAtRef.current = now + idleMs;
      }
      check();
    }

    checkRef.current = check;
    activityEvents.forEach((event) =>
      window.addEventListener(event, onActivity, { passive: true })
    );
    document.addEventListener('visibilitychange', check);
    check();
    return () => {
      warningAtRef.current = null;
      checkRef.current = null;
      activityEvents.forEach((event) =>
        window.removeEventListener(event, onActivity)
      );
      document.removeEventListener('visibilitychange', check);
      clearTimer();
    };
  }, [isActive, idleMs, warningMs, clearTimer, logout]);

  return {
    showWarning: isActive && showWarning,
    secondsLeft,
    extendSession,
    logout,
  };
}
