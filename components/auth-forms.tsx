'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { ApiError, apiPost } from '@/lib/api';
import { DemoButton } from './demo-button';
import { Field } from './ui';

export function LoginForm() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [fields, setFields] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    setFields({});
    try {
      await apiPost('/api/auth/login', { email, password });
      router.push('/dashboard');
      router.refresh();
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
        setFields(err.fields ?? {});
      } else {
        setError('تعذّر تسجيل الدخول. تحقّق من الاتصال.');
      }
      setBusy(false);
    }
  }

  return (
    <form className="auth-form" onSubmit={submit} noValidate>
      <Field label="البريد الإلكتروني" error={fields.email} htmlFor="email">
        <input
          id="email"
          className="input"
          type="email"
          dir="ltr"
          autoComplete="email"
          placeholder="you@example.com"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          aria-invalid={Boolean(fields.email)}
          required
        />
      </Field>

      <Field label="كلمة المرور" error={fields.password} htmlFor="password">
        <input
          id="password"
          className="input"
          type="password"
          dir="ltr"
          autoComplete="current-password"
          placeholder="••••••••"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          aria-invalid={Boolean(fields.password)}
          required
        />
      </Field>

      {error ? <div className="form-alert" role="alert">{error}</div> : null}

      <button type="submit" className="btn btn-primary btn-lg btn-block" disabled={busy}>
        {busy ? 'جارٍ الدخول…' : 'تسجيل الدخول'}
      </button>

      <div className="auth-divider"><span>أو</span></div>

      <DemoButton className="btn btn-soft btn-block">ادخل بحساب تجريبي جاهز</DemoButton>

      <p className="small muted center" style={{ marginTop: 6 }}>
        ليس لديك حساب؟ <Link href="/register" className="link-strong">أنشئ حسابًا في دقيقة</Link>
      </p>
    </form>
  );
}

export function RegisterForm() {
  const router = useRouter();
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [error, setError] = useState<string | null>(null);
  const [fields, setFields] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);

  function update(key: keyof typeof form) {
    return (event: React.ChangeEvent<HTMLInputElement>) => setForm((prev) => ({ ...prev, [key]: event.target.value }));
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    setFields({});
    try {
      await apiPost('/api/auth/register', form);
      router.push('/dashboard');
      router.refresh();
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
        setFields(err.fields ?? {});
      } else {
        setError('تعذّر إنشاء الحساب. تحقّق من الاتصال.');
      }
      setBusy(false);
    }
  }

  return (
    <form className="auth-form" onSubmit={submit} noValidate>
      <Field label="الاسم الكامل" error={fields.name} htmlFor="name">
        <input
          id="name"
          className="input"
          type="text"
          autoComplete="name"
          placeholder="يوسف أحمد"
          value={form.name}
          onChange={update('name')}
          aria-invalid={Boolean(fields.name)}
          required
        />
      </Field>

      <Field label="البريد الإلكتروني" error={fields.email} htmlFor="email">
        <input
          id="email"
          className="input"
          type="email"
          dir="ltr"
          autoComplete="email"
          placeholder="you@example.com"
          value={form.email}
          onChange={update('email')}
          aria-invalid={Boolean(fields.email)}
          required
        />
      </Field>

      <Field
        label="كلمة المرور"
        hint="٨ أحرف على الأقل، وتحتوي حرفًا ورقمًا."
        error={fields.password}
        htmlFor="password"
      >
        <input
          id="password"
          className="input"
          type="password"
          dir="ltr"
          autoComplete="new-password"
          placeholder="••••••••"
          value={form.password}
          onChange={update('password')}
          aria-invalid={Boolean(fields.password)}
          required
        />
      </Field>

      {error ? <div className="form-alert" role="alert">{error}</div> : null}

      <button type="submit" className="btn btn-primary btn-lg btn-block" disabled={busy}>
        {busy ? 'جارٍ إنشاء الحساب…' : 'إنشاء الحساب'}
      </button>

      <p className="small muted center" style={{ marginTop: 6 }}>
        لديك حساب بالفعل؟ <Link href="/login" className="link-strong">تسجيل الدخول</Link>
      </p>
    </form>
  );
}
