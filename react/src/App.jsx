import { ParentModeProvider, useParentMode } from './parent/ParentMode';
import { ParentLevelPicker, ParentPyramidPicker, ParentSingleGameToggle } from './parent/ParentMenuControls';
import { DELENIE_5_GROUPS } from './data/delenie5Data';
import { NASOBENIE_5_GROUPS } from './data/nasobenie5Data';
import { RATANIE_LEVEL_COUNT } from './games/matematika/RatanieGame';
import { CUDZIE_LEVEL_COUNT } from './games/slovencina/CudzieGame';
import GameLayout, { GameLayoutContext } from './atomic/GameLayout';
import SoundPreview from './atomic/SoundPreview';
import { Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { CloudAccountPage, isCloudBackupConfigured } from './account/CloudAccount';
import { DOPLNOVACKY_DTNL_GROUPS, DOPLNOVACKY_B_GROUPS, SLOVA_YI_GROUPS } from './data/tasks';
import { VYBRANE_B_GROUPS } from './data/vybraneBSlova';
import { VYBRANE_M_GROUPS } from './data/vybraneMSlova';
import { VYBRANE_P_GROUPS } from './data/vybranePSlova';
import { VYBRANE_R_GROUPS } from './data/vybraneRSlova';
import { VYBRANE_S_GROUPS } from './data/vybraneSSlova';
import { VYBRANE_V_GROUPS } from './data/vybraneVSlova';
import { VYBRANE_Z_GROUPS } from './data/vybraneZSlova';
import {getBestStars, getLevelStars, unlockAllLevels, unlockAllLevelsOnce} from './utils/player';
import Menu, { MenuSection, MenuItem} from './atomic/Menu.jsx';
import useDevUnlock from './utils/useDevUnlock';
import { YiGame, ObojakeGame, SlovaYiGame, CudzieGame, DoplnovackyMenu, DoplnovackyDtnlGame, DoplnovackyBGame } from './games/slovencina';
import { VybraneBGame, VybraneMGame, VybranePGame, VybraneRGame, VybraneSGame, VybraneVGame, VybraneZGame, VybraneOpakovanieGame } from './games/vybraneSlova';
import { RatanieGame, Nasobenie5Game, Delenie5Game, AdaptivneOpakovanieGame, PyramidGardenGame } from './games/matematika';
import { BlockOutGame, BLOCK_OUT_LEVELS } from './games/odmeny';
import { AudioTalePlayer, PlayIcon, PauseIcon, SmileyIcon } from './atomic';
import { AUDIO_TALES } from './data/audioTales';
import { useEffect, useMemo, useState } from "react";
import { renderStars } from './utils/renderUtils.jsx';
import { GAME_STORAGE_EVENT } from './utils/gameStorage';
import { PYRAMID_LEVEL_COUNT, readSavedPyramidFlowerCount } from './games/matematika/pyramidGarden';

export const TopActionsContext = GameLayoutContext;
const VYBRANE_LETTERS = ['b', 'm', 'p', 'r', 's', 'v', 'z'];

function MenuPage() {
  const { enabled: parentMode } = useParentMode();
  const picker = (label, gameId, count, caption) => parentMode
    ? <ParentLevelPicker label={label} gameId={gameId} count={count} caption={caption} /> : undefined;
  const noLevels = parentMode ? <span className="parent-menu-note">Bez pevných levelov</span> : undefined;
  const navigate = useNavigate();
  const location = useLocation();
  const [collectedFlowers, setCollectedFlowers] = useState(readSavedPyramidFlowerCount);
  const [menuStars, setMenuStars] = useState(() => ({
    yi: getBestStars('yi'),
    obojake: getBestStars('obojake'),
    doplnovackyDtnlLevels: getLevelStars('doplnovacky_dtnl', DOPLNOVACKY_DTNL_GROUPS.length),
    doplnovackyBLevels: getLevelStars('doplnovacky_b', DOPLNOVACKY_B_GROUPS.length),
    cudzie: getBestStars('cudzie'),
    ratanieLevels: getLevelStars('ratanie', 10),
    slovaLevels: getLevelStars('slovaYi', 8),
    vybraneOpakovanie: getBestStars('vybraneOpakovanie'),
    vybraneBLevels: getLevelStars('vybraneB', VYBRANE_B_GROUPS.length),
    vybraneMLevels: getLevelStars('vybraneM', VYBRANE_M_GROUPS.length),
    vybranePLevels: getLevelStars('vybraneP', VYBRANE_P_GROUPS.length),
    vybraneRLevels: getLevelStars('vybraneR', VYBRANE_R_GROUPS.length),
    vybraneSLevels: getLevelStars('vybraneS', VYBRANE_S_GROUPS.length),
    vybraneVLevels: getLevelStars('vybraneV', VYBRANE_V_GROUPS.length),
    vybraneZLevels: getLevelStars('vybraneZ', VYBRANE_Z_GROUPS.length),
    blockOutLevels: getLevelStars('blockOut', BLOCK_OUT_LEVELS.length)
  }));

  function refreshMenuStars() {
    setCollectedFlowers(readSavedPyramidFlowerCount());
    setMenuStars({
      yi: getBestStars('yi'),
      obojake: getBestStars('obojake'),
      doplnovackyDtnlLevels: getLevelStars('doplnovacky_dtnl', DOPLNOVACKY_DTNL_GROUPS.length),
      doplnovackyBLevels: getLevelStars('doplnovacky_b', DOPLNOVACKY_B_GROUPS.length),
      cudzie: getBestStars('cudzie'),
      ratanieLevels: getLevelStars('ratanie', 10),
      slovaLevels: getLevelStars('slovaYi', 8),
      vybraneOpakovanie: getBestStars('vybraneOpakovanie'),
      vybraneBLevels: getLevelStars('vybraneB', VYBRANE_B_GROUPS.length),
      vybraneMLevels: getLevelStars('vybraneM', VYBRANE_M_GROUPS.length),
      vybranePLevels: getLevelStars('vybraneP', VYBRANE_P_GROUPS.length),
      vybraneRLevels: getLevelStars('vybraneR', VYBRANE_R_GROUPS.length),
      vybraneSLevels: getLevelStars('vybraneS', VYBRANE_S_GROUPS.length),
      vybraneVLevels: getLevelStars('vybraneV', VYBRANE_V_GROUPS.length),
      vybraneZLevels: getLevelStars('vybraneZ', VYBRANE_Z_GROUPS.length),
      blockOutLevels: getLevelStars('blockOut', BLOCK_OUT_LEVELS.length)
    });
  }

  useEffect(() => {
    if (!parentMode) lockR();
    refreshMenuStars();
  }, [location.pathname]);

  useEffect(() => {
    if (!parentMode) lockR();
    function onFocus() {
      refreshMenuStars();
    }

    function onStorage() {
      refreshMenuStars();
    }

    window.addEventListener('focus', onFocus);
    window.addEventListener('storage', onStorage);
    window.addEventListener('lauricka-player-progress', onStorage);
    window.addEventListener(GAME_STORAGE_EVENT, onStorage);
    return () => {
      window.removeEventListener('focus', onFocus);
      window.removeEventListener('storage', onStorage);
      window.removeEventListener('lauricka-player-progress', onStorage);
      window.removeEventListener(GAME_STORAGE_EVENT, onStorage);
    };
  }, []);

  function lockR() {
    VYBRANE.r.finished = 0;
    VYBRANE.p.finished = 4;
  }

  useDevUnlock({
    gameId: 'vybraneB',
    levelCount: VYBRANE_B_GROUPS.length,
    onUnlock: () => {
      unlockAllLevels('vybraneB', VYBRANE_B_GROUPS.length);
      unlockAllLevels('vybraneM', VYBRANE_M_GROUPS.length);
      unlockAllLevels('vybraneP', VYBRANE_P_GROUPS.length);
      unlockAllLevels('vybraneR', VYBRANE_R_GROUPS.length);
      unlockAllLevels('vybraneS', VYBRANE_S_GROUPS.length);
      unlockAllLevels('vybraneV', VYBRANE_V_GROUPS.length);
      unlockAllLevels('vybraneZ', VYBRANE_Z_GROUPS.length);
      refreshMenuStars();
    }
  });

  const yiStars = menuStars.yi;
  const obojakeStars = menuStars.obojake;
  const cudzieStars = menuStars.cudzie;
  const ratanieFinished = useMemo(() => menuStars.ratanieLevels.filter(stars => stars === 5).length, [menuStars.ratanieLevels]);
  const slovaFinished = useMemo(() => menuStars.slovaLevels.filter(stars => stars === 5).length, [menuStars.slovaLevels]);

  const VYBRANE = {
    'b': {
      groups: VYBRANE_B_GROUPS,
      finished: useMemo(() => menuStars.vybraneBLevels.filter(stars => stars === 5).length, [menuStars.vybraneBLevels])
    },
    'm': {
      groups: VYBRANE_M_GROUPS,
      finished: useMemo(() => menuStars.vybraneMLevels.filter(stars => stars === 5).length, [menuStars.vybraneMLevels])
    },
    'p': {
      groups: VYBRANE_P_GROUPS,
      finished: useMemo(() => menuStars.vybranePLevels.filter(stars => stars === 5).length, [menuStars.vybranePLevels])
    },
    'r': {
      groups: VYBRANE_R_GROUPS,
      finished: useMemo(() => menuStars.vybraneRLevels.filter(stars => stars === 5).length, [menuStars.vybraneRLevels])
    },
    's': {
      groups: VYBRANE_S_GROUPS,
      finished: useMemo(() => menuStars.vybraneSLevels.filter(stars => stars === 5).length, [menuStars.vybraneSLevels])
    },
    'v': {
      groups: VYBRANE_V_GROUPS,
      finished: useMemo(() => menuStars.vybraneVLevels.filter(stars => stars === 5).length, [menuStars.vybraneVLevels])
    },
    'z': {
      groups: VYBRANE_Z_GROUPS,
      finished: useMemo(() => menuStars.vybraneZLevels.filter(stars => stars === 5).length, [menuStars.vybraneZLevels])
    },
  };

  const doplnovackyFinished = useMemo(
    () => menuStars.doplnovackyDtnlLevels.filter(stars => stars === 5).length + menuStars.doplnovackyBLevels.filter(stars => stars === 5).length,
    [menuStars.doplnovackyDtnlLevels, menuStars.doplnovackyBLevels]
  );
  const doplnovackyTotal = DOPLNOVACKY_DTNL_GROUPS.length + DOPLNOVACKY_B_GROUPS.length;

  return (
    <>
      {parentMode && <p className="parent-menu-hint">
        Vyber posledný zvládnutý level a stlač Uložiť. Všetky vyššie levely budú nezvládnuté.
      </p>}
      {import.meta.env.VITE_CUPILUPI_NEW_GAME_LINK === 'true' && (
        <a className="cupilupi-new-game-link" href="/lauricka-hry/">
          Prejsť do nového CupiLupi
        </a>
      )}
      <Menu>
        <MenuSection categoryId="matematika" title="Matematické hry">
          <MenuItem title="Plus a Mínus"
                    url="/ratanie"
                    type="text"
                    data={`${ratanieFinished} z 10`}
                    className="btn-menu-ratanie"
                    control={picker("Plus a Mínus", "ratanie", RATANIE_LEVEL_COUNT)}
          />
          <MenuItem title="Krát a Deleno"
                    url="/adaptivne-opakovanie"
                    type="smiley"
                    className="btn-menu-adaptivne"
                    control={noLevels}
          />
          <MenuItem title="Kvietky"
                    url="/kvietkova-pyramida"
                    type="text"
                    data={`🌼 ${collectedFlowers} z ${PYRAMID_LEVEL_COUNT}`}
                    className="btn-menu-pyramid"
                    control={parentMode ? <ParentPyramidPicker /> : undefined}
          />
        </MenuSection>

        <MenuSection categoryId="slovencina" title="Slovenčina">
          <MenuItem
            title="Mäkké či tvrdé?"
            url="/yi"
            type="stars"
            data={yiStars}
            className="btn-menu-yi"
            control={parentMode ? <ParentSingleGameToggle label="Mäkké či tvrdé?" gameId="yi" /> : undefined}
          >{yiStars >= 5 && (
            <AudioTalePlayer
              taleUrl={AUDIO_TALES.yi}
              className="menu-play-btn"
              playLabel={<PlayIcon size={22} />}
              pauseLabel={<PauseIcon size={22} />}
            />
          )}
          </MenuItem>

          <MenuItem
            title="Mäkké, tvrdé, obojaké"
            url="/obojake"
            type="stars"
            data={obojakeStars}
            className="btn-menu-obojake"
            control={parentMode ? <ParentSingleGameToggle label="Mäkké, tvrdé, obojaké" gameId="obojake" /> : undefined}
          >{obojakeStars >= 5 && (
            <AudioTalePlayer
              taleUrl={AUDIO_TALES.obojake}
              className="menu-play-btn"
              playLabel={<PlayIcon size={22} />}
              pauseLabel={<PauseIcon size={22} />}
            />
          )}
          </MenuItem>

          <MenuItem title="Doplň i/y"
                    url="/slova"
                    type="text"
                    data={`${slovaFinished} z 8`}
                    className="btn-menu-slova"
                    control={picker("Doplň i/y", "slovaYi", SLOVA_YI_GROUPS.length || 1)}
          />

          <MenuItem title="Cudzie slová"
                    url="/cudzie"
                    type="stars"
                    data={cudzieStars}
                    className="btn-menu-cudzie"
                    control={picker("Cudzie slová", "cudzie", CUDZIE_LEVEL_COUNT)}
          />

          <MenuItem title="i/y po spoluhláskach"
                    url="/doplnovacky"
                    type="text"
                    data={`${doplnovackyFinished} z ${doplnovackyTotal}`}
                    className="btn-menu-doplnovacky"
                    control={parentMode ? <>
                      {picker("Doplňovačky DTNL", "doplnovacky_dtnl", DOPLNOVACKY_DTNL_GROUPS.length, "DTNL")}
                      {picker("Doplňovačky B", "doplnovacky_b", DOPLNOVACKY_B_GROUPS.length, "B")}
                    </> : undefined}
          />
        </MenuSection>

        <MenuSection categoryId="vybrane-slova" title="Vybrané slová">
          <MenuItem title="Opakovanie"
                    url="/vybrane-opakovanie"
                    type="smiley"
                    className="btn-menu-vybrane-opakovanie"
                    control={noLevels}
          />
          {Object.keys(VYBRANE).map((letter, index, letters) => {
            const { finished, groups } = VYBRANE[letter];
            const prerequisite = letters.slice(0, index).find(previous => (
              VYBRANE[previous].finished < VYBRANE[previous].groups.length
            ));
            return (
              <div key={letter}>
                <MenuItem title={letter.toUpperCase()}
                          url={prerequisite ? null : `/vybrane-${letter}`}
                          type="text"
                          data={prerequisite ? `Najprv dokonči ${prerequisite.toUpperCase()}` : `${finished} z ${groups.length}`}
                          locked={Boolean(prerequisite)}
                          control={picker(`Vybrané slová po ${letter.toUpperCase()}`, `vybrane${letter.toUpperCase()}`, groups.length)}
                          className={`btn-menu-vybrane-${letter}`}
                />
              </div>
            );
          })}
        </MenuSection>
        {parentMode && <MenuSection categoryId="parent-extra-games" title="Ďalšie hry">
          <MenuItem title="Násobenie do 5" className="btn-menu-nasobenie"
            control={picker("Násobenie do 5", "nasobenie5", NASOBENIE_5_GROUPS.length)} />
          <MenuItem title="Delenie do 5" className="btn-menu-delenie"
            control={picker("Delenie do 5", "delenie5", DELENIE_5_GROUPS.length)} />
          <MenuItem title="Block Out!" className="btn-menu-blockout"
            control={picker("Block Out", "blockOut", BLOCK_OUT_LEVELS.length)} />
        </MenuSection>}
      </Menu>
    </>
  );
}

function isVybraneLetterUnlocked(letter) {
  if (letter === 'b') return true;
  const bDone = getLevelStars('vybraneB', VYBRANE_B_GROUPS.length).filter(s => s === 5).length === VYBRANE_B_GROUPS.length;
  if (letter === 'm') return bDone;
  const mDone = bDone && getLevelStars('vybraneM', VYBRANE_M_GROUPS.length).filter(s => s === 5).length === VYBRANE_M_GROUPS.length;
  if (letter === 'p') return mDone;
  const pDone = mDone && getLevelStars('vybraneP', VYBRANE_P_GROUPS.length).filter(s => s === 5).length === VYBRANE_P_GROUPS.length;
  if (letter === 'r') return pDone;
  const rDone = pDone && getLevelStars('vybraneR', VYBRANE_R_GROUPS.length).filter(s => s === 5).length === VYBRANE_R_GROUPS.length;
  if (letter === 's') return rDone;
  const sDone = rDone && getLevelStars('vybraneS', VYBRANE_S_GROUPS.length).filter(s => s === 5).length === VYBRANE_S_GROUPS.length;
  if (letter === 'v') return sDone;
  const vDone = sDone && getLevelStars('vybraneV', VYBRANE_V_GROUPS.length).filter(s => s === 5).length === VYBRANE_V_GROUPS.length;
  if (letter === 'z') return vDone;
  return false;
}

export default function App() {
  return <ParentModeProvider><AppContent /></ParentModeProvider>;
}

function AppContent() {
  const { enabled: parentMode } = useParentMode();
  return (
    <GameLayout>
      <div className="app-shell">
        <div className="app-container">
          {parentMode ? <Routes key="parent">
            <Route path="/" element={<MenuPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes> : <Routes key="player">
            <Route path="/" element={<MenuPage />} />
            {isCloudBackupConfigured && <Route path="/ucet" element={<CloudAccountPage />} />}
            <Route path="/zvuky" element={<SoundPreview />} />
            <Route path="/yi" element={<YiGame />} />
            <Route path="/obojake" element={<ObojakeGame />} />
            <Route path="/slova" element={<SlovaYiGame />} />
            <Route path="/doplnovacky" element={<DoplnovackyMenu />} />
            <Route path="/doplnovacky/dtnl" element={<DoplnovackyDtnlGame />} />
            <Route path="/doplnovacky/b" element={<DoplnovackyBGame />} />
            <Route path="/cudzie" element={<CudzieGame />} />
            <Route path="/vybrane-opakovanie" element={<VybraneOpakovanieGame />} />
            <Route path="/vybrane-b" element={<VybraneBGame />} />
            <Route path="/vybrane-m" element={isVybraneLetterUnlocked('m') ? <VybraneMGame /> : <Navigate to="/vybrane-b" replace />} />
            <Route path="/vybrane-p" element={isVybraneLetterUnlocked('p') ? <VybranePGame /> : <Navigate to="/vybrane-b" replace />} />
            <Route path="/vybrane-r" element={isVybraneLetterUnlocked('r') ? <VybraneRGame /> : <Navigate to="/vybrane-b" replace />} />
            <Route path="/vybrane-s" element={isVybraneLetterUnlocked('s') ? <VybraneSGame /> : <Navigate to="/vybrane-b" replace />} />
            <Route path="/vybrane-v" element={isVybraneLetterUnlocked('v') ? <VybraneVGame /> : <Navigate to="/vybrane-b" replace />} />
            <Route path="/vybrane-z" element={isVybraneLetterUnlocked('z') ? <VybraneZGame /> : <Navigate to="/vybrane-b" replace />} />
            <Route path="/ratanie" element={<RatanieGame />} />
            <Route path="/nasobenie-5" element={<Nasobenie5Game />} />
            <Route path="/delenie-5" element={<Delenie5Game />} />
            <Route path="/adaptivne-opakovanie" element={<AdaptivneOpakovanieGame />} />
            <Route path="/kvietkova-pyramida" element={<PyramidGardenGame />} />
            <Route path="/nasobenie-3" element={<Navigate to="/nasobenie-5" replace />} />
            <Route path="/delenie-3" element={<Navigate to="/delenie-5" replace />} />
            <Route path="/block-out" element={<BlockOutGame />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>}
        </div>
      </div>
    </GameLayout>
  );
}
