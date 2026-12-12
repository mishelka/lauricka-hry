import { useState } from "react";
import { Badge, Button, Card, Icon, Selector, Typography } from "../../components/glass/atoms";
import style from "./ProfilePage.module.scss";

export const themes = [
  { value: "lavender", label: "Levanduľa" },
  { value: "ocean", label: "Oceán" },
  { value: "mint", label: "Mäta" },
  { value: "apricot", label: "Marhuľa" },
  { value: "candy", label: "Cukrová vata" },
] as const;
export type Theme = typeof themes[number]["value"];

type Props = {
  playerName: string; onNameChange: (name: string) => void; theme: Theme; onThemeChange: (theme: Theme) => void;
  muted: boolean; onMutedChange: (muted: boolean) => void; parentMode: boolean; onParentMode: () => void;
};

export function ProfilePage({ playerName, onNameChange, theme, onThemeChange, muted, onMutedChange, parentMode, onParentMode }: Props) {
  const [name, setName] = useState(playerName);
  return <section className={style.root} aria-labelledby="profile-title">
    <header className={style.intro} id="profile-title">
      <Badge tone="violet">Môj účet</Badge>
      <Typography as="h1" variant="title">Profil</Typography>
    </header>
    <Card className={style.identity}>
      <span className={style.avatar} aria-hidden="true">{playerName.slice(0, 1).toLocaleUpperCase("sk")}</span>
      <div>
        <Typography as="h2" variant="heading">{playerName}</Typography>
        <Typography>Testovací profil. Pokrok sa ukladá len v tomto prehliadači.</Typography>
      </div>
      <form className={style.form} onSubmit={event => {
        event.preventDefault();
        const value = name.trim();
        if (value) onNameChange(value);
      }}>
        <label>Meno hráča<input value={name} onChange={event => setName(event.currentTarget.value)} maxLength={24} required /></label>
        <Button type="submit" disabled={!name.trim() || name.trim() === playerName}>Uložiť meno</Button>
      </form>
    </Card>
    <Card>
      <Typography as="h2" variant="heading">Vzhľad a zvuk</Typography>
      <Selector options={themes} label="Farebná téma" value={theme} onChange={onThemeChange} />
      <Button variant="quiet" icon={<Icon name={muted ? "mute" : "volume"} />} aria-pressed={muted} onClick={() => onMutedChange(!muted)}>
        {muted ? "Zvuk vypnutý" : "Zvuk zapnutý"}
      </Button>
    </Card>
    <Card>
      <Typography as="h2" variant="heading">Rodičovský mód</Typography>
      <Typography>Ukážka režimu bez úprav skutočných účtov alebo výsledkov.</Typography>
      <Button variant="quiet" icon={<Icon name="lock" />} aria-pressed={parentMode} onClick={onParentMode}>
        {parentMode ? "Vypnúť rodičovský mód" : "Vyskúšať rodičovský mód"}
      </Button>
    </Card>
  </section>;
}
