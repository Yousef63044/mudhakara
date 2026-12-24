'use client';

import { useCallback, useEffect, useState } from 'react';
import { apiGet } from './api';

type State<T> = { data: T | null; loading: boolean; error: string | null };

export function useApi<T>(path: string | null) {
  const [state, setState] = useState<State<T>>({ data: null, loading: Boolean(path), error: null });

  const reload = useCallback(async () => {
    if (!path) return;
    setState((prev) => ({ ...prev, loading: true, error: null }));
    try {
      const data = await apiGet<T>(path);
      setState({ data, loading: false, error: null });
    } catch (error) {
      setState({ data: null, loading: false, error: error instanceof Error ? error.message : 'خطأ غير متوقع' });
    }
  }, [path]);

  useEffect(() => {
    void reload();
  }, [reload]);

  return { ...state, reload, setData: (data: T) => setState({ data, loading: false, error: null }) };
}
