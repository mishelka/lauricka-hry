import { useRef, useState } from "react";
import { Button, FloatingButton, Icon } from "../../atoms";
import { ContinueGameCard } from "../../molecules/ContinueGameCard";
import s from "./ContinueGameSample.module.scss";

const robotArt = new URL("./assets/continue-robots.webp", import.meta.url).href;
const previews = {
  multiply: { title: "Násobenie a delenie", description: "Precvičuj malú násobilku", progress: 35, position: "0% 50%" },
  words: { title: "Vybrané slová", description: "Precvičuj slová, v ktorých píšeme y", progress: 56, position: "50% 50%" },
  addition: { title: "Plus a mínus", description: "Precvičuj sčítanie a odčítanie", progress: 20, position: "100% 50%" },
} as const;

export function ContinueGameSample({ game }: { game: keyof typeof previews }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [message, setMessage] = useState("");
  const { title, description, progress, position } = previews[game];

  const card = () => <ContinueGameCard title={title} description={description} progress={progress}
    artwork={<div className={s.robot} style={{ backgroundImage: `url("${robotArt}")`, backgroundPosition: position }} />}
    onContinue={() => setMessage(`Ukážka: pokračovať v hre ${title}.`)} />;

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
