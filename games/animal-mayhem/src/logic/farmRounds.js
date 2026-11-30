/** Pure question-set generators and matching rules for Grade 1, 2, 3 Farm learning rounds. */

import { pickAdaptiveChoices } from './adaptive.js';

export const QUESTIONS_PER_ROUND = 5;

export const FARM_SOUND_ANIMALS = ['cow', 'horse', 'pig', 'sheep', 'chicken', 'duck', 'dog', 'cat'];

export const HOME_PAIRS = [
  { animal: 'cow',     target: 'home_barn' },
  { animal: 'pig',     target: 'home_barn' },
  { animal: 'chicken', target: 'home_coop' },
  { animal: 'horse',   target: 'home_stable' },
  { animal: 'dog',     target: 'home_kennel' },
  { animal: 'bird',    target: 'home_nest' },
];

export const FOOD_PAIRS = [
  { animal: 'cow',     target: 'food_hay' },
  { animal: 'chicken', target: 'food_grain' },
  { animal: 'bunny',   target: 'prop_carrot' },
  { animal: 'pig',     target: 'food_corn' },
  { animal: 'horse',   target: 'apple', fromTree: true },
];

export const BABY_PAIRS = [
  { baby: 'baby_calf',   parent: 'cow' },
  { baby: 'baby_chick',  parent: 'chicken' },
  { baby: 'baby_foal',   parent: 'horse' },
  { baby: 'baby_piglet', parent: 'pig' },
  { baby: 'baby_lamb',   parent: 'sheep' },
];

export const GIVE_PAIRS = [
  { animal: 'cow',     target: 'prod_milk' },
  { animal: 'chicken', target: 'prod_eggs' },
  { animal: 'sheep',   target: 'prod_wool' },
  { animal: 'bee',     target: 'prod_honey' },
];

export const NEED_ITEMS = [
  { item: 'food_hay',       needed: true,  animal: 'cow' },
  { item: 'need_water',     needed: true,  animal: 'horse' },
  { item: 'home_barn',      needed: true,  animal: 'sheep' },
  { item: 'need_care',      needed: true,  animal: 'dog' },
  { item: 'non_need_toy',   needed: false, animal: 'pig' },
  { item: 'non_need_phone', needed: false, animal: 'chicken' },
];

export function shuffle(list, rng = Math.random) {
  const copy = [...list];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function pickOptions(correct, pool, count = 3, rng = Math.random, preferLookAlikes = false) {
  return pickAdaptiveChoices(correct, pool, count, preferLookAlikes, rng);
}

/**
 * Returns the two farm rounds for a given grade (1, 2, or 3).
 * Round index 0 = first star round, Round index 1 = second star round.
 */
export function getFarmRoundKind(grade, roundIndex = 0) {
  if (grade === 2) return roundIndex === 0 ? 'farm-food' : 'baby-parent';
  if (grade === 3) return roundIndex === 0 ? 'give-us' : 'animal-needs';
  return roundIndex === 0 ? 'who-says-that' : 'animal-homes';
}

export function takeN(list, n, rng = Math.random) {
  const out = [];
  while (out.length < n) out.push(...shuffle(list, rng));
  return out.slice(0, n);
}

export function buildFarmQuestions(kind, rng = Math.random, adaptive = {}, questionCount = QUESTIONS_PER_ROUND) {
  const count = adaptive.choiceCount || 3;
  const lookAlikes = Boolean(adaptive.preferLookAlikes);
  const qCount = Math.max(1, Number(questionCount) || QUESTIONS_PER_ROUND);
  if (kind === 'who-says-that') {
    const chosen = takeN(FARM_SOUND_ANIMALS, qCount, rng);
    return chosen.map((answer) => ({
      kind,
      soundAnimal: answer,
      answer,
      choices: pickOptions(answer, FARM_SOUND_ANIMALS, count, rng, lookAlikes),
    }));
  }

  if (kind === 'animal-homes') {
    const allHomes = HOME_PAIRS.map((p) => p.target);
    return takeN(HOME_PAIRS, qCount, rng).map((pair) => ({
      kind,
      soundAnimal: pair.animal,
      dragAsset: pair.animal,
      answer: pair.target,
      choices: pickOptions(pair.target, allHomes, count, rng, false),
    }));
  }

  if (kind === 'farm-food') {
    const allFoods = FOOD_PAIRS.map((p) => p.target);
    return takeN(FOOD_PAIRS, qCount, rng).map((pair) => ({
      kind,
      soundAnimal: pair.animal,
      targetAnimal: pair.animal,
      answer: pair.target,
      fromTree: Boolean(pair.fromTree),
      choices: pickOptions(pair.target, allFoods, count, rng, false),
    }));
  }

  if (kind === 'baby-parent') {
    const allParents = BABY_PAIRS.map((p) => p.parent);
    return takeN(BABY_PAIRS, qCount, rng).map((pair) => ({
      kind,
      soundAnimal: pair.parent,
      dragAsset: pair.baby,
      answer: pair.parent,
      choices: pickOptions(pair.parent, allParents, count, rng, lookAlikes),
    }));
  }

  if (kind === 'give-us') {
    const allProducts = GIVE_PAIRS.map((p) => p.target);
    return takeN(GIVE_PAIRS, qCount, rng).map((pair) => ({
      kind,
      soundAnimal: pair.animal,
      targetAnimal: pair.animal,
      answer: pair.target,
      choices: pickOptions(pair.target, allProducts, count, rng, false),
    }));
  }

  if (kind === 'animal-needs') {
    return takeN(NEED_ITEMS, qCount, rng).map((entry) => ({
      kind,
      soundAnimal: entry.animal,
      dragAsset: entry.item,
      answer: entry.needed ? 'need' : 'no-need',
    }));
  }

  return [];
}
