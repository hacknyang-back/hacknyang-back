# PC에서 볼 그림(AVIF, 1초 24장). Pillow 11.3부터 된다: python3 tools/avif.py 프레임폴더 결과 화질 [색 줄이기]
import sys, glob, os; from PIL import Image
d, o, q = sys.argv[1:4]; sub = sys.argv[4] if len(sys.argv) > 4 else '4:2:0'
ims = [Image.open(f).convert('RGB') for f in sorted(glob.glob(d + '/*.png'))]
ms = [round((i + 1) * 1000 / 24) - round(i * 1000 / 24) for i in range(len(ims))]
ims[0].save(o, save_all=True, append_images=ims[1:], duration=ms, quality=int(q), subsampling=sub, speed=6, max_threads=2)
print(o, len(ims), '장', sum(ms), 'ms', round(os.path.getsize(o) / 1e6, 2), 'MB')
