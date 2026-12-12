import { useRef, useState, type ReactNode } from "react";
import { Badge, Button, Card, FloatingBox, FloatingButton, Icon, MasteryProgress, Menu, MenuItem, ProgressBar, Selector, Typography } from "../atoms";
import s from "./Gallery.module.scss";
import { GameMainMenu, type GamePage } from "../molecules/GameMainMenu";
import { BottomMenu } from "../molecules/BottomMenu";
import { GameCard } from "../molecules/GameCard";
import { AnimalInventory } from "./AnimalInventory/AnimalInventory";
import { PlantInventory } from "./PlantInventory/PlantInventory";
import { IconInventory } from "./IconInventory/IconInventory";
import { VariantCarousel } from "./VariantCarousel/VariantCarousel";
import { ContinueGameSample } from "./ContinueGameSample/ContinueGameSample";

const sections = [
  { value: "atoms", label: "Atómy" }, { value: "molecules", label: "Molekuly" },
  { value: "icons", label: "Ikonky" }, { value: "images", label: "Obrázky" },
] as const;
type GallerySection = typeof sections[number]["value"];
const imageKinds = [{ value: "plants", label: "Rastlinky" }, { value: "animals", label: "Zvieratká" }] as const;
type ImageKind = typeof imageKinds[number]["value"];

const themes = [
  ["lavender", "Levanduľa"], ["ocean", "Oceán"], ["mint", "Mäta"],
  ["apricot", "Marhuľa"], ["candy", "Cukrová vata"],
] as const;
const subjects = [
  { value: "all", label: "Všetko" }, { value: "math", label: "Matematika" },
  { value: "slovak", label: "Slovenčina" },
] as const;
type Subject = typeof subjects[number]["value"];
function Sample<V extends string>({ id, name, note, options, showAll = false, children, after }: {
  id: string; name: string; note: string; options: readonly V[]; showAll?: boolean;
  children: (value: V) => ReactNode; after?: ReactNode;
}) {
  const [selected, setSelected] = useState(options[0]);
  return <Card id={id} className={s.sample} aria-labelledby={id + "-title"}>
    <div className={s.titleRow}><h2 id={id + "-title"} className={s.title}>{name}</h2>
      {!showAll && <VariantCarousel label={name + ": variant"}
        options={options} value={selected} onChange={setSelected} />}
    </div>
    <Typography>{note}</Typography>
    <div className={s.stage}>
      {showAll ? <ul className={s.variants} aria-label={name + ": všetky varianty"}>
        {options.map(option => <li className={s.variant} key={option}>
          <div className={s.example}>{children(option)}</div>
          <span className={s.caption}>{option}</span>
        </li>)}
      </ul> : children(selected)}
      {after}
    </div>
  </Card>;
}

function SubjectDemo({ mode }: { mode: string }) {
  const [subject, setSubject] = useState<Subject>(mode === "Vybraná matematika" ? "math" : "all");
  const options = subjects.map(item => ({ ...item, disabled: mode === "Nedostupná možnosť" && item.value === "slovak" }));
  return <div data-selector-focus={mode === "Fokus" || undefined}>
    <Selector label="Predmet" previewFocus={mode === "Fokus"} options={options} value={subject} onChange={setSubject} />
  </div>;
}

function SoundExample({ initialMuted, disabled }: { initialMuted: boolean; disabled?: boolean }) {
  const [muted, setMuted] = useState(initialMuted);
  return <FloatingButton label="Stlmiť zvuk" icon={<Icon name={muted ? "mute" : "volume"} />}
    aria-pressed={muted} disabled={disabled}
    onClick={() => setMuted(value => !value)} />;
}

const menuHrefs = { home: "#menu-home", games: "#menu-games", progress: "#menu-progress" };
const menuNames: Record<GamePage, string> = { home: "Domov", games: "Hry", progress: "Pokroky" };
const menuDemoLinks = [
  { id: "home", label: "Domov", icon: "home" },
  { id: "games", label: "Hry", icon: "play" },
  { id: "progress", label: "Moje pokroky", icon: "trophy" },
] as const;

function MenuDemo({ mode }: { mode: string }) {
  const [current, setCurrent] = useState<GamePage>("home");
  return <Menu label="Cvičná navigácia" variant={mode === "Zvislé" ? "stacked" : "bar"}
    width={mode === "Na celú šírku" ? "fill" : "content"} animateActive>
    {menuDemoLinks.map(item => <MenuItem key={item.id} href="#menu" label={item.label}
      icon={<Icon name={item.icon} />} active={current === item.id} onClick={event => {
        event.preventDefault();
        setCurrent(item.id);
      }} />)}
  </Menu>;
}

function BottomMenuSample() {
  const [current, setCurrent] = useState<GamePage>("home");
  return <div className={s.navigationSample}>
    <BottomMenu current={current} hrefs={menuHrefs} onNavigate={setCurrent} />
    <span role="status" className={s.note}>Aktívna položka: {menuNames[current]}</span>
  </div>;
}

function MainMenuSample({ showProfile }: { showProfile: boolean }) {
  const [selected, setSelected] = useState("");
  const [current, setCurrent] = useState<GamePage>("home");
  const [muted, setMuted] = useState(false);
  const [parentMode, setParentMode] = useState(false);
  const [fullOpen, setFullOpen] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);

  function scene() {
    return <div className={s.scrollSample} role="region" aria-label="Skrolovateľná ukážka hlavného menu" tabIndex={0}>
      <GameMainMenu current={current} hrefs={menuHrefs} onNavigate={page => {
        setCurrent(page);
        setSelected(menuNames[page]);
      }} onGames={() => setSelected("Hry")} playerName="Laura" playerProgressLabel="12. úroveň"
        onProfile={showProfile ? () => setSelected("Profil") : undefined}
        onParentMode={() => { setParentMode(value => !value); setSelected("Rodičovský mód"); }}
        parentMode={parentMode} muted={muted} onMutedChange={setMuted} />
      <div className={s.scrollContent}>
        <Typography as="h3" variant="heading">Hrať ďalej</Typography>
        {["Kvietky", "Vybrané slová", "Block Out", "Plus a mínus", "Krát a deleno", "Mäkké či tvrdé?", "Doplň i/y", "Cudzie slová"].map(game =>
          <Card className={s.scrollTile} key={game}><Typography variant="heading">{game}</Typography></Card>)}
      </div>
    </div>;
  }
  const status = selected ? `Otvorené v ukážke: ${selected}` : "Skús posunúť obsah ukážky nadol.";
  return <div className={s.navigationSample}>
    <Button variant="quiet" onClick={() => {
      dialog.current?.showModal();
      setFullOpen(true);
    }}>Pozrieť menu v celej šírke</Button>
    {scene()}
    <span role="status" className={s.note}>{status}</span>
    <dialog ref={dialog} className={s.menuDialog} aria-label="Náhľad hlavného menu v celej šírke"
      onClose={() => setFullOpen(false)}>
      <div className={s.menuDialogBar}>
        <span className={s.note} role="status">{status}</span>
        <FloatingButton icon={<Icon name="close" />} label="Zavrieť náhľad" onClick={() => dialog.current?.close()} />
      </div>
      {fullOpen && scene()}
    </dialog>
  </div>;
}

export function Gallery() {
  const [section, setSection] = useState<GallerySection>("atoms");
  const [imageKind, setImageKind] = useState<ImageKind>("plants");
  const [theme, setTheme] = useState<typeof themes[number][0]>("lavender");
  const [clicks, setClicks] = useState(0);
  const [gameMessage, setGameMessage] = useState("");
  return <div className={s.shell} data-theme={theme}>
    <main className={s.page} id="top">
      <header className={s.header}>
        <Typography variant="eyebrow">Lauričkine hry · 8 px mriežka</Typography>
        <Typography as="h1" variant="title">Glass</Typography>
        <Typography>Galéria základných komponentov. Malé varianty vidíš naraz, väčšie môžeš prelistovať.</Typography>
        <label className={s.control}><span>Farebná téma</span>
          <select className={s.select} value={theme} onChange={event => {
            const option = themes.find(([id]) => id === event.target.value);
            if (option) setTheme(option[0]);
          }}>
            {themes.map(([id, label]) => <option key={id} value={id}>{label}</option>)}
          </select>
        </label>
      </header>
      <div className={s.sections}>
        <Selector label="Sekcia galérie" options={sections} value={section} onChange={setSection} />
      </div>
      <div className={s.list}>
        {section === "molecules" && <>
        <Sample id="main-menu" name="Hlavné menu" note="Na mobile je v strede nadpis. Stredná šírka má kompaktné menu s ikonami vedľa názvov; najširšia pridá podrobnosti profilu. Skús ukážku aj v celej šírke a posuň obsah nadol."
          options={["S profilom", "Bez profilu"] as const}>
          {mode => <MainMenuSample showProfile={mode === "S profilom"} />}
        </Sample>
        <Card id="bottom-menu" className={s.sample} aria-labelledby="bottom-menu-title">
          <h2 id="bottom-menu-title" className={s.title}>Spodné menu</h2>
          <Typography>Tri rovnako široké položky vyplnia celý riadok. Pri pripnutí ostáva pod menu priestor na systémové gesto.</Typography>
          <div className={s.stage}><BottomMenuSample /></div>
        </Card>
        <Sample id="continue-game" name="Pokračuj v hre" note="Úvodná kartička s ilustráciou, pokrokom a tlačidlom návratu do hry. Ukážky nemenia skutočný pokrok."
          options={["Násobenie a delenie", "Vybrané slová", "Plus a mínus"] as const}>
          {mode => <ContinueGameSample key={mode} game={mode === "Násobenie a delenie" ? "multiply" : mode === "Vybrané slová" ? "words" : "addition"} />}
        </Sample>
        <Sample id="game-card" name="Kartička hry" note="Molekula z katalógu Hry: ilustrácia, predmet, názov, pokrok a akcia. Klik iba vyskúša kartičku."
          options={["Rozhraná", "Nová", "Dokončená", "Zamknutá", "Pripravuje sa"] as const}
          after={gameMessage && <span role="status" className={s.note}>{gameMessage}</span>}>
          {mode => <div className={s.gameExample}>
            {mode === "Zamknutá" || mode === "Pripravuje sa"
              ? <GameCard title={mode === "Zamknutá" ? "Vybrané slová po R" : "Cudzie slová"}
                  description={mode === "Zamknutá" ? "Najprv dokonči vybrané slová po P." : "Hru ešte pripravujeme."}
                  subject="slovak" state={mode === "Zamknutá" ? "locked" : "comingSoon"} />
              : <GameCard title={mode === "Nová" ? "Plus a mínus" : "Krát a deleno"}
                  description={mode === "Nová" ? "Sčítanie a odčítanie v 10 úrovniach" : "Precvičuj malú násobilku"}
                  subject="math" state={mode === "Nová" ? "new" : mode === "Dokončená" ? "completed" : "inProgress"}
                  progress={mode === "Nová" ? undefined : { value: mode === "Dokončená" ? 100 : 35, total: 100 }}
                  onPlay={() => setGameMessage(mode === "Nová" ? "Ukážka: začať Plus a mínus." : "Ukážka: otvoriť Krát a deleno.")} />}
          </div>}
        </Sample>
        </>}
        {section === "atoms" && <>
        <Sample id="button" name="Tlačidlo" note="Hlavná, vedľajšia alebo nenápadná akcia. Ikona môže byť vľavo, vpravo alebo žiadna."
          options={["Hlavné", "Vedľajšie", "Nenápadné", "Neaktívne"] as const} showAll
          after={clicks > 0 && <span className={s.note} role="status">Kliknutia: {clicks}</span>}>
          {mode => <div className={s.buttonExamples}>
            {([["none", "Bez ikony"], ["start", "Ikona vľavo"], ["end", "Ikona vpravo"]] as const).map(([position, label]) =>
              <div className={s.buttonExample} key={position}>
                <Button variant={mode === "Vedľajšie" ? "secondary" : mode === "Nenápadné" ? "quiet" : "primary"}
                  icon={position === "none" ? undefined : <Icon name="play" size="s" />}
                  iconPosition={position === "end" ? "end" : "start"}
                  disabled={mode === "Neaktívne"} onClick={() => setClicks(n => n + 1)}>Hrať ďalej</Button>
                <span className={s.caption}>{label}</span>
              </div>)}
          </div>}
        </Sample>
        <Sample id="floating-button" name="Floating tlačidlo" note="Okrúhle tlačidlo pre ikonu. Ukážka iba simuluje zvuk."
          options={["Zapnutý zvuk", "Stlmený zvuk", "Neaktívne"] as const} showAll>
          {mode => <SoundExample initialMuted={mode === "Stlmený zvuk"} disabled={mode === "Neaktívne"} />}
        </Sample>
        <Sample id="floating-box" name="Floating box" note="Nízky box má plne oblé konce. Vyšší panel má rovnaký polomer rohov; priehľadnosť jeho tvar nemení."
          options={["Sklenený", "Nepriesvitný", "Vyšší panel"] as const}>
          {mode => <FloatingBox variant={mode === "Nepriesvitný" ? "solid" : "frosted"}>
            <Typography>Na rade je iskerník.</Typography>
            {mode === "Vyšší panel" && <>
              <Typography>Vyrieš ešte tri príklady.</Typography>
              <Typography>Potom uvidíš nové lístky.</Typography>
            </>}
          </FloatingBox>}
        </Sample>
        <Sample id="menu" name="Menu" note="Roztiahnuté vyplní celý rad rovnakými položkami. Centrované obopne položky, ktoré sú široké podľa najdlhšej."
          options={["Centrované", "Na celú šírku", "Zvislé"] as const}>
          {mode => <MenuDemo mode={mode} />}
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
        <Sample id="mastery-progress" name="Pokrok v násobilke" note="Dĺžka farebnej časti zodpovedá počtu príkladov v danom stave. Legenda obsahuje aj počty, aby význam nezávisel len od farby."
          options={["Rozpracovaná", "Neprecvičená", "Zvládnutá", "Bez príkladov"] as const}>
          {mode => <MasteryProgress label="Násobilka 6" total={mode === "Bez príkladov" ? 0 : 19}
            mastered={mode === "Rozpracovaná" ? 7 : mode === "Zvládnutá" ? 19 : 0}
            almost={mode === "Rozpracovaná" ? 5 : 0} learning={mode === "Rozpracovaná" ? 4 : 0} />}
        </Sample>
        <Sample id="badge" name="Štítok" note="Krátka kategória alebo stav. Farba nie je jediným nositeľom významu."
          options={["Kategória", "Úspech", "Neutrálny"] as const} showAll>
          {mode => <Badge tone={mode === "Úspech" ? "green" : mode === "Neutrálny" ? "neutral" : "violet"}>
            {mode === "Úspech" ? "Rozkvitá" : mode === "Neutrálny" ? "Zamknuté" : "Matematika"}
          </Badge>}
        </Sample>
        </>}
        {section === "icons" && <>
        <Sample id="icon" name="Ikona" note="Veľkosť určuje spoločná stupnica. Samostatné ikonové tlačidlo potrebuje názov."
          options={["S · 16 px", "M · 24 px", "L · 32 px", "XL · 48 px"] as const} showAll>
          {mode => <span className={s.icon}><Icon name="plant" size={mode.split(" ")[0].toLowerCase() as "s" | "m" | "l" | "xl"} /></span>}
        </Sample>
        <Card id="icon-inventory" aria-labelledby="icon-inventory-title" className={s.sample}>
          <h2 id="icon-inventory-title" className={s.title}>Inventár ikon</h2>
          <div className={s.stage}><IconInventory /></div>
        </Card>
        </>}
        {section === "images" && <>
          <Selector label="Druh obrázkov" options={imageKinds} value={imageKind} onChange={setImageKind} />
          {imageKind === "plants" ? <PlantInventory /> : <AnimalInventory />}
        </>}
      </div>
    </main>
  </div>;
}
