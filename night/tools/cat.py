# 걷는 냥이. moon이 뽑은 두리번 그림에서 우산, 머리 넷, 코트, 꼬리, 구두를 오려 쓰고,
# 다리는 걷는 그림의 걸음 폭과 순서를 본떠 뼈대로 움직인다(땅을 디딘 발은 한 점도 미끄러지지 않는다)
import json, math, numpy as np
from PIL import Image, ImageDraw, ImageFilter
G=np.asarray(Image.open('art/look0.png').convert('RGB')).astype(int); H,W=G.shape[:2]
R_,G_,B_=G[...,0],G[...,1],G[...,2]; key=~((R_-G_>95)&(B_-G_>95))
# 바탕색이 번진 가장자리: 보라 기운을 빼고 어두운 테두리로
pk=np.clip(np.minimum(R_,B_)-G_-12,0,255)*((R_-G_>22)&(B_-G_>22)); G=np.dstack([R_-pk,G_,B_-pk]).clip(0,255)
def poly(L,n=1):
    m=Image.new('L',(W*2,H*2),0); ImageDraw.Draw(m).polygon([(x*2,y*2) for x,y in L],fill=255); return np.asarray(m.resize((W,H),Image.BOX))>127
def cut(m,dx=0,dy=0,w=430,h=756):  # 자세 1의 자리로 옮긴 그림(두 배)
    a=np.zeros((h,w,4),np.uint8); src=np.dstack([G,m*255]).astype(np.uint8); src[~m]=0
    ys,xs=np.nonzero(m); Y=ys-dy; X=xs-dx; ok=(X>=0)&(X<w)&(Y>=0)&(Y<h); a[Y[ok],X[ok]]=src[ys[ok],xs[ok]]; return a
orange=(R_>105)&(B_<62)&(R_-B_>62)
DX=[0,318,636,947]; HP=[
 [(132,220),(145,235),(150,240),(187,255),(206,253),(214,247),(238,242),(238,232),(226,226),(226,204),(213,160),(204,160),(188,176),(180,156),(163,156),(138,202)],
 [(438,226),(438,247),(455,240),(462,247),(478,252),(495,256),(516,255),(522,241),(541,226),(536,205),(528,158),(513,157),(481,176),(463,159),(456,161),(455,202),(450,206),(450,226)],
 [(770,220),(776,234),(790,241),(812,252),(822,255),(834,251),(846,246),(866,248),(866,234),(864,220),(859,158),(845,157),(828,176),(806,177),(787,157),(776,159)],
 [(1074,170),(1078,202),(1085,228),(1083,237),(1105,247),(1125,254),(1146,255),(1152,246),(1168,226),(1182,223),(1182,206),(1168,206),(1161,188),(1138,180),(1130,160),(1124,162),(1115,181),(1104,184),(1088,171)]]
HEAD=[]
for i in range(4):
    m=poly(HP[i])&key&~(orange&(np.mgrid[0:H,0:W][0]<176)); HEAD.append(cut(m,DX[i],0 if i==0 else 3))
yy,xx=np.mgrid[0:H,0:W]
def canopy(dx): return cut(key&(xx>dx+90)&(xx<dx+397)&((yy<174)&~poly([(x+dx,y) for x,y in[(132,166),(146,166),(160,152),(182,152),(190,165),(204,158),(214,158),(214,178),(132,178)]])|poly([(x+dx,y) for x,y in[(240,40),(252,40),(253,262),(243,262)]])),dx)
C1,C3=canopy(0),canopy(637); CAN=np.where((C1[...,3:]==0),C3,C1)
# 귀에 가렸던 우산 자락은 안쪽 색으로 메운다
im=Image.fromarray(CAN); D=ImageDraw.Draw(im); lay=Image.new('RGBA',im.size); ImageDraw.Draw(lay).polygon([(150,140),(225,140),(225,163),(200,166),(178,163),(150,161)],fill=(184,96,28,255)); CAN=np.asarray(Image.alpha_composite(lay,im)).copy()
heads=poly(HP[0])&(yy<256)
tail=poly([(32,600),(97,569),(118,574),(112,600),(70,634),(34,632)])
legs=poly([(118,583),(140,586),(163,590),(162,640),(160,672),(172,715),(118,715),(116,650)])|poly([(195,412),(222,406),(224,470),(226,545),(222,568),(220,600),(224,672),(262,690),(262,704),(182,704),(180,600),(180,567),(186,545),(187,505),(191,470),(194,445)])
right=poly([(222,400),(236,400),(256,560),(256,582),(236,590),(222,569),(225,545),(225,500)])|poly([(176,540),(187,540),(187,569),(176,569)])
cell=xx<400
T1=key&cell&tail&(yy>566); L1=key&cell&legs; RF=key&cell&right&(yy>404)&~L1
UP=key&cell&(yy>=228)&~heads&~T1&~L1&~RF&~poly([(238,200),(256,200),(256,261),(238,261)])&(yy<596)
upper,rflap,tailA,legA=cut(UP),cut(RF),cut(T1),cut(L1)
im=Image.new('RGBA',(430,756)); ImageDraw.Draw(im).polygon([(183,240),(207,240),(207,268),(182,268)],fill=(20,22,30,255)); upper=np.asarray(Image.alpha_composite(im,Image.fromarray(upper))).copy()
SHOE=cut(key&cell&poly([(184,668),(224,664),(262,686),(262,703),(184,703)]))
# ---- 그리기: 한 눈금 = 열두 점(원본 여섯 점)
FW,FH=96,136; Z=2; S=12; OX,OY=148,114
def up2(a): return Image.fromarray(a).resize((a.shape[1]*Z,a.shape[0]*Z),0)
def put(c,a,deg=0,piv=(0,0),dx=0,dy=0):
    l=Image.new('RGBA',c.size); l.paste(up2(a),(OX,OY)); 
    if deg or dx or dy: l=l.rotate(deg,Image.BICUBIC,center=(piv[0]*Z+OX,piv[1]*Z+OY),translate=(dx*Z,dy*Z))
    c.alpha_composite(l)
def flare(a,f,sw,y0=425,y1=592):  # 코트 자락이 뒤로 벌어진다
    o=a.copy(); w=a.shape[1]
    for y in range(y0,min(y1+8,a.shape[0])):
        q=(y-y0)/(y1-y0); xr=196-22*q; k=1+f*q**1.3; s=sw*q; X=np.arange(w); src=np.where(X<xr+s,xr-(xr+s-X)/k,X-s); o[y]=a[y,np.clip(np.round(src),0,w-1).astype(int)]
    return o
def rshift(a,s,y0=425,y1=590):
    o=a.copy()
    for y in range(y0,min(y1+8,a.shape[0])): o[y]=np.roll(a[y],int(round(s*(y-y0)/(y1-y0))),0)
    return o
HIPY,SOLE,LEG=436,704,119.
def rotv(x,y,d): c,s=math.cos(d),math.sin(d); return x*c-y*s,x*s+y*c
def leg(c,hip,toe,sole,ang,far):
    # 구두: 뒤꿈치 187, 앞코 261, 바닥 700, 발목 (206,672). ang>0이면 뒤꿈치가 들린다(앞코가 축), <0이면 앞코가 들린다(뒤꿈치가 축)
    a=math.radians(ang); piv=(252,698) if ang>=0 else (190,698); shift=(toe-261,sole-700)
    vx,vy=rotv(206-piv[0],668-piv[1],a); ak=(piv[0]+vx+shift[0],piv[1]+vy+shift[1])
    dx,dy=ak[0]-hip[0],ak[1]-hip[1]; d=math.hypot(dx,dy); M=max(LEG,d/2+.6); b=math.atan2(dy,dx); q=math.acos(d/(2*M)); kn=(hip[0]+M*math.cos(b-q),hip[1]+M*math.sin(b-q))
    l=Image.new('RGBA',c.size); D=ImageDraw.Draw(l); P=lambda p:(p[0]*Z+OX,p[1]*Z+OY); k=.70 if far else 1.; col=lambda *v:tuple(int(x*k) for x in v)+(255,)
    def limb(a_,b_,w0,w1,colr,o=0.,trim=0):
        ux,uy=b_[0]-a_[0],b_[1]-a_[1]; n=math.hypot(ux,uy) or 1; nx,ny=-uy/n,ux/n; D.polygon([P((a_[0]+nx*(w0+o),a_[1]+ny*(w0+o))),P((b_[0]+nx*(w1+o),b_[1]+ny*(w1+o))),P((b_[0]-nx*(w1-o),b_[1]-ny*(w1-o))),P((a_[0]-nx*(w0-o),a_[1]-ny*(w0-o)))],fill=colr)
        for p,w in((a_,w0),(b_,w1)): x,y=P((p[0]+nx*o,p[1]+ny*o)); D.ellipse((x-w*Z,y-w*Z,x+w*Z,y+w*Z),fill=colr)
    ak2=(ak[0]+(kn[0]-ak[0])*.04,ak[1]+(kn[1]-ak[1])*.04)
    sh=Image.new('RGBA',c.size); sh.paste(up2(SHOE),(OX,OY)); sh=sh.rotate(-ang,Image.BICUBIC,center=(piv[0]*Z+OX,piv[1]*Z+OY),translate=(shift[0]*Z,shift[1]*Z))
    if far: x=np.asarray(sh).copy(); x[...,:3]=(x[...,:3]*.72).astype(np.uint8); sh=Image.fromarray(x)
    c.alpha_composite(sh)
    limb(hip,kn,20,18.5,(18,20,24,255)); limb(kn,ak2,18.5,16.5,(18,20,24,255))
    limb(hip,kn,16.5,15,col(40,44,50)); limb(kn,ak2,15,13,col(40,44,50))
    limb(hip,kn,10.5,9.5,col(64,70,77),-5.5); limb(kn,ak2,9.5,8.5,col(64,70,77),-4.5)
    c.alpha_composite(l)
def down(im,sharp=60):
    a=np.asarray(im).astype(np.float32)/255; a[...,:3]*=a[...,3:]; ch=[np.asarray(Image.fromarray(a[...,i]).resize((FW,FH),Image.BOX)) for i in range(4)]
    A=ch[3]; r=Image.fromarray((np.clip(np.dstack(ch[:3])/np.maximum(A,1e-3)[...,None],0,1)*255).astype(np.uint8)).filter(ImageFilter.UnsharpMask(1,sharp,0)); return np.asarray(r),A
def draw(head=0,tilt=0.,tl=0.,cable=0.,trail=0.,stand=True,near=None,far=None,bob=0,fl=0.,sway=0.,push=0.,hd=0.):
    size=(FW*S,FH*S); c=Image.new('RGBA',size); b=bob*6
    put(c,tailA,tl,(108,574),-fl*62,b)
    cg=Image.new('1',(FW,FH)); D=ImageDraw.Draw(cg); q=[]
    for i in range(23):
        u=i/22; x=137-20*math.sin(min(u*2.2,1.)*1.57)-u*u*26-trail*u*34+9*math.sin(cable-u*4.2)*u; y=247+b+u*(205-trail*26); q.append(((x*Z+OX)/S,(y*Z+OY)/S))
    D.line(q,fill=1,width=1); cg=np.asarray(cg)
    if stand: put(c,rflap,0,(0,0),0,b); put(c,legA)
    else:
        hip=(189,HIPY+b); leg(c,(hip[0]+5,hip[1]),*far,True)
        l=Image.new('RGBA',size); ImageDraw.Draw(l).polygon([(x*Z+OX,(y+b)*Z+OY) for x,y in[(192,428),(224,428),(230+push,566),(176+sway,566)]],fill=(58,37,28,255)); c.alpha_composite(l)
        put(c,rshift(rflap,push),0,(0,0),0,b); leg(c,hip,*near,False)
    cn=Image.new('RGBA',size); put(cn,CAN,tilt,(248,300),0,b); c.alpha_composite(cn)
    h=Image.new('RGBA',size); put(h,HEAD[head],hd,(178,246),0,b); c.alpha_composite(h)
    bd=Image.new('RGBA',size); put(bd,flare(upper,fl,sway) if fl or sway else upper,0,(0,0),0,b); c.alpha_composite(bd)
    rgb,A=down(c); on=A>.48; only=lambda im:np.asarray(im.getchannel('A').resize((FW,FH),Image.BOX)).astype(float)/255
    B=only(bd)>.4; Hm=(only(h)>.4)&~B; U=(only(cn)>.4)&~B&~Hm; ca=cg&~B&~Hm&~U; rgb=np.where(ca[...,None],np.array([70,235,120],np.uint8),rgb); on=on|ca; r=rgb.astype(int)
    eye=Hm&(r[...,1]-r[...,0]>38)&(r[...,1]-r[...,2]>14)
    out=np.dstack([rgb,on*255]).astype(np.uint8); out[~on]=0; return out,np.dstack([eye*255+ca*128,U*255+Hm*128,on*255]).astype(np.uint8)
# ---- 걸음: 몸이 간 거리로 발의 자리를 정한다. 그래서 디딘 발은 미끄러지지 않는다. 한 걸음 = 눈금 42칸, 여섯 걸음에 가운데까지 온다
SP=42; STEP=SP*6.; TOE=350; DS=15
def foot(s,ground):  # s: 뒤꿈치가 닿은 뒤 지난 걸음 수(0~2)
    ease=lambda q:q*q*(3-2*q); E=1.06
    if s<E:
        a=-15*(1-s/.14) if s<.14 else 0 if s<.52 else 38*ease((s-.52)/.48) if s<1. else 38+10*(s-1)/(E-1); return TOE-STEP*s,ground,a
    q=(s-E)/(2-E); return TOE-STEP*E+STEP*E*(.35*q+.65*ease(q)),ground-25*math.sin(math.pi*q)**.8,48+(-15-48)*ease(min(1,q*1.05))
NEAR,FARY=705,699; REST=(196,705,0)
def walk(dist,rest=0.):  # dist: 앞발(먼 다리)이 닿은 때부터 간 거리(눈금)
    s=(dist/SP)%2; w=math.pi*s; n=foot((s+1)%2,NEAR); n=tuple(a+(b-a)*rest for a,b in zip(n,REST)); f=s%1; k=1-rest
    bob=0 if rest>.5 else 2 if (f<.13 or f>.93) else 1 if (f<.30 or f>.82) else 0
    return dict(stand=False,near=n,far=foot(s%2,FARY),bob=bob,fl=.40*k+.08*math.cos(w*2+.6)*k,sway=-6*math.cos(w)*k,push=12-12*math.cos(w),tl=10*math.sin(w)*k,cable=w*1.,trail=1.35*k,hd=-6,tilt=-3.*k)
# 10초의 끝(9.38초)에 왼쪽(82)에서 걷기 시작해 이음새를 지나 1.3초에 가운데(334)에 선다. 그 사이는 액션이라 이 냥이가 보이지 않는다
T,TK=10,24; STOP=31; N=46; X0,X1=82,334; D=X1-X0; GO=T*TK+STOP-N; V=(D-20)/(N-8); EASE={1:1,2:3,3:6,4:10}
# 머리: 0 앞, 1 뒤(왼쪽), 2 이쪽, 3 위
LOOK=[(0,0),(1.5,3),(3.42,2),(3.46,0),(3.62,2)]
def ticks():
    out=[]
    for i in range(T*TK):
        t=i/TK; k=(i-GO)%(T*TK)+1                       # 걷기 시작한 뒤의 칸 수
        if k<N:
            left=N-k; go=EASE.get(k) or (D-EASE[left] if left in EASE else 10+round((k-4)*V)); rest={1:.85,2:.62,3:.36,4:.14}.get(k,0.) or {1:.92,2:.72,3:.46,4:.2}.get(left,0.); out.append((X0+go,walk(DS+go,rest)))
        elif STOP<=i+1<=3.95*TK:
            h=[v for a,v in LOOK if t>=a-1e-6][-1]; tilt=0. if h!=3 else (3. if t<1.58 else 6.)
            k=i+1-STOP; e=max(0.,1-k/9) if k<9 else 0.; w=math.pi*2*((k//6)%8)/8
            out.append((X1,dict(head=h,tilt=tilt,tl=7*math.sin(w),cable=w,trail=round(1.3*e*e,2),fl=round(.36*e*e*math.cos(k*.5),2),hd=-5 if k<4 and h==0 else 0)))
        else: w=math.pi*2*((i//6)%8)/8; out.append((X0,dict(head=0,tl=7*math.sin(w),cable=w)))
    return out
def job(p): return draw(**p)
if __name__=='__main__':
    import multiprocessing as mp
    tk=ticks(); keys=[]; idx=[]
    for x,p in tk:
        k=json.dumps(p,default=lambda v:round(v,3)); k=json.dumps({a:([round(z,2) for z in b] if isinstance(b,(tuple,list)) else round(b,3) if isinstance(b,float) else b) for a,b in p.items()})
        if k not in keys: keys.append(k)
        idx.append(keys.index(k))
    with mp.Pool(4) as pool: fr=pool.map(job,[json.loads(k) for k in keys],chunksize=2)
    N=16; rows=(len(fr)+N-1)//N; a=Image.new('RGBA',(FW*N,FH*rows)); b=Image.new('RGB',a.size)
    for i,(p,q) in enumerate(fr): a.paste(Image.fromarray(p),(i%N*FW,i//N*FH)); b.paste(Image.fromarray(q),(i%N*FW,i//N*FH))
    a.save('art/s-cat.png'); b.save('art/s-cat-info.png')
    open('src/cat-data.js','w').write('// tools/cat.py가 만든다: 1/24초마다 냥이의 자리(x)와 그림 번호\nexport const CATX = '+json.dumps([x for x,_ in tk]).replace(' ','')+';\nexport const CATF = '+json.dumps(idx).replace(' ','')+';\n')
    print(len(fr),'장',a.size); bg=Image.new('RGBA',a.size,(70,80,92,255)); bg.alpha_composite(a); bg.convert('RGB').save('build/cat.png')
