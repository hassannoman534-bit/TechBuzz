import type { ReactNode } from "react";
import type { Market } from "./results.config";

/**
 * Flags for the market list's cursor, drawn as SVG rather than loaded as images: they ride a
 * pointer at about 42px wide, so a file per country would be three network round trips for
 * something the browser can draw from a few paths.
 *
 * All seven share a 3:2 tile so the cursor never changes shape between rows, which is not every
 * country's official ratio. They are faithful in colour and layout at this size, but they are
 * simplified: the Union Jack's diagonals are centred rather than counterchanged, the Stars and
 * Stripes carries a suggestion of its fifty stars, and Saudi Arabia's shahada is drawn as script
 * rather than set in Arabic type. Swap in official artwork if these are ever shown large.
 */

const UnionJack = ({ w = 60, h = 40 }: { w?: number; h?: number }) => (
  <g>
    <rect width={w} height={h} fill="#012169" />
    <path d={`M0 0 L${w} ${h} M${w} 0 L0 ${h}`} stroke="#fff" strokeWidth={h * 0.2} />
    <path d={`M0 0 L${w} ${h} M${w} 0 L0 ${h}`} stroke="#C8102E" strokeWidth={h * 0.1} />
    <path d={`M${w / 2} 0 V${h} M0 ${h / 2} H${w}`} stroke="#fff" strokeWidth={h * 0.3} />
    <path d={`M${w / 2} 0 V${h} M0 ${h / 2} H${w}`} stroke="#C8102E" strokeWidth={h * 0.18} />
  </g>
);

const star = (cx: number, cy: number, r: number, points = 5) => {
  const d: string[] = [];
  for (let i = 0; i < points * 2; i++) {
    const rad = i % 2 ? r * 0.42 : r;
    const a = (Math.PI * i) / points - Math.PI / 2;
    d.push(`${(cx + Math.cos(a) * rad).toFixed(2)} ${(cy + Math.sin(a) * rad).toFixed(2)}`);
  }
  return `M${d.join("L")}Z`;
};

const Tile = ({ children }: { children: ReactNode }) => (
  <svg viewBox="0 0 60 40" width="100%" height="100%" aria-hidden focusable="false">
    {children}
  </svg>
);

const CA = (
  <Tile>
    <rect width="60" height="40" fill="#fff" />
    <rect width="15" height="40" fill="#D80621" />
    <rect x="45" width="15" height="40" fill="#D80621" />
    <path
      fill="#D80621"
      d="M30 8l2.1 4.4 4.4-1-1.2 4.7 3.4.5-1.9 2.7 5.2 3.8-1.3 1.4.9 3.5-5.4-1.2-.5 2.3-3.7-3.8.8 7.3h-2.6l.8-7.3-3.7 3.8-.5-2.3-5.4 1.2.9-3.5-1.3-1.4 5.2-3.8-1.9-2.7 3.4-.5-1.2-4.7 4.4 1z"
    />
  </Tile>
);

const AU = (
  <Tile>
    <rect width="60" height="40" fill="#00247D" />
    <svg x="0" y="0" width="30" height="20" viewBox="0 0 30 20" overflow="hidden">
      <UnionJack w={30} h={20} />
    </svg>
    <path d={star(15, 30, 5, 7)} fill="#fff" />
    <path d={star(45, 10, 2.6)} fill="#fff" />
    <path d={star(50, 20, 2.6)} fill="#fff" />
    <path d={star(43, 27, 2.6)} fill="#fff" />
    <path d={star(38, 18, 2.2)} fill="#fff" />
    <path d={star(46, 15, 1.4)} fill="#fff" />
  </Tile>
);

const GB = (
  <Tile>
    <UnionJack />
  </Tile>
);

const US = (
  <Tile>
    <rect width="60" height="40" fill="#fff" />
    {Array.from({ length: 7 }, (_, i) => (
      <rect key={i} y={(i * 40) / 6.5} width="60" height={40 / 13} fill="#B22234" />
    ))}
    <rect width="26" height={(40 / 13) * 7} fill="#3C3B6E" />
    {Array.from({ length: 5 }, (_, r) =>
      Array.from({ length: 6 }, (_, c) => (
        <circle key={`${r}-${c}`} cx={2.6 + c * 4.3 + (r % 2 ? 2.15 : 0)} cy={2.3 + r * 3.9} r="0.78" fill="#fff" />
      )),
    )}
  </Tile>
);

const AE = (
  <Tile>
    <rect width="60" height={40 / 3} fill="#00843D" />
    <rect y={40 / 3} width="60" height={40 / 3} fill="#fff" />
    <rect y={(40 / 3) * 2} width="60" height={40 / 3} fill="#000" />
    <rect width="15" height="40" fill="#FF0000" />
  </Tile>
);

const SA = (
  <Tile>
    <rect width="60" height="40" fill="#006C35" />
    {/* the shahada, drawn as script: this is a suggestion of the lettering, not the words */}
    <g stroke="#fff" strokeWidth="1.5" strokeLinecap="round" fill="none">
      <path d="M8 16h8M19 16c0-3 2-3 2 0M24 16c2-4 3 1 5-2M33 16h4M40 16c0-3 2-3 2 0M46 16h6" />
      <path d="M12 11c2-2 4 0 6-1M28 11c2-2 4 0 6-1M43 11c2-2 4 0 6-1" strokeWidth="1.1" />
    </g>
    <g fill="#fff">
      <rect x="10" y="26" width="36" height="1.9" rx="0.9" />
      <path d="M46 26.9l6-2.2v4.4z" />
      <rect x="8" y="24.4" width="2.4" height="5" rx="1.2" />
    </g>
  </Tile>
);

const PK = (
  <Tile>
    <rect width="60" height="40" fill="#01411C" />
    <rect width="15" height="40" fill="#fff" />
    <circle cx="36" cy="20" r="9.5" fill="#fff" />
    <circle cx="39.4" cy="18" r="8.2" fill="#01411C" />
    <path d={star(45.5, 13, 3.4)} fill="#fff" />
  </Tile>
);

export const FLAGS: Record<Market, ReactNode> = { CA, AU, UK: GB, US, AE, SA, PK };
