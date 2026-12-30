# 휴대폰과 AVIF를 못 여는 브라우저가 볼 그림(WebP). 잔잔한 곳은 1초에 12장, 싸우는 곳은 더 많이 넣을 수 있다. 101부터는 손실 없이 묶는다
# python3 tools/webp.py 프레임폴더 결과 화질 [이만큼 안 바뀐 점은 그대로] [싸우는 곳의 1초 장수] [가로]
import sys, glob; import numpy as np; from PIL import Image
files = sorted(glob.glob(sys.argv[1] + '/*.png')); q = int(sys.argv[3]); keep = float(sys.argv[4]) if len(sys.argv) > 4 else 10; fps = int(sys.argv[5]) if len(sys.argv) > 5 else 24; W = int(sys.argv[6]) if len(sys.argv) > 6 else 1344
A, B = 71, 216   # 싸우는 곳: 2.96초부터 9초까지(24분의 1초 단위)
pick = [i for i in range(240) if (i % (24 // fps) == 0 if A <= i < B else i % 2 == 0)]; ms = [round((n * 1000) / 24) - round(i * 1000 / 24) for i, n in zip(pick, pick[1:] + [240])]
raw = [np.asarray(Image.open(files[i]).convert('RGB').resize((W, W * 9 // 16), Image.LANCZOS) if W != 1344 else Image.open(files[i]).convert('RGB')).astype(np.int16) for i in pick]
cur = raw[0].copy(); out = []
for lap in range(2):   # 거의 안 바뀐 점은 앞 그림의 값을 그대로 둔다. 이어지는 곳도 같도록 두 바퀴
    for a in raw:
        d = np.abs(a - cur).max(2) > keep; cur = np.where(d[..., None], a, cur)
        if lap: out.append(cur.astype(np.uint8))
ims = [Image.fromarray(o) for o in out]
if q >= 101:   # 손실 없이: 색을 256개로 줄인다. 드물지만 진한 색이 사라지지 않게 색마다 나온 횟수의 제곱근보다 조금 적게 센다
    px = np.concatenate([o[::2, ::2] for o in out[::6]], 0).reshape(-1, 3); u, n = np.unique(px >> 2, axis=0, return_counts=True); u = np.repeat((u << 2) + 2, np.maximum(1, (n ** .35)).astype(int), axis=0); u = u[:len(u) // 512 * 512].reshape(-1, 512, 3).astype(np.uint8)
    pal = Image.fromarray(u).quantize(256, method=Image.Quantize.MEDIANCUT, kmeans=3); ims = [i.quantize(palette=pal, dither=Image.Dither.NONE).convert('RGB') for i in ims]
ims[0].save(sys.argv[2], save_all=True, append_images=ims[1:], duration=ms, loop=0, lossless=q >= 101, quality=min(q, 60) if q >= 101 else q, method=4, minimize_size=False, allow_mixed=False, kmin=9, kmax=60)
import os; print(sys.argv[2:], len(ims), sum(ms), round(os.path.getsize(sys.argv[2]) / 1e6, 2), 'MB')
