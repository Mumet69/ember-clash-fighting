// Screenshot scenes: exact, frozen states of a real match, so the four
// screenshots are true renders of the game's own code — a title screen,
// a mid-fight exchange, a special move, and a knockout. The game reads
// ?shot=start|fight|special|end and freezes the world clock, so the
// frame is identical on every load.

export function applyShot(match, name) {
  const [a, b] = match.fighters;
  if (name === 'start') {
    match.toMenu();
    return true;
  }
  if (name === 'fight') {
    match.startMatch(false);
    match.mode = 'fight';
    match.banner = '';
    match.timerFrames = 41 * 60 + 12;
    a.x = 520; b.x = 760;
    a.hp = 62; b.hp = 48;
    a.meter = 34; b.meter = 61;
    a.state = 'attack'; a.move = 'heavy'; a.moveT = 12;
    b.state = 'hit'; b.stateT = 4; b.hitstun = 20; b.knockback = 6;
    match.burst(700, 480, 12, '#ffd23f', 4);
    match.texts.push({ x: 730, y: 430, text: '-12', life: 42, color: '#fff', size: 26 });
    match.frozen = true;
    return true;
  }
  if (name === 'special') {
    match.startMatch(false);
    match.mode = 'fight';
    match.banner = '';
    match.timerFrames = 33 * 60;
    a.x = 500; b.x = 700;
    a.hp = 74; b.hp = 55;
    a.meter = 12; b.meter = 50;
    a.state = 'attack'; a.move = 'special'; a.moveT = 14;
    b.state = 'block'; b.blocking = true;
    match.burst(665, 505, 22, '#ff5a1f', 6);
    match.burst(665, 505, 10, '#ffd23f', 3);
    match.ring(665, 505);
    match.ring(665, 505);
    match.rings[1].r = 60;
    match.shake = 6;
    match.frozen = true;
    return true;
  }
  if (name === 'end') {
    match.startMatch(false);
    match.mode = 'roundEnd';
    match.round = 2;
    a.roundsWon = 1;
    b.roundsWon = 0;
    a.hp = 41; b.hp = 0;
    a.x = 560; b.x = 780;
    a.state = 'win'; a.stateT = 30;
    b.state = 'ko'; b.stateT = 60;
    match.winner = 0;
    match.banner = 'K.O.!';
    match.bannerT = 20;
    match.endT = 60;
    match.frozen = true;
    return true;
  }
  return false;
}
