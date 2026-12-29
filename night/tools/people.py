# 지나가는 사람: 우산 쓴 그림자 두 가지, 걷는 그림 12장씩. 네 배로 그려 줄인다
import math, numpy as np
from PIL import Image, ImageDraw
FW,FH,Z=40,84,4; o=Image.new('L',(FW*12,FH*2))
for v in(0,1):
    for f in range(12):
        im=Image.new('L',(FW*Z,FH*Z),0); D=ImageDraw.Draw(im); w=2*math.pi*f/12; cx=20*Z; bob=abs(math.cos(w))*1.2*Z; hip=52*Z+bob; g=82*Z
        for s in(0,math.pi):
            a=math.sin(w+s)*.42; lift=max(0,math.cos(w+s))*.75
            kx,ky=cx+math.sin(a)*15*Z,hip+math.cos(a)*15*Z; b=a-lift*1.0; fx,fy=kx+math.sin(b)*14*Z,min(ky+math.cos(b)*14*Z,g-Z)
            D.line([(cx,hip),(kx,ky),(fx,fy)],fill=255,width=int(4.2*Z),joint='curve'); D.rounded_rectangle((fx-2*Z,fy-Z,fx+4*Z,fy+1.4*Z),Z,fill=255)
        top=27*Z+bob
        ux,uy=cx+3*Z,17*Z+bob; D.pieslice((ux-16*Z,uy-11*Z,ux+16*Z,uy+11*Z),180,360,fill=255); D.line([(ux,uy-13*Z),(ux,uy-9*Z)],fill=255,width=Z)
        for k in range(4): D.ellipse((ux-16*Z+k*8*Z,uy-1.6*Z,ux-8*Z+k*8*Z,uy+2*Z),fill=0)
        if v==0: D.polygon([(cx-5.5*Z,top),(cx+5*Z,top),(cx+7*Z,hip+11*Z),(cx-7.5*Z,hip+11*Z)],fill=255)
        else: D.polygon([(cx-6*Z,top),(cx+5.5*Z,top),(cx+6*Z,hip+3*Z),(cx-6*Z,hip+3*Z)],fill=255); D.rounded_rectangle((cx-10*Z,top+3*Z,cx-3*Z,top+16*Z),2*Z,fill=255)
        D.ellipse((cx-3.4*Z,top-7.6*Z,cx+3.8*Z,top+.6*Z),fill=255)
        D.line([(cx+2*Z,top+5*Z),(cx+7*Z,top+10*Z),(cx+7*Z,top+1*Z)],fill=255,width=int(2.6*Z)); D.line([(cx+6*Z,top+9*Z),(cx+3*Z,12*Z+bob)],fill=255,width=int(1.3*Z))
        a=np.asarray(im.resize((FW,FH),Image.BOX)); o.paste(Image.fromarray(((a>110)*255).astype(np.uint8)),(f*FW,v*FH))
o.save('art/s-people.png'); o.resize((FW*12*3,FH*6),0).save('build/people.png')
