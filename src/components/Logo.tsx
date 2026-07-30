import clsx from 'clsx';

/** Logo Sadaqa Jariya : goutte d'eau + étoile à 8 branches (khatam) dorée. */
export function Logo({ className, size = 40 }: { className?: string; size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={clsx('shrink-0', className)}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="sadaqaGreen" x1="8" y1="4" x2="40" y2="46" gradientUnits="userSpaceOnUse">
          <stop stopColor="#0F7A4E" />
          <stop offset="1" stopColor="#0B5D3B" />
        </linearGradient>
        <linearGradient id="sadaqaGold" x1="16" y1="14" x2="32" y2="34" gradientUnits="userSpaceOnUse">
          <stop stopColor="#E7C766" />
          <stop offset="1" stopColor="#C9A227" />
        </linearGradient>
      </defs>
      {/* Goutte d'eau */}
      <path
        d="M24 3C24 3 39 19.5 39 30.5C39 38.9 32.3 45 24 45C15.7 45 9 38.9 9 30.5C9 19.5 24 3 24 3Z"
        fill="url(#sadaqaGreen)"
      />
      {/* Étoile à 8 branches (khatam) dorée */}
      <path
        d="M24 17.5l2.4 4 4.6.7-3.3 3.2.9 4.6-4.6-2.3-4.6 2.3.9-4.6-3.3-3.2 4.6-.7 2.4-4z"
        fill="url(#sadaqaGold)"
      />
      <path
        d="M24 19.8l1.6 2.7 3 .5-2.1 2.1.6 3-3.1-1.5-3 1.5.5-3-2.1-2.1 3.1-.5 1.6-2.7z"
        fill="#0B5D3B"
        fillOpacity="0.18"
      />
      {/* Reflet */}
      <path d="M17 30c0-4 2.5-8 4.5-10.5" stroke="#fff" strokeOpacity="0.35" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}
