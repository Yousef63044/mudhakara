'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { apiPost } from '@/lib/api';
import { formatWeekday, initials } from '@/lib/format';
import { ThemeToggle } from './theme-toggle';
import { ToastProvider } from './toast';
import { IconBook, IconClipboard, IconClock, IconExam, IconGrid, IconLogout, IconPlus } from './icons';

const NAV = [
  { href: '/dashboard', label: 'لوحة التحكم', short: 'الرئيسية', icon: IconGrid },
  { href: '/courses', label: 'المقررات', short: 'المقررات', icon: IconBook },
  { href: '/exams', label: 'الامتحانات', short: 'الامتحانات', icon: IconExam },
  { href: '/assignments', label: 'الواجبات', short: 'الواجبات', icon: IconClipboard },
  { href: '/sessions', label: 'جلسات المذاكرة', short: 'الجلسات', icon: IconClock },
];

export function Logo({ compact = false }: { compact?: boolean }) {
  return (
    <span className="logo">
      <span className="logo-mark" aria-hidden>
        <svg viewBox="0 0 32 32" width="30" height="30">
          <rect width="32" height="32" rx="9" fill="var(--primary)" />
          <path d="M9 23V11a1.6 1.6 0 0 1 1.6-1.6H16V23h-5.4A1.6 1.6 0 0 1 9 21.4Z" fill="#FBF7F1" opacity=".9" />
          <path d="M23 23V11a1.6 1.6 0 0 0-1.6-1.6H16V23h5.4A1.6 1.6 0 0 0 23 21.4Z" fill="#FBF7F1" />
          <path d="M16 9.4V23" stroke="var(--primary)" strokeWidth="1.2" />
        </svg>
      </span>
      {!compact ? (
        <span className="logo-text">
          <strong>مُذاكرة</strong>
          <small>منظّم الدراسة الجامعية</small>
        </span>
      ) : null}
    </span>
  );
}

export function AppShell({ user, children }: { user: { name: string; email: string }; children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [today, setToday] = useState('');
  const [signingOut, setSigningOut] = useState(false);

  useEffect(() => {
    setToday(formatWeekday(new Date()));
  }, []);

  const active = NAV.find((item) => pathname.startsWith(item.href));
  const title = active?.label ?? 'مُذاكرة';

  async function signOut() {
    setSigningOut(true);
    try {
      await apiPost('/api/auth/logout');
      router.push('/');
      router.refresh();
    } finally {
      setSigningOut(false);
    }
  }

  return (
    <ToastProvider>
      <div className="shell">
        <aside className="sidebar">
          <div className="sidebar-top">
            <Link href="/dashboard" aria-label="مُذاكرة — لوحة التحكم">
              <Logo />
            </Link>
          </div>

          <nav className="side-nav" aria-label="التنقل الرئيسي">
            {NAV.map((item) => {
              const Icon = item.icon;
              const isActive = pathname.startsWith(item.href);
              return (
                <Link key={item.href} href={item.href} className={`side-link${isActive ? ' active' : ''}`} aria-current={isActive ? 'page' : undefined}>
                  <Icon size={19} />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>

          <div className="sidebar-cta">
            <p className="small strong">سجّل ما ذاكرته اليوم</p>
            <p className="tiny muted">دقيقة واحدة الآن، صورة واضحة لأسبوعك.</p>
            <Link href="/sessions#new" className="btn btn-primary btn-sm btn-block" style={{ marginTop: 10 }}>
              <IconPlus size={16} />
              جلسة جديدة
            </Link>
          </div>

          <div className="sidebar-user">
            <span className="avatar" aria-hidden>{initials(user.name)}</span>
            <span className="grow truncate">
              <span className="small strong truncate" style={{ display: 'block' }}>{user.name}</span>
              <span className="tiny muted truncate" style={{ display: 'block' }}>{user.email}</span>
            </span>
            <button type="button" className="icon-btn" onClick={signOut} disabled={signingOut} aria-label="تسجيل الخروج" title="تسجيل الخروج">
              <IconLogout size={18} />
            </button>
          </div>
        </aside>

        <div className="shell-main">
          <header className="topbar">
            <div className="topbar-title">
              <Link href="/dashboard" className="mobile-logo" aria-label="مُذاكرة">
                <Logo compact />
              </Link>
              <div>
                <h1>{title}</h1>
                <p className="tiny muted" suppressHydrationWarning>{today || ' '}</p>
              </div>
            </div>
            <div className="row gap-8">
              <ThemeToggle />
              <span className="avatar avatar-sm" aria-hidden>{initials(user.name)}</span>
            </div>
          </header>

          <main className="shell-content">{children}</main>
        </div>

        <nav className="bottom-nav" aria-label="التنقل السريع">
          {NAV.map((item) => {
            const Icon = item.icon;
            const isActive = pathname.startsWith(item.href);
            return (
              <Link key={item.href} href={item.href} className={`bottom-link${isActive ? ' active' : ''}`}>
                <Icon size={20} />
                <span>{item.short}</span>
              </Link>
            );
          })}
        </nav>
      </div>
    </ToastProvider>
  );
}
