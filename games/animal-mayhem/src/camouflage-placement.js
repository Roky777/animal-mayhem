// Check the painted silhouettes at their actual on-screen size. Only lift the
// animal when the cover would otherwise swallow too much of it.
export function exposeHiddenAnimals(board) {
  if (!board.clientWidth) return;
  const canvas = document.createElement('canvas');
  const context = canvas.getContext('2d', {willReadFrequently: true});
  const card = board.getBoundingClientRect();

  for (const spot of board.querySelectorAll('.safari-spot:not(.spot-found):has(.spot-animal)')) {
    const animal = spot.querySelector('.spot-animal');
    const cover = spot.querySelector('.spot-cover');
    const accent = spot.querySelector('.spot-fragment');
    const pieces = [animal.firstElementChild, cover, accent].filter(Boolean);
    if (pieces.some(piece => piece instanceof HTMLImageElement && !piece.naturalWidth)) continue;

    const bounds = spot.getBoundingClientRect();
    const margin = Math.ceil(bounds.width);
    const left = bounds.left - margin;
    const top = bounds.top - margin;
    const width = Math.ceil(bounds.width) + margin * 2;
    const height = Math.ceil(bounds.height) + margin * 2;
    canvas.width = width;
    canvas.height = height;
    context.beginPath();
    context.rect(card.left - left, card.top - top, card.width, card.height);
    context.clip();

    const covers = [cover, accent].filter(Boolean);
    for (const piece of covers) {
      context.save();
      context.translate(margin + piece.offsetLeft + piece.offsetWidth / 2,
        margin + piece.offsetTop + piece.offsetHeight / 2);
      const angle = parseFloat(getComputedStyle(piece).rotate) || 0;
      context.rotate(angle * Math.PI / 180);
      if (piece === cover && spot.matches('.spot-grass, .spot-waterline')) {
        context.beginPath();
        context.rect(-piece.offsetWidth / 2, -piece.offsetHeight / 2, piece.offsetWidth * .92, piece.offsetHeight);
        context.clip();
      }
      drawContained(context, piece, -piece.offsetWidth / 2, -piece.offsetHeight / 2, piece.offsetWidth, piece.offsetHeight);
      context.restore();
    }
    const coverAlpha = context.getImageData(0, 0, width, height).data;
    const animalWidth = animal.offsetWidth;
    const animalHeight = animal.offsetHeight;
    const tuckX = parseFloat(spot.style.getPropertyValue('--tuck-x')) / 100;
    const tuckY = parseFloat(spot.style.getPropertyValue('--tuck-y')) / 100;
    const x = margin + (bounds.width - animalWidth) / 2 + animalWidth * tuckX;
    const y = margin + animal.offsetTop + animalHeight * tuckY;
    let best = {dx: 0, rise: 0, visible: 0};
    const minimum = Math.max(20, animalWidth * animalHeight * .08);
    const maxRise = Math.ceil(animalHeight * .68);
    const step = Math.max(2, Math.floor(animalHeight / 12));
    const side = Number(spot.style.getPropertyValue('--lean')) * Math.round(animalWidth * .25);

    search: for (let rise = 0; rise <= maxRise; rise += step) {
      for (const dx of [0, side, -side]) {
        context.clearRect(0, 0, width, height);
        drawContained(context, pieces[0], x + dx, y - rise, animalWidth, animalHeight);
        const alpha = context.getImageData(0, 0, width, height).data;
        let visible = 0;
        for (let i = 3; i < alpha.length; i += 4) {
          if (alpha[i] > 192 && coverAlpha[i] < 96) visible++;
        }
        if (visible > best.visible) best = {dx, rise, visible};
        if (visible >= minimum) break search;
      }
    }
    animal.style.setProperty('--peek-x', best.dx + 'px');
    animal.style.setProperty('--peek-up', best.rise + 'px');
  }
}

function drawContained(context, source, x, y, width, height) {
  const sourceWidth = source.naturalWidth ?? source.width;
  const sourceHeight = source.naturalHeight ?? source.height;
  const scale = Math.min(width / sourceWidth, height / sourceHeight);
  const drawWidth = sourceWidth * scale;
  const drawHeight = sourceHeight * scale;
  context.drawImage(source, x + (width - drawWidth) / 2, y + (height - drawHeight) / 2, drawWidth, drawHeight);
}
