# 빈 무대를 눈금(672x378)으로 줄이고, 간판에 냥이 이름을 넣고, 빛을 계산할 때 쓸 그림판을 만든다
import numpy as np, math
from PIL import Image, ImageDraw, ImageFilter, ImageFont
W,H=672,378; F=Image.open('art/stage.png').convert('RGB')
f=np.asarray(F).astype(float)
def warp(text,quad,font,size,vertical,pad=.12,gap=0):
    # 글자를 네모에 그린 뒤 간판 모양으로 기울인다
    q=np.array(quad,float); w=int(8*max(np.linalg.norm(q[1]-q[0]),np.linalg.norm(q[2]-q[3]))); h=int(8*max(np.linalg.norm(q[3]-q[0]),np.linalg.norm(q[2]-q[1])))
    im=Image.new('L',(w,h),0); D=ImageDraw.Draw(im); n=len(text)
    cw,ch=(w,h/n) if vertical else (w/n,h)
    fo=ImageFont.truetype(font,int(min(cw,ch)*size))
    for i,c in enumerate(text):
        x,y=((w/2),(h*pad/2+(i+.5)*(h*(1-pad)/n))) if vertical else (w*pad/2+(i+.5)*(w*(1-pad)/n),h/2)
        D.text((x,y),c,font=fo,fill=255,anchor='mm')
    A=[];B=[]
    for (X,Y),(u,v) in zip(q*2,[(0,0),(w,0),(w,h),(0,h)]): A+= [[X,Y,1,0,0,0,-u*X,-u*Y],[0,0,0,X,Y,1,-v*X,-v*Y]]; B+=[u,v]
    return np.asarray(im.transform((2688,1512),Image.PERSPECTIVE,np.linalg.solve(np.array(A),np.array(B)),Image.BICUBIC).resize((W,H),Image.BOX)).astype(float)/255
NG='fonts/NanumGothic-ExtraBold.ttf'
def pixel(text,x,y,font,size,slope=0,vertical=0,step=0,gap=0,bold=0):
    # 도트 글꼴을 눈금에 그대로 찍는다. slope: 간판이 기운 만큼 열마다 내린다. (x,y)는 눈금의 자리
    fo=ImageFont.truetype(font,size); im=Image.new('L',(W,H),0); D=ImageDraw.Draw(im); D.fontmode='1'
    for i,c in enumerate(text): D.text((100+(0 if vertical else i*(step+gap)),100+(i*step if vertical else round(slope*i*(step+gap)))),c,font=fo,fill=255)
    a=np.asarray(im)>0
    if bold: a=a|np.roll(a,1,1)
    ys,xs=np.nonzero(a); xs0=xs-xs.min(); ys0=ys-ys.min(); o=np.zeros((H,W))
    for X_,Y_ in zip(xs0,ys0): o[int(y+Y_),int(x+X_)]=1
    return o
G9,G11,G14='fonts/Galmuri9.ttf','fonts/Galmuri11.ttf','fonts/Galmuri14.ttf'
SIGN=[ # 이름, 글자 그림, 글자색, 켜짐(번호, 0이면 꺼진 간판)
 ('트레이스',warp('트레이스',[(273,199),(305,199),(300,349),(267,349)],NG,.90,1),(150,250,255),1),
 ('아르콘',pixel('아르콘',85,180,G11,12,.36,step=11,gap=1),(255,232,180),2),
 ('네오',pixel('네오',452,177,G11,12,0,1,step=17),(255,170,215),3),
 ('루페',pixel('루페',191,213,G9,10,.47,step=11,gap=1),(176,244,240),4),
 ('큐브',pixel('큐브',222,51,G9,10,0,1,step=17),(110,205,220),5),
 ('프롬프트',pixel('프롬프트',474,187,G9,10,-.46,step=10,gap=1),(150,164,205),0),
 ('레스큐',pixel('레스큐',569,154,G14,15,-.42,step=14,gap=1),(196,140,120),0)]
small=np.asarray(F.resize((W,H),Image.BOX).filter(ImageFilter.UnsharpMask(1,70,0))).astype(float)
glow=np.zeros((H,W,3)); ident=np.zeros((H,W))
Y,X=np.mgrid[0:H,0:W]
def inside(quad,grow=0):
    m=Image.new('L',(W*4,H*4),0); ImageDraw.Draw(m).polygon([(x*2,y*2) for x,y in quad],fill=255,outline=255,width=1+grow); return np.asarray(m.resize((W,H),Image.BOX))/255.
for name,t,col,k in SIGN:
    t=np.clip((t-.18)*1.7,0,1)[...,None]
    if k: glow=np.maximum(glow,t*np.array(col)); ident[t[...,0]>.05]=k; small=small*(1-t*.6)
    else: small=small*(1-t*.8)+np.array(col)*.85*t*.8
# 간판 테두리의 네온(그림에 이미 있는 것)
def neon(box,cond,k):
    x0,y0,x1,y1=box; m=(X>=x0/2)&(X<x1/2)&(Y>=y0/2)&(Y<y1/2)&cond(small[...,0],small[...,1],small[...,2]); glow[m]=np.maximum(glow[m],small[m]); ident[m]=k; small[m]*=.5
cy=lambda r,g,b:(g>125)&(g-r>45); pk=lambda r,g,b:(r>150)&(r-g>70)
neon((262,190,310,360),cy,1); neon((148,340,258,424),cy,2); neon((896,334,932,426),pk,3); neon((440,84,470,182),lambda r,g,b:(g>110)&(g-r>45),5)
# 스스로 빛나는 정도(창, 가게, 가로등): 밝고 따뜻한 곳, 또는 아주 밝은 곳
r,g,b=small[...,0],small[...,1],small[...,2]; lum=.3*r+.6*g+.1*b
soft=np.asarray(Image.fromarray(lum.astype(np.uint8)).filter(ImageFilter.GaussianBlur(9))).astype(float)
ss=lambda a,b,x:np.clip((x-a)/(b-a),0,1)**2*(3-2*np.clip((x-a)/(b-a),0,1))
warm=ss(8,40,r-b)*ss(70,130,lum); hot=ss(18,60,lum-soft)*ss(95,170,lum)
em=np.clip(np.maximum(warm,hot),0,1)
z=((X>288)&(X<382)&(Y>150)&(Y<206))|((X>348)&(X<378)&(Y>62)&(Y<78)); em=np.where(z,em*.25,em)
em[(X>598)&(X<626)&(Y>304)&(Y<332)]=0  # 제미나이가 붙인 표시는 지우지 않고, 둘레와 똑같이 어둡게만 한다
floor=(Y>300)|((Y>270)&(X>215)&(X<460)); em=np.where(floor,em*.55,em)
# 하늘과 먼 거리(안개): 빛을 받는 벽이 아니다
fog=Image.new('L',(W*2,H*2),0); D=ImageDraw.Draw(fog); D.polygon([(516,0),(806,0),(806,330),(790,470),(760,540),(560,540),(520,470),(516,330)],fill=255)
fog=np.asarray(fog.filter(ImageFilter.GaussianBlur(8)).resize((W,H),Image.BOX)).astype(float)
# 택시보다 앞에 있는 것(가운데 오른쪽 탑과 아래 다리): 멀리 있을 때 가린다
occ=Image.new('L',(W*2,H*2),0); D=ImageDraw.Draw(occ); D.polygon([(806,0),(1344,0),(1344,756),(806,756)],fill=255); D.polygon([(436,318),(884,318),(884,345),(840,352),(806,372),(436,372)],fill=128); occ=np.asarray(occ.resize((W,H),0)).astype(float)
Image.fromarray(np.clip(small,0,255).astype(np.uint8)).save('art/s-stage.png')
FRONT=Image.new('L',(W,H),0); D=ImageDraw.Draw(FRONT)   # 냥이보다 앞에 있는 것: 오른쪽 전봇대와 쓰레기통
D.polygon([(617,190),(627,190),(632,288),(638,293),(642,345),(621,345),(620,293)],fill=1); D.polygon([(645,301),(657,299),(671,301),(671,349),(648,349),(646,312),(644,309)],fill=1); FRONT=np.asarray(FRONT).astype(float)
Image.fromarray(np.dstack([em*255,fog,np.round(occ/128)*64+ident*8+FRONT]).astype(np.uint8)).save('art/s-mask.png')
Image.fromarray(np.dstack([glow]).clip(0,255).astype(np.uint8)).save('art/s-glow.png')
pv=np.clip(small*(.42+.5*em[...,None])+glow,0,255).astype(np.uint8); Image.fromarray(pv).resize((1344,756),0).save('build/stage.png')
P=Image.open('build/stage.png'); o=Image.new('RGB',(1400,1210))
for k,b in enumerate([(100,170,330,430),(360,400,460,480),(430,80,480,190),(880,320,1050,460),(1110,270,1250,400)]):
    c=P.crop(b); z=4 if k in(0,3,4) else 5; c=c.resize((c.width*z//(2 if 0 else 1),c.height*z),0); o.paste(c.resize((c.width*3//4,c.height*3//4),0),[(0,0),(0,790),(360,790),(700,0),(700,430)][k])
o.save('build/signs.png')
