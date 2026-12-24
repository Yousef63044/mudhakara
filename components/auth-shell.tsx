import Link from 'next/link';
import { Logo } from './shell';
import { ThemeToggle } from './theme-toggle';
import { IconCheck } from './icons';

export function AuthShell({
  title, subtitle, children, footer,
}: {
  title: string; subtitle: string; children: React.ReactNode; footer?: React.ReactNode;
}) {
  return (
    <div className="auth-page">
      <div className="auth-topbar">
        <Link href="/" aria-label="مُذاكرة">
          <Logo />
        </Link>
        <ThemeToggle />
      </div>

      <div className="auth-grid">
        <div className="auth-card card">
          <div className="auth-head">
            <h1>{title}</h1>
            <p className="muted small">{subtitle}</p>
          </div>
          {children}
          {footer}
        </div>

        <aside className="auth-aside">
          <div className="auth-aside-inner">
            <p className="auth-quote">
              «الفصل الدراسي لا يُربك الطالب المنظّم؛ يُربكه فقط حين تكون مواعيده في رأسه
              لا في مكان يراه.»
            </p>
            <ul className="auth-list">
              <li><IconCheck size={16} /> عدّاد تنازلي دقيق لأقرب امتحان</li>
              <li><IconCheck size={16} /> ساعات مذاكرة محسوبة لكل مقرر</li>
              <li><IconCheck size={16} /> لوحة واجبات بثلاث حالات</li>
              <li><IconCheck size={16} /> بياناتك في قاعدة PostgreSQL خاصة بك</li>
            </ul>
            <div className="auth-aside-foot">
              <span className="tiny">نسخة محلية جاهزة — لا تحتاج تسجيلًا في أي خدمة.</span>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
