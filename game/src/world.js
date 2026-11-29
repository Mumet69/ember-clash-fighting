// The match: rounds, timer, hitstop, screen shake, sparks, floating
// damage numbers and the flow from menu to "FIGHT!" to a winner.
// It owns the two fighters and steps them; it draws nothing.

import {
  ARENA_LEFT, ARENA_RIGHT, FIGHTERS, GROUND_Y, HITSTOP_HEAVY,
  HITSTOP_LIGHT, MAX_HP, MAX_METER, ROUNDS_TO_WIN, ROUND_SECONDS, VIEW_W,
} from './config.js';
import { Fighter } from './fighter.js';
import { resolveAttack } from './combat.js';
import { Brain } from './ai.js';
import { makeRng, range } from './random.js';

export class Match {
  constructor(sounds) {
    this.sounds = sounds;
    this.rng = makeRng(20261129);
    this.fighters = [
      new Fighter(FIGHTERS[0], 0, 440),
      new Fighter(FIGHTERS[1], 1, 840),
    ];
    this.mode = 'menu'; // menu | intro | fight | roundEnd | matchEnd | demo
    this.round = 1;
    this.timerFrames = ROUND_SECONDS * 60;
    this.frame = 0;
    this.banner = '';
    this.bannerT = 0;
    this.hitstop = 0;
    this.shake = 0;
    this.sparks = [];
    this.texts = [];
    this.rings = [];
    this.embers = [];
    this.demoBrains = [new Brain(11), new Brain(77)];
    this.winner = null;
    this.introT = 0;
    this.endT = 0;
    for (let i = 0; i < 40; i++) {
      this.embers.push({
        x: this.rng() * VIEW_W, y: this.rng() * 620,
        s: range(this.rng, 1, 3.4), v: range(this.rng, 0.2, 0.9),
        drift: range(this.rng, -0.25, 0.25), a: range(this.rng, 0.25, 0.8),
      });
    }
  }

  startMatch(demo) {
    this.mode = demo ? 'demo' : 'intro';
    this.round = 1;
    this.fighters[0].roundsWon = 0;
    this.fighters[1].roundsWon = 0;
    this.demoBrains[0].reset(11);
    this.demoBrains[1].reset(77);
    this.startRound();
  }

  startRound() {
    this.fighters[0].reset(440);
    this.fighters[1].reset(840);
    this.timerFrames = ROUND_SECONDS * 60;
    this.sparks = [];
    this.texts = [];
    this.rings = [];
    this.winner = null;
    this.introT = 0;
    if (this.mode !== 'demo') {
      this.mode = 'intro';
      this.banner = `ROUND ${this.round}`;
      this.bannerT = 0;
    }
  }

  toMenu() {
    this.mode = 'menu';
    this.fighters[0].reset(440);
    this.fighters[1].reset(840);
    this.fighters[0].state = 'idle';
    this.fighters[1].state = 'idle';
    this.winner = null;
  }

  // One 60fps step. `intents` are the two players' keyboard intents;
  // in demo mode both fighters are driven by their brains.
  update(intents) {
    this.frame++;
    for (const e of this.embers) {
      e.y -= e.v;
      e.x += e.drift + Math.sin(this.frame / 90 + e.s) * 0.15;
      if (e.y < -6) { e.y = 630; e.x = this.rng() * VIEW_W; }
    }
    if (this.bannerT < 999) this.bannerT++;
    if (this.shake > 0) this.shake *= 0.86;
    for (const s of this.sparks) { s.x += s.vx; s.y += s.vy; s.vy += 0.25; s.life--; }
    this.sparks = this.sparks.filter((s) => s.life > 0);
    for (const r of this.rings) { r.r += 7; r.life--; }
    this.rings = this.rings.filter((r) => r.life > 0);
    for (const t of this.texts) { t.y -= 1.1; t.life--; }
    this.texts = this.texts.filter((t) => t.life > 0);

    if (this.mode === 'menu') {
      // Idle sway on the title screen.
      this.fighters[0].walkPhase += 0.02;
      this.fighters[1].walkPhase += 0.02;
      return;
    }
    if (this.mode === 'intro') {
      this.introT++;
      if (this.introT === 50) { this.banner = 'FIGHT!'; this.bannerT = 0; this.sounds.round(); }
      if (this.introT > 78) { this.mode = 'fight'; this.banner = ''; }
      return;
    }
    if (this.mode === 'roundEnd' || this.mode === 'matchEnd') {
      this.endT++;
      const loser = this.fighters[1 - (this.winner ?? 0)];
      if (loser && loser.state === 'down' && this.endT > 40) loser.state = 'ko';
      if (this.mode === 'roundEnd' && this.endT > 150) {
        if (this.fighters[0].roundsWon >= ROUNDS_TO_WIN || this.fighters[1].roundsWon >= ROUNDS_TO_WIN) {
          this.mode = 'matchEnd';
          this.banner = `${this.fighters[this.winner].def.name} WINS!`;
          this.bannerT = 0;
          this.endT = 0;
        } else {
          this.round++;
          this.startRound();
        }
      }
      return;
    }

    // Fight / demo: hitstop freezes the fighters, never the effects.
    if (this.hitstop > 0) { this.hitstop--; return; }
    if (this.mode === 'fight' || this.mode === 'demo') {
      if (this.mode === 'fight') {
        this.timerFrames--;
        if (this.timerFrames <= 0) { this.endRound(null); return; }
      }
      const [a, b] = this.fighters;
      const ia = this.mode === 'demo' ? this.demoBrains[0].intent(a, b) : intents[0];
      const ib = this.mode === 'demo' ? this.demoBrains[1].intent(b, a) : intents[1];
      const prevMoveA = a.move;
      const prevMoveB = b.move;
      a.update(ia, b, this.frame);
      b.update(ib, a, this.frame);
      if (a.move && a.move !== prevMoveA) this.sounds.swing();
      if (b.move && b.move !== prevMoveB) this.sounds.swing();
      for (const [att, def] of [[a, b], [b, a]]) {
        const ev = resolveAttack(att, def);
        if (ev) this.applyHit(ev);
      }
      for (const f of this.fighters) {
        if (f.hp <= 0 && f.state !== 'down' && f.state !== 'ko') {
          f.state = 'down';
          f.stateT = 0;
        }
      }
      const dead = this.fighters.find((f) => f.hp <= 0);
      if (dead && this.mode === 'fight') {
        this.endRound(1 - this.fighters.indexOf(dead));
      } else if (dead && this.mode === 'demo') {
        // Demo loops forever: a fresh round once the loser is down.
        if (this.frame % 240 === 0) this.startRound();
      }
    }
  }

  applyHit(ev) {
    const { x, y, heavy, type } = ev;
    if (type === 'block') {
      this.sounds.block();
      this.burst(x, y, 6, '#9fd8ff', 2.2);
      this.hitstop = 2;
      return;
    }
    this.sounds[heavy ? 'heavyHit' : 'hit']();
    if (ev.move === 'special') {
      this.sounds.special();
      this.ring(x, y);
    }
    this.hitstop = heavy ? HITSTOP_HEAVY : HITSTOP_LIGHT;
    this.shake = heavy ? 9 : 4;
    this.burst(x, y, heavy ? 18 : 10, ev.move === 'special' ? '#ff5a1f' : '#ffd23f', heavy ? 5 : 3.4);
    this.texts.push({ x: x + 10, y: y - 30, text: `-${ev.damage}`, life: 42, color: '#fff', size: 26 });
    if (ev.defender.hp <= 0) {
      this.sounds.ko();
      this.shake = 14;
      this.burst(x, y, 26, '#ff6b35', 6);
    }
  }

  ring(x, y) {
    this.rings.push({ x, y, r: 12, life: 20 });
  }

  burst(x, y, n, color, speed) {
    for (let i = 0; i < n; i++) {
      const a = this.rng() * Math.PI * 2;
      const v = range(this.rng, speed * 0.4, speed);
      this.sparks.push({
        x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 1.5,
        life: Math.floor(range(this.rng, 14, 30)), color,
        size: range(this.rng, 2, 5),
      });
    }
  }

  endRound(winnerIndex) {
    if (winnerIndex === null) {
      // Time up: more health wins; a dead heat replays the round.
      const [a, b] = this.fighters;
      if (a.hp === b.hp) { this.startRound(); return; }
      winnerIndex = a.hp > b.hp ? 0 : 1;
    }
    this.winner = winnerIndex;
    const winner = this.fighters[winnerIndex];
    const loser = this.fighters[1 - winnerIndex];
    winner.roundsWon++;
    winner.state = 'win';
    winner.stateT = 0;
    loser.state = 'down';
    loser.stateT = 0;
    this.mode = 'roundEnd';
    this.endT = 0;
    this.banner = loser.hp <= 0 ? 'K.O.!' : 'TIME UP';
    this.bannerT = 0;
    this.sounds.ko();
  }

  get secondsLeft() {
    return Math.max(0, Math.ceil(this.timerFrames / 60));
  }
}
