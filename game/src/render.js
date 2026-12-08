// Everything you see: the stands, the pitch markings, the goals and their nets, the players,
// the ball with its shadow, the scoreboard, the clock, the ticker and the overlays. Nothing
// here changes the match; it reads the world and paints it.

import { COLORS, GOAL, H, PITCH, TEAMS, W } from './config.js';

function makeCrowd() {
  const specks = [];
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const band = (x0, y0, x1, y1) => {
    for (let i = 0; i < 260; i++) {
      specks.push({
        x: x0 + rnd() * (x1 - x0),
        y: y0 + rnd() * (y1 - y0),
        c: COLORS.crowd[Math.floor(rnd() * COLORS.crowd.length)],
        r: 1.6 + rnd() * 2.2,
        p: rnd() * Math.PI * 2,
      });
    }
  };
  band(0, 6, W, PITCH.y - 14);
  band(0, PITCH.y + PITCH.h + 14, W, H - 4);
  band(0, PITCH.y, PITCH.x - 10, PITCH.y + PITCH.h);
  band(PITCH.x + PITCH.w + 10, PITCH.y, W, PITCH.y + PITCH.h);
  return specks;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const crowd = makeCrowd();
  const trail = [];
  let celeb = 0;
  let sawPhase = '';

  function drawStands(world, t) {
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#17202b');
    g.addColorStop(0.45, '#1c2836');
    g.addColorStop(1, '#131a23');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    if (world.phase === 'goal' && sawPhase !== 'goal') celeb = 1;
    sawPhase = world.phase;
    celeb = Math.max(0, celeb - 0.012);
    for (const s of crowd) {
      const hop = celeb > 0 ? Math.abs(Math.sin(t * 0.02 + s.p)) * 10 * celeb : 0;
      ctx.fillStyle = s.c;
      ctx.globalAlpha = 0.55 + 0.3 * Math.sin(s.p);
      ctx.beginPath();
      ctx.arc(s.x, s.y - hop, s.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function drawPitch() {
    const { x, y, w, h } = PITCH;
    const stripe = (w / 12) | 0;
    for (let i = 0; i < 12; i++) {
      ctx.fillStyle = i % 2 ? COLORS.grass[1] : COLORS.grass[0];
      ctx.fillRect(x + i * stripe, y, stripe + 1, h);
    }
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.45)';
    ctx.shadowBlur = 24;
    ctx.strokeStyle = 'rgba(0,0,0,0.25)';
    ctx.lineWidth = 2;
    ctx.strokeRect(x, y, w, h);
    ctx.restore();
    ctx.strokeStyle = COLORS.line;
    ctx.lineWidth = 2.4;
    ctx.strokeRect(x + 8, y + 8, w - 16, h - 16);
    ctx.beginPath();
    ctx.moveTo(x + w / 2, y + 8);
    ctx.lineTo(x + w / 2, y + h - 8);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(x + w / 2, y + h / 2, 74, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(x + w / 2, y + h / 2, 4, 0, Math.PI * 2);
    ctx.fillStyle = COLORS.line;
    ctx.fill();
    for (const side of [0, 1]) {
      const sx = side ? x + w - 8 : x + 8;
      const dir = side ? -1 : 1;
      ctx.strokeRect(Math.min(sx, sx + dir * 150), y + h / 2 - 130, 150, 260);
      ctx.strokeRect(Math.min(sx, sx + dir * 58), y + h / 2 - 72, 58, 144);
      ctx.beginPath();
      ctx.arc(sx + dir * 108, y + h / 2, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(sx + dir * 108, y + h / 2, 62, dir > 0 ? -Math.PI / 2.6 : Math.PI - Math.PI / 2.6, dir > 0 ? Math.PI / 2.6 : Math.PI + Math.PI / 2.6);
      ctx.stroke();
      // Corner arcs.
      for (const cy of [y + 8, y + h - 8]) {
        ctx.beginPath();
        ctx.arc(sx, cy, 16, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
  }

  function drawGoal(side) {
    const { x, y, w, h } = PITCH;
    const gy = y + h / 2 - GOAL.h / 2;
    const gx = side ? x + w - 8 : x + 8;
    const dir = side ? 1 : -1;
    ctx.save();
    ctx.strokeStyle = 'rgba(255,255,255,0.75)';
    ctx.lineWidth = 3;
    ctx.strokeRect(Math.min(gx, gx + dir * GOAL.depth), gy, GOAL.depth, GOAL.h);
    ctx.strokeStyle = 'rgba(255,255,255,0.28)';
    ctx.lineWidth = 1;
    for (let i = 1; i < 10; i++) {
      const yy = gy + (GOAL.h / 10) * i;
      ctx.beginPath();
      ctx.moveTo(Math.min(gx, gx + dir * GOAL.depth), yy);
      ctx.lineTo(Math.max(gx, gx + dir * GOAL.depth), yy);
      ctx.stroke();
    }
    for (let i = 1; i < 4; i++) {
      const xx = gx + dir * (GOAL.depth / 4) * i;
      ctx.beginPath();
      ctx.moveTo(xx, gy);
      ctx.lineTo(xx, gy + GOAL.h);
      ctx.stroke();
    }
    ctx.strokeStyle = '#f7f7f7';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(gx, gy);
    ctx.lineTo(gx, gy + GOAL.h);
    ctx.stroke();
    ctx.restore();
  }

  function drawShadow(x, y, r) {
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.beginPath();
    ctx.ellipse(x + 3, y + 4, r * 1.05, r * 0.7, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawPlayer(p, world) {
    const team = TEAMS[p.team];
    const controlled = p.id === world.controlledId;
    const rad = 11;
    drawShadow(p.x, p.y, rad);
    if (p.keeper) {
      ctx.fillStyle = team.keeper;
      ctx.beginPath();
      ctx.arc(p.x, p.y, rad, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = team.kit;
      ctx.beginPath();
      ctx.arc(p.x, p.y, rad, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = team.shorts;
      ctx.beginPath();
      ctx.arc(p.x, p.y + 4, rad * 0.72, 0, Math.PI);
      ctx.fill();
    }
    ctx.strokeStyle = team.trim;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(p.x, p.y, rad - 1, 0, Math.PI * 2);
    ctx.stroke();
    // The number, from the role.
    const num = p.keeper ? 1 : p.role === 'DF' ? 4 : p.role === 'MF' ? 8 : 9;
    ctx.fillStyle = p.keeper ? '#1a1a1a' : team.trim;
    ctx.font = 'bold 11px "Trebuchet MS", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(num), p.x, p.y - 0.5);
    if (controlled) {
      ctx.strokeStyle = '#ffe066';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(p.x, p.y, rad + 4, 0, Math.PI * 2);
      ctx.stroke();
      // Stamina arc under the controlled player.
      const frac = p.stamina / 100;
      ctx.strokeStyle = frac > 0.5 ? '#58d68d' : frac > 0.25 ? '#f4d03f' : '#e74c3c';
      ctx.lineWidth = 3.4;
      ctx.beginPath();
      ctx.arc(p.x, p.y, rad + 8, Math.PI / 2, Math.PI / 2 + Math.PI * 2 * frac);
      ctx.stroke();
    }
    // Facing tick.
    ctx.strokeStyle = 'rgba(255,255,255,0.7)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(p.x + p.facing * (rad + 2), p.y);
    ctx.lineTo(p.x + p.facing * (rad + 6), p.y);
    ctx.stroke();
  }

  function drawBall(ball) {
    const lift = ball.z * 0.55;
    const speed = Math.hypot(ball.vx, ball.vy);
    const prev = trail[trail.length - 1];
    if (prev && Math.hypot(ball.x - prev.x, ball.y - prev.y) > 40) trail.length = 0;
    trail.push({ x: ball.x, y: ball.y - lift, speed });
    if (trail.length > 18) trail.shift();
    // A faint streak behind a fast ball, so it reads at speed.
    for (let i = 0; i < trail.length; i++) {
      const t = trail[i];
      const age = (i + 1) / trail.length;
      if (t.speed < 3) continue;
      ctx.fillStyle = `rgba(251,251,244,${0.04 + 0.16 * age * Math.min(1, t.speed / 12)})`;
      ctx.beginPath();
      ctx.arc(t.x, t.y, 1.5 + 4.5 * age, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.beginPath();
    ctx.ellipse(ball.x + 2, ball.y + 3, 6.4 - lift * 0.05, 4.4 - lift * 0.04, 0, 0, Math.PI * 2);
    ctx.fill();
    const r = 7 + lift * 0.09;
    const y = ball.y - lift;
    ctx.fillStyle = '#fbfbf4';
    ctx.beginPath();
    ctx.arc(ball.x, y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#20242a';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(ball.x, y, r - 0.7, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#20242a';
    ctx.beginPath();
    ctx.arc(ball.x, y, r * 0.36, 0, Math.PI * 2);
    ctx.fill();
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2 + 0.4;
      ctx.beginPath();
      ctx.arc(ball.x + Math.cos(a) * r * 0.7, y + Math.sin(a) * r * 0.7, r * 0.16, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawAim(world, input) {
    const p = world.players.find((q) => q.id === world.controlledId);
    if (!p || world.phase !== 'play') return;
    ctx.save();
    ctx.setLineDash([8, 8]);
    ctx.strokeStyle = 'rgba(255,224,102,0.55)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
    ctx.lineTo(input.mouse.x, input.mouse.y);
    ctx.stroke();
    ctx.restore();
    ctx.strokeStyle = '#ffe066';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(input.mouse.x, input.mouse.y, 10, 0, Math.PI * 2);
    ctx.moveTo(input.mouse.x - 15, input.mouse.y);
    ctx.lineTo(input.mouse.x - 4, input.mouse.y);
    ctx.moveTo(input.mouse.x + 4, input.mouse.y);
    ctx.lineTo(input.mouse.x + 15, input.mouse.y);
    ctx.moveTo(input.mouse.x, input.mouse.y - 15);
    ctx.lineTo(input.mouse.x, input.mouse.y - 4);
    ctx.moveTo(input.mouse.x, input.mouse.y + 4);
    ctx.lineTo(input.mouse.x, input.mouse.y + 15);
    ctx.stroke();
  }

  /** The teammate the next pass would reach, ringed, with the lane from the ball. */
  function drawPassHint(world) {
    const hint = world.passHint;
    if (!hint) return;
    const q = world.players.find((p) => p.id === hint.id);
    if (!q) return;
    ctx.save();
    ctx.strokeStyle = 'rgba(255,224,102,0.9)';
    ctx.lineWidth = 2;
    ctx.setLineDash([5, 7]);
    ctx.beginPath();
    ctx.moveTo(world.ball.x, world.ball.y);
    ctx.lineTo(q.x, q.y);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.beginPath();
    ctx.arc(q.x, q.y, 18, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  /** How far a held shot is charged, as a ring around the shooter. */
  function drawCharge(world) {
    if (!world.charge) return;
    const p = world.players.find((q) => q.id === world.controlledId);
    if (!p) return;
    ctx.save();
    ctx.strokeStyle = '#ff9f43';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 22, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * world.charge);
    ctx.stroke();
    ctx.restore();
  }

  function drawHud(world) {
    const cx = W / 2;
    ctx.save();
    ctx.fillStyle = 'rgba(12,16,22,0.82)';
    roundRect(ctx, cx - 250, 14, 500, 58, 14);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.14)';
    ctx.lineWidth = 1;
    ctx.stroke();
    // Team chips.
    for (const side of [0, 1]) {
      const t = TEAMS[side];
      const bx = cx + (side ? 62 : -206);
      ctx.fillStyle = t.kit;
      roundRect(ctx, bx, 26, 34, 34, 8);
      ctx.fill();
      ctx.fillStyle = t.trim;
      ctx.font = 'bold 13px "Trebuchet MS", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(t.short, bx + 17, 44);
      ctx.fillStyle = COLORS.text;
      ctx.font = 'bold 17px "Trebuchet MS", system-ui, sans-serif';
      ctx.textAlign = side ? 'left' : 'right';
      ctx.fillText(t.name.toUpperCase(), side ? bx + 44 : bx - 10, 43);
    }
    // Score and clock.
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 34px "Trebuchet MS", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`${world.score[0]} : ${world.score[1]}`, cx, 44);
    const minute = Math.min(90, Math.floor(world.clockMin));
    ctx.fillStyle = '#ffe066';
    ctx.font = 'bold 15px "Trebuchet MS", system-ui, sans-serif';
    ctx.fillText(`${minute}' · ${world.half ? '2H' : '1H'}`, cx, 84);
    // Possession bar.
    const tot = world.stats.possession[0] + world.stats.possession[1] || 1;
    const p0 = world.stats.possession[0] / tot;
    const bw = 240;
    ctx.fillStyle = 'rgba(12,16,22,0.7)';
    roundRect(ctx, 18, H - 58, bw, 12, 6);
    ctx.fill();
    ctx.fillStyle = TEAMS[1].kit;
    roundRect(ctx, 18, H - 58, bw, 12, 6);
    ctx.fill();
    ctx.fillStyle = TEAMS[0].kit;
    roundRect(ctx, 18, H - 58, Math.max(12, bw * p0), 12, 6);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.7)';
    ctx.font = '11px "Trebuchet MS", system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`POSSESSION ${Math.round(p0 * 100)}% · ${100 - Math.round(p0 * 100)}%`, 18, H - 66);
    ctx.textAlign = 'right';
    ctx.fillText(`SHOTS ${world.stats.shots[0]} · ${world.stats.shots[1]}`, W - 18, H - 66);
    ctx.restore();
  }

  function drawTicker(world) {
    ctx.save();
    ctx.fillStyle = 'rgba(10,13,18,0.86)';
    ctx.fillRect(0, H - 34, W, 34);
    ctx.fillStyle = '#ffe066';
    ctx.font = 'bold 14px "Trebuchet MS", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const text = world.callout || 'Kampung Cup · main dengan WASD, klik untuk tembak, spasi umpan, shift sprint';
    ctx.fillText(text, W / 2, H - 17);
    ctx.restore();
  }

  function banner(text, sub) {
    ctx.save();
    ctx.fillStyle = 'rgba(8,10,14,0.55)';
    ctx.fillRect(0, H / 2 - 70, W, 140);
    ctx.fillStyle = '#ffe066';
    ctx.font = 'bold 58px "Trebuchet MS", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, W / 2, H / 2 - 10);
    if (sub) {
      ctx.fillStyle = COLORS.text;
      ctx.font = 'bold 22px "Trebuchet MS", system-ui, sans-serif';
      ctx.fillText(sub, W / 2, H / 2 + 40);
    }
    ctx.restore();
  }

  function drawOverlays(world) {
    if (world.phase === 'kickoff') banner('KICK OFF', TEAMS[world.kickoffTeam].name + ' memulai');
    else if (world.phase === 'goal') {
      const scorer = world.lastGoal ?? (world.score[0] > world.score[1] ? 0 : 1);
      banner('GOAL!', `${TEAMS[scorer].name} · ${world.score[0]} : ${world.score[1]}`);
    }
    else if (world.phase === 'halftime') banner('HALF TIME', `${world.score[0]} : ${world.score[1]}`);
    else if (world.phase === 'fulltime') {
      const result = world.winner === -1 ? 'SERI' : `${TEAMS[world.winner].name.toUpperCase()} MENANG`;
      banner('FULL TIME', `${world.score[0]} : ${world.score[1]} · ${result} · tekan R untuk main lagi`);
    }
  }

  return {
    draw(world, input, t) {
      drawStands(world, t);
      drawPitch();
      drawGoal(0);
      drawGoal(1);
      for (const p of world.players) drawPlayer(p, world);
      drawBall(world.ball);
      drawAim(world, input);
      drawPassHint(world);
      drawCharge(world);
      drawHud(world);
      drawTicker(world);
      drawOverlays(world);
    },
  };
}
