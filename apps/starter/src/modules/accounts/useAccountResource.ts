import { useEffect, useState } from 'react';

type Resource<T> =
  | { status: 'loading' }
  | { status: 'ready'; data: T }
  | { status: 'error'; error: unknown };

export function useAccountResource<T>(
  load: (signal: AbortSignal) => Promise<T>
) {
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<{
    load: typeof load;
    attempt: number;
    value: Resource<T>;
  }>();
  useEffect(() => {
    const controller = new AbortController();
    const update = (value: Resource<T>) => {
      if (!controller.signal.aborted) setResult({ load, attempt, value });
    };
    void load(controller.signal).then(
      (data) => update({ status: 'ready', data }),
      (error: unknown) => update({ status: 'error', error })
    );
    return () => controller.abort();
  }, [load, attempt]);

  const resource: Resource<T> =
    result?.load === load && result.attempt === attempt
      ? result.value
      : { status: 'loading' };
  return {
    resource,
    reload: () => setAttempt((previous) => previous + 1),
    replace: (data: T) =>
      setResult({ load, attempt, value: { status: 'ready', data } }),
  };
}
