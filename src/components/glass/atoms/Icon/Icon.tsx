import s from "./Icon.module.scss";

const paths = {
  home: "M3 11 12 3l9 8v9h-6v-6H9v6H3z",
  play: "M8 5v14l11-7z",
  volume: "M3 9h4l5-4v14l-5-4H3z M16 9a4 4 0 0 1 0 6 M19 6a8 8 0 0 1 0 12",
  mute: "M3 9h4l5-4v14l-5-4H3z M16 9l5 6 M21 9l-5 6",
  trophy: "M8 4h8v6a4 4 0 0 1-8 0z M8 6H4v2a4 4 0 0 0 4 4 M16 6h4v2a4 4 0 0 1-4 4 M12 14v5 M8 20h8",
  person: "M16 8a4 4 0 1 1-8 0 4 4 0 0 1 8 0z M5 21v-2a7 5 0 0 1 14 0v2",
  plant: "M12 21v-8 M12 13c-5 0-8-3-8-7 5 0 8 2 8 7z M12 13c5 0 8-3 8-7-5 0-8 2-8 7z",
} as const;

export function Icon({ name, size }: { name: keyof typeof paths; size?: "s" | "m" | "l" | "xl" }) {
  return <svg className={s.root} data-size={size} aria-hidden="true" focusable="false" viewBox="0 0 24 24"
    fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d={paths[name]} />
  </svg>;
}
