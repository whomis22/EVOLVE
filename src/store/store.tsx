import { deleteScanFigure } from '@/lib/scan-figure';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';

import { DEFAULT_STATE } from './defaults';
import type { AppState } from './types';

const STORAGE_KEY = 'evolve.state.v1';

type Status = 'loading' | 'ready' | 'error';

type StoreValue = {
  state: AppState;
  status: Status;
  error: string | null;
  update: (fn: (s: AppState) => AppState) => void;
  reset: () => Promise<void>;
  retry: () => void;
};

const StoreContext = createContext<StoreValue | null>(null);

/** Merge saved data over defaults so new fields added later always exist. */
function hydrate(saved: Partial<AppState>): AppState {
  return {
    ...DEFAULT_STATE,
    ...saved,
    profile: { ...DEFAULT_STATE.profile, ...saved.profile },
    health: {
      ...DEFAULT_STATE.health,
      ...saved.health,
      goals: { ...DEFAULT_STATE.health.goals, ...saved.health?.goals },
    },
    settings: { ...DEFAULT_STATE.settings, ...saved.settings },
    subscription: { ...DEFAULT_STATE.subscription, ...saved.subscription },
    version: 1,
  };
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AppState>(DEFAULT_STATE);
  const [status, setStatus] = useState<Status>('loading');
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    let cancelled = false;
    setStatus('loading');
    AsyncStorage.getItem(STORAGE_KEY)
      .then((raw) => {
        if (cancelled) return;
        if (raw) setState(hydrate(JSON.parse(raw)));
        setStatus('ready');
      })
      .catch((e: unknown) => {
        if (cancelled) return;
        setError(e instanceof Error ? e.message : String(e));
        setStatus('error');
      });
    return () => {
      cancelled = true;
    };
  }, [attempt]);

  const persist = useCallback((next: AppState) => {
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => {
      AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(next)).catch((e: unknown) =>
        setError(e instanceof Error ? e.message : String(e)),
      );
    }, 250);
  }, []);

  const update = useCallback(
    (fn: (s: AppState) => AppState) => {
      setState((prev) => {
        const next = fn(prev);
        persist(next);
        return next;
      });
    },
    [persist],
  );

  const reset = useCallback(async () => {
    if (saveTimer.current) clearTimeout(saveTimer.current);
    await AsyncStorage.removeItem(STORAGE_KEY);
    deleteScanFigure();
    setState(DEFAULT_STATE);
  }, []);

  const value = useMemo<StoreValue>(
    () => ({ state, status, error, update, reset, retry: () => setAttempt((a) => a + 1) }),
    [state, status, error, update, reset],
  );

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore(): StoreValue {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
}
