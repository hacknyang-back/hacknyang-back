// 한 바퀴를 PNG로 찍는다: node tools/record.mjs 배율 초당장수 폴더 [내몫 전체몫]
import fs from 'node:fs'; import path from 'node:path'; import { open } from './lib.mjs'; import { T } from '../src/scene.js';
const [k, fps, dir, part = 0, parts = 1] = process.argv.slice(2), N = T * fps; fs.mkdirSync(dir, { recursive: true }); const g = await open(k);
for (let i = +part; i < N; i += +parts) fs.writeFileSync(path.join(dir, String(i).padStart(4, '0') + '.png'), await g.shot(i / fps)); await g.close();
