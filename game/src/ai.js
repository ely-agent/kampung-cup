// The brain of every player the human is not holding: keepers that guard the mouth and rush a
// loose ball, outfielders that press, hold a shape and, with the ball, pass, dribble or shoot.
// A decision is re-made a few times a second, so the squads react without jittering.

import { AI, PITCH, TEAMS } from './config.js';
import { dist } from './physics.js';
import { kickTowards } from './match.js';

const goalOf = (team) => ({
  x: PITCH.x + (TEAMS[team].direction > 0 ? PITCH.w : 0),
  y: PITCH.y + PITCH.h / 2,
});

function nearestOpponent(world, p) {
  let best = null;
  let bd = Infinity;
  for (const q of world.players) {
    if (q.team === p.team) continue;
    const d = dist(p, q);
    if (d < bd) {
      bd = d;
      best = q;
    }
  }
  return { player: best, d: bd };
}

function steer(p, tx, ty, sprint) {
  const dx = tx - p.x;
  const dy = ty - p.y;
  const len = Math.hypot(dx, dy) || 1;
  p.want = { x: dx / len, y: dy / len, sprint: sprint && len > 18 };
}

/** The most open teammate in front: space around it, and progress toward the goal. */
function bestPass(world, p) {
  const goal = goalOf(p.team);
  const opp = nearestOpponent(world, p).player;
  let best = null;
  let bestScore = -Infinity;
  for (const q of world.players) {
    if (q.team !== p.team || q.id === p.id) continue;
    const d = dist(p, q);
    if (d < AI.passMin || d > 520) continue;
    const space = nearestOpponent(world, q).d;
    const progress = (q.x - p.x) * Math.sign(goal.x - p.x || 1);
    let lane = 0;
    const mx = (p.x + q.x) / 2;
    const my = (p.y + q.y) / 2;
    for (const o of world.players) {
      if (o.team === p.team) continue;
      lane += Math.max(0, 1 - dist({ x: mx, y: my }, o) / 140);
    }
    const score = space * 1.2 + progress * 0.5 + (q.keeper ? -260 : 0) - lane * 180 - d * 0.12;
    if (score > bestScore) {
      bestScore = score;
      best = q;
    }
  }
  return best;
}

function decideWithBall(world, p) {
  const goal = goalOf(p.team);
  const gd = Math.hypot(goal.x - p.x, goal.y - p.y);
  const foe = nearestOpponent(world, p);
  if (p.kickCooldown > 0) return;
  // Shoot in range when the lane is open, and always from close in: the keeper is a foe too,
  // so a rule that only shoots when no foe is near would never shoot at the goal mouth.
  if (gd < AI.shootRange && (foe.d > 24 || gd < 150)) {
    const spread = 52;
    const ty = goal.y + (world.rng() - 0.5) * spread;
    const power = gd < 200 ? 1 : 0.9;
    kickTowards(world, p, goal.x, ty, 'shot', power);
    world.stats.shots[p.team] += 1;
    p.kickCooldown = 30;
    return;
  }
  if (foe.d < AI.pressureRadius) {
    const mate = bestPass(world, p);
    if (mate) {
      const lead = 0.35;
      const tx = mate.x + mate.vx * lead * 12;
      const ty = mate.y + mate.vy * lead * 12;
      kickTowards(world, p, tx, ty, 'pass', 0.85);
      p.kickCooldown = 24;
      return;
    }
  }
  // Carry it toward the goal, veering around the nearest defender.
  let tx = goal.x;
  let ty = goal.y;
  if (foe.d < 90 && foe.player) {
    ty = p.y + (p.y - foe.player.y > 0 ? 1 : -1) * 70;
  }
  steer(p, tx, ty, true);
}

function keeperAI(world, p) {
  // A keeper holding the ball clears it upfield instead of standing on it.
  if (world.ball.owner === p.id) {
    p.holdClear = (p.holdClear || 0) + 1;
    if (p.holdClear > 24 && p.kickCooldown === 0) {
      const mate = bestPass(world, p);
      const goal = goalOf(p.team);
      if (mate) kickTowards(world, p, mate.x, mate.y, 'pass', 1);
      else kickTowards(world, p, goal.x + (goal.x < PITCH.x + PITCH.w / 2 ? 600 : -600), PITCH.y + PITCH.h / 2, 'pass', 1);
      p.kickCooldown = 40;
      p.holdClear = 0;
    }
    steer(p, p.x, p.y, false);
    return;
  }
  p.holdClear = 0;
  const goal = goalOf(p.team);
  const line = goal.x + (TEAMS[p.team].direction > 0 ? -30 : 30);
  const ball = world.ball;
  const toward = Math.abs(ball.x - goal.x) < 460;
  let ty = PITCH.y + PITCH.h / 2 + (ball.y - (PITCH.y + PITCH.h / 2)) * 0.55;
  ty = Math.min(PITCH.y + PITCH.h / 2 + 66, Math.max(PITCH.y + PITCH.h / 2 - 66, ty));
  let tx = line;
  if (toward && dist(ball, { x: line, y: ty }) < 90) tx = ball.x + (goal.x > ball.x ? 8 : -8);
  if (ball.owner !== null) {
    const owner = world.players.find((q) => q.id === ball.owner);
    if (owner && owner.team !== p.team && dist(owner, goal) < 130) tx = owner.x;
  }
  steer(p, tx, ty, toward);
}

function outfieldAI(world, p) {
  const ball = world.ball;
  const mate = ball.owner !== null ? world.players.find((q) => q.id === ball.owner) : null;
  const ourBall = mate !== null && mate.team === p.team;
  const theirBall = mate !== null && mate.team !== p.team;
  const chaser = world.chasers[p.team] === p.id;
  const goal = goalOf(p.team);

  if (ourBall && mate.id === p.id) {
    decideWithBall(world, p);
    return;
  }
  if (chaser) {
    // Run at where the ball will be, not where it is.
    const tx = ball.x + ball.vx * 6;
    const ty = ball.y + ball.vy * 6;
    steer(p, tx, ty, dist(p, ball) > 70);
    return;
  }
  let tx;
  let ty;
  if (theirBall) {
    // Only the chaser presses; the rest hold a line between their man and the goal.
    tx = p.home.x * 0.7 + ball.x * 0.3;
    ty = p.home.y * 0.7 + ball.y * 0.3;
  } else {
    // Push up the pitch with the ball, keeping the shape's width.
    const push = ourBall ? 0.5 : 0.18;
    tx = p.home.x + (goal.x - p.home.x) * 0.28 * push;
    ty = p.home.y + (ball.y - p.home.y) * 0.15;
  }
  const dx = tx - p.x;
  const dy = ty - p.y;
  if (Math.hypot(dx, dy) > 14) steer(p, tx, ty, theirBall && dist(p, ball) < AI.pressRadius);
  else steer(p, p.x, p.y, false);
}

/** Recompute the two chasers (nearest of each side to the ball), then move every AI player. */
export function updateAI(world) {
  const ball = world.ball;
  for (const team of [0, 1]) {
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
    world.chasers[team] = best ? best.id : null;
  }
  for (const p of world.players) {
    p.want = { x: 0, y: 0, sprint: false };
    if (p.id === world.controlledId) continue;
    if (p.keeper) keeperAI(world, p);
    else outfieldAI(world, p);
  }
}
