# 비 오는 밤, hello world

깃허브 첫 화면에 나오는 10초짜리 도트 장면을 만드는 곳입니다. 그림 세 장에서 시작해 어둠과 빛, 비, 걸음을 코드로 더합니다.

## 이야기

| 때 | 일어나는 일 |
|---|---|
| 0~2.8초 | 냥이가 왼쪽 끝에서 종종걸음으로 들어온다. 택시도 같은 시간에 멀리서 날아온다 |
| 2.8~7.2초 | 동그란 빛이 켜지고 지붕에 hello world가 한 글자씩 쳐진다. 냥이는 뒤, 앞, 이쪽, 위를 본다 |
| 7.2~10초 | 빛이 꺼지고 택시가 떠난다. 냥이도 오른쪽 끝으로 걸어 나간다 |

## 파일

| 파일 | 하는 일 |
|---|---|
| `art/stage.png`, `taxi0.png`, `look0.png` | 제미나이로 뽑은 원본(거리, 택시, 냥이의 네 자세) |
| `art/s-*.png` | 원본에서 만든 재료. 아래의 `tools`가 만든다 |
| `src/scene.js` | 이야기. 시각 하나를 넣으면 택시, 빛, 냥이의 자리가 모두 나온다 |
| `src/render.js` | 그리기. 어둠, 비, 반사, 빛을 그래픽카드(WebGL)로 계산한다 |
| `tools/stage.py` | 거리를 672x378 눈금으로 줄이고 간판에 냥이 이름을 넣는다 |
| `tools/taxi.py`, `sign.py`, `people.py` | 택시, hello world 글자, 지나가는 사람 |
| `tools/cat.py` | 냥이를 부위별로 오려 걸음과 두리번을 만든다 |
| `tools/record.mjs`, `webp.py` | 한 바퀴를 찍어 움직이는 그림 한 장으로 묶는다 |
| `tools/sound.py`, `page.py` | 소리가 있는 페이지를 만든다(첫 화면에는 쓰지 않는다) |

## 다시 만들기

Python(Pillow, NumPy), Node, Playwright가 있어야 합니다. 이 폴더에서 돌립니다.

```bash
mkdir -p build
python3 tools/taxi.py && python3 tools/people.py && python3 tools/sign.py && python3 tools/cat.py   # 재료
export NODE_LIB="$(npm root -g)/"            # Playwright가 있는 폴더
node tools/shot.mjs 2 5                       # 5초의 장면 하나만 보기: build/t5.png
node tools/record.mjs 1 12 build/f1           # 한 바퀴를 1초에 12장씩
python3 tools/webp.py build/f1 build/night.webp 10
```

`tools/stage.py`까지 다시 돌리려면 `fonts/`에 글꼴 네 개가 있어야 합니다: `NanumGothic-ExtraBold.ttf`([Google Fonts](https://fonts.google.com/specimen/Nanum+Gothic)), `Galmuri9.ttf`, `Galmuri11.ttf`, `Galmuri14.ttf`([Galmuri](https://github.com/quiple/galmuri)). 간판을 고치지 않으면 필요 없습니다.

## 고쳐 보기

- **글자를 바꾸려면** `tools/sign.py`에서 글자 모양을 점으로 찍고 `'hello world'`를 바꿉니다.
- **두리번거리는 때를 바꾸려면** `tools/cat.py`의 `LOOK`을 고칩니다. 앞의 수가 시각이고 뒤의 수가 보는 쪽입니다.
- **빛이 켜지는 때를 바꾸려면** `src/scene.js`의 `S.spot`을 고칩니다.

왜 이렇게 정했는지와 막혔던 일은 [개발 기록](../docs/HISTORY.md)에 있습니다.
