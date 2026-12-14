import { useId, useLayoutEffect, useRef, useState } from "react";
import { FloatingButton, Icon } from "../../components/glass/atoms";
import { flowerFacts, type FlowerName } from "./flowerFacts";
import seedPhotos from "./seedPhotos.json";
import buttercupSeed from "./buttercup-seed.webp";
import photos from "./flowerPhotos.json";
import s from "./PlantDetail.module.scss";

const photoUrls = import.meta.glob<string>(["./flower-photos/*.webp", "./flower-photos/*.jpg", "./seed-photos/*.jpg"], { eager: true, query: "?url", import: "default" });
export type AtlasPhoto = { file: string; taxon: string; author: string; license: string; licenseUrl?: string | null; source: string };
const seedCatalog: Partial<Record<string, AtlasPhoto>> = seedPhotos;

export function PlantDetail({ flower, plantId, index, extra, onClose }: { flower: string; plantId: string; index?: number; extra?: { latin: string; facts: string[]; photos: AtlasPhoto[] }; onClose: () => void }) {
  const title = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  const start = useRef<{ x: number; y: number } | null>(null);
  const [active, select] = useState(0);
  const info = extra ?? flowerFacts[flower as FlowerName];
  const images = extra?.photos ?? (index === undefined ? [] : photos[index] ?? []);
  const count = images.length + 1;
  const isSeed = active === images.length;
  const photo = isSeed ? seedCatalog[plantId] : images[active];
  const url = photo && (plantId === "buttercup" && isSeed ? buttercupSeed : photoUrls[(isSeed ? "./seed-photos/" : "./flower-photos/") + photo.file]);
  const slideName = isSeed ? "Semiačko" : `Fotka ${active + 1}`;

  useLayoutEffect(() => {
    const element = dialog.current;
    if (element && !element.open) element.showModal();
  }, []);

  function step(direction: -1 | 1) {
    select(current => (current + direction + count) % count);
  }

  return <dialog ref={dialog} className={s.root} aria-labelledby={title} onClose={onClose} onKeyDown={event => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
      event.preventDefault();
      step(event.key === "ArrowLeft" ? -1 : 1);
    }
  }}>
    <header className={s.header}>
      <div><p className={s.kicker}>Atlas záhradky</p><h3 id={title}>{flower}</h3>
        {info && <p className={s.latin} lang="la">{info.latin}</p>}
      </div>
      <FloatingButton size="compact" variant="tinted" autoFocus label="Zavrieť detail"
        icon={<Icon name="close" />} onClick={() => dialog.current?.close()} />
    </header>
    <div className={s.body}>
      <section aria-label={`Galéria: ${flower}`} aria-roledescription="karusel">
        <div className={s.frame} onTouchStart={event => {
          const point = event.touches[0];
          start.current = event.touches.length === 1 && point.clientX >= 36 && point.clientX <= window.innerWidth - 36
            ? { x: point.clientX, y: point.clientY } : null;
        }} onTouchCancel={() => { start.current = null; }} onTouchEnd={event => {
          const origin = start.current;
          start.current = null;
          const point = event.changedTouches[0];
          if (!origin || !point || event.touches.length) return;
          const dx = point.clientX - origin.x;
          if (Math.abs(dx) >= 48 && Math.abs(dx) > Math.abs(point.clientY - origin.y) * 1.5) step(dx < 0 ? 1 : -1);
        }}>
          {photo && url ? <img key={photo.file} src={url} alt={isSeed ? `Semiačko: ${photo.taxon}` : `${flower} (${photo.taxon})`} draggable={false} />
            : <p className={s.missingPhoto}>Fotografia semiačka zatiaľ nie je k dispozícii.</p>}
          <FloatingButton className={s.prev} size="compact" variant="tinted" label="Predchádzajúci záber"
            icon={<Icon name="chevron" />} onClick={() => step(-1)} disabled={count < 2} />
          <FloatingButton className={s.next} size="compact" variant="tinted" label="Nasledujúci záber"
            icon={<Icon name="chevron" />} onClick={() => step(1)} disabled={count < 2} />
        </div>
        <div className={s.navigation}>
          <div className={s.dots} role="group" aria-label="Vyber záber">
            {Array.from({ length: count }, (_, slot) => <button key={slot} type="button" onClick={() => select(slot)}
              aria-label={slot === images.length ? "Zobraziť semiačko" : `Zobraziť fotku ${slot + 1}`}
              aria-current={slot === active || undefined}><span /></button>)}
          </div>
          <p className={s.count} role="status"><span className={s.srOnly}>{slideName}: </span>{active + 1} / {count}</p>
        </div>
        <p className={s.credit}>{photo ? <>
          {isSeed && <>Semiačko · </>}
          {photo.taxon !== info?.latin && <><i lang="la">{photo.taxon}</i>{" · "}</>}
          <a href={photo.source} target="_blank" rel="noreferrer">{photo.author || "iNaturalist"}</a>{" · "}
          {photo.licenseUrl ? <a href={photo.licenseUrl} target="_blank" rel="noreferrer">{photo.license}</a> : photo.license}
        </> : null}</p>
      </section>
      {info && <section className={s.facts} aria-label="Zaujímavosti">
        <span className={s.mark}><Icon name="plant" /></span><h4>Zaujímavosti</h4>
        <ul>{info.facts.map(fact => <li key={fact}>{fact}</li>)}</ul>
        <a href={`https://www.inaturalist.org/taxa/search?q=${encodeURIComponent(info.latin)}`} target="_blank" rel="noreferrer">
          Viac v atlase iNaturalist <Icon name="chevron" size="s" />
        </a>
      </section>}
    </div>
  </dialog>;
}
