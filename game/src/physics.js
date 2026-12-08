// Ball and body motion. One fixed step is 1/60 s, so the numbers in config.js read as pixels
// per step, and a replay of the same inputs is the same match.

import { BALL, GOAL, PITCH, PLAYER } from './config.js';

export const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
export const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

export function stepBall(ball) {
  ball.x += ball.vx;
  ball.y += ball.vy;
  ball.vx *= BALL.friction;
  ball.vy *= BALL.friction;
  if (ball.z > 0 || ball.vz > 0) {
    ball.z += ball.vz;
    ball.vz -= 0.42;
    if (ball.z <= 0) {
      ball.z = 0;
      ball.vz *= -0.35;
      if (Math.abs(ball.vz) < 0.6) ball.vz = 0;
    }
  }
  const speed = Math.hypot(ball.vx, ball.vy);
  if (speed > BALL.maxSpeed) {
    ball.vx = (ball.vx / speed) * BALL.maxSpeed;
    ball.vy = (ball.vy / speed) * BALL.maxSpeed;
  }
  if (speed < 0.06 && ball.z === 0) {
    ball.vx = 0;
    ball.vy = 0;
  }
}

export function movePlayer(p, dx, dy, sprinting, dtSteps = 1) {
  const base = p.keeper ? PLAYER.keeperSpeed : PLAYER.speed;
  const tired = p.stamina < 25 ? PLAYER.tiredFactor : 1;
  const speed = (sprinting && p.stamina > 0 ? PLAYER.sprint : base) * tired * dtSteps;
  p.vx = dx * speed;
  p.vy = dy * speed;
  p.x = clamp(p.x + p.vx, PITCH.x + 8, PITCH.x + PITCH.w - 8);
  p.y = clamp(p.y + p.vy, PITCH.y + 8, PITCH.y + PITCH.h - 8);
  if (Math.abs(dx) > 0.1) p.facing = Math.sign(dx);
  p.kickCooldown = Math.max(0, p.kickCooldown - 1);
  p.stamina = clamp(p.stamina + (sprinting ? -PLAYER.staminaDrain / 60 : PLAYER.staminaRegen / 60), 0, PLAYER.staminaMax);
}

/** The goal mouth a ball at x,y would cross: -1 left, 1 right, 0 none. */
export function goalCrossed(ball) {
  const cy = PITCH.y + PITCH.h / 2;
  const inMouth = Math.abs(ball.y - cy) < GOAL.h / 2 - BALL.radius * 0.5 && ball.z < 46;
  if (!inMouth) return 0;
  if (ball.x < PITCH.x - 2) return -1;
  if (ball.x > PITCH.x + PITCH.w + 2) return 1;
  return 0;
}

/** Out of play, ignoring the goal mouth: returns the touchline side or 0. */
export function outOfPlay(ball) {
  if (ball.x < PITCH.x - 2 || ball.x > PITCH.x + PITCH.w + 2) {
    const cy = PITCH.y + PITCH.h / 2;
    if (Math.abs(ball.y - cy) < GOAL.h / 2 - BALL.radius * 0.5 && ball.z < 46) return 0;
    return ball.x < PITCH.x ? 'left' : 'right';
  }
  if (ball.y < PITCH.y - 2) return 'top';
  if (ball.y > PITCH.y + PITCH.h + 2) return 'bottom';
  return 0;
}
