type Props = { size?: number; className?: string; strokeWidth?: number; style?: React.CSSProperties };

const base = (size: number) => ({
  width: size,
  height: size,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
  'aria-hidden': true,
  focusable: false,
});

export const IconGrid = ({ size = 20, strokeWidth = 1.8, className, style }: Props) => (
  <svg {...base(size)} strokeWidth={strokeWidth} className={className} style={style}>
    <rect x="3" y="3" width="7.5" height="7.5" rx="2" />
    <rect x="13.5" y="3" width="7.5" height="7.5" rx="2" />
    <rect x="3" y="13.5" width="7.5" height="7.5" rx="2" />
    <rect x="13.5" y="13.5" width="7.5" height="7.5" rx="2" />
  </svg>
);

export const IconBook = ({ size = 20, strokeWidth = 1.8, className, style }: Props) => (
  <svg {...base(size)} strokeWidth={strokeWidth} className={className} style={style}>
    <path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H19v15H6.5A2.5 2.5 0 0 0 4 20.5Z" />
    <path d="M4 20.5A2.5 2.5 0 0 1 6.5 18H19v3H6.5A2.5 2.5 0 0 1 4 20.5Z" />
  </svg>
);

export const IconExam = ({ size = 20, strokeWidth = 1.8, className, style }: Props) => (
  <svg {...base(size)} strokeWidth={strokeWidth} className={className} style={style}>
    <rect x="3" y="4.5" width="18" height="16.5" rx="3" />
    <path d="M8 2.5v4M16 2.5v4M3 9.5h18" />
    <path d="m9 15 2 2 4-4" />
  </svg>
);

export const IconClipboard = ({ size = 20, strokeWidth = 1.8, className, style }: Props) => (
  <svg {...base(size)} strokeWidth={strokeWidth} className={className} style={style}>
    <rect x="4.5" y="4" width="15" height="17" rx="3" />
    <path d="M9 4V3a1.5 1.5 0 0 1 1.5-1.5h3A1.5 1.5 0 0 1 15 3v1" />
    <path d="M8.5 11h7M8.5 15.5h4.5" />
  </svg>
);

export const IconClock = ({ size = 20, strokeWidth = 1.8, className, style }: Props) => (
  <svg {...base(size)} strokeWidth={strokeWidth} className={className} style={style}>
    <circle cx="12" cy="12" r="9" />
    <path d="M12 7.5V12l3 2" />
  </svg>
);

export const IconPlus = ({ size = 20, strokeWidth = 2, className, style }: Props) => (
  <svg {...base(size)} strokeWidth={strokeWidth} className={className} style={style}>
    <path d="M12 5v14M5 12h14" />
  </svg>
);

export const IconTrash = ({ size = 18, strokeWidth = 1.8, className, style }: Props) => (
  <svg {...base(size)} strokeWidth={strokeWidth} className={className} style={style}>
    <path d="M4 7h16M9.5 7V5a1 1 0 0 1 1-1h3a1 1 0 0 1 1 1v2" />
    <path d="M6.5 7l.8 12a2 2 0 0 0 2 1.9h5.4a2 2 0 0 0 2-1.9L17.5 7" />
    <path d="M10.5 11v6M13.5 11v6" />
  </svg>
);

export const IconEdit = ({ size = 18, strokeWidth = 1.8, className, style }: Props) => (
  <svg {...base(size)} strokeWidth={strokeWidth} className={className} style={style}>
    <path d="M4 20h4l10-10a2.8 2.8 0 0 0-4-4L4 16v4Z" />
    <path d="m13.5 6.5 4 4" />
  </svg>
);

export const IconLogout = ({ size = 18, strokeWidth = 1.8, className, style }: Props) => (
  <svg {...base(size)} strokeWidth={strokeWidth} className={className} style={style}>
    <path d="M15 4.5H18A2.5 2.5 0 0 1 20.5 7v10a2.5 2.5 0 0 1-2.5 2.5h-3" />
    <path d="M10 8l-4 4 4 4M6 12h9" />
  </svg>
);

export const IconSun = ({ size = 20, strokeWidth = 1.8, className, style }: Props) => (
  <svg {...base(size)} strokeWidth={strokeWidth} className={className} style={style}>
    <circle cx="12" cy="12" r="4" />
    <path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M19.1 4.9l-1.4 1.4M6.3 17.7l-1.4 1.4" />
  </svg>
);

export const IconMoon = ({ size = 20, strokeWidth = 1.8, className, style }: Props) => (
  <svg {...base(size)} strokeWidth={strokeWidth} className={className} style={style}>
    <path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5Z" />
  </svg>
);

export const IconCheck = ({ size = 18, strokeWidth = 2.2, className, style }: Props) => (
  <svg {...base(size)} strokeWidth={strokeWidth} className={className} style={style}>
    <path d="m5 12.5 4.5 4.5L19 7" />
  </svg>
);

export const IconFlame = ({ size = 20, strokeWidth = 1.8, className, style }: Props) => (
  <svg {...base(size)} strokeWidth={strokeWidth} className={className} style={style}>
    <path d="M12 3s5 4.2 5 9a5 5 0 0 1-10 0c0-1.7.8-3.2 1.7-4.3.4 1.3 1.1 2.1 2 2.4C11 8 11.4 5.4 12 3Z" />
  </svg>
);

export const IconTarget = ({ size = 20, strokeWidth = 1.8, className, style }: Props) => (
  <svg {...base(size)} strokeWidth={strokeWidth} className={className} style={style}>
    <circle cx="12" cy="12" r="8.5" />
    <circle cx="12" cy="12" r="4.5" />
    <circle cx="12" cy="12" r="0.8" fill="currentColor" stroke="none" />
  </svg>
);

export const IconChart = ({ size = 20, strokeWidth = 1.8, className, style }: Props) => (
  <svg {...base(size)} strokeWidth={strokeWidth} className={className} style={style}>
    <path d="M4 20V4M4 20h16" />
    <path d="M8 16.5v-4M12.5 16.5v-7M17 16.5v-2.5" />
  </svg>
);

export const IconArrowLeft = ({ size = 18, strokeWidth = 2, className, style }: Props) => (
  <svg {...base(size)} strokeWidth={strokeWidth} className={className} style={style}>
    <path d="M19 12H5M11 6l-6 6 6 6" />
  </svg>
);

export const IconX = ({ size = 20, strokeWidth = 2, className, style }: Props) => (
  <svg {...base(size)} strokeWidth={strokeWidth} className={className} style={style}>
    <path d="M6 6l12 12M18 6 6 18" />
  </svg>
);

export const IconSpark = ({ size = 20, strokeWidth = 1.8, className, style }: Props) => (
  <svg {...base(size)} strokeWidth={strokeWidth} className={className} style={style}>
    <path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8Z" />
    <path d="M18.5 16.5l.7 2 2 .7-2 .7-.7 2-.7-2-2-.7 2-.7Z" />
  </svg>
);

export const IconMenu = ({ size = 22, strokeWidth = 1.8, className, style }: Props) => (
  <svg {...base(size)} strokeWidth={strokeWidth} className={className} style={style}>
    <path d="M4 7h16M4 12h16M4 17h16" />
  </svg>
);
