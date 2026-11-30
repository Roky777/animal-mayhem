import { fitArtwork } from './uiHelpers.js';
import { installSceneCare, showRoundRule, continueAdventure, renderSoundChoices } from './roundSupport.js';
/**
 * Jungle Learning Rounds (Grade 1, 2, 3 — 5 questions per round).
 * Features tall trees, swaying vines, river backdrop, LISTEN speaker button,
 * ghost-hand cues, and gentle retry feedback. Discovers animals into Scrapbook.
 */
import { ANIMALS } from '../logic/adventures.js';
import { getJungleRoundKind, buildJungleQuestions } from '../logic/jungleRounds.js';
import { adaptiveParams } from '../logic/adaptive.js';
import { completeLevel, discoverAnimal, recordRoundResult, ANIMAL_IDS } from '../logic/progress.js';
import { currentProgress, saveProgress } from '../progressStore.js';
import { sfx } from '../audio/sfx.js';
import { drawHomeButton, createGlowRing, createGhostTap, createGhostDrag, launchConfetti, showScrapbookSparkle, preloadUiArt, addAtmosphere, drawSpeakerButton, drawPaintedButton, drawPaperCard, createWoodProgressBar, createDraggableTile, createDropSlot, createSortBasket, createSpeechBubble, enterSceneWithCameraPush, staggerPopIn, glowDropZones, clearDropZoneGlows, flyStarsToBar, transitionToScene, addMistAndRipples, DISPLAY_FONT } from './uiHelpers.js';
import { attachCharacterRig } from './characterRig.js';

const W = 720;
const H = 1280;
const haptic = (p = 'tap') => { try { window.lib?.haptics?.play(p); } catch (e) {} };
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

const JUNGLE_PROPS = [
  'prop_bush', 'prop_vine', 'home_barn', 'jungle_card', 'pond_park_card',
  'hab_desert', 'hab_polar', 'hab_grassland', 'prop_sun', 'prop_grass',
  'prop_leaf', 'prop_meat', 'ghost_hand', 'prod_honey',
];

export function createJungleRoundScene(Phaser) {
  return class JungleRoundScene extends Phaser.Scene {
    constructor() { super('JungleRound'); }

    init(data = {}) {
      this.cfg = data.config || window.gameConfig;
      this.levelId = data.levelId || 'jungle-banana';
      this.roundIndex = data.roundIndex || 0;
      this.tourQueue = data.tourQueue || null;
      const saved = currentProgress();
      this.grade = saved.grade || this.cfg.grade || 1;
      const diffOffset = this.cfg.adaptiveDifficulty === false ? 0 : saved.difficultyOffset;
      this.adapt = adaptiveParams(diffOffset, 3);
      this.kind = data.kind || getJungleRoundKind(this.grade, this.roundIndex);
      this.questions = buildJungleQuestions(this.kind, Math.random, this.adapt, this.cfg.questionsPerRound || 5);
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
      img('jungle-bg', 'jungle_background');
      preloadUiArt(this);
      aud('jungle-music', 'music_jungle');
      for (const id of JUNGLE_PROPS) img(id, id);
      for (const id of ANIMAL_IDS) {
        if (ANIMALS[id]) {
          img(`animal_${id}`, ANIMALS[id].art);
          aud(`voice-${id}`, ANIMALS[id].sound);
        }
      }
    }

    create() {
      this.continuing = false;
      installSceneCare(this);
      this.add.image(W / 2, H / 2, 'jungle-bg').setDisplaySize(W, H).setDepth(-20);
      this.add.rectangle(W / 2, H / 2, W, H, 0x0c241c, 0.06).setDepth(-19);
      addAtmosphere(this);
      addMistAndRipples(this, 'jungle');
      enterSceneWithCameraPush(this);

      // Swaying jungle vines at top corners for living atmosphere
      const v1 = this.add.image(68, 120, 'prop_vine').setDisplaySize(140, 290).setDepth(5).setOrigin(0.5, 0);
      const v2 = this.add.image(652, 100, 'prop_vine').setDisplaySize(140, 270).setFlipX(true).setDepth(5).setOrigin(0.5, 0);
      this.tweens.add({ targets: [v1, v2], angle: { from: -4, to: 4 }, duration: 2200, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });

      this.jungleMusic = this.sound.add('jungle-music', { loop: true, volume: (this.cfg.musicVolume ?? 0.72) * 0.6 });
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
        if (this.jungleMusic && !this.jungleMusic.isPlaying) this.jungleMusic.play();
      } catch (e) {}
    }

    playVoice(id) {
      const key = `voice-${id}`;
      try {
        if (this.sound.context?.state === 'suspended') this.sound.context.resume();
        if (this.cache.audio.exists(key)) this.sound.play(key, { volume: this.cfg.soundVolume ?? 0.9 });
      } catch (e) {}
    }

    speakClue(text) {
      try {
        if (!this.sound.mute && typeof window !== 'undefined' && window.speechSynthesis && text) {
          window.speechSynthesis.cancel();
          const u = new SpeechSynthesisUtterance(text);
          u.rate = 0.92;
          u.pitch = 1.1;
          window.speechSynthesis.speak(u);
        }
      } catch (e) {}
    }

    createTopHud() {
      this.progressBar = createWoodProgressBar(this, this.questions.length, 56, 100);

      const sp = drawSpeakerButton(this, 360, 164, () => {
        const q = this.questions[this.qIndex];
        if (q) this.playQuestionAudio(q);
      }, 100);
      this.speakerGraphic = sp.btn;
      this.speakerZone = sp.zone;

      drawHomeButton(this, () => {
        try { window.speechSynthesis?.cancel(); } catch (e) {}
        this.scene.start('Menu', { screen: 'map', config: this.cfg });
      }, 120);
    }

    playQuestionAudio(q) {
      const sx = this.speakerGraphic.scaleX;
      const sy = this.speakerGraphic.scaleY;
      this.tweens.killTweensOf(this.speakerGraphic);
      this.tweens.add({ targets: this.speakerGraphic, scaleX: sx * 1.1, scaleY: sy * 1.1, duration: 120, yoyo: true });
      if (q.clue) this.speakClue(q.clue);
      else if (q.soundAnimal) this.playVoice(q.soundAnimal);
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
        this.playQuestionAudio(q);
        if ((this.cfg.playSoundTwice || this.adapt.playTwice) && !q.clue) {
          this.time.delayedCall(1500, () => { if (!this.locked) this.playQuestionAudio(q); });
        }
      });

      if (q.kind === 'jungle-bush') this.renderJungleBush(q);
      else if (q.kind === 'wild-or-farm') this.renderWildOrFarm(q);
      else if (q.kind === 'habitats') this.renderHabitats(q);
      else if (q.kind === 'food-groups') this.renderFoodGroups(q);
      else if (q.kind === 'behaviour') this.renderBehaviour(q);
      else if (q.kind === 'chain-step') this.renderChainStep(q);
      else if (q.kind === 'grass-disappear') this.renderGrassDisappear(q);
      showRoundRule(this, q);
      staggerPopIn(this, [...this.draggables, ...this.dropTargets]);
    }

    // Grade 1 Round 1: Hidden animals peek out from behind real leaves and rocks
    renderJungleBush(q) {
      renderSoundChoices(this, q);
    }

    renderWildOrFarm(q) {
      const baskets = [
        { key: 'farm', x: 185, y: 495, img: 'home_barn', label: 'Farm' },
        { key: 'wild', x: 535, y: 495, img: 'jungle_card', label: 'Wild' },
      ];
      baskets.forEach((b) => {
        const sb = createSortBasket(this, b.x, b.y, 245, 220, b.img, b.label, 12);
        sb.zone.matchKey = b.key;
        this.stage.add([...sb.parts, sb.zone]);
        this.dropTargets.push(sb.zone);
      });

      const actor = fitArtwork(this.add.image(360, 920, `animal_${q.dragAsset}`), 220, 230).setInteractive({ useHandCursor: true });
      actor.homeX = 360;
      actor.homeY = 920;
      actor.baseW = 220;
      actor.baseH = 230;
      actor.rig = attachCharacterRig(this, actor, 155);
      this.rigs.push(actor.rig);
      this.input.setDraggable(actor);
      this.stage.add([actor.rig.shadow, actor]);
      this.draggables.push(actor);
      if (this.qIndex === 0) {
        const ans = this.dropTargets.find((t) => t.matchKey === q.answer);
        if (ans) this.cue = createGhostDrag(this, actor.x, actor.y, ans.x, ans.y, 130);
      }
    }

    // Grade 2 Round 1: Sort animals into Habitats
    renderHabitats(q) {
      const xs = [140, 360, 580];
      q.choices.forEach((habKey, i) => {
        const frame = createDropSlot(this, xs[i], 488, 198, false, 10);
        const pic = this.add.image(xs[i], 488, habKey).setDisplaySize(162, 152).setDepth(12);
        pic.matchKey = habKey;
        this.stage.add([frame, pic]);
        this.dropTargets.push(pic);
      });

      const actor = fitArtwork(this.add.image(360, 920, `animal_${q.dragAsset}`), 220, 230).setInteractive({ useHandCursor: true });
      actor.homeX = 360;
      actor.homeY = 920;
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

    // Grade 2 Round 2: Plant-eaters, Meat-eaters, Eat Both
    renderFoodGroups(q) {
      const groups = [
        { key: 'plant', x: 135, y: 495, icons: ['prop_leaf'], label: 'Plant' },
        { key: 'meat',  x: 360, y: 495, icons: ['prop_meat'], label: 'Meat' },
        { key: 'both',  x: 585, y: 495, icons: ['prop_leaf', 'prop_meat'], label: 'Both' },
      ];
      groups.forEach((gr) => {
        const sb = createSortBasket(this, gr.x, gr.y, 200, 210, gr.icons[0], gr.label, 12);
        this.stage.add([...sb.parts, sb.zone]);
        if (gr.icons.length > 1) {
          this.stage.add(this.add.image(gr.x + 28, gr.y - 26, gr.icons[1]).setDisplaySize(66, 66).setDepth(14));
        }
        sb.zone.matchKey = gr.key;
        this.dropTargets.push(sb.zone);
      });

      const actor = fitArtwork(this.add.image(360, 920, `animal_${q.dragAsset}`), 220, 230).setInteractive({ useHandCursor: true });
      actor.homeX = 360;
      actor.homeY = 920;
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

    // Grade 3 Round 1: Spoken clues (owl, bat, camel, herd/pack/hive, hibernate)
    renderBehaviour(q) {
      const bubble = createSpeechBubble(this, 360, 385, 560, 200, q.clue, 12);
      this.stage.add(bubble);

      const xs = [145, 360, 575];
      this.choiceSprites = [];
      q.choices.forEach((animalId, i) => {
        const card = drawPaperCard(this, xs[i], 760, 192, 218, 10);
        const pic = fitArtwork(this.add.image(xs[i], 760, `animal_${animalId}`), 160, 170).setDepth(12).setInteractive({ useHandCursor: true });
        pic.animalId = animalId;
        this.stage.add([card, pic]);
        this.choiceSprites.push(pic);

        pic.on('pointerdown', () => {
          if (this.locked) return;
          this.clearCue();
          if (q.multiCorrect.includes(animalId)) this.onCorrect(pic, animalId);
          else this.onWrongTap(pic, q.answer);
        });
      });
    }

    // Grade 3 Round 2 (steps 0..3): Build food chain in wooden picture frames
    renderChainStep(q) {
      const xs = [110, 276, 444, 610];
      q.chainSteps.forEach((stepArt, i) => {
        const filled = i < q.slotIndex;
        const active = i === q.slotIndex;
        const frame = createDropSlot(this, xs[i], 456, 134, active, 10);
        this.stage.add(frame);
        if (filled) {
          this.stage.add(this.add.image(xs[i], 456, stepArt).setDisplaySize(104, 104).setDepth(12));
        }
        if (i < 3) {
          this.stage.add(this.add.text(xs[i] + 83, 456, '→', { fontFamily: DISPLAY_FONT, fontSize: '34px', fontStyle: 'bold', color: '#ffe46b', stroke: '#3a2b1c', strokeThickness: 4 }).setOrigin(0.5).setDepth(12));
        }
        if (active) {
          const z = this.add.zone(xs[i], 456, 150, 150);
          z.matchKey = q.answer;
          this.stage.add(z);
          this.dropTargets.push(z);
          this.glow = createGlowRing(this, xs[i], 456, 82, 8);
        }
      });

      const poolXs = [115, 278, 442, 605];
      q.pool.forEach((cardArt, i) => {
        const alreadyUsed = q.chainSteps.slice(0, q.slotIndex).includes(cardArt);
        if (alreadyUsed) return;
        const item = createDraggableTile(this, poolXs[i], 880, 138, 148, cardArt, '', 20);
        item.itemKey = cardArt;
        this.stage.add([item.shadow, item]);
        this.draggables.push(item);
      });

      if (q.slotIndex === 0) {
        const ans = this.draggables.find((d) => d.itemKey === q.answer);
        const slot = this.dropTargets[0];
        if (ans && slot) this.cue = createGhostDrag(this, ans.x, ans.y, slot.x, slot.y, 130);
      }
    }

    // Grade 3 Round 2 (step 4): What would happen if the grass disappeared?
    renderGrassDisappear(q) {
      this.stage.add(createSpeechBubble(this, 360, 375, 560, 195, q.clue, 12));
      const fadedGrass = this.add.image(155, 365, 'prop_grass').setDisplaySize(86, 86).setAlpha(0.32).setDepth(14);
      const cross = this.add.text(155, 365, '✕', { fontFamily: DISPLAY_FONT, fontSize: '54px', fontStyle: 'bold', color: '#e55039' }).setOrigin(0.5).setDepth(15);
      this.stage.add([fadedGrass, cross]);

      const xs = [145, 360, 575];
      this.choiceSprites = [];
      q.choices.forEach((c, i) => {
        const card = drawPaperCard(this, xs[i], 760, 192, 218, 10);
        const pic = this.add.image(xs[i], 760, c.art)
          .setDisplaySize(155, 165).setDepth(12).setInteractive({ useHandCursor: true });
        pic.choiceKey = c.key;
        const bdg = this.add.text(xs[i] + 58, 690, c.badge, { fontFamily: DISPLAY_FONT, fontSize: '38px', fontStyle: 'bold', color: '#e55039' }).setOrigin(0.5).setDepth(13);
        this.stage.add([card, pic, bdg]);
        this.choiceSprites.push(pic);

        pic.on('pointerdown', () => {
          if (this.locked) return;
          if (c.key === q.answer) this.onCorrect(pic, 'deer');
          else this.onWrongTap(pic, q.answer);
        });
      });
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
      if (this.locked) return this.snapBack(obj);
      const q = this.questions[this.qIndex];
      const hitRadius = 170 + this.adapt.dropRadiusBonus + this.wrongOnCurrent * 35;

      let nearest = null;
      let bestD = hitRadius;
      for (const t of this.dropTargets) {
        const d = dist(obj, t);
        if (d < bestD) { bestD = d; nearest = t; }
      }
      if (!nearest) return this.snapBack(obj);

      if (q.kind === 'chain-step') {
        if (obj.itemKey === q.answer) return this.onCorrect(obj, q.soundAnimal);
        return this.onWrongDrag(obj, q);
      }

      if (nearest.matchKey === q.answer) {
        return this.onCorrect(obj, q.soundAnimal);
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

      if (this.peekWidgets?.length) {
        const right = this.peekWidgets.find((w) => w.animalId === answerId);
        if (right) {
          this.tweens.killTweensOf(right.animal);
          right.animal.y = right.animal.baseY - Math.min(90, 35 * this.wrongOnCurrent);
          this.glow = createGlowRing(this, right.bush.x, right.bush.y, 110, 8);
        }
      } else if (this.choiceSprites) {
        const right = this.choiceSprites.find((s) => s.animalId === answerId || s.choiceKey === answerId);
        if (right) this.glow = createGlowRing(this, right.x, right.y, 105, 8);
      }
    }

    onWrongDrag(obj, q) {
      this.wrongOnCurrent += 1;
      this.totalMistakes += 1;
      sfx.nope();
      haptic('tap');
      this.snapBack(obj);

      if (q.kind === 'chain-step') {
        const rightCard = this.draggables.find((d) => d.itemKey === q.answer);
        const slot = this.dropTargets[0];
        if (rightCard && slot) {
          this.glow = createGlowRing(this, rightCard.homeX, rightCard.homeY, 85, 8);
          this.cue = createGhostDrag(this, rightCard.homeX, rightCard.homeY, slot.x, slot.y, 130);
        }
      } else {
        const rightTarget = this.dropTargets.find((t) => t.matchKey === q.answer);
        if (rightTarget) {
          this.glow = createGlowRing(this, rightTarget.x, rightTarget.y, 110, 8);
          this.cue = createGhostDrag(this, obj.homeX, obj.homeY, rightTarget.x, rightTarget.y, 130);
        }
      }
    }

    onCorrect(dancer, soundAnimal) {
      this.locked = true;
      this.clearCue();
      if (soundAnimal) {
        const before = currentProgress().discovered.length;
        const next = discoverAnimal(currentProgress(), soundAnimal);
        saveProgress(next);
        if (next.discovered.length > before) showScrapbookSparkle(this, next.discovered.length, ANIMAL_IDS.length);
      }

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
      try { window.speechSynthesis?.cancel(); } catch (e) {}
      haptic('success');
      let updated = completeLevel(currentProgress(), this.levelId);
      if (this.cfg.adaptiveDifficulty !== false) updated = recordRoundResult(updated, this.totalMistakes);
      saveProgress(updated);
      launchConfetti(this, 360, 420, 28, 160, 'jungle');
      flyStarsToBar(this, 3, (i) => sfx.chime(i));

      this.add.rectangle(360, 640, 720, 1280, 0x1a140d, 0.65).setDepth(150).setInteractive();
      drawPaperCard(this, 360, 635, 600, 560, 151);
      this.add.text(360, 435, '★', { fontFamily: DISPLAY_FONT, fontSize: '86px', color: '#f3b724' }).setOrigin(0.5).setDepth(152);
      const lastAnimal = this.questions[this.questions.length - 1]?.soundAnimal || 'monkey';
      fitArtwork(this.add.image(360, 600, `animal_${lastAnimal}`), 195, 210).setDepth(152);

      const nextLabel = 'KEEP PLAYING  →';
      drawPaintedButton(this, 360, 815, 410, 96, nextLabel, 'green', () => {
        continueAdventure(this);
      }, 30, 154);
    }
  };
}
