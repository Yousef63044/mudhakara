'use client';

import { useEffect, useState } from 'react';
import { countdownTo, formatDate, formatTime } from '@/lib/format';

export function Countdown({ target, compact = false }: { target: string; compact?: boolean }) {
  const [now, setNow] = useState<Date | null>(null);

  useEffect(() => {
    setNow(new Date());
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const parts = now ? countdownTo(target, now) : null;
  const cells: { value: number | string; label: string }[] = [
    { value: parts ? parts.days : '--', label: 'يوم' },
    { value: parts ? String(parts.hours).padStart(2, '0') : '--', label: 'ساعة' },
    { value: parts ? String(parts.minutes).padStart(2, '0') : '--', label: 'دقيقة' },
    { value: parts ? String(parts.seconds).padStart(2, '0') : '--', label: 'ثانية' },
  ];

  if (compact) {
    let text = '—';
    if (parts) {
      const clock = `${String(parts.hours).padStart(2, '0')}:${String(parts.minutes).padStart(2, '0')}`;
      if (parts.days >= 11) text = `${parts.days} يومًا · ${clock}`;
      else if (parts.days >= 3) text = `${parts.days} أيام · ${clock}`;
      else if (parts.days === 2) text = `يومان · ${clock}`;
      else if (parts.days === 1) text = `غدًا · ${clock}`;
      else text = clock;
    }
    return (
      <span className="countdown-compact num" suppressHydrationWarning>{text}</span>
    );
  }

  return (
    <div className="countdown" suppressHydrationWarning>
      <div className="countdown-grid">
        {cells.map((cell) => (
          <div className="countdown-cell" key={cell.label}>
            <span className="countdown-value num">{cell.value}</span>
            <span className="countdown-label">{cell.label}</span>
          </div>
        ))}
      </div>
      <p className="countdown-foot small muted">
        {formatDate(target, { weekday: 'long' })} · {formatTime(target)}
      </p>
    </div>
  );
}
