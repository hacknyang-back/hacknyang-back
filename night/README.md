# 퇴근길에 터진 장애

깃허브 첫 화면에 나오는 10초짜리 도트 장면을 만드는 곳입니다. 거리, 택시, 냥이, 로봇 그림에서 시작해 어둠과 빛, 비, 걸음, 싸움의 때와 자리, 불꽃을 코드로 더합니다.

## 이야기

| 때 | 일어나는 일 |
|---|---|
| 0~1.3초 | 냥이가 노란 우산을 쓰고 퇴근한다. 택시가 같은 시간에 날아온다 |
| 1.3~3초 | 택시가 동그란 빛을 비추고 초록 hello world를 띄운다 |
| 3~3.7초 | 글자가 빨간 ERROR로 바뀌고, 코드가 비처럼 쏟아지고, 로봇이 내려선다 |
| 3.7~4.7초 | 냥이가 코트를 허리에 묶고 우산을 접는다 |
| 4.7~6초 | 달려서 주먹을 피하고 뒤 건물의 벽을 타고 오른다 |
| 6~7.4초 | 화면이 다가간다. 공중에서 멈칫했다가 한 번에 벤다 |
| 7.4~8.6초 | 로봇이 갈라져 미끄러지다 터진다. 냥이는 우산으로 막는다 |
| 8.6~10초 | 글자가 초록 OK로 바뀌고, 냥이는 코트를 입고 다시 퇴근한다 |

## 파일

| 파일 | 하는 일 |
|---|---|
| `art/stage.png`, `taxi0.png`, `look0.png` | 제미나이로 뽑은 원본(거리, 택시, 우산 냥이의 네 자세) |
| `art/cyber/` | Codex로 뽑은 원본. 전사 냥이의 동작, 로봇, 코드 비와 폭발 같은 효과. 폴더마다 장마다의 시간이 `timing.json`에 있다 |
| `art/s-*.png`, `art/c-*.png` | 원본에서 만든 재료. 아래의 `tools`가 만든다 |
| `src/scene.js` | 거리의 이야기. 시각 하나를 넣으면 택시, 빛, 글자, 우산 냥이의 자리가 모두 나온다 |
| `src/action.js` | 싸움의 이야기. 전사 냥이, 로봇, 효과, 카메라가 언제 어디에 있는지 |
| `src/render.js` | 그리기. 어둠, 비, 반사, 빛, 갈라지는 로봇을 그래픽카드(WebGL)로 계산한다 |
| `tools/stage.py` | 거리를 672x378 눈금으로 줄이고 간판에 냥이 이름을 넣는다 |
| `tools/taxi.py`, `sign.py`, `people.py` | 택시, 글자(hello world, ERROR, OK), 지나가는 사람 |
| `tools/cat.py` | 우산 냥이를 부위별로 오려 걸음과 두리번을 만든다 |
| `tools/pack.py` | `art/cyber/`의 그림을 동작마다 한 장으로 묶는다 |
| `tools/shot.mjs`, `record.mjs` | 몇 순간만 찍어 보기, 한 바퀴를 모두 찍기 |
| `tools/avif.py`, `webp.py` | 찍은 장면을 PC용 AVIF와 휴대폰용 WebP로 묶는다 |

## 다시 만들기

Python(NumPy, Pillow 11.3 이상), Node, Playwright가 있어야 합니다. 이 폴더에서 돌립니다.

```bash
mkdir -p build
python3 tools/taxi.py && python3 tools/people.py && python3 tools/sign.py && python3 tools/cat.py && python3 tools/pack.py art/cyber   # 재료
export NODE_LIB="$(npm root -g)/"             # Playwright가 있는 폴더
node tools/shot.mjs 2 6.8                      # 6.8초의 장면 하나만 보기: build/t6.8.png
node tools/record.mjs 2 24 build/f2            # 한 바퀴를 1초에 24장씩
SLOW=8 node tools/record.mjs 2 24 build/f8     # 싸우는 동안 거리와 비만 1초에 8번 바뀌게. WebP가 가벼워진다
python3 tools/avif.py build/f2 build/night.avif 42
python3 tools/webp.py build/f8 build/night.webp 60 12 24 672
```

`tools/stage.py`까지 다시 돌리려면 `fonts/`에 글꼴 네 개가 있어야 합니다: `NanumGothic-ExtraBold.ttf`([Google Fonts](https://fonts.google.com/specimen/Nanum+Gothic)), `Galmuri9.ttf`, `Galmuri11.ttf`, `Galmuri14.ttf`([Galmuri](https://github.com/quiple/galmuri)). 간판을 고치지 않으면 필요 없습니다.

## 고쳐 보기

- **싸움의 빠르기를 바꾸려면** `src/action.js` 맨 위 `AT`의 수를 고칩니다. `hit`은 베는 때, `freeze`는 벤 순간 멈칫하는 시간, `boom`은 터지는 때입니다. 전체는 10초로 두어야 끝과 처음이 이어집니다.
- **로봇이나 동작을 바꾸려면** `art/cyber/`의 같은 이름 폴더에 투명 PNG를 같은 크기로 넣고 `tools/pack.py`를 돌립니다. 발이 닿는 자리는 `timing.json`에 적힌 곳에 맞춥니다.
- **글자를 바꾸려면** `tools/sign.py`에서 글자 모양을 점으로 찍습니다.
- **빛이 켜지는 때를 바꾸려면** `src/scene.js`의 `S.spot`을 고칩니다.

왜 이렇게 정했는지와 막혔던 일은 [개발 기록](../docs/HISTORY.md)에 있습니다.
