// 이야기: 시각 t(0~10초) 하나로 모든 것이 정해진다. 그래서 끝과 처음이 저절로 이어진다
import { AT, action } from './action.js';
import { CATX, CATF } from './cat-data.js';
import { CUT } from './sign-data.js';
export const T = 10, W = 672, H = 378;
const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), ss = (a, b, x) => { x = cl((x - a) / (b - a)); return x * x * (3 - 2 * x); }, mix = (a, b, k) => a + (b - a) * k;
const FOOTY = 341, HOVER = [331, 116], PARK = [176, 100];
// 지나가는 사람: 나타나는 때, 건너는 데 걸리는 시간, 방향, 발의 높이, 옷
export const WALK = [[7.0, 7.2, 1, 313, 0], [6.6, 6.6, -1, 317, 1]];   // 빛이 비추고 싸우는 동안에는 가운데를 비운다
export function frame(time) {
  const raw = ((time % T) + T) % T, t = Math.floor(raw * 12 + 1e-4) / 12, S = {};   // 물건은 1초에 12번만 움직인다(도트 그림답게)
  // 택시: 멀리서 날아와 1.2초에 머리 위에 선다. 로봇이 내려서면 왼쪽 위로 비켜서 지켜보다가, 끝나면 OK를 켜고 떠난다
  let x, y, s = 1, on = 1, far = 0;
  if (t < 1.2) { const u = t / 1.2, e = 1 - Math.pow(1 - u, 2.1); s = 1 / mix(5.2, 1, e); x = mix(436, HOVER[0], ss(0, .92, u)); y = mix(82, HOVER[1], Math.pow(u, 1.6)); if (u > .8) y += Math.sin((u - .8) / .2 * Math.PI) * 4; far = ss(.45, .2, s); }
  else { const a = ss(AT.drop - .06, AT.drop + .5, t), z = cl((t - 9.36) / .5); x = mix(HOVER[0], PARK[0], a) - 130 * z * z; y = mix(HOVER[1], PARK[1], a) - 14 * Math.sin(a * Math.PI) - 190 * z * z + Math.round(Math.sin((t - 1.2) * 2.793) * 1.3); if (z >= 1) { on = 0; x = 440; y = 80; s = .19; } }
  if (on && s > .97 && s < 1.03) s = 1;
  if (s === 1) { x = Math.round(x); y = Math.round(y); }
  S.taxi = [x, y, s, on]; S.far = far; S.speed = 0;
  // 동그란 빛: 두 번 깜빡이고 켜진다. 장애가 터지면 두 번 깜빡이고 꺼진다
  const q = raw - 1.24, e = raw - AT.err; S.spot = q < 0 || e > .3 ? 0 : e > 0 ? (e < .06 ? .2 : e < .13 ? .9 : e < .19 ? .15 : e < .25 ? .6 : .1) : q < .07 ? .55 : q < .14 ? .05 : q < .2 ? .7 : q < .25 ? .25 : mix(.85, 1, ss(.25, .45, q));
  // 글자: hello world가 한 글자씩 쳐지고 → 빨간 ERROR가 깜빡이고 → 초록 OK
  const w = cl(Math.floor((raw - 1.38) / .045), 0, CUT.length - 1), bad = raw >= AT.err && raw < AT.ok, ok = raw >= AT.ok && raw < 9.9;
  S.word = bad ? 1 : ok ? 2 : 0; S.sign = bad ? [e < .3 ? (Math.floor(e * 24) % 2 ? 0 : 112) : raw < AT.morph || (raw * 2.5) % 1 < .62 ? 112 : 0, 0] : ok ? [raw - AT.ok < .12 && Math.floor((raw - AT.ok) * 24) % 2 ? 0 : 112, 0] : [w > 0 ? CUT[w] : 0, (w > 0 && w < CUT.length - 1) || (raw * 2) % 1 < .55 ? 1 : 0];
  // 바닥이 먼저 밝아진다
  S.ahead = !on ? 0 : t < 1.2 ? ss(0, .8, raw) * mix(.65, 1, ss(.7, 1.2, t)) : t < 5 ? mix(1, .35, ss(AT.drop, AT.drop + .4, t)) : .35 * (1 - ss(9.3, 9.8, t));
  S.aheadX = on ? x : 440; S.aheadS = Math.min(1.6, s);
  // 장애가 터지면 거리의 불이 깜빡이다 어두워지고, 해결되면 돌아온다
  S.night = raw < AT.err ? mix(.9, 1, ss(0, 1.2, raw)) - .12 * S.spot : e < .3 ? [.45, .95, .4, .8, .5, .62][Math.floor(e / .05)] : raw < AT.ok ? .62 : mix(.72, .9, ss(AT.ok, 9.6, raw));
  // 냥이: 1/24초마다의 자리와 그림. 다른 그림으로 바꾸려면 tools/cat.py만 고친다
  const n = Math.floor(raw * 24 + 1e-3) % CATX.length, f = CATF[n]; S.foot = [raw >= AT.swap && raw < AT.back ? -400 : CATX[n], FOOTY]; S.pose = [f % 16 * 96, Math.floor(f / 16) * 136];
  // 우산 끝에서 떨어지는 방울: 떨어지기 시작한 때의 우산 자리에서
  S.drop = [-15, -9, 17, 33].map((dx, i) => { const per = T / (5 + i), ph = ((raw / per + i * .37) % 1) * per, m = Math.floor((((raw - ph) % T + T) % T) * 24) % CATX.length; return [CATX[m] + dx, FOOTY - 88 + 125 * ph * ph]; });
  const blink = (a) => (raw > a && raw < a + .13 ? .12 : 1); S.eye = blink(.6) * blink(2.5) * (1 + .1 * Math.sin(raw / T * Math.PI * 10));
  S.walk = WALK.map(([a, d, dir, y, k]) => { const q = ((t - a + T) % T) / d; return q < 1 ? [dir > 0 ? mix(181, 484, q) : mix(484, 181, q), y, Math.floor(q * d * 11 + 1e-3) % 12 + (k ? 12 : 0), dir] : [0, 0, 0, 0]; });
  S.finger = (t > .5 && t < .7) || (t > .85 && t < 1.0)  ? 1 : 0;
  S.t = raw; S.t12 = t; S.act = action(raw); return S;
}
