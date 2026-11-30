import { nextAdventure, adventureRoute } from '../logic/playPath.js';
import { currentProgress } from '../progressStore.js';
import { transitionToScene, DISPLAY_FONT, fitArtwork, createGhostTap } from './uiHelpers.js';
import { ANIMALS } from '../logic/adventures.js';

const RULES = {
  'who-says-that': 'Listen. Tap the animal you hear.',
  'animal-homes': 'Help the animal find its home.',
  'farm-food': 'Give the animal its food.',
  'baby-parent': 'Bring the baby to its parent.',
  'give-us': 'What does this animal give us?',
  'animal-needs': 'Does the animal need this?',
  'jungle-sounds': 'Listen. Find the jungle animal.',
  'jungle-bush': 'Listen. Tap the animal you hear.',
  'wild-or-farm': 'Find the animal’s home.',
  'habitats': 'Find the animal’s home.',
  'diets': 'Choose the animal’s food.',
  'food-groups': 'What does this animal eat?',
  'grass-disappear': 'Who needs the grass to grow?',
  'chain-step': 'Which picture comes next?',
  'cycle-step': 'What comes next as it grows?',
  'cycle-bonus': 'What comes next as it grows?',
  'pond-need': 'What keeps the pond healthy?',
  'behaviour': 'Listen to the clue. Tap an animal.',
  'food-chain': 'Complete the food chain.',
  'bird-calls': 'Listen. Tap the bird you hear.',
  'bird-homes': 'Bring the bird to its home.',
  'bird-or-insect': 'Bird or insect? Choose a group.',
  'insect-sound': 'Listen. Tap the animal you hear.',
  'insect-home': 'Help the little animal get home.',
  'life-cycle': 'What comes next as it grows?',
  'pond-needs': 'What keeps the pond healthy?',
};

export function instructionFor(question) {
  return question.clue || RULES[question.kind] || 'Match the pictures. You can do it!';
}

export function installSceneCare(scene) {
  scene.events.once('shutdown', () => {
    // Phaser keeps sounds outside a scene's display list; remove loops explicitly.
    for (const key of ['farmMusic', 'jungleMusic', 'pondMusic', 'safariMusic', 'worldMusic']) {
      scene[key]?.stop(); scene[key]?.destroy(); scene[key] = null;
    }
    scene.sound.stopAll();
    try { window.speechSynthesis?.cancel(); } catch {}
    scene.clearCue?.();
  });
}

export function showRoundRule(scene, question) {
  scene.ruleLabel?.destroy();
  const message = instructionFor(question);
  scene.ruleLabel = scene.add.text(360, 280, message, {
    fontFamily: DISPLAY_FONT, fontSize: '30px', fontStyle: 'bold', color: '#284b39',
    backgroundColor: '#fff9e9', padding: { x: 20, y: 14 }, align: 'center',
    wordWrap: { width: 560 },
  }).setOrigin(.5).setDepth(105);
  scene.selectedPiece = null;
  scene.refreshSoundClue?.();
  // Tap an item, then a destination, as an alternative to dragging.
  for (const piece of scene.draggables || []) {
    piece.on('pointerdown', () => {
      if (scene.locked) return;
      scene.selectedPiece = piece;
      scene.clearCue();
      for (const other of scene.draggables) other.setAlpha(other === piece ? 1 : .7);
    });
  }
  const targets = [...(scene.dropTargets || []), scene.mainAnimal].filter(Boolean);
  for (const target of targets) {
    target.setInteractive({ useHandCursor: true });
    target.on('pointerdown', () => {
      const piece = scene.selectedPiece;
      if (!piece || scene.locked) return;
      scene.selectedPiece = null;
      piece.setPosition(target.x, target.y);
      scene.onDragEnd(piece);
    });
  }
}

export function continueAdventure(scene) {
  if (scene.continuing) return;
  scene.continuing = true;
  const next = nextAdventure(currentProgress());
  const route = adventureRoute(next.levelId, scene.cfg || scene.config);
  transitionToScene(scene, route.scene, route.data, next.world);
}

export function renderSoundChoices(scene, question) {
  const count = question.choices.length;
  const positions = count <= 3
    ? question.choices.map((_, i) => ({x: count === 2 ? 205+i*310 : 132+i*228, y: 745}))
    : question.choices.map((_, i) => ({x: 205+(i%2)*310, y: 620+Math.floor(i/2)*350}));
  const width = count <= 3 ? 204 : 254, height = 294;
  scene.peekWidgets = [];
  question.choices.forEach((id, i) => {
    const {x,y} = positions[i];
    const card = scene.add.graphics();
    card.fillStyle(0x25482e,.16).fillRoundedRect(x-width/2,y-height/2+9,width,height,28);
    card.fillStyle(0xfffbec,.98).fillRoundedRect(x-width/2,y-height/2,width,height,28);
    card.lineStyle(3,0xa7ba8a).strokeRoundedRect(x-width/2,y-height/2,width,height,28);
    const animal = fitArtwork(scene.add.image(x,y-23,`animal_${id}`),width-26,213);
    animal.baseY = animal.y; animal.animalId = id;
    const name = scene.add.text(x,y+105,ANIMALS[id]?.name || id, {fontFamily:DISPLAY_FONT,fontSize:'26px',fontStyle:'bold',color:'#355543'}).setOrigin(.5);
    const zone = scene.add.zone(x,y,width,height).setInteractive({useHandCursor:true});
    zone.on('pointerdown', () => {
      if (scene.locked) return;
      scene.clearCue();
      if (id === question.answer) scene.onCorrect(animal,question.soundAnimal);
      else scene.onWrongTap(animal,question.answer);
    });
    scene.stage.add([card,animal,name,zone]);
    scene.peekWidgets.push({animalId:id,animal,cover:zone,bush:zone});
  });
  // With sound off, this becomes a visual match rather than an impossible sound quiz.
  const preview = fitArtwork(scene.add.image(360,426,`animal_${question.answer}`),120,128);
  scene.stage.add(preview);
  scene.refreshSoundClue = () => {
    preview.setVisible(Boolean(scene.sound.mute));
    scene.ruleLabel?.setText(scene.sound.mute ? 'Find the matching animal.' : instructionFor(question));
  };
  scene.refreshSoundClue();
  if (scene.qIndex === 0) scene.cue = createGhostTap(scene,360,164,130);
}
