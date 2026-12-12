import { useRef, useState } from "react";
import { Button, FloatingButton, Icon } from "../../atoms";
import { ContinueGameCard } from "../../molecules/ContinueGameCard";
import s from "./ContinueGameSample.module.scss";

const robotArt = new URL("./assets/continue-robots.webp", import.meta.url).href;
const flowerArt = new URL("../../../../../react/src/games/matematika/pyramid-plants/flower-collection.png", import.meta.url).href;
const previews = {
  multiply: { title: "Násobenie a delenie", description: "Precvičuj malú násobilku", progress: 35, tone: "math", position: "0% 50%" },
  words: { title: "Vybrané slová", description: "Precvičuj slová, v ktorých píšeme y", progress: 56, tone: "words", position: "50% 50%" },
  flowers: { title: "Kvietky", description: "Vypestuj si kvietky s násobilkou", progress: 20, tone: "flowers", position: "50% 50%" },
  addition: { title: "Plus a mínus", description: "Precvičuj sčítanie a odčítanie", progress: 20, tone: "math", position: "100% 50%" },
} as const;

type PreviewGame = keyof typeof previews;

export function ContinueGameArtwork({ game }: { game: PreviewGame }) {
  if (game === "flowers") return <img alt="" src={flowerArt} className={s.robot} />;
  return <div className={s.robot} style={{ backgroundImage: `url("${robotArt}")`, backgroundPosition: previews[game].position }} />;
}

export function ContinueGamePreview({ game, onContinue, layout = "auto" }: {
  game: PreviewGame; onContinue: (title: string) => void; layout?: "auto" | "mobile";
}) {
  const { title, description, progress, tone } = previews[game];
  return <ContinueGameCard title={title} description={description} progress={progress} layout={layout} tone={tone}
    artwork={<ContinueGameArtwork game={game} />} onContinue={() => onContinue(title)} />;
}

export function ContinueGameSample({ game }: { game: PreviewGame }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [message, setMessage] = useState("");
  const card = () => <ContinueGamePreview game={game} onContinue={title => setMessage(`Ukážka: pokračovať v hre ${title}.`)} />;

  return <div className={s.root}>
    <Button className={s.previewAction} variant="quiet" onClick={() => dialog.current?.showModal()}>Zobraziť kartičku v celej šírke</Button>
    {card()}
    <p className={s.status} role="status">{message}</p>
    <dialog ref={dialog} className={s.dialog} aria-label="Kartička Pokračuj v hre v celej šírke">
      <FloatingButton className={s.close} label="Zavrieť kartičku" icon={<Icon name="close" />} onClick={() => dialog.current?.close()} />
      {card()}
      <p className={s.status} role="status">{message}</p>
    </dialog>
  </div>;
}
