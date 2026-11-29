// Keyboard input: held keys plus one-frame "pressed" edges, mapped to
// each player's intents. The match reads intents, never raw keys.

import { CONTROLS } from './config.js';

export class Keyboard {
  constructor() {
    this.down = new Set();
    this.pressed = new Set();
    this.lastTapAt = new Map();
    this.tap = new Set();
    this.onKeyDown = (event) => {
      if (event.repeat) return;
      const now = performance.now();
      const last = this.lastTapAt.get(event.code) ?? -1e9;
      if (now - last < 280) this.tap.add(event.code);
      this.lastTapAt.set(event.code, now);
      this.down.add(event.code);
      this.pressed.add(event.code);
      if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(event.code)) {
        event.preventDefault();
      }
    };
    this.onKeyUp = (event) => {
      this.down.delete(event.code);
    };
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
  }

  // Called once per frame after the match has read the intents.
  endFrame() {
    this.pressed.clear();
    this.tap.clear();
  }

  held(code) {
    return this.down.has(code);
  }

  wasPressed(code) {
    return this.pressed.has(code);
  }

  // The intent of one player this frame: movement, block, jump and
  // whichever attack key was just pressed (one attack per frame wins).
  intent(playerIndex) {
    const c = CONTROLS[playerIndex];
    let attack = null;
    if (this.wasPressed(c.jab)) attack = 'jab';
    else if (this.wasPressed(c.heavy)) attack = 'heavy';
    else if (this.wasPressed(c.sweep)) attack = 'sweep';
    else if (this.wasPressed(c.special)) attack = 'special';
    return {
      left: this.held(c.left),
      right: this.held(c.right),
      jump: this.wasPressed(c.jump),
      block: this.held(c.block),
      attack,
      leftTap: this.tap.has(c.left),
      rightTap: this.tap.has(c.right),
      anyKey: this.pressed.size > 0,
    };
  }
}
