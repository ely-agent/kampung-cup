// The cast of a match: two squads placed from a formation, and the ball. Nothing here moves
// anything; it only builds the objects that physics, ai and match mutate.

import { FORMATION, PITCH, PLAYER, TEAMS } from './config.js';

let nextId = 1;

export function createBall() {
  return { x: PITCH.x + PITCH.w / 2, y: PITCH.y + PITCH.h / 2, vx: 0, vy: 0, z: 0, vz: 0, owner: null, lastTouch: -1 };
}

/** One player, anchored at its formation spot scaled into the pitch. */
export function createPlayer(teamIndex, spot, isKeeper) {
  const team = TEAMS[teamIndex];
  const x = PITCH.x + spot.x * PITCH.w;
  const y = PITCH.y + spot.y * PITCH.h;
  return {
    id: nextId++,
    team: teamIndex,
    role: spot.role,
    keeper: isKeeper,
    home: { x, y },
    x,
    y,
    vx: 0,
    vy: 0,
    stamina: PLAYER.staminaMax,
    facing: team.direction,
    kickCooldown: 0,
  };
}

export function createSquads() {
  const players = [];
  for (const teamIndex of [0, 1]) {
    const dir = TEAMS[teamIndex].direction;
    for (const spot of FORMATION) {
      // Mirror the shape for the team attacking the other way, keeper must stay last.
      const mirrored = { role: spot.role, x: dir > 0 ? spot.x : 1 - spot.x, y: spot.y };
      players.push(createPlayer(teamIndex, mirrored, spot.role === 'GK'));
    }
  }
  return players;
}

/** Put every player back on its formation spot, ball at the centre spot. */
export function resetPositions(players, ball, kickoffTeam = 0) {
  for (const p of players) {
    p.x = p.home.x;
    p.y = p.home.y;
    p.vx = 0;
    p.vy = 0;
    p.stamina = Math.min(PLAYER.staminaMax, p.stamina + 25);
  }
  // The kicking-off side starts a step outside the centre circle, its two forwards over the ball.
  const base = TEAMS[kickoffTeam].direction;
  const forwards = players.filter((p) => p.team === kickoffTeam && p.role === 'FW');
  forwards.forEach((p, i) => {
    p.x = PITCH.x + PITCH.w / 2 - base * (26 + i * 12);
    p.y = PITCH.y + PITCH.h / 2 + (i === 0 ? -22 : 22);
  });
  ball.x = PITCH.x + PITCH.w / 2;
  ball.y = PITCH.y + PITCH.h / 2;
  ball.vx = 0;
  ball.vy = 0;
  ball.z = 0;
  ball.vz = 0;
  ball.owner = null;
  ball.lastTouch = -1;
}
