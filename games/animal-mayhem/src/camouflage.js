import {drawGuideArt, loadGuideArt, safariArtURL, uiArt} from './field-guide-art.js';
import {ANIMALS, soundClip} from './logic/ecosystemSafari.js';
import {cards} from './camouflage-cards.js';
import {exposeHiddenAnimals} from './camouflage-placement.js';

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
function cardInk([ground, , tint], id = 'safari-card-ink') {
  const digit = (color, channel) => parseInt(color.slice(channel * 2 + 1, channel * 2 + 3), 16) / 255;
  const matrix = Array.from({length: 3}, (_, channel) => {
    const dark = digit(ground, channel);
    const range = digit(tint, channel) - dark;
    return `${range * .2126} ${range * .7152} ${range * .0722} 0 ${dark}`;
  }).join(' ');
  return `<svg class="camouflage-ink" width="0" height="0" aria-hidden="true" focusable="false"><defs>
    <filter id="${id}" color-interpolation-filters="sRGB">
      <feColorMatrix type="matrix" values="${matrix} 0 0 0 1 0"></feColorMatrix>
    </filter>
  </defs></svg>`;
}

const sharedSprites = new Set(['cow', 'hen', 'pig', 'duck', 'frog', 'bird', 'bee', 'deer']);
const img = (asset, cls = '') => `<img class="${cls}" src="${safariArtURL(asset)}" alt="" draggable="false">`;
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

function openingPreview() {
  const card = cards[0];
  const [ground, light] = card.colors;
  return `${cardInk(card.colors)}
    <div class="camouflage-preview" style="--ground:${ground};--light:${light}" aria-hidden="true">
      <div class="camouflage-pattern">${cardPattern(card, 0, 7, 5)}</div>
      <div class="camouflage-preview-spot">
        <span class="camouflage-preview-bee camouflage-preview-hidden">${sprite('bee')}</span>
        ${coverArt('leaves', 'camouflage-preview-leaves')}
        <span class="camouflage-preview-ring"></span>
        <img class="camouflage-preview-hand" src="${uiArt('hand')}" alt="" draggable="false">
        <span class="camouflage-preview-bee camouflage-preview-found">${sprite('bee')}</span>
      </div>
      <span class="camouflage-preview-call">Buzz!</span>
    </div>`;
}

function openingEdges() {
  return [cards[0], cards[1]].map((card, index) => {
    const side = index ? 'right' : 'left';
    const ink = 'safari-opening-' + side;
    const animal = index ? 'bird' : 'deer';
    return `${cardInk(card.colors, ink)}
      <div class="camouflage-opening-edge edge-${side}" style="--edge-ink:url(#${ink})" aria-hidden="true">
        ${img('safari-trailhead', 'camouflage-trailhead')}
        <div class="camouflage-edge-pattern"><div class="camouflage-pattern">${cardPattern(card, index, 5, 5)}</div></div>
        <div class="camouflage-edge-animal">
          ${sprite(animal)}
          ${coverArt(card.pieces[0], 'camouflage-edge-cover')}
        </div>
      </div>`;
  }).join('');
}

export async function startCamouflage() {
  const root = document.querySelector('#game-root');
  const images = await loadGuideArt();
  const placement = new ResizeObserver(entries => {
    for (const {target} of entries) exposeHiddenAnimals(target);
  });
  const audio = new Audio();
  const portrait = matchMedia('(orientation: portrait)');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const muteKey = 'little-world:muted';
  let muted = Boolean(window.__GAME_MUTED);
  try {
    if (window.__GAME_MUTED === undefined) muted = localStorage.getItem(muteKey) === 'true';
  } catch {}

  let round = -1;
  let remaining = 0;
  let spots = [];
  let advanceTimer;
  let flashTimer;
  let clueTimer;
  const heardClues = new Set();
  let lastClue;
  const actions = {
    play: () => showRound(0),
    next: () => round === cards.length - 1 ? showRound(0) : showRound(round + 1),
    back: () => showRound(-1),
    listen: () => {
      if (muted) {
        actions.mute();
        return;
      }
      playClue(true);
      scheduleClue();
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
    return !muted && !document.hidden && !portrait.matches;
  }

  function playCall(id, volume) {
    if (!canPlaySound()) return;
    const url = new URL('../audio/' + soundClip(id) + '-call.mp3', import.meta.url).href;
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
    let unheard = [...hidden].filter(id => !heardClues.has(id));
    if (!unheard.length) {
      heardClues.clear();
      unheard = [...hidden];
    }
    const choices = unheard.length > 1 ? unheard.filter(id => id !== lastClue) : unheard;
    const id = choices[Math.floor(Math.random() * choices.length)];
    if (!id) return;
    heardClues.add(id);
    lastClue = id;
    playCall(id, .48);
  }

  function scheduleClue() {
    clearTimeout(clueTimer);
    if (!remaining || !canPlaySound()) return;
    clueTimer = setTimeout(() => {
      playClue();
      scheduleClue();
    }, 6500);
  }

  function showRound(index, focus = true) {
    placement.disconnect();
    clearTimeout(advanceTimer);
    clearTimeout(flashTimer);
    heardClues.clear();
    lastClue = undefined;
    audio.pause();
    round = index;
    const card = cards[round];
    spots = card ? cardSpots(card, round) : [];
    remaining = card?.animals.length ?? 0;
    const navigation = card
      ? '<button type="button" class="guide-button guide-icon" data-action="back" aria-label="Back to the title">‹</button>'
      : '<a class="guide-button guide-icon" aria-label="Restart game" href="./" target="_top">‹</a>';
    const lastCard = round === cards.length - 1;

    root.innerHTML = `<section class="field-guide camouflage ${card ? 'camouflage-playing' : 'camouflage-opening'}">
      <header class="guide-toolbar camouflage-toolbar">
        <div class="camouflage-back">${navigation}</div>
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
        <p class="safari-sr" role="status" aria-atomic="true"></p>`
        : `<div class="camouflage-title"><h1>Animal Safari</h1></div>
          <div class="camouflage-trailhead-art">
            ${img('safari-trailhead', 'camouflage-trailhead')}
            ${openingEdges()}
            <p class="camouflage-trailhead-label">Hide &amp; Seek</p>
            ${openingPreview()}
          </div>
          <p class="camouflage-play-hint">Listen, then tap the animal!</p>
          <button type="button" class="guide-button guide-primary camouflage-play" data-action="play">Play</button>`}
    </section>
    <section class="safari-rotate camouflage-rotate">
      <h1 class="guide-title">Hide &amp; Seek</h1>
      ${img('safari-entrance', 'rotate-art')}
      <p>Turn your screen sideways.</p>
    </section>`;
    const rendered = new Map();
    for (const canvas of root.querySelectorAll('canvas[data-art]')) {
      const {width, height} = canvas;
      const id = canvas.dataset.art;
      const previous = rendered.get(id);
      const context = canvas.getContext('2d');
      if (previous) context.drawImage(previous, 0, 0);
      else {
        drawGuideArt(context, images, id, width / 2, height / 2, width - 2, height - 2);
        rendered.set(id, canvas);
      }
    }
    const board = root.querySelector('.camouflage-card');
    if (board) {
      placement.observe(board);
      const sprites = [...board.querySelectorAll('.safari-spot:has(.spot-animal) img')];
      Promise.allSettled(sprites.map(image => image.decode())).then(() => {
        if (board.isConnected) exposeHiddenAnimals(board);
      });
    }
    root.querySelector('.camouflage').inert = portrait.matches;
    setMuted(muted);
    if (focus && !portrait.matches) root.querySelector(card ? 'h1' : '[data-action="play"]').focus({preventScroll: true});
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
    playCall(id, .68);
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
    const found = button.classList.contains('spot-found');
    if (!found) {
      button.classList.add('spot-found');
      button.setAttribute('aria-label', `${animal.name}. Hear its call again`);
      remaining--;
      const count = root.querySelector('.camouflage-count');
      count.querySelector('span:not(.found-dot)').classList.add('found-dot');
      count.setAttribute('aria-label', remaining ? `${remaining} animals to find` : 'All animals found');
      if (!remaining) {
        advanceTimer = setTimeout(() => {
          const next = root.querySelector('[data-action="next"]');
          const listen = root.querySelector('[data-action="listen"]');
          next.hidden = false;
          if (document.activeElement === listen || (document.activeElement === button && button.matches(':focus-visible'))) {
            next.focus({preventScroll: true});
          }
          listen.disabled = true;
          root.querySelector('[role="status"]').textContent =
            round === cards.length - 1 ? 'Safari complete!' : 'All found!';
        }, 850);
      }
    }
    root.querySelector('[role="status"]').textContent = `${animal.name}. ${animal.call}`;
    showCall(button, animal, id);
  }

  root.addEventListener('click', event => {
    const button = event.target.closest('[data-action], [data-spot]');
    if (!button || portrait.matches) return;
    if (button.dataset.action) actions[button.dataset.action]();
    else checkSpot(button);
  });
  portrait.addEventListener('change', () => {
    root.querySelector('.camouflage').inert = portrait.matches;
    if (portrait.matches) audio.pause();
    scheduleClue();
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) audio.pause();
    scheduleClue();
  });
  window.addEventListener('keydown', event => { if (event.key === 'Escape' && round >= 0) actions.back(); });
  window.setGameMuted = setMuted;
  window.showGameMenu = actions.back;
  document.body.classList.add('field-guide-active');
  showRound(-1, false);
}
