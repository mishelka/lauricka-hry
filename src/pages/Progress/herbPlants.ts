import herbPhotos from "./herbPhotosRaw.json";
import type { AtlasPhoto } from "./PlantDetail";

const credits: Partial<Record<string, AtlasPhoto>> = herbPhotos;
const urls = import.meta.glob<string>("./flower-photos/*-herb-flower.jpg", { eager: true, query: "?url", import: "default" });

const herbs = [
  ["mint", "Mäta klasnatá", "Mentha spicata", "Zúbkaté listy voňajú po mäte."],
  ["thyme", "Materina dúška", "Thymus serpyllum", "Rastie nízko pri zemi a má drobné ružovofialové kvety."],
  ["sage", "Šalvia lekárska", "Salvia officinalis", "Má sivasté listy a fialové kvety."],
  ["lemon-balm", "Medovka lekárska", "Melissa officinalis", "Keď pošúchaš list medzi prstami, zavonia po citróne."],
  ["chamomile", "Rumanček kamilkový", "Matricaria chamomilla", "Biele lupienky obklopujú vypuklý žltý stred."],
  ["basil", "Bazalka pravá", "Ocimum basilicum", "Nad širokými listami sa objavujú drobné kvety."],
  ["rosemary", "Rozmarín lekársky", "Salvia rosmarinus", "Jeho úzke listy pripomínajú ihličie."],
  ["oregano", "Pamajorán obyčajný", "Origanum vulgare", "Poznáš ho aj pod názvom oregano."],
  ["marjoram", "Majorán záhradný", "Origanum majorana", "Má drobné oválne listy a svetlé kvety."],
  ["chives", "Pažítka pobrežná", "Allium schoenoprasum", "Z dutých listov vyrastajú stonky s fialovými guľôčkami kvetov."],
] as const;

export const herbPlants = herbs.map(([id, name, latin, fact]) => {
  const photo = credits[id + "-herb-flower"];
  return { id: "herb-" + id, name, herb: { latin, facts: [fact], photos: photo ? [photo] : [],
    portrait: photo && urls["./flower-photos/" + photo.file] } };
});
