import s from "./Icon.module.scss";

// Glass reference glyphs: Figma Make, Detský herný portál, src/Icon.tsx.
const glyphs = {
  arrow: <path d="m15 18-6-6 6-6M9 12h11" />,
  backspace: <path d="M9 5h12v14H9l-7-7ZM12 9l6 6m0-6-6 6" />,
  book: <path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H11v16H6.5A2.5 2.5 0 0 0 4 21.5zM20 5.5A2.5 2.5 0 0 0 17.5 3H13v16h4.5a2.5 2.5 0 0 1 2.5 2.5z" />,
  calculator: <><rect x="5" y="3" width="14" height="18" rx="3" /><path d="M9 7h6M9 12h.01M15 12h.01M9 16h.01M15 16h.01" /></>,
  check: <path d="m5 12 4 4L19 6" />,
  chevron: <path d="m9 18 6-6-6-6" />,
  close: <path d="m6 6 12 12M18 6 6 18" />,
  game: <path d="M8.5 8.5h-3A3.5 3.5 0 0 0 2 12v2a4 4 0 0 0 7.1 2.5l1.2-1.5h3.4l1.2 1.5A4 4 0 0 0 22 14v-2a3.5 3.5 0 0 0-3.5-3.5h-3M7 11v4M5 13h4M17 12h.01M19 15h.01" />,
  home: <path d="m3 11 9-8 9 8M5 10v11h14V10M9 21v-6h6v6" />,
  lock: <><rect x="4" y="10" width="16" height="11" rx="3" /><path d="M8 10V7a4 4 0 0 1 8 0v3M12 14v3" /></>,
  mail: <><rect x="3" y="5" width="18" height="14" rx="2" /><path d="m3 7 9 6 9-6" /></>,
  menu: <path d="M4 6h16M4 12h16M4 18h16" />,
  music: <><path d="M9 18V5l11-2v13" /><circle cx="6" cy="18" r="3" /><circle cx="17" cy="16" r="3" /></>,
  move: <path d="M4 12h15m-6-6 6 6-6 6" />,
  plant: <path d="M12 21v-9M12 15C6 15 3 12 3 6c6 0 9 3 9 9ZM12 12c0-5 3-8 9-8 0 5-3 8-9 8Z" />,
  play: <path d="m9 7 8 5-8 5z" />,
  refresh: <path d="M20 7v5h-5M19 12a7 7 0 1 1-2-5" />,
  smile: <><circle cx="12" cy="12" r="9" /><path d="M8.5 14a4 4 0 0 0 7 0M9 9.5h.01M15 9.5h.01" /></>,
  star: <path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2-5.6-3-5.6 3 1.1-6.2L3 9.6l6.2-.9z" />,
  trophy: <path d="M8 4h8v5a4 4 0 0 1-8 0zM12 13v4M8 21h8M10 17h4M8 6H4v2a4 4 0 0 0 4 4M16 6h4v2a4 4 0 0 1-4 4" />,
  user: <><circle cx="12" cy="8" r="4" /><path d="M4 21a8 8 0 0 1 16 0" /></>,
  volume: <path d="M11 5 6.5 9H3v6h3.5l4.5 4zM15 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11" />,
  "watering-can": <><path d="M6.5 11h-2a2.5 2.5 0 0 0 0 5h2M8.5 9V6.5h4.5V9" /><path fill="var(--watering-can-fill, none)" d="M6.5 9h9v3l5-4.5L22 9l-6.5 7v.5a2 2 0 0 1-2 2h-5a2 2 0 0 1-2-2Z" /></>,
  // Local preview uses an explicit muted variant.
  mute: <path d="M11 5 6.5 9H3v6h3.5l4.5 4zM16 9l5 6m0-6-5 6" />,
} as const;

export type IconName = keyof typeof glyphs;
export const iconNames = Object.keys(glyphs) as IconName[];

export function Icon({ name, size }: { name: IconName; size?: "s" | "m" | "l" | "xl" }) {
  return <svg className={s.root} data-size={size} aria-hidden="true" focusable="false" viewBox="0 0 24 24"
    fill="none" stroke="currentColor" strokeWidth="2.25" strokeLinecap="round" strokeLinejoin="round">
    {glyphs[name]}
  </svg>;
}
