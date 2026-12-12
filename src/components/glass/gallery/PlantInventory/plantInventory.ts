// Snapshot of the current game level order; only asset references, not old game code.
import flowers from "../../../../../react/src/games/matematika/pyramid-plants/flower-collection.png";
import photos from "../../../../../react/src/games/matematika/pyramidPlantPhotos.json";

const sprites = import.meta.glob<string>("../../../../../react/src/games/matematika/pyramid-plants/*.png", { eager: true, query: "?url", import: "default" });
const photoUrls = import.meta.glob<string>("../../../../../react/src/games/matematika/pyramid-plants/*.jpg", { eager: true, query: "?url", import: "default" });
const assetRoot = "../../../../../react/src/games/matematika/pyramid-plants/";
const original = [
  [
    "dandelion",
    "Púpava lekárska",
    "Taraxacum officinale"
  ],
  [
    "daisy",
    "Sedmokráska obyčajná",
    "Bellis perennis"
  ],
  [
    "poppy",
    "Mak vlčí",
    "Papaver rhoeas"
  ],
  [
    "cornflower",
    "Nevädza poľná",
    "Centaurea cyanus"
  ],
  [
    "chicory",
    "Čakanka obyčajná",
    "Cichorium intybus"
  ],
  [
    "violet",
    "Fialka voňavá",
    "Viola odorata"
  ]
] as const;
const illustrated = [
  [
    "buttercup",
    "Iskerník",
    "Ranunculus"
  ],
  [
    "red-clover",
    "Ďatelina lúčna",
    "Trifolium pratense"
  ],
  [
    "forget-me-not",
    "Nezábudka",
    "Myosotis"
  ],
  [
    "yarrow",
    "Rebríček obyčajný",
    "Achillea millefolium"
  ],
  [
    "tulip",
    "Tulipán",
    "Tulipa"
  ],
  [
    "iris",
    "Kosatec",
    "Iris"
  ],
  [
    "sunflower",
    "Slnečnica ročná",
    "Helianthus annuus"
  ],
  [
    "rose",
    "Ruža",
    "Rosa"
  ],
  [
    "white-lily",
    "Ľalia biela",
    "Lilium candidum"
  ],
  [
    "lavender",
    "Levanduľa úzkolistá",
    "Lavandula angustifolia"
  ],
  [
    "peony",
    "Pivonka",
    "Paeonia"
  ],
  [
    "columbine",
    "Orlíček",
    "Aquilegia"
  ],
  [
    "crocus",
    "Šafran",
    "Crocus"
  ],
  [
    "dahlia",
    "Georgína",
    "Dahlia"
  ],
  [
    "ladys-slipper",
    "Črievičník papučkový",
    "Cypripedium calceolus"
  ],
  [
    "edelweiss",
    "Plesnivec alpínsky",
    "Leontopodium alpinum"
  ],
  [
    "pasqueflower",
    "Poniklec",
    "Pulsatilla"
  ],
  [
    "gentian",
    "Horec",
    "Gentiana"
  ],
  [
    "turks-cap-lily",
    "Ľalia zlatohlavá",
    "Lilium martagon"
  ],
  [
    "crown-imperial",
    "Korunkovka kráľovská",
    "Fritillaria imperialis"
  ],
  [
    "lotus",
    "Lotos indický",
    "Nelumbo nucifera"
  ],
  [
    "himalayan-poppy",
    "Himalájsky modrý mak",
    "Meconopsis"
  ],
  [
    "cattleya",
    "Orchidea katleja",
    "Cattleya"
  ],
  [
    "passionflower",
    "Mučenka",
    "Passiflora"
  ]
] as const;

export const inventory = [...original, ...illustrated].map(([id, name, scientific], index) => {
  const hasOwnSprite = index < original.length;
  const sprite = sprites[assetRoot + (hasOwnSprite ? id : "daisy") + ".png"];
  const illustrationIndex = index - original.length;
  const finalFrame = hasOwnSprite
    ? { src: sprite, size: "200% 200%", position: "100% 100%" }
    : { src: flowers, size: "600% 400%", position: `${illustrationIndex % 6 * 20}% ${Math.floor(illustrationIndex / 6) * 100 / 3}%` };
  const existingPhotos = (photos[id as keyof typeof photos] ?? []).map((photo, photoIndex) => ({
    ...photo, src: photoUrls[assetRoot + id + "-" + (photoIndex + 1) + ".jpg"],
  }));
  return {
    id, name, scientific, hasOwnSprite, photos: existingPhotos,
    frames: [
      { label: "Prvé lístky", frame: { src: sprite, size: "200% 200%", position: "0 0" } },
      { label: "Púčik", frame: { src: sprite, size: "200% 200%", position: "100% 0" } },
      { label: "Rozkvitnutý kvietok", frame: { src: sprite, size: "200% 200%", position: "0 100%" } },
      { label: "V plnom kvete", frame: finalFrame },
    ],
  };
});
