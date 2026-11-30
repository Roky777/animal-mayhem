/**
 * Little Wild World — a playful animal sandbox for kids 3–6.
 * A cozy animal adventure with nine optional levels, three open worlds, six-animal free play and a sticker scrapbook.
 *
 * Engine: Phaser 3 (loaded from CDN in index.html as window.Phaser).
 * Structure:
 *   src/config.js          defaults + config merge
 *   src/logic/feeding.js   pure feeding / tree rules (unit tested)
 *   src/scenes/MenuScene.js  title, world map, open level picker, scrapbook
 *   src/scenes/FarmScene.js  apple-party farm level + edit-mode scene
 *   src/scenes/AdventureScene.js  reusable farm/jungle/reef mini-adventures
 *   src/logic/adventures.js  world, animal and level definitions
 *   src/logic/progress.js  pure sticker/progress rules (unit tested)
 *   src/audio/sfx.js       small synthesized interaction accents; voices/music are generated assets
 */
import { DEFAULTS, mergeConfig } from './src/config.js';
import { setGrade } from './src/logic/progress.js';
import { currentProgress, saveProgress } from './src/progressStore.js';
import { createFarmScene } from './src/scenes/FarmScene.js';
import { createFarmRoundScene } from './src/scenes/FarmRoundScene.js';
import { createJungleRoundScene } from './src/scenes/JungleRoundScene.js';
import { createPondRoundScene } from './src/scenes/PondRoundScene.js';
import { createSafariScene } from './src/scenes/SafariScene.js';
import { createMenuScene } from './src/scenes/MenuScene.js';
import { createAdventureScene } from './src/scenes/AdventureScene.js';
import { setSfxVolume } from './src/audio/sfx.js';

let game = null;

function applySoundVolume(value) {
  setSfxVolume(value);
  try {
    for (const name of ['Farm', 'Adventure']) {
      const scene = game && game.scene.getScene(name);
      if (scene && scene.setSoundVolume) scene.setSoundVolume(value);
    }
  } catch (e) { /* the scene may not have started yet */ }
}

function applyMusicVolume(value) {
  try {
    for (const name of ['Farm', 'Adventure']) {
      const scene = game && game.scene.getScene(name);
      if (scene && scene.setMusicVolume) scene.setMusicVolume(value);
    }
  } catch (e) { /* the scene may not have started yet */ }
}

function run(mode) {
  const Phaser = window.Phaser;
  window.gameConfig = window.gameConfig || {};
  const config = mergeConfig(DEFAULTS, window.gameConfig);
  setSfxVolume(config.soundVolume);

  if (window.lib && window.lib.showGameParameters) {
    window.lib.showGameParameters({
      name: 'Little Wild World',
      params: {
        'Sound Volume': {
          key: 'soundVolume', type: 'slider', min: 0, max: 1, step: 0.05,
          onChange: (v) => { config.soundVolume = v; window.gameConfig.soundVolume = v; applySoundVolume(v); },
        },
        'Music Volume': {
          key: 'musicVolume', type: 'slider', min: 0, max: 1, step: 0.05,
          onChange: (v) => { config.musicVolume = v; window.gameConfig.musicVolume = v; applyMusicVolume(v); },
        },
        'Apples on Tree': {
          key: 'farm.treeApples', type: 'slider', min: 1, max: 8, step: 1,
          onChange: (v) => { config.farm.treeApples = Number(v); if (window.gameConfig.farm) window.gameConfig.farm.treeApples = Number(v); },
        },
        'Grade': {
          key: 'grade', type: 'dropdown',
          options: [
            { label: 'Grade 1', value: 1 },
            { label: 'Grade 2', value: 2 },
            { label: 'Grade 3', value: 3 },
          ],
          onChange: (v) => {
            const g = Number(v) || 1;
            config.grade = g;
            window.gameConfig.grade = g;
            saveProgress(setGrade(currentProgress(), g));
            try {
              const menu = game && game.scene.getScene('Menu');
              if (menu && menu.scene.isActive()) { menu.progress = currentProgress(); menu.render(); }
            } catch (e) {}
          },
        },
        'Questions per round': {
          key: 'questionsPerRound', type: 'dropdown',
          options: [
            { label: '3', value: 3 },
            { label: '5', value: 5 },
            { label: '8', value: 8 },
          ],
          onChange: (v) => { const n = Number(v) || 5; config.questionsPerRound = n; window.gameConfig.questionsPerRound = n; },
        },
        'Stops per safari': {
          key: 'stopsPerSafari', type: 'dropdown',
          options: [
            { label: '3', value: 3 },
            { label: '5', value: 5 },
            { label: '7', value: 7 },
          ],
          onChange: (v) => { const n = Number(v) || 5; config.stopsPerSafari = n; window.gameConfig.stopsPerSafari = n; },
        },
        'Play sound twice': {
          key: 'playSoundTwice', type: 'checkbox',
          onChange: (v) => { const b = Boolean(v); config.playSoundTwice = b; window.gameConfig.playSoundTwice = b; },
        },
        'Adaptive difficulty': {
          key: 'adaptiveDifficulty', type: 'checkbox',
          onChange: (v) => { const b = Boolean(v); config.adaptiveDifficulty = b; window.gameConfig.adaptiveDifficulty = b; },
        },
      },
    });
  }

  if (game) { game.destroy(true); game = null; }
  let root = document.getElementById('game-root');
  if (!root) {
    root = document.createElement('div');
    root.id = 'game-root';
    document.body.appendChild(root);
  }

  const FarmScene = createFarmScene(Phaser);
  const FarmRoundScene = createFarmRoundScene(Phaser);
  const JungleRoundScene = createJungleRoundScene(Phaser);
  const PondRoundScene = createPondRoundScene(Phaser);
  const SafariScene = createSafariScene(Phaser);
  const MenuScene = createMenuScene(Phaser);
  const AdventureScene = createAdventureScene(Phaser);
  game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: root,
    width: 720,
    height: 1280,
    backgroundColor: '#8fd6ff',
    scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
    input: { activePointers: 3 },
    scene: [],
  });
  window.__ANIMAL_GAME = game;
  window.setGameMuted = (muted) => { game.sound.mute = muted; setSfxVolume(muted ? 0 : config.soundVolume); if (muted) window.speechSynthesis?.cancel(); game.scene.getScenes(true).forEach(scene => scene.refreshSoundClue?.()); };
  game.scene.add('Menu', MenuScene, mode === 'play', { config, screen: 'guided' });
  game.scene.add('Farm', FarmScene, mode === 'edit', { mode: mode === 'edit' ? 'edit' : 'play', config, levelId: 'farm-peek' });
  game.scene.add('FarmRound', FarmRoundScene, false);
  game.scene.add('JungleRound', JungleRoundScene, false);
  game.scene.add('PondRound', PondRoundScene, false);
  game.scene.add('Safari', SafariScene, false);
  game.scene.add('Adventure', AdventureScene, false);
}

// The platform boots the game by calling window.run(mode); publishing bundles
// game.js into an IIFE, so run must be assigned to window explicitly.
window.run = run;
