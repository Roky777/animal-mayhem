/** Pure adaptive difficulty rules: easier after 2+ mistakes, harder after 0 mistakes. */
import { shuffle } from './farmRounds.js';

export const LOOK_ALIKE_GROUPS = [
  ['duck', 'swan', 'cuckoo', 'crow', 'bird', 'heron', 'chicken', 'parrot', 'owl'],
  ['horse', 'zebra', 'deer', 'cow', 'sheep', 'camel'],
  ['frog', 'grasshopper', 'turtle', 'crocodile', 'snake', 'caterpillar'],
  ['lion', 'tiger', 'cat', 'bear', 'wolf', 'dog'],
  ['bee', 'ladybird', 'ant', 'butterfly', 'spider'],
  ['whale', 'fish', 'dolphin', 'penguin', 'polar_bear', 'crab'],
];

export function adaptiveParams(difficultyOffset = 0, baseChoices = 3) {
  if (difficultyOffset < 0) {
    return {
      mode: 'easier',
      choiceCount: 2,
      peekBoost: 36,
      playTwice: true,
      dropRadiusBonus: 70,
      preferLookAlikes: false,
      moreHidden: false,
    };
  }
  if (difficultyOffset > 0) {
    return {
      mode: 'harder',
      choiceCount: Math.min(5, baseChoices + 1),
      peekBoost: -10,
      playTwice: false,
      dropRadiusBonus: -10,
      preferLookAlikes: true,
      moreHidden: true,
    };
  }
  return {
    mode: 'normal',
    choiceCount: baseChoices,
    peekBoost: 0,
    playTwice: false,
    dropRadiusBonus: 0,
    preferLookAlikes: false,
    moreHidden: false,
  };
}

export function pickAdaptiveChoices(answer, pool, count = 3, preferLookAlikes = false, rng = Math.random) {
  const uniquePool = [...new Set(pool.filter((id) => id !== answer))];
  let distractors = [];
  if (preferLookAlikes) {
    const group = LOOK_ALIKE_GROUPS.find((g) => g.includes(answer)) || [];
    const similar = shuffle(group.filter((id) => id !== answer && uniquePool.includes(id)), rng);
    distractors = similar.slice(0, count - 1);
  }
  if (distractors.length < count - 1) {
    const rest = shuffle(uniquePool.filter((id) => !distractors.includes(id)), rng);
    distractors = [...distractors, ...rest.slice(0, count - 1 - distractors.length)];
  }
  return shuffle([answer, ...distractors], rng);
}
