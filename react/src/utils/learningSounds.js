import { SoundEffects, sounds as blockOutSounds } from '../games/odmeny/soundEffects.js';
import { writeGameStorage } from './gameStorage.js';

const STORAGE_KEY = 'laurickaSoundPreferencesV1';
const CHANGE_EVENT = 'lauricka-sound-change';

export const INCORRECT_SOUNDS = [
  { id: 'soft-tap', name: 'Jemné klopnutie', description: 'Dve krátke, mäkké klopnutia. Nenápadné upozornenie.' },
  { id: 'bubbles', name: 'Klesajúce bublinky', description: 'Tri zaoblené tóny smerom nadol. Hravý zvuk bez ostrého bzučania.' },
  { id: 'oops', name: 'Krátke „ups“', description: 'Jeden mäkký klesajúci tón, ktorý naznačí ďalší pokus.' }
];
export const COMPLETION_SOUNDS = [
  { id: 'stars', name: 'Hviezdičky', description: 'Krátke stúpajúce cinknutie na oslavu dokončenia.' },
  { id: 'fanfare', name: 'Víťazná melódia', description: 'Výraznejšia veselá melódia z piatich tónov.' },
  { id: 'chord', name: 'Pokojný akord', description: 'Jemný súzvuk s doznením. Pokojnejšia odmena za celý level.' }
];

function normalize(value) {
  return {
    muted: value?.muted === true,
    incorrect: INCORRECT_SOUNDS.some(sound => sound.id === value?.incorrect) ? value.incorrect : null,
    complete: COMPLETION_SOUNDS.some(sound => sound.id === value?.complete) ? value.complete : null
  };
}
function readPreferences() {
  try { return normalize(JSON.parse(localStorage.getItem(STORAGE_KEY))); }
  catch { return normalize(null); }
}

let preferences = readPreferences();
const engine = new SoundEffects();

function applyMute() {
  for (const player of [engine, blockOutSounds]) {
    player.setMuted(preferences.muted);
    if (preferences.muted && player.ctx) {
      const context = player.ctx;
      player.ctx = null;
      if (context.state !== 'closed') context.close().catch(() => {});
    }
  }
}
applyMute();

export function getSoundPreferences() { return preferences; }
export function setSoundPreferences(patch) {
  preferences = normalize({ ...preferences, ...patch });
  try { writeGameStorage(STORAGE_KEY, JSON.stringify(preferences)); } catch { /* Keep the setting for this session. */ }
  applyMute();
  window.dispatchEvent(new Event(CHANGE_EVENT));
}
export function subscribeSoundPreferences(listener) {
  window.addEventListener(CHANGE_EVENT, listener);
  window.addEventListener('storage', listener);
  return () => {
    window.removeEventListener(CHANGE_EVENT, listener);
    window.removeEventListener('storage', listener);
  };
}
if (typeof window !== 'undefined') {
  window.addEventListener('storage', event => {
    if (event.key !== STORAGE_KEY && event.key !== null) return;
    preferences = readPreferences();
    applyMute();
  });
}

// The same note scores drive the live previews and exported listening samples.
export function scheduleFeedback(context, category, id, delay = 0) {
  const plans = {
    'soft-tap': [[220, 0, .11, 'triangle', .12, 150], [185, .13, .12, 'triangle', .09, 135]],
    bubbles: [[493.88, 0, .16, 'sine', .13], [392, .12, .16, 'sine', .12], [329.63, .24, .19, 'sine', .11]],
    oops: [[440, 0, .27, 'triangle', .1, 220]],
    stars: [[523.25, 0, .2, 'triangle', .12], [659.25, .1, .2, 'triangle', .12], [783.99, .2, .22, 'triangle', .12], [1046.5, .3, .36, 'sine', .13]],
    fanfare: [[392, 0, .17, 'triangle', .12], [523.25, .16, .18, 'triangle', .13], [659.25, .32, .18, 'triangle', .13], [783.99, .48, .18, 'triangle', .13], [1046.5, .66, .48, 'triangle', .14]],
    chord: [[523.25, 0, .95, 'sine', .09], [659.25, .05, .95, 'sine', .08], [783.99, .1, .95, 'sine', .08], [1046.5, .2, .85, 'sine', .055]]
  };
  const options = category === 'incorrect' ? INCORRECT_SOUNDS : COMPLETION_SOUNDS;
  if (!options.some(option => option.id === id)) return;
  scheduleNotes(context, plans[id], context.currentTime + delay);
}

function scheduleNotes(context, notes, time) {
  for (const [frequency, offset, duration, type, volume, endFrequency] of notes) {
    const start = time + offset;
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, start);
    if (endFrequency) oscillator.frequency.exponentialRampToValueAtTime(endFrequency, start + duration);
    gain.gain.setValueAtTime(.001, start);
    gain.gain.exponentialRampToValueAtTime(volume, start + .008);
    gain.gain.exponentialRampToValueAtTime(.001, start + duration);
    oscillator.connect(gain);
    gain.connect(context.destination);
    oscillator.start(start);
    oscillator.stop(start + duration + .01);
  }
}

// Keep the water and growth cues on the same timeline as the garden animation.
export const GARDEN_WATER_START = 180;
export const GARDEN_GROWTH_START = 760;
const GARDEN_CHIMES = [
  [659.25, 0, .34, 'sine', .105], [880, .075, .38, 'sine', .09],
  [1108.73, .15, .41, 'sine', .08], [1318.51, .23, .48, 'sine', .075],
  [1760, .28, .5, 'sine', .035], [2637.02, .23, .29, 'sine', .025]
];

function playGardenWatering({ grows, completes }) {
  if (preferences.muted) return;
  try {
    engine.init();
    const context = engine.ctx;
    if (!context) return;
    const now = context.currentTime;
    const pourStart = now + GARDEN_WATER_START / 1000;
    const growthDelay = GARDEN_GROWTH_START / 1000;
    const duration = .56;
    const buffer = context.createBuffer(1, Math.ceil(context.sampleRate * duration), context.sampleRate);
    const samples = buffer.getChannelData(0);
    for (let index = 0; index < samples.length; index += 1) {
      const time = index / context.sampleRate;
      const ripple = .65 + .2 * Math.sin(time * 170) + .15 * Math.sin(time * 91);
      samples[index] = (2 * Math.random() - 1) * ripple;
    }

    const stream = context.createBufferSource();
    const filter = context.createBiquadFilter();
    const volume = context.createGain();
    stream.buffer = buffer;
    filter.type = 'bandpass';
    filter.Q.value = .7;
    filter.frequency.setValueAtTime(1700, pourStart);
    filter.frequency.linearRampToValueAtTime(2750, pourStart + .18);
    filter.frequency.linearRampToValueAtTime(1300, pourStart + duration);
    volume.gain.setValueAtTime(0, pourStart);
    volume.gain.linearRampToValueAtTime(.42, pourStart + .08);
    volume.gain.linearRampToValueAtTime(.32, pourStart + .38);
    volume.gain.linearRampToValueAtTime(0, pourStart + duration);
    stream.connect(filter);
    filter.connect(volume);
    volume.connect(context.destination);
    stream.start(pourStart);

    scheduleNotes(context, [
      [1250, .12, .07, 'sine', .035, 510], [980, .24, .08, 'sine', .04, 470],
      [1480, .38, .06, 'sine', .03, 720], [880, .49, .07, 'sine', .024, 430]
    ], pourStart);

    if (grows) scheduleNotes(context, GARDEN_CHIMES, now + growthDelay);
    if (completes && preferences.complete) scheduleFeedback(context, 'complete', preferences.complete, growthDelay + .8);
    if (!grows && preferences.incorrect) scheduleFeedback(context, 'incorrect', preferences.incorrect, growthDelay);
  } catch { /* Audio is optional; unsupported browsers must remain playable. */ }
}

export function previewFeedback(category, id, delay = 0) {
  try {
    engine.init();
    if (engine.ctx) scheduleFeedback(engine.ctx, category, id, delay);
  } catch { /* Audio is optional; unsupported browsers must remain playable. */ }
}
export function previewCorrect() {
  const muted = engine.isMuted();
  try { engine.setMuted(false); engine.playBlockOut(); }
  catch { /* Audio fallback. */ }
  finally { engine.setMuted(muted); }
}

export const learningSounds = {
  gardenWatering: playGardenWatering,
  correct() { if (!preferences.muted) previewCorrect(); },
  incorrect() { if (!preferences.muted && preferences.incorrect) previewFeedback('incorrect', preferences.incorrect); },
  complete(delay = 0) { if (!preferences.muted && preferences.complete) previewFeedback('complete', preferences.complete, delay); }
};
