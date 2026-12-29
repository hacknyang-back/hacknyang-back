# 깃허브용 움직이는 그림: 색을 256개로 줄인 도트를 손실 없이 두 배로 키워 담는다. python3 tools/webp.py 프레임폴더 결과 [머무는 폭]
import sys, glob; import numpy as np; from PIL import Image
files = sorted(glob.glob(sys.argv[1] + '/*.png')); files = files[21:] + files[:21]   # 빛이 켜지기 1초 전에서 시작한다
keep = float(sys.argv[3]) if len(sys.argv) > 3 else 10
raw = [np.asarray(Image.open(f).convert('RGB')).astype(np.int16) for f in files]
# 거의 안 바뀐 점은 앞 그림의 값을 그대로 둔다. 끝에서 처음으로 이어질 때도 같도록 두 바퀴를 돈다
cur = raw[0].copy(); out = []
for lap in range(2):
    for a in raw:
        d = np.abs(a - cur).max(2) > keep; cur = np.where(d[..., None], a, cur)
        if lap: out.append(cur.astype(np.uint8))
# 드물지만 진한 색(고글, 코, 간판)이 사라지지 않게, 색마다 나온 횟수의 네제곱근만큼만 센다
px = np.concatenate(out[::12], 0).reshape(-1, 3); u, n = np.unique(px >> 2, axis=0, return_counts=True); u = np.repeat((u << 2) + 2, np.maximum(1, (n ** .35)).astype(int), axis=0); u = u[:len(u) // 512 * 512].reshape(-1, 512, 3).astype(np.uint8)
pal = Image.fromarray(u).quantize(256, method=Image.Quantize.MEDIANCUT, kmeans=3)
ims = [Image.fromarray(o).quantize(palette=pal, dither=Image.Dither.NONE).convert('RGB').resize((1344, 756), Image.NEAREST) for o in out]
ims[0].save(sys.argv[2], save_all=True, append_images=ims[1:], duration=[83, 83, 84] * (len(ims) // 3), loop=0, lossless=True, quality=60, method=4, kmin=400, kmax=500)
ims[len(ims) * 9 // 20].save(sys.argv[2] + '.png')
