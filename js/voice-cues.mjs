// Seconds into the shipped recordings. These are speech cues, independent
// of the example timer in the corner and the speed of a device's renderer.
export const cues = {
  en: { gpuAnswer: 6.65, city: 3.80, money: 5.95, cellular: 5.12, cables: 8.16, building: 4.45, returned: 7.85 },
  es: { gpuAnswer: 11.06, city: 4.92, money: 7.58, cellular: 6.60, cables: 8.24, building: 5.55, returned: 9.85 }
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

// The globe zoom ends before speech starts. The camera then follows the
// actual recording, even while the story clock is waiting for the next tap.
export function fiberAt(language, seconds) {
  const start = language === "es" ? 2.50 : 2.42;
  const infrared = language === "es" ? 8.46 : 7.82;
  const ramp = (a,b) => {
    const u = Math.max(0, Math.min(1, (seconds-a)/(b-a)));
    return u*u*(3-2*u);
  };
  return {
    phase: seconds < start ? "byte" : seconds < 4.65 ? "armor" : seconds < infrared ? "glass" : "signal",
    peel: ramp(start-.35,4.7),
    fibres: ramp(3.85,5.7),
    lasers: ramp(4.25,4.7),
    layers: ramp(.05,3.96),
    core: ramp(3.2,5.92),
    strands: ramp(5.32,8.8),
    follow: ramp(8.15,11.95)
  };
}
