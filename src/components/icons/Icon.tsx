import React from 'react';

export type IconName =
  | 'notes'
  | 'chat'
  | 'tasks'
  | 'settings'
  | 'folder'
  | 'search'
  | 'sun'
  | 'moon'
  | 'mic'
  | 'upload'
  | 'download'
  | 'trash'
  | 'play'
  | 'pause'
  | 'chevron-left'
  | 'chevron-right'
  | 'chevron-down'
  | 'chevron-up'
  | 'plus'
  | 'refresh'
  | 'check'
  | 'check-circle'
  | 'send'
  | 'x'
  | 'mail'
  | 'arrow-left'
  | 'lock'
  | 'eye'
  | 'eye-off'
  | 'info'
  | 'record'
  | 'back'
  | 'forward'
  | 'delete'
  | 'close'
  | 'sparkles'
  | 'cpu';

export interface IconProps extends React.SVGProps<SVGSVGElement> {
  name: IconName;
  size?: number | string;
  className?: string;
}

export function Icon({ name, size = 20, className = '', ...props }: IconProps) {
  const commonProps = {
    width: size,
    height: size,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.8,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    'aria-hidden': true,
    className,
    ...props,
  };

  switch (name) {
    case 'notes':
      return (
        <svg {...commonProps}>
          <path d="M6 3h9l4 4v14H6z" />
          <path d="M10 12v4M13 10v8M16 13v2" />
        </svg>
      );
    case 'chat':
      return (
        <svg {...commonProps}>
          <path d="M4 5h16v11H9l-5 4z" />
        </svg>
      );
    case 'tasks':
      return (
        <svg {...commonProps}>
          <rect x="4" y="4" width="16" height="16" rx="3" />
          <path d="m8 12 3 3 5-6" />
        </svg>
      );
    case 'settings':
      return (
        <svg {...commonProps}>
          <path d="M4 7h10M18 7h2M4 17h4M12 17h8" />
          <circle cx="16" cy="7" r="2" />
          <circle cx="10" cy="17" r="2" />
        </svg>
      );
    case 'folder':
      return (
        <svg {...commonProps}>
          <path d="M3 7h6l2 2h10v10H3z" />
        </svg>
      );
    case 'search':
      return (
        <svg {...commonProps}>
          <circle cx="11" cy="11" r="7" />
          <path d="m20 20-3.5-3.5" />
        </svg>
      );
    case 'sun':
      return (
        <svg {...commonProps}>
          <circle cx="12" cy="12" r="4" />
          <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
        </svg>
      );
    case 'moon':
      return (
        <svg {...commonProps}>
          <path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z" />
        </svg>
      );
    case 'mic':
    case 'record':
      return (
        <svg {...commonProps} strokeWidth={2}>
          <rect x="9" y="3" width="6" height="11" rx="3" />
          <path d="M5 11a7 7 0 0 0 14 0M12 18v3" />
        </svg>
      );
    case 'upload':
      return (
        <svg {...commonProps} strokeWidth={2}>
          <path d="M12 15V4M7 9l5-5 5 5M5 20h14" />
        </svg>
      );
    case 'download':
      return (
        <svg {...commonProps}>
          <path d="M12 4v11M7 10l5 5 5-5M5 20h14" />
        </svg>
      );
    case 'trash':
    case 'delete':
      return (
        <svg {...commonProps}>
          <path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13" />
        </svg>
      );
    case 'play':
      return (
        <svg {...commonProps} fill="currentColor" stroke="none">
          <path d="M8 5v14l11-7z" />
        </svg>
      );
    case 'pause':
      return (
        <svg {...commonProps} fill="currentColor" stroke="none">
          <rect x="6" y="4" width="4" height="16" rx="1" />
          <rect x="14" y="4" width="4" height="16" rx="1" />
        </svg>
      );
    case 'chevron-left':
    case 'back':
      return (
        <svg {...commonProps} strokeWidth={2}>
          <path d="m15 6-6 6 6 6" />
        </svg>
      );
    case 'chevron-right':
    case 'forward':
      return (
        <svg {...commonProps} strokeWidth={2}>
          <path d="m9 6 6 6-6 6" />
        </svg>
      );
    case 'chevron-down':
      return (
        <svg {...commonProps} strokeWidth={2}>
          <path d="m6 9 6 6 6-6" />
        </svg>
      );
    case 'chevron-up':
      return (
        <svg {...commonProps} strokeWidth={2}>
          <path d="m18 15-6-6-6 6" />
        </svg>
      );
    case 'plus':
      return (
        <svg {...commonProps} strokeWidth={2}>
          <path d="M12 5v14M5 12h14" />
        </svg>
      );
    case 'refresh':
      return (
        <svg {...commonProps} strokeWidth={2}>
          <path d="M4 12a8 8 0 1 0 2.3-5.7M4 4v5h5" />
        </svg>
      );
    case 'check':
      return (
        <svg {...commonProps} strokeWidth={3}>
          <path d="m5 12 5 5 9-10" />
        </svg>
      );
    case 'check-circle':
      return (
        <svg {...commonProps}>
          <circle cx="12" cy="12" r="9" />
          <path d="m8 12 3 3 5-6" />
        </svg>
      );
    case 'send':
      return (
        <svg {...commonProps}>
          <path d="M4 12 20 4l-6 16-3-7z" />
        </svg>
      );
    case 'x':
    case 'close':
      return (
        <svg {...commonProps} strokeWidth={2}>
          <path d="M6 6l12 12M18 6 6 18" />
        </svg>
      );
    case 'mail':
      return (
        <svg {...commonProps}>
          <rect x="3" y="5" width="18" height="14" rx="2" />
          <path d="m3 7 9 6 9-6" />
        </svg>
      );
    case 'arrow-left':
      return (
        <svg {...commonProps} strokeWidth={2}>
          <path d="M19 12H5M12 19l-7-7 7-7" />
        </svg>
      );
    case 'lock':
      return (
        <svg {...commonProps}>
          <rect x="5" y="11" width="14" height="10" rx="2" />
          <path d="M8 11V7a4 4 0 0 1 8 0v4" />
        </svg>
      );
    case 'eye':
      return (
        <svg {...commonProps}>
          <path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7z" />
          <circle cx="12" cy="12" r="3" />
        </svg>
      );
    case 'eye-off':
      return (
        <svg {...commonProps}>
          <path d="M9.88 9.88a3 3 0 1 0 4.24 4.24" />
          <path d="M10.73 5.08A10.43 10.43 0 0 1 12 5c7 0 10 7 10 7a13.16 13.16 0 0 1-1.67 2.68" />
          <path d="M6.61 6.61A13.526 13.526 0 0 0 2 12s3 7 10 7a9.74 9.74 0 0 0 5.39-1.61" />
          <line x1="2" y1="2" x2="22" y2="22" />
        </svg>
      );
    case 'info':
      return (
        <svg {...commonProps}>
          <circle cx="12" cy="12" r="9" />
          <path d="M12 8h.01M12 12v4" />
        </svg>
      );
    case 'sparkles':
      return (
        <svg {...commonProps}>
          <path d="m12 3-1.9 5.1L5 10l5.1 1.9L12 17l1.9-5.1L19 10l-5.1-1.9zM19 15l-.9 2.1L16 18l2.1.9.9 2.1.9-2.1 2.1-.9-2.1-.9zM5 4l-.6 1.4L3 6l1.4.6L5 8l.6-1.4L7 6l-1.4-.6z" />
        </svg>
      );
    case 'cpu':
      return (
        <svg {...commonProps}>
          <rect x="4" y="4" width="16" height="16" rx="2" />
          <rect x="9" y="9" width="6" height="6" />
          <path d="M9 1v3M15 1v3M9 20v3M15 20v3M20 9h3M20 14h3M1 9h3M1 14h3" />
        </svg>
      );
    default:
      return null;
  }
}
