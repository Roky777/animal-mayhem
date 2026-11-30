/** Shared picture-book UI helpers: painted wood/paper buttons, contact shadows, atmosphere & cues. */

export const DISPLAY_FONT = "'Fredoka', 'Trebuchet MS', sans-serif";

// Fit painted characters inside their touch area without stretching their faces.
export function fitArtwork(image, width, height) {
  const frame = image.frame;
  const scale = Math.min(width / frame.realWidth, height / frame.realHeight);
  return image.setDisplaySize(frame.realWidth * scale, frame.realHeight * scale);
}

const UI_ASSETS = [
  ['ui-fg-frame', 'ui_fg_frame'],
  ['ui-btn-green', 'ui_btn_green'],
  ['ui-btn-blue', 'ui_btn_blue'],
  ['ui-btn-orange', 'ui_btn_orange'],
  ['ui-card-paper', 'ui_card_paper'],
  ['ui-speaker', 'ui_speaker'],
  ['ui-home', 'ui_home'],
  ['ui-basket', 'ui_basket'],
  ['ui-slot-frame', 'ui_slot_frame'],
  ['ui-wood-sign', 'ui_wood_sign'],
  ['ui-speech-bubble', 'ui_speech_bubble'],
  ['ui-token-paw', 'ui_token_paw'],
  ['prop-rock', 'prop_rock'],
  ['habitat-storybook-map', 'habitat_storybook_map'],
  ['scrapbook-spread', 'scrapbook_spread'],
];

export function preloadUiArt(scene) {
  for (const [key, id] of UI_ASSETS) {
    const a = window.lib?.getAsset?.(id);
    if (a?.url && !scene.textures.exists(key)) scene.load.image(key, a.url);
  }
}

export function addContactShadow(scene, x, y, width = 140, depth = 9) {
  return scene.add.ellipse(x, y, width, Math.max(18, width * 0.22), 0x2b1d12, 0.24).setDepth(depth);
}

export function addAtmosphere(scene) {
  // Soft warm sunlight rays slowly shifting from upper right
  const rays = scene.add.graphics().setDepth(-5);
  rays.fillStyle(0xfff4c2, 0.09);
  rays.fillTriangle(720, -40, 320, -40, 60, 980);
  rays.fillStyle(0xfff4c2, 0.06);
  rays.fillTriangle(720, 80, 520, -20, 290, 1080);
  scene.tweens.add({
    targets: rays, x: { from: -24, to: 24 }, alpha: { from: 0.75, to: 1 },
    duration: 5500, yoyo: true, repeat: -1, ease: 'Sine.easeInOut',
  });

  // Small background fluttering butterfly / bird detail drifting gently
  const bfly = scene.add.text(-30, 220 + Math.random() * 140, '🦋', { fontSize: '26px' }).setAlpha(0.7).setDepth(-3);
  scene.tweens.add({
    targets: bfly, x: 760, y: bfly.y - 45, duration: 14000, repeat: -1, delay: 800,
    onRepeat: () => { bfly.x = -30; bfly.y = 200 + Math.random() * 180; },
  });
  scene.tweens.add({ targets: bfly, angle: { from: -10, to: 10 }, duration: 280, yoyo: true, repeat: -1 });

  // Floating sunlit dust motes
  for (let i = 0; i < 10; i++) {
    const mx = 60 + Math.random() * 600;
    const my = 120 + Math.random() * 980;
    const mote = scene.add.circle(mx, my, 3 + Math.random() * 4, 0xfff6c7, 0.45).setDepth(85);
    scene.tweens.add({
      targets: mote,
      x: mx + (Math.random() - 0.5) * 60,
      y: my - 40 - Math.random() * 50,
      alpha: { from: 0.15, to: 0.65 },
      duration: 2800 + Math.random() * 2400,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
      delay: Math.random() * 1200,
    });
  }

  // Softly blurred foreground foliage frame with subtle sway
  if (scene.textures.exists('ui-fg-frame')) {
    const fg = scene.add.image(360, 640, 'ui-fg-frame').setDisplaySize(720, 1280).setDepth(90).setAlpha(0.88);
    scene.tweens.add({
      targets: fg, scaleX: fg.scaleX * 1.018, scaleY: fg.scaleY * 1.018,
      duration: 3800, yoyo: true, repeat: -1, ease: 'Sine.easeInOut',
    });
  }
}

export function addMistAndRipples(scene, theme = 'pond') {
  // Soft drifting morning mist bands
  for (let i = 0; i < 3; i++) {
    const mist = scene.add.ellipse(180 + i * 200, 340 + i * 90, 420, 95, 0xfff8e8, 0.14).setDepth(-4);
    scene.tweens.add({
      targets: mist, x: mist.x + (i % 2 === 0 ? 70 : -70), alpha: { from: 0.08, to: 0.2 },
      duration: 6000 + i * 1200, yoyo: true, repeat: -1, ease: 'Sine.easeInOut',
    });
  }
  // Gentle expanding water ripples on pond / river
  const rippleSpots = theme === 'pond'
    ? [{ x: 240, y: 660 }, { x: 460, y: 760 }, { x: 320, y: 920 }]
    : [{ x: 610, y: 690 }, { x: 580, y: 780 }];
  rippleSpots.forEach((rp, idx) => {
    const ring = scene.add.ellipse(rp.x, rp.y, 44, 16, 0xffffff, 0).setStrokeStyle(3, 0xe8fbff, 0.45).setDepth(-2);
    scene.tweens.add({
      targets: ring, scaleX: 2.3, scaleY: 2.1, alpha: { from: 0.55, to: 0 },
      duration: 2400, delay: idx * 700, repeat: -1, ease: 'Sine.easeOut',
    });
  });
}

export function drawPhotoCorners(scene, x, y, w, h, depth = 13) {
  const g = scene.add.graphics().setDepth(depth);
  const lx = x - w / 2;
  const rx = x + w / 2;
  const ty = y - h / 2;
  const by = y + h / 2;
  const c = 22;
  g.fillStyle(0x4a311c, 0.88);
  g.fillTriangle(lx, ty, lx + c, ty, lx, ty + c);
  g.fillTriangle(rx, ty, rx - c, ty, rx, ty + c);
  g.fillTriangle(lx, by, lx + c, by, lx, by - c);
  g.fillTriangle(rx, by, rx - c, by, rx, by - c);
  // Small masking tape strip at top center
  g.fillStyle(0xf2e2ba, 0.82).fillRoundedRect(x - 26, ty - 8, 52, 16, 3);
  return g;
}

export function enterSceneWithCameraPush(scene) {
  const cam = scene.cameras?.main;
  if (!cam) return;
  cam.setZoom(0.97);
  scene.tweens.add({ targets: cam, zoom: 1, duration: 520, ease: 'Sine.easeOut' });
  const veil = scene.add.rectangle(360, 640, 720, 1280, 0xfff3d6, 0.45).setDepth(240);
  scene.tweens.add({ targets: veil, alpha: 0, duration: 360, ease: 'Sine.easeOut', onComplete: () => veil.destroy() });
}

export function staggerPopIn(scene, objects = []) {
  objects.filter(Boolean).forEach((obj, i) => {
    const sx = obj.scaleX || 1;
    const sy = obj.scaleY || 1;
    obj.setScale(sx * 0.72, sy * 0.72).setAlpha(0.1);
    scene.tweens.add({
      targets: obj, scaleX: sx, scaleY: sy, alpha: 1,
      duration: 280, delay: i * 45, ease: 'Back.easeOut',
    });
  });
}

export function glowDropZones(scene, targets = []) {
  return targets.filter(Boolean).map((t) => createGlowRing(scene, t.x, t.y, 92, 9));
}

export function clearDropZoneGlows(rings = []) {
  rings.forEach((r) => { if (r && r.active) r.destroy(); });
}

export function transitionToScene(scene, targetScene, data = {}, theme = 'farm') {
  const color = theme === 'jungle' ? 0x2a6e4e : theme === 'pond' ? 0x2f88a8 : 0x5c9449;
  const curtain = scene.add.rectangle(-360, 640, 760, 1280, color, 0.94).setDepth(300);
  scene.tweens.add({
    targets: curtain, x: 360, duration: 260, ease: 'Sine.easeInOut',
    onComplete: () => scene.scene.start(targetScene, data),
  });
}

export function drawPaintedButton(scene, x, y, w, h, text, variant = 'green', fn = () => {}, fontSize = 34, depth = 30) {
  const key = variant === 'blue' ? 'ui-btn-blue' : variant === 'orange' ? 'ui-btn-orange' : 'ui-btn-green';
  const shadow = addContactShadow(scene, x, y + h * 0.44, w * 0.86, depth - 1);
  let bg;
  if (scene.textures.exists(key)) {
    bg = scene.add.image(x, y, key).setDisplaySize(w, h).setDepth(depth);
  } else {
    bg = scene.add.graphics().setDepth(depth);
    bg.fillStyle(variant === 'blue' ? 0x3b8ec4 : variant === 'orange' ? 0xe58e26 : 0x54a959, 1)
      .fillRoundedRect(x - w / 2, y - h / 2, w, h, 30);
  }
  const label = scene.add.text(x, y - 2, text, {
    fontFamily: DISPLAY_FONT, fontSize: `${fontSize}px`, fontStyle: 'bold',
    color: '#fffaf0', align: 'center', stroke: '#3a2b1c', strokeThickness: fontSize > 36 ? 7 : 5,
    shadow: { color: '#1f160e', blur: 4, offsetX: 0, offsetY: 3, fill: true },
  }).setOrigin(0.5).setDepth(depth + 1);

  const zone = scene.add.zone(x, y, w, h).setDepth(depth + 2).setInteractive({ useHandCursor: true });
  zone.on('pointerdown', () => {
    scene.tweens.add({ targets: [bg, label], y: '+=4', scaleX: 0.95, scaleY: 0.95, duration: 75, yoyo: true });
    fn();
  });
  return { bg, label, zone, shadow };
}

export function createWoodProgressBar(scene, total, y = 56, depth = 100) {
  const gap = total >= 8 ? 48 : 62;
  const barW = Math.max(250, total * gap + 76);
  if (scene.textures.exists('ui-wood-sign')) {
    scene.add.image(360, y, 'ui-wood-sign').setDisplaySize(barW, 80).setDepth(depth);
  } else {
    scene.add.graphics().setDepth(depth).fillStyle(0x7c532c, 0.92).fillRoundedRect(360 - barW / 2, y - 34, barW, 68, 28);
  }
  const tokens = [];
  const startX = 360 - ((total - 1) * gap) / 2;
  const size = total >= 8 ? 38 : 46;
  for (let i = 0; i < total; i++) {
    const tx = startX + i * gap;
    let tok;
    if (scene.textures.exists('ui-token-paw')) {
      tok = scene.add.image(tx, y, 'ui-token-paw').setDisplaySize(size, size).setAlpha(0.32).setDepth(depth + 1);
      tok.baseScaleX = tok.scaleX;
      tok.baseScaleY = tok.scaleY;
    } else {
      tok = scene.add.circle(tx, y, 12, 0xffe46b, 0.3).setDepth(depth + 1);
      tok.baseScaleX = 1;
      tok.baseScaleY = 1;
    }
    tokens.push(tok);
  }
  return {
    tokens,
    fill(index) {
      const t = tokens[index];
      if (!t) return;
      t.setAlpha(1);
      scene.tweens.add({
        targets: t, scaleX: t.baseScaleX * 1.32, scaleY: t.baseScaleY * 1.32,
        duration: 180, yoyo: true, ease: 'Back.easeOut',
      });
    },
  };
}

export function createDraggableTile(scene, x, y, w, h, artKey, labelText = '', depth = 20) {
  const shadow = addContactShadow(scene, x, y + h * 0.48, w * 0.85, depth - 1);
  const tile = scene.add.container(x, y).setDepth(depth);
  const bg = scene.textures.exists('ui-card-paper')
    ? scene.add.image(0, 0, 'ui-card-paper').setDisplaySize(w, h)
    : scene.add.graphics().fillStyle(0xfff5dc, 1).fillRoundedRect(-w / 2, -h / 2, w, h, 24);
  tile.add(bg);

  const imgSize = labelText ? Math.min(w, h) * 0.72 : Math.min(w, h) * 0.8;
  const img = scene.add.image(0, labelText ? -h * 0.08 : 0, artKey).setDisplaySize(imgSize, imgSize);
  tile.add(img);

  if (labelText) {
    const lbl = scene.add.text(0, h * 0.36, labelText, {
      fontFamily: DISPLAY_FONT, fontSize: '20px', fontStyle: 'bold',
      color: '#463322', align: 'center',
    }).setOrigin(0.5);
    tile.add(lbl);
  }

  tile.setSize(w, h).setInteractive({ useHandCursor: true });
  scene.input.setDraggable(tile);
  tile.homeX = x;
  tile.homeY = y;
  tile.shadow = shadow;
  tile.lift = () => {
    tile.setDepth(60);
    scene.tweens.add({ targets: tile, scale: 1.1, angle: -4, duration: 110, ease: 'Quad.easeOut' });
    scene.tweens.add({ targets: shadow, scaleX: 1.24, scaleY: 1.24, alpha: 0.34, duration: 110 });
  };
  tile.syncShadow = () => {
    shadow.setPosition(tile.x + 4, tile.y + h * 0.54);
  };
  tile.settle = () => {
    tile.setDepth(depth);
    scene.tweens.add({ targets: tile, scale: 1, angle: 0, duration: 160, ease: 'Back.easeOut' });
    scene.tweens.add({ targets: shadow, x: tile.homeX, y: tile.homeY + h * 0.48, scaleX: 1, scaleY: 1, alpha: 0.24, duration: 200 });
  };
  return tile;
}

export function createDropSlot(scene, x, y, size = 136, active = false, depth = 12) {
  addContactShadow(scene, x, y + size * 0.45, size * 0.85, depth - 1);
  const frame = scene.textures.exists('ui-slot-frame')
    ? scene.add.image(x, y, 'ui-slot-frame').setDisplaySize(size, size).setDepth(depth)
    : scene.add.graphics().setDepth(depth).fillStyle(0xfff5dc, 0.7).fillRoundedRect(x - size / 2, y - size / 2, size, size, 22);
  if (active && scene.textures.exists('ui-slot-frame')) {
    const sx = frame.scaleX;
    const sy = frame.scaleY;
    scene.tweens.add({
      targets: frame, scaleX: sx * 1.05, scaleY: sy * 1.05, alpha: { from: 0.85, to: 1 },
      duration: 720, yoyo: true, repeat: -1, ease: 'Sine.easeInOut',
    });
  }
  return frame;
}

export function createSortBasket(scene, x, y, w, h, iconKey, badgeText = '', depth = 12) {
  addContactShadow(scene, x, y + h * 0.42, w * 0.84, depth - 1);
  const basket = scene.textures.exists('ui-basket')
    ? scene.add.image(x, y + 18, 'ui-basket').setDisplaySize(w, h * 0.82).setDepth(depth)
    : scene.add.graphics().setDepth(depth).fillStyle(0xb57b3c, 0.92).fillRoundedRect(x - w / 2, y - h / 2, w, h, 28);
  const parts = [basket];
  if (iconKey && scene.textures.exists(iconKey)) {
    const ic = scene.add.image(x, y - 34, iconKey).setDisplaySize(w * 0.46, w * 0.46).setDepth(depth + 1);
    parts.push(ic);
  }
  if (badgeText) {
    const sign = scene.textures.exists('ui-wood-sign')
      ? scene.add.image(x, y + h * 0.36, 'ui-wood-sign').setDisplaySize(w * 0.76, 46).setDepth(depth + 2)
      : scene.add.graphics().setDepth(depth + 2);
    const lbl = scene.add.text(x, y + h * 0.36, badgeText, {
      fontFamily: DISPLAY_FONT, fontSize: '22px', fontStyle: 'bold', color: '#fff8df',
      stroke: '#3a2b1c', strokeThickness: 4,
    }).setOrigin(0.5).setDepth(depth + 3);
    parts.push(sign, lbl);
  }
  const zone = scene.add.zone(x, y, w, h).setDepth(depth + 4);
  return { basket, zone, parts };
}

export function dropIntoBasket(scene, obj, target) {
  if (!obj || !target) return;
  if (obj.shadow) obj.shadow.setVisible(false);
  scene.tweens.add({
    targets: obj, x: target.x, y: target.y - 12, scale: 0.42, alpha: 0,
    duration: 240, ease: 'Quad.easeIn',
  });
}

export function createSpeechBubble(scene, x, y, w, h, text, depth = 12) {
  addContactShadow(scene, x, y + h * 0.44, w * 0.8, depth - 1);
  const bg = scene.textures.exists('ui-speech-bubble')
    ? scene.add.image(x, y, 'ui-speech-bubble').setDisplaySize(w, h).setDepth(depth)
    : scene.add.graphics().setDepth(depth).fillStyle(0xfff5dc, 0.96).fillRoundedRect(x - w / 2, y - h / 2, w, h, 30);
  const txt = scene.add.text(x, y - 10, text, {
    fontFamily: DISPLAY_FONT, fontSize: '23px', fontStyle: 'bold',
    color: '#3b2b1c', align: 'center', wordWrap: { width: w * 0.78 },
  }).setOrigin(0.5).setDepth(depth + 1);
  return [bg, txt];
}

export function drawPaperCard(scene, x, y, w, h, depth = 12) {
  addContactShadow(scene, x, y + h * 0.48, w * 0.88, depth - 1);
  if (scene.textures.exists('ui-card-paper')) {
    return scene.add.image(x, y, 'ui-card-paper').setDisplaySize(w, h).setDepth(depth);
  }
  const g = scene.add.graphics().setDepth(depth);
  g.fillStyle(0xfff5dc, 0.96).fillRoundedRect(x - w / 2, y - h / 2, w, h, 28);
  return g;
}

export function drawSpeakerButton(scene, x, y, onTap, depth = 100) {
  addContactShadow(scene, x, y + 48, 96, depth - 1);
  let btn;
  if (scene.textures.exists('ui-speaker')) {
    btn = scene.add.image(x, y, 'ui-speaker').setDisplaySize(118, 118).setDepth(depth);
  } else {
    btn = scene.add.graphics().setDepth(depth);
    btn.fillStyle(0xf0932b, 1).fillCircle(x, y, 54);
  }
  const zone = scene.add.zone(x, y, 126, 126).setDepth(depth + 2).setInteractive({ useHandCursor: true });
  zone.on('pointerdown', onTap);
  return { btn, zone };
}

export function drawHomeButton(scene, onTap, depth = 120) {
  const x = 72;
  const y = 1204;
  addContactShadow(scene, x, y + 44, 86, depth - 1);
  let btn;
  if (scene.textures.exists('ui-home')) {
    btn = scene.add.image(x, y, 'ui-home').setDisplaySize(108, 108).setDepth(depth);
  } else {
    btn = scene.add.graphics().setDepth(depth);
    btn.fillStyle(0x3a8c66, 1).fillCircle(x, y, 48);
  }
  const zone = scene.add.zone(x, y, 112, 112).setDepth(depth + 1).setInteractive({ useHandCursor: true });
  zone.on('pointerdown', () => {
    scene.tweens.add({ targets: btn, scaleX: btn.scaleX * 0.94, scaleY: btn.scaleY * 0.94, duration: 70, yoyo: true });
    onTap();
  });
  return { btn, zone };
}

export function createGlowRing(scene, x, y, radius = 85, depth = 12) {
  const ring = scene.add.graphics().setDepth(depth);
  ring.lineStyle(8, 0xffe97d, 0.9).strokeCircle(0, 0, radius);
  ring.lineStyle(18, 0xfff8c4, 0.28).strokeCircle(0, 0, radius + 6);
  ring.setPosition(x, y);
  scene.tweens.add({
    targets: ring, scale: { from: 0.92, to: 1.12 }, alpha: { from: 0.95, to: 0.35 },
    duration: 760, yoyo: true, repeat: -1, ease: 'Sine.easeInOut',
  });
  return ring;
}

export function createGhostTap(scene, x, y, depth = 130) {
  if (!scene.textures.exists('ghost-hand')) return null;
  const hand = scene.add.image(x + 28, y + 36, 'ghost-hand')
    .setDisplaySize(96, 96).setAlpha(0.88).setDepth(depth);
  const tween = scene.tweens.add({
    targets: hand, x: x + 12, y: y + 18, scaleX: hand.scaleX * 0.88, scaleY: hand.scaleY * 0.88,
    duration: 460, yoyo: true, repeat: -1, ease: 'Sine.easeInOut',
  });
  return {
    hand,
    stop() { tween.stop(); hand.destroy(); },
  };
}

export function createGhostDrag(scene, x0, y0, x1, y1, depth = 130) {
  if (!scene.textures.exists('ghost-hand')) return null;
  const hand = scene.add.image(x0 + 24, y0 + 28, 'ghost-hand')
    .setDisplaySize(96, 96).setAlpha(0.9).setDepth(depth);
  const tween = scene.tweens.chain({
    targets: hand,
    loop: -1,
    tweens: [
      { x: x0 + 24, y: y0 + 28, alpha: 0.9, duration: 180 },
      { x: x1 + 24, y: y1 + 28, alpha: 0.88, duration: 920, ease: 'Sine.easeInOut' },
      { alpha: 0, duration: 240 },
      { x: x0 + 24, y: y0 + 28, alpha: 0, duration: 120 },
    ],
  });
  return {
    hand,
    stop() { if (tween) tween.stop(); hand.destroy(); },
  };
}

export function launchConfetti(scene, x = 360, y = 420, count = 24, depth = 160, theme = 'farm') {
  const palettes = {
    farm: [0xffe46b, 0xff6b6b, 0x6ab04c, 0xf0932b, 0xfff5dc],
    jungle: [0x54d17a, 0xffe46b, 0x20bf6b, 0xf0932b, 0xa3cb38],
    pond: [0x4bcffa, 0xff85a2, 0xfff8df, 0xffe46b, 0x70a1ff],
  };
  const colors = palettes[theme] || palettes.farm;
  for (let i = 0; i < count; i++) {
    const color = colors[i % colors.length];
    const isLeaf = i % 3 === 0;
    const piece = isLeaf
      ? scene.add.ellipse(x, y, 16, 9, color).setDepth(depth)
      : scene.add.rectangle(x, y, 14, 10, color).setDepth(depth);
    const angle = Math.random() * Math.PI * 2;
    const speed = 140 + Math.random() * 220;
    const tx = x + Math.cos(angle) * speed;
    const ty = y + Math.sin(angle) * speed + 180;
    scene.tweens.add({
      targets: piece,
      x: tx,
      y: ty,
      angle: 260 + Math.random() * 360,
      alpha: { from: 1, to: 0 },
      duration: 900 + Math.random() * 350,
      ease: 'Quad.easeOut',
      onComplete: () => piece.destroy(),
    });
  }
}

export function flyStarsToBar(scene, count = 3, chimeFn = () => {}) {
  for (let i = 0; i < count; i++) {
    const star = scene.add.text(280 + i * 80, 440, '★', {
      fontFamily: DISPLAY_FONT, fontSize: '46px', color: '#ffe46b', stroke: '#3a2b1c', strokeThickness: 4,
    }).setOrigin(0.5).setDepth(170);
    scene.tweens.add({
      targets: star,
      x: 360 + (i - 1) * 56,
      y: 56,
      scale: 0.65,
      alpha: { from: 1, to: 0.2 },
      duration: 540,
      delay: 220 + i * 180,
      ease: 'Quad.easeIn',
      onStart: () => chimeFn(i),
      onComplete: () => star.destroy(),
    });
  }
}

export function showScrapbookSparkle(scene, found, total, depth = 165) {
  const x = 606;
  const y = 56;
  const pill = scene.textures.exists('ui-btn-blue')
    ? scene.add.image(x, y, 'ui-btn-blue').setDisplaySize(172, 62).setDepth(depth)
    : scene.add.graphics().setDepth(depth).fillStyle(0x3b8ec4, 0.96).fillRoundedRect(x - 84, y - 28, 168, 56, 28);
  const txt = scene.add.text(x, y - 2, `★ ${found} / ${total}`, {
    fontFamily: DISPLAY_FONT, fontSize: '23px', fontStyle: 'bold', color: '#fff8df',
    stroke: '#274963', strokeThickness: 4,
  }).setOrigin(0.5).setDepth(depth + 1);
  scene.tweens.add({
    targets: [pill, txt], y: '-=8', duration: 240, yoyo: true, repeat: 1,
    onComplete: () => {
      scene.tweens.add({
        targets: [pill, txt], alpha: 0, duration: 400, delay: 700,
        onComplete: () => { pill.destroy(); txt.destroy(); },
      });
    },
  });
}
