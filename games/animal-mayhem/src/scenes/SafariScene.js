import { fitArtwork } from './uiHelpers.js';
import { installSceneCare, showRoundRule, continueAdventure } from './roundSupport.js';
/**
 * Connected 5-stop Safari Adventure story:
 * Jeep drives across the map -> Hear Clues (silhouette behind leaves) ->
 * Identify (3/4/5 choices by grade) -> Match Habitat (6-habitat board; G3 also places food) ->
 * "Safari Complete!" with stars and new Scrapbook entries.
 */
import { ANIMALS, WORLDS } from '../logic/adventures.js';
import { SAFARI_STOPS, SAFARI_HABITATS, SAFARI_CAST, choiceCountForGrade, buildSafariStops } from '../logic/safariAdventure.js';
import { adaptiveParams } from '../logic/adaptive.js';
import { discoverAnimal, completeLevel, recordRoundResult, ANIMAL_IDS } from '../logic/progress.js';
import { currentProgress, saveProgress } from '../progressStore.js';
import { sfx } from '../audio/sfx.js';
import { drawHomeButton, createGlowRing, createGhostTap, createGhostDrag, launchConfetti, showScrapbookSparkle, preloadUiArt, addAtmosphere, drawSpeakerButton, drawPaintedButton, drawPaperCard, createWoodProgressBar, createDraggableTile, createDropSlot, createSpeechBubble, enterSceneWithCameraPush, glowDropZones, clearDropZoneGlows, flyStarsToBar, transitionToScene, DISPLAY_FONT } from './uiHelpers.js';
import { attachCharacterRig } from './characterRig.js';

const W = 720;
const H = 1280;
const haptic = (p = 'tap') => { try { window.lib?.haptics?.play(p); } catch (e) {} };
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

const EXTRA_IMAGES = [
  'safari_map_background', 'safari_jeep', 'prop_bush', 'ghost_hand',
  'clue_footprint', 'clue_feather', 'hab_ocean', 'hab_desert', 'hab_polar',
  'home_barn', 'jungle_card', 'pond_park_card', 'farm_background',
  'jungle_background', 'pond_park_background', 'apple', 'prop_leaf',
  'prop_banana', 'prop_bubbles', 'prod_wool', 'prod_milk', 'food_grain',
  'food_hay', 'prop_carrot', 'food_corn', 'prop_meat', 'prop_grass', 'prop_pond',
];

export function createSafariScene(Phaser) {
  return class SafariScene extends Phaser.Scene {
    constructor() { super('Safari'); }

    init(data = {}) {
      this.cfg = data.config || window.gameConfig;
      const saved = currentProgress();
      this.grade = saved.grade || this.cfg.grade || 1;
      const diffOffset = this.cfg.adaptiveDifficulty === false ? 0 : saved.difficultyOffset;
      this.adapt = adaptiveParams(diffOffset, choiceCountForGrade(this.grade));
      this.stops = buildSafariStops(this.grade, Math.random, this.adapt, this.cfg.stopsPerSafari || 5);
      this.stopIndex = 0;
      this.newAnimals = [];
      this.wrongCount = 0;
      this.totalMistakes = 0;
      this.locked = false;
      this.lastPlace = saved.lastPlace || 'farm';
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
      for (const id of EXTRA_IMAGES) img(id, id);
      preloadUiArt(this);
      aud('jeep-beep', 'sound_jeep_beep');
      aud('safari-music', 'music_jungle');
      for (const entry of SAFARI_CAST) {
        const a = ANIMALS[entry.id];
        if (a) {
          img(`animal_${entry.id}`, a.art);
          aud(`voice-${entry.id}`, a.sound);
          if (a.foodArt) img(a.foodArt, a.foodArt);
        }
      }
    }

    create() {
      this.continuing = false;
      installSceneCare(this);
      this.stage = this.add.container(0, 0).setDepth(10);
      addAtmosphere(this);
      enterSceneWithCameraPush(this);
      this.safariMusic = this.sound.add('safari-music', { loop: true, volume: (this.cfg.musicVolume ?? 0.72) * 0.55 });
      this.input.once('pointerdown', () => this.startMusic());

      this.input.addPointer(2);
      this.input.on('dragstart', (_p, obj) => this.onDragStart(obj));
      this.input.on('drag', (_p, obj, x, y) => {
        obj.x = x; obj.y = y;
        if (obj.syncShadow) obj.syncShadow();
        if (this.habitatRig) this.habitatRig.lookAt(x);
      });
      this.input.on('dragend', (_p, obj) => {
        if (this.habitatRig) this.habitatRig.relaxLook();
        this.onDragEnd(obj);
      });

      this.driveToStop(0);
    }

    startMusic() {
      try {
        if (this.sound.context?.state === 'suspended') this.sound.context.resume();
        if (this.safariMusic && !this.safariMusic.isPlaying) this.safariMusic.play();
      } catch (e) {}
    }

    playVoice(id) {
      const key = `voice-${id}`;
      try {
        if (this.sound.context?.state === 'suspended') this.sound.context.resume();
        if (this.cache.audio.exists(key)) this.sound.play(key, { volume: this.cfg.soundVolume ?? 0.9 });
      } catch (e) {}
    }

    speakRiddle(text) {
      try {
        if (typeof window !== 'undefined' && window.speechSynthesis && text) {
          window.speechSynthesis.cancel();
          const u = new SpeechSynthesisUtterance(text);
          u.rate = 0.92;
          u.pitch = 1.1;
          window.speechSynthesis.speak(u);
        }
      } catch (e) {}
    }

    clearCue() {
      if (this.cue) { this.cue.stop(); this.cue = null; }
      if (this.glow) { this.glow.destroy(); this.glow = null; }
    }

    drawStopDots(activeIdx) {
      const bar = createWoodProgressBar(this, this.stops.length, 56, 100);
      for (let i = 0; i < activeIdx; i++) bar.fill(i);
      drawHomeButton(this, () => {
        try { window.speechSynthesis?.cancel(); } catch (e) {}
        this.scene.start('Menu', { screen: 'map', config: this.cfg });
      }, 120);
    }

    // 0. JEEP DRIVES ACROSS THE MAP TO THE NEXT STOP
    driveToStop(index) {
      this.stopIndex = index;
      if (index >= this.stops.length) return this.showSafariComplete();
      this.clearCue();
      this.stage.removeAll(true);
      this.locked = true;

      const stop = this.stops[index];
      const bg = this.add.image(W / 2, H / 2, 'safari_map_background').setDisplaySize(W, H);
      this.stage.add(bg);
      this.drawStopDots(index);

      // Show the 3 places on the map
      const stopsMeta = [
        { id: 'farm',   card: 'home_barn',      x: 195, y: 375 },
        { id: 'jungle', card: 'jungle_card',    x: 525, y: 435 },
        { id: 'pond',   card: 'pond_park_card', x: 360, y: 745 },
      ];
      stopsMeta.forEach((m) => {
        const isDest = m.id === stop.place;
        const card = drawPaperCard(this, m.x, m.y, 210, 156, 10);
        const pic = this.add.image(m.x, m.y, m.card).setDisplaySize(154, 112).setDepth(12);
        this.stage.add([card, pic]);
        if (isDest) this.stage.add(createGlowRing(this, m.x, m.y, 105, 11));
      });

      const fromMeta = stopsMeta.find((m) => m.id === this.lastPlace) || stopsMeta[0];
      const toMeta = stopsMeta.find((m) => m.id === stop.place) || stopsMeta[0];
      const jeep = this.add.image(fromMeta.x, fromMeta.y + 110, 'safari_jeep').setDisplaySize(135, 110);
      jeep.setFlipX(toMeta.x < fromMeta.x);
      this.stage.add(jeep);

      try {
        if (this.cache.audio.exists('jeep-beep')) this.sound.play('jeep-beep', { volume: (this.cfg.soundVolume ?? 0.8) * 0.75 });
      } catch (e) {}

      this.tweens.add({
        targets: jeep,
        x: toMeta.x,
        y: toMeta.y + 110,
        duration: 950,
        ease: 'Sine.easeInOut',
        onComplete: () => {
          this.lastPlace = stop.place;
          this.time.delayedCall(250, () => this.showHearAndIdentify(stop));
        },
      });
    }

    // 1. HEAR CLUES + 2. IDENTIFY ANIMAL (3 / 4 / 5 choices by grade)
    showHearAndIdentify(stop) {
      this.clearCue();
      this.stage.removeAll(true);
      this.locked = false;
      this.wrongCount = 0;

      const bgKey = WORLDS[stop.place].background;
      this.stage.add(this.add.image(W / 2, H / 2, bgKey).setDisplaySize(W, H));
      this.stage.add(this.add.rectangle(W / 2, H / 2, W, H, 0x0e2430, 0.14));
      this.drawStopDots(stop.stopIndex);

      // Big Painted Speaker Button
      const sp = drawSpeakerButton(this, 360, 160, () => this.playStopClue(stop), 100);
      this.stage.add([sp.btn, sp.zone]);

      // Animal silhouette behind leaves
      const silY = 420 - this.adapt.peekBoost;
      const sil = fitArtwork(this.add.image(360, silY, `animal_${stop.animal}`), 210, 225).setTint(0x0b1f18).setAlpha(0.88);
      const bushL = this.add.image(285, 485, 'prop_bush').setDisplaySize(220, 195);
      const bushR = this.add.image(435, 485, 'prop_bush').setDisplaySize(220, 195).setFlipX(true);
      this.stage.add([sil, bushL, bushR]);
      this.silhouette = sil;

      this.tweens.add({ targets: sil, y: silY - 16, duration: 760, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });

      // Grade 2 picture clue (footprint, feather, or food)
      if (this.grade === 2 && stop.clueArt) {
        const cg = this.add.graphics();
        cg.fillStyle(0xfff7dc, 0.94).fillCircle(560, 360, 58);
        cg.lineStyle(4, 0xf0932b, 1).strokeCircle(560, 360, 58);
        const clueImg = this.add.image(560, 360, stop.clueArt).setDisplaySize(82, 82);
        this.stage.add([cg, clueImg]);
      }

      // Grade 3 spoken riddle speech bubble
      if (this.grade === 3 && stop.riddle) {
        this.stage.add(createSpeechBubble(this, 360, 610, 560, 140, stop.riddle, 12));
      }

      // Play clue audio (plays twice if setting or adaptive easier mode)
      this.time.delayedCall(220, () => {
        this.playStopClue(stop);
        if ((this.cfg.playSoundTwice || this.adapt.playTwice) && this.grade !== 3) {
          this.time.delayedCall(1500, () => { if (!this.locked) this.playStopClue(stop); });
        }
      });

      // Choice cards (2 when easier, or 3/4/5 by grade)
      const n = stop.choices.length;
      const positions = n === 2
        ? [{ x: 225, y: 845 }, { x: 495, y: 845 }]
        : n === 3
          ? [{ x: 145, y: 845 }, { x: 360, y: 845 }, { x: 575, y: 845 }]
          : n === 4
            ? [{ x: 205, y: 780 }, { x: 515, y: 780 }, { x: 205, y: 980 }, { x: 515, y: 980 }]
            : [{ x: 145, y: 775 }, { x: 360, y: 775 }, { x: 575, y: 775 }, { x: 245, y: 985 }, { x: 475, y: 985 }];

      this.choiceCards = [];
      stop.choices.forEach((id, i) => {
        const p = positions[i];
        const card = drawPaperCard(this, p.x, p.y, 174, 178, 10);
        const pic = fitArtwork(this.add.image(p.x, p.y, `animal_${id}`), 142, 152).setDepth(12).setInteractive({ useHandCursor: true });
        pic.animalId = id;
        this.stage.add([card, pic]);
        this.choiceCards.push(pic);

        pic.on('pointerdown', () => {
          if (this.locked) return;
          this.clearCue();
          if (id === stop.animal) this.onIdentified(stop, pic);
          else this.onWrongIdentify(stop, pic);
        });
      });

      if (stop.stopIndex === 0) {
        const ans = this.choiceCards.find((c) => c.animalId === stop.animal);
        if (ans) this.cue = createGhostTap(this, ans.x, ans.y, 130);
      }
    }

    playStopClue(stop) {
      if (this.grade === 3 && stop.riddle) this.speakRiddle(stop.riddle);
      this.playVoice(stop.animal);
    }

    onWrongIdentify(stop, pic) {
      this.wrongCount += 1;
      this.totalMistakes += 1;
      sfx.nope();
      haptic('tap');
      this.tweens.add({ targets: pic, angle: { from: -8, to: 8 }, duration: 75, yoyo: true, repeat: 2, onComplete: () => { pic.angle = 0; } });
      const right = this.choiceCards.find((c) => c.animalId === stop.animal);
      if (this.wrongCount >= 2) {
        return this.onIdentified(stop, right || pic);
      }
      this.silhouette.y = Math.max(320, 420 - this.wrongCount * 35);
      if (right) this.glow = createGlowRing(this, right.x, right.y, 95, 8);
    }

    onIdentified(stop, pic) {
      this.locked = true;
      this.clearCue();
      try { window.speechSynthesis?.cancel(); } catch (e) {}

      // Reveal animal out of the leaves & say hello!
      this.silhouette.clearTint().setAlpha(1);
      this.tweens.killTweensOf(this.silhouette);
      this.tweens.add({ targets: this.silhouette, y: 340, scale: this.silhouette.scaleX * 1.15, duration: 350, ease: 'Back.easeOut' });
      this.playVoice(stop.animal);
      sfx.yay();
      haptic('success');

      const before = currentProgress().discovered.length;
      const next = discoverAnimal(currentProgress(), stop.animal);
      saveProgress(next);
      if (next.discovered.length > before) {
        if (!this.newAnimals.includes(stop.animal)) this.newAnimals.push(stop.animal);
        showScrapbookSparkle(this, next.discovered.length, ANIMAL_IDS.length);
      }

      this.time.delayedCall(1000, () => this.showMatchHabitat(stop));
    }

    // 3. MATCH HABITAT ON POP-UP STORYBOOK MAP (+ Grade 3: place food next to it!)
    showMatchHabitat(stop) {
      this.clearCue();
      this.stage.removeAll(true);
      this.locked = false;
      this.wrongCount = 0;
      this.phase = 'habitat';
      this.habitatRig = null;
      this.activeStop = stop;

      // Illustrated pop-up storybook habitat map (2 columns x 3 rows: Barn, Jungle, Pond, Desert, Ocean, Ice)
      if (this.textures.exists('habitat-storybook-map')) {
        this.stage.add(this.add.image(W / 2, H / 2, 'habitat-storybook-map').setDisplaySize(W, H));
      } else {
        this.stage.add(this.add.image(W / 2, H / 2, 'safari_map_background').setDisplaySize(W, H));
      }
      this.drawStopDots(stop.stopIndex);

      const hPositions = [
        { id: 'farm',   label: 'Barn',   x: 185, y: 235 },
        { id: 'jungle', label: 'Jungle', x: 535, y: 235 },
        { id: 'pond',   label: 'Pond',   x: 185, y: 500 },
        { id: 'desert', label: 'Desert', x: 535, y: 500 },
        { id: 'ocean',  label: 'Ocean',  x: 185, y: 770 },
        { id: 'polar',  label: 'Ice',    x: 535, y: 770 },
      ];
      this.habitatTargets = [];
      hPositions.forEach((p) => {
        const sign = this.textures.exists('ui-wood-sign')
          ? this.add.image(p.x, p.y + 88, 'ui-wood-sign').setDisplaySize(144, 42).setDepth(12)
          : this.add.graphics().setDepth(12);
        const lbl = this.add.text(p.x, p.y + 88, p.label, {
          fontFamily: DISPLAY_FONT, fontSize: '21px', fontStyle: 'bold', color: '#fff8df',
          stroke: '#3a2b1c', strokeThickness: 4,
        }).setOrigin(0.5).setDepth(13);
        const z = this.add.zone(p.x, p.y, 260, 230).setDepth(14);
        z.habId = p.id;
        this.stage.add([sign, lbl, z]);
        this.habitatTargets.push(z);
      });

      // Draggable discovered animal at the bottom
      const actor = fitArtwork(this.add.image(360, 1060, `animal_${stop.animal}`), 210, 220).setDepth(20).setInteractive({ useHandCursor: true });
      actor.homeX = 360;
      actor.homeY = 1060;
      actor.baseW = 210;
      actor.baseH = 220;
      this.input.setDraggable(actor);
      this.stage.add(actor);
      this.dragActor = actor;

      if (stop.stopIndex === 0) {
        const ans = this.habitatTargets.find((t) => t.habId === stop.habitat);
        if (ans) this.cue = createGhostDrag(this, actor.x, actor.y, ans.x, ans.y, 130);
      }
    }

    showFoodMatch(stop, placedX, placedY) {
      this.phase = 'food';
      this.locked = false;
      this.wrongCount = 0;

      // Keep animal nestled on its habitat; show 3 food choices below
      const xs = [155, 360, 565];
      this.foodItems = [];
      stop.foodChoices.forEach((foodArt, i) => {
        const item = createDraggableTile(this, xs[i], 938, 154, 162, foodArt, '', 20);
        item.foodKey = foodArt;
        this.stage.add([item.shadow, item]);
        this.foodItems.push(item);
      });

      this.foodDropTarget = { x: placedX, y: placedY };
      this.glow = createGlowRing(this, placedX, placedY, 95, 25);
      const ans = this.foodItems.find((f) => f.foodKey === stop.foodArt);
      if (ans) this.cue = createGhostDrag(this, ans.x, ans.y, placedX, placedY, 130);
    }

    onDragStart(obj) {
      if (this.locked) return;
      this.clearCue();
      if (this.phase === 'habitat') this.zoneGlows = glowDropZones(this, this.habitatTargets);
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
      const stop = this.activeStop;
      const hitRadius = 155 + this.adapt.dropRadiusBonus + this.wrongCount * 35;

      if (this.phase === 'habitat') {
        let nearest = null;
        let bestD = hitRadius;
        for (const t of this.habitatTargets) {
          const d = dist(obj, t);
          if (d < bestD) { bestD = d; nearest = t; }
        }
        if (!nearest) return this.snapBack(obj);
        if (nearest.habId === stop.habitat) {
          this.locked = true;
          this.clearCue();
          obj.disableInteractive();
          obj.setPosition(nearest.x, nearest.y - 14).setDisplaySize(148, 154);
          this.habitatRig = attachCharacterRig(this, obj, 115);
          if (this.habitatRig) this.habitatRig.happy();
          this.playVoice(stop.animal);
          sfx.pop();
          sfx.yay();
          haptic('success');

          if (this.grade === 3) {
            this.time.delayedCall(550, () => this.showFoodMatch(stop, nearest.x, nearest.y));
          } else {
            this.tweens.add({ targets: obj, y: obj.y - 25, duration: 150, yoyo: true, repeat: 2 });
            this.time.delayedCall(850, () => this.driveToStop(this.stopIndex + 1));
          }
          return;
        }
        this.wrongCount += 1;
        this.totalMistakes += 1;
        sfx.nope();
        haptic('tap');
        this.snapBack(obj);
        const right = this.habitatTargets.find((t) => t.habId === stop.habitat);
        if (this.wrongCount >= 2 && right) {
          this.locked = true;
          this.clearCue();
          obj.disableInteractive();
          obj.setPosition(right.x, right.y - 10).setDisplaySize(135, 140);
          this.playVoice(stop.animal);
          if (this.grade === 3) this.time.delayedCall(550, () => this.showFoodMatch(stop, right.x, right.y));
          else this.time.delayedCall(850, () => this.driveToStop(this.stopIndex + 1));
          return;
        }
        if (right) {
          this.glow = createGlowRing(this, right.x, right.y, 105, 8);
          this.cue = createGhostDrag(this, obj.homeX, obj.homeY, right.x, right.y, 130);
        }
        return;
      }

      if (this.phase === 'food') {
        const d = dist(obj, this.foodDropTarget);
        if (d > hitRadius) return this.snapBack(obj);
        if (obj.foodKey === stop.foodArt) {
          this.locked = true;
          this.clearCue();
          obj.disableInteractive();
          obj.setPosition(this.foodDropTarget.x + 42, this.foodDropTarget.y + 24).setDisplaySize(78, 78);
          this.playVoice(stop.animal);
          sfx.yay();
          haptic('success');
          this.time.delayedCall(850, () => this.driveToStop(this.stopIndex + 1));
          return;
        }
        this.wrongCount += 1;
        this.totalMistakes += 1;
        sfx.nope();
        haptic('tap');
        this.snapBack(obj);
        if (this.habitatRig) this.habitatRig.encourage();
        const right = this.foodItems.find((f) => f.foodKey === stop.foodArt);
        if (this.wrongCount >= 2 && right) {
          this.locked = true;
          this.clearCue();
          right.disableInteractive();
          right.setPosition(this.foodDropTarget.x + 42, this.foodDropTarget.y + 24).setDisplaySize(78, 78);
          this.playVoice(stop.animal);
          this.time.delayedCall(850, () => this.driveToStop(this.stopIndex + 1));
          return;
        }
        if (right) {
          this.glow = createGlowRing(this, right.homeX, right.homeY, 85, 8);
          this.cue = createGhostDrag(this, right.homeX, right.homeY, this.foodDropTarget.x, this.foodDropTarget.y, 130);
        }
      }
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

    // 4. SAFARI COMPLETE!
    async showSafariComplete() {
      this.clearCue();
      this.stage.removeAll(true);
      try { window.speechSynthesis?.cancel(); } catch (e) {}
      haptic('success');

      // Award a star per world for completing the full safari
      let p = currentProgress();
      p = completeLevel(p, 'farm-apple');
      p = completeLevel(p, 'jungle-banana');
      p = completeLevel(p, 'pond-duck');
      if (this.cfg.adaptiveDifficulty !== false) p = recordRoundResult(p, this.totalMistakes);
      await saveProgress(p);
      launchConfetti(this, 360, 420, 32, 160, 'jungle');
      flyStarsToBar(this, 3, (i) => sfx.chime(i));

      this.stage.add(this.add.image(W / 2, H / 2, 'safari_map_background').setDisplaySize(W, H));
      this.stage.add(this.add.rectangle(W / 2, H / 2, W, H, 0x1a140d, 0.65).setInteractive());

      this.stage.add(drawPaperCard(this, 360, 640, 628, 860, 151));

      this.stage.add(this.add.text(360, 295, 'Safari Complete!', {
        fontFamily: DISPLAY_FONT, fontSize: '48px', fontStyle: 'bold', color: '#356c4b',
      }).setOrigin(0.5).setDepth(152));
      this.stage.add(this.add.text(360, 375, '★ ★ ★', { fontFamily: DISPLAY_FONT, fontSize: '66px', color: '#f3b724' }).setOrigin(0.5).setDepth(152));

      // Show the animals met on this safari (centered for 3, 5, or 7 stops)
      const nStops = this.stops.length;
      const stepX = nStops >= 7 ? 84 : 115;
      const startX = 360 - ((nStops - 1) * stepX) / 2;
      const picSize = nStops >= 7 ? 82 : 108;
      this.stops.forEach((s, i) => {
        this.stage.add(fitArtwork(this.add.image(startX + i * stepX, 540, `animal_${s.animal}`), picSize, picSize + 10).setDepth(152));
      });

      const foundCount = currentProgress().discovered.length;
      this.stage.add(this.add.text(360, 680, `Scrapbook: ${foundCount} / ${Object.keys(ANIMALS).length}`, {
        fontFamily: DISPLAY_FONT, fontSize: '28px', fontStyle: 'bold', color: '#4d6548',
      }).setOrigin(0.5).setDepth(152));

      drawPaintedButton(this, 360, 810, 410, 96, 'SCRAPBOOK', 'blue', () => {
        transitionToScene(this, 'Menu', { screen: 'scrapbook', returnTo: 'map', config: this.cfg }, 'pond');
      }, 30, 154);
      drawPaintedButton(this, 360, 940, 410, 96, 'SAFARI MAP', 'green', () => {
        transitionToScene(this, 'Menu', { screen: 'map', config: this.cfg }, 'farm');
      }, 30, 154);
    }
  };
}
