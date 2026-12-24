import type { Metadata, Viewport } from 'next';
// Fonts are bundled from npm (@fontsource) instead of fetched from Google at
// build time, so `npm run build` works offline and on any CI runner.
import '@fontsource-variable/cairo';
import '@fontsource/ibm-plex-sans-arabic/400.css';
import '@fontsource/ibm-plex-sans-arabic/500.css';
import '@fontsource/ibm-plex-sans-arabic/600.css';
import './globals.css';

export const metadata: Metadata = {
  title: {
    default: 'مُذاكرة — منظّم الدراسة الجامعية',
    template: '%s · مُذاكرة',
  },
  description:
    'منظّم دراسة للطلاب الجامعيين: مقررات، امتحانات، واجبات، عدّاد تنازلي لأقرب امتحان، وتسجيل ساعات المذاكرة لكل مقرر.',
  applicationName: 'مُذاكرة',
  authors: [{ name: 'Yousef Ahmed' }],
  keywords: ['منظم دراسة', 'طلاب جامعيين', 'مذاكرة', 'study planner', 'Next.js', 'Postgres'],
};

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#FBF7F1' },
    { media: '(prefers-color-scheme: dark)', color: '#0B1412' },
  ],
  width: 'device-width',
  initialScale: 1,
};

const themeScript = `
(function () {
  try {
    var stored = localStorage.getItem('mudhakara-theme');
    var theme = stored || (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
    document.documentElement.dataset.theme = theme;
  } catch (e) {}
})();
`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ar" dir="rtl" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
