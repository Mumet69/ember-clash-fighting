// A simple CPU opponent for the demo and for a lone player: it walks
// into range, picks a move, sometimes blocks and sometimes jumps, all
// from a seeded RNG so the demo fight plays the same way every load.

import { makeRng, pick, range } from './random.js';

export class Brain {
  constructor(seed) {
    this.reset(seed);
  }

  reset(seed) {
    this.rng = makeRng(seed);
    this.cooldown = 0;
    this.plan = 'approach';
    this.planT = 0;
  }

  // Returns an intent shaped like the keyboard's, for one frame.
  intent(me, foe) {
    const rng = this.rng;
    const dist = Math.abs(foe.x - me.x);
    const towardFoe = foe.x > me.x;
    const intent = {
      left: false, right: false, jump: false, block: false,
      attack: null, leftTap: false, rightTap: false, anyKey: false,
    };
    if (this.cooldown > 0) { this.cooldown--; return intent; }
    if (this.planT-- <= 0) {
      if (dist > 240) this.plan = 'approach';
      else if (dist > 120) this.plan = pick(rng, ['approach', 'approach', 'poke', 'jump-in']);
      else this.plan = pick(rng, ['poke', 'poke', 'heavy', 'sweep', 'retreat', 'block']);
      this.planT = Math.floor(range(rng, 14, 42));
    }
    if (foe.state === 'attack' && rng() < 0.3) intent.block = true;
    switch (this.plan) {
      case 'approach':
        intent[towardFoe ? 'right' : 'left'] = true;
        if (rng() < 0.02) intent.jump = true;
        break;
      case 'retreat':
        intent[towardFoe ? 'left' : 'right'] = true;
        break;
      case 'poke':
        intent.attack = dist < 130 ? pick(rng, ['jab', 'jab', 'heavy']) : null;
        if (!intent.attack) intent[towardFoe ? 'right' : 'left'] = true;
        break;
      case 'heavy':
        intent.attack = 'heavy';
        break;
      case 'sweep':
        intent.attack = 'sweep';
        break;
      case 'jump-in':
        intent.jump = true;
        intent[towardFoe ? 'right' : 'left'] = true;
        break;
      case 'block':
        intent.block = true;
        break;
      default:
        break;
    }
    if (intent.attack) this.cooldown = Math.floor(range(rng, 18, 40));
    if (me.meter >= 50 && dist < 220 && rng() < 0.25) intent.attack = 'special';
    return intent;
  }
}
