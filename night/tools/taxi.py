# 택시를 화면의 눈금(672x378)에 맞는 그림판으로 만든다
import numpy as np, math
from PIL import Image, ImageDraw, ImageFilter
def down(im,size,sharp=60):
    a=np.asarray(im).astype(np.float32)/255; a[...,:3]*=a[...,3:]
    ch=[np.asarray(Image.fromarray(a[...,i]).resize(size,Image.BOX)) for i in range(4)]
    A=ch[3]; rgb=np.dstack(ch[:3])/np.maximum(A,1e-3)[...,None]
    r=Image.fromarray((np.clip(rgb,0,1)*255).astype(np.uint8)).filter(ImageFilter.UnsharpMask(1,sharp,0))
    return np.asarray(r),A
# ---- 택시: 눈금의 네 배 크기(544x288). 멈춰 있을 때 정확히 1/4로 줄어든다
T=np.asarray(Image.open('art/taxi0.png').convert('RGB')).astype(int); H,W=T.shape[:2]
near=(T[...,0]-T[...,1]>118)&(T[...,2]-T[...,1]>38)&(T[...,0]>150)
bgm=Image.fromarray((near*255).astype(np.uint8)).copy(); ImageDraw.floodfill(bgm,(0,0),77); out=np.asarray(bgm)==77
m=~(out|near)
keep=Image.new('L',(W,H),0); D=ImageDraw.Draw(keep)
D.polygon([(262,372),(350,330),(570,226),(785,226),(1092,296),(1088,410),(1044,450),(1040,476),(1000,484),(958,480),(950,474),(698,524),(682,540),(676,552),(600,562),(574,548),(566,542),(420,534),(330,532),(300,512),(262,486)],fill=255)
m&=np.asarray(keep)>0
# 자홍 바탕이 번진 가장자리 한 점을 깎고, 남은 붉은 기운은 어두운 선으로
for _ in range(2):
    e=m&~(np.roll(m,1,0)&np.roll(m,-1,0)&np.roll(m,1,1)&np.roll(m,-1,1)); pk=e&(T[...,0]-T[...,1]>30)&(T[...,2]-T[...,1]>12); m&=~pk
im=Image.fromarray(np.dstack([T,m*255]).astype(np.uint8)); D=ImageDraw.Draw(im)
# 우리 택시답게: 앞의 긴 불은 양쪽 전조등만 남기고, 옆에 체크무늬 띠
a=np.asarray(im).copy(); yy,xx=np.mgrid[0:H,0:W]
bar=(xx>338)&(xx<470)&(yy>385)&(yy<418)&(a[...,2]>150)&(a[...,2]-a[...,0]>12); a[bar,:3]=(86,98,112)
sy=lambda x:446-(x-712)*.215
cell=((xx-712)//13+((yy-sy(xx))//13)).astype(int)%2
st=(xx>=714)&(xx<934)&(yy>=sy(xx))&(yy<sy(xx)+26)&(a[...,3]>0)
a[st,:3]=np.where(cell[st][:,None]==0,np.array([[246,178,44]]),np.array([[30,30,38]]))
rl=(xx>590)&(xx<740)&(yy>222)&(yy<262)&(a[...,0]-a[...,2]>40); a[rl,:3]=np.minimum(255,a[rl][:,:1]*np.array([[.30,.78,.48]])).astype(np.uint8)   # 지붕의 붉은 등은 글자와 같은 초록으로
im=Image.fromarray(a); s=.625; bx,by=240,110; c=im.crop((bx,by,bx+870,by+461)).resize((544,288),Image.LANCZOS)
# 지붕의 틀. 그 위의 "hello world"는 tools/sign.py가 만들고 화면에서 한 글자씩 켜진다
sg=Image.new('RGBA',(136,72)); D=ImageDraw.Draw(sg); D.rectangle((18,16,118,16),fill=(92,108,124,255)); D.rectangle((18,17,118,17),fill=(34,40,50,255))
for x in (57,81): D.rectangle((x,18,x+1,19),fill=(46,54,66,255))
c.alpha_composite(sg.resize((544,288),0))
c.save('art/s-taxi.png')
g,A=down(c,(136,72),70); lv=np.dstack([g,(A>.5)*255]).astype(np.uint8); lv[A<=.5]=0
sg4=np.asarray(sg); q=sg4[...,3]>0; lv[q]=sg4[q]; Image.fromarray(lv).save('art/s-taxi1.png')
