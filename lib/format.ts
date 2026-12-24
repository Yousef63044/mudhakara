// Arabic (Egypt) formatting helpers. Latin digits are used on purpose: they read
// better inside countdowns and tables, and match what students see in Moodle.
const LOCALE = 'ar-EG-u-nu-latn';

export function formatDate(value: string | Date, options: Intl.DateTimeFormatOptions = {}) {
  return new Intl.DateTimeFormat(LOCALE, { day: 'numeric', month: 'long', year: 'numeric', ...options })
    .format(new Date(value));
}

export function formatDateShort(value: string | Date) {
  return new Intl.DateTimeFormat(LOCALE, { day: 'numeric', month: 'short' }).format(new Date(value));
}

export function formatWeekday(value: string | Date) {
  return new Intl.DateTimeFormat(LOCALE, { weekday: 'long', day: 'numeric', month: 'long' }).format(new Date(value));
}

export function formatTime(value: string | Date) {
  return new Intl.DateTimeFormat(LOCALE, { hour: 'numeric', minute: '2-digit', hour12: true }).format(new Date(value));
}

export function formatDayNumber(value: string | Date) {
  return new Intl.DateTimeFormat(LOCALE, { day: 'numeric' }).format(new Date(value));
}

export function formatMonthShort(value: string | Date) {
  return new Intl.DateTimeFormat(LOCALE, { month: 'long' }).format(new Date(value));
}

export function minutesLabel(minutes: number) {
  const safe = Math.max(0, Math.round(minutes));
  const hours = Math.floor(safe / 60);
  const rest = safe % 60;
  if (hours && rest) return `${hours} س ${rest} د`;
  if (hours) return `${hours} س`;
  return `${rest} د`;
}

export function hoursLabel(minutes: number) {
  const hours = minutes / 60;
  if (hours === 0) return '0';
  return hours >= 10 ? String(Math.round(hours)) : hours.toFixed(1).replace(/\.0$/, '');
}

export function relativeDays(value: string | Date, now: Date = new Date()) {
  const target = new Date(value);
  const startOfDay = (date: Date) => new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
  const diff = Math.round((startOfDay(target) - startOfDay(now)) / 86_400_000);
  if (diff === 0) return 'اليوم';
  if (diff === 1) return 'غدًا';
  if (diff === -1) return 'أمس';
  if (diff > 1) return `بعد ${diff} ${diff === 2 ? 'يومين' : diff <= 10 ? 'أيام' : 'يومًا'}`;
  const late = Math.abs(diff);
  return `متأخر ${late} ${late === 2 ? 'يومين' : late <= 10 ? 'أيام' : 'يومًا'}`;
}

export function isOverdue(value: string | null | undefined, now: Date = new Date()) {
  if (!value) return false;
  return new Date(value).getTime() < now.getTime();
}

export function isToday(value: string | Date, now: Date = new Date()) {
  const date = new Date(value);
  return date.getFullYear() === now.getFullYear()
    && date.getMonth() === now.getMonth()
    && date.getDate() === now.getDate();
}

export type Countdown = { days: number; hours: number; minutes: number; seconds: number; total: number };

export function countdownTo(target: string | Date, now: Date = new Date()): Countdown {
  const total = Math.max(0, new Date(target).getTime() - now.getTime());
  const seconds = Math.floor(total / 1000);
  return {
    total,
    days: Math.floor(seconds / 86_400),
    hours: Math.floor((seconds % 86_400) / 3600),
    minutes: Math.floor((seconds % 3600) / 60),
    seconds: seconds % 60,
  };
}

export function toLocalInputValue(value: string | Date) {
  const date = new Date(value);
  const pad = (num: number) => String(num).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function fromLocalInputValue(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

export function initials(name: string) {
  const parts = name.trim().split(/\s+/).slice(0, 2);
  return parts.map((part) => part[0] ?? '').join('');
}
