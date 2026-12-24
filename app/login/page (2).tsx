import type { Metadata } from 'next';
import Link from 'next/link';
import { AuthShell } from '@/components/auth-shell';
import { LoginForm } from '@/components/auth-forms';

export const metadata: Metadata = { title: 'تسجيل الدخول' };

export default function LoginPage() {
  return (
    <AuthShell
      title="مرحبًا بعودتك"
      subtitle="سجّل الدخول لتكمل من حيث توقفت: مواعيدك، واجباتك، وساعاتك."
      footer={
        <p className="tiny muted center" style={{ marginTop: 18 }}>
          <Link href="/" className="link-strong">← العودة إلى الصفحة الرئيسية</Link>
        </p>
      }
    >
      <LoginForm />
    </AuthShell>
  );
}
