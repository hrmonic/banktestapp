import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useSessionTimeout } from '../../src/lib/session/useSessionTimeout';

const config = { idleTimeoutMinutes: 1, warningBeforeLogoutSeconds: 3 };
const elapse = (ms: number) => act(() => vi.advanceTimersByTime(ms));

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

describe('Délai de session', () => {
  it('conserve le délai de déconnexion pendant le rendu de l’avertissement', () => {
    const logout = vi.fn();
    const { result } = renderHook(() =>
      useSessionTimeout(config, logout, true)
    );
    elapse(60_000);
    expect(result.current.showWarning).toBe(true);
    expect(result.current.secondsLeft).toBe(3);
    act(() => window.dispatchEvent(new Event('mousedown')));
    elapse(2_999);
    expect(logout).not.toHaveBeenCalled();
    elapse(1);
    expect(logout).toHaveBeenCalledTimes(1);
    expect(result.current.showWarning).toBe(false);
  });

  it('prolonge la session si l’utilisateur confirme avant son expiration', () => {
    const logout = vi.fn();
    const { result } = renderHook(() =>
      useSessionTimeout(config, logout, true)
    );
    elapse(62_000);
    act(() => result.current.extendSession());
    expect(result.current.showWarning).toBe(false);
    elapse(2_000);
    expect(logout).not.toHaveBeenCalled();
    elapse(58_000);
    expect(result.current.showWarning).toBe(true);
  });

  it('applique l’échéance lors du retour au premier plan', () => {
    const logout = vi.fn();
    renderHook(() => useSessionTimeout(config, logout, true));
    vi.setSystemTime(Date.now() + 120_000);
    act(() => document.dispatchEvent(new Event('visibilitychange')));
    expect(logout).toHaveBeenCalledTimes(1);
  });

  it('ferme la session immédiatement lorsque le préavis est configuré à zéro', () => {
    const logout = vi.fn();
    const { result } = renderHook(() =>
      useSessionTimeout(
        { ...config, warningBeforeLogoutSeconds: 0 },
        logout,
        true
      )
    );
    elapse(60_000);
    expect(logout).toHaveBeenCalledTimes(1);
    expect(result.current.showWarning).toBe(false);
  });
});
