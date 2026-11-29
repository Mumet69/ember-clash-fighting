// Combat resolution: one job — decide what happens when an attack box
// meets a body. Pure geometry in, an event out; the match turns the
// event into sparks, hitstop, sound and numbers.

import { MOVES } from './config.js';

function overlaps(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

// Check attacker against defender this frame. Returns a hit event or null.
export function resolveAttack(att, def) {
  const box = att.attackBox();
  if (!box || att.hasHit) return null;
  const body = def.bodyBox();
  if (!overlaps(box, body)) return null;
  // A jumping defender can only be caught by a high move or the special.
  const m = MOVES[att.move];
  if (!def.onGround && att.move !== 'special' && m.height < 70) return null;
  att.hasHit = true;
  const blocked = def.blocking && !m.unblockable && def.onGround;
  def.takeHit(m, blocked);
  att.meter = Math.min(100, att.meter + (blocked ? m.meter / 2 : m.meter));
  def.meter = Math.min(100, def.meter + (blocked ? 3 : 5));
  const cx = def.x - def.facing * def.width * 0.3;
  const cy = body.y + body.h * 0.45;
  return {
    type: blocked ? 'block' : 'hit',
    move: att.move,
    damage: blocked ? (m.unblockable ? 4 : 1) : m.damage,
    x: cx, y: cy,
    heavy: m.damage >= 11,
    attacker: att, defender: def,
  };
}
