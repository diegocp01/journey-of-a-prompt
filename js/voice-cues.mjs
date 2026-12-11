// Seconds into the shipped recordings. These are speech cues, independent
// of the example timer in the corner and the speed of a device's renderer.
export const cues = {
  en: { cellular: 5.12, cables: 8.16, building: 4.45, returned: 7.85 },
  es: { cellular: 6.60, cables: 8.24, building: 5.55, returned: 9.85 }
};

// The miniature compresses the trip. Hold the envelope at the computers
// while the narrator explains where most of the example time went.
export function recapAt(language, seconds) {
  const { building, returned } = cues[language];
  const phase = seconds < building ? 0 : seconds < returned ? 1 : 2;
  const ease = t => {
    t = Math.max(0, Math.min(1, t));
    return t * t * (3 - 2 * t);
  };
  const out = ease(seconds / 2.6);
  const back = ease((seconds - returned + 1.55) / 1.55);
  return { phase, progress: .06 + .89 * (out - back) };
}
