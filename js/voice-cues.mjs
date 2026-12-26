// Seconds into the shipped recordings. These are speech cues, independent
// of the example timer in the corner and the speed of a device's renderer.
export const cues = {
  en: {
    city: 3.80, money: 5.95, settled: 7.14, tap: 5.34, router: 2.18, cellular: 5.12, cables: 6.66,
    florida: 7.02, newYork: 9.39, finish: 11.96, gate: 7.15, wifi: 5.02,
    unlock: .72, bytes: 2.12, letters: 3.68, building: 4.45, returned: 7.85
  },
  es: {
    city: 4.92, money: 7.58, settled: 8.28, tap: 5.90, router: 2.60, cellular: 6.60, cables: 8.02,
    florida: 7.50, newYork: 10.70, finish: 13.85, gate: 8.95, wifi: 4.72,
    unlock: .88, bytes: 2.48, letters: 4.04, building: 5.55, returned: 9.85
  }
};

// The narrator points out one endpoint at a time. Suppress the repeating
// travel pulse during those two phrases so it cannot point at the other city.
export function routeAt(language, seconds) {
  const { florida, newYork, finish } = cues[language];
  if (seconds < florida || seconds >= finish) return null;
  const home = seconds < newYork;
  const age = home ? (seconds - florida) / (newYork - florida)
    : (seconds - newYork) / (finish - newYork);
  return { pin: home ? 0 : 1, age };
}

export function replyAt(language, seconds) {
  const { unlock, bytes, letters } = cues[language];
  if (seconds < unlock) return "sealed";
  if (seconds < bytes) return "unlocked";
  return seconds < letters ? "bytes" : "read";
}

export function shoreAt(language, seconds) {
  // Spend more of the approach on the submerged slope. At the waterline
  // the camera is about one quarter of the way along this particular path.
  const t = Math.max(0, Math.min(1, seconds / cues[language].gate));
  const u = t ** 1.38;
  return u * u * (3 - 2 * u);
}

// Place the Send press, cable crossing, data center and return on the
// spoken beats. The opening previews the route before the example clock runs.
export function introAt(language, seconds) {
  const [send, cable, center, reply, home] = language === "es"
    ? [1.58, 4.68, 7.16, 9.48, 12.32]
    : [1.72, 3.94, 6.66, 8.18, 10.42];
  const ramp = (start, end) => {
    const u = Math.max(0, Math.min(1, (seconds - start) / (end - start)));
    return u * u * (3 - 2 * u);
  };
  const arrive = center + 0.90;
  const pullback = ramp(reply, home);
  return {
    phase: seconds < cable ? "phone" : seconds < center ? "ocean" : seconds < reply ? "center" : "reply",
    pushIn: ramp(0, send + .55),
    tap: ramp(send - .15, send + .55),
    progress: .95 * (ramp(send, arrive) - ramp(reply + .26, home)),
    overWater: ramp(send + .70, cable + 1.64),
    atCenter: ramp(center - .75, arrive),
    pullback
  };
}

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

// The same physical route plays at the pace of each recording. The
// signal reaches the shore, dives and stops at the magnified section.
export function fiberAt(language, seconds) {
  const [water, inside, armor, glass, infrared, end] = language === "es"
    ? [5.82, 7.55, 9.22, 10.90, 14.70, 18.45]
    : [4.80, 6.32, 8.10, 9.65, 13.15, 16.40];
  const ramp = (a,b) => {
    const u = Math.max(0, Math.min(1, (seconds-a)/(b-a)));
    return u*u*(3-2*u);
  };
  return {
    phase: seconds < inside ? "shore" : seconds < armor ? "inside" :
      seconds < glass ? "armor" : seconds < infrared ? "glass" : "signal",
    beach: ramp(0, water) ** 1.6,
    dive: ramp(water-1.04, inside),
    zoom: ramp(water+.35, inside),
    orbit: ramp(inside+.10, armor+.16),
    peel: ramp(armor-.17, glass+.4),
    fibres: ramp(glass-.35, glass+1.6),
    lasers: ramp(glass+.2, glass+1.1),
    layers: ramp(armor, glass+.52),
    core: ramp(glass-.28, glass+2.0),
    strands: ramp(glass+1.25, infrared+.75),
    follow: ramp(infrared, end)
  };
}

// Reveal the example before naming the concept. Each language uses its
// own recording clock so a slow frame or a pause cannot advance the lesson.
export function tokensAt(language, seconds) {
  const [split, numbers, capital, token] = language === "es"
    ? [2.22, 3.84, 6.32, 10.4]
    : [1.15, 2.60, 4.60, 7.36];
  const ramp = (a,b) => {
    const t = Math.max(0, Math.min(1, (seconds-a)/(b-a)));
    return t*t*(3-2*t);
  };
  return {
    phase: seconds < numbers ? "say" : seconds < token ? "numbers" : "token",
    split: ramp(split, numbers-.18),
    reveal: ramp(numbers+.15, capital-.22),
    example: seconds >= capital && seconds < token
  };
}

// Each arrival after Paris adds exactly one token, including the comma
// and period. The first pass spans two screens and waits for the reveal.
const predictionCues = {
  en: { context:6.3, layers:3.75, math:6.35, ready:10.7, reuse:5.93,
        arrivals:[2.32,5.56,8.21,10.92,11.67,12.46] },
  es: { context:7.1, layers:5.25, math:8.35, ready:13.6, reuse:6.49,
        arrivals:[2.44,6.20,9.38,11.25,12.70,13.55,14.48] }
};

export function predictionAt(language, screen, seconds) {
  const c = predictionCues[language];
  if (screen === "scores") return { phase:seconds < c.context ? "say" : "context" };
  if (screen === "predict") {
    return {
      phase:seconds < c.layers ? "say" : seconds < c.math ? "layers" : "math",
      count:1, input:0, progress:Math.max(0,Math.min(1,(seconds-c.layers)/(c.ready-c.layers)))
    };
  }
  const times=c.arrivals;
  let added=0;
  while (added<times.length && seconds>=times[added]) added++;
  const done=added===times.length;
  const elapsed=added ? seconds-times[added-1] : 0;
  // Briefly hold the result on the right, then feed it back on the left.
  const hold=added===1 ? .95 : .32;
  const showingResult=done || (added>0 && elapsed<hold);
  const progress=showingResult || !added ? 1 :
    (elapsed-hold)/(times[added]-times[added-1]-hold);
  return {
    phase:done ? "complete" : seconds>=c.reuse ? "reuse" : added ? "comma" : "say",
    count:1+added, input:showingResult ? added-1 : added, progress,
    feedback:showingResult && !done ? Math.max(0,(elapsed/hold-.20)/.80) : 0
  };
}
