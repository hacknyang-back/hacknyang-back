// 이야기: 시각 t(0~10초) 하나로 모든 것이 정해진다. 그래서 끝과 처음이 저절로 이어진다
import { CATX, CATF } from './cat-data.js';
import { CUT } from './sign-data.js';
export const T = 10, W = 672, H = 378;
const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), ss = (a, b, x) => { x = cl((x - a) / (b - a)); return x * x * (3 - 2 * x); }, mix = (a, b, k) => a + (b - a) * k;
const FOOTY = 341, HOVER = [331, 116];
// 지나가는 사람: 나타나는 때, 건너는 데 걸리는 시간, 방향, 발의 높이, 옷
export const WALK = [[4.9, 7.4, 1, 313, 0], [5.7, 6.6, -1, 317, 1], [6.6, 7.2, 1, 311, 1], [7.7, 6.8, -1, 312, 0]];   // 빛이 비추는 동안에는 가운데를 비운다
export function frame(time) {
  const raw = ((time % T) + T) % T, t = Math.floor(raw * 12 + 1e-4) / 12, S = {};   // 물건은 1초에 12번만 움직인다(도트 그림답게)
  // 택시: 멀리서 와서 멈추고, 떠난다
  let x, y, s, on = 1, u = 0, v = 0, far = 0;
  if (t < .2) { on = 0; x = 440; y = 80; s = .19; }
  else if (t < 2.6) { u = cl((t - .2) / 2.4); const e = 1 - Math.pow(1 - u, 2.1), z = mix(5.2, 1, e); s = 1 / z; x = mix(436, HOVER[0], ss(0, .92, u)); y = mix(82, HOVER[1], Math.pow(u, 1.6)); if (u > .8) y += Math.sin((u - .8) / .2 * Math.PI) * 4; far = ss(.45, .2, s); }
  else if (t < 7.1) { s = 1; x = HOVER[0]; y = HOVER[1] + Math.round(Math.sin((t - 2.6) * 2.793) * 1.3); }
  else { v = cl((t - 7.1) / 1.9); const e = v * v * (1.35 - .35 * v); s = mix(1, 2.7, e); x = mix(HOVER[0], -330, e); y = mix(HOVER[1], 26, e) - Math.sin(v * Math.PI) * 6; if (v >= 1) on = 0; }
  if (on && s > .97 && s < 1.03) s = 1;
  if (s === 1) { x = Math.round(x); y = Math.round(y); }
  S.taxi = [x, y, s, on]; S.far = far; S.speed = v;
  // 동그란 빛: 두 번 깜빡이고 켜진다
  const q = raw - 2.75; S.spot = q < 0 || q > 4.45 ? 0 : q < .08 ? .55 : q < .2 ? .05 : q < .28 ? .7 : q < .35 ? .25 : q < 4.2 ? mix(.85, 1, ss(.35, .7, q)) : q < 4.27 ? .45 : q < 4.36 ? .8 : .3 * (1 - (q - 4.36) / .09);
  // hello world: 빛이 켜지면 한 글자씩 쳐진다. 그 전에는 커서만 깜빡인다
  const w = cl(Math.floor((raw - 3.0) / .075), 0, CUT.length - 1); S.sign = [w > 0 ? CUT[w] : 0, (w > 0 && w < CUT.length - 1) || (raw * 2) % 1 < .55 ? 1 : 0];
  // 바닥이 먼저 밝아진다
  S.ahead = raw < .1 || raw > 7.9 ? 0 : raw < 2.6 ? ss(.1, 1.7, raw) * mix(.65, 1, ss(1.6, 2.6, raw)) : raw < 7.1 ? 1 : 1 - ss(7.1, 7.9, raw);
  S.aheadX = on ? x : 440; S.aheadS = Math.min(1.6, s);
  // 빛이 떠난 뒤에는 눈이 어둠에 익숙하지 않아 전보다 더 어둡다
  S.night = 1 - .42 * ss(7.0, 7.8, raw) * (1 - ss(8.5, 9.95, raw)) - .12 * S.spot;
  // 냥이: 1/24초마다의 자리와 그림. 다른 그림으로 바꾸려면 tools/cat.py만 고친다
  const n = Math.floor(raw * 24 + 1e-3) % CATX.length, f = CATF[n]; S.foot = [CATX[n], FOOTY]; S.pose = [f % 16 * 96, Math.floor(f / 16) * 136];
  // 우산 끝에서 떨어지는 방울: 떨어지기 시작한 때의 우산 자리에서
  S.drop = [-15, -9, 17, 33].map((dx, i) => { const per = T / (5 + i), ph = ((raw / per + i * .37) % 1) * per, m = Math.floor((((raw - ph) % T + T) % T) * 24) % CATX.length; return [CATX[m] + dx, FOOTY - 88 + 125 * ph * ph]; });
  const blink = (a) => (raw > a && raw < a + .13 ? .12 : 1); S.eye = blink(1.4) * blink(4.42) * blink(6.85) * blink(8.6) * (1 + .1 * Math.sin(raw / T * Math.PI * 10));
  S.walk = WALK.map(([a, d, dir, y, k]) => { const q = ((t - a + T) % T) / d; return q < 1 ? [dir > 0 ? mix(181, 484, q) : mix(484, 181, q), y, Math.floor(q * d * 11 + 1e-3) % 12 + (k ? 12 : 0), dir] : [0, 0, 0, 0]; });
  S.finger = (t > 1.0 && t < 1.2) || (t > 1.35 && t < 1.5) || (t > 8.9 && t < 9.1) || (t > 9.25 && t < 9.4) ? 1 : 0;
  S.t = raw; S.t12 = t; return S;
}
