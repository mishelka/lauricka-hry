import { Card, Typography } from "../../atoms";
import { inventory } from "./plantInventory";
import { SeedIllustration } from "./SeedIllustration";
import s from "./PlantInventory.module.scss";

const refs = [
  ["Púpava · Flora of New Zealand", "https://www.nzflora.info/factsheet/taxon/Taraxacum-officinale.html"],
  ["Mak · University of Southampton", "https://eprints.soton.ac.uk/462490/1/431555.pdf#page=186"],
  ["Nevädza · SeedImages", "https://idtools.org/seedimages/index.cfm?entityID=61467&packageID=2289"],
  ["Čakanka · Kew", "https://powo.science.kew.org/taxon/urn%3Alsid%3Aipni.org%3Anames%3A194533-1/general-information"],
  ["Ďatelina · SeedImages", "https://idtools.org/tools/2134/index.cfm?entityID=61520&packageID=2289"],
  ["Slnečnica · SeedImages", "https://idtools.org/seedimages/index.cfm?entityID=61397&packageID=2289"],
  ["Orchidey · Kew", "https://www.kew.org/read-and-watch/orchid-seeds-natures-tiny-treasures"],
] as const;

export function PlantInventory() {
  return <div className={s.root}>
    <Typography as="h2" variant="heading">Obrázky rastliniek</Typography>
    <Typography>{inventory.length} rastliniek v poradí hry, každá od semienka po plný kvet.</Typography>
    <Typography>Semienka sú zväčšené a kreslené podľa typického tvaru; nie sú na spoločnej mierke. Pri druhoch určených len rodom ide o schematické návrhy.</Typography>
    <details className={s.sources}><summary>Podklady k tvarom semien</summary>
      <ul>{refs.map(([label, url]) => <li key={url}><a href={url}>{label}</a></li>)}</ul>
    </details>
    {inventory.map((plant, index) => <Card key={plant.id} data-plant={plant.id} aria-labelledby={plant.id + "-title"}>
      <header className={s.header}>
        <h3 id={plant.id + "-title"} className={s.title}>{index + 1}. {plant.name}</h3>
        <span className={s.scientific} lang="la">{plant.scientific}</span>
      </header>
      <ul className={s.stages} aria-label={`Obrázky rastu: ${plant.name}`}>
        <li className={s.tile}>
          <div className={s.seed}><SeedIllustration plantId={plant.id} /></div>
          <span>Semienko</span>
        </li>
        {plant.frames.map(({ label, frame }) => <li key={label} className={s.tile}>
          <span className={s.sprite} aria-hidden="true" style={{
            backgroundImage: `url("${frame.src}")`, backgroundSize: frame.size, backgroundPosition: frame.position,
          }} />
          <span>{label}</span>
        </li>)}
      </ul>
      {!plant.hasOwnSprite && <p className={s.note}>Prvé tri medzistavy sú v súčasnej hre spoločné. Plný kvet má vlastnú ilustráciu.</p>}
      {plant.photos.length > 0 && <details className={s.sources}><summary>Referenčné fotografie</summary>
        <div className={s.photos}>{plant.photos.map(photo => <figure key={photo.source} className={s.photo}>
          <img alt={photo.alt} src={photo.src} loading="lazy" />
          <figcaption><a href={photo.source}>{photo.author}</a> · <a href={photo.licenseUrl}>{photo.license}</a> · náhľad</figcaption>
        </figure>)}</div>
      </details>}
    </Card>)}
  </div>;
}
