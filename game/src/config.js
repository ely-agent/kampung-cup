// Every tunable number of the match lives here, so the rest of the game states what it means
// and never hides a constant in a formula. Units: pixels and seconds unless a name says otherwise.

export const W = 1280;
export const H = 720;
export const PITCH = { x: 78, y: 96, w: W - 156, h: H - 176 };
export const GOAL = { h: 150, depth: 26 };

export const TEAMS = [
  {
    id: 'garuda', name: 'Garuda Merah', short: 'GAR', kit: '#d93a32', trim: '#ffe9c7',
    shorts: '#7d1a16', keeper: '#f2b705', direction: 1,
  },
  {
    id: 'banteng', name: 'Banteng Biru', short: 'BAN', kit: '#2f63c9', trim: '#e8f0ff',
    shorts: '#173a80', keeper: '#16b8a6', direction: -1,
  },
];

export const FORMATION = [
  { role: 'GK', x: 0.045, y: 0.5 },
  { role: 'DF', x: 0.22, y: 0.26 },
  { role: 'DF', x: 0.22, y: 0.74 },
  { role: 'MF', x: 0.42, y: 0.5 },
  { role: 'FW', x: 0.6, y: 0.3 },
  { role: 'FW', x: 0.6, y: 0.7 },
];

export const PLAYER = {
  radius: 11,
  speed: 2.35,
  sprint: 3.4,
  keeperSpeed: 3.1,
  staminaMax: 100,
  staminaDrain: 26,
  staminaRegen: 7,
  tiredFactor: 0.55,
  controlRadius: 17,
  tackleRadius: 21,
};

export const BALL = {
  radius: 7,
  friction: 0.9825,
  passSpeed: 8.2,
  shotSpeed: 15.5,
  maxSpeed: 17,
  dribbleDist: 15,
};

export const MATCH = {
  halfSeconds: 60,
  halves: 2,
  gameMinutes: 90,
  kickoffFreeze: 1.6,
  goalFreeze: 3.2,
  outFreeze: 0.8,
};

export const AI = {
  thinkEvery: 0.22,
  pressRadius: 220,
  shootRange: 330,
  passMin: 60,
  pressureRadius: 46,
};

export const COLORS = {
  grass: ['#1f7a3d', '#1b6f37'],
  grassStripe: 8,
  line: 'rgba(255,255,255,0.82)',
  crowd: ['#e8c07a', '#c94f4f', '#4f7bc9', '#e8e2d2', '#7a4fc9', '#3aa66b', '#d9a13a'],
  text: '#f7f3e8',
};
