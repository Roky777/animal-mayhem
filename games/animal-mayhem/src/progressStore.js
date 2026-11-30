/** Browser/platform shell around pure progress rules. Accesses browser APIs only when called. */
import { createProgress } from './logic/progress.js';

let cached = createProgress();
let loaded = false;
const STORAGE_KEY = 'little-wild-world-progress-v1';

export async function loadProgress() {
  if (loaded) return cached;
  let raw = null;
  try {
    if (typeof localStorage !== 'undefined') raw = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
  } catch (e) { /* storage can be unavailable in a private sandbox */ }
  try {
    if (window.lib && window.lib.getUserGameState) {
      const result = await window.lib.getUserGameState();
      if (result && result.state) raw = result.state;
    }
  } catch (e) { /* keep local progress if platform storage is unavailable */ }
  cached = createProgress(raw || {});
  loaded = true;
  return cached;
}

export function currentProgress() { return cached; }

export async function saveProgress(progress) {
  cached = createProgress(progress);
  try {
    if (typeof localStorage !== 'undefined') localStorage.setItem(STORAGE_KEY, JSON.stringify(cached));
  } catch (e) { /* no local storage */ }
  try {
    if (window.lib && window.lib.saveUserGameState) await window.lib.saveUserGameState(cached);
  } catch (e) { /* saved locally when possible */ }
  return cached;
}
