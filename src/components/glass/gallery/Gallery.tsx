import { useState, type ReactNode } from "react";
import { Badge, Button, Card, FloatingBox, FloatingButton, Icon, Menu, MenuItem, ProgressBar, Selector, Typography } from "../atoms";
import s from "./Gallery.module.scss";
import { VariantCarousel } from "./VariantCarousel/VariantCarousel";

const themes = [
  ["lavender", "Levanduľa"], ["ocean", "Oceán"], ["mint", "Mäta"],
  ["apricot", "Marhuľa"], ["candy", "Cukrová vata"],
] as const;
const subjects = [
  { value: "all", label: "Všetko" }, { value: "math", label: "Matematika" },
  { value: "slovak", label: "Slovenčina" },
] as const;
type Subject = typeof subjects[number]["value"];
const states = ["Bežný", "Pri prejdení kurzorom", "Fokus", "Stlačený", "Neaktívny"] as const;
const visualState = (v: string) => ({
  "Pri prejdení kurzorom": "hover", Fokus: "focus", Stlačený: "pressed",
})[v];

function MiniMenu<V extends string>({ label, name, options, value, onChange }: {
  label: string; name: string; options: readonly V[]; value: V; onChange: (value: V) => void;
}) {
  return <label className={s.control}><span>{label}</span>
    <select className={s.select} aria-label={name} value={value}
      onChange={event => {
        const option = options.find(item => item === event.target.value);
        if (option !== undefined) onChange(option);
      }}>
      {options.map(option => <option key={option}>{option}</option>)}
    </select>
  </label>;
}

type State = typeof states[number];

function Sample<V extends string>({ id, name, note, options, showStates = false, children }: {
  id: string; name: string; note: string; options: readonly V[]; showStates?: boolean;
  children: (value: V, state: State) => ReactNode;
}) {
  const [selected, setSelected] = useState(options[0]);
  const [state, setState] = useState<State>("Bežný");
  return <Card id={id} className={s.sample} aria-labelledby={id + "-title"}>
    <div className={s.titleRow}><h2 id={id + "-title"} className={s.title}>{name}</h2>
      <div className={s.controls}>
        <VariantCarousel label={name + ": variant"}
          options={options} value={selected} onChange={setSelected} />
        {showStates && <MiniMenu label="Stav" name={name + ": stav"} options={states}
          value={state} onChange={setState} />}
      </div>
    </div>
    <Typography>{note}</Typography>
    <div className={s.stage}>{children(selected, state)}</div>
  </Card>;
}

function SubjectDemo({ mode }: { mode: string }) {
  const [subject, setSubject] = useState<Subject>(mode === "Vybraná matematika" ? "math" : "all");
  const options = subjects.map(item => ({ ...item, disabled: mode === "Nedostupná možnosť" && item.value === "slovak" }));
  return <div data-selector-focus={mode === "Fokus" || undefined}>
    <Selector label="Predmet" previewFocus={mode === "Fokus"} options={options} value={subject} onChange={setSubject} />
  </div>;
}

function SoundExample({ initialMuted, state }: { initialMuted: boolean; state: State }) {
  const [muted, setMuted] = useState(initialMuted);
  return <FloatingButton label="Stlmiť zvuk" icon={<Icon name={muted ? "mute" : "volume"} />}
    aria-pressed={muted} disabled={state === "Neaktívny"} data-demo-state={visualState(state)}
    onClick={() => setMuted(value => !value)} />;
}

export function Gallery() {
  const [theme, setTheme] = useState<typeof themes[number][0]>("lavender");
  const [clicks, setClicks] = useState(0);
  return <div className={s.shell} data-theme={theme}>
    <main className={s.page} id="top">
      <header className={s.header}>
        <Typography variant="eyebrow">Lauričkine hry · 8 px mriežka</Typography>
        <Typography as="h1" variant="title">Glass</Typography>
        <Typography>Galéria základných komponentov. Každú ukážku môžeš prepínať samostatne.</Typography>
        <label className={s.control}><span>Farebná téma</span>
          <select className={s.select} value={theme} onChange={event => {
            const option = themes.find(([id]) => id === event.target.value);
            if (option) setTheme(option[0]);
          }}>
            {themes.map(([id, label]) => <option key={id} value={id}>{label}</option>)}
          </select>
        </label>
      </header>
      <div className={s.list}>
        <Sample id="button" name="Tlačidlo" note="Hlavná, vedľajšia alebo nenápadná akcia. Stav sa dá navoliť aj bez myši."
          options={["Hlavné", "Vedľajšie", "Nenápadné"] as const} showStates>
          {(mode, state) => <div className={s.row}>
            <Button variant={mode === "Vedľajšie" ? "secondary" : mode === "Nenápadné" ? "quiet" : "primary"}
              data-demo-state={visualState(state)} disabled={state === "Neaktívny"} onClick={() => setClicks(n => n + 1)}>
              Hrať ďalej
            </Button>
            <span className={s.note} role="status">{clicks ? `Kliknutia: ${clicks}` : "Cvičné tlačidlo"}</span>
          </div>}
        </Sample>
        <Sample id="floating-button" name="Floating tlačidlo" note="Okrúhle tlačidlo pre ikonu. Ukážka iba simuluje zvuk."
          options={["Zapnutý zvuk", "Stlmený zvuk"] as const} showStates>
          {(mode, state) => <SoundExample key={mode} initialMuted={mode === "Stlmený zvuk"} state={state} />}
        </Sample>
        <Sample id="floating-box" name="Floating box" note="Plávajúca plocha pre oznam alebo ovládanie. Pripnutie určuje nadradený komponent."
          options={["Sklenený", "Nepriesvitný", "Pilulka"] as const}>
          {mode => <FloatingBox variant={mode === "Nepriesvitný" ? "solid" : mode === "Pilulka" ? "pill" : "frosted"}>
            <Typography>Na rade je iskerník.</Typography>
          </FloatingBox>}
        </Sample>
        <Sample id="menu" name="Menu" note="Zoskupenie navigačných odkazov do lišty alebo zvislého zoznamu."
          options={["Vodorovné", "Zvislé", "Zvýraznené Pokroky"] as const}>
          {mode => <Menu label="Cvičná navigácia" variant={mode === "Zvislé" ? "stacked" : "bar"}>
            <MenuItem href="#top" label="Domov" icon={<Icon name="home" />} active={mode !== "Zvýraznené Pokroky"} />
            <MenuItem href="#selector" label="Hry" icon={<Icon name="play" />} />
            <MenuItem href="#progress" label="Pokroky" icon={<Icon name="trophy" />} active={mode === "Zvýraznené Pokroky"} />
          </Menu>}
        </Sample>
        <Sample id="menu-item" name="Položka menu" note="Samostatný odkaz; môže mať ikonu a označenie aktuálnej sekcie."
          options={["S ikonou", "Bez ikony", "Aktívna", "Pri prejdení kurzorom", "Fokus"] as const}>
          {mode => <Menu label="Jedna položka"><MenuItem href="#menu-item" label="Pokroky"
            icon={mode === "Bez ikony" ? undefined : <Icon name="trophy" />} active={mode === "Aktívna"}
            previewState={mode === "Fokus" ? "focus" : mode === "Pri prejdení kurzorom" ? "hover" : undefined} /></Menu>}
        </Sample>
        <Sample id="selector" name="Selektor" note="Jeden výber z viacerých možností. Dá sa ovládať cez Tab a šípky."
          options={["Všetko", "Vybraná matematika", "Nedostupná možnosť", "Fokus"] as const}>
          {mode => <SubjectDemo key={mode} mode={mode} />}
        </Sample>
        <Sample id="type" name="Typografia" note="Vizuálny štýl možno zmeniť nezávisle od významu nadpisu."
          options={["Titulok", "Nadpis", "Bežný text", "Nadriadok"] as const}>
          {mode => <Typography variant={{ Titulok: "title", Nadpis: "heading", "Bežný text": "body", Nadriadok: "eyebrow" }[mode] as "title" | "heading" | "body" | "eyebrow"}>
            Čo si dnes zahráme?
          </Typography>}
        </Sample>
        <Sample id="card" name="Karta" note="Plocha pre obsah. Tlačidlá môže obsahovať, no karta sama nič nespúšťa."
          options={["Základná", "Zvýraznená", "Tlmená"] as const}>
          {mode => <Card variant={mode === "Zvýraznená" ? "highlighted" : mode === "Tlmená" ? "muted" : "default"}>
            <Badge tone="green">Rastlinky</Badge><Typography as="h3" variant="heading">Lúčna záhradka</Typography>
            <Typography>Násobenie a delenie do 5</Typography>
          </Card>}
        </Sample>
        <Sample id="progress" name="Ukazovateľ pokroku" note="Farebný pruh dopĺňa číselný údaj."
          options={["Prázdny", "Rozpracovaný", "Dokončený", "Percentá"] as const}>
          {mode => <ProgressBar label="Nazbierané kvietky" max={mode === "Percentá" ? 100 : 30}
            value={mode === "Prázdny" ? 0 : mode === "Dokončený" ? 30 : mode === "Percentá" ? 35 : 6} />}
        </Sample>
        <Sample id="badge" name="Štítok" note="Krátka kategória alebo stav. Farba nie je jediným nositeľom významu."
          options={["Kategória", "Úspech", "Neutrálny"] as const}>
          {mode => <Badge tone={mode === "Úspech" ? "green" : mode === "Neutrálny" ? "neutral" : "violet"}>
            {mode === "Úspech" ? "Rozkvitá" : mode === "Neutrálny" ? "Zamknuté" : "Matematika"}
          </Badge>}
        </Sample>
        <Sample id="icon" name="Ikona" note="Veľkosť určuje spoločná stupnica. Samostatné ikonové tlačidlo potrebuje názov."
          options={["S · 16 px", "M · 24 px", "L · 32 px", "XL · 48 px"] as const}>
          {mode => <span className={s.icon}><Icon name="plant" size={mode.split(" ")[0].toLowerCase() as "s" | "m" | "l" | "xl"} />Rastlinky</span>}
        </Sample>
      </div>
    </main>
  </div>;
}
