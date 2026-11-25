export function PolicyNotebookIcon({
  className = 'w-7 h-7',
  variant = 'color',
}: {
  className?: string;
  variant?: 'color' | 'mono' | 'light';
}) {
  const stroke = variant === 'light' ? '#fefdfb' : '#1a3a5c';
  const pageLeft = variant === 'light' ? 'rgba(254,253,251,0.14)' : '#ffffff';
  const pageRight = variant === 'light' ? 'rgba(254,253,251,0.08)' : '#faf3e7';
  const accent = variant === 'mono' ? stroke : '#8b1a2b';

  return (
    <svg
      viewBox="0 0 36 36"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <path
        d="M4 8.5C4 7.4 4.9 6.5 6 6.5H18V29.5H6C4.9 29.5 4 28.6 4 27.5V8.5Z"
        fill={pageLeft}
        stroke={stroke}
        strokeWidth="1.75"
        strokeLinejoin="round"
      />
      <path
        d="M32 8.5C32 7.4 31.1 6.5 30 6.5H18V29.5H30C31.1 29.5 32 28.6 32 27.5V8.5Z"
        fill={pageRight}
        stroke={stroke}
        strokeWidth="1.75"
        strokeLinejoin="round"
      />
      <line x1="8" y1="12" x2="14.5" y2="12" stroke={stroke} strokeWidth="1.5" strokeLinecap="round" />
      <line x1="8" y1="16.5" x2="14.5" y2="16.5" stroke={stroke} strokeWidth="1.4" strokeLinecap="round" opacity="0.7" />
      <line x1="8" y1="21" x2="13" y2="21" stroke={stroke} strokeWidth="1.4" strokeLinecap="round" opacity="0.7" />
      <line x1="21.5" y1="12" x2="28" y2="12" stroke={stroke} strokeWidth="1.5" strokeLinecap="round" opacity="0.7" />
      <line x1="21.5" y1="16.5" x2="28" y2="16.5" stroke={stroke} strokeWidth="1.4" strokeLinecap="round" opacity="0.7" />
      <path d="M23 6.5V32.5L25.5 30.2L28 32.5V6.5H23Z" fill={accent} />
    </svg>
  );
}
