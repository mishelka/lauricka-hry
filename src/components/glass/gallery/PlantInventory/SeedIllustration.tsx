import { useId } from "react";

type Shape = "slender" | "oval" | "kidney" | "wedge" | "winged" | "teardrop" | "spindle";
const paths: Record<Shape, string> = {
  slender: "M-3-18C3-21 7-13 6-5L2 17Q0 21-4 17L-7-5Q-8-13-3-18Z",
  oval: "M0-16C12-17 17-9 16 1S10 16 0 16-16 10-16 1-10-16 0-16Z",
  kidney: "M-7 14C-17 10-20-4-10-12-3-19 10-17 15-9c4 7-1 8-7 8-5 0-6 3-4 6 3 6-4 12-11 9Z",
  wedge: "M-10-14 11-14 8 4 2 17-5 15-10 4Z",
  winged: "M-3-19C14-18 17-7 14 2 11 11 5 17 0 19-9 14-13 4-12-6-12-13-9-17-3-19Z",
  teardrop: "M0-19C8-11 15-3 15 7 15 15 8 19 0 19S-15 15-15 7c0-10 7-18 15-26Z",
  spindle: "M0-23C5-17 9-10 8 0 7 9 2 18 0 23-5 17-8 9-8 0s3-17 8-23Z",
};
type Profile = readonly [Shape, number, number, string, string, ("fluff" | "tuft" | "wing" | "embryo" | "rib")?];
const profiles: Record<string, Profile> = {
  dandelion: ["slender", .66, .64, "#91603d", "#d0a76e", "fluff"],
  daisy: ["teardrop", .56, .8, "#a78360", "#d8b98d", "rib"],
  poppy: ["kidney", 1, .9, "#3d3b3c", "#777177"],
  cornflower: ["slender", 1.07, .83, "#9a7951", "#d5b684", "tuft"],
  chicory: ["wedge", .87, .83, "#8c694d", "#d3b083", "rib"],
  violet: ["teardrop", .77, .87, "#925d39", "#d39b66"],
  buttercup: ["wedge", 1.03, .76, "#776145", "#b99d65"],
  "red-clover": ["kidney", .8, .89, "#a77738", "#d6ac68"],
  "forget-me-not": ["teardrop", .76, .84, "#493b32", "#8a6a55"],
  yarrow: ["slender", .63, .85, "#8d795f", "#c2a883", "rib"],
  tulip: ["winged", .95, .82, "#7b5140", "#bc8c69", "wing"],
  iris: ["wedge", 1.22, .82, "#654734", "#ad8462"],
  sunflower: ["teardrop", .64, 1.04, "#393d3e", "#6a7074", "rib"],
  rose: ["wedge", 1, .78, "#ad7f54", "#dabc8c"],
  "white-lily": ["winged", .97, .96, "#a97851", "#d4ad80", "wing"],
  lavender: ["slender", .91, .79, "#49362b", "#876751"],
  peony: ["oval", .9, 1.02, "#45372f", "#866650"],
  columbine: ["oval", .68, 1, "#3c3938", "#776762"],
  crocus: ["oval", .81, .86, "#8f4e3a", "#ba7b57"],
  dahlia: ["slender", 1.01, 1.07, "#614838", "#967d68"],
  "ladys-slipper": ["spindle", .74, .96, "#9c6c42", "#dfb887", "embryo"],
  edelweiss: ["slender", .81, .75, "#8f785f", "#c4ab90", "tuft"],
  pasqueflower: ["slender", .82, .67, "#795740", "#b89966", "fluff"],
  gentian: ["winged", .65, .86, "#946244", "#c29773", "wing"],
  "turks-cap-lily": ["winged", .94, 1, "#94633e", "#caa67a", "wing"],
  "crown-imperial": ["winged", 1.02, .87, "#9f6842", "#dbb180", "wing"],
  lotus: ["oval", .93, 1.08, "#634b37", "#978264"],
  "himalayan-poppy": ["kidney", .8, 1, "#5d4534", "#9d7e63"],
  cattleya: ["spindle", .57, 1, "#af7b49", "#edd0a3", "embryo"],
  passionflower: ["teardrop", .81, .88, "#543b2d", "#97745a", "rib"],
};
export function SeedIllustration({ plantId }: { plantId: string }) {
  const gradient = useId();
  const [shape, sx, sy, dark, light, detail] = profiles[plantId] ?? profiles.daisy;
  return <svg viewBox="0 0 64 64" aria-hidden="true" focusable="false">
    <defs><linearGradient id={gradient} x1="0%" y1="0%" x2="95%" y2="100%">
      <stop stopColor={light} /><stop offset="1" stopColor={dark} />
    </linearGradient></defs>
    <g transform={`translate(32 ${detail === "fluff" ? 45 : detail === "tuft" ? 39 : 32}) scale(${sx} ${sy})`}>
      <path d={paths[shape]} fill={`url(#${gradient})`} stroke={dark} strokeWidth="1.5" />
      {detail === "fluff" && <path d="M0-18V-44m0 0-17-13m17 13-9-15m9 15v-16m0 16 9-15m-9 15 17-13" fill="none" stroke="#ae9676" strokeWidth="1.5" />}
      {detail === "tuft" && <path d="m-4-16-5-13m7 11-3-15m6 15 1-16m1 16 5-12m-5 14 9-10" fill="none" stroke={dark} strokeWidth="1.3" />}
      {detail === "wing" && <path d="M0-11c7 3 8 12 0 21-7-5-7-16 0-21Z" fill={dark} opacity=".65" />}
      {detail === "embryo" && <ellipse cy="1" rx="4" ry="6" fill={dark} />}
      {detail === "rib" && <path d="M-5-10Q-9 1 0 14M0-13Q-3 0 2 13M5-11Q6 1 4 9" fill="none" stroke={light} strokeWidth="1.2" />}
      {!detail && <path d="M-6-7q4-5 8-3" stroke={light} strokeWidth="1.3" fill="none" strokeLinecap="round" />}
    </g>
  </svg>;
}
