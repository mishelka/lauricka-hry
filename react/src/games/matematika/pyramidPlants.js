import growth1 from './pyramid-plants/growth-01.webp';
import growth2 from './pyramid-plants/growth-02.webp';
import growth3 from './pyramid-plants/growth-03.webp';
import growth4 from './pyramid-plants/growth-04.webp';
import growth5 from './pyramid-plants/growth-05.webp';
import growth6 from './pyramid-plants/growth-06.webp';
import { getAtlasGrowthFrame } from './pyramidGrowthFrames.js';
import photos from './pyramidPlantPhotos.json';

const growthAtlases = [growth1, growth2, growth3, growth4, growth5, growth6];
const sprites = import.meta.glob(['./pyramid-plants/*.png', '!./pyramid-plants/flower-collection.png'], { eager: true, query: '?url', import: 'default' });
const photoUrls = import.meta.glob('./pyramid-plants/*.jpg', { eager: true, query: '?url', import: 'default' });

// Keep this order stable. Saved gardens assign earned plants to these slots in order.
const originalPlants = [
  {
    id: 'dandelion',
    name: 'Púpava lekárska',
    scientificName: 'Taraxacum officinale',
    source: 'https://www.drkresanek.sk/atlas-bylinka/pupava-lekarska',
    facts: [
      'Na jar ju nájdeš na lúkach, trávnikoch aj pri chodníkoch. Jej zubaté listy rastú v ružici pri zemi.',
      'Po odkvitnutí sa na vrchu stonky objaví biela guľa. Každý drobný plod má vlastný páperový padáčik, ktorý môže odniesť vietor.'
    ]
  },
  {
    id: 'daisy',
    name: 'Sedmokráska obyčajná',
    scientificName: 'Bellis perennis',
    source: 'https://botany.cz/cs/bellis-perennis/',
    facts: [
      'Žltý stred aj biely okraj tvoria drobné kvietky poskladané vedľa seba. Celé zoskupenie sa volá úbor.',
      'Listy rastú tesne pri zemi, takže sedmokráske sa darí aj na pravidelne kosených trávnikoch.'
    ]
  },
  {
    id: 'poppy',
    name: 'Mak vlčí',
    scientificName: 'Papaver rhoeas',
    source: 'https://botany.cz/cs/papaver-rhoeas/',
    facts: [
      'Na okrajoch polí môžeš v lete zazrieť jeho štyri tenké červené lupienky. Okolo stredu býva prstenec tmavých tyčiniek.',
      'Pred rozkvitnutím sa chlpatý zelený púčik skláňa k zemi. Po kvete zostane makovička plná drobných semien.'
    ]
  },
  {
    id: 'cornflower',
    name: 'Nevädza poľná',
    scientificName: 'Centaurea cyanus',
    source: 'https://botany.cz/cs/centaurea-cyanus/',
    facts: [
      'Rastie pri poliach, najmä tam, kde sa pestuje obilie. Na úzkej stonke má tenké, sivozelené listy.',
      'Na okraji modrého úboru sú väčšie kvietky v tvare drobných trúbok. Uprostred sú menšie kvietky natlačené tesne vedľa seba.'
    ]
  },
  {
    id: 'chicory',
    name: 'Čakanka obyčajná',
    scientificName: 'Cichorium intybus',
    source: 'https://botany.cz/cs/cichorium-intybus-intybus/',
    facts: [
      'Bledomodré kvety čakanky môžeš zazrieť popri cestách aj na suchých lúkach.',
      'Pri pohľade zblízka uvidíš na konci každej modrej časti kvetu päť drobných zúbkov.'
    ]
  },
  {
    id: 'violet',
    name: 'Fialka voňavá',
    scientificName: 'Viola odorata',
    source: 'https://botany.cz/cs/viola-odorata/',
    facts: [
      'Na jar rozkvitá pod kríkmi a na okrajoch lesov. Jej tmavofialové kvety príjemne voňajú.',
      'Listy pripomínajú srdiečka. Drobná ostroha za spodným lupienkom ukrýva nektár.'
    ]
  }
].map(plant => ({
  ...plant,
  sprite: sprites[`./pyramid-plants/${plant.id}.png`],
  photos: photos[plant.id].map((photo, index) => ({
    ...photo,
    src: photoUrls[`./pyramid-plants/${plant.id}-${index + 1}.jpg`]
  }))
}));

const illustratedPlants = [
  ["buttercup","Iskerník","Ranunculus"],
  ["red-clover","Ďatelina lúčna","Trifolium pratense"],
  ["forget-me-not","Nezábudka","Myosotis"],
  ["yarrow","Rebríček obyčajný","Achillea millefolium"],
  ["tulip","Tulipán","Tulipa"],
  ["iris","Kosatec","Iris"],
  ["sunflower","Slnečnica ročná","Helianthus annuus"],
  ["rose","Ruža","Rosa"],
  ["white-lily","Ľalia biela","Lilium candidum"],
  ["lavender","Levanduľa úzkolistá","Lavandula angustifolia"],
  ["peony","Pivonka","Paeonia"],
  ["columbine","Orlíček","Aquilegia"],
  ["crocus","Šafran","Crocus"],
  ["dahlia","Georgína","Dahlia"],
  ["ladys-slipper","Črievičník papučkový","Cypripedium calceolus"],
  ["edelweiss","Plesnivec alpínsky","Leontopodium alpinum"],
  ["pasqueflower","Poniklec","Pulsatilla"],
  ["gentian","Horec","Gentiana"],
  ["turks-cap-lily","Ľalia zlatohlavá","Lilium martagon"],
  ["crown-imperial","Korunkovka kráľovská","Fritillaria imperialis"],
  ["lotus","Lotos indický","Nelumbo nucifera"],
  ["himalayan-poppy","Himalájsky modrý mak","Meconopsis"],
  ["cattleya","Orchidea katleja","Cattleya"],
  ["passionflower","Mučenka","Passiflora"]
].map(([id, name, scientificName], index) => {
  const atlas = growthAtlases[Math.floor(index / 4)];
  const row = index % 4;
  const growthFrames = [1, 2, 3, 4].map(stage => getAtlasGrowthFrame(atlas, row, stage));
  return { id, name, scientificName, growthFrames, illustration: growthFrames[3] };
});

export const PYRAMID_PLANTS = [...originalPlants, ...illustratedPlants];
