/** Painterly storybook animal sprites with unified expressive idle/blink/chomp overlays. */
const ART = {
  cow:   { key: 'animal-cow',   width: 300, height: 320, muzzle: [82, -62] },
  horse: { key: 'animal-horse', width: 310, height: 325, muzzle: [-105, -70] },
  pig:   { key: 'animal-pig',   width: 300, height: 300, muzzle: [-77, -35] },
};

export function makeAnimal(scene, id, x, y) {
  const art = ART[id];
  const root = scene.add.container(x, y);
  const head = scene.add.container(0, 0);
  const sprite = scene.add.image(0, 100, art.key)
    .setDisplaySize(art.width, art.height)
    .setOrigin(0.5, 1);
  head.add(sprite);

  // Subtle eye-blink container (soft vertical squish on idle/sleep)
  const eyes = scene.add.container(0, 0).setAlpha(0);
  head.add(eyes);

  // Soft open-mouth overlay, hidden until food is near or chewing
  const mouth = scene.add.container(art.muzzle[0], art.muzzle[1]);
  const mg = scene.add.graphics();
  mg.fillStyle(0x7a2638, 0.92).fillEllipse(0, 0, 24, 14);
  mg.fillStyle(0xff8294, 1).fillEllipse(0, 4, 14, 5);
  mouth.add(mg);
  mouth.setScale(1, 0.03);
  head.add(mouth);

  root.add(head);
  root.setSize(art.width + 28, art.height + 90);
  return {
    id,
    root,
    head,
    eyes,
    mouth,
    facing: id === 'cow' ? 1 : -1,
    baseHeadY: 0,
    mouthWorld() {
      return {
        x: root.x + (head.x + art.muzzle[0]) * root.scaleX,
        y: root.y + (head.y + art.muzzle[1]) * root.scaleY,
      };
    },
  };
}
