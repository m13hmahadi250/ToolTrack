import React from 'react';

interface ToolTrackIconProps {
  className?: string;
  size?: number | string;
}

/**
 * ToolTrack Geometric Brand Mark
 * Minimal interlocking dual-"T" monogram representing precision tools on a unified track.
 * Designed for razor-sharp clarity at every size (16px favicon to 512px icon) in Light and Dark modes.
 */
export const ToolTrackIcon: React.FC<ToolTrackIconProps> = ({
  className = 'w-9 h-9',
}) => {
  const uid = React.useId().replace(/:/g, '');
  const bgId = `tt-bg-${uid}`;
  const rimId = `tt-rim-${uid}`;
  const accentId = `tt-accent-${uid}`;

  return (
    <svg
      viewBox="0 0 512 512"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={bgId} x1="40" y1="24" x2="472" y2="488" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#172036" />
          <stop offset="50%" stopColor="#0E1526" />
          <stop offset="100%" stopColor="#070B14" />
        </linearGradient>

        <linearGradient id={rimId} x1="64" y1="32" x2="448" y2="480" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.34" />
          <stop offset="38%" stopColor="#60A5FA" stopOpacity="0.28" />
          <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0.06" />
        </linearGradient>

        <linearGradient id={accentId} x1="230" y1="120" x2="404" y2="396" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#7DD3FC" />
          <stop offset="42%" stopColor="#3B82F6" />
          <stop offset="100%" stopColor="#4F46E5" />
        </linearGradient>
      </defs>

      {/* Rounded squircle badge */}
      <rect
        x="24"
        y="24"
        width="464"
        height="464"
        rx="116"
        fill={`url(#${bgId})`}
      />
      {/* Subtle top-left glass specular edge */}
      <rect
        x="26"
        y="26"
        width="460"
        height="460"
        rx="114"
        stroke={`url(#${rimId})`}
        strokeWidth="4"
      />

      {/* Primary "T" — crisp architectural white */}
      <path
        d="M118 158C118 143.641 129.641 132 144 132H300C314.359 132 326 143.641 326 158C326 172.359 314.359 184 300 184H248V358C248 372.359 236.359 384 222 384C207.641 384 196 372.359 196 358V184H144C129.641 184 118 172.359 118 158Z"
        fill="#F8FAFC"
      />

      {/* Interlocking stepped "T" rail — luminous electric blue to indigo */}
      <path
        d="M276 214C276 199.641 287.641 188 302 188H378C392.359 188 404 199.641 404 214C404 228.359 392.359 240 378 240H352V358C352 372.359 340.359 384 326 384C311.641 384 300 372.359 300 358V240H276V214Z"
        fill={`url(#${accentId})`}
      />

      {/* Precision track dot connecting the dual-T identity */}
      <circle cx="378" cy="148" r="22" fill="#60A5FA" />
    </svg>
  );
};

interface ToolTrackBrandProps {
  className?: string;
  iconClassName?: string;
  showTextOnMobile?: boolean;
  showTagline?: boolean;
  inverted?: boolean;
}

/**
 * Official ToolTrack Brand Lockup
 * Minimal, balanced typography inspired by Linear, Vercel, and Apple product marks.
 */
export const ToolTrackBrand: React.FC<ToolTrackBrandProps> = ({
  className = '',
  iconClassName = 'w-8 h-8 sm:w-9 sm:h-9',
  showTextOnMobile = false,
  showTagline = false,
  inverted = false,
}) => {
  return (
    <div className={`flex items-center gap-2.5 select-none ${className}`}>
      <div className="shrink-0 transition-transform duration-200 ease-out group-hover:scale-[1.04]">
        <ToolTrackIcon
          className={`${iconClassName} drop-shadow-[0_4px_12px_rgba(37,99,235,0.22)] dark:drop-shadow-[0_4px_14px_rgba(59,130,246,0.28)]`}
        />
      </div>

      <div
        className={`flex-col justify-center ${
          showTextOnMobile ? 'flex' : 'hidden sm:flex'
        }`}
      >
        <div className="flex items-baseline text-[17px] sm:text-[18px] tracking-[-0.03em] leading-none">
          <span
            className={`font-semibold transition-colors ${
              inverted ? 'text-[#F8FAFC]' : 'text-[#0F172A] dark:text-[#F8FAFC]'
            }`}
          >
            Tool
          </span>
          <span
            className={`font-bold transition-colors ${
              inverted
                ? 'text-[#60A5FA] group-hover:text-[#93C5FD]'
                : 'text-[#2563EB] dark:text-[#60A5FA] group-hover:text-[#1D4ED8] dark:group-hover:text-[#93C5FD]'
            }`}
          >
            Track
          </span>
        </div>
        {showTagline && (
          <span
            className={`text-[10px] font-medium tracking-[0.06em] leading-none mt-1 ${
              inverted ? 'text-[#AAB6CC]' : 'text-[#475569] dark:text-[#AAB6CC]'
            }`}
          >
            Files · Code · Studio
          </span>
        )}
      </div>
    </div>
  );
};
