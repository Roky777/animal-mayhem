/** Pure completion, grade, animal discovery, retry assistance and star tracking. */
export const LEVEL_IDS = [
  'farm-apple', 'farm-muddy-pig', 'farm-peek',
  'jungle-banana', 'jungle-water-party', 'jungle-peek',
  'pond-duck', 'pond-frog', 'pond-peek',
];

export const ANIMAL_IDS = [
  'cow', 'horse', 'pig', 'chicken', 'sheep', 'bunny', 'dog', 'cat', 'bird', 'bee',
  'monkey', 'elephant', 'lion', 'parrot', 'giraffe', 'crocodile',
  'tiger', 'camel', 'polar_bear', 'penguin', 'zebra', 'deer', 'bear', 'owl', 'bat', 'wolf', 'snake', 'caterpillar',
  'duck', 'frog', 'turtle', 'crab', 'fish', 'swan', 'whale', 'cuckoo', 'crow', 'butterfly', 'ant', 'ladybird', 'grasshopper', 'spider', 'heron',
];

export function createProgress(raw = {}) {
  const source = Array.isArray(raw.stickers) ? raw.stickers : [];
  const stickers = [...new Set(source.filter((id) => LEVEL_IDS.includes(id)))];
  const discSource = Array.isArray(raw.discovered) ? raw.discovered : [];
  const discovered = [...new Set(discSource.filter((id) => ANIMAL_IDS.includes(id)))];
  const gradeVal = Number(raw.grade);
  const grade = [1, 2, 3].includes(gradeVal) ? gradeVal : 0; // 0 = not chosen yet
  const lastPlace = ['farm', 'jungle', 'pond'].includes(raw.lastPlace) ? raw.lastPlace : 'farm';
  const diffVal = Number(raw.difficultyOffset);
  const difficultyOffset = [-1, 0, 1].includes(diffVal) ? diffVal : 0;
  const attempts = {};
  if (raw.attempts && typeof raw.attempts === 'object') {
    for (const id of LEVEL_IDS) {
      const value = Number(raw.attempts[id]);
      if (Number.isFinite(value) && value > 0) attempts[id] = Math.min(99, Math.floor(value));
    }
  }
  const fallbackIndex = LEVEL_IDS.findIndex(id => !stickers.includes(id));
  const nextLevelIndex = Number.isInteger(raw.nextLevelIndex) && raw.nextLevelIndex >= 0 && raw.nextLevelIndex < LEVEL_IDS.length
    ? raw.nextLevelIndex : Math.max(0, fallbackIndex);
  return { stickers, discovered, grade, lastPlace, difficultyOffset, attempts, nextLevelIndex };
}

export function recordRoundResult(progress, mistakes = 0) {
  const next = createProgress(progress);
  if (mistakes >= 2) next.difficultyOffset = -1;
  else if (mistakes === 0) next.difficultyOffset = 1;
  else next.difficultyOffset = 0;
  return next;
}

export function setGrade(progress, grade) {
  const next = createProgress(progress);
  if ([1, 2, 3].includes(grade)) next.grade = grade;
  return next;
}

export function setLastPlace(progress, place) {
  const next = createProgress(progress);
  if (['farm', 'jungle', 'pond'].includes(place)) next.lastPlace = place;
  return next;
}

export function discoverAnimal(progress, animalId) {
  const next = createProgress(progress);
  if (ANIMAL_IDS.includes(animalId) && !next.discovered.includes(animalId)) {
    next.discovered.push(animalId);
  }
  return next;
}

export function beginLevel(progress, levelId) {
  const next = createProgress(progress);
  if (!LEVEL_IDS.includes(levelId) || next.stickers.includes(levelId)) return next;
  next.attempts[levelId] = (next.attempts[levelId] || 0) + 1;
  return next;
}

export function attemptCount(progress, levelId) {
  return createProgress(progress).attempts[levelId] || 0;
}

export function retryAssist(progress, levelId) {
  return !isComplete(progress, levelId) && attemptCount(progress, levelId) >= 2;
}

export function gradeGoal(baseGoal, grade = 1) {
  if (grade === 1) return Math.max(2, baseGoal - 1);
  if (grade === 3) return baseGoal + 1;
  return baseGoal;
}

export function retryGoal(baseGoal, progress, levelId) {
  const g = createProgress(progress).grade || 1;
  const scaled = gradeGoal(baseGoal, g);
  if (isComplete(progress, levelId)) return scaled;
  const retries = Math.max(0, attemptCount(progress, levelId) - 1);
  return Math.max(2, scaled - retries);
}

export function completeLevel(progress, levelId) {
  const next = createProgress(progress);
  if (LEVEL_IDS.includes(levelId) && !next.stickers.includes(levelId)) next.stickers.push(levelId);
  const index = LEVEL_IDS.indexOf(levelId);
  if (index >= 0) next.nextLevelIndex = (index + 1) % LEVEL_IDS.length;
  return next;
}

export function isComplete(progress, levelId) {
  return createProgress(progress).stickers.includes(levelId);
}

export function placeStars(progress, place) {
  return createProgress(progress).stickers.filter((id) => id.startsWith(`${place}-`)).length;
}

export function nextPlaceLevel(progress, place) {
  const p = createProgress(progress);
  const list = LEVEL_IDS.filter((id) => id.startsWith(`${place}-`));
  return list.find((id) => !p.stickers.includes(id)) || list[0];
}
