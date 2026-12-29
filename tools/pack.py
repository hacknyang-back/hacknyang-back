"""찍은 장면(capture.js)을 art/base.webp와 art/track.json으로 묶는다.

    python tools/pack.py frames

프리즘이 손님을 맞으러 걸어 나오는 일은 29초쯤마다 되풀이된다. 첫 장면과 같은 자리에 다시 온 때를 찾아 그 앞에서 자르면,
draw.py가 여섯 장면을 겹쳐 이었을 때 끝과 처음이 자연스럽게 이어진다.
"""
import json
import sys
from pathlib import Path

from PIL import Image

ROOT, FADE = Path(__file__).resolve().parent.parent, 6
src = Path(sys.argv[1])
track = json.loads((src / "track.json").read_text("utf-8"))
frames = track["frames"]
x, y, _ = frames[0]["prism"]
end = min(range(200, len(frames) - FADE), key=lambda i: abs(frames[i]["prism"][0] - x) + abs(frames[i]["prism"][1] - y))
count = end + FADE
images = [Image.open(src / f"f{i:04d}.png").convert("RGB") for i in range(count)]
images[0].save(ROOT / "art/base.webp", save_all=True, append_images=images[1:], duration=track["step"], loop=0, quality=88, method=4, kmin=9999, kmax=10000)
track["frames"] = frames[:count]
(ROOT / "art/track.json").write_text(json.dumps(track, separators=(",", ":")).replace("},{", "},\n{") + "\n", "utf-8")
print(f"{count}장면(되풀이 {end / 1000 * track['step']:.1f}초), {(ROOT / 'art/base.webp').stat().st_size / 1e6:.1f}MB")
