// 뒤쪽 6초의 악보: 어떤 그림이 언제, 어디에서, 어느 겹에 나오는지만 적는다. 그림은 art/cyber/의 폴더에서 온다(tools/pack.py)
// 때를 바꾸려면 AT의 수만 고친다. 전체는 늘 10초이고, 카메라는 베는 때(AT.near부터 AT.wide까지)에만 다가간다
import { CLIPS } from './clip-data.js';
export const AT = { err: 3.0, drop: 3.42, morph: 3.74, swap: 3.82, hop: 4.42, run: 4.74, strike: 5.08, wall: 5.24, kick: 5.68, hold: 5.96, near: 6.0, dive: 6.44, hit: 6.52, freeze: .14, land: 6.82, wide: 7.36, turn: 7.36, slip: 7.42, boom: 7.86, ok: 8.62, back: 9.1, end: 9.4 };
const GROUND = 341, SC = .75, MID = 45, FY = GROUND - MID, WALL = 640, BOT = 482;      // 발이 닿는 높이, 전사 그림의 크기(우산 냥이와 같은 키), 발에서 몸 가운데까지, 벽, 로봇의 자리
export const CUTLINE = [470, 180, -.838, .545];                                           // 로봇을 벤 선: 지나는 점과 방향(오른쪽 위에서 왼쪽 아래)
const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), ss = (a, b, x) => { x = cl((x - a) / (b - a)); return x * x * (3 - 2 * x); }, mix = (a, b, k) => a + (b - a) * k;
const pick = (c, ms) => { let i = 0; while (i < c.ms.length - 1 && ms >= c.ms[i]) ms -= c.ms[i++]; return i; }, total = (c) => c.ms.reduce((a, b) => a + b, 0);
const loop = (name, t) => { const c = CLIPS[name]; return pick(c, (t * 1000) % total(c)); }, once = (name, q) => { const c = CLIPS[name]; return pick(c, cl(q, 0, .9999) * total(c)); };
// 냥이: [시각, 동작, 그림 번호, 뒤집기(왼쪽 보기), 돌리기(반시계로 90도씩)]. 달리기만 제 빠르기로 되풀이한다
const CAT = [[AT.swap, 'transform', 0], [4.0, 'transform', 1], [4.14, 'transform', 2], [4.32, 'transform', 3], [AT.hop, 'jump', 1], [AT.hop + .06, 'jump', 2], [AT.run - .08, 'jump', 0], [AT.run, 'run'], [AT.wall, 'run', -1, 0, 1],
  [AT.kick, 'jump', 2, 0, 1], [AT.kick + .07, 'jump', 2, 0, 2], [AT.kick + .14, 'jump', 2, 1, 3], [AT.kick + .21, 'jump', 2, 1, 0], [AT.hold, 'jump', 3, 1], [AT.hit, 'slash', 1, 1], [AT.hit + AT.freeze + .02, 'slash', 2, 1], [AT.land, 'slash', 3, 1], [AT.land + .1, 'slash', 4, 1], [AT.land + .22, 'slash', 5, 1],
  [AT.turn, 'finish', 0], [AT.turn + .1, 'finish', 1], [AT.turn + .2, 'finish', 2], [8.5, 'finish', 3], [8.78, 'finish', 4]];
const pose = (t) => { let k = CAT[0]; for (const c of CAT) if (t >= c[0]) k = c; return { clip: k[1], frame: k[2] >= 0 ? k[2] : loop('run', t - AT.run + .19), hf: k[3] || 0, rot: k[4] || 0 }; };
// 로봇: [시각, 동작, 그림 번호]
const BOTS = [[0, 'robot_land', 0], [AT.drop, 'robot_land', 1], [AT.drop + .14, 'robot_land', 2], [AT.drop + .28, 'robot_land', 3], [4.5, 'robot_punch', 0], [4.7, 'robot_punch', 1], [AT.strike, 'robot_punch', 2], [5.36, 'robot_punch', 3], [5.6, 'robot_land', 3], [AT.hit, 'robot_hit', 0], [AT.hit + .26, 'robot_hit', 1]];
// 몸 가운데의 길: [시각, x, y, 그 자리까지 가는 모양]. 모양 0은 고르게, 1은 부드럽게, 2는 점점 빠르게, 3은 점점 느리게
const WAY = [[AT.hop, 334, FY, 0], [AT.run - .08, 186, FY, 1], [AT.run, 186, FY, 0], [AT.wall, WALL - 66, FY, 2], [AT.wall + .05, WALL - MID, 272, 0], [AT.kick, WALL - MID, 100, 3], [AT.hold, 556, 76, 3], [AT.dive, 546, 84, 0], [AT.hit, 532, 112, 2], [AT.hit + AT.freeze, 530, 114, 0], [AT.land, 250, FY, 0]];
const way = (t) => { if (t <= WAY[0][0]) return [WAY[0][1], WAY[0][2]]; for (let i = 1; i < WAY.length; i++) if (t < WAY[i][0]) { const a = WAY[i - 1], b = WAY[i]; let k = (t - a[0]) / (b[0] - a[0]); k = [k, k * k * (3 - 2 * k), k ** 1.4, 1 - (1 - k) ** 1.8][b[3]]; return [mix(a[1], b[1], k), mix(a[2], b[2], k) - (i === 1 ? 44 * 4 * k * (1 - k) : 0)]; } return [250, FY]; };
const body = (t) => { const p = way(t); p[0] -= 168 * (1 - (1 - cl((t - AT.boom - .03) / .6)) ** 2.4); return p; };                                                   // 폭발에 밀려 처음 자리(82)로 간다
const fast = (t) => Math.max(ss(AT.hop, AT.hop + .04, t) * (1 - ss(AT.run - .1, AT.run - .04, t)), ss(AT.run, AT.run + .08, t) * (1 - ss(AT.hold - .05, AT.hold + .1, t)), ss(AT.dive, AT.hit, t) * (1 - ss(AT.land, AT.land + .12, t)));
// 잔불꽃: 쇠가 갈릴 때처럼 주황색 줄기가 사방으로 튄다. 점 하나는 [x, y, 뜨거움(1이면 희고 0이면 검붉다)]
const rnd = (n) => { const x = Math.sin(n * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); };
const SHOWERS = [   // [시각, 이어지는 시간, 개수, 자리, 방향, 퍼짐, 빠르기, 수명, 앞을 막는 x]
  [AT.hit, .12, 190, () => [CUTLINE[0] + 78, CUTLINE[1] - 54], -.5, 4.4, 520, .5],
  [AT.hit + AT.freeze, .16, 380, (k) => [CUTLINE[0] + 92 - 190 * k * .838, CUTLINE[1] - 64 + 190 * k * .545], -.62, 3.6, 560, .6],
  [AT.hit + AT.freeze + .16, .62, 110, (k, r) => [CUTLINE[0] + (r - .5) * 170 * .838, CUTLINE[1] - (r - .5) * 170 * .545], 1.57, 2.2, 110, .5],
  [AT.drop, .04, 40, (k, r) => [BOT + (r - .5) * 150, GROUND - 2], -1.57, 2.5, 190, .3], [AT.strike, .04, 60, () => [BOT - 108, GROUND - 4], -1.57, 2.7, 270, .34],
  [AT.boom, .06, 150, () => [BOT, 250], -1.57, 5.4, 520, .7], [AT.boom + .04, .46, 170, (k, r, t) => [body(t)[0] + 66, FY + 6 - 44 + r * r * 80], -2.75, .9, 330, .34], [AT.boom + .02, .5, 130, (k, r, t) => [body(t)[0] + 72, FY + 6 + (r - .5) * 84], -.9, 2.2, 170, .26]];
const dots = (t) => { const o = []; SHOWERS.forEach(([a, d, n, at, dir, w, v, life], s) => { if (t < a || t > a + d + life * 1.4) return; for (let i = 0; i < n; i++) { const q = i + s * 997, b = a + d * (i + rnd(q)) / n, L = life * (.45 + .95 * rnd(q + .3)), u = t - b; if (u < 0 || u > L) continue;
  const p = at((b - a) / d, rnd(q + .6), b), e = dir + (rnd(q + .1) + rnd(q + .8) - 1) * w, z = v * (.25 + rnd(q + .5) ** 1.5), hot = (1 - u / L) ** .6, len = Math.max(1, Math.round((2 + z / 45) * hot)); for (let j = 0; j < len; j++) { const x = Math.max(0, u - j * .0042), f = (1 - Math.exp(-3.2 * x)) / 3.2, X = p[0] + Math.cos(e) * z * f, Y = p[1] + Math.sin(e) * z * f + 260 * x * x; if (Y < GROUND + 14) o.push(Math.floor(X) + .5, Math.floor(Y) + .5, hot * (1 - j / len * .7)); } } }); return new Float32Array(o); };
export function action(t) {
  if (t < AT.err || t >= AT.end) return null;
  const L = [], add = (clip, frame, x, y, o = {}) => L.push({ clip, frame, x, y, ...o }), S = { sprites: L, t }, [cx, cy] = body(t), cat = pose(t), go = fast(t);
  // 코드의 비: 장애와 함께 위에서부터 쏟아져 내리고, 해결되면 위에서부터 그친다. 값은 비가 있는 곳의 아래 끝과 위 끝
  S.rain = [mix(-60, 470, ss(AT.err + .05, AT.err + .6, t)), mix(-90, 470, ss(AT.ok - .12, AT.ok + .6, t))]; S.frame = loop('code_rain', t);
  // 확대는 벨 때만: 공중에서 멈춘 때부터 착지해 멈춘 때까지. 1.5배면 거리의 한 점이 내보낸 화면의 정확히 3칸이다
  const near = t >= AT.near && t < AT.wide, m = ss(AT.hit + .1, AT.land + .04, t); S.zoom = near ? 1.5 : 1; S.org = near ? [Math.round(mix(224, 140, m)), Math.round(mix(-14, 120, m))] : [0, 0];
  // ---- 로봇: 떨어지고, 내리치고, 베이고, 갈라진다
  if (t >= AT.drop - .16 && t < AT.boom + .06) { const y = GROUND - 420 * (1 - cl((t - AT.drop + .16) / .16) ** 1.6), r = BOTS.filter((c) => t >= c[0]).pop(), jit = t > AT.hit && t < AT.hit + .3 || t > AT.slip ? Math.round(Math.sin(t * 130) * 1.6) : 0;
    add(r[1], r[2], BOT + jit, y, { mirror: 1, bot: 1, cut: t > AT.hit + AT.freeze ? 1 : 0, burn: cl((t - AT.hit - AT.freeze) / .16), slide: t > AT.slip ? 66 * ((t - AT.slip) / (AT.boom - AT.slip)) ** 1.5 : 0, hot: ss(AT.boom - .22, AT.boom, t) * .5 }); }
  const ring = (a, x, y, d = .4, warm = 0) => { if (t >= a && t < a + d) add('shockwave', once('shockwave', (t - a) / d), x, y, { add: 1, warm }); }, spark = (a, x, y, d = .45) => { if (t >= a && t < a + d) add('sparks', once('sparks', (t - a) / d), x, y, { add: 1, scale: .5 }); };
  ring(AT.drop, BOT, GROUND + 4, .4, 1); ring(AT.strike, BOT - 108, GROUND + 4, .4, 1); spark(AT.strike, BOT - 108, GROUND - 14, .3);
  // ---- 폭발: 쿵, 쿵, 콰앙
  [[AT.boom - .2, BOT + 62, GROUND, .5], [AT.boom - .08, BOT - 56, GROUND + 5, .5], [AT.boom - .12, BOT - 26, GROUND + 6, 1.15]].forEach(([a, x, y, d], i) => { if (t >= a && t < a + d) add('explosion', once('explosion', (t - a) / d), x, y, { mirror: 1, add: 1, scale: i === 2 ? 1.5 : 1 }); });
  ring(AT.boom, BOT - 26, GROUND + 6, .45, 1);
  // ---- 노란 빛줄기, 잔상, 냥이
  S.trail = []; if (go > 0 || fast(t - .16) > 0) for (let i = 0; i <= 14; i++) { const b = t - i * .013, p = body(b); S.trail.push(p[0], p[1] + (b > AT.hit ? 24 : 6), 5.5 * Math.min(1, (i + .5) / 3) * (1 - i / 14) * fast(b)); }
  const one = (p, x, y, o) => add(p.clip, p.frame, x, y, { hf: p.hf, rot: p.rot, body: 1, scale: SC, ...o });
  if (go > .1) for (const n of [2, 1]) { const b = t - n * .042, q = body(b); if (b > AT.swap) one(pose(b), q[0], q[1], { ghost: (.5 - n * .15) * go }); }
  if (t >= AT.swap && t < AT.back) one(cat, cx, cy, { mirror: 1, rim: ss(AT.swap, 4.3, t) * (1 - ss(8.5, 8.9, t)), lit: mix(.6, 1.25, ss(AT.swap, 4.02, t)) * (1 - .62 * ss(8.55, AT.back, t)) });   // 처음과 끝은 거리의 어둠에 맞춘다
  // ---- 냥이 앞의 효과
  if (t >= AT.morph && t < 4.5) add('transform_energy', once('transform_energy', (t - AT.morph) / .76), 334, FY - 4, { add: 1 });
  ring(AT.hop + .02, 334, GROUND + 3, .34);
  if (t >= AT.hit - .06 && t < AT.hit + .3) add('slash_arc', once('slash_arc', (t - AT.hit + .06) / .36), cx - 6, cy + 4, { add: 1 });
  spark(AT.hit, CUTLINE[0] + 78, CUTLINE[1] - 54, .3); spark(AT.hit + AT.freeze + .05, CUTLINE[0] - 60, CUTLINE[1] + 46, .27); 
  S.dots = dots(t);
  // ---- 화면 흔들림과 빛(한 번씩만, 하얗게 덮지 않는다)
  const q = (a, d) => (t >= a && t < a + d ? 1 - (t - a) / d : 0), n = Math.floor(t * 24), amp = 2 * q(AT.err, .2) + 6 * q(AT.drop, .34) + 4 * q(AT.strike, .2) + 3 * q(AT.hit, .2) + 2.5 * q(AT.boom - .2, .1) + 3 * q(AT.boom - .08, .08) + 9 * q(AT.boom, .55) ** 1.5;
  S.shake = [Math.round(Math.sin(n * 2.4) * amp), Math.round(Math.cos(n * 3.7) * amp * .7)];
  S.green = .8 * q(AT.morph + .02, .3) + .9 * q(4.3, .3); S.fire = .9 * q(AT.hit, .24) + .5 * q(AT.boom - .2, .12) + .6 * q(AT.boom - .08, .08) + 1.9 * q(AT.boom, .85) + .14 * (t > AT.hit + AT.freeze && t < AT.boom ? 1 : 0);
  S.alarm = t < AT.ok ? (t < AT.morph || (t * 2.5) % 1 < .62 ? 1 : .25) : 0;
  S.at = t < 5.5 ? [cx, cy] : t < AT.hit + .3 ? [CUTLINE[0] + 30, CUTLINE[1] - 24] : [BOT, 250]; S.cat = [cx, cy]; return S;
}
