import { LEVEL_IDS, createProgress } from './progress.js';

// One guided path: hear, match, explore; then visit the next world.
export function nextAdventure(progress) {
  const p = createProgress(progress);
  const levelId = LEVEL_IDS[p.nextLevelIndex];
  return { levelId, world: levelId.split('-')[0] };
}

export function adventureRoute(levelId, config, tourQueue = null) {
  const index = LEVEL_IDS.indexOf(levelId);
  const world = levelId.split('-')[0];
  const scene = index % 3 === 2 ? (world === 'farm' ? 'Farm' : 'Adventure')
    : { farm: 'FarmRound', jungle: 'JungleRound', pond: 'PondRound' }[world];
  return { scene: scene || 'FarmRound', data: { config, levelId, roundIndex: Math.max(0, index) % 3, mode: 'play', tourQueue } };
}
