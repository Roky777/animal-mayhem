import { fitArtwork } from './uiHelpers.js';
import { installSceneCare, showRoundRule, continueAdventure } from './roundSupport.js';
/** Safari mini-adventures across Farm, Jungle and Pond Park: no tutorial text, pure visual play. */
import { getLevel, WORLDS, ANIMALS } from '../logic/adventures.js';
import { completeLevel, attemptCount, retryAssist, retryGoal, discoverAnimal } from '../logic/progress.js';
import { currentProgress, saveProgress } from '../progressStore.js';
import { sfx } from '../audio/sfx.js';
import { drawHomeButton, createGlowRing, createGhostTap, createGhostDrag, preloadUiArt, addAtmosphere, drawPaperCard, drawPaintedButton, DISPLAY_FONT } from './uiHelpers.js';

const PROP_ASSETS = {
  apple: 'apple', banana: 'prop_banana', carrot: 'prop_carrot', sponge: 'prop_sponge',
  pond: 'prop_pond', bubbles: 'prop_bubbles', vine: 'prop_vine', seashell: 'prop_seashell',
};
const W = 720;
const H = 1280;
const haptic = (name = 'tap') => { try { window.lib?.haptics?.play(name); } catch (e) {} };
const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

export function createAdventureScene(Phaser) {
  return class AdventureScene extends Phaser.Scene {
    constructor() { super('Adventure'); }

    init(data) {
      this.config = data.config || window.gameConfig;
      this.tourQueue = data.tourQueue || null;
      const baseLevel = getLevel(data.levelId);
      const saved = currentProgress();
      this.grade = saved.grade || 1;
      this.attemptNo = attemptCount(saved, baseLevel.id);
      this.assisted = retryAssist(saved, baseLevel.id);
      this.level = {
        ...baseLevel,
        animals: [...baseLevel.animals],
        goal: baseLevel.goal ? retryGoal(baseLevel.goal, saved, baseLevel.id) : 0,
      };
      this.worldTexture = `adventure-bg-${this.level.world}`;
      this.propTexture = `task-prop-${this.level.id}`;
      this.progressCount = 0;
      this.misses = 0;
      const gradePad = this.grade === 1 ? 45 : this.grade === 3 ? -15 : 0;
      this.dropRadius = (this.assisted ? 235 : 185) + gradePad;
      this.completed = false;
      this.isDragging = false;
      this.activeCue = null;
      this.glowRing = null;
    }

    preload() {
      const image = (key, id) => { const a = window.lib?.getAsset?.(id); if (a?.url && !this.textures.exists(key)) this.load.image(key, a.url); };
      const audio = (key, id) => { const a = window.lib?.getAsset?.(id); if (a?.url && !this.cache.audio.exists(key)) this.load.audio(key, a.url); };
      const world = WORLDS[this.level.world];
      image(this.worldTexture, world.background);
      image('ghost-hand', 'ghost_hand');
      image('bush-prop', 'prop_bush');
      preloadUiArt(this);
      for (const id of this.level.animals) {
        const animal = ANIMALS[id];
        image(`actor-${id}`, animal.art);
        audio(`voice-${id}`, animal.sound);
      }
      if (this.level.prop) image(this.propTexture, PROP_ASSETS[this.level.prop]);
      if (this.level.activity === 'wash') image('mud-prop', 'prop_mud_puddle');
      audio('world-music', world.music);
    }

    create() {
      this.continuing = false;
      installSceneCare(this);
      const world = WORLDS[this.level.world];
      this.add.image(W / 2, H / 2, this.worldTexture).setDisplaySize(W, H).setDepth(-10);
      this.add.rectangle(W / 2, H / 2, W, H, 0x1a140d, 0.06).setDepth(-9);
      addAtmosphere(this);
      this.worldMusic = this.sound.add('world-music', { loop: true, volume: this.config.musicVolume ?? 0.72 });
      this.input.once('pointerdown', () => this.startMusic());

      this.createHud(world);
      this.createActors();
      this.createActivity();

      this.input.addPointer(2);
      this.input.on('dragstart', (pointer, obj) => this.onDragStart(obj));
      this.input.on('drag', (pointer, obj, x, y) => { obj.x = x; obj.y = y; });
      this.input.on('dragend', (pointer, obj) => this.onDragEnd(obj));
    }

    createHud(world) {
      if (this.textures.exists('ui-btn-green')) {
        this.add.image(360, 74, 'ui-btn-green').setDisplaySize(460, 118).setDepth(100);
      }
      this.add.text(360, 56, this.level.title, {
        fontFamily: DISPLAY_FONT, fontSize: '34px', fontStyle: 'bold',
        color: '#fff7dc', stroke: '#3a2b1c', strokeThickness: 5,
      }).setOrigin(0.5).setDepth(101);

      this.progressDots = [];
      const total = this.level.goal;
      const startX = 360 - ((total - 1) * 34) / 2;
      for (let i = 0; i < total; i++) {
        this.add.circle(startX + i * 34, 110, 11, 0xd8e3d3, 0.55).setStrokeStyle(2, 0xffffff, 0.9).setDepth(101);
        this.progressDots.push(this.add.circle(startX + i * 34, 110, 9, 0xffe46b, 0).setDepth(102));
      }

      drawHomeButton(this, () => this.scene.start('Menu', { screen: 'map', config: this.config }), 120);
      this.worldTint = world.color;
    }

    createActors() {
      this.actors = {};
      const positions = [{ x: 140, y: 740 }, { x: 360, y: 800 }, { x: 580, y: 740 }];
      this.level.animals.forEach((id, i) => {
        const pos = positions[i % positions.length];
        const image = fitArtwork(this.add.image(pos.x, pos.y, `actor-${id}`), 205, 220).setDepth(15 + i)
          .setInteractive({ useHandCursor: true });
        image.homeX = pos.x;
        image.homeY = pos.y;
        image.animalId = id;
        image.displayW = 205;
        image.displayH = 220;
        image.on('pointerdown', () => { if (!this.isDragging) this.tapAnimal(id); });
        this.actors[id] = image;
      });
    }

    createActivity() {
      const a = this.level.activity;
      if (a === 'feed' || a === 'wash') {
        if (a === 'wash') {
          this.mud = this.add.image(145, 785, 'mud-prop').setDisplaySize(148, 78).setAlpha(0.84).setDepth(28);
        }
        this.spawnDraggableItem();
      } else if (a === 'pond') {
        this.pond = this.add.image(360, 1030, this.propTexture).setDisplaySize(370, 195).setDepth(4);
        const duck = this.actors.duck;
        duck.setInteractive({ useHandCursor: true, draggable: true });
        this.input.setDraggable(duck);
      } else if (a === 'splash') {
        this.splashProp = this.add.image(360, 495, this.propTexture)
          .setDisplaySize(155, 138).setDepth(12).setInteractive({ useHandCursor: true });
        this.splashProp.on('pointerdown', () => this.splashParty());
      } else if (a === 'bubbles') {
        this.bubble = this.add.image(360, 505, this.propTexture)
          .setDisplaySize(155, 155).setDepth(20).setInteractive({ useHandCursor: true });
        this.bubble.baseScaleX = this.bubble.scaleX;
        this.bubble.baseScaleY = this.bubble.scaleY;
        this.bubble.on('pointerdown', () => this.popBubble());
      } else if (a === 'peek') {
        this.setupPeekActivity();
      }
      this.primeCue();
    }

    setupPeekActivity() {
      this.bushes = [];
      const spots = [{ x: 155, y: 660 }, { x: 565, y: 660 }, { x: 360, y: 950 }];
      this.level.animals.forEach((id, i) => {
        const actor = this.actors[id];
        const spot = spots[i % spots.length];
        actor.setPosition(spot.x + 28, spot.y - 36).setDepth(12);
        actor.homeX = spot.x + 28;
        actor.homeY = spot.y - 36;
        // Gentle peeking animation
        this.tweens.add({
          targets: actor, x: spot.x + 48, y: spot.y - 54,
          duration: this.grade === 3 ? 650 : 950, yoyo: true, repeat: -1, ease: 'Sine.easeInOut',
        });

        const bush = this.add.image(spot.x, spot.y, 'bush-prop')
          .setDisplaySize(230, 210).setDepth(22).setInteractive({ useHandCursor: true });
        bush.on('pointerdown', () => this.revealBush(bush, actor, id));
        this.bushes.push({ bush, actor, id });
      });
    }

    revealBush(bush, actor, id) {
      if (this.completed) return;
      this.clearCue();
      this.discover(id);
      this.playCall(id);
      haptic('tap');
      this.tweens.add({ targets: bush, angle: { from: -10, to: 10 }, duration: 75, yoyo: true, repeat: 2, onComplete: () => { bush.angle = 0; } });
      this.tweens.add({ targets: actor, y: actor.homeY - 68, duration: 190, yoyo: true, ease: 'Back.easeOut' });
      this.sparkle(actor.x, actor.y - 80);
      this.advance(1);
    }

    clearCue() {
      if (this.activeCue) { this.activeCue.stop(); this.activeCue = null; }
      if (this.glowRing) { this.glowRing.destroy(); this.glowRing = null; }
    }

    primeCue() {
      this.clearCue();
      const a = this.level.activity;
      if (a === 'feed') {
        const t = this.actors[this.level.animals[0]];
        this.glowRing = createGlowRing(this, t.x, t.y, 110, 10);
        this.activeCue = createGhostDrag(this, this.item.x, this.item.y, t.x, t.y, 130);
      } else if (a === 'wash') {
        const t = this.actors.pig;
        this.glowRing = createGlowRing(this, t.x, t.y, 110, 10);
        this.activeCue = createGhostDrag(this, this.item.x, this.item.y, t.x, t.y, 130);
      } else if (a === 'pond') {
        this.glowRing = createGlowRing(this, this.pond.x, this.pond.y, 125, 3);
        this.activeCue = createGhostDrag(this, this.actors.duck.x, this.actors.duck.y, this.pond.x, this.pond.y, 130);
      } else if (a === 'splash') {
        this.glowRing = createGlowRing(this, this.splashProp.x, this.splashProp.y, 90, 10);
        this.activeCue = createGhostTap(this, this.splashProp.x, this.splashProp.y, 130);
      } else if (a === 'bubbles') {
        this.glowRing = createGlowRing(this, this.bubble.x, this.bubble.y, 95, 10);
        this.activeCue = createGhostTap(this, this.bubble.x, this.bubble.y, 130);
      } else if (a === 'peek' && this.bushes && this.bushes[0]) {
        const b = this.bushes[0].bush;
        this.glowRing = createGlowRing(this, b.x, b.y, 115, 18);
        this.activeCue = createGhostTap(this, b.x, b.y, 130);
      }
    }

    spawnDraggableItem() {
      const start = { x: 360, y: 1050 };
      this.item = this.add.image(start.x, start.y, this.propTexture)
        .setDisplaySize(118, 118).setDepth(35).setInteractive({ useHandCursor: true });
      this.input.setDraggable(this.item);
      this.item.homeX = start.x;
      this.item.homeY = start.y;
      this.item.homeScaleX = this.item.scaleX;
      this.item.homeScaleY = this.item.scaleY;
    }

    setSoundVolume(value) { this.config.soundVolume = value; }
    setMusicVolume(value) { this.config.musicVolume = value; if (this.worldMusic) this.worldMusic.setVolume(value); }

    startMusic() {
      try { if (this.sound.context?.state === 'suspended') this.sound.context.resume(); if (!this.worldMusic.isPlaying) this.worldMusic.play(); } catch (e) {}
    }

    playCall(id) {
      const key = `voice-${id}`;
      if (this.cache.audio.exists(key)) this.sound.play(key, { volume: (this.config.soundVolume ?? 0.8) * 0.85 });
    }

    discover(id) {
      const before = currentProgress().discovered.length;
      const next = discoverAnimal(currentProgress(), id);
      saveProgress(next);
      if (next.discovered.length > before) {
        const actor = this.actors[id];
        if (actor) this.sparkle(actor.x, actor.y - 110);
      }
    }

    tapAnimal(id) {
      const sprite = this.actors[id];
      if (!sprite) return;
      this.discover(id);
      this.playCall(id);
      haptic('tap');
      this.tweens.add({
        targets: sprite, scaleY: sprite.scaleY * 0.86, scaleX: sprite.scaleX * 1.09,
        duration: 100, yoyo: true, repeat: 1,
        onComplete: () => sprite.setDisplaySize(sprite.displayW, sprite.displayH),
      });
      if (this.level.activity === 'splash' && id === 'elephant') this.splashParty();
    }

    onDragStart(obj) {
      this.isDragging = true;
      this.clearCue();
      obj.setDepth(60);
      if (obj !== this.actors.duck) {
        this.tweens.add({ targets: obj, scaleX: obj.homeScaleX * 1.18, scaleY: obj.homeScaleY * 1.18, duration: 120 });
      }
      haptic('tick');
      sfx.pick();
    }

    onDragEnd(obj) {
      this.isDragging = false;
      if (obj === this.actors.duck) {
        if (distance(obj, this.pond) < this.dropRadius + 55) {
          this.discover('duck');
          this.playCall('duck');
          this.splashAt(this.pond.x, this.pond.y);
          this.advance(1);
        } else {
          this.registerMiss(obj, this.pond);
        }
        this.tweens.add({ targets: obj, x: obj.homeX, y: obj.homeY, duration: 320, ease: 'Back.easeOut', onComplete: () => obj.setDepth(15) });
        return;
      }

      const targetId = this.level.activity === 'wash' ? 'pig' : this.level.animals[0];
      const target = this.actors[targetId];
      if (target && distance(obj, target) < this.dropRadius) {
        this.discover(targetId);
        this.playCall(targetId);
        if (this.level.activity === 'wash' && this.mud) {
          this.tweens.add({ targets: this.mud, alpha: Math.max(0.08, this.mud.alpha - 0.22), duration: 260 });
        }
        this.bounce(target);
        this.sparkle(target.x, target.y - 90);
        this.advance(1);
      } else {
        this.registerMiss(obj, target);
      }
      this.tweens.add({
        targets: obj, x: obj.homeX, y: obj.homeY, scaleX: obj.homeScaleX, scaleY: obj.homeScaleY,
        duration: 350, ease: 'Back.easeOut', onComplete: () => obj.setDepth(35),
      });
    }

    registerMiss(obj, target) {
      this.misses += 1;
      this.dropRadius = Math.max(this.dropRadius, 240);
      if (target) {
        this.sparkle(target.x, target.y - 90);
        this.glowRing = createGlowRing(this, target.x, target.y, 115, 10);
        this.activeCue = createGhostDrag(this, obj.homeX, obj.homeY, target.x, target.y, 130);
      }
      haptic('tap');
    }

    bounce(sprite) {
      if (!sprite) return;
      this.tweens.add({
        targets: sprite, y: sprite.homeY - 55, duration: 170, yoyo: true,
        ease: 'Sine.easeOut', onComplete: () => { sprite.y = sprite.homeY; },
      });
    }

    splashParty() {
      if (this.level.activity !== 'splash' || this.completed) return;
      this.clearCue();
      this.discover('elephant');
      this.playCall('elephant');
      haptic('tap');
      this.splashAt(this.actors.elephant.x + 45, this.actors.elephant.y - 90);
      this.level.animals.filter((id) => id !== 'elephant').forEach((id) => {
        this.discover(id);
        this.bounce(this.actors[id]);
      });
      this.advance(1);
    }

    splashAt(x, y) {
      const splash = this.add.image(x, y, this.propTexture).setDisplaySize(125, 125).setDepth(50);
      const sx = splash.scaleX;
      const sy = splash.scaleY;
      this.tweens.add({ targets: splash, y: y - 95, scaleX: sx * 1.5, scaleY: sy * 1.5, alpha: 0, duration: 620, onComplete: () => splash.destroy() });
      sfx.plop();
    }

    popBubble() {
      if (this.completed) return;
      this.clearCue();
      const x = this.bubble.x;
      const y = this.bubble.y;
      this.discover('frog');
      this.playCall('frog');
      this.tweens.add({
        targets: this.bubble, scaleX: this.bubble.baseScaleX * 1.5, scaleY: this.bubble.baseScaleY * 1.5, alpha: 0, duration: 150,
        onComplete: () => {
          this.sparkle(x, y);
          this.advance(1);
          this.bubble.setPosition(Phaser.Math.Between(120, 600), Phaser.Math.Between(380, 680))
            .setScale(this.bubble.baseScaleX, this.bubble.baseScaleY).setAlpha(1);
        },
      });
      sfx.plop();
      haptic('tap');
    }

    sparkle(x, y) {
      for (let i = 0; i < 3; i++) {
        const star = this.add.text(x + Phaser.Math.Between(-28, 28), y, '✦', { fontSize: '36px', color: '#fff18a' }).setOrigin(0.5).setDepth(100);
        this.tweens.add({ targets: star, y: y - 80 - i * 10, alpha: 0, scale: 1.5, duration: 680, delay: i * 70, onComplete: () => star.destroy() });
      }
    }

    advance(n) {
      if (this.completed) return;
      this.progressCount = Math.min(this.level.goal, this.progressCount + n);
      this.progressDots.slice(0, this.progressCount).forEach((dot) => {
        dot.setAlpha(1);
        this.tweens.add({ targets: dot, scale: 1.65, duration: 180, yoyo: true });
      });
      sfx.yay();
      if (this.progressCount >= this.level.goal) this.finishLevel();
    }

    async finishLevel() {
      if (this.completed) return;
      this.completed = true;
      this.clearCue();
      haptic('success');
      let updated = completeLevel(currentProgress(), this.level.id);
      for (const id of this.level.animals) updated = discoverAnimal(updated, id);
      await saveProgress(updated);
      this.time.delayedCall(450, () => this.showFinishCard());
    }

    showFinishCard() {
      this.add.rectangle(360, 640, 720, 1280, 0x0b2532, 0.72).setDepth(150).setInteractive();
      const card = this.add.graphics().setDepth(151);
      card.fillStyle(0xfff0c7, 1).fillRoundedRect(60, 355, 600, 560, 48);
      card.lineStyle(8, 0xffffff, 1).strokeRoundedRect(60, 355, 600, 560, 48);
      this.add.text(360, 435, '★', { fontFamily: 'Trebuchet MS, Arial', fontSize: '82px', color: '#f3b724' }).setOrigin(0.5).setDepth(152);
      const sample = this.level.animals[0];
      fitArtwork(this.add.image(360, 600, `actor-${sample}`), 195, 210).setDepth(152);
      const nextLabel = this.tourQueue && this.tourQueue.length > 0 ? 'KEEP PLAYING' : 'KEEP PLAYING';
      this.cardButton(360, 815, 410, 96, nextLabel, 0x46a76c, () => {
        continueAdventure(this);
      }, 30);
      this.tweens.add({ targets: card, scale: 1.02, duration: 250, yoyo: true });
      haptic('success');
    }

    cardButton(x, y, w, h, text, color, fn, size = 28) {
      this.add.graphics().setDepth(153).fillStyle(color, 1).fillRoundedRect(x - w / 2, y - h / 2, w, h, 28).lineStyle(4, 0xffffff, 0.9).strokeRoundedRect(x - w / 2, y - h / 2, w, h, 28);
      this.add.text(x, y, text, { fontFamily: 'Arial', fontSize: `${size}px`, fontStyle: 'bold', color: '#ffffff' }).setOrigin(0.5).setDepth(154);
      this.add.zone(x, y, w, h).setDepth(155).setInteractive({ useHandCursor: true }).on('pointerdown', fn);
    }
  };
}
