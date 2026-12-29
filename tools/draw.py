"""깃허브 첫 화면의 그림을 만든다. 움직이는 사무실(art/base.webp) 위에 말풍선과 최근 릴리스를 얹는다.

    pip install pillow
    python tools/draw.py                   깃허브의 릴리스를 읽어 out/에 그림 두 장과 읽은 값을 만든다
    python tools/draw.py releases.json     앞에 읽어 둔 값으로 만든다(시험할 때)

- 버전과 날짜는 사람이 적지 않는다. 공개 저장소의 릴리스에서 읽은 값만 그린다.
- 한 곳이라도 읽지 못하면 그림을 만들지 않고 멈춘다. 그러면 앞의 그림이 그대로 남는다.
"""
import json
import os
import sys
import time
import urllib.error
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timedelta, timezone
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont, ImageSequence

ROOT = Path(__file__).resolve().parent.parent
ART, OUT = ROOT / "art", ROOT / "out"
OWNER, KST = "hacknyang-back", timezone(timedelta(hours=9))
CATS = json.loads((ART / "cats.json").read_text("utf-8"))
TRACK = json.loads((ART / "track.json").read_text("utf-8"))
VIEW, SIZE, STEP = TRACK["view"], TRACK["size"], TRACK["step"]
K = SIZE[0] / VIEW[2]  # 사무실 그림의 1점이 이 그림에서 몇 점인가

INK, CREAM, PLUM, SOFT = "#3b2519", "#fffaf0", "#5a3f9e", "#7a6355"
SS = 3  # 글과 테두리는 세 배로 그려서 줄인다
# 한 번에 두세 마리만 말한다. 서로 떨어져 있고, 그때 제자리에 있는 냥이끼리 묶었다
TURNS = [["archon", "maestro", "flow"], ["loupe", "access", "noah"], ["dock", "trace", "rescue"], ["scout", "vault", "snap"], ["aegis", "prompt", "prism"], ["cube", "sentinel"], ["neo", "atlas"]]
FADE = 6  # 끝과 처음을 이만큼의 장면으로 겹쳐 잇는다


def font(px):
    return ImageFont.truetype(str(ART / "Jua.ttf"), round(px * SS))


# ── 릴리스 읽기 ──
def latest(repo, tries=3):
    head = {"User-Agent": "profile-picture", "Accept": "application/vnd.github+json"}
    if os.environ.get("GITHUB_TOKEN"):
        head["Authorization"] = "Bearer " + os.environ["GITHUB_TOKEN"]
    ask = urllib.request.Request(f"https://api.github.com/repos/{OWNER}/{repo}/releases/latest", headers=head)
    for left in reversed(range(tries)):
        try:
            with urllib.request.urlopen(ask, timeout=20) as r:
                data = json.load(r)
            return {"version": data["tag_name"], "date": data["published_at"]}
        except urllib.error.HTTPError as e:
            if e.code == 404:  # 아직 릴리스가 없다
                return None
            if not left:
                raise
        except OSError:
            if not left:
                raise
        time.sleep(5)


def releases():
    if len(sys.argv) > 1:
        return json.loads(Path(sys.argv[1]).read_text("utf-8"))
    repos = [c["repo"] for c in CATS.values() if c["repo"]]
    with ThreadPoolExecutor(6) as pool:
        found = dict(zip(repos, pool.map(latest, repos)))
    return {"checked": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"), "repos": found}


def day(stamp, form):
    return datetime.fromisoformat(stamp.replace("Z", "+00:00")).astimezone(KST).strftime(form)


def short(version):
    return version.split("-")[0]  # v1.4.0-maestro처럼 뒤에 붙은 이름은 뺀다


# ── 그리기 ──
def shrink(im):
    return im.resize((im.width // SS, im.height // SS), Image.LANCZOS)


def bubble(product, name, version):
    """말풍선 한 장과, 꼬리 끝의 자리"""
    big, small = font(21), font(18)
    a, b, c = big.getlength(product), small.getlength(name), small.getlength(version)
    gap = 7 * SS
    w, h, tip = int(max(a, b + gap + c) + 30 * SS), 59 * SS, 11 * SS
    w += -w % (2 * SS)
    im = Image.new("RGBA", (w + 6 * SS, h + tip + 6 * SS))
    d, o, m = ImageDraw.Draw(im), 3 * SS, im.width // 2
    line = round(2.4 * SS)
    d.rounded_rectangle([o, o, o + w, o + h], 15 * SS, CREAM, INK, line)
    d.polygon([(m - 9 * SS, o + h - line), (m, o + h + tip), (m + 9 * SS, o + h - line)], CREAM)
    d.line([(m - 9 * SS, o + h - line // 2), (m, o + h + tip), (m + 9 * SS, o + h - line // 2)], INK, line, "curve")
    d.text((m, o + 21 * SS), product, INK, big, "mm")
    x = m - (b + gap + c) / 2
    d.text((x, o + 42.5 * SS), name, SOFT, small, "lm")
    d.text((x + b + gap, o + 42.5 * SS), version, PLUM, small, "lm")
    im = shrink(im)
    return im, (im.width // 2, (o + h + tip) // SS)


def title():
    im = Image.new("RGBA", (420 * SS, 96 * SS))
    d = ImageDraw.Draw(im)
    paw = Image.open(ART / "paw.png").convert("RGBA").resize((44 * SS, 44 * SS), Image.LANCZOS)
    im.alpha_composite(paw, (0, 2 * SS))
    d.text((54 * SS, 25 * SS), "HackNyang", PLUM, font(40), "lm")
    d.text((2 * SS, 72 * SS), "서버와 보안을 맡은 고양이들", INK, font(21), "lm")
    return shrink(im)


def news(data, rows=4):
    """오른쪽 위의 최근 릴리스"""
    by = {c["repo"]: c["name"] for c in CATS.values() if c["repo"]}
    new = sorted(((v["date"], by[k], short(v["version"])) for k, v in data["repos"].items() if v and k in by), reverse=True)[:rows]
    w, h = 336, 48 + rows * 29 + 9
    im = Image.new("RGBA", ((w + 6) * SS, (h + 6) * SS))
    d, o = ImageDraw.Draw(im), 3 * SS
    d.rounded_rectangle([o, o, o + w * SS, o + h * SS], 16 * SS, CREAM, INK, round(2.4 * SS))
    d.text((o + 20 * SS, o + 27 * SS), "최근 릴리스", INK, font(23), "lm")
    d.text((o + (w - 20) * SS, o + 28 * SS), day(data["checked"], "%Y.%m.%d") + " 기준", SOFT, font(16), "rm")
    for i, (date, name, version) in enumerate(new):
        y = o + (62 + i * 29) * SS
        d.text((o + 20 * SS, y), day(date, "%m.%d"), SOFT, font(20), "lm")
        d.text((o + 90 * SS, y), name, INK, font(20), "lm")
        d.text((o + (w - 20) * SS, y), version, PLUM, font(20), "rm")
    return shrink(im)


def pop(im, u):
    """말풍선이 톡 튀어나온다. u는 나온 뒤 지난 장면의 수"""
    z = {0: .55, 1: .9, 2: 1.06}.get(u, 1)
    return im if z == 1 else im.resize((round(im.width * z), round(im.height * z)), Image.LANCZOS)


def main():
    data = releases()
    frames = [f.convert("RGB") for f in ImageSequence.Iterator(Image.open(ART / "base.webp"))]
    track = TRACK["frames"]
    assert len(frames) == len(track), "그림과 자리표의 장면 수가 다르다"
    assert sorted(sum(TURNS, [])) == sorted(CATS), "빠지거나 두 번 말하는 냥이가 있다"

    said = {}
    for id, c in CATS.items():
        got = data["repos"].get(c["repo"]) if c["repo"] else None
        said[id] = bubble(c["product"], c["name"], short(got["version"]) if got else c.get("note", "준비 중"))
    head, board = title(), news(data)

    count = len(frames) - FADE
    each = count / len(TURNS)

    def dress(im, i, still=False):
        im.paste(head, (22, 16), head)
        im.paste(board, (SIZE[0] - board.width - 14, 11), board)
        turn = min(int(i / each), len(TURNS) - 1)
        for n, id in enumerate(TURNS[turn]):
            u = 9 if still else i - round(turn * each) - n * 3 - 1
            if u < 0 or not still and i >= round((turn + 1) * each) - 1:
                continue
            art, (ax, ay) = said[id]
            x, y = track[i][id][:2]
            x, y = (x - VIEW[0]) * K, (y - VIEW[1]) * K - 3
            art = pop(art, u)
            z = art.width / said[id][0].width
            left = min(max(round(x - ax * z), 6), SIZE[0] - art.width - 6)
            im.paste(art, (left, max(round(y - ay * z), 4)), art)
        return im

    done = []
    for i in range(count):
        im = frames[i]
        if i < FADE:  # 마지막 장면이 처음 장면으로 스며든다
            im = Image.blend(frames[count + i], im, (i + 1) / (FADE + 1))
        done.append(dress(im.copy(), i))
    OUT.mkdir(exist_ok=True)
    (OUT / "releases.json").write_text(json.dumps(data, ensure_ascii=False, indent=1) + "\n", "utf-8")
    done[0].save(OUT / "office.webp", save_all=True, append_images=done[1:], duration=STEP, loop=0, quality=58, method=4, kmin=9999, kmax=10000)
    dress(frames[30].copy(), 30, still=True).save(OUT / "office-still.webp", quality=88, method=6)
    print(f"{len(done)}장면, {(OUT / 'office.webp').stat().st_size / 1e6:.1f}MB, 기준 {data['checked']}")


if __name__ == "__main__":
    main()
