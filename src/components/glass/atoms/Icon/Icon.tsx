import s from "./Icon.module.scss";

// Glass glyphs use a shared 24 × 24 grid and rounded strokes.
// Unchanged glyphs come from the Detský herný portál Make prototype.
const glyphs = {
  arrow: <path d="m15 18-6-6 6-6M9 12h11" />,
  backspace: <><path d="M9.8 5h9.7A2.5 2.5 0 0 1 22 7.5v9a2.5 2.5 0 0 1-2.5 2.5H9.8a3 3 0 0 1-2.2-1L2.7 13a1.5 1.5 0 0 1 0-2l4.9-5a3 3 0 0 1 2.2-1Z" /><path d="m12 9.5 5 5m0-5-5 5" /></>,
  book: <><path d="M12 6.7a6.7 6.7 0 0 0-5.8-2.9H5A2 2 0 0 0 3 5.8v12.4a1.4 1.4 0 0 0 1.7 1.4c3-.5 5.3.1 7.3 1.6 2-1.5 4.3-2.1 7.3-1.6a1.4 1.4 0 0 0 1.7-1.4V5.8a2 2 0 0 0-2-2h-1.2A6.7 6.7 0 0 0 12 6.7Zm0 0v14.5" /><path d="M6.5 8.5c1-.1 1.8.1 2.5.5m6 .1c.7-.5 1.5-.7 2.5-.6" /></>,
  calculator: <><rect x="5" y="3" width="14" height="18" rx="3" /><path d="M9 7h6M9 12h.01M15 12h.01M9 16h.01M15 16h.01" /></>,
  check: <path d="m5 12 4 4L19 6" />,
  chevron: <path d="m9 18 6-6-6-6" />,
  close: <path d="m6 6 12 12M18 6 6 18" />,
  game: <><path d="M8.1 6.8h7.8c2.8 0 4.3 1.5 5 4.1l1 4.3c.4 1.7-.4 3.2-1.8 3.7-1.4.5-2.5-.2-3.5-1.4l-.9-1.1a2 2 0 0 0-1.5-.7H9.8c-.6 0-1.1.3-1.5.7l-.9 1.1c-1 1.2-2.1 1.9-3.5 1.4-1.4-.5-2.2-2-1.8-3.7l1-4.3c.7-2.6 2.2-4.1 5-4.1Z" /><path d="M7.4 9.9v4.3m-2.1-2.1h4.2" /><circle cx="16" cy="12.8" r="1.08" fill="currentColor" stroke="none" /><circle cx="18.5" cy="10.6" r="1.08" fill="currentColor" stroke="none" /></>,
  home: <path d="M3.3 11.6l7.2-7.3a2.1 2.1 0 0 1 3 0l7.2 7.3M5.2 10.1v8.2a2 2 0 0 0 2 2h2.2v-4.1a2.6 2.6 0 0 1 5.2 0v4.1h2.2a2 2 0 0 0 2-2v-8.2" />,
  infinity: <path strokeWidth="2.7" d="M12 12C9.7 9.4 8.5 8.4 6.5 8.4a3.6 3.6 0 1 0 0 7.2c2 0 3.2-1 5.5-3.6 2.3-2.8 3.8-4.5 6-4.5a4.5 4.5 0 1 1 0 9c-2.2 0-3.7-1.7-6-4.5Z" />,
  lock: <><rect x="4" y="10" width="16" height="11" rx="3" /><path d="M8 10V7a4 4 0 0 1 8 0v3M12 14v3" /></>,
  mail: <><rect x="3" y="5" width="18" height="14" rx="2" /><path d="m3 7 9 6 9-6" /></>,
  menu: <path d="M4 6h16M4 12h16M4 18h16" />,
  music: <><path d="M9 18V5l11-2v13" /><circle cx="6" cy="18" r="3" /><circle cx="17" cy="16" r="3" /></>,
  move: <path d="M4 12h15m-6-6 6 6-6 6" />,
  plant: <path d="M12 21v-9M12 15C6 15 3 12 3 6c6 0 9 3 9 9ZM12 12c0-5 3-8 9-8 0 5-3 8-9 8Z" />,
  play: <path d="M7 4.8 21.3 12 7 19.2Z" fill="currentColor" />,
  "play-outline": <path d="M8 5.5 18 12 8 18.5Z" />,
  refresh: <path d="M20.2 9a8.6 8.6 0 1 0 .1 5.7M20.2 4.6V9h-4.4" />,
  smile: <><circle cx="12" cy="12" r="9" /><path d="M8.5 14a4 4 0 0 0 7 0M9 9.5h.01M15 9.5h.01" /></>,
  star: <path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2-5.6-3-5.6 3 1.1-6.2L3 9.6l6.2-.9z" />,
  trophy: <path d="M8 4h8v5a4 4 0 0 1-8 0zM12 13v4M8 21h8M10 17h4M8 6H4v2a4 4 0 0 0 4 4M16 6h4v2a4 4 0 0 1-4 4" />,
  user: <><circle cx="12" cy="8" r="4" /><path d="M4 21a8 8 0 0 1 16 0" /></>,
  volume: <path d="M11 5 6.5 9H3v6h3.5l4.5 4zM15 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11" />,
  "watering-can": <>
    <path d="M7.2 9.8H5.4a3.1 3.1 0 0 0 0 6.2h1.8" />
    <path d="M7.1 9.2h1.2V7.8a1 1 0 0 1 1-1h2.5a1 1 0 0 1 1 1v1.4h.3a2.1 2.1 0 0 1 2.1 2.1l3.3-2.7a.8.8 0 0 1 1.1.1l.8 1a.8.8 0 0 1-.1 1.1l-5.1 4.1v1.9a2.2 2.2 0 0 1-2.2 2.2H7.8a2.2 2.2 0 0 1-2.2-2.2v-6a1.6 1.6 0 0 1 1.5-1.6Z" fill="currentColor" stroke="none" />
    <path d="M19.2 12.5c2.1.15 3.4 2.05 3.6 4.5m-4.4-2.5c1.25.65 1.8 1.7 1.7 3.35" strokeWidth="1.5" />
  </>,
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
