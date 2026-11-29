// Ember Clash — boot and the 60fps loop. Keyboard and mouse start the
// match; ?shot=<name> freezes a screenshot scene instead.

import { VIEW_H, VIEW_W } from './config.js';
import { Keyboard } from './input.js';
import { Match } from './world.js';
import { Renderer } from './render.js';
import { SoundBank } from './audio.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('game');
canvas.width = VIEW_W;
canvas.height = VIEW_H;

const sounds = new SoundBank();
const match = new Match(sounds);
const render = new Renderer(canvas);
const keys = new Keyboard();
const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
let frozenTime = null;

if (shot) {
  if (applyShot(match, shot)) frozenTime = 1200;
}

let last = performance.now();
let acc = 0;

function frame(now) {
  const dt = Math.min(100, now - last);
  last = now;
  if (!match.frozen) {
    acc += dt;
    while (acc >= 1000 / 60) {
      acc -= 1000 / 60;
      step();
    }
  }
  render.draw(match, frozenTime ?? now);
  requestAnimationFrame(frame);
}

function step() {
  const intents = [keys.intent(0), keys.intent(1)];
  if (match.mode === 'menu') {
    if (intents[0].anyKey || intents[1].anyKey || keys.wasPressed('Enter') || keys.wasPressed('Space')) {
      sounds.ensure();
      match.startMatch(false);
    } else if (keys.wasPressed('KeyD')) {
      sounds.ensure();
      match.startMatch(true);
    }
  } else if (match.mode === 'matchEnd') {
    if (keys.wasPressed('Enter')) match.startMatch(false);
    if (keys.wasPressed('KeyM')) match.toMenu();
  }
  match.update(intents);
  keys.endFrame();
}

canvas.addEventListener('click', () => {
  sounds.ensure();
  if (match.mode === 'menu') match.startMatch(false);
});

window.addEventListener('keydown', () => sounds.ensure(), { once: true });

requestAnimationFrame(frame);
