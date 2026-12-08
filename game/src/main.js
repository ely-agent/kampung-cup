// Boot and the human's own hands: the fixed-step loop, the player you hold (move, sprint,
// switch, pass, charged shot), pause, mute and restart, and the sounds events make.

import { Input } from './input.js';
import { Sfx } from './audio.js';
import { createRenderer } from './render.js';
import { updateAI } from './ai.js';
import { createMatch, kickTowards, restartMatch, say, stepMatch } from './match.js';
import { dist } from './physics.js';

const canvas = document.getElementById('pitch');
const input = new Input(canvas);
const sfx = new Sfx();
const render = createRenderer(canvas);
const world = createMatch();
// Attract mode: `?demo=1` lets every player, the controlled one included, be played by the
// squads' own brains, so the match runs itself behind a kiosk or a screenshot. `sim=N` runs N
// fixed steps before the first frame, a kiosk's head start into the match.
const params = new URLSearchParams(location.search);
const demo = params.has('demo');
let paused = false;
let charge = 0;
let wasDown = false;
let acc = 0;
let last = performance.now();

function teamMates(team) {
  return world.players.filter((p) => p.team === team && !p.keeper);
}

function controlled() {
  return world.players.find((p) => p.id === world.controlledId) || null;
}

function switchPlayer() {
  const mates = teamMates(0).sort((a, b) => dist(a, world.ball) - dist(b, world.ball));
  if (!mates.length) return;
  const at = mates.findIndex((p) => p.id === world.controlledId);
  world.controlledId = mates[(at + 1) % mates.length].id;
}

/** The teammate best placed in the direction the mouse points. */
function passTarget(from) {
  const aim = Math.atan2(input.mouse.y - from.y, input.mouse.x - from.x);
  let best = null;
  let bestScore = -Infinity;
  for (const q of teamMates(0)) {
    if (q.id === from.id) continue;
    const a = Math.atan2(q.y - from.y, q.x - from.x);
    let diff = Math.abs(a - aim);
    if (diff > Math.PI) diff = Math.PI * 2 - diff;
    const d = dist(from, q);
    const score = -diff * 2.2 - d / 260 + (q.x - from.x) / 400;
    if (diff < 0.9 && d > 24 && score > bestScore) {
      bestScore = score;
      best = q;
    }
  }
  if (best) return best;
  return teamMates(0)
    .filter((q) => q.id !== from.id)
    .sort((a, b) => dist(from, a) - dist(from, b))[0] || null;
}

function controlHuman() {
  const p = controlled();
  if (!p) return;
  const axis = input.axis();
  p.want = { x: axis.x, y: axis.y, sprint: input.isDown('sprint') };
  if (input.pressed('switch')) switchPlayer();
  const owner = world.ball.owner;
  const owns = owner === p.id;
  const mate = owns ? passTarget(p) : null;
  world.passHint = mate ? { id: mate.id } : null;
  if (owns) {
    if (input.pressed('pass')) {
      if (mate) {
        kickTowards(world, p, mate.x + mate.vx * 4, mate.y + mate.vy * 4, 'pass', 0.9);
        sfx.pass();
      }
    }
    if (input.mouse.down) charge = Math.min(1, charge + 0.045);
    const released = wasDown && !input.mouse.down;
    if (released || input.pressed('shoot')) {
      const power = 0.45 + charge * 0.55;
      kickTowards(world, p, input.mouse.x, input.mouse.y, 'shot', power);
      world.stats.shots[0] += 1;
      sfx.kick(power);
      charge = 0;
    }
  } else {
    charge = 0;
  }
  world.charge = charge;
  wasDown = input.mouse.down;
}

function drainEvents() {
  for (const e of world.events.splice(0)) {
    if (e.type === 'goal') sfx.goal();
    else if (e.type === 'shot') sfx.kick(1);
    else if (e.type === 'pass') sfx.pass();
    else if (e.type === 'tackle') sfx.tackle();
  }
  if (world.phase === 'kickoff' && world.tick % 60 === 1) sfx.whistle();
  if (world.phase === 'halftime' && world.tick % 120 === 1) sfx.whistle();
}

function step() {
  if (paused) return;
  if (demo) world.controlledId = null;
  updateAI(world);
  if (!demo) controlHuman();
  stepMatch(world);
  drainEvents();
  input.endFrame();
}

function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  if (input.pressed('pause')) {
    paused = !paused;
    say(world, paused ? 'PAUSED · tekan P untuk lanjut' : 'Lanjut!', 400);
  }
  if (input.pressed('mute')) sfx.muted = !sfx.muted;
  if (input.pressed('restart')) {
    restartMatch(world);
    paused = false;
  }
  if (!sfx.ctx) {
    if (input.down.size || input.mouse.clicked) sfx.unlock();
  }
  acc += dt;
  let guard = 0;
  while (acc >= 1 / 60 && guard < 10) {
    step();
    acc -= 1 / 60;
    guard += 1;
  }
  sfx.tick(dt);
  render.draw(world, input, now);
  requestAnimationFrame(frame);
}

// The controlled man: the forward nearest the ball at kick-off, and the carrier whenever the
// team wins it, so you are always the one on the ball.
world.controlledId = teamMates(0).sort((a, b) => dist(a, world.ball) - dist(b, world.ball))[0].id;
const autoControl = setInterval(() => {
  const owner = world.players.find((p) => p.id === world.ball.owner);
  if (owner && owner.team === 0 && owner.id !== world.controlledId) world.controlledId = owner.id;
}, 200);
window.addEventListener('beforeunload', () => clearInterval(autoControl));

// A small handle for tests, the console and the screenshots: step the match, then draw one
// frame and hand it back as a PNG data URL, so a chosen moment is captured exactly.
window.__kampung = {
  world,
  step,
  setControlled: (id) => (world.controlledId = id),
  reset: () => restartMatch(world),
  sim: (steps) => {
    for (let i = 0; i < steps; i++) step();
  },
  snap: (steps = 0, mx, my) => {
    if (mx !== undefined) {
      input.mouse.x = mx;
      input.mouse.y = my;
    }
    for (let i = 0; i < steps; i++) step();
    const owner = world.players.find((p) => p.id === world.ball.owner && p.team === 0);
    world.passHint = null;
    if (owner) {
      world.controlledId = owner.id;
      const mate = passTarget(owner);
      world.passHint = mate ? { id: mate.id } : null;
    }
    render.draw(world, input, performance.now());
    return canvas.toDataURL('image/png');
  },
};

if (demo && params.has('sim')) {
  const head = Math.min(20000, Math.max(0, Number(params.get('sim')) || 0));
  for (let i = 0; i < head; i++) step();
}

requestAnimationFrame(frame);
