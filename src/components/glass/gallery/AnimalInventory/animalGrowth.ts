const mammals = ["Vajíčko (bunka)", "Embryo", "Novorodené mláďa", "Malé mláďa", "Zvedavé mláďa", "Odvážne mláďa", "Dospievajúce zviera", "Takmer dospelé", "Dospelé zviera"] as const;
const hatchers = ["Vajíčko", "Embryo", "Liahnutie", "Čerstvo vyliahnuté", "Malé mláďa", "Staršie mláďa", "Dospievajúce zviera", "Takmer dospelé", "Dospelé zviera"] as const;
const insect = ["Vajíčko", "Embryo", "Čerstvo vyliahnutá larva", "Mladá larva", "Dorastená larva", "Kukla", "Dozrievajúca kukla", "Mladý mravec", "Dospelý mravec"] as const;

export const animalGrowth = {
  ant: insect, mouse: mammals, rabbit: mammals, chameleon: hatchers,
  otter: mammals, peacock: hatchers, lynx: mammals, elephant: mammals, lion: mammals,
} as const;
export type AnimalId = keyof typeof animalGrowth;

export const growthAtlases: Record<AnimalId, string> = {
  ant: new URL("./assets/growth-ant.webp", import.meta.url).href,
  mouse: new URL("./assets/growth-mouse.webp", import.meta.url).href,
  rabbit: new URL("./assets/growth-rabbit.webp", import.meta.url).href,
  chameleon: new URL("./assets/growth-chameleon.webp", import.meta.url).href,
  otter: new URL("./assets/growth-otter.webp", import.meta.url).href,
  peacock: new URL("./assets/growth-peacock.webp", import.meta.url).href,
  lynx: new URL("./assets/growth-lynx.webp", import.meta.url).href,
  elephant: new URL("./assets/growth-elephant.webp", import.meta.url).href,
  lion: new URL("./assets/growth-lion.webp", import.meta.url).href,
};

export function gridPosition(index: number) {
  return `${50 * (index % 3)}% ${50 * Math.floor(index / 3)}%`;
}
