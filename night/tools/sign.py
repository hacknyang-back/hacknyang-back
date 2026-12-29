# 택시 위의 네온 글자 "hello world": 세 점 굵기의 도트 글꼴을 직접 그린다. python3 tools/sign.py
import json; from PIL import Image
O=[".#######.","#########"]+["###...###"]*5+["#########",".#######."]
G={'h':["###......"]*5+["###.####.","#########","####..###"]+["###...###"]*6,
'e':[""]*5+[".#######.","#########","###...###","###...###","#########","#########","###......","#########",".########"],
'l':["###"]*14, 'o':[""]*5+O,
'w':[""]*5+["###.......###"]*2+["###..###..###"]*4+["#############",".###########.","..####.####.."],
'r':[""]*5+["###.###","#######","####..."]+["###...."]*6,
'd':["......###"]*5+[".####.###","#########","###..####"]+["###...###"]*3+["###..####","#########",".####.###"]}
im=Image.new('RGB',(112,18)); x=2; cut=[0]
for ch in 'hello world':
    if ch==' ': x+=5; cut.append(x); continue
    g=G[ch]
    for r,row in enumerate(g):
        for q,v in enumerate(row):
            if v=='#': im.putpixel((x+q,2+r),(255,0,0))
    x+=len(g[-1])+2; cut.append(x)
px=im.load()
for yy in range(18):
    for xx in range(112):
        if px[xx,yy][0]==0 and any(0<=xx+a<112 and 0<=yy+b<18 and px[xx+a,yy+b][0] for a in(-1,0,1) for b in(-1,0,1)): px[xx,yy]=(0,255,0)
im.save('art/s-sign.png'); open('src/sign-data.js','w').write('// tools/sign.py가 만든다: 몇 글자까지 켰을 때의 오른쪽 끝\nexport const CUT = '+json.dumps(cut)+';\n'); print(cut)
