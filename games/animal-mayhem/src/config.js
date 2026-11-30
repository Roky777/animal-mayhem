/** Default config, merged under window.gameConfig so missing keys never crash. */
export const DEFAULTS = {
  soundVolume: 0.9,
  musicVolume: 0.2,
  grade: 1,
  questionsPerRound: 3,
  stopsPerSafari: 5,
  playSoundTwice: false,
  adaptiveDifficulty: true,
  farm: {
    treeApples: 5,
    tree: { x: 200, y: 400 },
    cow: { x: 170, y: 960 },
    horse: { x: 540, y: 900 },
    pig: { x: 470, y: 1120 },
  },
};

function isObj(v) { return v && typeof v === 'object' && !Array.isArray(v); }

export function mergeConfig(defaults, cfg) {
  const out = {};
  for (const k of Object.keys(defaults)) {
    const d = defaults[k];
    const v = cfg ? cfg[k] : undefined;
    out[k] = isObj(d) ? mergeConfig(d, isObj(v) ? v : {}) : (v === undefined ? d : v);
  }
  return out;
}
