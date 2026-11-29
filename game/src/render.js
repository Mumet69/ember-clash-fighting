// All drawing: the dusk arena, the two fighters in their poses, the HUD
// and the banners. It reads the match and never changes it.

import {
  ARENA_LEFT, ARENA_RIGHT, CONTROLS, EMBER_COLORS, FIGHTERS, GROUND_Y,
  MAX_HP, MAX_METER, VIEW_H, VIEW_W,
} from './config.js';

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function bar(ctx, x, y, w, h, frac, color, flip) {
  ctx.fillStyle = 'rgba(10,8,18,0.85)';
  rr(ctx, x - 2, y - 2, w + 4, h + 4, 6);
  ctx.fill();
  const fw = Math.max(0, Math.min(1, frac)) * w;
  ctx.fillStyle = color;
  if (flip) rr(ctx, x + w - fw, y, fw, h, 5);
  else rr(ctx, x, y, fw, h, 5);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 1;
  rr(ctx, x, y, w, h, 5);
  ctx.stroke();
}

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
  }

  draw(match, time) {
    const ctx = this.ctx;
    ctx.save();
    if (match.shake > 0.4) {
      ctx.translate((Math.random() - 0.5) * match.shake, (Math.random() - 0.5) * match.shake);
    }
    this.drawStage(ctx, match, time);
    for (const f of match.fighters) this.drawShadow(ctx, f);
    // Far fighter first so the near one overlaps.
    const ordered = [...match.fighters].sort((a, b) => a.y - b.y);
    for (const f of ordered) this.drawFighter(ctx, f, time);
    this.drawSparks(ctx, match);
    this.drawTexts(ctx, match);
    ctx.restore();
    this.drawHud(ctx, match);
    if (match.mode === 'menu') this.drawMenu(ctx, match, time);
    if (match.banner) this.drawBanner(ctx, match);
  }

  drawStage(ctx, match, time) {
    const sky = ctx.createLinearGradient(0, 0, 0, VIEW_H);
    sky.addColorStop(0, '#1b1035');
    sky.addColorStop(0.45, '#57204a');
    sky.addColorStop(0.72, '#b34a2e');
    sky.addColorStop(1, '#2a1420');
    ctx.fillStyle = sky;
    ctx.fillRect(-20, -20, VIEW_W + 40, VIEW_H + 40);
    // Low sun.
    const sun = ctx.createRadialGradient(640, 470, 10, 640, 470, 190);
    sun.addColorStop(0, 'rgba(255,214,120,0.95)');
    sun.addColorStop(0.4, 'rgba(255,150,60,0.55)');
    sun.addColorStop(1, 'rgba(255,120,40,0)');
    ctx.fillStyle = sun;
    ctx.fillRect(380, 220, 520, 500);
    ctx.fillStyle = '#ffd678';
    ctx.beginPath();
    ctx.arc(640, 470, 52, 0, Math.PI * 2);
    ctx.fill();
    // Mountain ridges.
    ctx.fillStyle = '#241430';
    ctx.beginPath();
    ctx.moveTo(0, 560);
    for (let x = 0; x <= VIEW_W; x += 80) ctx.lineTo(x, 500 - Math.sin(x / 170) * 46 - (x % 240 === 0 ? 40 : 0));
    ctx.lineTo(VIEW_W, 640);
    ctx.lineTo(0, 640);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#1a0e26';
    ctx.beginPath();
    ctx.moveTo(0, 600);
    for (let x = 0; x <= VIEW_W; x += 64) ctx.lineTo(x, 560 - Math.cos(x / 130) * 30);
    ctx.lineTo(VIEW_W, 660);
    ctx.lineTo(0, 660);
    ctx.closePath();
    ctx.fill();
    // Arena platform.
    const plat = ctx.createLinearGradient(0, GROUND_Y, 0, VIEW_H);
    plat.addColorStop(0, '#4a2c3a');
    plat.addColorStop(0.25, '#33202e');
    plat.addColorStop(1, '#170d16');
    ctx.fillStyle = plat;
    ctx.fillRect(0, GROUND_Y, VIEW_W, VIEW_H - GROUND_Y);
    ctx.fillStyle = '#6b3a4a';
    ctx.fillRect(0, GROUND_Y, VIEW_W, 6);
    ctx.fillStyle = 'rgba(255,210,63,0.25)';
    ctx.fillRect(ARENA_LEFT, GROUND_Y + 2, ARENA_RIGHT - ARENA_LEFT, 2);
    // Torches at both ends.
    for (const x of [96, 1184]) this.drawTorch(ctx, x, time);
    // Drifting embers.
    for (const e of match.embers) {
      ctx.globalAlpha = e.a * (0.6 + 0.4 * Math.sin(time / 500 + e.s * 9));
      ctx.fillStyle = EMBER_COLORS[Math.floor(e.s) % EMBER_COLORS.length];
      ctx.beginPath();
      ctx.arc(e.x, e.y, e.s, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  drawTorch(ctx, x, time) {
    ctx.fillStyle = '#2c1c12';
    ctx.fillRect(x - 5, GROUND_Y - 64, 10, 64);
    const fl = 12 + Math.sin(time / 130 + x) * 3;
    const g = ctx.createRadialGradient(x, GROUND_Y - 74, 2, x, GROUND_Y - 74, 30);
    g.addColorStop(0, 'rgba(255,220,120,0.9)');
    g.addColorStop(1, 'rgba(255,110,30,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, GROUND_Y - 74, 30, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffb03a';
    ctx.beginPath();
    ctx.ellipse(x, GROUND_Y - 72, 7, fl, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  drawShadow(ctx, f) {
    const squash = f.onGround ? 1 : 0.55;
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.beginPath();
    ctx.ellipse(f.x, GROUND_Y + 8, f.width * 0.62 * squash, 9 * squash, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  drawFighter(ctx, f, time) {
    const d = f.def;
    const bob = Math.sin(time / 300 + f.index * 2.1) * (f.state === 'idle' ? 2.5 : 0);
    const lift = f.state === 'jump' ? 0 : bob;
    ctx.save();
    ctx.translate(f.x, f.y + lift);
    ctx.scale(f.facing, 1);
    if (f.state === 'down' || f.state === 'ko') {
      this.drawDown(ctx, f);
      ctx.restore();
      return;
    }
    const h = d.height;
    const crouch = f.state === 'block' || (f.state === 'attack' && f.move === 'sweep');
    const ch = crouch ? h * 0.62 : h;
    // Legs.
    ctx.strokeStyle = d.skinDark;
    ctx.lineWidth = 11;
    ctx.lineCap = 'round';
    const step = f.state === 'walk' ? Math.sin(f.walkPhase) * 14 : 0;
    const legSpread = f.state === 'attack' && f.move === 'sweep' ? 26 : 12;
    ctx.beginPath();
    ctx.moveTo(-4, -ch * 0.45);
    ctx.lineTo(-legSpread + step, 0);
    ctx.moveTo(6, -ch * 0.45);
    ctx.lineTo(legSpread - step, 0);
    ctx.stroke();
    // Torso.
    ctx.fillStyle = d.skin;
    rr(ctx, -d.width / 2 + 4, -ch + 6, d.width - 8, ch * 0.55, 10);
    ctx.fill();
    ctx.fillStyle = d.cloth;
    rr(ctx, -d.width / 2 + 2, -ch * 0.52, d.width - 4, 16, 6);
    ctx.fill();
    // Head.
    const hy = -ch - 2;
    ctx.fillStyle = d.skin;
    ctx.beginPath();
    ctx.arc(6, hy - 12, 15, 0, Math.PI * 2);
    ctx.fill();
    if (f.index === 0) {
      // Kestrel: crest and beak mask.
      ctx.fillStyle = d.trim;
      ctx.beginPath();
      ctx.moveTo(-6, hy - 22);
      ctx.lineTo(16, hy - 38);
      ctx.lineTo(12, hy - 18);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#2a0f0a';
      ctx.beginPath();
      ctx.moveTo(16, hy - 14);
      ctx.lineTo(30, hy - 8);
      ctx.lineTo(16, hy - 4);
      ctx.closePath();
      ctx.fill();
    } else {
      // Boulder: heavy brow and stone shoulder plates.
      ctx.fillStyle = d.trim;
      rr(ctx, -8, hy - 28, 30, 9, 4);
      ctx.fill();
      ctx.fillStyle = d.skinDark;
      ctx.beginPath();
      ctx.arc(-16, -ch + 2, 12, 0, Math.PI * 2);
      ctx.arc(24, -ch + 2, 12, 0, Math.PI * 2);
      ctx.fill();
    }
    // Eye.
    ctx.fillStyle = f.state === 'hit' ? '#fff' : '#1c0d08';
    ctx.beginPath();
    ctx.arc(11, hy - 14, 3.2, 0, Math.PI * 2);
    ctx.fill();
    this.drawArms(ctx, f, ch);
    // Hit flash.
    if (f.flash > 0) {
      ctx.globalAlpha = 0.55;
      ctx.fillStyle = '#fff';
      rr(ctx, -d.width / 2, -ch - 28, d.width, ch + 28, 12);
      ctx.fill();
      ctx.globalAlpha = 1;
    }
    // Win pose: arm raised.
    if (f.state === 'win') {
      ctx.strokeStyle = d.skin;
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.moveTo(10, -ch + 14);
      ctx.lineTo(26, -ch - 42);
      ctx.stroke();
      ctx.fillStyle = d.trim;
      ctx.beginPath();
      ctx.arc(26, -ch - 44, 7, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    // Player tag (portraits pass tag: false to skip it).
    if (f.tag === false) return;
    ctx.fillStyle = f.index === 0 ? '#ffb03a' : '#8fd0e8';
    ctx.font = 'bold 15px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(f.index === 0 ? 'P1' : 'P2', f.x, f.y - d.height - 34 + lift);
  }

  drawArms(ctx, f, ch) {
    const d = f.def;
    ctx.strokeStyle = d.skin;
    ctx.lineWidth = 10;
    ctx.lineCap = 'round';
    const guardY = -ch * 0.62;
    if (f.state === 'block') {
      ctx.beginPath();
      ctx.moveTo(0, guardY);
      ctx.lineTo(26, guardY - 6);
      ctx.moveTo(0, guardY + 12);
      ctx.lineTo(24, guardY + 16);
      ctx.stroke();
      ctx.fillStyle = d.trim;
      ctx.beginPath();
      ctx.arc(26, guardY - 6, 6, 0, Math.PI * 2);
      ctx.fill();
      return;
    }
    if (f.state === 'attack' && f.move) {
      const m = f.move;
      const reach = m === 'jab' ? 58 : m === 'heavy' ? 78 : m === 'sweep' ? 66 : 88;
      const ay = m === 'sweep' ? -14 : guardY;
      const ext = f.moveT >= 4 ? 1 : 0.4;
      ctx.beginPath();
      ctx.moveTo(0, guardY);
      ctx.lineTo(reach * ext, ay);
      ctx.stroke();
      ctx.fillStyle = m === 'special' ? '#ff5a1f' : d.trim;
      ctx.beginPath();
      ctx.arc(reach * ext, ay, m === 'special' ? 12 : 8, 0, Math.PI * 2);
      ctx.fill();
      // Rear arm stays in guard.
      ctx.beginPath();
      ctx.moveTo(-2, guardY + 10);
      ctx.lineTo(14, guardY + 2);
      ctx.stroke();
      return;
    }
    if (f.state === 'hit') {
      // Arms flung back.
      ctx.beginPath();
      ctx.moveTo(0, guardY);
      ctx.lineTo(-26, guardY - 14);
      ctx.moveTo(0, guardY + 10);
      ctx.lineTo(-22, guardY + 22);
      ctx.stroke();
      return;
    }
    // Guard.
    ctx.beginPath();
    ctx.moveTo(0, guardY);
    ctx.lineTo(20, guardY - 8);
    ctx.moveTo(0, guardY + 12);
    ctx.lineTo(18, guardY + 8);
    ctx.stroke();
    ctx.fillStyle = d.trim;
    ctx.beginPath();
    ctx.arc(20, guardY - 8, 5, 0, Math.PI * 2);
    ctx.arc(18, guardY + 8, 5, 0, Math.PI * 2);
    ctx.fill();
  }

  drawDown(ctx, f) {
    const d = f.def;
    ctx.fillStyle = d.skin;
    rr(ctx, -d.height / 2, -16, d.height, 26, 10);
    ctx.fill();
    ctx.fillStyle = d.skinDark;
    ctx.beginPath();
    ctx.arc(d.height / 2 - 4, -8, 13, 0, Math.PI * 2);
    ctx.fill();
    // Dizzy stars.
    ctx.fillStyle = '#ffd23f';
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(d.height / 2 - 4 + Math.cos(a) * 20, -30 + Math.sin(a) * 8, 3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('× ×', d.height / 2 - 4, -12);
  }

  drawSparks(ctx, match) {
    for (const r of match.rings) {
      ctx.globalAlpha = Math.max(0, r.life / 20);
      ctx.strokeStyle = '#ff8a3d';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(r.x, r.y, r.r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = '#ffd23f';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(r.x, r.y, r.r * 0.8, 0, Math.PI * 2);
      ctx.stroke();
    }
    for (const s of match.sparks) {
      ctx.globalAlpha = Math.max(0, s.life / 26);
      ctx.fillStyle = s.color;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  drawTexts(ctx, match) {
    ctx.textAlign = 'center';
    for (const t of match.texts) {
      ctx.globalAlpha = Math.max(0, t.life / 42);
      ctx.font = `bold ${t.size}px sans-serif`;
      ctx.fillStyle = t.color;
      ctx.strokeStyle = 'rgba(0,0,0,0.7)';
      ctx.lineWidth = 4;
      ctx.strokeText(t.text, t.x, t.y);
      ctx.fillText(t.text, t.x, t.y);
    }
    ctx.globalAlpha = 1;
  }

  drawHud(ctx, match) {
    const [a, b] = match.fighters;
    ctx.textAlign = 'left';
    // Player 1 bar (left), player 2 bar (right).
    bar(ctx, 40, 26, 480, 26, a.hp / MAX_HP, a.hp > 30 ? '#ffb03a' : '#ff4d2e', false);
    bar(ctx, 760, 26, 480, 26, b.hp / MAX_HP, b.hp > 30 ? '#7fd4ef' : '#ff4d2e', true);
    ctx.font = 'bold 22px sans-serif';
    ctx.fillStyle = '#fff';
    ctx.fillText(FIGHTERS[0].name, 40, 78);
    ctx.textAlign = 'right';
    ctx.fillText(FIGHTERS[1].name, 1240, 78);
    ctx.textAlign = 'center';
    // Round pips.
    for (let i = 0; i < 2; i++) {
      ctx.fillStyle = a.roundsWon > i ? '#ffd23f' : 'rgba(255,255,255,0.25)';
      ctx.beginPath();
      ctx.arc(560 + i * 22, 40, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = b.roundsWon > i ? '#ffd23f' : 'rgba(255,255,255,0.25)';
      ctx.beginPath();
      ctx.arc(698 - i * 22, 40, 8, 0, Math.PI * 2);
      ctx.fill();
    }
    // Timer.
    ctx.fillStyle = '#0d0817';
    ctx.beginPath();
    ctx.arc(640, 42, 30, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffd23f';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 28px sans-serif';
    ctx.fillText(String(match.secondsLeft), 640, 52);
    // Meter bars.
    bar(ctx, 40, 668, 300, 12, a.meter / MAX_METER, '#ff7a1f', false);
    bar(ctx, 940, 668, 300, 12, b.meter / MAX_METER, '#ff7a1f', true);
    ctx.font = 'bold 13px sans-serif';
    ctx.fillStyle = '#ffd9a0';
    ctx.textAlign = 'left';
    ctx.fillText(a.meter >= 50 ? 'BURST READY — R' : 'EMBER METER', 40, 662);
    ctx.textAlign = 'right';
    ctx.fillText(b.meter >= 50 ? 'BURST READY — SHIFT' : 'EMBER METER', 1240, 662);
    // Move in progress labels.
    ctx.textAlign = 'center';
    ctx.font = 'bold 15px sans-serif';
    ctx.fillStyle = 'rgba(255,255,255,0.8)';
    for (const f of match.fighters) {
      if (f.state === 'attack' && f.move === 'special') {
        ctx.fillStyle = '#ff8a3d';
        ctx.fillText('EMBER BURST!', f.x, f.y - f.def.height - 52);
        ctx.fillStyle = 'rgba(255,255,255,0.8)';
      }
    }
  }

  drawBanner(ctx, match) {
    const t = match.bannerT;
    const pop = t < 8 ? t / 8 : 1;
    ctx.save();
    ctx.translate(640, 300);
    ctx.scale(pop, pop);
    ctx.globalAlpha = Math.min(1, t / 4);
    ctx.font = 'bold 92px sans-serif';
    ctx.textAlign = 'center';
    ctx.lineWidth = 12;
    ctx.strokeStyle = 'rgba(20,6,10,0.9)';
    ctx.strokeText(match.banner, 0, 0);
    const grad = ctx.createLinearGradient(0, -70, 0, 10);
    grad.addColorStop(0, '#ffe08a');
    grad.addColorStop(0.5, '#ff9a3d');
    grad.addColorStop(1, '#ff4d2e');
    ctx.fillStyle = grad;
    ctx.fillText(match.banner, 0, 0);
    ctx.restore();
    if (match.mode === 'matchEnd') {
      ctx.font = 'bold 22px sans-serif';
      ctx.fillStyle = '#fff';
      ctx.textAlign = 'center';
      ctx.fillText('Press ENTER for a rematch · M for menu', 640, 380);
    }
  }

  drawMenu(ctx, match, time) {
    ctx.fillStyle = 'rgba(12,6,20,0.55)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.textAlign = 'center';
    const bob = Math.sin(time / 600) * 6;
    ctx.font = 'bold 96px sans-serif';
    ctx.lineWidth = 14;
    ctx.strokeStyle = 'rgba(20,6,10,0.95)';
    ctx.strokeText('EMBER CLASH', 640, 190 + bob);
    const grad = ctx.createLinearGradient(0, 110, 0, 200);
    grad.addColorStop(0, '#ffe08a');
    grad.addColorStop(1, '#ff5a1f');
    ctx.fillStyle = grad;
    ctx.fillText('EMBER CLASH', 640, 190 + bob);
    ctx.font = 'bold 24px sans-serif';
    ctx.fillStyle = '#fff';
    ctx.fillText('A two-player fighting game — one keyboard, one arena', 640, 228 + bob);
    ctx.font = '20px sans-serif';
    ctx.fillStyle = '#ffd9a0';
    ctx.fillText(`${FIGHTERS[0].name} the ${FIGHTERS[0].title}  vs  ${FIGHTERS[1].name} the ${FIGHTERS[1].title}`, 640, 258 + bob);
    // Versus portraits.
    this.drawPortrait(ctx, 0, 430, 392, time);
    this.drawPortrait(ctx, 1, 850, 392, time);
    ctx.font = 'bold 44px sans-serif';
    ctx.fillStyle = '#ff4d2e';
    ctx.fillText('VS', 640, 402);
    ctx.font = 'bold 26px sans-serif';
    ctx.fillStyle = '#fff';
    ctx.fillText('ENTER or CLICK to fight · D for CPU demo', 640, 566);
    ctx.font = '17px sans-serif';
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.fillText(CONTROLS[0].hint, 640, 600);
    ctx.fillText(CONTROLS[1].hint, 640, 624);
    ctx.fillText('Best of 3 rounds · 60 seconds · first to 2 round wins takes the match', 640, 656);
  }

  drawPortrait(ctx, index, x, y, time) {
    const d = FIGHTERS[index];
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    ctx.beginPath();
    ctx.arc(0, 0, 62, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = d.trim;
    ctx.lineWidth = 3;
    ctx.stroke();
    const fake = {
      def: d, index, x: 0, y: 0, facing: index === 0 ? 1 : -1,
      state: 'idle', stateT: 0, move: null, moveT: 0, walkPhase: time / 400,
      onGround: true, flash: 0, tag: false,
    };
    ctx.translate(0, 44);
    this.drawFighter(ctx, fake, time);
    ctx.restore();
    ctx.font = 'bold 22px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#fff';
    ctx.fillText(d.name, x, y + 108);
    ctx.font = '15px sans-serif';
    ctx.fillStyle = '#ffd9a0';
    ctx.fillText(d.tag, x, y + 130);
  }
}
