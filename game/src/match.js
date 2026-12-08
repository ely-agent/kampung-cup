// The rulebook and the clock: kick-off, goals, the ball out of play, half time, full time,
// possession and the kick itself. Everything that changes the score lives here.

import { MATCH, PITCH, PLAYER, BALL } from './config.js';
import { createBall, createSquads, resetPositions } from './entities.js';
import { dist, goalCrossed, movePlayer, outOfPlay, stepBall } from './physics.js';

/** Small deterministic generator: the same seed plays the same match twice. */
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function createMatch() {
  const players = createSquads();
  const ball = createBall();
  const world = {
    players,
    ball,
    score: [0, 0],
    half: 0,
    clockMin: 0,
    phase: 'kickoff',
    freeze: MATCH.kickoffFreeze,
    controlledId: null,
    chasers: [null, null],
    stats: { shots: [0, 0], possession: [0, 0] },
    tick: 0,
    rng: mulberry32(0xc0ffee),
    events: [],
    winner: null,
    kickoffTeam: 0,
    callout: '',
    calloutTtl: 0,
    // What the human's next pass would reach and how far a held shot is charged: the renderer
    // reads them, main.js keeps them, and the match itself never does.
    passHint: null,
    charge: 0,
    lastGoal: null,
  };
  resetPositions(players, ball, 0);
  return world;
}

export function say(world, text, ttl = 110) {
  world.callout = text;
  world.calloutTtl = ttl;
}

/** Strike the ball from p toward (tx, ty). The kicker may not reclaim it for a moment. */
export function kickTowards(world, p, tx, ty, kind, power = 1) {
  const ball = world.ball;
  const dx = tx - p.x;
  const dy = ty - p.y;
  const len = Math.hypot(dx, dy) || 1;
  const speed = (kind === 'shot' ? BALL.shotSpeed : BALL.passSpeed) * power;
  ball.vx = (dx / len) * speed;
  ball.vy = (dy / len) * speed;
  if (kind === 'shot') {
    ball.z = 5;
    ball.vz = 2.4 * power;
  }
  ball.owner = null;
  ball.lastTouch = p.team;
  ball.ignore = p.id;
  ball.ignoreFor = 9;
  p.kickCooldown = Math.max(p.kickCooldown, 10);
  world.events.push({ type: kind, team: p.team, x: p.x, y: p.y });
}

function owner(world) {
  const ball = world.ball;
  return ball.owner === null ? null : world.players.find((p) => p.id === ball.owner) || null;
}

function updatePossession(world) {
  const ball = world.ball;
  if (ball.ignoreFor > 0) ball.ignoreFor -= 1;
  const ownerP = owner(world);
  if (ownerP) {
    ownerP.hold = (ownerP.hold || 0) - 1;
    if (dist(ownerP, ball) > 30) ball.owner = null;
  }
  if (ball.owner === null && ball.z < 3) {
    let best = null;
    let bd = Infinity;
    for (const p of world.players) {
      if (p.id === ball.ignore && ball.ignoreFor > 0) continue;
      const d = dist(p, ball);
      if (d < bd) {
        bd = d;
        best = p;
      }
    }
    if (best && bd < PLAYER.controlRadius) {
      ball.owner = best.id;
      best.hold = 10;
      ball.lastTouch = best.team;
      ball.vx *= 0.2;
      ball.vy *= 0.2;
    }
  }
  // A tackle: a defender at the carrier's shoulder can win the ball outright.
  const carrier = owner(world);
  if (carrier && carrier.hold <= 0) {
    for (const p of world.players) {
      if (p.team === carrier.team) continue;
      if (dist(p, carrier) < PLAYER.tackleRadius && world.rng() < 0.055) {
        world.ball.owner = p.id;
        p.hold = 10;
        world.ball.lastTouch = p.team;
        world.events.push({ type: 'tackle', team: p.team, x: p.x, y: p.y });
        break;
      }
    }
  }
  if (ball.owner !== null) {
    const p = owner(world);
    if (p) world.stats.possession[p.team] += 1;
  }
}

function dribble(world) {
  const p = owner(world);
  if (!p) return;
  const ball = world.ball;
  const ahead = p.role === 'GK' ? 10 : BALL.dribbleDist;
  ball.x = p.x + p.facing * ahead * 0.6;
  ball.y = p.y + 2;
  ball.vx = p.vx;
  ball.vy = p.vy;
  ball.z = 0;
}

function placeThrowIn(world, side) {
  const ball = world.ball;
  const team = 1 - ball.lastTouch;
  const y = Math.min(PITCH.y + PITCH.h - 20, Math.max(PITCH.y + 20, ball.y));
  const x = side === 'left' ? PITCH.x + 24 : side === 'right' ? PITCH.x + PITCH.w - 24 : Math.min(PITCH.x + PITCH.w - 20, Math.max(PITCH.x + 20, ball.x));
  ball.x = x;
  ball.y = side === 'top' ? PITCH.y + 24 : side === 'bottom' ? PITCH.y + PITCH.h - 24 : y;
  ball.vx = 0;
  ball.vy = 0;
  ball.z = 0;
  // The nearest outfielder of the team that did not touch it last stands over the ball.
  let best = null;
  let bd = Infinity;
  for (const p of world.players) {
    if (p.team !== team || p.keeper) continue;
    const d = dist(p, ball);
    if (d < bd) {
      bd = d;
      best = p;
    }
  }
  if (best) {
    best.x = ball.x;
    best.y = ball.y + 6;
    ball.lastTouch = team;
  }
  say(world, team === 0 ? 'Lemparan ke dalam: Garuda Merah' : 'Lemparan ke dalam: Banteng Biru', 80);
}

function beginKickoff(world, team) {
  resetPositions(world.players, world.ball, team);
  world.kickoffTeam = team;
  world.phase = 'kickoff';
  world.freeze = MATCH.kickoffFreeze;
  world.controlledId = world.players.find((p) => p.team === 0 && p.role === 'FW').id;
}

function afterGoal(world, team) {
  world.score[team] += 1;
  world.phase = 'goal';
  world.freeze = MATCH.goalFreeze;
  world.lastGoal = team;
  world.events.push({ type: 'goal', team, minute: Math.floor(world.clockMin) });
  say(world, team === 0 ? 'GOL! Garuda Merah!' : 'GOL! Banteng Biru!', 200);
  world.kickoffTeam = 1 - team;
}

/** One fixed step of the match. The caller moves the human player; everything else is here. */
export function stepMatch(world) {
  world.tick += 1;
  if (world.calloutTtl > 0) world.calloutTtl -= 1;
  if (world.phase === 'kickoff' || world.phase === 'goal' || world.phase === 'out' || world.phase === 'halftime') {
    world.freeze -= 1 / 60;
    if (world.freeze <= 0) {
      if (world.phase === 'halftime') {
        world.half = 1;
        world.clockMin = 45;
        beginKickoff(world, 1);
      } else if (world.phase === 'goal') {
        beginKickoff(world, world.kickoffTeam);
      } else {
        world.phase = 'play';
      }
    }
    return;
  }
  if (world.phase === 'fulltime') return;

  // The clock: 90 minutes over two halves of real time.
  world.clockMin += (MATCH.gameMinutes / (MATCH.halves * MATCH.halfSeconds)) / 60;

  for (const p of world.players) {
    if (p.want) movePlayer(p, p.want.x, p.want.y, p.want.sprint);
    else movePlayer(p, 0, 0, false);
  }
  stepBall(world.ball);
  updatePossession(world);
  dribble(world);

  const scored = goalCrossed(world.ball);
  if (scored) {
    // The right goal is team 0's: it attacks right.
    afterGoal(world, scored === 1 ? 0 : 1);
    return;
  }
  const out = outOfPlay(world.ball);
  if (out) {
    placeThrowIn(world, out);
    world.phase = 'out';
    world.freeze = MATCH.outFreeze;
    return;
  }
  if (world.half === 0 && world.clockMin >= 45) {
    world.phase = 'halftime';
    world.freeze = 2.2;
    say(world, 'TURUN MINUM', 140);
    return;
  }
  if (world.half === 1 && world.clockMin >= 90) {
    world.phase = 'fulltime';
    world.winner = world.score[0] > world.score[1] ? 0 : world.score[1] > world.score[0] ? 1 : -1;
    say(world, 'PELUIT PANJANG', 400);
  }
}

export function restartMatch(world) {
  const fresh = createMatch();
  Object.assign(world, fresh);
  beginKickoff(world, 0);
  world.controlledId = world.players.find((p) => p.team === 0 && p.role === 'FW').id;
}
