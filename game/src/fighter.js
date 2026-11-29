// One fighter: position, physics and the state machine (idle, walk,
// jump, attack, block, hit, down, ko, win). It knows nothing about the
// other fighter — combat.js decides what a hit does.

import { ARENA_LEFT, ARENA_RIGHT, GRAVITY, GROUND_Y, MOVES } from './config.js';

export class Fighter {
  constructor(def, index, x) {
    this.def = def;
    this.index = index;
    this.x = x;
    this.y = GROUND_Y;
    this.vx = 0;
    this.vy = 0;
    this.facing = index === 0 ? 1 : -1;
    this.hp = 100;
    this.meter = 0;
    this.state = 'idle';
    this.stateT = 0;
    this.move = null;
    this.moveT = 0;
    this.hasHit = false;
    this.roundsWon = 0;
    this.blocking = false;
    this.onGround = true;
    this.walkPhase = 0;
    this.dashT = 0;
    this.dashDir = 0;
    this.lastTap = { left: -99, right: -99 };
    this.flash = 0;
  }

  get busy() {
    return this.state === 'attack' || this.state === 'hit' || this.state === 'down'
      || this.state === 'ko' || this.state === 'win';
  }

  get width() { return this.def.width; }
  get height() { return this.def.height; }

  // Body rectangle, for hit tests. Crouching (block / sweep) is shorter.
  bodyBox() {
    const crouch = this.state === 'block' || (this.state === 'attack' && this.move === 'sweep');
    const h = crouch ? this.height * 0.62 : this.height;
    return { x: this.x - this.width / 2, y: this.y - h, w: this.width, h };
  }

  // Attack rectangle during the active frames of a move, or null.
  attackBox() {
    if (this.state !== 'attack' || !this.move) return null;
    const m = MOVES[this.move];
    if (this.moveT < m.startup || this.moveT >= m.startup + m.active) return null;
    const front = this.x + this.facing * this.width / 2;
    const x = this.facing === 1 ? front : front - m.range * this.def.reach;
    const h = m.height;
    const y = this.move === 'sweep' ? this.y - 34 : this.y - h - 18;
    return { x, y, w: m.range * this.def.reach, h };
  }

  // Start a move. Returns false when it cannot start (busy, airborne
  // without an air move, or not enough meter for the special).
  startMove(name) {
    if (this.busy || this.state === 'block') return false;
    const m = MOVES[name];
    if (!m) return false;
    if (!this.onGround && !m.air) return false;
    if (m.cost && this.meter < m.cost) return false;
    if (m.cost) this.meter -= m.cost;
    this.move = name;
    this.moveT = 0;
    this.hasHit = false;
    this.state = 'attack';
    this.stateT = 0;
    if (!this.onGround) this.vy = Math.min(this.vy, 0);
    return true;
  }

  takeHit(m, blocked) {
    if (this.state === 'ko') return;
    const chip = blocked ? (m.unblockable ? 4 : 1) : 0;
    const dmg = blocked ? chip : m.damage;
    this.hp = Math.max(0, this.hp - dmg);
    this.flash = 4;
    this.state = 'hit';
    this.stateT = 0;
    // Blocked hits sting briefly; clean hits launch the fighter back.
    this.blockstun = blocked ? 7 : undefined;
    this.hitstun = blocked ? undefined : m.hitstun;
    this.knockback = blocked ? m.knockback * 0.35 : m.knockback;
    if (this.hp <= 0) {
      this.state = 'down';
      this.stateT = 0;
    }
  }

  // One 60fps step. `foe` is only used to keep the fighters facing each
  // other and to stop them walking through one another.
  update(intent, foe, frame) {
    this.stateT++;
    if (this.flash > 0) this.flash--;
    if (this.state === 'ko' || this.state === 'win' || this.state === 'down') {
      this.vx *= 0.8;
      this.x += this.vx;
      this.clampArena();
      return;
    }

    // Face the foe while free.
    if (!this.busy) this.facing = foe.x >= this.x ? 1 : -1;

    if (this.state === 'hit') {
      const stun = this.blockstun ?? this.hitstun ?? 12;
      this.x += (this.knockback ?? 0) * (this.facing === 1 ? -1 : 1) * 0.55;
      this.knockback = (this.knockback ?? 0) * 0.82;
      if (this.stateT >= stun) {
        this.state = 'idle';
        this.stateT = 0;
        this.blockstun = undefined;
        this.hitstun = undefined;
        this.knockback = 0;
      }
      this.applyPhysics();
      return;
    }

    if (this.state === 'attack') {
      const m = MOVES[this.move];
      this.moveT++;
      // Lunge a little on heavy and special, stay planted on jab.
      if (this.moveT <= m.startup && this.onGround) {
        this.x += this.facing * (this.move === 'jab' ? 0.4 : this.move === 'sweep' ? 0.2 : 1.6);
      }
      if (this.moveT >= m.startup + m.active + m.recovery) {
        this.state = 'idle';
        this.stateT = 0;
        this.move = null;
      }
      this.applyPhysics();
      return;
    }

    // Free states: idle / walk / jump / block.
    this.blocking = Boolean(intent.block && this.onGround);
    if (this.blocking) {
      this.state = 'block';
      this.vx = 0;
    } else if (!this.onGround) {
      this.state = 'jump';
    } else if (intent.left || intent.right) {
      const dir = intent.left ? -1 : 1;
      // Double-tap a direction to dash.
      if (intent.leftTap && dir === -1) { this.dashT = 10; this.dashDir = -1; }
      if (intent.rightTap && dir === 1) { this.dashT = 10; this.dashDir = 1; }
      const speed = this.dashT > 0 ? this.def.speed * 2.4 : this.def.speed;
      this.vx = dir * speed;
      this.state = 'walk';
      this.walkPhase += 0.35;
    } else {
      this.state = 'idle';
      this.vx = 0;
    }
    if (this.dashT > 0) {
      this.dashT--;
      this.vx = this.dashDir * this.def.speed * 2.4;
    }
    if (intent.jump && this.onGround && !this.blocking) {
      this.vy = -this.def.jump;
      this.onGround = false;
      this.state = 'jump';
    }
    if (intent.attack) this.startMove(intent.attack);
    this.applyPhysics();
    // Push apart so bodies never overlap.
    const overlap = (this.width / 2 + foe.width / 2) - Math.abs(this.x - foe.x);
    if (overlap > 0 && Math.abs(this.y - foe.y) < 80) {
      const push = overlap / 2;
      const dir = this.x < foe.x ? -1 : 1;
      this.x += dir * push;
      foe.x -= dir * push;
    }
    void frame;
  }

  applyPhysics() {
    if (!this.onGround) {
      this.vy += GRAVITY;
      this.y += this.vy;
      if (this.y >= GROUND_Y) {
        this.y = GROUND_Y;
        this.vy = 0;
        this.onGround = true;
        if (this.state === 'jump') { this.state = 'idle'; this.stateT = 0; }
      }
    }
    this.x += this.vx;
    this.clampArena();
  }

  clampArena() {
    this.x = Math.max(ARENA_LEFT + this.width / 2, Math.min(ARENA_RIGHT - this.width / 2, this.x));
  }

  reset(x) {
    this.x = x;
    this.y = GROUND_Y;
    this.vx = 0;
    this.vy = 0;
    this.hp = 100;
    this.meter = 0;
    this.state = 'idle';
    this.stateT = 0;
    this.move = null;
    this.hasHit = false;
    this.blocking = false;
    this.onGround = true;
    this.flash = 0;
  }
}
