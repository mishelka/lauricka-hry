import type { LearnedNumber } from "./numberProgress";
type Outcome = "played" | "blocked" | "failed" | "stopped";
const files = import.meta.glob<string>("./number-voice/*.mp3", { eager: true, query: "?url", import: "default" });

let audio: HTMLAudioElement | null = null;
let stopCurrent: (() => void) | null = null;

export function stopNumberAudio() { stopCurrent?.(); }

export function playNumber(number: LearnedNumber): Promise<Outcome> {
  stopNumberAudio();
  const player = audio ?? (audio = new Audio());
  const file = files[`./number-voice/${number}.mp3`];
  if (!file) return Promise.resolve("failed");
  const src = new URL(file, document.baseURI).href;
  if (player.src !== src) player.src = src;
  else if (player.currentTime) player.currentTime = 0;
  return new Promise(resolve => {
    const onEnd = () => settle("played");
    const onError = () => settle("failed");
    const stop = () => { settle("stopped"); player.pause(); };
    const timer = window.setTimeout(() => { settle("failed"); player.pause(); }, 9500);
    function settle(result: Outcome) {
      if (stopCurrent !== stop) return;
      stopCurrent = null;
      window.clearTimeout(timer);
      player.removeEventListener("ended", onEnd);
      player.removeEventListener("error", onError);
      resolve(result);
    }
    stopCurrent = stop;
    player.addEventListener("ended", onEnd);
    player.addEventListener("error", onError);
    try {
      void player.play().catch((error: unknown) => settle(error instanceof DOMException && error.name === "NotAllowedError" ? "blocked" : "failed"));
    } catch { settle("failed"); }
  });
}
