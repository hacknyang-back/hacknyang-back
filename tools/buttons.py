"""README의 버튼 두 장을 만든다. 글자를 선으로 바꿔 담으므로 보는 컴퓨터에 글꼴이 없어도 같은 모양이다.

    pip install fonttools && python tools/buttons.py
"""
from pathlib import Path

from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.ttLib import TTFont

ROOT = Path(__file__).resolve().parent.parent
FONT = TTFont(ROOT / "art/Jua.ttf")
GLYPHS, CMAP, EM = FONT.getGlyphSet(), FONT.getBestCmap(), FONT["head"].unitsPerEm
W, H, INK = 186, 52, "#3b2519"
HOUSE = '<path d="M0 10.5 11 1l11 9.5M3.5 8.5V20h5.6v-6h3.8v6h5.6V8.5" fill="none" stroke="{c}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>'
FOLDER = '<path d="M1.5 4.5Q1.5 2.5 3.5 2.5H8l2.6 3H19q2 0 2 2V17q0 2-2 2H3.5q-2 0-2-2Z" fill="none" stroke="{c}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>'


def words(text, size):
    out, x = [], 0
    for ch in text:
        name, pen = CMAP[ord(ch)], SVGPathPen(GLYPHS, lambda v: f"{v:.1f}".rstrip("0").rstrip("."))
        GLYPHS[name].draw(TransformPen(pen, (size / EM, 0, 0, -size / EM, x, 0)))
        out.append(pen.getCommands())
        x += GLYPHS[name].width * size / EM
    return "".join(out), x


def button(file, text, icon, face, side, color):
    path, w = words(text, 24)
    left = (W - (22 + 11 + w)) / 2
    (ROOT / "assets").mkdir(exist_ok=True)
    (ROOT / "assets" / file).write_text(
        f'<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}" viewBox="0 0 {W} {H}" role="img" aria-label="{text}">'
        f'<rect x="1.5" y="1.5" width="{W - 3}" height="{H - 3}" rx="14" fill="{side}" stroke="{INK}" stroke-width="3"/>'
        f'<path d="M3 15.5A12.5 12.5 0 0 1 15.5 3H{W - 15.5}A12.5 12.5 0 0 1 {W - 3} 15.5V31A12.5 12.5 0 0 1 {W - 15.5} 43.5H15.5A12.5 12.5 0 0 1 3 31Z" fill="{face}"/>'
        f'<g transform="translate({left:.1f} 13)">{icon.format(c=color)}</g>'
        f'<path transform="translate({left + 33:.1f} 32)" fill="{color}" d="{path}"/></svg>\n', "utf-8")


# 화면에 이미 있는 색을 쓴다. 노랑은 얼굴 사진의 바탕과 우산, 초록은 냥이의 고글과 hello world 글자다
button("homepage.svg", "홈페이지", HOUSE, "#ffc94d", "#dd9a1f", INK)
button("repositories.svg", "저장소", FOLDER, "#8ee8ac", "#4fb377", INK)
