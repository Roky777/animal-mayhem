import {coachHand, createCoach} from '../../../shared/coach.js?v=2';
import {safariArtURL, uiArt} from './field-guide-art.js?launch=3';
import {ANIMALS, soundClip} from './logic/ecosystemSafari.js';
import {cards} from './camouflage-cards.js?calls=2';
import {exposeHiddenAnimals} from './camouflage-placement.js';
import {decodeGameImage, loadLaunchScene} from '../../../shared/launch.js?v=3';

const scenery = {
  branch: 'leafy branch', grass: 'tall grass', pondweed: 'pondweed',
  reeds: 'reeds', rock: 'rock', shrub: 'flowering bush', leaves: 'fallen leaves',
  twigs: 'twigs', grain: 'grain', roots: 'roots', flowers: 'flowers',
  waterline: 'ripples', nest: 'nest', apple: 'fallen fruit',
};

const atlasPieces = new Set(['leaves', 'twigs', 'grain', 'roots', 'flowers', 'nest', 'apple']);
const tallPieces = new Set(['reeds', 'pondweed']);
const spotColumns = 6;
const tuckHeights = {
  branch: -26, reeds: -15, pondweed: -16, waterline: 9,
  grass: -17, shrub: -20, grain: -18, rock: -19, leaves: -12,
  flowers: -33, apple: -33, nest: -31,
};

function cardSpots(card, round) {
  const count = spotColumns * 4;
  const spare = Array.from({length: count}, (_, i) => i).filter(i => {
    const column = i % spotColumns;
    // Leave room for the on-card button while keeping all covers in place.
    return i < spotColumns * 2 || (column !== 2 && column !== 3);
  });
  const byPlace = new Map(card.animals.map(id => {
    const index = spare.splice(Math.floor(Math.random() * spare.length), 1)[0];
    return [index, id];
  }));
  return Array.from({length: count}, (_, i) => {
    const jitter = () => Math.random() * 4 - 2;
    const cover = card.pieces[(i * 2 + Math.floor(i / 5) + round) % card.pieces.length];
    const accent = card.pieces[(i + 1) % card.pieces.length];
    const x = 9 + (i % spotColumns) * 16.35 + jitter();
    const y = 13 + Math.floor(i / spotColumns) * 24.5 + jitter() + 2.5 * Math.sin(i + round);
    const size = 10 + (i % 4) * .65;
    return [x, y, size, cover, byPlace.get(i), tallPieces.has(cover) ? 94 : 78, accent];
  });
}

function cardPattern(card, index, columns = 15, rows = 7) {
  return Array.from({length: columns * rows}, (_, i) => {
    const column = i % columns;
    const row = Math.floor(i / columns);
    const x = (column + ((i * 19 + index * 11) % 17) / 20) * 103.5 / columns;
    const y = row * 105 / rows + ((i * 23 + index * 17) % 13) + 4 * Math.sin(column * .85 + index);
    const angle = ((i * 37 + index * 19) % 170) - 85;
    const piece = card.pieces[(i * 2 + row) % card.pieces.length];
    const size = (2.5 + (i * 17 % 28) / 5) * 15 / columns;
    const shade = .31 + (i % 5) * .115;
    return `<span style="--x:${x}%;--y:${y}%;--turn:${angle}deg;--motif:${size}cqw;--shade:${shade}">${coverArt(piece)}</span>`;
  }).join('');
}

// Map the luminance of each PNG onto the same inks so fur and feathers pick up the card's colors.
function cardInk([ground, , tint]) {
  const digit = (color, channel) => parseInt(color.slice(channel * 2 + 1, channel * 2 + 3), 16) / 255;
  const matrix = Array.from({length: 3}, (_, channel) => {
    const dark = digit(ground, channel);
    const range = digit(tint, channel) - dark;
    return `${range * .2126} ${range * .7152} ${range * .0722} 0 ${dark}`;
  }).join(' ');
  return `<svg class="camouflage-ink" width="0" height="0" aria-hidden="true" focusable="false"><defs>
    <filter id="safari-card-ink" color-interpolation-filters="sRGB">
      <feColorMatrix type="matrix" values="${matrix} 0 0 0 1 0"></feColorMatrix>
    </filter>
  </defs></svg>`;
}

const sharedSprites = new Set(['cow', 'hen', 'pig', 'duck', 'frog', 'bird', 'bee', 'deer']);
// The compact atlas keeps the original drawing area of each animal and cover.
const atlasOrder = ['cow','pig','duck','frog','hen','bird','deer','bee',
  'leaves','twigs','grain','roots','flowers','nest','apple'];
const cardArt = asset => safariArtURL(asset).replace(/\.png$/, '.webp');
const img = (asset, cls = '') => `<img class="${cls}" src="${cardArt(asset)}" alt="" draggable="false">`;
const sprite = id => sharedSprites.has(id)
  ? `<canvas width="260" height="210" data-art="${id}" aria-hidden="true"></canvas>`
  : img('safari-' + id);

const coverArt = (cover, cls = 'spot-cover') => atlasPieces.has(cover)
  ? `<canvas width="100" height="100" data-art="${cover}" class="${cls}" aria-hidden="true"></canvas>`
  : img('cover-' + cover, cls);

function spotView([x, y, size, cover, id, actorSize, accent], index) {
  const lean = index % 2 === 0 ? -1 : 1;
  const tuckHeight = tuckHeights[cover] ?? -12;
  return `<button class="safari-spot spot-${cover}" style="--x:${x}%;--y:${y}%;--size:${size};--animal-size:${actorSize}%;--depth:${Math.round(y)};--lean:${lean};--tilt:${(index * 29 % 51) - 25}deg;--tuck-x:${lean * 10}%;--tuck-y:${tuckHeight}%;--peek-delay:${index * 1379 % 4300}ms"
    type="button" data-spot="${index}" data-row="${Math.floor(index / spotColumns)}" aria-label="Check the ${scenery[cover]} ${index + 1}">
    ${id ? `<span class="spot-animal motion-${ANIMALS[id].motion}">${sprite(id)}</span>` : ''}
    ${coverArt(cover)}
    ${accent ? coverArt(accent, 'spot-fragment') : ''}
  </button>`;
}

export async function startCamouflage() {
  const root = document.querySelector('#game-root');
  const loadingArt = decodeGameImage(cardArt('camouflage-atlas'));
  const placement = new ResizeObserver(entries => {
    for (const {target} of entries) exposeHiddenAnimals(target);
  });
  const audio = new Audio();
  const portrait = matchMedia('(orientation: portrait)');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const muteKey = 'little-world:muted';
  const audioURLs = new Map();
  const audioPath = clip => new URL(`../audio/${clip}-call.mp3?v=2`, import.meta.url).href;
  async function warmCall(clip) {
    try {
      const response = await fetch(audioPath(clip), {priority: 'low'});
      if (response.ok) audioURLs.set(clip, URL.createObjectURL(await response.blob()));
    } catch {}
  }

  const firstCalls = new Set(cards[0].animals.map(id => soundClip(id, true)));
  const warmAudio = Promise.race([
    Promise.all([...firstCalls].map(warmCall)),
    new Promise(resolve => setTimeout(resolve, 1800))
  ]);
  let muted = Boolean(window.__GAME_MUTED);
  try {
    if (window.__GAME_MUTED === undefined) muted = localStorage.getItem(muteKey) === 'true';
  } catch {}

  const coach = createCoach('safari');
  const lesson = 'first-find';
  let listened = false;
  let demoAnimal;
  function teachFind() {
    if (round !== 0 || portrait.matches || root.querySelector('.give-up-dialog[open]')) return coach.hide();
    if (!remaining) {
      return coach.show('next-card', root.querySelector('[data-action="next"]:not([hidden])'),
        revealed ? 'There they are! Tap Next card.' : 'All found! Tap Next card.');
    }
    if (coach.done(lesson)) return coach.hide();
    const candidates = [...root.querySelectorAll('.safari-spot:has(.spot-animal):not(.spot-found)')];
    const target = listened ? candidates.find(button => spots[Number(button.dataset.spot)][4] === demoAnimal) || candidates[0] :
      root.querySelector('[data-action="listen"]');
    coach.show(lesson, target, listened ? 'Look! Tap the animal peeking out.' : 'Tap Listen. What animal can you hear?');
  }

  let round = -1;
  let remaining = 0;
  let revealed = false;
  let spots = [];
  let advanceTimer;
  let flashTimer;
  let clueTimer;
  const heardClues = new Set();
  let lastClue;
  const actions = {
    play: () => showRound(0),
    next: () => {
      if (round === 0) coach.complete('next-card');
      showRound(round === cards.length - 1 ? 0 : round + 1);
    },
    back: () => showRound(-1),
    reveal: () => confirmReveal(),
    'keep-looking': () => root.querySelector('.give-up-dialog').close(),
    'give-up': () => {
      root.querySelector('.give-up-dialog').close();
      revealAnimals(root.querySelector('[data-action="reveal"]'));
    },
    listen: () => {
      if (muted) {
        actions.mute();
      } else {
        playClue(true);
        scheduleClue();
      }
      listened = true;
      demoAnimal = lastClue;
      teachFind();
    },
    mute: () => {
      setMuted(!muted);
      try { localStorage.setItem(muteKey, String(muted)); } catch {}
      if (parent !== window) parent.postMessage({source: 'little-world-game', type: 'sound-state', muted}, location.origin);
    },
  };

  function setMuted(value) {
    const changed = muted !== Boolean(value);
    muted = Boolean(value);
    if (muted) audio.pause();
    const button = root.querySelector('[data-action="mute"]');
    button.setAttribute('aria-label', muted ? 'Turn sound on' : 'Turn sound off');
    button.querySelector('img').src = uiArt(muted ? 'sound-muted-gloss' : 'sound-gloss');
    if (changed) {
      if (!muted) playClue();
      scheduleClue();
    }
  }

  function canPlaySound() {
    return !muted && !document.hidden && !portrait.matches && !root.querySelector('.give-up-dialog[open]');
  }

  function playCall(id, volume) {
    if (!canPlaySound()) return;
    const clip = soundClip(id, true);
    const url = audioURLs.get(clip) ?? audioPath(clip);
    audio.pause();
    if (audio.src === url) audio.currentTime = 0;
    else audio.src = url;
    audio.volume = volume;
    audio.play().catch(() => {});
  }

  function playClue(playNow = false) {
    if (!remaining || !canPlaySound() || (!playNow && !audio.paused)) return;
    const hidden = new Set();
    for (const button of root.querySelectorAll('[data-spot]:not(.spot-found)')) {
      const id = spots[Number(button.dataset.spot)][4];
      if (id) hidden.add(id);
    }
    if (playNow && hidden.has(lastClue)) {
      playCall(lastClue, .82);
      return;
    }
    let unheard = [...hidden].filter(id => !heardClues.has(id));
    if (!unheard.length) {
      heardClues.clear();
      unheard = [...hidden];
    }
    const choices = unheard.length > 1 ? unheard.filter(id => id !== lastClue) : unheard;
    const id = round === 0 && !lastClue && hidden.has('cow') ? 'cow' :
      choices[Math.floor(Math.random() * choices.length)];
    if (!id) return;
    heardClues.add(id);
    lastClue = id;
    playCall(id, playNow ? .82 : .65);
  }

  function scheduleClue() {
    clearTimeout(clueTimer);
    if (!remaining || !canPlaySound()) return;
    clueTimer = setTimeout(() => {
      if (!listened || coach.done(lesson)) playClue();
      scheduleClue();
    }, 8000);
  }

  function showRound(index, focus = true) {
    coach.hide();
    placement.disconnect();
    clearTimeout(advanceTimer);
    clearTimeout(flashTimer);
    heardClues.clear();
    lastClue = undefined;
    listened = false;
    demoAnimal = undefined;
    audio.pause();
    round = index;
    revealed = false;
    const card = cards[round];
    spots = card ? cardSpots(card, round) : [];
    remaining = card?.animals.length ?? 0;
    const navigation = card
      ? '<button type="button" class="guide-button guide-icon" data-action="back" aria-label="Back to the title">‹</button>'
      : '';
    const lastCard = round === cards.length - 1;

    root.innerHTML = `<section class="field-guide camouflage ${card ? 'camouflage-playing' : 'camouflage-opening'}">
      <header class="guide-toolbar camouflage-toolbar">
        <div class="camouflage-back">${navigation}${card ? `<div class="camouflage-action-slot">
          <button type="button" class="guide-button give-up-button" data-action="reveal">Give up</button>
        </div>` : ''}</div>
        ${card ? `<div class="camouflage-heading">
          <h1 tabindex="-1">Where are the animals?</h1>
          <div class="camouflage-count" role="group" aria-label="${remaining} animals to find">
            ${Array.from({length: remaining}, () => `<span aria-hidden="true"><img src="${uiArt('check')}" alt="" draggable="false"></span>`).join('')}
          </div>
        </div>` : ''}
        <div class="camouflage-controls">
          ${card ? `<div class="camouflage-action-slot">
            <button type="button" class="guide-button" data-action="listen" aria-label="Listen for an animal">Listen</button>
          </div>` : ''}
          <button type="button" class="guide-icon guide-sound" data-action="mute"><img alt="" draggable="false"></button>
        </div>
      </header>
      ${card ? `${cardInk(card.colors)}
        <div class="camouflage-card" style="--ground:${card.colors[0]};--light:${card.colors[1]};--tint:${card.colors[2]};--grain-angle:${105 + (round * 29 % 130)}deg">
          <div class="camouflage-pattern" aria-hidden="true">${cardPattern(card, round)}</div>
          <div class="camouflage-spots">${spots.map(spotView).join('')}</div>
          <button type="button" class="guide-button guide-primary camouflage-next" data-action="next" hidden>${lastCard ? 'Play again' : 'Next card ›'}</button>
        </div>
        <div class="camouflage-flash" aria-hidden="true"></div>
        <dialog class="give-up-dialog" aria-labelledby="give-up-title">
          <h2 id="give-up-title">Are you sure you want to give up?</h2>
          <p>We’ll show you where the animals are hiding.</p>
          <div class="give-up-actions">
            <button type="button" class="guide-button" data-action="keep-looking" autofocus>Keep looking</button>
            <button type="button" class="guide-button give-up-button" data-action="give-up">Give up</button>
          </div>
        </dialog>
        <p class="safari-sr" role="status" aria-atomic="true"></p>`
        : `<div class="camouflage-title"><h1><img src="${cardArt('safari-title')}" alt="Animal Safari" draggable="false"></h1></div>
          <div class="camouflage-trailhead-art">
            ${img('safari-opening', 'camouflage-trailhead')}
            <img class="camouflage-trailhead-badge" src="${cardArt('hide-and-seek-badge')}" alt="Hide &amp; Seek" draggable="false">
          </div>
          <button type="button" class="camouflage-play play-gloss" data-action="play" aria-label="Play">
            <img src="../../games/measure-compare/assets/menu-play-gloss.webp" alt="" draggable="false">
          </button>`}
    </section>
    <section class="safari-rotate camouflage-rotate">
      <h1 class="guide-title">Hide &amp; Seek</h1>
      ${img('safari-rotate', 'rotate-art')}
      <p>Turn your screen sideways.</p>
    </section>`;
    for (const canvas of root.querySelectorAll('canvas[data-art]')) {
      const {width, height} = canvas;
      const cell = atlasOrder.indexOf(canvas.dataset.art);
      canvas.getContext('2d').drawImage(atlas, cell % 4 * 260, Math.floor(cell / 4) * 210,
        width, height, 0, 0, width, height);
    }
    const board = root.querySelector('.camouflage-card');
    if (board) {
      const sprites = [...board.querySelectorAll('.safari-spot:has(.spot-animal) img')];
      Promise.allSettled(sprites.map(image => image.decode())).then(() => {
        if (board.isConnected) placement.observe(board);
      });
    }
    root.querySelector('.camouflage').inert = portrait.matches;
    setMuted(muted);
    if (focus && !portrait.matches) root.querySelector(card ? 'h1' : '[data-action="play"]').focus({preventScroll: true});
    teachFind();
    playClue();
    scheduleClue();
  }

  function showCall(button, animal, id) {
    const stage = root.querySelector('.camouflage');
    const flash = stage.querySelector('.camouflage-flash');
    const word = document.createElement('span');
    const bounds = stage.getBoundingClientRect();
    const spot = button.getBoundingClientRect();
    const x = 100 * (spot.left + spot.width / 2 - bounds.left) / bounds.width;
    const y = 100 * (spot.top + spot.height / 2 - bounds.top) / bounds.height;
    flash.style.setProperty('--word-x', Math.max(23, Math.min(77, x)) + '%');
    flash.style.setProperty('--word-y', Math.max(31, y - 14) + '%');
    word.style.setProperty('--call-color', animal.color);
    word.textContent = animal.call;
    const name = document.createElement('small');
    name.textContent = animal.name;
    flash.replaceChildren(word, name);
    clearTimeout(flashTimer);
    flashTimer = setTimeout(() => flash.replaceChildren(), 1850);
    playCall(id, .85);
    scheduleClue();
  }

  function checkSpot(button) {
    const id = spots[Number(button.dataset.spot)][4];
    if (!id) {
      const cover = button.querySelector('.spot-cover');
      if (!reducedMotion.matches) cover.animate([
        {rotate: '0deg'}, {rotate: '-5deg'}, {rotate: '4deg'}, {rotate: '0deg'},
      ], {duration: 360, easing: 'ease-out'});
      return;
    }
    const animal = ANIMALS[id];
    if (!button.classList.contains('spot-found')) {
      if (round === 0) coach.complete(lesson);
      uncover(button, animal);
      if (!remaining) {
        root.querySelector('[data-action="reveal"]').disabled = true;
        advanceTimer = setTimeout(() => finishCard(button), 850);
      }
    }
    root.querySelector('[role="status"]').textContent = `${animal.name}. ${animal.call}`;
    showCall(button, animal, id);
  }

  function uncover(button, animal, assisted = false) {
    button.classList.add('spot-found');
    button.setAttribute('aria-label', `${animal.name}. Hear its call again`);
    const count = root.querySelector('.camouflage-count');
    count.querySelector('span:not(.found-dot, .shown-dot)').classList.add(assisted ? 'shown-dot' : 'found-dot');
    remaining--;
    count.setAttribute('aria-label', remaining ? `${remaining} animals to find` :
      assisted ? 'All animals visible' : 'All animals found');
  }

  function confirmReveal() {
    if (!remaining) return;
    const dialog = root.querySelector('.give-up-dialog');
    coach.hide();
    clearTimeout(clueTimer);
    audio.pause();
    dialog.addEventListener('close', () => {
      if (!dialog.isConnected) return;
      teachFind();
      scheduleClue();
    }, {once: true});
    dialog.showModal();
  }

  function revealAnimals(button) {
    if (!remaining) return;
    revealed = true;
    if (round === 0) coach.complete(lesson);
    clearTimeout(flashTimer);
    clearTimeout(clueTimer);
    audio.pause();
    root.querySelector('.camouflage-flash').replaceChildren();
    const names = [];
    for (const spot of root.querySelectorAll('.safari-spot:has(.spot-animal):not(.spot-found)')) {
      const animal = ANIMALS[spots[Number(spot.dataset.spot)][4]];
      uncover(spot, animal, true);
      const label = document.createElement('span');
      label.className = 'spot-name';
      label.setAttribute('aria-hidden', 'true');
      label.textContent = animal.name;
      spot.append(label);
      names.push(animal.name);
    }
    finishCard(button, names);
  }

  function finishCard(button, names = []) {
    const next = root.querySelector('[data-action="next"]');
    const listen = root.querySelector('[data-action="listen"]');
    const reveal = root.querySelector('[data-action="reveal"]');
    const active = document.activeElement;
    const takeFocus = active === listen || active === reveal || (active === button && button.matches(':focus-visible'));
    next.hidden = false;
    if (takeFocus) next.focus({preventScroll: true});
    listen.disabled = reveal.disabled = true;
    root.querySelector('[role="status"]').textContent = names.length ? `Here they are! ${names.join(', ')}.` :
      round === cards.length - 1 ? 'Safari complete!' : 'All found!';
    teachFind();
  }

  root.addEventListener('click', event => {
    const button = event.target.closest('[data-action], [data-spot]');
    if (!button || portrait.matches) return;
    if (button.dataset.action) actions[button.dataset.action](button);
    else checkSpot(button);
  });
  portrait.addEventListener('change', () => {
    root.querySelector('.camouflage').inert = portrait.matches;
    if (portrait.matches) {
      root.querySelector('.give-up-dialog[open]')?.close();
      audio.pause();
    }
    teachFind();
    scheduleClue();
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) audio.pause();
    scheduleClue();
  });
  window.addEventListener('keydown', event => {
    if (event.key === 'Escape' && round >= 0 && !root.querySelector('.give-up-dialog[open]')) actions.back();
  });
  window.setGameMuted = setMuted;
  window.showGameMenu = actions.back;
  const animals = [...new Set(cards.flatMap(card => card.animals))];
  const covers = [...new Set(cards.flatMap(card => card.pieces))];
  const art = [
    coachHand,
    ...['safari-opening','safari-title','hide-and-seek-badge'].map(cardArt),
    '../../games/measure-compare/assets/menu-play-gloss.webp',
    ...animals.filter(id => !sharedSprites.has(id)).map(id => cardArt('safari-' + id)),
    ...covers.filter(id => !atlasPieces.has(id)).map(id => cardArt('cover-' + id)),
    ...['check','play-button-face','play-green-face','sound-gloss','sound-muted-gloss'].map(uiArt)
  ];
  const [atlas] = await Promise.all([
    loadingArt,
    loadLaunchScene(root, art, 32, [], false),
  ]);
  document.body.classList.add('field-guide-active');
  showRound(-1, false);
  void warmAudio.then(() => Promise.all([...new Set(animals.map(id => soundClip(id, true)))]
    .filter(clip => !firstCalls.has(clip)).map(warmCall)));
}
