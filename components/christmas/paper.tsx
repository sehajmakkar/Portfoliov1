// The look of the present: evergreen paper stamped with little cream stars,
// tied with a red ribbon. Shared by the small present in the header and the
// big one that gets unwrapped.

export const PAPER = "#1d4a37";
export const PAPER_DEEP = "#143426";
export const CREAM = "#f3ead8";
export const RIBBON = "#c62f36";
export const RIBBON_DEEP = "#8e1d24";
export const NIGHT = "#0f1b2d";

const tile = (ink: string) =>
  `url("data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns='http://www.w3.org/2000/svg' width='36' height='36'>` +
      `<path d='M9 5.2l1.05 2.35 2.55.25-1.92 1.7.56 2.5L9 10.7 6.76 12l.56-2.5L5.4 7.8l2.55-.25z' fill='${ink}' fill-opacity='.5'/>` +
      `<path d='M27 22.6l.7 1.55 1.7.17-1.28 1.13.37 1.67L27 26.25l-1.49.87.37-1.67-1.28-1.13 1.7-.17z' fill='${ink}' fill-opacity='.35'/>` +
      `<circle cx='27' cy='9' r='.9' fill='${ink}' fill-opacity='.4'/>` +
      `<circle cx='9' cy='27' r='.9' fill='${ink}' fill-opacity='.4'/>` +
      `</svg>`,
  )}")`;

/** Background for anything wrapped in the paper. */
export function paper(base = PAPER, ink = CREAM): React.CSSProperties {
  return { backgroundColor: base, backgroundImage: tile(ink), backgroundSize: "36px 36px" };
}

/** The bow: two loops, two tails and a knot. */
export function Bow({ className, style }: { className?: string; style?: React.CSSProperties }) {
  return (
    <svg viewBox="0 0 120 74" className={className} style={style} aria-hidden>
      {/* tails */}
      <path d="M56 40 L36 72 L44 70 L48 75 L60 44 Z" fill={RIBBON_DEEP} />
      <path d="M64 40 L84 72 L76 70 L72 75 L60 44 Z" fill={RIBBON_DEEP} />
      {/* loops */}
      <path d="M58 38 C 40 8, 8 6, 10 26 C 12 44, 40 46, 58 40 Z" fill={RIBBON} />
      <path d="M62 38 C 80 8, 112 6, 110 26 C 108 44, 80 46, 62 40 Z" fill={RIBBON} />
      <path d="M54 37 C 40 22, 22 18, 20 26 C 22 34, 40 38, 54 38 Z" fill={RIBBON_DEEP} opacity="0.55" />
      <path d="M66 37 C 80 22, 98 18, 100 26 C 98 34, 80 38, 66 38 Z" fill={RIBBON_DEEP} opacity="0.55" />
      <path d="M20 18 C 26 12, 36 12, 44 18" stroke="#ffffff" strokeOpacity="0.25" strokeWidth="2" fill="none" strokeLinecap="round" />
      {/* knot */}
      <rect x="52" y="30" width="16" height="16" rx="5" fill={RIBBON} />
      <rect x="52" y="30" width="16" height="16" rx="5" fill="none" stroke={RIBBON_DEEP} strokeOpacity="0.6" />
    </svg>
  );
}

/** The little present used as an icon in the header. */
export function MiniPresent({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" className={className} aria-hidden>
      <rect x="4" y="10" width="16" height="11" rx="1.5" fill={PAPER} />
      <rect x="3" y="7.5" width="18" height="4" rx="1" fill={PAPER_DEEP} />
      <rect x="10.75" y="7.5" width="2.5" height="13.5" fill={RIBBON} />
      <path d="M12 7.6 C 10 3.6, 5.6 3.4, 6.4 5.8 C 7 7.4, 10 7.8, 12 7.6 Z" fill={RIBBON} />
      <path d="M12 7.6 C 14 3.6, 18.4 3.4, 17.6 5.8 C 17 7.4, 14 7.8, 12 7.6 Z" fill={RIBBON} />
      <circle cx="7" cy="15" r="0.7" fill={CREAM} opacity="0.7" />
      <circle cx="16.5" cy="17.5" r="0.7" fill={CREAM} opacity="0.7" />
      <circle cx="16" cy="13" r="0.5" fill={CREAM} opacity="0.6" />
    </svg>
  );
}
