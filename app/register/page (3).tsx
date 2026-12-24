import type { Metadata } from 'next';
import Link from 'next/link';
import { AuthShell } from '@/components/auth-shell';
import { RegisterForm } from '@/components/auth-forms';

export const metadata: Metadata = { title: 'إنشاء حساب' };

export default function RegisterPage() {
  return (
    <AuthShell
      title="أنشئ حسابك"
      subtitle="دقيقة واحدة، ثم ابدأ بإدخال مقررات فصلك."
      footer={
        <p className="tiny muted center" style={{ marginTop: 18 }}>
          <Link href="/" className="link-strong">← العودة إلى الصفحة الرئيسية</Link>
        </p>
      }
    >
      <RegisterForm />
    </AuthShell>
  );
}
