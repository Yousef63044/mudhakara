export type Course = {
  id: string; name: string; code: string | null; instructor: string | null; color: string;
  credits: number | null; semester: string | null; targetHours: number; loggedMinutes: number;
  sessionCount: number; nextExamAt: string | null; openAssignments: number; createdAt: string;
};

export type Exam = {
  id: string; title: string; examAt: string; durationMinutes: number | null; location: string | null;
  weight: number | null; notes: string | null; courseId: string | null;
  courseName: string | null; courseColor: string | null; createdAt: string;
};

export type Assignment = {
  id: string; title: string; details: string | null; dueAt: string | null;
  status: 'todo' | 'doing' | 'done'; priority: 'low' | 'normal' | 'high';
  completedAt: string | null; courseId: string | null;
  courseName: string | null; courseColor: string | null; createdAt: string;
};

export type StudySession = {
  id: string; studiedAt: string; minutes: number; focus: number; notes: string | null;
  courseId: string | null; courseName: string | null; courseColor: string | null;
};

export type DashboardData = {
  now: string;
  timezone: string;
  nextExam: Exam | null;
  upcomingExams: Exam[];
  dueSoon: Assignment[];
  stats: {
    minutesLast7Days: number;
    sessionsLast7Days: number;
    openAssignments: number;
    overdueAssignments: number;
    activeCourses: number;
    streakDays: number;
    totalMinutes: number;
  };
  hoursByCourse: { id: string | null; name: string; color: string; minutes: number }[];
  activity: { date: string; minutes: number }[];
  week: { date: string; minutes: number }[];
};
