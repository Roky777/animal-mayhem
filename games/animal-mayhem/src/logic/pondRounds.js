/** Pure question-set generators for Grade 1, 2, 3 Pond Park learning rounds. */
import { shuffle, takeN } from './farmRounds.js';
import { pickAdaptiveChoices } from './adaptive.js';

export const POND_QUESTIONS_PER_ROUND = 5;

export const BIRD_CALL_ANIMALS = ['duck', 'bird', 'owl', 'cuckoo', 'crow'];

export const BIRD_HOME_PAIRS = [
  { bird: 'duck',    home: 'prop_pond' },
  { bird: 'owl',     home: 'home_tree_hole' },
  { bird: 'bird',    home: 'home_nest' },
  { bird: 'chicken', home: 'home_coop' },
];

export const BIRD_INSECT_ITEMS = [
  { animal: 'duck',        group: 'bird' },
  { animal: 'butterfly',   group: 'insect' },
  { animal: 'bee',         group: 'insect' },
  { animal: 'parrot',      group: 'bird' },
  { animal: 'ant',         group: 'insect' },
  { animal: 'ladybird',    group: 'insect' },
  { animal: 'owl',         group: 'bird' },
  { animal: 'grasshopper', group: 'insect' },
];

export const INSECT_SOUND_OR_HOME = [
  { kind: 'insect-sound', soundAnimal: 'bee',         answer: 'bee',         choices: ['bee', 'grasshopper', 'frog'] },
  { kind: 'insect-sound', soundAnimal: 'grasshopper', answer: 'grasshopper', choices: ['grasshopper', 'bee', 'frog'] },
  { kind: 'insect-sound', soundAnimal: 'frog',        answer: 'frog',        choices: ['frog', 'bee', 'grasshopper'], surprise: true },
  { kind: 'insect-home',  soundAnimal: 'bee',         dragAsset: 'bee',      answer: 'home_hive',    choices: ['home_hive', 'home_anthill', 'home_web'] },
  { kind: 'insect-home',  soundAnimal: 'ant',         dragAsset: 'ant',      answer: 'home_anthill', choices: ['home_anthill', 'home_hive', 'home_web'] },
  { kind: 'insect-home',  soundAnimal: 'spider',      dragAsset: 'spider',   answer: 'home_web',     choices: ['home_web', 'home_hive', 'home_anthill'] },
];

export const FROG_CYCLE = ['stage_egg', 'stage_tadpole', 'stage_froglet', 'animal_frog'];
export const BUTTERFLY_CYCLE = ['stage_egg', 'animal_caterpillar', 'stage_pupa', 'animal_butterfly'];
export const POND_CHAIN = ['prop_water_plants', 'animal_grasshopper', 'animal_frog', 'animal_heron'];

export const POND_NEEDS = [
  { item: 'need_water',       needed: true,  animal: 'duck' },
  { item: 'prop_water_plants',needed: true,  animal: 'frog' },
  { item: 'prop_reeds',       needed: true,  animal: 'turtle' },
  { item: 'prop_litter',      needed: false, animal: 'duck' },
  { item: 'prop_dirty_water', needed: false, animal: 'frog' },
];

export function getPondRoundKind(grade, roundIndex = 0) {
  if (grade === 2) return roundIndex === 0 ? 'bird-or-insect' : 'insects-and-homes';
  if (grade === 3) return roundIndex === 0 ? 'life-cycles' : 'pond-chain-needs';
  return roundIndex === 0 ? 'bird-calls' : 'bird-homes';
}

function pick3(answer, pool, rng, count = 3, lookAlikes = false) {
  return pickAdaptiveChoices(answer, pool, count, lookAlikes, rng);
}

export function buildPondQuestions(kind, rng = Math.random, adaptive = {}, questionCount = POND_QUESTIONS_PER_ROUND) {
  const count = adaptive.choiceCount || 3;
  const lookAlikes = Boolean(adaptive.preferLookAlikes);
  const qCount = Math.max(1, Number(questionCount) || POND_QUESTIONS_PER_ROUND);
  if (kind === 'bird-calls') {
    return takeN(BIRD_CALL_ANIMALS, qCount, rng).map((a) => ({
      kind, soundAnimal: a, answer: a, choices: pick3(a, BIRD_CALL_ANIMALS, rng, count, lookAlikes),
    }));
  }

  if (kind === 'bird-homes') {
    const allHomes = BIRD_HOME_PAIRS.map((p) => p.home);
    return takeN(BIRD_HOME_PAIRS, qCount, rng).map((pair) => ({
      kind, soundAnimal: pair.bird, dragAsset: pair.bird, answer: pair.home, choices: pick3(pair.home, allHomes, rng, count, false),
    }));
  }

  if (kind === 'bird-or-insect') {
    return takeN(BIRD_INSECT_ITEMS, qCount, rng).map((e) => ({
      kind, soundAnimal: e.animal, dragAsset: e.animal, answer: e.group,
    }));
  }

  if (kind === 'insects-and-homes') {
    const list = takeN(INSECT_SOUND_OR_HOME, qCount, rng);
    return list.map((item) => ({
      ...item,
      choices: shuffle(item.choices, rng),
    }));
  }

  if (kind === 'life-cycles') {
    const useFrog = rng() < 0.5;
    const steps = useFrog ? FROG_CYCLE : BUTTERFLY_CYCLE;
    const other = useFrog ? BUTTERFLY_CYCLE : FROG_CYCLE;
    const soundAnimal = useFrog ? 'frog' : 'butterfly';
    const otherAnimal = useFrog ? 'butterfly' : 'frog';
    const all = [
      ...steps.map((card, idx) => ({
        kind: 'cycle-step',
        steps,
        slotIndex: idx,
        answer: card,
        pool: shuffle(steps, rng),
        soundAnimal,
      })),
      ...other.map((card, idx) => ({
        kind: 'cycle-step',
        steps: other,
        slotIndex: idx,
        answer: card,
        pool: shuffle(other, rng),
        soundAnimal: otherAnimal,
      })),
    ];
    return all.slice(0, qCount);
  }

  if (kind === 'pond-chain-needs') {
    const needs = shuffle(POND_NEEDS, rng).map((needQ) => ({
      kind: 'pond-need',
      soundAnimal: needQ.animal,
      dragAsset: needQ.item,
      answer: needQ.needed ? 'need' : 'harm',
    }));
    const chain = POND_CHAIN.map((card, idx) => ({
      kind: 'chain-step',
      steps: POND_CHAIN,
      slotIndex: idx,
      answer: card,
      pool: shuffle(POND_CHAIN, rng),
      soundAnimal: 'heron',
    }));
    return [...chain, ...needs].slice(0, qCount);
  }

  return [];
}
