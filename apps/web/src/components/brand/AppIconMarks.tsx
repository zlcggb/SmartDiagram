import { useId, type SVGProps } from "react";

export type AppIconMarkProps = SVGProps<SVGSVGElement> & {
  size?: number;
};

/** Shared SmartDiagram mark: the page's purple pen-nib visual on a quiet tile. */
export function SmartDiagramIconMark({
  size,
  width,
  height,
  ...props
}: AppIconMarkProps) {
  return (
    <svg
      viewBox="0 0 120 120"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      width={width ?? size}
      height={height ?? size}
      aria-hidden="true"
      focusable="false"
      {...props}
    >
      <rect x="4" y="4" width="112" height="112" rx="27" fill="#F7F6FF" />
      <rect x="5" y="5" width="110" height="110" rx="26" stroke="#FFFFFF" strokeWidth="2" />
      <rect
        x="7"
        y="7"
        width="106"
        height="106"
        rx="24"
        stroke="#B8C0D9"
        strokeOpacity="0.34"
      />
      <circle cx="59" cy="58" r="35" fill="#7465F6" fillOpacity="0.07" />
      <g
        transform="translate(24 24) scale(3)"
        stroke="#6857F4"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M15.707 21.293a1 1 0 0 1-1.414 0l-1.586-1.586a1 1 0 0 1 0-1.414l5.586-5.586a1 1 0 0 1 1.414 0l1.586 1.586a1 1 0 0 1 0 1.414z" />
        <path d="m18 13-1.375-6.874a1 1 0 0 0-.746-.776L3.235 2.028a1 1 0 0 0-1.207 1.207L5.35 15.879a1 1 0 0 0 .776.746L13 18" />
        <path d="m2.3 2.3 7.286 7.286" />
        <circle cx="11" cy="11" r="2" fill="#FFFFFF" />
      </g>
    </svg>
  );
}

/** Shared AI Recruit mark: a resume card under an AI-sparkle magnifier on a teal tile. */
export function RecruitIconMark({
  size,
  width,
  height,
  ...props
}: AppIconMarkProps) {
  const uid = useId().replace(/:/g, "");
  const bgId = `recruit-bg-${uid}`;
  const glossId = `recruit-gloss-${uid}`;
  return (
    <svg
      viewBox="0 0 120 120"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      width={width ?? size}
      height={height ?? size}
      aria-hidden="true"
      focusable="false"
      {...props}
    >
      <defs>
        <linearGradient id={bgId} x1="14" y1="8" x2="106" y2="116" gradientUnits="userSpaceOnUse">
          <stop stopColor="#34D8C0" />
          <stop offset="1" stopColor="#0B8F7F" />
        </linearGradient>
        <linearGradient id={glossId} x1="60" y1="4" x2="60" y2="62" gradientUnits="userSpaceOnUse">
          <stop stopColor="#FFFFFF" stopOpacity="0.28" />
          <stop offset="1" stopColor="#FFFFFF" stopOpacity="0" />
        </linearGradient>
      </defs>
      <rect x="4" y="4" width="112" height="112" rx="27" fill={`url(#${bgId})`} />
      <rect x="4" y="4" width="112" height="112" rx="27" fill={`url(#${glossId})`} />
      <rect x="28" y="27" width="54" height="70" rx="11" fill="#064E47" fillOpacity="0.22" />
      <rect x="28" y="23" width="54" height="70" rx="11" fill="#FFFFFF" />
      <circle cx="45" cy="42" r="8" fill="#14B8A6" />
      <path d="M32 62c0-7 5.8-11 13-11s13 4 13 11z" fill="#14B8A6" fillOpacity="0.55" />
      <rect x="62" y="37" width="12" height="4.5" rx="2.25" fill="#CBD5E1" />
      <rect x="62" y="46" width="8" height="4.5" rx="2.25" fill="#E2E8F0" />
      <rect x="35" y="71" width="22" height="5" rx="2.5" fill="#CBD5E1" />
      <rect x="35" y="80" width="14" height="5" rx="2.5" fill="#E2E8F0" />
      <path d="M91.5 91.5 100 100" stroke="#0F5F57" strokeWidth="9" strokeLinecap="round" />
      <circle cx="80" cy="80" r="16" fill="#F0FDFA" stroke="#0F5F57" strokeWidth="6" />
      <path d="M80 70.5l2.5 7 7 2.5-7 2.5-2.5 7-2.5-7-7-2.5 7-2.5z" fill="#F59E0B" />
    </svg>
  );
}

/** Shared PPT Agent mark: the established black P canvas with a cyan AI sparkle. */
export function PptAgentIconMark({
  size,
  width,
  height,
  ...props
}: AppIconMarkProps) {
  return (
    <svg
      viewBox="0 0 28 28"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      width={width ?? size}
      height={height ?? size}
      aria-hidden="true"
      focusable="false"
      {...props}
    >
      <rect width="28" height="28" rx="7" fill="#111827" />
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M7 7h7.4c4.1 0 6.6 2.15 6.6 5.7s-2.5 5.8-6.6 5.8h-3.2V22H7V7Zm4.2 3.55v4.4h2.95c1.75 0 2.75-.82 2.75-2.25 0-1.38-1-2.15-2.75-2.15H11.2Z"
        fill="#FFFFFF"
      />
      <path
        d="M20 6l.6 1.4 1.4.6-1.4.6L20 10l-.6-1.4L18 8l1.4-.6L20 6Z"
        fill="#38BDF8"
      />
    </svg>
  );
}

/** Shared Video Learning mark: a royal blue play-screen tile with AI sparkle & waveform. */
export function VideoAppIconMark({
  size,
  width,
  height,
  ...props
}: AppIconMarkProps) {
  const uid = useId().replace(/:/g, "");
  const bgId = `video-bg-${uid}`;
  const glossId = `video-gloss-${uid}`;
  return (
    <svg
      viewBox="0 0 120 120"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      width={width ?? size}
      height={height ?? size}
      aria-hidden="true"
      focusable="false"
      {...props}
    >
      <defs>
        <linearGradient id={bgId} x1="16" y1="8" x2="104" y2="114" gradientUnits="userSpaceOnUse">
          <stop stopColor="#3B82F6" />
          <stop offset="1" stopColor="#1D4ED8" />
        </linearGradient>
        <linearGradient id={glossId} x1="60" y1="4" x2="60" y2="62" gradientUnits="userSpaceOnUse">
          <stop stopColor="#FFFFFF" stopOpacity="0.28" />
          <stop offset="1" stopColor="#FFFFFF" stopOpacity="0" />
        </linearGradient>
      </defs>
      <rect x="4" y="4" width="112" height="112" rx="27" fill={`url(#${bgId})`} />
      <rect x="4" y="4" width="112" height="112" rx="27" fill={`url(#${glossId})`} />
      <rect x="22" y="28" width="76" height="54" rx="13" fill="#0F172A" fillOpacity="0.24" />
      <rect x="22" y="25" width="76" height="54" rx="13" fill="#FFFFFF" />
      <path d="M53 41.5v21l18-10.5-18-10.5Z" fill="#2563EB" />
      <rect x="30" y="88" width="60" height="6" rx="3" fill="#DBEAFE" fillOpacity="0.85" />
      <circle cx="52" cy="91" r="5" fill="#FFFFFF" />
      <path d="M90 22l2.2 5.3 5.3 2.2-5.3 2.2L90 37l-2.2-5.3-5.3-2.2 5.3-2.2L90 22Z" fill="#FDE047" />
    </svg>
  );
}

/** Shared AI Learning Path mark: an indigo-violet macOS tile with glowing path nodes and a wisdom sparkle. */
export function LearnAppIconMark({
  size,
  width,
  height,
  ...props
}: AppIconMarkProps) {
  const uid = useId().replace(/:/g, "");
  const bgId = `learn-bg-${uid}`;
  const glossId = `learn-gloss-${uid}`;
  const pathGlowId = `learn-path-${uid}`;
  return (
    <svg
      viewBox="0 0 120 120"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      width={width ?? size}
      height={height ?? size}
      aria-hidden="true"
      focusable="false"
      {...props}
    >
      <defs>
        <linearGradient id={bgId} x1="14" y1="8" x2="106" y2="114" gradientUnits="userSpaceOnUse">
          <stop stopColor="#6366F1" />
          <stop offset="1" stopColor="#4338CA" />
        </linearGradient>
        <linearGradient id={glossId} x1="60" y1="4" x2="60" y2="62" gradientUnits="userSpaceOnUse">
          <stop stopColor="#FFFFFF" stopOpacity="0.28" />
          <stop offset="1" stopColor="#FFFFFF" stopOpacity="0" />
        </linearGradient>
        <linearGradient id={pathGlowId} x1="28" y1="88" x2="90" y2="34" gradientUnits="userSpaceOnUse">
          <stop stopColor="#A5F3FC" />
          <stop offset="0.55" stopColor="#FFFFFF" />
          <stop offset="1" stopColor="#FDE047" />
        </linearGradient>
      </defs>
      <rect x="4" y="4" width="112" height="112" rx="27" fill={`url(#${bgId})`} />
      <rect x="4" y="4" width="112" height="112" rx="27" fill={`url(#${glossId})`} />
      {/* Subtle roadmap grid rings */}
      <circle cx="60" cy="62" r="36" stroke="#FFFFFF" strokeOpacity="0.12" strokeWidth="1.5" strokeDasharray="4 5" />
      {/* Connecting learning path curve */}
      <path
        d="M32 85C34 65 51 67 60 58C69 49 69 36 86 35"
        stroke="#1E1B4B"
        strokeOpacity="0.25"
        strokeWidth="9"
        strokeLinecap="round"
        transform="translate(0 3)"
      />
      <path
        d="M32 85C34 65 51 67 60 58C69 49 69 36 86 35"
        stroke={`url(#${pathGlowId})`}
        strokeWidth="6.5"
        strokeLinecap="round"
      />
      {/* Secondary branch */}
      <path
        d="M60 58C71 60 79 67 84 79"
        stroke="#C7D2FE"
        strokeOpacity="0.72"
        strokeWidth="4"
        strokeLinecap="round"
        strokeDasharray="2 7"
      />
      {/* Path nodes */}
      <circle cx="32" cy="85" r="10.5" fill="#312E81" fillOpacity="0.32" transform="translate(0 2.5)" />
      <circle cx="32" cy="85" r="9.5" fill="#E0F2FE" stroke="#FFFFFF" strokeWidth="2.5" />
      <circle cx="32" cy="85" r="3.5" fill="#4338CA" />

      <circle cx="60" cy="58" r="11.5" fill="#312E81" fillOpacity="0.32" transform="translate(0 2.5)" />
      <circle cx="60" cy="58" r="10.5" fill="#FFFFFF" />
      <circle cx="60" cy="58" r="4.5" fill="#6366F1" />

      <circle cx="84" cy="79" r="7.5" fill="#C7D2FE" fillOpacity="0.9" stroke="#FFFFFF" strokeWidth="2" />

      {/* Summit node + AI wisdom sparkle */}
      <circle cx="86" cy="35" r="13.5" fill="#312E81" fillOpacity="0.32" transform="translate(0 2.5)" />
      <circle cx="86" cy="35" r="12.5" fill="#FFFFFF" />
      <path
        d="M86 24.5l2.6 6.8 6.9 2.7-6.9 2.7L86 43.5l-2.6-6.8-6.9-2.7 6.9-2.7L86 24.5Z"
        fill="#F59E0B"
      />
      {/* Ambient micro sparkle */}
      <path
        d="M36 31l1.8 4.2 4.2 1.8-4.2 1.8L36 43l-1.8-4.2L30 37l4.2-1.8L36 31Z"
        fill="#FDE047"
        fillOpacity="0.92"
      />
    </svg>
  );
}

export function PopupBookAppIconMark({
  size = 60,
  width,
  height,
  ...props
}: AppIconMarkProps) {
  const uid = useId().replace(/:/g, "");
  const bgId = `popup-bg-${uid}`;
  const glossId = `popup-gloss-${uid}`;
  return (
    <svg
      viewBox="0 0 120 120"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      width={width ?? size}
      height={height ?? size}
      aria-hidden="true"
      focusable="false"
      {...props}
    >
      <defs>
        <linearGradient id={bgId} x1="14" y1="8" x2="106" y2="114" gradientUnits="userSpaceOnUse">
          <stop stopColor="#9E3628" />
          <stop offset="1" stopColor="#5C2017" />
        </linearGradient>
        <linearGradient id={glossId} x1="60" y1="4" x2="60" y2="62" gradientUnits="userSpaceOnUse">
          <stop stopColor="#FFFFFF" stopOpacity="0.24" />
          <stop offset="1" stopColor="#FFFFFF" stopOpacity="0" />
        </linearGradient>
      </defs>
      <rect x="4" y="4" width="112" height="112" rx="27" fill={`url(#${bgId})`} />
      <rect x="4" y="4" width="112" height="112" rx="27" fill={`url(#${glossId})`} />
      {/* Open pop-up book base */}
      <path d="M22 82L60 92L98 82L92 64L60 72L28 64L22 82Z" fill="#EADBC0" stroke="#7A5A32" strokeWidth="2.5" strokeLinejoin="round" />
      <path d="M60 72V92" stroke="#9C784C" strokeWidth="2.5" />
      {/* Popped-up center paper layer */}
      <path d="M40 67L52 38L60 49L68 34L80 67L60 72L40 67Z" fill="#F8EED8" stroke="#8C6B43" strokeWidth="2" strokeLinejoin="round" />
      <path d="M52 38L60 72L68 34" stroke="#D4A353" strokeWidth="1.8" strokeDasharray="3 3" />
      {/* Sun / Seal */}
      <circle cx="60" cy="27" r="7" fill="#EFD08E" />
    </svg>
  );
}
