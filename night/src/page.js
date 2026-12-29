import { createRenderer } from './render.js';
import { T } from './scene.js';
const $ = (id) => document.getElementById(id), c = $('c'), still = matchMedia('(prefers-reduced-motion: reduce)');
let R, at = still.matches ? 5.0 : 0, last = 0, play = !still.matches;
const fit = () => { const b = $('box').getBoundingClientRect(), d = devicePixelRatio, w = Math.min(2688, Math.max(672, Math.round(Math.min(b.width, b.height * 16 / 9) * d))); if (c.width !== w) { c.width = w; c.height = Math.round(w * 9 / 16); } if (R) R.draw(at); };
const button = () => { $('p').textContent = play ? '멈추기' : '움직이기'; };
function loop(now) { requestAnimationFrame(loop); if (!play || document.hidden) { last = now; return; } if (now - last < 40) return; at = $('a').paused ? (at + Math.min(.1, (now - last) / 1000)) % T : $('a').currentTime; last = now; R.draw(at); }
fit(); createRenderer(c, ART).then((r) => { R = r; fit(); $('w').remove(); addEventListener('resize', fit); button(); requestAnimationFrame(loop); }, (e) => { $('w').textContent = '이 브라우저에서는 그릴 수 없습니다. MP4로 봐 주세요. (' + e.message + ')'; });
$('p').onclick = () => { play = !play; if (!play) $('a').pause(), $('s').textContent = '소리 켜기'; button(); };
$('s').onclick = () => { const a = $('a'); if (a.paused) { a.currentTime = at % T; a.play(); play = true; button(); $('s').textContent = '소리 끄기'; } else { a.pause(); $('s').textContent = '소리 켜기'; } };
$('f').onclick = () => document.fullscreenElement ? document.exitFullscreen() : $('box').requestFullscreen?.();
if (!$('box').requestFullscreen) $('f').remove(); // 아이폰에는 전체 화면 기능이 없다
