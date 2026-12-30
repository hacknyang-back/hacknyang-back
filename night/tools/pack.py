# 동작 그림 폴더를 한 장씩으로 묶는다: python3 tools/pack.py art/cyber
# 폴더마다 PNG(이름 순서)와 timing.json. timing.json은 [ms, ...] 또는 {"frames":[{"file":..,"ms":..}], ...} 꼴이면 읽는다. 없으면 한 장에 80ms
import sys, json, os, glob, math; from PIL import Image
roots=sys.argv[1:]; NEED='run jump slash transform finish code_rain robot_land robot_punch robot_hit slash_arc sparks shockwave explosion transform_energy'.split(); CAT=set('run jump slash transform finish'.split())
def times(d,n,files):
    p=d+'/timing.json'
    if not os.path.exists(p): return [80]*n,None
    j=json.load(open(p)); f=j if isinstance(j,list) else j.get('frames') or j.get('durations') or j.get('ms') or j.get('frame_ms') or 80; one=j.get('frame_ms',80) if isinstance(j,dict) else 80
    if isinstance(f,(int,float)): return [f]*n,None
    ms=[x if isinstance(x,(int,float)) else next((x[k] for k in('ms','duration_ms','duration','durationMs') if isinstance(x,dict) and k in x),one) for x in f]
    names=[next((x[k] for k in('file','name','png','image','filename') if k in x),None) for x in f if isinstance(x,dict)]
    return ms,names if len(names)==len(f) and all(names) else None
def anchor(d,c,im,w,h):   # 냥이는 발이 닿는 자리, 폭발은 바닥 가운데, 나머지 효과는 한가운데
    j={}; p=d+'/timing.json'
    if os.path.exists(p): j=json.load(open(p)); j=j if isinstance(j,dict) else {}
    get=lambda *ks:next((j[k] for k in ks if k in j),None); a=get('anchor','pivot','origin'); g=get('ground_y','floor_y','ground','floor','baseline','baseline_y','groundY','floorY')
    if isinstance(a,dict): a=[a.get('x'),a.get('y')]
    box=[i.getbbox() for i in im if i.getbbox()]; low=max(b[3] for b in box)
    ax,ay=(a if a and None not in a else (w/2,g if isinstance(g,(int,float)) else low if c in CAT or c=='explosion' else h/2)); return round(ax),round(ay)
out={}
for c in NEED:
    d=next((p for root in roots for p in(f'{root}/{c}',f'{root}/fx/{c}',f'{root}/{c.replace("_","-")}',f'{root}/fx/{c.replace("_","-")}') if os.path.isdir(p)),None)
    if not d: sys.exit(f'없음: {c}')
    fs=sorted(glob.glob(d+'/*.png')); ms,names=times(d,len(fs),fs)
    if names: fs=[os.path.join(d,os.path.basename(n)) for n in names]
    if len(ms)!=len(fs): sys.exit(f'{c}: 그림 {len(fs)}장과 시간 {len(ms)}개가 다름')
    im=[Image.open(f).convert('RGBA') for f in fs]; w,h=im[0].size; assert all(i.size==(w,h) for i in im),c+' 크기가 섞임'
    if c=='code_rain' and (w,h)!=(672,378):   # 줄이면 글자가 깨지므로 가운데를 잘라 쓴다
        print('code_rain',w,h,'→ 672x378로 자름'); im=[i.crop(((w-672)//2,(h-378)//2,(w-672)//2+672,(h-378)//2+378)) for i in im]; w,h=672,378
    n=max(1,min(len(im),2016//w)); a=Image.new('RGBA',(w*n,h*math.ceil(len(im)/n)))
    for i,x in enumerate(im): a.paste(x,(i%n*w,i//n*h))
    a.save(f'art/c-{c}.png'); ax,ay=anchor(d,c,im,w,h); out[c]=dict(w=w,h=h,n=n,ax=ax,ay=ay,ms=[round(m) for m in ms]); print(f'{c:17}{len(im):3}장 {w}x{h} 합 {sum(ms):.0f}ms 기준점 {ax},{ay}  {d}')
open('src/clip-data.js','w').write('// tools/pack.py가 만든다: 동작마다 한 장의 크기, 한 줄의 장수, 장마다의 시간(ms), 기준점\nexport const CLIPS = '+json.dumps(out,separators=(',',':'))+';\n')
