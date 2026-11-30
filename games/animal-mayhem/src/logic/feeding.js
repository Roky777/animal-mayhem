/**
 * Pure feeding / tree logic for Little Wild World.
 * No window, document or lib access — safe to unit test in node.
 */

/** How many treats each animal eats before a "full" reaction (burp + roll). */
export const FULL_AT = 3;

/** Food preferences per animal. 'love' > 'like' > 'nope'. */
export const FOOD_PREFS = {
  cow: { apple: 'like' },
  horse: { apple: 'love' },
  pig: { apple: 'love' },
};

export function createAnimal(id, x, y) {
  return { id, x, y, eaten: 0, lastReaction: null };
}

/**
 * Feed a food to an animal. Mutates the animal and returns the reaction name:
 *  'love'  – big happy chomp
 *  'like'  – normal chomp
 *  'nope'  – turns head away, food bounces off
 *  'full'  – this bite filled it up: burp! (counter resets)
 */
export function feed(animal, food) {
  const pref = (FOOD_PREFS[animal.id] && FOOD_PREFS[animal.id][food]) || 'nope';
  if (pref === 'nope') {
    animal.lastReaction = 'nope';
    return 'nope';
  }
  animal.eaten += 1;
  if (animal.eaten >= FULL_AT) {
    animal.eaten = 0;
    animal.lastReaction = 'full';
    return 'full';
  }
  animal.lastReaction = pref;
  return pref;
}

/** Find the nearest animal whose mouth area contains the point, or null. */
export function findDropTarget(px, py, animals, radius = 130) {
  let best = null;
  let bestD = radius * radius;
  for (const a of animals) {
    const dx = a.x - px;
    const dy = a.y - py;
    const d = dx * dx + dy * dy;
    if (d <= bestD) {
      bestD = d;
      best = a;
    }
  }
  return best;
}

/** Tree state: how many apples hang on it, regrowing over time. */
export function createTree(maxApples = 5) {
  return { apples: maxApples, maxApples, regrow: 0 };
}

/**
 * Shake the tree. Returns how many apples fall (0 or 1), respecting a cap on
 * how many apples may lie on the ground at once.
 */
export function shakeTree(tree, applesOnGround, groundCap = 6) {
  if (tree.apples <= 0 || applesOnGround >= groundCap) return 0;
  tree.apples -= 1;
  return 1;
}

/** Advance regrowth; one apple regrows every `every` seconds. Returns apples grown. */
export function growTree(tree, dt, every = 2.5) {
  if (tree.apples >= tree.maxApples) {
    tree.regrow = 0;
    return 0;
  }
  tree.regrow += dt;
  let grown = 0;
  while (tree.regrow >= every && tree.apples < tree.maxApples) {
    tree.regrow -= every;
    tree.apples += 1;
    grown += 1;
  }
  return grown;
}

/** Clamp frame delta (seconds). */
export function clampDt(dt) {
  if (!(dt > 0)) return 0;
  return Math.min(dt, 0.11);
}
