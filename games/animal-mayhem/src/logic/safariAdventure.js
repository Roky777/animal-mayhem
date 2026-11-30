/** Pure 5-stop Safari Adventure generator: mixes animals from Farm, Jungle, and Pond Park. */
import { shuffle } from './farmRounds.js';
import { pickAdaptiveChoices } from './adaptive.js';
import { ANIMALS } from './adventures.js';

export const SAFARI_STOPS = 5;

export const SAFARI_HABITATS = [
  { id: 'farm',   label: 'Farm',   art: 'home_barn' },
  { id: 'jungle', label: 'Jungle', art: 'jungle_card' },
  { id: 'pond',   label: 'Pond',   art: 'pond_park_card' },
  { id: 'desert', label: 'Desert', art: 'hab_desert' },
  { id: 'ocean',  label: 'Ocean',  art: 'hab_ocean' },
  { id: 'polar',  label: 'Polar',  art: 'hab_polar' },
];

export const SAFARI_CAST = [
  // Farm stop animals
  { id: 'cow',     place: 'farm',   habitat: 'farm',   clueArt: 'clue_footprint', riddle: 'I say moo and give fresh milk on the farm.' },
  { id: 'horse',   place: 'farm',   habitat: 'farm',   clueArt: 'apple',          riddle: 'I gallop fast, say neigh, and love sweet apples.' },
  { id: 'pig',     place: 'farm',   habitat: 'farm',   clueArt: 'clue_footprint', riddle: 'I am pink, say oink, and love muddy puddles.' },
  { id: 'chicken', place: 'farm',   habitat: 'farm',   clueArt: 'clue_feather',   riddle: 'I have feathers, say cluck, and lay farm eggs.' },
  { id: 'sheep',   place: 'farm',   habitat: 'farm',   clueArt: 'prod_wool',      riddle: 'I have a fluffy wool coat and say baa.' },
  // Jungle stop animals
  { id: 'giraffe',    place: 'jungle', habitat: 'jungle', clueArt: 'prop_leaf',      riddle: 'I have a long neck and eat leaves from tall trees.' },
  { id: 'monkey',     place: 'jungle', habitat: 'jungle', clueArt: 'prop_banana',    riddle: 'I swing on jungle vines and love yellow bananas.' },
  { id: 'elephant',   place: 'jungle', habitat: 'jungle', clueArt: 'clue_footprint', riddle: 'I have a long trunk and big ears, and I trumpet.' },
  { id: 'parrot',     place: 'jungle', habitat: 'jungle', clueArt: 'clue_feather',   riddle: 'I have bright feathers and squawk in the jungle.' },
  { id: 'camel',      place: 'jungle', habitat: 'desert', clueArt: 'clue_footprint', riddle: 'I store fat in my hump and walk on hot sand.' },
  { id: 'polar_bear', place: 'jungle', habitat: 'polar',  clueArt: 'clue_footprint', riddle: 'I have thick white fur and live on polar ice.' },
  // Pond Park stop animals
  { id: 'duck',    place: 'pond',   habitat: 'pond',   clueArt: 'clue_feather',   riddle: 'I swim on the pond, say quack, and have webbed feet.' },
  { id: 'frog',    place: 'pond',   habitat: 'pond',   clueArt: 'prop_bubbles',   riddle: 'I hop on lily pads, say ribbit, and catch insects.' },
  { id: 'owl',     place: 'pond',   habitat: 'pond',   clueArt: 'clue_feather',   riddle: 'I sleep in the day, hoot at night, and live in a tree hole.' },
  { id: 'penguin', place: 'pond',   habitat: 'polar',  clueArt: 'clue_feather',   riddle: 'I waddle on polar ice and swim to catch fish.' },
  { id: 'whale',   place: 'pond',   habitat: 'ocean',  clueArt: 'prop_bubbles',   riddle: 'I am a giant swimmer who sings in the deep ocean.' },
  { id: 'fish',    place: 'pond',   habitat: 'ocean',  clueArt: 'prop_bubbles',   riddle: 'I have shiny scales and swim with fins in the ocean.' },
];

export function choiceCountForGrade(grade = 1) {
  if (grade === 3) return 5;
  if (grade === 2) return 4;
  return 3;
}

export function buildSafariStops(grade = 1, rng = Math.random, adaptive = {}, stopCount = SAFARI_STOPS) {
  const totalStops = Math.max(3, Number(stopCount) || SAFARI_STOPS);
  // Guarantee at least one animal from each of the 3 places: farm, jungle, pond
  const farmPick = shuffle(SAFARI_CAST.filter((a) => a.place === 'farm'), rng)[0];
  const junglePick = shuffle(SAFARI_CAST.filter((a) => a.place === 'jungle'), rng)[0];
  const pondPick = shuffle(SAFARI_CAST.filter((a) => a.place === 'pond'), rng)[0];
  const guaranteedIds = new Set([farmPick.id, junglePick.id, pondPick.id]);
  const extras = shuffle(SAFARI_CAST.filter((a) => !guaranteedIds.has(a.id)), rng).slice(0, totalStops - 3);
  const selected = shuffle([farmPick, junglePick, pondPick, ...extras], rng);

  const nChoices = adaptive.choiceCount || choiceCountForGrade(grade);
  const lookAlikes = Boolean(adaptive.preferLookAlikes);
  const allIds = SAFARI_CAST.map((a) => a.id);
  const allFoods = [...new Set(Object.values(ANIMALS).map((a) => a.foodArt).filter(Boolean))];

  return selected.map((entry, idx) => {
    const animalFood = ANIMALS[entry.id]?.foodArt || 'apple';
    const foodDistractors = shuffle(allFoods.filter((f) => f !== animalFood), rng).slice(0, 2);
    return {
      stopIndex: idx,
      place: entry.place,
      animal: entry.id,
      habitat: entry.habitat,
      clueArt: entry.clueArt,
      riddle: entry.riddle,
      foodArt: animalFood,
      choices: pickAdaptiveChoices(entry.id, allIds, nChoices, lookAlikes, rng),
      foodChoices: shuffle([animalFood, ...foodDistractors], rng),
      habitats: SAFARI_HABITATS,
    };
  });
}
