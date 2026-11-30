import { fitArtwork } from './uiHelpers.js';
import { nextAdventure, adventureRoute } from '../logic/playPath.js';
/** Title screen, Grade Picker, Safari Map (with driving jeep), and Animal Scrapbook. */
import { LEVELS, WORLDS, ANIMALS, SAFARI_TOUR, getLevel } from '../logic/adventures.js';
import {
  ANIMAL_IDS, beginLevel, placeStars, nextPlaceLevel, setGrade, setLastPlace,
} from '../logic/progress.js';
import { currentProgress, loadProgress, saveProgress } from '../progressStore.js';
import { drawHomeButton, createGhostTap, preloadUiArt, addAtmosphere, drawPaintedButton, drawPaperCard, addContactShadow, enterSceneWithCameraPush, transitionToScene, drawPhotoCorners, DISPLAY_FONT } from './uiHelpers.js';

const W = 720;
const H = 1280;

export function createMenuScene(Phaser) {
  return class MenuScene extends Phaser.Scene {
    constructor() { super('Menu'); }

    init(data = {}) {
      this.config = data.config || window.gameConfig;
      this.screen = data.screen || 'title';
      this.scrapPage = data.scrapPage || 0;
      this.selectedAnimal = data.selectedAnimal || null;
      this.returnTo = data.returnTo || 'title';
      this.tourQueue = data.tourQueue || null;
      this.progress = currentProgress();
      this.launching = false;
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
      img('bg-farm', 'farm_background');
      img('bg-jungle', 'jungle_background');
      img('bg-pond', 'pond_park_background');
      img('bg-map', 'safari_map_background');
      img('card-farm', 'farm_card');
      img('card-jungle', 'jungle_card');
      img('card-pond', 'pond_park_card');
      img('safari-jeep', 'safari_jeep');
      img('ghost-hand', 'ghost_hand');
      preloadUiArt(this);
      aud('jeep-beep', 'sound_jeep_beep');

      for (const id of ANIMAL_IDS) {
        img(`portrait-${id}`, ANIMALS[id].art);
        aud(`voice-${id}`, ANIMALS[id].sound);
      }
      for (const id of ANIMAL_IDS) {
        const foodArt = ANIMALS[id].foodArt;
        if (foodArt) img(`food-${foodArt}`, foodArt);
      }
    }

    async create() {
      this.progress = await loadProgress();
      if (!this.scene.isActive()) return;
      if (!this.progress.grade) {
        this.progress = setGrade(this.progress, this.config.grade || 1);
        saveProgress(this.progress);
      }
      enterSceneWithCameraPush(this);
      this.render();
    }

    render() {
      this.time.removeAllEvents();
      this.children.removeAll(true);
      this.tweens.killAll();
      if (this.screen === 'guided') {
        this.launching = true;
        const next = nextAdventure(this.progress);
        this.progress = beginLevel(this.progress, next.levelId);
        saveProgress(this.progress);
        const route = adventureRoute(next.levelId, this.config);
        this.scene.start(route.scene, route.data);
        return;
      }
      if (this.screen === 'grade') this.showGradePicker();
      else if (this.screen === 'map') this.showSafariMap();
      else if (this.screen === 'scrapbook') this.showScrapbook();
      else if (this.screen === 'scrapbookPage') this.showScrapbookPage(this.selectedAnimal);
      else this.showTitle();
    }

    background(key, shade = 0.1) {
      this.add.image(W / 2, H / 2, key).setDisplaySize(W, H).setDepth(-10);
      this.add.rectangle(W / 2, H / 2, W, H, 0x1a140d, shade).setDepth(-9);
      addAtmosphere(this);
    }

    label(text, x, y, size, color = '#fffaf0', opts = {}) {
      return this.add.text(x, y, text, {
        fontFamily: DISPLAY_FONT, fontSize: `${size}px`, fontStyle: 'bold',
        color, align: 'center', stroke: '#3c2b1d', strokeThickness: size > 36 ? 7 : 5,
        shadow: { color: '#1b140d', blur: 6, offsetX: 0, offsetY: 4, fill: true }, ...opts,
      }).setOrigin(0.5);
    }

    button(x, y, w, h, text, color, fn, fontSize = 34) {
      const variant = color === 0x3b8ec4 || color === 0x407dba || color === 0x457b9d ? 'blue'
        : color === 0xe58e26 ? 'orange' : 'green';
      return drawPaintedButton(this, x, y, w, h, text, variant, fn, fontSize, 100).zone;
    }

    playVoice(id) {
      const key = `voice-${id}`;
      try {
        if (this.sound.context?.state === 'suspended') this.sound.context.resume();
        if (this.cache.audio.exists(key)) this.sound.play(key, { volume: (this.config.soundVolume ?? 0.8) * 0.9 });
      } catch (e) { /* audio optional */ }
    }

    // 1. TITLE SCREEN (kept as it is: PLAY + SCRAPBOOK)
    showTitle() {
      this.background('bg-farm', 0.14);
      this.label('Little Wild', 360, 240, 76, '#fff7d7');
      this.label('WORLD', 360, 318, 66, '#ffe082');
      [['cow', 180], ['horse', 360], ['pig', 540]].forEach(([id, x]) => {
        addContactShadow(this, x, 682, 130, 8);
        fitArtwork(this.add.image(x, 600, `portrait-${id}`), 165, 182).setDepth(10);
      });
      this.button(360, 855, 390, 124, 'PLAY', 0x54a959, () => {
        this.screen = 'guided';
        this.render();
      }, 50);
      this.button(360, 1025, 310, 102, 'SCRAPBOOK', 0x407dba, () => {
        this.returnTo = 'title';
        this.screen = 'scrapbook';
        this.render();
      }, 30);
      this.label(`${this.progress.discovered.length} / ${ANIMAL_IDS.length}`, 360, 1160, 26, '#fff8e8');
    }

    // 2. GRADE PICKER (Grade 1, Grade 2, Grade 3 — remembered)
    showGradePicker() {
      this.background('bg-farm', 0.34);
      const grades = [
        { g: 1, title: 'Grade 1', animal: 'bunny', y: 310, variant: 'green', stars: '★' },
        { g: 2, title: 'Grade 2', animal: 'monkey', y: 600, variant: 'blue', stars: '★ ★' },
        { g: 3, title: 'Grade 3', animal: 'lion', y: 890, variant: 'orange', stars: '★ ★ ★' },
      ];
      grades.forEach((item) => {
        const chosen = this.progress.grade === item.g;
        drawPaperCard(this, 360, item.y, 600, 214, 10);
        if (chosen && this.textures.exists('ui-token-paw')) {
          this.add.image(615, item.y - 76, 'ui-token-paw').setDisplaySize(64, 64).setDepth(15);
        }
        addContactShadow(this, 190, item.y + 74, 125, 11);
        fitArtwork(this.add.image(190, item.y - 4, `portrait-${item.animal}`), 165, 175).setDepth(12);
        this.label(item.title, 445, item.y - 26, 48, '#3b2b1c', { stroke: '#fff7e2', strokeThickness: 5 }).setDepth(12);
        this.label(item.stars, 445, item.y + 42, 36, '#e58e26', { stroke: '#fff7e2', strokeThickness: 4 }).setDepth(12);
        const zone = this.add.zone(360, item.y, 600, 214).setDepth(20).setInteractive({ useHandCursor: true });
        zone.on('pointerdown', () => {
          this.progress = setGrade(this.progress, item.g);
          this.config.grade = item.g;
          if (window.gameConfig) window.gameConfig.grade = item.g;
          saveProgress(this.progress);
          this.screen = 'map';
          this.render();
        });
      });
      drawHomeButton(this, () => { this.screen = 'title'; this.render(); });
    }

    // 3. SAFARI MAP (driving jeep + Farm, Jungle, Pond Park + Safari Adventure)
    showSafariMap() {
      this.add.image(W / 2, H / 2, 'bg-map').setDisplaySize(W, H).setDepth(-10);
      addAtmosphere(this);

      // Grade pill at top-right (tap to switch grade)
      const gradeNum = this.progress.grade || this.config.grade || 1;
      this.button(585, 68, 210, 82, `Grade ${gradeNum}`, 0x457b9d, () => {
        this.screen = 'grade';
        this.render();
      }, 26);

      // Scrapbook shortcut at top-left
      this.button(145, 68, 230, 82, `SCRAPBOOK`, 0x3b8ec4, () => {
        this.returnTo = 'map';
        this.screen = 'scrapbook';
        this.render();
      }, 24);

      const stops = [
        { id: 'farm', title: 'Farm', card: 'card-farm', x: 195, y: 365, color: 0x6ab04c },
        { id: 'jungle', title: 'Jungle', card: 'card-jungle', x: 525, y: 425, color: 0x208c62 },
        { id: 'pond', title: 'Pond Park', card: 'card-pond', x: 360, y: 745, color: 0x2a93b5 },
      ];

      stops.forEach((stop) => {
        const stars = placeStars(this.progress, stop.id);
        const cardW = 266;
        const cardH = 210;
        drawPaperCard(this, stop.x, stop.y, cardW, cardH, 5);

        this.add.image(stop.x, stop.y - 24, stop.card).setDisplaySize(228, 102).setDepth(6);
        this.label(stop.title, stop.x, stop.y + 46, 30, '#3b2b1c', { stroke: '#fff7e2', strokeThickness: 4 }).setDepth(7);
        const starStr = [0, 1, 2].map((i) => (i < stars ? '★' : '☆')).join(' ');
        this.label(starStr, stop.x, stop.y + 82, 26, '#e58e26', { stroke: '#fff7e2', strokeThickness: 3 }).setDepth(7);

        const zone = this.add.zone(stop.x, stop.y, cardW, cardH).setDepth(20).setInteractive({ useHandCursor: true });
        zone.on('pointerdown', () => this.driveToPlace(stop.id));
      });

      // Safari Jeep sitting on the road below the last visited stop
      const startStop = stops.find((s) => s.id === this.progress.lastPlace) || stops[0];
      this.jeep = this.add.image(startStop.x, startStop.y + 150, 'safari-jeep')
        .setDisplaySize(130, 106).setDepth(30);
      this.tweens.add({
        targets: this.jeep, y: this.jeep.y - 6, duration: 520, yoyo: true, repeat: -1, ease: 'Sine.easeInOut',
      });

      // Big Safari Adventure button
      this.button(430, 1090, 460, 116, 'Safari Adventure', 0xe58e26, () => {
        this.startSafariTour();
      }, 38);

      // Bottom-left Home button returns to Title
      drawHomeButton(this, () => { this.screen = 'title'; this.render(); });

      // Visual cue: ghost hand gently taps a place if no stars yet
      if (this.progress.stickers.length === 0) {
        this.mapHint = createGhostTap(this, stops[0].x, stops[0].y, 40);
      }

      // If we returned from a Safari Adventure leg, continue to next stop!
      if (this.tourQueue && this.tourQueue.length > 0) {
        const nextLevelId = this.tourQueue[0];
        const remaining = this.tourQueue.slice(1);
        const nextLevel = getLevel(nextLevelId);
        this.time.delayedCall(300, () => this.driveToPlace(nextLevel.world, nextLevelId, remaining));
      }
    }

    driveToPlace(placeId, explicitLevelId = null, remainingTour = null) {
      if (this.launching) return;
      this.launching = true;
      if (this.mapHint) { this.mapHint.stop(); this.mapHint = null; }
      const targetPos = WORLDS[placeId].mapPos;
      const destX = targetPos.x;
      const destY = targetPos.y + 150;

      try {
        if (this.sound.context?.state === 'suspended') this.sound.context.resume();
        if (this.cache.audio.exists('jeep-beep')) this.sound.play('jeep-beep', { volume: (this.config.soundVolume ?? 0.8) * 0.8 });
      } catch (e) { /* ignore */ }

      this.tweens.killTweensOf(this.jeep);
      this.jeep.setFlipX(destX < this.jeep.x);
      this.tweens.add({
        targets: this.jeep,
        x: destX,
        y: destY,
        duration: 680,
        ease: 'Sine.easeInOut',
        onComplete: () => {
          this.progress = setLastPlace(this.progress, placeId);
          const levelId = explicitLevelId || nextPlaceLevel(this.progress, placeId);
          this.progress = beginLevel(this.progress, levelId);
          saveProgress(this.progress);
          const data = { config: this.config, levelId, tourQueue: remainingTour };
          if (levelId === 'farm-apple') transitionToScene(this, 'FarmRound', { ...data, roundIndex: 0 }, 'farm');
          else if (levelId === 'farm-muddy-pig') transitionToScene(this, 'FarmRound', { ...data, roundIndex: 1 }, 'farm');
          else if (levelId === 'farm-peek') transitionToScene(this, 'Farm', { ...data, mode: 'play' }, 'farm');
          else if (levelId === 'jungle-banana') transitionToScene(this, 'JungleRound', { ...data, roundIndex: 0 }, 'jungle');
          else if (levelId === 'jungle-water-party') transitionToScene(this, 'JungleRound', { ...data, roundIndex: 1 }, 'jungle');
          else if (levelId === 'pond-duck') transitionToScene(this, 'PondRound', { ...data, roundIndex: 0 }, 'pond');
          else if (levelId === 'pond-frog') transitionToScene(this, 'PondRound', { ...data, roundIndex: 1 }, 'pond');
          else transitionToScene(this, 'Adventure', data, placeId);
        },
      });
    }

    startSafariTour() {
      if (this.launching) return;
      this.launching = true;
      if (this.mapHint) { this.mapHint.stop(); this.mapHint = null; }
      transitionToScene(this, 'Safari', { config: this.config }, 'jungle');
    }

    // 5. LEATHER-BOUND SCRAPBOOK GRID (photo-corner portraits, pressed leaves, stamps & tape)
    showScrapbook() {
      if (this.textures.exists('scrapbook-spread')) {
        this.add.image(W / 2, H / 2, 'scrapbook-spread').setDisplaySize(W, H).setDepth(-10);
        addAtmosphere(this);
      } else {
        this.background('bg-pond', 0.48);
      }
      const foundCount = this.progress.discovered.length;
      this.label('Scrapbook', 360, 80, 46, '#3b2b1c', { stroke: '#fff7e2', strokeThickness: 5 });
      this.label(`${foundCount} / ${ANIMAL_IDS.length}`, 360, 138, 32, '#c8711f', { stroke: '#fff7e2', strokeThickness: 4 });

      const pageSize = 9;
      const totalPages = Math.ceil(ANIMAL_IDS.length / pageSize);
      this.scrapPage = Phaser.Math.Clamp(this.scrapPage, 0, totalPages - 1);
      const slice = ANIMAL_IDS.slice(this.scrapPage * pageSize, (this.scrapPage + 1) * pageSize);

      slice.forEach((id, i) => {
        const col = i % 3;
        const row = Math.floor(i / 3);
        const x = 136 + col * 224;
        const y = 325 + row * 250;
        const found = this.progress.discovered.includes(id);

        drawPaperCard(this, x, y, 192, 206, 8);
        drawPhotoCorners(this, x, y, 180, 194, 13);

        const sprite = fitArtwork(this.add.image(x, y - 14, `portrait-${id}`), 128, 138).setDepth(10);
        if (found) {
          this.label(ANIMALS[id].name, x, y + 76, 21, '#3b2b1c', { stroke: '#fff7e2', strokeThickness: 3 }).setDepth(12);
          const z = this.add.zone(x, y, 192, 206).setDepth(15).setInteractive({ useHandCursor: true });
          z.on('pointerdown', () => {
            this.selectedAnimal = id;
            this.screen = 'scrapbookPage';
            this.playVoice(id);
            this.render();
          });
        } else {
          sprite.setTint(0x4a3e30).setAlpha(0.28);
          this.label('?', x, y + 76, 26, '#7a6b59', { stroke: '#fff7e2', strokeThickness: 3 }).setDepth(12);
        }
      });

      if (totalPages > 1) {
        this.button(240, 1080, 120, 96, '◀', 0x3b8ec4, () => {
          this.scrapPage = (this.scrapPage + totalPages - 1) % totalPages;
          this.render();
        }, 36);
        this.label(`${this.scrapPage + 1} / ${totalPages}`, 360, 1080, 28, '#fff8df');
        this.button(480, 1080, 120, 96, '▶', 0x3b8ec4, () => {
          this.scrapPage = (this.scrapPage + 1) % totalPages;
          this.render();
        }, 36);
      }

      drawHomeButton(this, () => {
        this.screen = this.returnTo === 'map' ? 'map' : 'title';
        this.render();
      });
    }

    // SCRAPBOOK ANIMAL PAGE: leather-bound page with photo corners, sound, home, and food
    showScrapbookPage(id) {
      const animal = ANIMALS[id] || ANIMALS[ANIMAL_IDS[0]];
      const world = WORLDS[animal.home];
      if (this.textures.exists('scrapbook-spread')) {
        this.add.image(W / 2, H / 2, 'scrapbook-spread').setDisplaySize(W, H).setDepth(-10);
        addAtmosphere(this);
      } else {
        this.background(`bg-${animal.home}`, 0.45);
      }

      // Page card (painted watercolor paper with photo corners)
      drawPaperCard(this, 360, 590, 580, 910, 8);
      drawPhotoCorners(this, 360, 420, 320, 330, 14);

      this.label(animal.name, 360, 186, 52, '#355c47', { stroke: '#fffaf0', strokeThickness: 5 }).setDepth(12);

      // Big picture (tap to play sound!)
      addContactShadow(this, 360, 565, 220, 10);
      const pic = fitArtwork(this.add.image(360, 420, `portrait-${animal.id}`), 300, 320).setDepth(12).setInteractive({ useHandCursor: true });
      pic.on('pointerdown', () => {
        this.playVoice(animal.id);
        this.tweens.add({ targets: pic, scaleX: pic.scaleX * 1.1, scaleY: pic.scaleY * 1.1, duration: 120, yoyo: true });
      });

      // Sound button
      this.button(360, 645, 290, 96, '🔊 SOUND', 0xe58e26, () => {
        this.playVoice(animal.id);
        this.tweens.add({ targets: pic, angle: { from: -6, to: 6 }, duration: 90, yoyo: true, repeat: 2, onComplete: () => { pic.angle = 0; } });
      }, 32);

      // Home & Food painted paper cards
      drawPaperCard(this, 210, 870, 268, 280, 10);
      this.add.image(210, 845, `card-${animal.home}`).setDisplaySize(206, 94).setDepth(12);
      this.label(world.title, 210, 955, 28, '#2d533d', { stroke: '#fff7e2', strokeThickness: 4 }).setDepth(12);

      drawPaperCard(this, 510, 870, 268, 280, 10);
      if (this.textures.exists(`food-${animal.foodArt}`)) {
        this.add.image(510, 845, `food-${animal.foodArt}`).setDisplaySize(120, 120).setDepth(12);
      }
      this.label(animal.food, 510, 955, 28, '#664320', { stroke: '#fff7e2', strokeThickness: 4 }).setDepth(12);

      // Flip through discovered animals
      const disc = this.progress.discovered;
      const idx = disc.indexOf(animal.id);
      if (disc.length > 1 && idx !== -1) {
        this.button(240, 1145, 130, 96, '◀', 0x3b8ec4, () => {
          this.selectedAnimal = disc[(idx + disc.length - 1) % disc.length];
          this.playVoice(this.selectedAnimal);
          this.render();
        }, 36);
        this.button(480, 1145, 130, 96, '▶', 0x3b8ec4, () => {
          this.selectedAnimal = disc[(idx + 1) % disc.length];
          this.playVoice(this.selectedAnimal);
          this.render();
        }, 36);
      }

      drawHomeButton(this, () => {
        this.screen = 'scrapbook';
        this.render();
      });
    }
  };
}
