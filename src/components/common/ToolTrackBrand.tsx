import React from 'react';

interface ToolTrackIconProps {
  className?: string;
  size?: number | string;
}

/**
 * ToolTracker Geometric Brand Mark
 * Animated interlocking dual-"T" monogram representing precision tools on a unified track.
 * Features a subtle orbital rim sheen, diagonal glass glint, precision track-dot pulse,
 * and crisp magnetic dual-T lock motion on hover — razor-sharp from 16px to 512px.
 */
export const ToolTrackIcon: React.FC<ToolTrackIconProps> = ({
  className = 'w-9 h-9',
}) => {
  const uid = React.useId().replace(/:/g, '');
  const bgId = `tt-bg-${uid}`;
  const rimId = `tt-rim-${uid}`;
  const accentId = `tt-accent-${uid}`;
  const sweepId = `tt-sweep-${uid}`;
  const clipId = `tt-clip-${uid}`;
  const glowId = `tt-glow-${uid}`;

  return (
    <svg
      viewBox="0 0 512 512"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`tt-brand-svg ${className}`}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={bgId} x1="40" y1="24" x2="472" y2="488" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#1B2742" />
          <stop offset="52%" stopColor="#0E1526" />
          <stop offset="100%" stopColor="#060A13" />
        </linearGradient>

        <linearGradient id={rimId} x1="40" y1="24" x2="472" y2="488" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#93C5FD" stopOpacity="0.65" />
          <stop offset="35%" stopColor="#60A5FA" stopOpacity="0.22" />
          <stop offset="70%" stopColor="#818CF8" stopOpacity="0.3" />
          <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0.08" />
        </linearGradient>

        <linearGradient id={accentId} x1="256" y1="140" x2="404" y2="396" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#7DD3FC" />
          <stop offset="46%" stopColor="#3B82F6" />
          <stop offset="100%" stopColor="#6366F1" />
        </linearGradient>

        <linearGradient id={sweepId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0" />
          <stop offset="42%" stopColor="#FFFFFF" stopOpacity="0.06" />
          <stop offset="50%" stopColor="#E0F2FE" stopOpacity="0.38" />
          <stop offset="58%" stopColor="#FFFFFF" stopOpacity="0.06" />
          <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
        </linearGradient>

        <radialGradient id={glowId} cx="378" cy="148" r="95" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#60A5FA" stopOpacity="0.52" />
          <stop offset="100%" stopColor="#3B82F6" stopOpacity="0" />
        </radialGradient>

        <clipPath id={clipId}>
          <rect x="24" y="24" width="464" height="464" rx="116" />
        </clipPath>
      </defs>

      <g clipPath={`url(#${clipId})`}>
        {/* Rounded squircle badge */}
        <rect x="24" y="24" width="464" height="464" rx="116" fill={`url(#${bgId})`} />

        {/* Subtle luminous ambient glow behind the precision track dot */}
        <circle className="tt-brand-aura" cx="378" cy="148" r="95" fill={`url(#${glowId})`} />

        {/* Primary "T" — crisp architectural white with subtle lock motion */}
        <path
          className="tt-brand-t1"
          d="M118 158C118 143.641 129.641 132 144 132H300C314.359 132 326 143.641 326 158C326 172.359 314.359 184 300 184H248V358C248 372.359 236.359 384 222 384C207.641 384 196 372.359 196 358V184H144C129.641 184 118 172.359 118 158Z"
          fill="#F8FAFC"
        />

        {/* Interlocking stepped "T" rail — luminous sky → blue → indigo */}
        <path
          className="tt-brand-t2"
          d="M276 214C276 199.641 287.641 188 302 188H378C392.359 188 404 199.641 404 214C404 228.359 392.359 240 378 240H352V358C352 372.359 340.359 384 326 384C311.641 384 300 372.359 300 358V240H276V214Z"
          fill={`url(#${accentId})`}
        />

        {/* Expanding precision track radar ring */}
        <circle
          className="tt-brand-dot-ring"
          cx="378"
          cy="148"
          r="22"
          stroke="#7DD3FC"
          strokeWidth="6"
          fill="none"
        />

        {/* Precision track dot connecting the dual-T identity */}
        <circle className="tt-brand-dot" cx="378" cy="148" r="22" fill="#60A5FA" />

        {/* Glossy diagonal glass sweep across the badge */}
        <rect
          className="tt-brand-sweep"
          x="-280"
          y="-120"
          width="240"
          height="760"
          fill={`url(#${sweepId})`}
        />
      </g>

      {/* Base subtle glass specular edge */}
      <rect
        x="26"
        y="26"
        width="460"
        height="460"
        rx="114"
        stroke={`url(#${rimId})`}
        strokeWidth="4.5"
      />

      {/* Animated luminous rim glint tracing around the squircle border */}
      <rect
        className="tt-brand-rim-trace"
        x="26"
        y="26"
        width="460"
        height="460"
        rx="114"
        stroke="#93C5FD"
        strokeWidth="5.5"
        strokeLinecap="round"
        pathLength={100}
      />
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
 * Official ToolTracker Brand Lockup
 * Always-animated geometric emblem paired with Manrope Variable lighter-bold wordmark
 * and an always-on unified track rail signifying an all-in-one productivity platform.
 */
export const ToolTrackBrand: React.FC<ToolTrackBrandProps> = ({
  className = '',
  iconClassName = 'w-8 h-8 sm:w-9 sm:h-9',
  showTextOnMobile = false,
  showTagline = false,
  inverted = false,
}) => {
  return (
    <div className={`tt-brand-lockup flex items-center gap-2.5 select-none ${className}`}>
      <div className="tt-brand-icon-wrap relative shrink-0">
        <span aria-hidden="true" className="tt-brand-icon-halo" />
        <ToolTrackIcon
          className={`relative z-10 ${iconClassName} drop-shadow-[0_4px_12px_rgba(37,99,235,0.26)] dark:drop-shadow-[0_4px_16px_rgba(59,130,246,0.34)]`}
        />
      </div>

      <div
        className={`flex-col justify-center ${
          showTextOnMobile ? 'flex' : 'hidden sm:flex'
        }`}
      >
        <div className="font-display relative inline-flex items-baseline text-[19.5px] sm:text-[21.5px] tracking-[-0.025em] leading-none pb-[3px]">
          <span
            className={`tt-brand-word-tool font-bold transition-colors duration-300 ${
              inverted ? 'text-[#F8FAFC]' : 'text-[#0F172A] dark:text-[#F8FAFC]'
            }`}
          >
            Tool
          </span>
          <span
            className={`tt-brand-word-tracker font-extrabold ${
              inverted ? 'is-inverted' : ''
            }`}
          >
            Tracker
          </span>
          <span aria-hidden="true" className="tt-brand-word-underline">
            <span className="tt-brand-word-beam" />
          </span>
        </div>
        {showTagline && (
          <span
            className={`font-display text-[10px] font-medium tracking-[0.06em] leading-none mt-1 ${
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
