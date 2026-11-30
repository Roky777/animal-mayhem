/**
 * Unified character animation rig for all storybook animals:
 * - Soft contact shadow
 * - Idle: breathing, blinking every few seconds, small sway
 * - Reactions: happy (jump, sparkle eyes, clap/wiggle), thinking (head tilt),
 *   encouraging (gentle nod + heart after a miss — never sad or angry)
 * - Drag tracking: looks toward what the child is dragging
 */
import { addContactShadow } from './uiHelpers.js';

export function attachCharacterRig(scene, sprite, shadowWidth = 150) {
  if (!sprite || !sprite.scene) return null;
  const baseX = sprite.x;
  const baseY = sprite.y;
  const baseSX = sprite.scaleX;
  const baseSY = sprite.scaleY;
  const shadow = addContactShadow(scene, baseX, baseY + (sprite.displayHeight || 180) * 0.44, shadowWidth, Math.max(1, (sprite.depth || 10) - 1));

  let busy = false;
  let looking = false;

  // 1. Idle breathing + small sway
  const breathTween = scene.tweens.add({
    targets: sprite,
    scaleY: baseSY * 1.032,
    scaleX: baseSX * 0.985,
    angle: { from: -1.8, to: 1.8 },
    duration: 1500 + Math.random() * 500,
    yoyo: true,
    repeat: -1,
    ease: 'Sine.easeInOut',
  });

  // 2. Periodic blink every few seconds
  const scheduleBlink = () => {
    if (!sprite.active) return;
    scene.time.delayedCall(2200 + Math.random() * 2600, () => {
      if (!sprite.active) return;
      if (!busy && !looking) {
        scene.tweens.add({
          targets: sprite,
          scaleY: baseSY * 0.94,
          duration: 75,
          yoyo: true,
          onComplete: () => { if (sprite.active && !busy) sprite.setScale(baseSX, baseSY); },
        });
      }
      scheduleBlink();
    });
  };
  scheduleBlink();

  const rig = {
    sprite,
    shadow,
    lookAt(dx) {
      if (busy || !sprite.active) return;
      looking = true;
      const tilt = Math.max(-9, Math.min(9, (dx - sprite.x) * 0.03));
      sprite.angle = tilt;
    },
    relaxLook() {
      looking = false;
      if (!busy && sprite.active) sprite.angle = 0;
    },
    think() {
      if (busy || !sprite.active) return;
      scene.tweens.add({
        targets: sprite,
        angle: 7,
        duration: 280,
        yoyo: true,
        hold: 260,
        ease: 'Sine.easeInOut',
      });
    },
    happy() {
      if (!sprite.active) return;
      busy = true;
      breathTween.pause();
      // Sparkle eyes!
      for (let i = 0; i < 3; i++) {
        const sp = scene.add.text(sprite.x + (i - 1) * 28, sprite.y - (sprite.displayHeight || 180) * 0.25, '✦', {
          fontSize: '30px', color: '#ffe86b',
        }).setOrigin(0.5).setDepth((sprite.depth || 20) + 50);
        scene.tweens.add({
          targets: sp, y: sp.y - 55, alpha: 0, scale: 1.4, duration: 680, delay: i * 60,
          onComplete: () => sp.destroy(),
        });
      }
      // Jump + happy clap-wiggle
      scene.tweens.add({
        targets: sprite, y: baseY - 56, duration: 170, yoyo: true, repeat: 1, ease: 'Quad.easeOut',
        onComplete: () => { if (sprite.active) sprite.y = baseY; },
      });
      scene.tweens.add({
        targets: sprite, angle: { from: -10, to: 10 }, duration: 105, yoyo: true, repeat: 3,
        onComplete: () => {
          busy = false;
          if (sprite.active) {
            sprite.angle = 0;
            sprite.setScale(baseSX, baseSY);
            breathTween.resume();
          }
        },
      });
    },
    encourage() {
      if (!sprite.active) return;
      busy = true;
      // Warm gentle nod + encouraging heart (never sad or angry!)
      const heart = scene.add.text(sprite.x, sprite.y - (sprite.displayHeight || 180) * 0.42, '♥', {
        fontSize: '34px', color: '#ff7aa2',
      }).setOrigin(0.5).setDepth((sprite.depth || 20) + 50);
      scene.tweens.add({
        targets: heart, y: heart.y - 65, alpha: 0, scale: 1.3, duration: 760,
        onComplete: () => heart.destroy(),
      });
      scene.tweens.add({
        targets: sprite, y: baseY + 12, duration: 140, yoyo: true, repeat: 1, ease: 'Sine.easeInOut',
        onComplete: () => {
          busy = false;
          if (sprite.active) sprite.y = baseY;
        },
      });
    },
    destroy() {
      breathTween.stop();
      if (shadow && shadow.active) shadow.destroy();
    },
  };

  sprite.on('destroy', () => rig.destroy());
  return rig;
}
