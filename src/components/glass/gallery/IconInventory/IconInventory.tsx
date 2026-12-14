import { Icon, iconNames, type IconName } from "../../atoms";
import s from "./IconInventory.module.scss";

const labels: Record<IconName, string> = {
  arrow: "Späť", backspace: "Zmazať znak", book: "Kniha", calculator: "Kalkulačka",
  check: "Potvrdiť", chevron: "Rozbaliť alebo ďalej", close: "Zavrieť", game: "Hry",
  home: "Domov", infinity: "Nekonečný mód", lock: "Zamknuté", mail: "E-mail", menu: "Menu", music: "Hudba",
  move: "Posunúť", plant: "Rastlinky", play: "Hrať", "play-outline": "Spustiť (obrys)", refresh: "Znova", smile: "Smajlík",
  star: "Hviezda", trophy: "Trofej", user: "Profil", volume: "Zvuk",
  "watering-can": "Poliať", mute: "Stlmený zvuk",
};

const groups: { title: string; names: IconName[] }[] = [
  { title: "Navigácia", names: ["home", "game", "trophy", "user", "menu", "arrow", "chevron"] },
  { title: "Ovládanie", names: ["play", "play-outline", "check", "close", "backspace", "refresh", "move", "volume", "mute", "music", "lock", "mail"] },
  { title: "Učenie a odmeny", names: ["book", "calculator", "infinity", "plant", "watering-can", "smile", "star"] },
];

export function IconInventory() {
  return <div className={s.root} aria-label="Inventár ikon">
    <p className={s.summary}>{iconNames.length - 1} ikon z prototypu a stlmený zvuk z cvičnej galérie.</p>
    {groups.map(group =>
      <section key={group.title} className={s.group}>
        <h3 className={s.heading}>{group.title}</h3>
        <ul className={s.list} aria-label={group.title}>
          {group.names.map(name =>
            <li key={name} className={s.item} data-icon={name}>
              <Icon name={name} size="l" />
              <span className={s.label}>{labels[name]}</span>
              <code className={s.id}>{name}</code>
            </li>
          )}
        </ul>
      </section>
    )}
  </div>;
}
