/** Safari worlds, 18 animal scrapbook entries (with home & food), and 9 star adventures. */
export const WORLDS = {
  farm: {
    id: 'farm', title: 'Farm', background: 'farm_background', card: 'farm_card',
    color: 0x72bd53, music: 'farm_music', mapPos: { x: 200, y: 410 },
  },
  jungle: {
    id: 'jungle', title: 'Jungle', background: 'jungle_background', card: 'jungle_card',
    color: 0x2ca06b, music: 'music_jungle', mapPos: { x: 525, y: 470 },
  },
  pond: {
    id: 'pond', title: 'Pond Park', background: 'pond_park_background', card: 'pond_park_card',
    color: 0x3ba6c9, music: 'music_underwater', mapPos: { x: 350, y: 760 },
  },
};

export const ANIMALS = {
  // Farm (6)
  cow:     { id: 'cow',     name: 'Cow',     home: 'farm',   food: 'Apples',  foodArt: 'apple',       art: 'animal_cow',     sound: 'sound_cow_moo' },
  horse:   { id: 'horse',   name: 'Horse',   home: 'farm',   food: 'Apples',  foodArt: 'apple',       art: 'animal_horse',   sound: 'sound_horse_neigh' },
  pig:     { id: 'pig',     name: 'Pig',     home: 'farm',   food: 'Apples',  foodArt: 'apple',       art: 'animal_pig',     sound: 'sound_pig_oink' },
  chicken: { id: 'chicken', name: 'Chicken', home: 'farm',   food: 'Grain',   foodArt: 'food_grain',  art: 'animal_chicken', sound: 'sound_chicken_cluck' },
  sheep:   { id: 'sheep',   name: 'Sheep',   home: 'farm',   food: 'Hay',     foodArt: 'food_hay',    art: 'animal_sheep',   sound: 'sound_sheep_bleat' },
  bunny:   { id: 'bunny',   name: 'Bunny',   home: 'farm',   food: 'Carrots', foodArt: 'prop_carrot', art: 'animal_bunny',   sound: 'sound_bunny_squeak' },
  dog:     { id: 'dog',     name: 'Dog',     home: 'farm',   food: 'Treats',  foodArt: 'home_kennel', art: 'animal_dog',     sound: 'sound_dog_woof' },
  cat:     { id: 'cat',     name: 'Cat',     home: 'farm',   food: 'Meat',    foodArt: 'prop_meat',   art: 'animal_cat',     sound: 'sound_cat_meow' },
  bird:    { id: 'bird',    name: 'Bird',    home: 'farm',   food: 'Seeds',   foodArt: 'food_grain',  art: 'animal_bird',    sound: 'sound_bird_chirp' },
  bee:     { id: 'bee',     name: 'Bee',     home: 'farm',   food: 'Flowers', foodArt: 'prod_honey',  art: 'animal_bee',     sound: 'sound_bee_buzz' },
  // Jungle (6)
  monkey:    { id: 'monkey',    name: 'Monkey',    home: 'jungle', food: 'Bananas', foodArt: 'prop_banana', art: 'animal_monkey',    sound: 'sound_monkey_chitter' },
  elephant:  { id: 'elephant',  name: 'Elephant',  home: 'jungle', food: 'Bananas', foodArt: 'prop_banana', art: 'animal_elephant',  sound: 'sound_elephant_trumpet' },
  lion:      { id: 'lion',      name: 'Lion',      home: 'jungle', food: 'Meat',    foodArt: 'prop_meat',   art: 'animal_lion',      sound: 'sound_lion_cub' },
  parrot:    { id: 'parrot',    name: 'Parrot',    home: 'jungle', food: 'Bananas', foodArt: 'prop_banana', art: 'animal_parrot',    sound: 'sound_parrot_call' },
  giraffe:   { id: 'giraffe',   name: 'Giraffe',   home: 'jungle', food: 'Leaves',  foodArt: 'prop_vine',   art: 'animal_giraffe',   sound: 'sound_giraffe_call' },
  crocodile: { id: 'crocodile', name: 'Crocodile', home: 'jungle', food: 'Fish',    foodArt: 'animal_fish', art: 'animal_crocodile', sound: 'sound_crocodile_chuff' },
  snake:      { id: 'snake',      name: 'Snake',      home: 'jungle', food: 'Frogs',   foodArt: 'animal_frog', art: 'animal_snake',      sound: 'sound_snake_hiss' },
  tiger:      { id: 'tiger',      name: 'Tiger',      home: 'jungle', food: 'Meat',    foodArt: 'prop_meat',   art: 'animal_tiger',      sound: 'sound_tiger_roar' },
  camel:      { id: 'camel',      name: 'Camel',      home: 'jungle', food: 'Grass',   foodArt: 'prop_grass',  art: 'animal_camel',      sound: 'sound_camel_grunt' },
  polar_bear: { id: 'polar_bear', name: 'Polar Bear', home: 'jungle', food: 'Fish',    foodArt: 'animal_fish', art: 'animal_polar_bear', sound: 'sound_bear_growl' },
  penguin:    { id: 'penguin',    name: 'Penguin',    home: 'pond',   food: 'Fish',    foodArt: 'animal_fish', art: 'animal_penguin',    sound: 'sound_penguin_chirp' },
  zebra:      { id: 'zebra',      name: 'Zebra',      home: 'jungle', food: 'Grass',   foodArt: 'prop_grass',  art: 'animal_zebra',      sound: 'sound_zebra_bark' },
  deer:       { id: 'deer',       name: 'Deer',       home: 'jungle', food: 'Grass',   foodArt: 'prop_grass',  art: 'animal_deer',       sound: 'sound_deer_call' },
  bear:       { id: 'bear',       name: 'Bear',       home: 'jungle', food: 'Honey',   foodArt: 'prod_honey',  art: 'animal_bear',       sound: 'sound_bear_growl' },
  owl:        { id: 'owl',        name: 'Owl',        home: 'jungle', food: 'Bugs',    foodArt: 'animal_caterpillar', art: 'animal_owl', sound: 'sound_owl_hoot' },
  bat:        { id: 'bat',        name: 'Bat',        home: 'jungle', food: 'Bananas', foodArt: 'prop_banana', art: 'animal_bat',        sound: 'sound_bat_squeak' },
  wolf:       { id: 'wolf',       name: 'Wolf',       home: 'jungle', food: 'Meat',    foodArt: 'prop_meat',   art: 'animal_wolf',       sound: 'sound_wolf_howl' },
  caterpillar:{ id: 'caterpillar',name: 'Caterpillar',home: 'jungle', food: 'Leaves',  foodArt: 'prop_leaf',   art: 'animal_caterpillar',sound: 'sound_bird_chirp' },
  // Pond Park (6)
  duck:   { id: 'duck',   name: 'Duck',   home: 'pond', food: 'Pond Greens', foodArt: 'prop_pond',    art: 'animal_duck',   sound: 'sound_duck_quack' },
  frog:   { id: 'frog',   name: 'Frog',   home: 'pond', food: 'Lily Bugs',   foodArt: 'prop_bubbles', art: 'animal_frog',   sound: 'sound_frog_croak' },
  turtle: { id: 'turtle', name: 'Turtle', home: 'pond', food: 'Lily Pads',   foodArt: 'prop_pond',    art: 'animal_turtle', sound: 'sound_turtle_chirp' },
  crab:   { id: 'crab',   name: 'Crab',   home: 'pond', food: 'Shells',      foodArt: 'prop_seashell',art: 'animal_crab',   sound: 'sound_crab_click' },
  fish:   { id: 'fish',   name: 'Fish',   home: 'pond', food: 'Bubbles',     foodArt: 'prop_bubbles', art: 'animal_fish',   sound: 'sound_fish_chirp' },
  swan:   { id: 'swan',   name: 'Swan',   home: 'pond', food: 'Pond Greens', foodArt: 'prop_pond',    art: 'animal_swan',   sound: 'sound_swan_honk' },
  whale:  { id: 'whale',  name: 'Whale',  home: 'pond', food: 'Fish',        foodArt: 'animal_fish',  art: 'animal_whale',  sound: 'sound_whale_song' },
  cuckoo:      { id: 'cuckoo',      name: 'Cuckoo',      home: 'pond', food: 'Bugs',        foodArt: 'animal_caterpillar', art: 'animal_cuckoo',      sound: 'sound_cuckoo' },
  crow:        { id: 'crow',        name: 'Crow',        home: 'pond', food: 'Seeds',       foodArt: 'food_grain',         art: 'animal_crow',        sound: 'sound_crow_caw' },
  butterfly:   { id: 'butterfly',   name: 'Butterfly',   home: 'pond', food: 'Nectar',      foodArt: 'prop_bush',          art: 'animal_butterfly',   sound: 'sound_bird_chirp' },
  ant:         { id: 'ant',         name: 'Ant',         home: 'pond', food: 'Leaves',      foodArt: 'prop_leaf',          art: 'animal_ant',         sound: 'sound_cricket_chirp' },
  ladybird:    { id: 'ladybird',    name: 'Ladybird',    home: 'pond', food: 'Leaves',      foodArt: 'prop_leaf',          art: 'animal_ladybird',    sound: 'sound_bee_buzz' },
  grasshopper: { id: 'grasshopper', name: 'Grasshopper', home: 'pond', food: 'Grass',       foodArt: 'prop_grass',         art: 'animal_grasshopper', sound: 'sound_cricket_chirp' },
  spider:      { id: 'spider',      name: 'Spider',      home: 'pond', food: 'Bugs',        foodArt: 'animal_ant',         art: 'animal_spider',      sound: 'sound_cricket_chirp' },
  heron:       { id: 'heron',       name: 'Heron',       home: 'pond', food: 'Fish',        foodArt: 'animal_fish',        art: 'animal_heron',       sound: 'sound_heron_call' },
};

export const LEVELS = [
  { id: 'farm-apple',     world: 'farm',   title: 'Apple Party',     activity: 'feed',    animals: ['cow', 'horse', 'pig'],          prop: 'apple',   goal: 3, sample: 'cow' },
  { id: 'farm-muddy-pig', world: 'farm',   title: 'Muddy Pig',       activity: 'wash',    animals: ['pig', 'sheep', 'bunny'],        prop: 'sponge',  goal: 4, sample: 'pig' },
  { id: 'farm-peek',      world: 'farm',   title: 'Farm Peek',       activity: 'peek',    animals: ['bunny', 'chicken', 'sheep'],    prop: 'carrot',  goal: 4, sample: 'bunny' },
  { id: 'jungle-banana',      world: 'jungle', title: 'Banana Swing',  activity: 'feed',    animals: ['monkey', 'giraffe', 'parrot'],  prop: 'banana',  goal: 3, sample: 'monkey' },
  { id: 'jungle-water-party', world: 'jungle', title: 'Water Party',   activity: 'splash',  animals: ['elephant', 'lion', 'crocodile'],prop: 'bubbles', goal: 4, sample: 'elephant' },
  { id: 'jungle-peek',        world: 'jungle', title: 'Jungle Peek',   activity: 'peek',    animals: ['crocodile', 'lion', 'giraffe'], prop: 'vine',    goal: 4, sample: 'crocodile' },
  { id: 'pond-duck',  world: 'pond', title: 'Duck Pond',    activity: 'pond',    animals: ['duck', 'swan', 'turtle'],   prop: 'pond',     goal: 3, sample: 'duck' },
  { id: 'pond-frog',  world: 'pond', title: 'Lily Hop',     activity: 'bubbles', animals: ['frog', 'fish', 'swan'],     prop: 'bubbles',  goal: 5, sample: 'frog' },
  { id: 'pond-peek',  world: 'pond', title: 'Pond Peek',    activity: 'peek',    animals: ['turtle', 'crab', 'frog'],   prop: 'seashell', goal: 4, sample: 'turtle' },
];

export const SAFARI_TOUR = ['farm-apple', 'jungle-banana', 'pond-duck'];

export const LEVEL_BY_ID = Object.fromEntries(LEVELS.map((level) => [level.id, level]));
export const LEVELS_BY_WORLD = Object.fromEntries(Object.keys(WORLDS).map((world) => [world, LEVELS.filter((level) => level.world === world)]));

export function getLevel(id) {
  return LEVEL_BY_ID[id] || LEVELS[0];
}
