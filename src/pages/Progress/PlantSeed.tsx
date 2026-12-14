import { useId } from "react";
import buttercupSeed from "./buttercup-seed.webp";
import type { FlowerName } from "./flowerFacts";

const outlines = {
  tuft: "M30 32C37 32 37 37 35 43L33 57Q31 61 28 57L25 44Q22 35 30 32Z",
  plume: "M33 29C42 29 45 38 39 48L33 58Q30 62 26 56L22 47C17 38 23 30 33 29Z",
  ribbed: "M34 10C45 10 50 24 44 40L37 54Q31 62 25 54L18 43C10 26 18 10 34 10Z",
  kidney: "M17 17C33 6 53 14 54 30C55 45 45 53 37 47C32 43 28 44 20 47C11 50 6 44 8 34Q9 24 17 17Z",
  pear: "M31 7Q38 10 45 24C58 46 46 57 32 57C16 57 9 44 17 30Q23 18 31 7Z",
  oval: "M38 10C50 14 53 25 49 40C45 54 33 59 22 54C10 48 9 36 14 24C19 12 28 7 38 10Z",
  winged: "M16 11Q30 5 51 19Q60 33 49 47Q36 58 16 56L8 42Q8 25 16 11Z",
  slender: "M39 5Q48 7 44 22L32 52Q29 61 23 58Q16 56 19 48L31 15Q34 6 39 5Z",
  striped: "M33 5C49 11 52 33 42 49Q36 57 25 59C15 49 14 23 23 12Z",
  pitted: "M36 7C51 10 53 27 47 43C41 58 25 62 16 49C8 36 19 11 36 7Z",
} as const;

const seeds: Record<Exclude<FlowerName, "Iskerník">, [keyof typeof outlines, string, string]> = {
  "Púpava lekárska": ["tuft", "#a57856", "#4e392a"],
  "Sedmokráska obyčajná": ["ribbed", "#c2a47a", "#68523c"],
  "Mak vlčí": ["kidney", "#877a87", "#342a38"],
  "Nevädza poľná": ["plume", "#b29078", "#4a3c35"],
  "Čakanka obyčajná": ["ribbed", "#bc9a66", "#6a4933"],
  "Fialka voňavá": ["pear", "#d6a780", "#6c4030"],
  "Ďatelina lúčna": ["kidney", "#e2b56b", "#805364"],
  "Nezábudka": ["oval", "#836455", "#352b23"],
  "Rebríček obyčajný": ["slender", "#ccad83", "#765e44"],
  "Tulipán": ["winged", "#d0a181", "#8f5a3e"],
  "Kosatec": ["pear", "#bf8757", "#69402b"],
  "Slnečnica ročná": ["striped", "#a49b8b", "#2d2c2a"],
  "Ruža": ["oval", "#dbc295", "#866343"],
  "Ľalia biela": ["winged", "#e5bf91", "#996c4a"],
  "Levanduľa úzkolistá": ["oval", "#8a6b5b", "#392b27"],
  "Pivonka": ["oval", "#857283", "#292131"],
  "Orlíček": ["pitted", "#7d726a", "#302624"],
  "Šafran": ["pear", "#c29068", "#6a4836"],
  "Georgína": ["slender", "#a58868", "#514234"],
  "Črievičník papučkový": ["slender", "#e4bf8c", "#936a4c"],
  "Plesnivec alpínsky": ["tuft", "#ad9072", "#655848"],
  "Poniklec": ["plume", "#ac9373", "#634b3a"],
  "Horec": ["winged", "#c5a382", "#77503c"],
  "Ľalia zlatohlavá": ["winged", "#d3a371", "#8a583f"],
  "Korunkovka kráľovská": ["winged", "#ddaf81", "#9a623e"],
  "Lotos indický": ["oval", "#9a7e62", "#3c3228"],
  "Himalájsky modrý mak": ["kidney", "#978178", "#49362f"],
  "Orchidea katleja": ["slender", "#e5cc9a", "#a78056"],
  "Mučenka": ["pitted", "#9a7e6e", "#3b2a26"],
};

export function PlantSeedCredit({ flower }: { flower: string }) {
  if (flower !== "Iskerník") return null;
  return (
    <span className="flower-seed-credit">
      Foto nažky: <a href="https://commons.wikimedia.org/wiki/File:Ranunculus_acris_subsp._acris_sl27.jpg" target="_blank" rel="noreferrer">Stefan.lefnaer</a>
      {" · "}<a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noreferrer">CC BY-SA 4.0</a> · výrez
    </span>
  );
}

export function PlantSeed({ flower }: { flower: string }) {
  const id = useId();
  if (flower === "Iskerník") return <img className="flower-seed-art" src={buttercupSeed} alt="" />;

  const [shape, light, dark] = seeds[flower as keyof typeof seeds] ?? seeds["Sedmokráska obyčajná"];
  const tuft = shape === "tuft" || shape === "plume";
  return (
    <svg className="flower-seed-art" viewBox="0 0 64 64" aria-hidden="true">
      <defs>
        <radialGradient id={id} cx=".3" cy=".25" r=".82">
          <stop stopColor={light} />
          <stop offset="1" stopColor={dark} />
        </radialGradient>
        <clipPath id={`${id}-skin`}><path d={outlines[shape]} /></clipPath>
      </defs>
      {tuft && (
        <path d="M31 35Q27 18 13 12M31 35Q26 18 19 7M31 35Q27 18 26 4M31 35Q34 16 34 4M31 35Q39 17 42 7M31 35Q43 19 49 10M31 35Q46 21 54 17" fill="none" stroke="#e0c69d" strokeWidth="1.6" strokeLinecap="round" />
      )}
      <path d={outlines[shape]} fill={`url(#${id})`} stroke={dark} strokeWidth=".85" />
      <g clipPath={`url(#${id}-skin)`}>
        {shape === "striped" ? (
          <path d="M30 5Q20 27 26 60M37 6Q40 30 32 57" fill="none" stroke="#ded1b4" strokeWidth="2.8" opacity=".85" />
        ) : shape === "ribbed" || shape === "winged" || shape === "slender" ? (
          <path d="M22 9Q22 37 29 58M32 7Q34 31 32 59M43 7Q44 25 35 57" fill="none" stroke="#fff0c9" strokeWidth="1.15" opacity=".37" />
        ) : null}
        {shape === "pitted" || shape === "kidney" ? (
          <path d="M19 21h.4m7 4h.4m9-7h.4m11 4h.4M18 34h.4m12 1h.4m11-5h.4m7 8h.4M26 48h.4m10-7h.4m6 8h.4" fill="none" stroke={dark} strokeWidth="2.2" strokeLinecap="round" opacity=".7" />
        ) : (
          <path d="M21 27q3-8 9-10M24 31l1-2" fill="none" stroke="#fff4d5" strokeWidth="1.4" strokeLinecap="round" opacity=".52" />
        )}
      </g>
    </svg>
  );
}
