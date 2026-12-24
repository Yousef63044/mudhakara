import { ApiError } from './http';

import { COURSE_COLORS } from './palette';

export { COURSE_COLORS };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function invalid(fields: Record<string, string>): never {
  throw new ApiError(422, 'تحقّق من الحقول المميّزة.', fields);
}

function text(value: unknown, field: string, label: string, min: number, max: number) {
  const trimmed = typeof value === 'string' ? value.trim() : '';
  if (trimmed.length < min) invalid({ [field]: min <= 1 ? `${label} مطلوب.` : `${label} يجب أن يكون ${min} أحرف على الأقل.` });
  if (trimmed.length > max) invalid({ [field]: `${label} أطول من المسموح (${max} حرفًا).` });
  return trimmed;
}

function optionalText(value: unknown, field: string, label: string, max: number) {
  if (value === undefined || value === null || value === '') return null;
  if (typeof value !== 'string') invalid({ [field]: `${label} غير صحيح.` });
  const trimmed = (value as string).trim();
  if (!trimmed) return null;
  if (trimmed.length > max) invalid({ [field]: `${label} أطول من المسموح (${max} حرفًا).` });
  return trimmed;
}

function intInRange(value: unknown, field: string, label: string, min: number, max: number) {
  const num = Number(value);
  if (!Number.isFinite(num) || Math.round(num) !== num) invalid({ [field]: `${label} يجب أن يكون رقمًا صحيحًا.` });
  if (num < min || num > max) invalid({ [field]: `${label} يجب أن يكون بين ${min} و${max}.` });
  return num;
}

function optionalIntInRange(value: unknown, field: string, label: string, min: number, max: number) {
  if (value === undefined || value === null || value === '') return null;
  return intInRange(value, field, label, min, max);
}

function timestamp(value: unknown, field: string, label: string) {
  if (typeof value !== 'string' || !value.trim()) invalid({ [field]: `${label} مطلوب.` });
  const date = new Date(value as string);
  if (Number.isNaN(date.getTime())) invalid({ [field]: `${label} غير صحيح.` });
  return date.toISOString();
}

function optionalTimestamp(value: unknown, field: string, label: string) {
  if (value === undefined || value === null || value === '') return null;
  return timestamp(value, field, label);
}

function oneOf<T extends string>(value: unknown, allowed: readonly T[], field: string, label: string, fallback: T): T {
  if (value === undefined || value === null || value === '') return fallback;
  if (typeof value !== 'string' || !allowed.includes(value as T)) invalid({ [field]: `${label} غير صحيح.` });
  return value as T;
}

export function courseIdOrNull(value: unknown) {
  if (value === undefined || value === null || value === '' || value === 'none') return null;
  if (typeof value !== 'string' || !UUID.test(value)) invalid({ courseId: 'المقرر غير صحيح.' });
  return value as string;
}

export function idParam(value: string) {
  if (!UUID.test(value)) throw new ApiError(404, 'العنصر غير موجود.');
  return value;
}

export type CourseInput = {
  name: string; code: string | null; instructor: string | null; color: string;
  credits: number | null; semester: string | null; targetHours: number;
};

export function validateCourse(body: Record<string, unknown>): CourseInput {
  const color = typeof body.color === 'string' && (COURSE_COLORS as readonly string[]).includes(body.color)
    ? body.color
    : COURSE_COLORS[0];
  const targetHours = body.targetHours === undefined || body.targetHours === null || body.targetHours === ''
    ? 0
    : Number(body.targetHours);
  if (!Number.isFinite(targetHours) || targetHours < 0 || targetHours > 1000) {
    invalid({ targetHours: 'الساعات المستهدفة يجب أن تكون بين 0 و1000.' });
  }
  return {
    name: text(body.name, 'name', 'اسم المقرر', 2, 80),
    code: optionalText(body.code, 'code', 'كود المقرر', 20),
    instructor: optionalText(body.instructor, 'instructor', 'اسم الأستاذ', 80),
    color,
    credits: optionalIntInRange(body.credits, 'credits', 'عدد الساعات المعتمدة', 1, 12),
    semester: optionalText(body.semester, 'semester', 'الفصل الدراسي', 40),
    targetHours,
  };
}

export type ExamInput = {
  title: string; examAt: string; durationMinutes: number | null;
  location: string | null; weight: number | null; notes: string | null; courseId: string | null;
};

export function validateExam(body: Record<string, unknown>): ExamInput {
  return {
    title: text(body.title, 'title', 'عنوان الامتحان', 2, 120),
    examAt: timestamp(body.examAt, 'examAt', 'موعد الامتحان'),
    durationMinutes: optionalIntInRange(body.durationMinutes, 'durationMinutes', 'المدة', 5, 480),
    location: optionalText(body.location, 'location', 'المكان', 120),
    weight: optionalIntInRange(body.weight, 'weight', 'الوزن', 0, 100),
    notes: optionalText(body.notes, 'notes', 'ملاحظات', 1000),
    courseId: courseIdOrNull(body.courseId),
  };
}

export type AssignmentInput = {
  title: string; details: string | null; dueAt: string | null;
  status: 'todo' | 'doing' | 'done'; priority: 'low' | 'normal' | 'high'; courseId: string | null;
};

export function validateAssignment(body: Record<string, unknown>): AssignmentInput {
  return {
    title: text(body.title, 'title', 'عنوان الواجب', 2, 120),
    details: optionalText(body.details, 'details', 'التفاصيل', 1000),
    dueAt: optionalTimestamp(body.dueAt, 'dueAt', 'تاريخ التسليم'),
    status: oneOf(body.status, ['todo', 'doing', 'done'] as const, 'status', 'الحالة', 'todo'),
    priority: oneOf(body.priority, ['low', 'normal', 'high'] as const, 'priority', 'الأولوية', 'normal'),
    courseId: courseIdOrNull(body.courseId),
  };
}

export type StudySessionInput = {
  studiedAt: string; minutes: number; focus: number; notes: string | null; courseId: string | null;
};

export function validateStudySession(body: Record<string, unknown>): StudySessionInput {
  return {
    studiedAt: timestamp(body.studiedAt, 'studiedAt', 'وقت الجلسة'),
    minutes: intInRange(body.minutes, 'minutes', 'عدد الدقائق', 5, 600),
    focus: body.focus === undefined || body.focus === null || body.focus === '' ? 3 : intInRange(body.focus, 'focus', 'مستوى التركيز', 1, 5),
    notes: optionalText(body.notes, 'notes', 'ملاحظات', 500),
    courseId: courseIdOrNull(body.courseId),
  };
}

export function validateRegister(body: Record<string, unknown>) {
  const name = text(body.name, 'name', 'الاسم', 2, 60);
  const email = text(body.email, 'email', 'البريد الإلكتروني', 5, 160).toLowerCase();
  if (!EMAIL.test(email)) invalid({ email: 'البريد الإلكتروني غير صحيح.' });
  const password = typeof body.password === 'string' ? body.password : '';
  if (password.length < 8) invalid({ password: 'كلمة المرور يجب أن تكون 8 أحرف على الأقل.' });
  if (password.length > 200) invalid({ password: 'كلمة المرور طويلة جدًا.' });
  if (!/[A-Za-z\u0600-\u06FF]/.test(password) || !/[0-9]/.test(password)) {
    invalid({ password: 'استخدم حرفًا واحدًا ورقمًا على الأقل.' });
  }
  return { name, email, password };
}

export function validateLogin(body: Record<string, unknown>) {
  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
  const password = typeof body.password === 'string' ? body.password : '';
  if (!email || !password) invalid({ email: !email ? 'البريد الإلكتروني مطلوب.' : '', password: !password ? 'كلمة المرور مطلوبة.' : '' });
  return { email, password };
}
