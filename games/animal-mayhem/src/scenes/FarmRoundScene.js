import { fitArtwork } from './uiHelpers.js';
import { installSceneCare, showRoundRule, continueAdventure, renderSoundChoices } from './roundSupport.js';
/**
 * Grade-aware Farm Learning Rounds (5 questions per round).
 * LISTEN is the main mechanic: every question starts with a real animal sound
 * and a big speaker button to replay it, with almost no on-screen text.
 */
import { ANIMALS } from '../logic/adventures.js';
import { getFarmRoundKind, buildFarmQuestions } from '../logic/farmRounds.js';
import { adaptiveParams } from '../logic/adaptive.js';
import { completeLevel, discoverAnimal, recordRoundResult, ANIMAL_IDS } from '../logic/progress.js';
import { currentProgress, saveProgress } from '../progressStore.js';
import { sfx } from '../audio/sfx.js';
import { drawHomeButton, createGlowRing, createGhostTap, createGhostDrag, launchConfetti, showScrapbookSparkle, preloadUiArt, addAtmosphere, drawSpeakerButton, drawPaintedButton, drawPaperCard, createWoodProgressBar, createDraggableTile, createSortBasket, dropIntoBasket, enterSceneWithCameraPush, staggerPopIn, glowDropZones, clearDropZoneGlows, flyStarsToBar, transitionToScene, DISPLAY_FONT } from './uiHelpers.js';
import { attachCharacterRig } from './characterRig.js';

const W = 720;
const H = 1280;
const haptic = (p = 'tap') => { try { window.lib?.haptics?.play(p); } catch (e) {} };
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

const EXTRA_ASSETS = [
  'prop_haystack', 'prop_fence', 'home_barn', 'home_coop', 'home_stable', 'home_kennel',
  'home_nest', 'prop_mud_puddle', 'food_hay', 'food_grain', 'food_corn', 'prop_carrot',
  'apple', 'apple_tree', 'prod_milk', 'prod_eggs', 'prod_wool', 'prod_honey',
  'need_water', 'need_care', 'non_need_toy', 'non_need_phone', 'ghost_hand',
  'baby_calf', 'baby_chick', 'baby_foal', 'baby_piglet', 'baby_lamb',
];

const EXTRA_ANIMALS = ['cow', 'horse', 'pig', 'sheep', 'chicken', 'duck', 'dog', 'cat', 'bird', 'bee', 'bunny'];

export function createFarmRoundScene(Phaser) {
  return class FarmRoundScene extends Phaser.Scene {
    constructor() { super('FarmRound'); }

    init(data = {}) {
      this.cfg = data.config || window.gameConfig;
      this.levelId = data.levelId || 'farm-apple';
      this.roundIndex = data.roundIndex || 0;
      this.tourQueue = data.tourQueue || null;
      const saved = currentProgress();
      this.grade = saved.grade || this.cfg.grade || 1;
      const diffOffset = this.cfg.adaptiveDifficulty === false ? 0 : saved.difficultyOffset;
      this.adapt = adaptiveParams(diffOffset, 3);
      this.kind = data.kind || getFarmRoundKind(this.grade, this.roundIndex);
      this.questions = buildFarmQuestions(this.kind, Math.random, this.adapt, this.cfg.questionsPerRound || 5);
      this.qIndex = 0;
      this.wrongOnCurrent = 0;
      this.totalMistakes = 0;
      this.locked = false;
    }

    preload() {
      const img = (key, id) => {
        const a = window.lib?.getAsset?.(id);
        if (a?.url && !this.textures.exists(key)) this.load.image(key, a.url);
      };
      const aud = (key, id) => {
        const a = window.lib?.getAsset?.(id);
        if (a?.url && !this.cache.audio.exists(key)) this.load.audio(key, a.url);
      };
      img('farm-bg', 'farm_background');
      preloadUiArt(this);
      aud('farm-music', 'farm_music');
      for (const id of EXTRA_ASSETS) img(id, id);
      for (const id of EXTRA_ANIMALS) {
        if (ANIMALS[id]) {
          img(`animal_${id}`, ANIMALS[id].art);
          aud(`voice-${id}`, ANIMALS[id].sound);
        }
      }
    }

    create() {
      this.continuing = false;
      installSceneCare(this);
      this.add.image(W / 2, H / 2, 'farm-bg').setDisplaySize(W, H).setDepth(-20);
      this.add.rectangle(W / 2, H / 2, W, H, 0x1a140d, 0.06).setDepth(-19);
      addAtmosphere(this);
      enterSceneWithCameraPush(this);

      this.farmMusic = this.sound.add('farm-music', { loop: true, volume: (this.cfg.musicVolume ?? 0.72) * 0.65 });
      this.input.once('pointerdown', () => this.startMusic());

      this.createTopHud();
      this.stage = this.add.container(0, 0).setDepth(10);

      this.input.addPointer(2);
      this.input.on('dragstart', (_p, obj) => this.onDragStart(obj));
      this.input.on('drag', (_p, obj, x, y) => {
        obj.x = x; obj.y = y;
        if (obj.syncShadow) obj.syncShadow();
        (this.rigs || []).forEach((r) => r && r.lookAt(x));
      });
      this.input.on('dragend', (_p, obj) => {
        (this.rigs || []).forEach((r) => r && r.relaxLook());
        this.onDragEnd(obj);
      });

      this.loadQuestion();
    }

    startMusic() {
      try {
        if (this.sound.context?.state === 'suspended') this.sound.context.resume();
        if (this.farmMusic && !this.farmMusic.isPlaying) this.farmMusic.play();
      } catch (e) {}
    }

    playVoice(id) {
      const key = `voice-${id}`;
      try {
        if (this.sound.context?.state === 'suspended') this.sound.context.resume();
        if (this.cache.audio.exists(key)) this.sound.play(key, { volume: this.cfg.soundVolume ?? 0.9 });
      } catch (e) {}
    }

    createTopHud() {
      this.progressBar = createWoodProgressBar(this, this.questions.length, 56, 100);

      const sp = drawSpeakerButton(this, 360, 164, () => {
        const q = this.questions[this.qIndex];
        if (q) this.pulseSpeakerAndPlay(q.soundAnimal);
      }, 100);
      this.speakerGraphic = sp.btn;
      this.speakerZone = sp.zone;

      drawHomeButton(this, () => this.scene.start('Menu', { screen: 'map', config: this.cfg }), 120);
    }

    pulseSpeakerAndPlay(animalId) {
      this.playVoice(animalId);
      const sx = this.speakerGraphic.scaleX;
      const sy = this.speakerGraphic.scaleY;
      this.tweens.killTweensOf(this.speakerGraphic);
      this.tweens.add({ targets: this.speakerGraphic, scaleX: sx * 1.1, scaleY: sy * 1.1, duration: 120, yoyo: true });
    }

    clearCue() {
      if (this.cue) { this.cue.stop(); this.cue = null; }
      if (this.glow) { this.glow.destroy(); this.glow = null; }
    }

    loadQuestion() {
      this.clearCue();
      this.stage.removeAll(true);
      this.locked = false;
      this.wrongOnCurrent = 0;
      this.refreshSoundClue = null;
      this.mainAnimal = null;
      this.peekWidgets = [];
      this.choiceSprites = [];
      this.draggables = [];
      this.dropTargets = [];
      this.rigs = [];

      const q = this.questions[this.qIndex];
      if (!q) return this.finishRound();

      this.time.delayedCall(220, () => {
        this.pulseSpeakerAndPlay(q.soundAnimal);
        if (this.cfg.playSoundTwice || this.adapt.playTwice) {
          this.time.delayedCall(1500, () => { if (!this.locked) this.pulseSpeakerAndPlay(q.soundAnimal); });
        }
      });

      if (q.kind === 'who-says-that') this.renderWhoSaysThat(q);
      else if (q.kind === 'animal-homes') this.renderAnimalHomes(q);
      else if (q.kind === 'farm-food') this.renderFarmFood(q);
      else if (q.kind === 'baby-parent') this.renderBabyParent(q);
      else if (q.kind === 'give-us') this.renderGiveUs(q);
      else if (q.kind === 'animal-needs') this.renderAnimalNeeds(q);
      showRoundRule(this, q);
      staggerPopIn(this, [...this.draggables, ...this.dropTargets]);
    }

    // Grade 1 Round 1: 3 animals peek out from behind fence, haystack, and barn door
    renderWhoSaysThat(q) {
      renderSoundChoices(this, q);
    }

    renderAnimalHomes(q) {
      const xs = q.choices.length === 2 ? [230, 490] : q.choices.length === 4 ? [120, 280, 440, 600] : [150, 360, 570];
      q.choices.forEach((homeKey, i) => {
        const target = this.add.image(xs[i], 490, homeKey).setDisplaySize(185, 185);
        target.matchKey = homeKey;
        this.stage.add(target);
        this.dropTargets.push(target);
      });

      const actor = fitArtwork(this.add.image(360, 930, `animal_${q.dragAsset}`), 220, 230).setInteractive({ useHandCursor: true });
      actor.homeX = 360;
      actor.homeY = 930;
      actor.baseW = 220;
      actor.baseH = 230;
      this.input.setDraggable(actor);
      this.stage.add(actor);
      this.draggables.push(actor);

      if (this.qIndex === 0) {
        const ans = this.dropTargets.find((t) => t.matchKey === q.answer);
        if (ans) this.cue = createGhostDrag(this, actor.x, actor.y, ans.x, ans.y, 130);
      }
    }

    // Grade 2 Round 1: Match animal to its food (including Apple Tree with Apples on Tree config!)
    renderFarmFood(q) {
      const animal = fitArtwork(this.add.image(q.fromTree ? 480 : 360, 460, `animal_${q.targetAnimal}`), 230, 245);
      animal.matchKey = q.answer;
      animal.rig = attachCharacterRig(this, animal, 165);
      this.rigs.push(animal.rig);
      this.stage.add([animal.rig.shadow, animal]);
      this.dropTargets.push(animal);
      this.mainAnimal = animal;

      if (q.fromTree) {
        const tree = this.add.image(165, 450, 'apple_tree').setDisplaySize(290, 385);
        this.stage.add(tree);
        const count = Math.min(8, Math.max(1, this.cfg?.farm?.treeApples ?? 5));
        const spots = [[-55, -80], [0, -105], [55, -75], [-65, -20], [10, -25], [60, -15], [-25, 25], [35, 25]];
        for (let i = 0; i < count; i++) {
          const [dx, dy] = spots[i % spots.length];
          const ap = this.add.image(tree.x + dx, tree.y + dy, 'apple').setDisplaySize(48, 52);
          this.stage.add(ap);
        }
      }

      const xs = q.choices.length === 2 ? [230, 490] : q.choices.length === 4 ? [120, 280, 440, 600] : [150, 360, 570];
      q.choices.forEach((foodKey, i) => {
        const item = createDraggableTile(this, xs[i], 930, 152, 162, foodKey, '', 20);
        item.itemKey = foodKey;
        this.stage.add([item.shadow, item]);
        this.draggables.push(item);
      });

      if (this.qIndex === 0) {
        const ans = this.draggables.find((d) => d.itemKey === q.answer);
        if (ans) this.cue = createGhostDrag(this, ans.x, ans.y, animal.x, animal.y, 130);
      }
    }

    // Grade 2 Round 2: Match baby animal to its parent
    renderBabyParent(q) {
      const xs = q.choices.length === 2 ? [230, 490] : q.choices.length === 4 ? [120, 280, 440, 600] : [150, 360, 570];
      q.choices.forEach((parentId, i) => {
        const parent = fitArtwork(this.add.image(xs[i], 480, `animal_${parentId}`), 185, 200);
        parent.matchKey = parentId;
        parent.rig = attachCharacterRig(this, parent, 135);
        this.rigs.push(parent.rig);
        this.stage.add([parent.rig.shadow, parent]);
        this.dropTargets.push(parent);
      });

      const baby = this.add.image(360, 930, q.dragAsset)
        .setDisplaySize(165, 175).setInteractive({ useHandCursor: true });
      baby.homeX = 360;
      baby.homeY = 930;
      baby.baseW = 165;
      baby.baseH = 175;
      this.input.setDraggable(baby);
      this.stage.add(baby);
      this.draggables.push(baby);

      if (this.qIndex === 0) {
        const ans = this.dropTargets.find((t) => t.matchKey === q.answer);
        if (ans) this.cue = createGhostDrag(this, baby.x, baby.y, ans.x, ans.y, 130);
      }
    }

    // Grade 3 Round 1: What farm animals give us
    renderGiveUs(q) {
      const animal = fitArtwork(this.add.image(360, 460, `animal_${q.targetAnimal}`), 230, 245);
      animal.matchKey = q.answer;
      animal.rig = attachCharacterRig(this, animal, 165);
      this.rigs.push(animal.rig);
      this.stage.add([animal.rig.shadow, animal]);
      this.dropTargets.push(animal);
      this.mainAnimal = animal;

      const xs = q.choices.length === 2 ? [230, 490] : q.choices.length === 4 ? [120, 280, 440, 600] : [150, 360, 570];
      q.choices.forEach((prodKey, i) => {
        const item = createDraggableTile(this, xs[i], 930, 152, 162, prodKey, '', 20);
        item.itemKey = prodKey;
        this.stage.add([item.shadow, item]);
        this.draggables.push(item);
      });

      if (this.qIndex === 0) {
        const ans = this.draggables.find((d) => d.itemKey === q.answer);
        if (ans) this.cue = createGhostDrag(this, ans.x, ans.y, animal.x, animal.y, 130);
      }
    }

    // Grade 3 Round 2: Sort what animals need vs. don't need
    renderAnimalNeeds(q) {
      const animal = fitArtwork(this.add.image(360, 395, `animal_${q.soundAnimal}`), 200, 210);
      animal.rig = attachCharacterRig(this, animal, 150);
      this.rigs.push(animal.rig);
      this.stage.add([animal.rig.shadow, animal]);
      this.mainAnimal = animal;

      // Two real woven sorting baskets (Heart = needed, X = not needed)
      const zones = [
        { key: 'need', x: 185, y: 690, icon: 'need_water', label: '♥' },
        { key: 'no-need', x: 535, y: 690, icon: 'non_need_toy', label: '✕' },
      ];
      zones.forEach((z) => {
        const b = createSortBasket(this, z.x, z.y, 230, 200, z.icon, z.label, 12);
        b.zone.matchKey = z.key;
        this.stage.add([...b.parts, b.zone]);
        this.dropTargets.push(b.zone);
      });

      const item = createDraggableTile(this, 360, 965, 178, 188, q.dragAsset, '', 20);
      item.itemKey = q.answer;
      this.stage.add([item.shadow, item]);
      this.draggables.push(item);

      if (this.qIndex === 0) {
        const ans = this.dropTargets.find((t) => t.matchKey === q.answer);
        if (ans) this.cue = createGhostDrag(this, item.x, item.y, ans.x, ans.y, 130);
      }
    }

    onDragStart(obj) {
      this.selectedPiece = null;
      if (this.locked) return;
      this.clearCue();
      this.zoneGlows = glowDropZones(this, this.dropTargets);
      if (obj.lift) obj.lift();
      else {
        obj.setDepth(60);
        this.tweens.add({ targets: obj, scaleX: obj.scaleX * 1.1, scaleY: obj.scaleY * 1.1, angle: -4, duration: 100 });
      }
      sfx.pick();
      haptic('tick');
    }

    onDragEnd(obj) {
      clearDropZoneGlows(this.zoneGlows);
      this.zoneGlows = [];
      if (this.locked) {
        this.snapBack(obj);
        return;
      }
      const q = this.questions[this.qIndex];
      const hitRadius = 170 + this.adapt.dropRadiusBonus + this.wrongOnCurrent * 35;

      // Single-target rounds (farm-food, give-us): drag matching item to main animal
      if (q.kind === 'farm-food' || q.kind === 'give-us') {
        const target = this.mainAnimal;
        if (target && dist(obj, target) < hitRadius) {
          if (obj.itemKey === q.answer) return this.onCorrect(target, q.soundAnimal, obj);
          return this.onWrongDrag(obj, q);
        }
        return this.snapBack(obj);
      }

      // Multi-target rounds (animal-homes, baby-parent, animal-needs): find nearest target
      let nearest = null;
      let bestD = hitRadius;
      for (const t of this.dropTargets) {
        const d = dist(obj, t);
        if (d < bestD) { bestD = d; nearest = t; }
      }
      if (!nearest) return this.snapBack(obj);
      if (nearest.matchKey === q.answer) {
        const dancer = q.kind === 'animal-needs' ? this.mainAnimal : (q.kind === 'baby-parent' ? nearest : obj);
        return this.onCorrect(dancer, q.soundAnimal, obj);
      }
      return this.onWrongDrag(obj, q);
    }

    snapBack(obj) {
      if (obj.settle) obj.settle();
      this.tweens.add({
        targets: obj, x: obj.homeX, y: obj.homeY, angle: { from: -5, to: 5 }, duration: 290, ease: 'Sine.easeInOut',
        onComplete: () => {
          obj.angle = 0;
          obj.setDepth(20);
          if (obj.baseW) obj.setDisplaySize(obj.baseW, obj.baseH);
        },
      });
    }

    onWrongTap(tappedObj, answerId) {
      this.wrongOnCurrent += 1;
      this.totalMistakes += 1;
      sfx.nope();
      haptic('tap');
      this.tweens.add({ targets: tappedObj, angle: { from: -8, to: 8 }, duration: 75, yoyo: true, repeat: 2, onComplete: () => { tappedObj.angle = 0; } });
      const right = this.peekWidgets?.find((w) => w.animalId === answerId);

      if (right) {
        this.tweens.killTweensOf(right.animal);
        right.animal.y = right.animal.baseY - Math.min(90, 35 * this.wrongOnCurrent);
        this.glow = createGlowRing(this, right.animal.x, right.animal.y, 105, 8);
      }
    }

    onWrongDrag(obj, q) {
      this.wrongOnCurrent += 1;
      this.totalMistakes += 1;
      sfx.nope();
      haptic('tap');
      this.snapBack(obj);
      if (this.mainAnimal?.rig) this.mainAnimal.rig.encourage();

      // Highlight the right answer for the next try
      if (q.kind === 'farm-food' || q.kind === 'give-us') {
        const rightItem = this.draggables.find((d) => d.itemKey === q.answer);
        if (rightItem) {
          this.glow = createGlowRing(this, rightItem.homeX, rightItem.homeY, 95, 8);
          this.cue = createGhostDrag(this, rightItem.homeX, rightItem.homeY, this.mainAnimal.x, this.mainAnimal.y, 130);
        }
      } else {
        const rightTarget = this.dropTargets.find((t) => t.matchKey === q.answer);
        if (rightTarget) {
          this.glow = createGlowRing(this, rightTarget.x, rightTarget.y, 110, 8);
          this.cue = createGhostDrag(this, obj.homeX, obj.homeY, rightTarget.x, rightTarget.y, 130);
        }
      }
    }

    onCorrect(dancer, soundAnimal, draggedObj = null) {
      this.locked = true;
      this.clearCue();
      if (draggedObj && draggedObj !== dancer) {
        if (this.questions[this.qIndex]?.kind === 'animal-needs') {
          const hit = this.dropTargets.find((t) => t.matchKey === this.questions[this.qIndex].answer);
          dropIntoBasket(this, draggedObj, hit || dancer);
        } else {
          if (draggedObj.shadow) draggedObj.shadow.setVisible(false);
          draggedObj.setVisible(false);
        }
      }
      const before = currentProgress().discovered.length;
      const next = discoverAnimal(currentProgress(), soundAnimal);
      saveProgress(next);
      if (next.discovered.length > before) showScrapbookSparkle(this, next.discovered.length, ANIMAL_IDS.length);

      // Happy dance + real sound + pop!
      this.playVoice(soundAnimal);
      sfx.pop();
      sfx.yay();
      haptic('success');

      if (this.progressBar) this.progressBar.fill(this.qIndex);

      if (dancer) {
        if (dancer.rig) dancer.rig.happy();
        else {
          this.tweens.killTweensOf(dancer);
          this.tweens.add({ targets: dancer, y: dancer.y - 55, duration: 160, yoyo: true, repeat: 2, ease: 'Sine.easeOut' });
          this.tweens.add({ targets: dancer, angle: { from: -10, to: 10 }, duration: 110, yoyo: true, repeat: 3, onComplete: () => { dancer.angle = 0; } });
          this.sparkles(dancer.x, dancer.y - 90);
        }
      }

      this.time.delayedCall(1050, () => {
        this.qIndex += 1;
        if (this.qIndex >= this.questions.length) this.finishRound();
        else this.loadQuestion();
      });
    }

    sparkles(x, y) {
      for (let i = 0; i < 4; i++) {
        const s = this.add.text(x + Phaser.Math.Between(-45, 45), y, '✦', { fontSize: '38px', color: '#ffe86b' }).setOrigin(0.5).setDepth(110);
        this.tweens.add({ targets: s, y: y - 90 - i * 14, alpha: 0, scale: 1.5, duration: 700, delay: i * 60, onComplete: () => s.destroy() });
      }
    }

    async finishRound() {
      this.clearCue();
      haptic('success');
      let updated = completeLevel(currentProgress(), this.levelId);
      if (this.cfg.adaptiveDifficulty !== false) updated = recordRoundResult(updated, this.totalMistakes);
      saveProgress(updated);
      launchConfetti(this, 360, 420, 28, 160, 'farm');
      flyStarsToBar(this, 3, (i) => sfx.chime(i));

      this.add.rectangle(360, 640, 720, 1280, 0x1a140d, 0.65).setDepth(150).setInteractive();
      drawPaperCard(this, 360, 635, 600, 560, 151);
      this.add.text(360, 435, '★', { fontFamily: DISPLAY_FONT, fontSize: '86px', color: '#f3b724' }).setOrigin(0.5).setDepth(152);
      const lastAnimal = this.questions[this.questions.length - 1]?.soundAnimal || 'cow';
      fitArtwork(this.add.image(360, 600, `animal_${lastAnimal}`), 195, 210).setDepth(152);

      const nextLabel = 'KEEP PLAYING  →';
      drawPaintedButton(this, 360, 815, 410, 96, nextLabel, 'green', () => {
        continueAdventure(this);
      }, 30, 154);
    }
  };
}
