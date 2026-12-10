import { useParentMode, ParentMasteryToggle } from '../../../../parent/ParentMode';
import LevelCard from './LevelCard';
import styles from './LevelSelect.module.scss';

export default function LevelSelect({ levels, levelStars, levelPlays, savedStates, isLevelUnlocked, onSelect, maxLevelPlays, onMasteryUpdate }) {
  const { enabled } = useParentMode();
  return (
    <div className={styles.grid} data-scrollable>
      {levels.map((level, index) => {
        const unlocked = isLevelUnlocked(index);
        const card = <LevelCard key={level.id} level={level} index={index} stars={levelStars[index] || 0} plays={levelPlays[index] || 0} saved={savedStates[index]} unlocked={unlocked} maxLevelPlays={maxLevelPlays} onSelect={onSelect} />;
        return enabled ? <div key={level.id}>
          {card}
          <ParentMasteryToggle label={`Block Out level ${level.id}`} mastered={levelStars[index] === 5}
            gameId="blockOut" levelIndex={index} levelCount={levels.length} onUpdate={onMasteryUpdate} />
        </div> : card;
      })}
    </div>
  );
}