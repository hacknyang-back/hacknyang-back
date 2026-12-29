# 냥이 사무실 그림 (v1.0.0에서 쓰던 첫 화면)

v1.1.0부터 첫 화면에는 비 오는 밤 장면이 나옵니다. 사무실 그림과 만드는 코드는 지우지 않았습니다.

- 그림: `picture` 브랜치의 `office.webp`(움직임), `office-still.webp`(멈춤). 마지막으로 그린 것이 그대로 있습니다.
- 재료와 코드: `art/`, `tools/draw.py`, `tools/capture.js`, `tools/pack.py`

## 되돌리는 법

1. `README.md`에서 비 오는 밤 그림이 든 줄(`<a href=...><picture>`로 시작)을 아래 줄로 바꿉니다.

```html
<a href="https://hacknyang-back.github.io/"><picture><source media="(prefers-reduced-motion: reduce)" srcset="https://raw.githubusercontent.com/hacknyang-back/hacknyang-back/picture/office-still.webp"><img src="https://raw.githubusercontent.com/hacknyang-back/hacknyang-back/picture/office.webp" width="100%" alt="고양이들이 일하는 사무실. 냥이가 차례로 맡은 제품의 이름과 최신 버전을 말하고, 오른쪽 위에 최근 릴리스가 보인다. 누르면 홈페이지로 간다"></picture></a>
```

2. `.github/workflows/picture.yml`의 `on:` 아래에 예약을 다시 넣습니다. 그러면 날마다 릴리스를 읽어 버전을 고칩니다.

```yaml
  schedule:
    - cron: "40 21 * * *" # 한국 시간 오전 6시 40분
```

한 번만 새로 그리려면 고칠 것 없이 Actions 화면에서 "사무실 그림 만들기"를 손으로 돌립니다.
