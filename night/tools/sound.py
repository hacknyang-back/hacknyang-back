# 빗소리와 조용한 화음. 모두 계산으로 만들고, 10초가 끝과 처음에서 이어진다
import numpy as np, wave, sys
SR, T = 44100, 10; N = SR * T; rng = np.random.default_rng(7); f = np.fft.rfftfreq(N, 1 / SR)
def noise(shape): return np.fft.irfft(np.fft.rfft(rng.standard_normal(N)) * shape, N)        # 원형 거르기라 이음새가 없다
def norm(x, p): return x / np.sqrt((x ** 2).mean()) * p
band = lambda lo, hi, a=2: 1 / (1 + (lo / np.maximum(f, 1)) ** (2 * a)) / (1 + (f / hi) ** (2 * a))
t = np.arange(N) / SR; out = np.zeros((2, N))
for c in (0, 1):
    out[c] += norm(noise(band(500, 5200, 1) / np.sqrt(np.maximum(f, 40))), .030)               # 쏟아지는 비
    out[c] += norm(noise(band(60, 260)), .012)                                                  # 먼 도시
def add(x, at, pan, g):
    i = (int(at * SR) + np.arange(len(x))) % N; out[0][i] += x * g * np.cos(pan * np.pi / 2); out[1][i] += x * g * np.sin(pan * np.pi / 2)
for _ in range(560):                                                                            # 우산과 처마에 떨어지는 방울
    n = int(SR * rng.uniform(.012, .045)); x = np.arange(n) / SR; hz = rng.uniform(700, 3400)
    add(np.sin(6.2832 * hz * x * (1 + x * 6)) * np.exp(-x * rng.uniform(90, 260)) * np.minimum(1, x * 2500), rng.uniform(0, T), rng.uniform(.1, .9), rng.uniform(.004, .022))
def key(midi, at, dur, g, pan):                                                                 # 부드러운 전기 피아노
    hz = 440 * 2 ** ((midi - 69) / 12); n = int(SR * (dur + 2.2)); x = np.arange(n) / SR
    e = np.minimum(1, x / .02) * np.exp(-x * (.55 + hz / 900)) * np.clip((dur + 2.2 - x) / 1.2, 0, 1)
    add((np.sin(6.2832 * hz * x) + .28 * np.sin(12.5664 * hz * x) * np.exp(-x * 3) + .07 * np.sin(6.2832 * hz * 3 * x) * np.exp(-x * 6)) * e * (1 + .05 * np.sin(6.2832 * 4.2 * x)), at, pan, g)
beat = T / 16                                                                                    # 1분에 96박
for i, (bass, ch) in enumerate([(41, (57, 60, 64, 67)), (40, (55, 59, 62, 67)), (38, (53, 57, 60, 64)), (43, (53, 57, 59, 64))]):   # FM9 Em7 Dm9 G13
    at = i * 4 * beat; key(bass, at, 4 * beat, .055, .5)
    for q, m in enumerate(ch): key(m, at + q * .035, 3.4 * beat, .026, .35 + q * .1)
for at, m in ((1.5, 72), (3, 74), (4.8, 76), (6, 79), (7.5, 76), (9, 74), (11, 72), (13, 71), (14.5, 69)): key(m, at * beat, 1.8 * beat, .020, .6)
# 택시: 멀리서 웅웅거리며 와서 머물다 왼쪽으로 떠난다. 등이 켜지고 꺼질 때 작은 딸깍
hum = norm(noise(band(70, 190, 2)), 1) * .6 + norm(noise(band(380, 900, 2)), 1) * .16
env = np.interp(t, [0, .2, 2.3, 2.9, 7.0, 7.7, 8.3, 9.2, 10], [0, 0, .9, .55, .55, 1.25, 1.0, 0, 0]); pan = np.interp(t, [0, .3, 2.5, 7.1, 8.9, 9.5, 10], [.8, .8, .5, .5, .06, .06, .8])
hum = (hum + .5 * np.sin(6.2832 * 92 * t) + .25 * np.sin(6.2832 * 138 * t)) * env * .030; out[0] += hum * np.cos(pan * np.pi / 2) * 1.2; out[1] += hum * np.sin(pan * np.pi / 2) * 1.2
for at, g in ((2.75, .05), (2.95, .06), (3.10, .09), (6.95, .08)):
    n = int(SR * .05); x = np.arange(n) / SR; add((np.sin(6.2832 * 1650 * x) * np.exp(-x * 190) + np.sin(6.2832 * 240 * x) * np.exp(-x * 90)) * np.minimum(1, x * 4000), at, .5, g)
ST = 42 / 5.5 / 24                                                                               # 종종걸음 한 걸음
for i in range(9):
    for at in (2.72 - i * ST, 7.42 + i * ST):
        if not .05 < at < 9.95: continue
        n = int(SR * .07); x = np.arange(n) / SR; pn = np.clip(at / 5.4 if at < 5 else .5 + (at - 7.2) / 5.6, .05, .95)
        add((rng.standard_normal(n) * np.exp(-x * 75) * .5 + np.sin(6.2832 * 115 * x) * np.exp(-x * 60)) * np.minimum(1, x * 900), at, pn, .020)
for i in range(11):                                                                              # hello world를 치는 소리
    n = int(SR * .06); x = np.arange(n) / SR; hz = 1320 if i != 10 else 1760
    if i != 5: add((np.sign(np.sin(6.2832 * hz * x)) * .35 + np.sin(6.2832 * hz * x)) * np.exp(-x * 85) * np.minimum(1, x * 3000), 3.075 + i * .075, .5, .016)
out *= .5 / np.abs(out).max(); print('peak', np.abs(out).max(), 'rms', np.sqrt((out ** 2).mean()), '이음새', np.abs(out[:, 0] - out[:, -1]).max())
w = wave.open(sys.argv[1], 'wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((out.T * 32767).astype('<i2').tobytes()); w.close()
