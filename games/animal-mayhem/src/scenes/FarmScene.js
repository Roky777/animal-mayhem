import { fitArtwork } from './uiHelpers.js';
import { installSceneCare, showRoundRule, continueAdventure } from './roundSupport.js';
/**
 * FarmScene — prototype of the Happy Farm world.
 * Mechanic: tap the apple tree to shake an apple loose, drag apples to the
 * animals to feed them. Each animal reacts (chomp / love / burp when full),
 * and tapping an animal makes it call out and hop.
 * Edit mode: drag the tree and animals to reposition them (saved to gameConfig.farm).
 */
import { createAnimal, feed, findDropTarget, createTree, shakeTree, growTree, clampDt } from '../logic/feeding.js';
import { makeAnimal } from './animals.js';
import { sfx } from '../audio/sfx.js';
import { completeLevel, attemptCount, retryAssist, retryGoal, discoverAnimal } from '../logic/progress.js';
import { currentProgress, saveProgress } from '../progressStore.js';
import { drawHomeButton, createGlowRing, createGhostTap, createGhostDrag, preloadUiArt, addAtmosphere, drawPaperCard, drawPaintedButton, addContactShadow, DISPLAY_FONT } from './uiHelpers.js';

const W = 720;
const H = 1280;
const GROUND_Y = 760;
const haptic = (p) => { try { window.lib && window.lib.haptics && window.lib.haptics.play(p); } catch (e) { /* ignore */ } };

export function createFarmScene(Phaser) {
  return class FarmScene extends Phaser.Scene {
    constructor() { super('Farm'); }

    preload() {
      const get = (id) => window.lib && window.lib.getAsset ? window.lib.getAsset(id) : null;
      const loadImage = (key, id) => { const a = get(id); if (a && a.url) this.load.image(key, a.url); };
      const loadAudio = (key, id) => { const a = get(id); if (a && a.url) this.load.audio(key, a.url); };
      loadImage('farm-bg', 'farm_background');
      loadImage('apple-tree', 'apple_tree');
      loadImage('apple-art', 'apple');
      loadImage('animal-cow', 'animal_cow');
      loadImage('animal-horse', 'animal_horse');
      loadImage('animal-pig', 'animal_pig');
      loadImage('ghost-hand', 'ghost_hand');
      preloadUiArt(this);
      loadAudio('voice-cow', 'sound_cow_moo');
      loadAudio('voice-horse', 'sound_horse_neigh');
      loadAudio('voice-pig', 'sound_pig_oink');
      loadAudio('farm-music', 'farm_music');
    }

    init(data) {
      this.mode = data.mode || 'play';
      this.cfg = data.config;
      this.levelId = data.levelId || 'farm-apple';
      this.tourQueue = data.tourQueue || null;
      this.progressCount = 0;
      this.levelComplete = false;
      this.attemptNo = attemptCount(currentProgress(), this.levelId);
      this.assisted = retryAssist(currentProgress(), this.levelId);
      this.misses = 0;
      this.levelGoal = retryGoal(3, currentProgress(), this.levelId);
    }

    create() {
      this.continuing = false;
      installSceneCare(this);
      const farm = this.cfg.farm;
      this.drawBackdrop();

      // tree
      this.treeState = createTree(farm.treeApples);
      this.buildTree(farm.tree.x, farm.tree.y);

      // animals
      this.animals = ['cow', 'horse', 'pig'].map((id) => {
        const p = farm[id];
        addContactShadow(this, p.x, p.y + 94, 180, 6);
        const puppet = makeAnimal(this, id, p.x, p.y, p.x < W / 2 ? 1 : -1);
        puppet.state = createAnimal(id, 0, 0);
        this.startIdle(puppet);
        return puppet;
      });
      this.animals.sort((a, b) => a.root.y - b.root.y).forEach((a, i) => a.root.setDepth(10 + i));

      this.apples = [];
      this.input.addPointer(2);

      if (this.mode === 'edit') this.setupEdit();
      else { this.createLevelHud(); this.setupPlay(); }
    }

    createLevelHud() {
      if (this.textures.exists('ui-btn-green')) {
        this.add.image(360, 66, 'ui-btn-green').setDisplaySize(460, 102).setDepth(100);
      }
      this.add.text(360, 46, 'Apple Party', { fontFamily: DISPLAY_FONT, fontSize: '34px', fontStyle: 'bold', color: '#fff4d6', stroke: '#3a2b1c', strokeThickness: 5 }).setOrigin(0.5).setDepth(101);
      this.levelCountLabel = this.add.text(360, 90, `0 / ${this.levelGoal}`, { fontFamily: DISPLAY_FONT, fontSize: '24px', fontStyle: 'bold', color: '#ffe46b', stroke: '#3a2b1c', strokeThickness: 4 }).setOrigin(0.5).setDepth(101);
      drawHomeButton(this, () => this.scene.start('Menu', { screen: 'map', config: this.cfg }), 120);
      this.treeGlow = createGlowRing(this, this.tree.x, this.tree.y - 120, 140, 4);
      this.treeHand = createGhostTap(this, this.tree.x, this.tree.y - 110, 130);
    }

    // ---------- generated farm illustration ----------
    drawBackdrop() {
      // One illustrated, full-bleed farm scene replaces all prototype scenery shapes.
      this.add.image(W / 2, H / 2, 'farm-bg').setDisplaySize(W, H).setDepth(-20);
      addAtmosphere(this);
      this.clouds = [];
    }

    buildTree(x, y) {
      const tree = this.add.container(x, y).setDepth(5);
      // Trunk and crown are one generated illustration; the whole tree gives a soft shake.
      const art = this.add.image(0, 300, 'apple-tree').setDisplaySize(420, 558).setOrigin(0.5, 1);
      tree.add(art);
      tree.setSize(460, 560);
      this.tree = tree;
      this.canopy = tree;
      this.hangingApples = [];
      this.applySpots = [[-100, -215], [-35, -250], [45, -225], [105, -175], [-115, -145], [-35, -135], [55, -115], [110, -110]];
      this.refreshHangingApples();
    }

    refreshHangingApples() {
      this.hangingApples.forEach((a) => a.destroy());
      this.hangingApples = [];
      for (let i = 0; i < this.treeState.apples; i++) {
        const [ax, ay] = this.applySpots[i % this.applySpots.length];
        const a = this.drawApple(ax, ay, 0.8);
        this.canopy.add(a);
        this.hangingApples.push(a);
      }
    }

    drawApple(x, y, scale = 1) {
      return this.add.image(x, y, 'apple-art').setDisplaySize(66 * scale, 72 * scale);
    }

    // ---------- play ----------
    setupPlay() {
      const treeHit = new Phaser.Geom.Rectangle(-230, -260, 460, 560);
      this.tree.setInteractive(treeHit, Phaser.Geom.Rectangle.Contains);
      this.tree.on('pointerdown', () => this.onTreeTap());
      this.farmMusic = this.sound.add('farm-music', { loop: true, volume: this.cfg.musicVolume ?? 0.72 });
      this.input.once('pointerdown', () => this.startFarmMusic());

      this.animals.forEach((a) => {
        a.root.setInteractive();
        a.root.on('pointerdown', () => { if (!this.dragging) this.onAnimalTap(a); });
      });

      this.input.on('dragstart', (p, obj) => {
        this.dragging = obj;
        if (this.dragHand) { this.dragHand.stop(); this.dragHand = null; }
        this.tweens.killTweensOf(obj);
        obj.setDepth(100);
        this.tweens.add({ targets: obj, scale: 1.25, duration: 120 });
        sfx.pick();
        haptic('tick');
      });
      this.input.on('drag', (p, obj, dx, dy) => {
        obj.x = dx; obj.y = dy;
        this.updateHungryLook(obj);
      });
      this.input.on('dragend', (p, obj) => {
        this.dragging = null;
        this.onAppleDrop(obj);
      });
    }

    onTreeTap() {
      if (this.levelComplete) return;
      if (this.treeHand) { this.treeHand.stop(); this.treeHand = null; }
      if (this.treeGlow) { this.treeGlow.destroy(); this.treeGlow = null; }
      sfx.unlock();
      sfx.rustle();
      this.tweens.killTweensOf(this.canopy);
      this.canopy.angle = 0;
      this.tweens.add({ targets: this.canopy, angle: { from: -6, to: 6 }, duration: 70, yoyo: true, repeat: 2, onComplete: () => { this.canopy.angle = 0; } });
      const n = shakeTree(this.treeState, this.apples.length, 6);
      if (!n) return;
      const spot = this.hangingApples[this.hangingApples.length - 1];
      const sx = this.tree.x + (spot ? spot.x : 0);
      const sy = this.tree.y + (spot ? spot.y : 0);
      this.refreshHangingApples();
      this.spawnApple(sx, sy);
    }

    spawnApple(x, y) {
      const apple = this.drawApple(0, 0, 1);
      const c = this.add.container(x, y, [apple]).setDepth(50);
      c.setSize(96, 96);
      c.setInteractive({ draggable: true });
      this.input.setDraggable(c);
      this.apples.push(c);
      this.dropToGround(c, Phaser.Math.Between(790, 830));
    }

    dropToGround(c, groundY) {
      const targetY = Math.max(groundY, GROUND_Y + 40);
      this.tweens.add({
        targets: c, y: targetY, scale: 1, duration: 420 + (targetY - c.y) * 0.3, ease: 'Bounce.easeOut',
        onComplete: () => {
          sfx.plop(); haptic('tap'); c.setDepth(60 + c.y / 1000);
          if (this.progressCount === 0 && !this.dragHand && !this.dragging && this.animals[0]) {
            const m = this.animals[0].mouthWorld();
            this.dragHand = createGhostDrag(this, c.x, c.y, m.x, m.y, 130);
          }
        },
      });
    }

    updateHungryLook(apple) {
      const targets = this.animals.map((a) => ({ puppet: a, ...a.mouthWorld() }));
      const t = findDropTarget(apple.x, apple.y, targets, 220);
      this.animals.forEach((a) => {
        const want = t && t.puppet === a;
        if (want !== !!a.wanting) {
          a.wanting = want;
          this.tweens.add({ targets: a.mouth, scaleY: want ? 1.2 : 0.03, duration: 120 });
          this.tweens.add({ targets: a.head, scale: want ? 1.1 : 1, duration: 150 });
        }
      });
    }

    onAppleDrop(apple) {
      const targets = this.animals.map((a) => ({ puppet: a, ...a.mouthWorld() }));
      const targetRadius = this.assisted || this.misses > 0 ? 205 : 130;
      const t = findDropTarget(apple.x, apple.y, targets, targetRadius);
      this.animals.forEach((a) => {
        if (a.wanting) {
          a.wanting = false;
          this.tweens.add({ targets: a.head, scale: 1, duration: 150 });
          if (!t || t.puppet !== a) this.tweens.add({ targets: a.mouth, scaleY: 0.03, duration: 120 });
        }
      });
      if (!t) {
        this.misses += 1;
        const nearest = targets.reduce((best, item) => {
          const d = Phaser.Math.Distance.Between(apple.x, apple.y, item.x, item.y);
          return !best || d < best.d ? { d, item } : best;
        }, null);
        if (nearest) {
          this.tweens.add({ targets: nearest.item.puppet.root, y: nearest.item.puppet.root.y - 18, duration: 140, yoyo: true });
          this.hearts(nearest.item.x, nearest.item.y - 35, 1);
          if (!this.dragHand) this.dragHand = createGhostDrag(this, apple.x, Math.max(apple.y, GROUND_Y + 40), nearest.item.x, nearest.item.y, 130);
        }
        this.tweens.add({ targets: apple, scale: 1, duration: 100 });
        this.dropToGround(apple, Math.max(apple.y, GROUND_Y + 40));
        return;
      }
      const a = t.puppet;
      const reaction = feed(a.state, 'apple');
      if (reaction === 'nope') {
        this.reactNope(a);
        this.dropToGround(apple, 860);
        return;
      }
      // gobble apple
      this.apples = this.apples.filter((x) => x !== apple);
      apple.disableInteractive();
      this.tweens.add({
        targets: apple, x: t.x, y: t.y, scale: 0.2, duration: 160,
        onComplete: () => { apple.destroy(); this.reactEat(a, reaction); this.recordFeed(a.id); },
      });
    }

    recordFeed(animalId) {
      if (this.levelComplete) return;
      saveProgress(discoverAnimal(currentProgress(), animalId));
      this.progressCount = Math.min(this.levelGoal, this.progressCount + 1);
      this.levelCountLabel.setText(`${this.progressCount} / ${this.levelGoal}`);
      sfx.yay();
      if (this.progressCount >= this.levelGoal) this.finishFarmLevel();
    }

    async finishFarmLevel() {
      if (this.levelComplete) return;
      this.levelComplete = true;
      haptic('success');
      saveProgress(completeLevel(currentProgress(), this.levelId));
      this.time.delayedCall(550, () => this.showFarmFinishCard());
    }

    showFarmFinishCard() {
      this.add.rectangle(360, 640, 720, 1280, 0x1a140d, 0.65).setDepth(150).setInteractive();
      const card = drawPaperCard(this, 360, 635, 600, 560, 151);
      this.add.text(360, 430, '★', { fontFamily: DISPLAY_FONT, fontSize: '78px', color: '#f3b724' }).setOrigin(0.5).setDepth(152);
      fitArtwork(this.add.image(360, 600, 'animal-horse'), 195, 210).setDepth(152);
      const nextLabel = this.tourQueue && this.tourQueue.length > 0 ? 'KEEP PLAYING' : 'KEEP PLAYING';
      drawPaintedButton(this, 360, 825, 410, 96, nextLabel, 'green', () => {
        continueAdventure(this);
      }, 30, 154);
      this.tweens.add({ targets: card, scaleX: card.scaleX * 1.02, scaleY: card.scaleY * 1.02, duration: 250, yoyo: true });
    }

    // ---------- reactions ----------
    chew(a, times, onDone) {
      sfx.chomp();
      haptic('tap');
      this.tweens.add({ targets: a.mouth, scaleY: { from: 1.2, to: 0.03 }, duration: 110, yoyo: true, repeat: times - 1 });
      this.tweens.add({
        targets: a.head, y: a.baseHeadY + 8, duration: 110, yoyo: true, repeat: times - 1,
        onComplete: () => { a.mouth.scaleY = 0.03; a.head.y = a.baseHeadY; onDone && onDone(); },
      });
    }

    reactEat(a, reaction) {
      if (reaction === 'full') {
        this.chew(a, 2, () => {
          this.tweens.add({ targets: a.root, scaleX: 1.15, scaleY: 1.12, duration: 260, yoyo: true, hold: 200, ease: 'Sine.easeInOut' });
          this.time.delayedCall(300, () => {
            sfx.burp();
            haptic('thud');
            this.puff(a.mouthWorld().x, a.mouthWorld().y - 20);
            this.closeEyes(a, 900);
          });
        });
        return;
      }
      this.chew(a, reaction === 'love' ? 3 : 2, () => {
        sfx.yay();
        this.playVoice(a.id);
        this.hop(a, reaction === 'love' ? 50 : 25);
        this.hearts(a.mouthWorld().x, a.mouthWorld().y - 60, reaction === 'love' ? 4 : 2);
      });
    }

    reactNope(a) {
      sfx.nope();
      this.tweens.add({ targets: a.head, angle: { from: -12, to: 12 }, duration: 90, yoyo: true, repeat: 2, onComplete: () => { a.head.angle = 0; } });
    }

    onAnimalTap(a) {
      sfx.unlock();
      this.playVoice(a.id);
      haptic('tap');
      saveProgress(discoverAnimal(currentProgress(), animalId));
      const nameTag = this.add.text(a.root.x, a.root.y - 180, ({ cow: 'Cow', horse: 'Horse', pig: 'Pig' })[a.id], { fontFamily: DISPLAY_FONT, fontSize: '28px', fontStyle: 'bold', color: '#fff7d8', stroke: '#3a2b1c', strokeThickness: 5 }).setOrigin(0.5).setDepth(110);
      this.tweens.add({ targets: nameTag, y: nameTag.y - 36, alpha: 0, duration: 1000, onComplete: () => nameTag.destroy() });
      a.tapCount = (a.tapCount || 0) + 1;
      if (a.tapCount % 4 === 0) {
        // every 4th tap: a happy spin-wiggle
        this.tweens.add({ targets: a.root, angle: { from: -10, to: 10 }, duration: 100, yoyo: true, repeat: 3, onComplete: () => { a.root.angle = 0; } });
        this.hearts(a.mouthWorld().x, a.mouthWorld().y - 60, 3);
      } else {
        this.hop(a, 40);
        this.tweens.add({ targets: a.mouth, scaleY: { from: 1.3, to: 0.03 }, duration: 300 });
      }
    }

    hop(a, height) {
      if (a.hopping) return;
      a.hopping = true;
      const baseY = a.homeY;
      this.tweens.chain({
        targets: a.root,
        tweens: [
          { scaleY: 0.85, scaleX: 1.1, duration: 90 },
          { y: baseY - height, scaleY: 1.1, scaleX: 0.92, duration: 180, ease: 'Quad.easeOut' },
          { y: baseY, scaleY: 1, scaleX: 1, duration: 180, ease: 'Quad.easeIn' },
          { scaleY: 0.9, scaleX: 1.08, duration: 70, yoyo: true },
        ],
        onComplete: () => { a.hopping = false; a.root.y = baseY; a.root.setScale(1); },
      });
    }

    hearts(x, y, n) {
      for (let i = 0; i < n; i++) {
        const h = this.add.text(x + Phaser.Math.Between(-40, 40), y, '♥', { fontSize: '44px', color: '#ff5c8a' }).setOrigin(0.5).setDepth(200);
        this.tweens.add({ targets: h, y: y - 120 - i * 20, alpha: 0, scale: 1.4, duration: 900, delay: i * 90, onComplete: () => h.destroy() });
      }
    }

    puff(x, y) {
      const g = this.add.graphics().setDepth(200);
      g.fillStyle(0xffffff, 0.9).fillCircle(0, 0, 26).fillCircle(24, -10, 20).fillCircle(-22, -8, 18);
      g.setPosition(x, y).setScale(0.3);
      this.tweens.add({ targets: g, scale: 1.4, alpha: 0, y: y - 80, duration: 800, onComplete: () => g.destroy() });
    }

    closeEyes(a, ms) {
      a.eyes.setAlpha(1);
      this.time.delayedCall(ms, () => { a.eyes.setAlpha(0); });
    }

    startFarmMusic() {
      try {
        if (this.sound.context && this.sound.context.state === 'suspended') this.sound.context.resume();
        if (this.farmMusic && !this.farmMusic.isPlaying) this.farmMusic.play();
      } catch (e) { /* the game stays fully playable if audio is unavailable */ }
    }

    playVoice(id) {
      const key = `voice-${id}`;
      if (this.cache.audio.exists(key)) this.sound.play(key, { volume: this.cfg.soundVolume });
    }

    setSoundVolume(value) { this.cfg.soundVolume = value; }

    setMusicVolume(value) {
      this.cfg.musicVolume = value;
      if (this.farmMusic) this.farmMusic.setVolume(value);
    }

    startIdle(a) {
      a.homeY = a.root.y;
      // breathing on the body via head bob
      this.tweens.add({ targets: a.head, y: a.baseHeadY - 4, duration: 1100 + Math.random() * 400, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
      const blink = () => {
        if (!a.root.active) return;
        if (a.eyes.alpha < 0.5) {
          a.eyes.setAlpha(1);
          this.time.delayedCall(120, () => a.eyes.setAlpha(0));
        }
        this.time.delayedCall(1800 + Math.random() * 2600, blink);
      };
      this.time.delayedCall(800 + Math.random() * 2000, blink);
    }

    // ---------- edit ----------
    setupEdit() {
      const movable = [
        { key: 'tree', obj: this.tree },
        ...this.animals.map((a) => ({ key: a.id, obj: a.root })),
      ];
      movable.forEach(({ key, obj }) => {
        obj.setInteractive();
        this.input.setDraggable(obj);
        obj.on('drag', (p, x, y) => {
          obj.x = Phaser.Math.Clamp(Math.round(x), 40, W - 40);
          obj.y = Phaser.Math.Clamp(Math.round(y), key === 'tree' ? 200 : GROUND_Y, H - 120);
        });
        obj.on('dragend', () => {
          const farm = window.gameConfig.farm || (window.gameConfig.farm = {});
          farm[key] = { x: obj.x, y: obj.y };
        });
      });
    }

    update(time, deltaMs) {
      const dt = clampDt(deltaMs / 1000);
      if (this.mode === 'play' && growTree(this.treeState, dt, 2.5)) this.refreshHangingApples();
    }
  };
}
