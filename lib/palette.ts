export const COURSE_COLORS = [
  '#0E7A5F', '#2563EB', '#D97706', '#7C3AED',
  '#DB2777', '#0891B2', '#65A30D', '#DC2626',
] as const;

export type CourseColor = (typeof COURSE_COLORS)[number];
