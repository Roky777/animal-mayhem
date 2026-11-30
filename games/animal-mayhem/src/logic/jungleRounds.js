/** Pure question-set generators for Grade 1, 2, 3 Jungle learning rounds. */
import { shuffle, takeN } from './farmRounds.js';
import { pickAdaptiveChoices } from './adaptive.js';

export const JUNGLE_QUESTIONS_PER_ROUND = 5;

export const JUNGLE_SOUND_ANIMALS = ['lion', 'elephant', 'snake', 'monkey', 'parrot'];

export const WILD_FARM_ITEMS = [
  { animal: 'lion',     group: 'wild' },
  { animal: 'elephant', group: 'wild' },
  { animal: 'monkey',   group: 'wild' },
  { animal: 'cow',      group: 'farm' },
  { animal: 'chicken',  group: 'farm' },
  { animal: 'tiger',    group: 'wild' },
  { animal: 'sheep',    group: 'farm' },
  { animal: 'giraffe',  group: 'wild' },
];

export const HABITAT_PAIRS = [
  { animal: 'tiger',      habitat: 'jungle_card' },
  { animal: 'monkey',     habitat: 'jungle_card' },
  { animal: 'camel',      habitat: 'hab_desert' },
  { animal: 'fish',       habitat: 'pond_park_card' },
  { animal: 'whale',      habitat: 'pond_park_card' },
  { animal: 'polar_bear', habitat: 'hab_polar' },
  { animal: 'penguin',    habitat: 'hab_polar' },
  { animal: 'zebra',      habitat: 'hab_grassland' },
  { animal: 'giraffe',    habitat: 'hab_grassland' },
];

export const ALL_HABITATS = ['jungle_card', 'hab_desert', 'pond_park_card', 'hab_polar', 'hab_grassland'];

export const DIET_ITEMS = [
  { animal: 'elephant',  diet: 'plant' },
  { animal: 'giraffe',   diet: 'plant' },
  { animal: 'deer',      diet: 'plant' },
  { animal: 'lion',      diet: 'meat' },
  { animal: 'tiger',     diet: 'meat' },
  { animal: 'crocodile', diet: 'meat' },
  { animal: 'bear',      diet: 'both' },
  { animal: 'monkey',    diet: 'both' },
];

export const BEHAVIOUR_CLUES = [
  { clue: 'I sleep in the day and hunt at night.', answer: 'owl',      choices: ['owl', 'cow', 'duck'],          icon: 'night' },
  { clue: 'I hang upside down.',                   answer: 'bat',      choices: ['bat', 'horse', 'sheep'],       icon: 'upside' },
  { clue: 'I store fat in my hump.',             answer: 'camel',    choices: ['camel', 'pig', 'frog'],        icon: 'desert' },
  { clue: 'We live together in herds, packs or hives.', answer: 'elephant', choices: ['elephant', 'wolf', 'bee'], multiCorrect: ['elephant', 'wolf', 'bee'], icon: 'group' },
  { clue: 'I sleep all winter long.',              answer: 'bear',     choices: ['bear', 'parrot', 'monkey'],    icon: 'winter' },
];

export const FOOD_CHAINS = [
  {
    id: 'grass-chain',
    steps: ['prop_sun', 'prop_grass', 'animal_deer', 'animal_tiger'],
    soundAnimal: 'tiger',
  },
  {
    id: 'leaf-chain',
    steps: ['prop_leaf', 'animal_caterpillar', 'animal_bird', 'animal_snake'],
    soundAnimal: 'snake',
  },
];

export function getJungleRoundKind(grade, roundIndex = 0) {
  if (grade === 2) return roundIndex === 0 ? 'habitats' : 'food-groups';
  if (grade === 3) return roundIndex === 0 ? 'behaviour' : 'food-chain';
  return roundIndex === 0 ? 'jungle-bush' : 'wild-or-farm';
}

function pick3(answer, pool, rng, count = 3, lookAlikes = false) {
  return pickAdaptiveChoices(answer, pool, count, lookAlikes, rng);
}

export function buildJungleQuestions(kind, rng = Math.random, adaptive = {}, questionCount = JUNGLE_QUESTIONS_PER_ROUND) {
  const count = adaptive.choiceCount || 3;
  const lookAlikes = Boolean(adaptive.preferLookAlikes);
  const qCount = Math.max(1, Number(questionCount) || JUNGLE_QUESTIONS_PER_ROUND);
  if (kind === 'jungle-bush') {
    return takeN(JUNGLE_SOUND_ANIMALS, qCount, rng).map((a) => ({
      kind, soundAnimal: a, answer: a, choices: pick3(a, JUNGLE_SOUND_ANIMALS, rng, count, lookAlikes),
    }));
  }

  if (kind === 'wild-or-farm') {
    return takeN(WILD_FARM_ITEMS, qCount, rng).map((entry) => ({
      kind, soundAnimal: entry.animal, dragAsset: entry.animal, answer: entry.group,
    }));
  }

  if (kind === 'habitats') {
    return takeN(HABITAT_PAIRS, qCount, rng).map((pair) => ({
      kind,
      soundAnimal: pair.animal,
      dragAsset: pair.animal,
      answer: pair.habitat,
      choices: pick3(pair.habitat, ALL_HABITATS, rng),
    }));
  }

  if (kind === 'food-groups') {
    return takeN(DIET_ITEMS, qCount, rng).map((entry) => ({
      kind, soundAnimal: entry.animal, dragAsset: entry.animal, answer: entry.diet,
    }));
  }

  if (kind === 'behaviour') {
    return takeN(BEHAVIOUR_CLUES, qCount, rng).map((c) => ({
      kind,
      clue: c.clue,
      soundAnimal: c.answer,
      answer: c.answer,
      multiCorrect: c.multiCorrect || [c.answer],
      choices: shuffle(c.choices, rng),
      icon: c.icon,
    }));
  }

  if (kind === 'food-chain') {
    const chain = rng() < 0.5 ? FOOD_CHAINS[0] : FOOD_CHAINS[1];
    const other = chain === FOOD_CHAINS[0] ? FOOD_CHAINS[1] : FOOD_CHAINS[0];
    const allSteps = [
      ...chain.steps.map((card, idx) => ({
        kind: 'chain-step',
        chainSteps: chain.steps,
        slotIndex: idx,
        answer: card,
        pool: shuffle(chain.steps, rng),
        soundAnimal: chain.soundAnimal,
      })),
      {
        kind: 'grass-disappear',
        clue: 'What would happen if the grass disappeared?',
        soundAnimal: 'deer',
        answer: 'hungry',
        choices: shuffle([
          { key: 'hungry', art: 'animal_deer', badge: '!' },
          { key: 'happy',  art: 'prop_sun',    badge: '☀' },
          { key: 'swim',   art: 'animal_fish', badge: '💧' },
        ], rng),
      },
      ...other.steps.slice(0, 3).map((card, idx) => ({
        kind: 'chain-step',
        chainSteps: other.steps,
        slotIndex: idx,
        answer: card,
        pool: shuffle(other.steps, rng),
        soundAnimal: other.soundAnimal,
      })),
    ];
    return allSteps.slice(0, qCount);
  }

  return [];
}
