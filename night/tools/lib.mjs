// 브라우저(크로미움)로 장면을 연다. Playwright가 있는 폴더를 NODE_LIB로 알려 준다: NODE_LIB=$(npm root -g)/ node tools/shot.mjs 2 5
import { createRequire } from 'node:module'; import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; const { chromium } = createRequire(process.env.NODE_LIB || import.meta.url)('playwright');
export const root = path.resolve(import.meta.dirname, '..');
export async function open(k) {
  const type = { '.js': 'text/javascript', '.png': 'image/png', '.html': 'text/html' };
  const srv = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]), f = path.join(root, u.startsWith('/art/') ? '' : 'src', u); if (!f.startsWith(root) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': type[path.extname(f)] || '' }); r.end(fs.readFileSync(f)); }).listen(0, '127.0.0.1');
  await new Promise((r) => srv.once('listening', r)); const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), p = await b.newPage();
  await p.goto(`http://127.0.0.1:${srv.address().port}/index.html?k=${k}`); await p.waitForFunction(() => window.ready || window.err); const err = await p.evaluate(() => window.err); if (err) { await b.close(); srv.close(); throw new Error(err); }
  return { shot: async (t) => Buffer.from((await p.evaluate(([t, slow]) => { R.draw(t, slow); return R.canvas.toDataURL('image/png'); }, [t, +process.env.SLOW || 0])).split(',')[1], 'base64'), close: async () => { await b.close(); srv.close(); } };
}
