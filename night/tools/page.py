# 움직이는 페이지를 파일 하나로 묶는다. 먼저: npm install --prefix build esbuild, python3 tools/sound.py build/rain.wav, ffmpeg로 build/rain.mp3
import base64, json, subprocess
b=lambda f,m:f'data:{m};base64,'+base64.b64encode(open(f,'rb').read()).decode()
art={n:b(f'art/s-{f}.png','image/png') for n,f in dict(stage='stage',mask='mask',glow='glow',cat='cat',info='cat-info',taxi='taxi',taxi1='taxi1',people='people',sign='sign').items()}
js=subprocess.run(['build/node_modules/.bin/esbuild','src/page.js','--bundle','--format=iife','--charset=utf8','--target=es2022'],capture_output=True,text=True,check=True).stdout.replace('</script','<\\/script')
html=f'''<!doctype html>
<html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>비 오는 밤, hello world</title><meta name="claude:search" content="비 오는 밤 사이버펑크 거리의 도트 그림 장면. 노란 우산을 쓴 고양이가 걷다가, 날아온 택시가 동그란 빛을 비추며 지붕에 hello world를 띄우자 멈춰 두리번거리고, 빛이 떠난 뒤 다시 걸어간다. 10초가 되풀이된다. 간판은 트레이스, 아르콘, 네오, 루페, 큐브, 프롬프트, 레스큐. 멈추기, 소리 켜기, 전체 화면 단추가 있다.">
<style>
:root{{color-scheme:dark}} body{{margin:0;min-height:100vh;min-height:100dvh;background:#05080d;color:#b9c6d0;font:15px/1.6 system-ui,"Malgun Gothic",sans-serif;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px}}
#box{{width:min(100vw,2016px,calc((100vh - 70px)*16/9));width:min(100vw,2016px,calc((100dvh - 70px)*16/9));aspect-ratio:16/9;position:relative;background:#05080d;display:grid;place-items:center}} #box:fullscreen{{width:100vw;height:100vh;aspect-ratio:auto}}
canvas{{width:100%;height:100%;object-fit:contain;display:block}} #w{{position:absolute;padding:20px}}
nav{{display:flex;gap:8px}} button{{font:inherit;color:inherit;background:#101820;border:1px solid #2a3a46;border-radius:8px;padding:7px 14px;cursor:pointer}} button:hover{{background:#182530}} button:focus-visible{{outline:2px solid #f0a83a}}
</style></head><body>
<div id="box"><canvas id="c" role="img" aria-label="비 오는 밤거리. 노란 우산을 쓴 고양이가 걸어 들어온다. 하늘을 나는 택시가 동그란 빛을 비추고 지붕에 hello world라는 글자를 띄우자 멈춰서 뒤와 앞과 위를 보고, 택시가 떠난 뒤 다시 걸어간다"></canvas><div id="w">그리는 중</div></div>
<nav><button id="p">멈추기</button><button id="s">소리 켜기</button><button id="f">전체 화면</button></nav>
<audio id="a" loop preload="auto" src="{b('build/rain.mp3','audio/mpeg')}"></audio>
<script>const ART={json.dumps(art)};{js}</script></body></html>
'''
open('build/비오는밤-hello-world.html','w').write(html); print(len(html)//1024,'KB')
