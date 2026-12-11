import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import { getAdaptiveProgress, getCollectedSmileyIds, getPlayerStats, getSmileyCollection, setPlayerName } from '../utils/player';
import { getFactState, getNasobilkaOverview } from '../utils/nasobilkaRewards';
import { NASOBENIE_DELENIE_FACTS } from '../data/nasobenieDelenieData';
import { MASTERY_STREAK, NASOBILKA_PROGRESS_ID } from '../utils/adaptiveRepetition';
import { SmileyIcon, ChartIcon, CalculatorIcon } from './Icons';
import { usePlayerName } from '../utils/usePlayerName';
import { normalizePlayerName } from '../../convex/playerNameRules.js';
import { CloudAccountPage, ProfileSignOut, useCloudAccount } from '../account/CloudAccount';

const VYBRANE_ILLUSTRATED_WORDS = {
  B: 'býk',
  M: 'myš',
  P: 'pysk',
  R: 'ryba',
  S: 'syr',
  V: 'vydra',
  Z: 'pozývať'
};

function ProfileProgressBar({ mastered, learning = 0, total, label }) {
  return (
    <span
      className="smileys-progress-bar-bg nasobilka-progress-track"
      role="img"
      aria-label={label || `Zvládnuté: ${mastered}, rozpracované: ${learning}, spolu: ${total}`}
    >
      <span className="nasobilka-progress-mastered" style={{ flexGrow: mastered }} />
      <span className="nasobilka-progress-learning" style={{ flexGrow: learning }} />
      <span style={{ flexGrow: total - mastered - learning }} />
    </span>
  );
}

export default function PlayerProfileModal({ isOpen, onClose, onNameChange, initialTab = 'nasobilka' }) {
  const navigate = useNavigate();
  const account = useCloudAccount();
  const dialogRef = useRef(null);
  const contentRef = useRef(null);
  const contentId = useId();
  const [activeTab, setActiveTab] = useState(initialTab);
  const [loginOpen, setLoginOpen] = useState(false);
  const showLogin = loginOpen && !account?.isAuthenticated;
  const [selectedSmiley, setSelectedSmiley] = useState(null);
  const playerName = usePlayerName();
  const [isEditingName, setIsEditingName] = useState(false);
  const [nameInput, setNameInput] = useState('');
  const [nameError, setNameError] = useState('');
  const [isSavingName, setIsSavingName] = useState(false);
  const nameSaveInFlight = useRef(false);
  const nameErrorId = useId();

  useEffect(() => {
    if (!isOpen) return;
    const previousFocus = document.activeElement;
    dialogRef.current?.querySelector('button')?.focus();
    return () => previousFocus?.focus();
  }, [isOpen]);

  function handleDialogKeyDown(event) {
    // Keep game keyboard shortcuts inactive while using the profile.
    event.stopPropagation();
    if (event.key === 'Escape') onClose();
    if (event.key === 'Tab') {
      const buttons = [...dialogRef.current.querySelectorAll('button:not(:disabled), input, summary, [tabindex="0"]')].filter(element => element.getClientRects().length > 0);
      const first = buttons[0];
      const last = buttons[buttons.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last?.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first?.focus();
      }
    }
  }

  useEffect(() => {
    if (isOpen) {
      setNameError('');
      setIsEditingName(false);
      setSelectedSmiley(null);
      setActiveTab(initialTab);
      setLoginOpen(false);
    }
  }, [isOpen, initialTab]);

  useEffect(() => {
    if (account?.isAuthenticated) setLoginOpen(false);
  }, [account?.isAuthenticated]);

  const smileys = useMemo(() => (isOpen ? getSmileyCollection() : []), [isOpen]);
  const stats = useMemo(() => (isOpen ? getPlayerStats() : null), [isOpen]);
  const adaptiveProgress = useMemo(() => (isOpen ? getAdaptiveProgress(NASOBILKA_PROGRESS_ID) : {}), [isOpen, playerName]);
  const nasobilkaOverview = useMemo(
    () => (isOpen ? getNasobilkaOverview(adaptiveProgress) : []),
    [isOpen, adaptiveProgress]
  );
  const collectedSmileyIds = useMemo(() => new Set(isOpen ? getCollectedSmileyIds() : []), [isOpen]);
  const nasobilkaRewardsEarned = nasobilkaOverview.reduce(
    (sum, table) => sum + table.ops.filter(item => item.reward && collectedSmileyIds.has(item.reward.id)).length,
    0
  );
  const nasobilkaRewardsTotal = nasobilkaOverview.reduce(
    (sum, table) => sum + table.ops.filter(item => item.reward).length,
    0
  );

  if (!isOpen) return null;

  const collectedCount = stats ? stats.collectedSmileysCount : 0;
  const totalSmileys = stats ? stats.totalSmileysCount : 36;
  const percentCollected = Math.round((collectedCount / totalSmileys) * 100);
  const nasobilkaTotals = NASOBENIE_DELENIE_FACTS.reduce((totals, fact) => {
    const state = getFactState(adaptiveProgress[fact.id]);
    totals[state] += 1;
    return totals;
  }, { mastered: 0, learning: 0, fresh: 0 });
  const currentVybraneGroup = stats.vybraneGroups.find(group => group.nextLevel > 0);
  const completedVybraneGroups = stats.vybraneGroups.filter(group => group.nextLevel === 0).length;
  const completedVybraneLevels = stats.vybraneGroups.reduce((sum, group) => sum + group.completed, 0);
  const totalVybraneLevels = stats.vybraneGroups.reduce((sum, group) => sum + group.count, 0);
  const profileCards = [
    { id: 'stats', label: 'Štatistiky hrania', value: `${stats.totalStars} ★`, Icon: ChartIcon },
    { id: 'nasobilka', label: 'Násobilka', value: `${nasobilkaTotals.mastered} z ${NASOBENIE_DELENIE_FACTS.length}`, Icon: CalculatorIcon },
    { id: 'smileys', label: 'Zbierka smajlíkov', value: `${collectedCount} z ${totalSmileys}`, Icon: SmileyIcon },
    {
      id: 'vybrane',
      label: 'Vybrané slová',
      value: currentVybraneGroup ? `${currentVybraneGroup.letter} level ${currentVybraneGroup.nextLevel}` : 'Všetky zvládnuté',
      note: `${completedVybraneGroups} z ${stats.vybraneGroups.length} skupín`
    }
  ];

  function toggleLogin() {
    setLoginOpen(open => !open);
    setSelectedSmiley(null);
    if (contentRef.current) contentRef.current.scrollTop = 0;
  }

  const handleStartEdit = () => {
    setNameInput(playerName);
    setNameError('');
    setIsEditingName(true);
  };

  const handleSaveName = async (e) => {
    e.preventDefault();
    if (nameSaveInFlight.current) return;
    const candidate = normalizePlayerName(nameInput);
    if (!candidate) {
      setNameError('Zadaj meno s najviac 24 znakmi.');
      return;
    }
    nameSaveInFlight.current = true;
    setIsSavingName(true);
    setNameError('');
    try {
      if (account?.isAuthenticated) {
        const result = await account.renamePlayer(candidate.name);
        if (result.status !== 'saved') {
          setNameError(result.status === 'duplicate'
            ? 'Toto meno už používa iný hráč. Skús iné.'
            : 'Meno sa nepodarilo uložiť. Skús to znova.');
          return;
        }
      } else {
        setPlayerName(candidate.name);
      }
      setIsEditingName(false);
      onNameChange?.(candidate.name);
    } catch {
      setNameError('Meno sa nepodarilo uložiť. Skontroluj pripojenie a skús to znova.');
    } finally {
      nameSaveInFlight.current = false;
      setIsSavingName(false);
    }
  };

  const handleCancelEdit = () => {
    setIsEditingName(false);
    setNameInput(playerName);
    setNameError('');
  };

  return createPortal(
    <div className="profile-modal-backdrop" ref={dialogRef} onClick={onClose} onKeyDown={handleDialogKeyDown} role="dialog" aria-modal="true" aria-label="Profil hráča" data-scrollable>
      <div className="profile-modal-card" onClick={e => e.stopPropagation()}>
        <div className="profile-modal-header">
          <div className="profile-modal-title">
            <span className="profile-header-avatar">👧</span>
            <div className="profile-title-text-wrap">
              <div className="profile-identity-controls">
              {!isEditingName ? (
                <div className="profile-modal-name-row">
                  <h2>{playerName || 'Profil hráča'}</h2>
                  <button
                    type="button"
                    className="profile-name-edit-btn"
                    onClick={handleStartEdit}
                    title="Zmeniť meno"
                    aria-label="Zmeniť meno"
                  >
                    ✏️
                  </button>
                </div>
              ) : (
                <form className="profile-name-edit-form" onSubmit={handleSaveName}>
                  <input
                    type="text"
                    className="profile-name-input"
                    value={nameInput}
                    onChange={e => { setNameInput(e.target.value); setNameError(''); }}
                    disabled={isSavingName}
                    aria-invalid={Boolean(nameError)}
                    aria-describedby={nameError ? nameErrorId : undefined}
                    placeholder="Tvoje meno..."
                    maxLength={24}
                    autoFocus
                  />
                  <button
                    type="submit"
                    className="profile-name-save-btn"
                    title="Uložiť meno"
                    aria-label="Uložiť meno"
                    disabled={isSavingName}
                  >
                    ✓
                  </button>
                  <button
                    type="button"
                    className="profile-name-cancel-btn"
                    onClick={handleCancelEdit}
                    title="Zrušiť"
                    aria-label="Zrušiť"
                    disabled={isSavingName}
                  >
                    ✕
                  </button>
                  {isSavingName && <span role="status" className="profile-name-message">Ukladám meno…</span>}
                  {nameError && <span id={nameErrorId} role="alert" className="profile-name-message profile-name-message-error">{nameError}</span>}
                </form>
              )}
                {account && !account.isLoading && !account.isAuthenticated && (
                  <button type="button" className="profile-sign-in" aria-expanded={showLogin} aria-controls={contentId} onClick={toggleLogin}>
                    {showLogin ? 'Späť na profil' : 'Prihlásiť sa'}
                  </button>
                )}
              </div>
              {account?.isAuthenticated && <ProfileSignOut />}
              <p className="profile-subtitle">Tvoja zbierka smajlíkov a herné štatistiky</p>
            </div>
          </div>
          <button type="button" className="profile-modal-close" onClick={onClose} aria-label="Zavrieť">
            ✕
          </button>
        </div>

        {!showLogin && <div className="profile-summary-cards" role="group" aria-label="Prehľady profilu">
          {profileCards.map(({ id, label, value, note, Icon }) => (
            <button
              key={id}
              type="button"
              className="profile-summary-card"
              aria-pressed={activeTab === id}
              aria-controls={contentId}
              onClick={() => {
                if (activeTab === id) return;
                setActiveTab(id);
                setSelectedSmiley(null);
                contentRef.current.scrollTop = 0;
              }}
            >
              <span className="profile-summary-label">
                {Icon && <Icon size={16} aria-hidden="true" />}
                {label}
              </span>
              <strong className="profile-summary-value">{value}</strong>
              {note && <span className="profile-summary-note">{note}</span>}
              {id === 'nasobilka' && (
                <ProfileProgressBar {...nasobilkaTotals} total={NASOBENIE_DELENIE_FACTS.length} />
              )}
              {id === 'smileys' && (
                <ProfileProgressBar
                  mastered={collectedCount}
                  total={totalSmileys}
                  label={`Nazbieraných ${collectedCount} z ${totalSmileys} smajlíkov`}
                />
              )}
              {id === 'vybrane' && (
                <ProfileProgressBar
                  mastered={completedVybraneLevels}
                  total={totalVybraneLevels}
                  label={`Zvládnutých ${completedVybraneLevels} z ${totalVybraneLevels} úrovní vybraných slov`}
                />
              )}
            </button>
          ))}
        </div>}

        <div ref={contentRef} id={contentId} className="profile-modal-content" data-scrollable>
          {showLogin && <CloudAccountPage />}
          {!showLogin && activeTab === 'stats' && (
            <dl className="profile-stat-list">
              <div><dt>Získaných hviezdičiek</dt><dd>{stats.totalStars}</dd></div>
              <div><dt>Dokončených 5★ úrovní</dt><dd>{stats.completed5StarLevels}</dd></div>
              <div><dt>Odohraných opakovaní</dt><dd>{stats.opakovaniePlays}</dd></div>
            </dl>
          )}

          {!showLogin && activeTab === 'vybrane' && (
            <ul className="vybrane-profile-cards" aria-label="Skupiny vybraných slov">
              {stats.vybraneGroups.map(group => (
                <li
                  key={group.letter}
                  className="vybrane-profile-card"
                  aria-current={group === currentVybraneGroup ? 'step' : undefined}
                >
                  <div className="vybrane-profile-artwork">
                    <h3 className="vybrane-profile-letter" aria-label={`Vybrané slová po ${group.letter}`}>
                      {group.letter}
                    </h3>
                    <span className="vybrane-profile-illustration" aria-hidden="true" />
                  </div>
                  <span className="vybrane-profile-word">{VYBRANE_ILLUSTRATED_WORDS[group.letter]}</span>
                  <p>{group.completed} z {group.count} úrovní</p>
                  <ProfileProgressBar
                    mastered={group.completed}
                    total={group.count}
                    label={`Zvládnutých ${group.completed} z ${group.count} úrovní po ${group.letter}`}
                  />
                  {group === currentVybraneGroup && <small>Aktuálne level {group.nextLevel}</small>}
                  <div className="vybrane-profile-action">
                    <button
                      type="button"
                      className="vybrane-profile-play"
                      disabled={group !== currentVybraneGroup}
                      aria-label={`Hrať vybrané slová po ${group.letter}`}
                      onClick={() => {
                        onClose();
                        navigate(`/vybrane-${group.letter.toLowerCase()}`);
                      }}
                    >
                      Hrať
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}

          {!showLogin && activeTab === 'smileys' && (
            <div className="profile-smileys-view">
              <div className="smileys-progress-banner">
                <div className="smileys-progress-info">
                  <span className="smileys-progress-text">
                    Odomknutých <strong>{collectedCount}</strong> z <strong>{totalSmileys}</strong> smajlíkov
                  </span>
                  <span className="smileys-progress-percent">{percentCollected}%</span>
                </div>
                <div className="smileys-progress-bar-bg">
                  <div className="smileys-progress-bar-fill" style={{ width: `${percentCollected}%` }} />
                </div>
                <p className="smileys-hint">
                  💡 Hraj hru <strong>Opakovanie</strong> pred vybranými slovami a získaj za každé úspešné kolo nového smajlíka do zbierky!
                  Ďalších smajlíkov získaš za zvládnutie celej násobilky v matematických hrách.
                </p>
              </div>

              <div className="smileys-grid">
                {smileys.map(smiley => (
                  <button
                    key={smiley.id}
                    type="button"
                    className={`smiley-card${smiley.unlocked ? ' unlocked' : ' locked'}${
                      selectedSmiley?.id === smiley.id ? ' selected' : ''
                    }`}
                    onClick={() => setSelectedSmiley(prev => (prev?.id === smiley.id ? null : smiley))}
                    title={smiley.unlocked ? `${smiley.name} (${smiley.category})` : 'Klikni pre info o odomknutí'}
                  >
                    <span className="smiley-emoji">{smiley.unlocked ? smiley.emoji : '🔒'}</span>
                    <span className="smiley-name">{smiley.unlocked ? smiley.name : '???'}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {!showLogin && activeTab === 'nasobilka' && (
            <div className="profile-nasobilka-view">
              <div className="smileys-progress-banner">
                <div className="smileys-progress-info">
                  <span className="smileys-progress-text">
                    Zvládnuté násobilky: <strong>{nasobilkaRewardsEarned}</strong> z <strong>{nasobilkaRewardsTotal}</strong>
                  </span>
                </div>
                <div className="nasobilka-legend">
                  <span className="nasobilka-legend-item">
                    <span className="nasobilka-fact fresh nasobilka-legend-swatch" /> ešte neprecvičený
                  </span>
                  <span className="nasobilka-legend-item">
                    <span className="nasobilka-fact learning nasobilka-legend-swatch" /> učím sa (1× správne)
                  </span>
                  <span className="nasobilka-legend-item">
                    <span className="nasobilka-fact mastered nasobilka-legend-swatch" /> zvládnutý ({MASTERY_STREAK}× správne)
                  </span>
                </div>
                <p className="smileys-hint">
                  💡 Pokrok sa počíta z <strong>Adaptívneho rátania</strong>, <strong>Kvietkov</strong>, násobenia a delenia. Keď zvládneš všetky príklady jednej násobilky, získaš smajlíka.
                </p>
              </div>

              {nasobilkaOverview.map(tableInfo => (
                <details key={tableInfo.table} className="nasobilka-table-card" open>
                  <summary className="nasobilka-table-summary">
                    <h3>
                      <span className="nasobilka-table-header">
                        <span>Násobilka {tableInfo.table}</span>
                        <span className="nasobilka-table-progress">
                          {tableInfo.mastered} z {tableInfo.total}
                        </span>
                      </span>
                      <ProfileProgressBar {...tableInfo} />
                    </h3>
                  </summary>

                  {tableInfo.ops.map(opInfo => {
                    const rewardUnlocked = Boolean(opInfo.reward && collectedSmileyIds.has(opInfo.reward.id));
                    return (
                      <div key={opInfo.op} className="nasobilka-op-section">
                        <div className="nasobilka-op-header">
                          <span className="nasobilka-op-title">
                            {opInfo.label} <span className="nasobilka-op-count">({opInfo.mastered}/{opInfo.total})</span>
                          </span>
                          {opInfo.reward && (
                            <button
                              type="button"
                              className={`nasobilka-reward-badge${rewardUnlocked ? ' unlocked' : ' locked'}`}
                              onClick={() => setSelectedSmiley({ ...opInfo.reward, unlocked: rewardUnlocked })}
                              title={rewardUnlocked ? opInfo.reward.name : 'Smajlík za zvládnutie'}
                              aria-label={rewardUnlocked ? opInfo.reward.name : 'Smajlík za zvládnutie – ešte neodomknutý'}
                            >
                              {rewardUnlocked ? opInfo.reward.emoji : '🔒'}
                            </button>
                          )}
                        </div>
                        <div className="nasobilka-facts-grid">
                          {opInfo.facts.map(fact => (
                            <div
                              key={fact.id}
                              className={`nasobilka-fact ${fact.state}`}
                              title={`${fact.text} = ${fact.result}`}
                            >
                              <span className="nasobilka-fact-text">{fact.text}</span>
                              <span className="nasobilka-fact-dots" aria-label={`${fact.streak} z ${MASTERY_STREAK} správne`}>
                                {Array.from({ length: MASTERY_STREAK }).map((_, dotIndex) => (
                                  <span key={dotIndex} className={dotIndex < fact.streak ? 'dot on' : 'dot'} />
                                ))}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </details>
              ))}
            </div>
          )}
        </div>

        <div className="profile-modal-footer">
          <button type="button" className="btn-profile-close" onClick={onClose}>
            Zavrieť
          </button>
        </div>

        {selectedSmiley && (
          <div
            className="smiley-detail-backdrop"
            onClick={() => setSelectedSmiley(null)}
            role="dialog"
            aria-modal="true"
            aria-label="Detail smajlíka"
          >
            <div
              className={`smiley-detail-card${selectedSmiley.unlocked ? '' : ' locked-detail'}`}
              onClick={e => e.stopPropagation()}
            >
              <div className="smiley-detail-avatar">
                <span className="smiley-detail-emoji">{selectedSmiley.unlocked ? selectedSmiley.emoji : '🔒'}</span>
              </div>
              <div className="smiley-detail-info">
                <span className="smiley-detail-tag">
                  {selectedSmiley.unlocked ? `✨ ${selectedSmiley.category}` : '🔒 Ešte neodomknutý'}
                </span>
                <h4>{selectedSmiley.unlocked ? selectedSmiley.name : 'Záhadný smajlík'}</h4>
                <p>
                  {selectedSmiley.unlocked
                    ? selectedSmiley.desc
                    : selectedSmiley.unlockHint ||
                      'Tento smajlík čaká na odomknutie. Získaš ho úspešným dokončením kola v hre Opakovanie!'}
                </p>
                <span className="smiley-detail-count">
                  V zbierke máš už <strong>{collectedCount}</strong> z <strong>{totalSmileys}</strong> smajlíkov!
                </span>
              </div>
              <button
                type="button"
                className="smiley-detail-close"
                onClick={() => setSelectedSmiley(null)}
                title="Zavrieť detail"
                aria-label="Zavrieť detail"
              >
                ✕
              </button>
            </div>
          </div>
        )}
      </div>
    </div>,
    document.body
  );
}
