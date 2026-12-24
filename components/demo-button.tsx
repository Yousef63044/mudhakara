'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { apiPost } from '@/lib/api';

export function DemoButton({ className = 'btn btn-primary', children }: { className?: string; children: React.ReactNode }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function enter() {
    setBusy(true);
    setError(null);
    try {
      await apiPost('/api/auth/demo');
      router.push('/dashboard');
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذّر فتح الحساب التجريبي.');
      setBusy(false);
    }
  }

  return (
    <span className="demo-button">
      <button type="button" className={className} onClick={enter} disabled={busy}>
        {busy ? 'جارٍ التجهيز…' : children}
      </button>
      {error ? <span className="field-error" role="alert">{error}</span> : null}
    </span>
  );
}
