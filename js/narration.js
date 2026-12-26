import { narrationLines } from "./narration-lines.mjs";

const labels = {
  en: { blocked: "Tap to hear the narration", error: "Narration couldn’t load. Tap to retry." },
  es: { blocked: "Toca para escuchar la guía", error: "No se pudo cargar la voz. Toca para reintentar." }
};

export function createNarration(status) {
  // Reusing the element retains the playback permission granted by Start on iOS.
  const audio = new Audio();
  audio.preload = "auto";
  let language, screen, phase = "idle", attempt = 0, afterIntro;

  function setPhase(next) {
    phase = next;
    const copy = labels[language];
    if (!copy) return;
    const message = phase === "error" ? copy.error
      : phase === "blocked" && screen !== 1 ? copy.blocked : "";
    if (status.textContent !== message) status.textContent = message;
  }

  async function play() {
    const request = ++attempt;
    setPhase("starting");
    try {
      await audio.play();
      if (request === attempt) setPhase("playing");
    } catch (err) {
      if (request !== attempt) return;
      setPhase(err.name === "NotAllowedError" ? "blocked" : "error");
    }
  }

  function retry() {
    if (phase !== "error" && phase !== "blocked") return;
    if (audio.error) audio.load();
    play();
  }
  document.addEventListener("click", retry);
  document.addEventListener("keyup", retry);
  audio.addEventListener("error", () => { if (phase !== "awaiting-picture" && phase !== "painted" && audio.error) setPhase("error"); });
  audio.addEventListener("ended", () => {
    if (!audio.ended) return;
    setPhase("ended");
    const advance = afterIntro;
    afterIntro = undefined;
    advance?.();
  });

  return {
    total: narrationLines.length,
    // Hold the opening pose until the first audio sample. A finished or
    // missing clip must leave the last pose visible and navigation usable.
    get cueTime() {
      if (phase === "ended" || phase === "error") return Infinity;
      return phase === "playing" ? audio.currentTime : 0;
    },
    // Let the camera reach its subject before the first play request.
    // From that point, hold the shot while the recording is loading or
    // rebuffering. A failed recording must still let the tour continue.
    get holdingScene() {
      return phase === "starting" || phase === "blocked" ||
        (phase === "playing" && audio.readyState < audio.HAVE_FUTURE_DATA);
    },
    get waitingForEnd() { return phase !== "ended" && phase !== "error"; },
    get pendingCue() { return phase === "awaiting-picture" ? narrationLines[screen - 1].id : null; },
    setScreen(nextLanguage, nextScreen) {
      if (language === nextLanguage && screen === nextScreen) return;
      ++attempt;
      audio.pause();
      const recording = narrationLines[nextScreen - 1];
      language = nextLanguage;
      screen = nextScreen;
      afterIntro = undefined;
      audio.src = new URL(`../assets/narration/${language}/${recording.id}.mp3`, import.meta.url).href;
      setPhase("awaiting-picture");
    },
    pictureDrawn() {
      if (phase !== "awaiting-picture") return;
      setPhase("painted");
      const request = attempt;
      // The canvas and the caption from this draw get a paint opportunity
      // before play(). A jump or language change invalidates this callback.
      requestAnimationFrame(() => {
        if (request === attempt && phase === "painted") play();
      });
    },
    startIntro(advance) {
      // Browsers that require a gesture get their first audible play in this
      // click. Finish the introduction and take that same Start press forward.
      if (afterIntro) {
        // A second deliberate Start tap can move past the playing introduction.
        afterIntro = undefined;
        advance();
        return;
      }
      if (phase === "blocked" || phase === "error" || (phase === "starting" && audio.paused)) {
        afterIntro = advance;
        if (audio.error) audio.load();
        play();
      } else {
        advance();
      }
    }
  };
}
