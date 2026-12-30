// 그림(재료)은 moon이 제미나이로 뽑은 것이고, 어둠과 빛, 비와 반사는 모두 여기서 계산한다
import { W, H, T, WALK, frame } from './scene.js';
import { CUTLINE, AT, action } from './action.js';
import { CLIPS } from './clip-data.js';
const VS = `#version 300 es
void main(){ vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2); gl_Position=vec4(p*2.-1.,0,1); }`;
const HEAD = `#version 300 es
precision highp float; precision highp int; const vec2 R=vec2(${W}.,${H}.); const float T=${T}.;
`;
const SCENE = HEAD + `
layout(location=0) out vec4 o; layout(location=1) out vec4 g;
uniform sampler2D Stage,Mask,Glow,Cat,Info,Taxi,People,Sign;
uniform float t,t12,spot,ahead,aheadX,aheadS,night,eye,far,speed,finger; uniform vec4 taxi; uniform vec2 foot; uniform ivec2 pose; uniform vec4 walk[${WALK.length}]; uniform vec2 sign2; uniform float word; uniform vec2 drop[4];
#define WC (word==1.?vec3(1.,.16,.10):vec3(.16,1.,.46))
float h1(float n){ return fract(sin(n*127.1)*43758.5453); }
float h2(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float vn(vec2 p, float per){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); i.y=mod(i.y,per); vec2 j=vec2(i.x,mod(i.y+1.,per)); return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(j),h2(j+vec2(1,0)),f.x),f.y); }
vec4 tex(sampler2D s, vec2 p){ return texelFetch(s,ivec2(clamp(floor(p),vec2(0.),R-1.)),0); }
float ss(float a,float b,float x){ return smoothstep(a,b,x); }
// ---- 냥이
const vec2 CS=vec2(96.,136.);
vec2 catP(vec2 p){ return p-foot+vec2(44.,127.); }                 // 발이 닿는 자리를 맞춘다
vec4 cat(vec2 q, out vec3 inf){ inf=vec3(0.); if(q.x<0.||q.y<0.||q.x>=CS.x||q.y>=CS.y) return vec4(0.); ivec2 i=ivec2(q)+pose; inf=texelFetch(Info,i,0).rgb; return texelFetch(Cat,i,0); }
float catA(vec2 q){ if(q.x<0.||q.y<0.||q.x>=CS.x||q.y>=CS.y) return 0.; return texelFetch(Cat,ivec2(q)+pose,0).a; }
// ---- 비 한 겹: 열마다 빠르기가 다르고, T초에 정수 번 떨어진다
float rain(vec2 p, float seed, float density, float len, float n, float slant){
  float x=floor(p.x+p.y*slant), a=h1(x*1.31+seed); if(a>density) return 0.; float P=R.y+60.+floor(h1(x+seed*3.)*90.), k=floor(n*(.85+.3*h1(x*2.7+seed))+.5);
  float y=mod(p.y-(t/T*k+h1(x*5.1+seed))*P,P), L=len*(.6+.8*h1(x*3.3+seed)); return y<L ? .45+.55*(y/L) : 0.; }
void main(){
  vec2 p=vec2(gl_FragCoord.x,R.y-gl_FragCoord.y), fp=floor(p); vec3 gl=vec3(0.);
  // 바닥의 기계손: 엄지가 까딱한다
  vec2 sp=p; if(finger>.5&&p.x>452.&&p.x<463.&&p.y>352.&&p.y<359.) sp.y+=1.;
  // 가게 주인들이 움직인다
  if(p.x>79.&&p.x<93.&&p.y>243.&&p.y<268.&&fract(t12*.8)<.4) sp.y+=1.; if(p.x>599.&&p.x<620.&&p.y>237.&&p.y<264.&&fract(t12*.6+.3)<.4) sp.y+=1.;
  vec3 al=tex(Stage,sp).rgb, m=tex(Mask,sp).rgb, nl=tex(Glow,sp).rgb; int code=int(m.b*255.+.5), id=(code%64)/8, oc=code/64; bool front=code%2==1;
  float lum=dot(al,vec3(.3,.6,.1)), fog=m.g, em=m.r;
  bool floorp=p.y>272.+abs(p.x-334.)*.085 && p.y>272.;
  // 자리: 소실점 (325,270). 바닥은 깊이 z=70/(y-270), 양쪽 건물은 x=+-6.2인 벽
  vec3 P,N; if(floorp){ float z=70./max(p.y-270.,2.); P=vec3((p.x-325.)*z/70.,-1.,z); N=vec3(0.,1.,0.); if(abs(P.x)>6.2){ z=434./max(abs(p.x-325.),8.); P=vec3(sign(p.x-325.)*6.2,(270.-p.y)*z/70.,z); N=vec3(-sign(P.x),0.,0.); } }
  else { float z=434./max(abs(p.x-325.),24.); P=vec3(sign(p.x-325.)*6.2,(270.-p.y)*z/70.,z); N=normalize(vec3(-sign(P.x),0.,-.35)); }
  // ---- 밤: 그림 전체를 어둡게 하고 스스로 빛나는 것만 남긴다
  vec3 amb=vec3(.335,.36,.40)*night; vec3 L=amb+vec3(.015,.025,.04);
  vec3 c=al*L+al*em*vec3(.62,.60,.56)*mix(1.,night,.75);
  c+=al*fog*vec3(.01,.06,.075)*night;                                    // 먼 거리의 안개빛
  // ---- 간판
  float fl=1.; if(id==2) fl=(t>.9&&t<1.0)||(t>1.1&&t<1.16)||(t>9.75&&t<9.82)?.25:1.; if(id==5) fl=.42*(fract(t*1.8+.2)<.12||fract(t*.5)<.1?.3:1.); if(id==4) fl=.86; if(id==3) fl=.94+.06*sin(t/T*6.2832*10.);
  vec3 sg=nl*fl*mix(1.,night,.6); if(floorp) sg*=0.; c=max(c,sg*.96); gl+=sg*(id==1?.55:id==5?.35:.62); gl+=al*em*(floorp?.10:.30)*night*(1.-fog*.8);
  // ---- 택시의 빛이 벽과 바닥을 훑는다
  float Z=1./max(taxi.z,.1), hue=1.; vec3 Lp=vec3((taxi.x-325.)*Z/70.,(270.-(taxi.y+26.*taxi.z))*Z/70.,Z);
  if(taxi.w>.5){ vec3 d=Lp-P; float D2=dot(d,d); float nd=max(dot(N,d)/sqrt(D2),0.); float I=nd/(1.+D2*.16)*(1.-fog)*(floorp?.42:2.0)*(1.-.45*ss(.3,.7,speed))*(1.-ss(.72,.97,speed));
    c+=al*vec3(.42,.86,1.10)*I*(1.+speed*1.2); vec3 hd=normalize(vec3(-.8,-.25,-.55)); float hb=pow(max(dot(normalize(P-Lp),hd),0.),5.)*(1.-fog)*(1.-ss(.6,.95,speed)); c+=al*vec3(1.,1.02,1.05)*hb*1.1/(1.+D2*.05)*(floorp?.5:1.4)*max(dot(N,-hd),.15)*2.;
    c+=vec3(.30,.62,.75)*fog*.22*exp(-length((p-taxi.xy)/vec2(70.,46.)/max(taxi.z,.25))*1.7); }
  // ---- 젖은 바닥: 다가오는 빛이 길게 늘어진다
  float hl=ss(.16,.55,lum), wob=vn(vec2(p.x*.10,p.y*.55-t*2.),20.);
  if(floorp&&ahead>0.){ float dx=(p.x-aheadX+ (wob-.5)*16.)/(10.+46.*aheadS+ (p.y-270.)*.18), f=exp(-dx*dx*1.6)*ss(270.,288.,p.y)*(1.-.35*ss(330.,378.,p.y)); float line=ss(.42,.75,vn(vec2(p.x*.05+7.,p.y*.8-floor(t12*4.)),40.));
    vec3 k=vec3(.50,.80,.90)*(.06+hl*.85+line*.16)*f*ahead*(1.-.62*spot); c+=k*.55; gl+=k*.10; float r=exp(-pow((p.x-aheadX-2.)/(5.+9.*aheadS),2.))*f; c+=WC*r*(hl*.8+line*.3)*ahead*.45*(1.-.5*spot)*(.15+.85*min(sign2.x/99.,1.)); }
  // ---- 동그란 빛
  vec2 pc=vec2(334.,342.); vec2 e=(p-pc)/vec2(84.,20.5); float rr=length(e), pool=floorp?ss(1.06,.90,rr+ (wob-.5)*.05)*spot:0.;
  if(pool>0.){ float sh=1.-.78*ss(1.15,.55,length((p-vec2(foot.x+4.,foot.y+2.))/vec2(33.,7.6))); vec3 warm=mix(vec3(1.35,.95,.42),vec3(1.,.97,.88),sh);
    vec3 ag=mix(al,vec3(lum),.72); float cr=ss(.50,.62,vn(vec2(p.x*.13,p.y*.6-floor(t12*6.)*.5),30.)); c=mix(c,c*.35,pool); c+=(ag*1.1+vec3(.18,.176,.16)+hl*.10+cr*vec3(.16,.16,.15))*pool*warm*mix(.42,1.,sh)*(1.12-.30*rr); gl+=vec3(1.,.95,.85)*pool*.07; }
  if(floorp){ float halo=exp(-max(rr-1.,0.)*2.6)*spot*(1.-pool); c+=al*vec3(.85,.9,.85)*halo*.55; }
  // ---- 지나가는 사람들(냥이 뒤): 아무도 쳐다보지 않는다
  float big=(p.x>164.&&p.x<194.&&p.y>250.&&p.y<334.||length((p-vec2(178.5,249.))/vec2(27.,14.))<1.&&p.y<251.)&&lum<.30?1.:0.; float big2=(p.x>463.&&p.x<496.&&p.y>247.&&p.y<332.||length((p-vec2(483.,247.))/vec2(27.,15.))<1.&&p.y<250.)&&lum<.32?1.:0.;
  float ppl=0.; for(int i=0;i<${WALK.length};i++){ vec4 w=walk[i]; if(w.w==0.) continue; vec2 q=floor(p)-floor(w.xy)+vec2(20.,82.); if(w.w<0.) q.x=39.-q.x; if(q.x<0.||q.y<0.||q.x>39.||q.y>83.) continue; int k=int(w.z+.5);
    if(texelFetch(People,ivec2(q)+ivec2((k%12)*40,(k/12)*84),0).r>.5&&big+big2<.5){ ppl=1.; vec3 dk=mix(vec3(.050,.070,.090),vec3(.075,.115,.135),ss(300.,250.,p.y))*night; float edge=q.y>0.&&q.y<16.&&texelFetch(People,ivec2(q)+ivec2((k%12)*40,(k/12)*84-1),0).r<.5?1.:0.; c=dk+edge*vec3(.10,.17,.20)*night+vec3(.10,.11,.11)*spot*exp(-abs(w.x-334.)/60.)+vec3(.05,.12,.15)*ahead*exp(-abs(w.x-aheadX)/50.); gl*=.2; } }
  // ---- 냥이가 바닥에 비친다
  vec3 inf; vec2 cp=catP(p);
  if(p.y>foot.y-2.&&floorp&&!front){ float rx=floor((vn(vec2(p.y*.35,t*1.),10.)-.5)*3.5+.5); vec2 q=vec2(cp.x+rx,2.*127.-cp.y+2.); vec3 j; vec4 r=cat(q,j); if(r.a>.5) c=mix(c,r.rgb*(amb*.8+spot*vec3(.75,.58,.34)),.52*(1.-(p.y-foot.y)/60.));
    float gs=exp(-pow((p.x-foot.x-4.+(wob-.5)*5.)/3.2,2.))*ss(341.,349.,p.y)*(.25+hl*1.2)*eye; c+=vec3(.10,.85,.34)*gs*.30*(1.-spot*.6); }
  // ---- 물결: 빗방울이 닿은 자리
  if(floorp&&p.y>284.){ float pz=(p.y-270.)/70.; vec2 cell=vec2(26.,9.)*mix(.55,1.3,pz); vec2 ci=floor(p/cell); for(int k=0;k<2;k++){ vec2 id2=ci+float(k)*37.; float per=T/(5.+floor(h2(id2+3.)*5.)), ph=fract(t/per+h2(id2)); vec2 ctr=(ci+vec2(.25+.5*h2(id2+9.),.3+.4*h2(id2+5.)))*cell; float a=ph*2.6; if(a<1.){ float r=a*.42*cell.x, d=length((p-ctr)*vec2(1.,2.9)); float ring=ss(1.1,.2,abs(d-r))*(1.-a); c+=ring*(vec3(.10,.15,.17)*night+vec3(.75,.76,.70)*pool+vec3(.12,.25,.3)*ahead*.35); } } }
  // ---- 빛기둥(냥이 뒤쪽 절반)
  vec2 ap=vec2(339.,taxi.y+25.); float v=(p.y-ap.y)/(342.-ap.y), beam=0.; if(spot>0.&&v>0.&&v<1.12){ float w=mix(4.,85.,v), cx=mix(ap.x,334.,v), q=abs(p.x-cx)/w; float bottom=v<1.?1.:0.; if(p.y>342.) bottom=ss(1.,.9,rr); beam=ss(1.02,.86,q)*bottom*spot*(.55*pow(1.-min(v,1.),1.5)+.135)*(.80+.45*vn(vec2(p.x*.07,p.y*.045-t*1.5),15.)); }
  c+=vec3(.86,.95,.92)*beam*.80; gl+=vec3(.8,.9,.88)*beam*.05;
  // ---- 먼 비(냥이 뒤)
  float slant=.10; vec3 rl=vec3(.34,.50,.56)*night*.55+vec3(.35,.7,.85)*exp(-length((p-taxi.xy)/90.))*taxi.w*(1.-far*.6);
  rl+=vec3(.85,.72,.50)*exp(-length((p-vec2(131.,62.))/vec2(34.,40.)))*.9; rl+=vec3(.7,.5,.3)*(exp(-length((p-vec2(100.,240.))/60.))+exp(-length((p-vec2(595.,240.))/60.)))*.35*night;
  float inb=ss(.02,.10,beam);
  c+=rain(p,3.,.34,6.,16.,slant)*(rl*.30+vec3(.9,.95,.92)*inb*.42);
  // ---- 냥이
  vec4 k=cat(cp,inf); if(front) k=vec4(0.); float nearT=taxi.w*ss(.35,1.,taxi.z)*(1.-speed); float lit=spot*ss(84.,64.,abs(p.x-334.));
  if(k.a>.5){ float um=inf.g>.75?1.:0., hd=inf.g>.3&&inf.g<.75?1.:0., ey=inf.r>.75?1.:0., cb=inf.r>.3&&inf.r<.75?1.:0.; float yy=cp.y/136.;
    float eL=1.-catA(cp-vec2(1.,0.)), eR=1.-catA(cp+vec2(1.,0.)), eT=1.-catA(cp-vec2(0.,1.));
    vec3 l=amb*vec3(.98,.95,.92)*(um>.5?1.75:1.02);
    vec3 r=vec3(.10,.26,.30)*(eL*.6+eR)*night+vec3(.16,.09,.05)*eL*night;
    l+=vec3(.20,.42,.52)*nearT*(1.-lit)*(um>.5?1.1*(1.-yy*1.2):.35)*.8;
    if(um>.5) l+=lit*vec3(1.42,1.36,1.18)*mix(1.12,.60,ss(17.,38.,cp.y)); else l+=lit*(vec3(1.30,.92,.44)*mix(.95,.60,ss(40.,105.,cp.y))+vec3(.42,.42,.38)*ss(70.,128.,cp.y)+hd*vec3(-.04,.12,.34));
    r+=lit*(eT*(um>.5?.40:.06)+(eL+eR)*.10)*vec3(1.,.96,.82);
    // 고글의 초록 불이 얼굴과 옷깃에 번진다
    float gd=length((cp-vec2(46.,46.))/vec2(1.,1.1)); vec3 gg=vec3(.12,1.,.42)*exp(-gd*gd/110.)*.20*eye*(1.-ey)*(um>.5?.5:1.)*(1.-.6*lit);
    c=k.rgb*(l+gg*1.3)+r*.8;
    if(ey>.5){ c=mix(k.rgb*l*.5,pow(k.rgb,vec3(.72))*vec3(.62,1.18,.72),min(eye,1.)); gl+=vec3(.06,.95,.36)*eye*(1.55-.60*night); }
    if(cb>.5){ float pu=pow(max(0.,cos((cp.y*.016-t*.5)*6.2832)),18.); c=k.rgb*(.62+.25*lit)+vec3(.30,.55,.35)*pu; gl+=vec3(.05,.7,.26)*(.16+pu*.5); }
    if(um>.5) gl+=k.rgb*lit*.16; }
  // 우산 위에 튀는 물방울, 우산 끝에서 떨어지는 방울
  { vec2 q=cp; float a=catA(q), b=catA(q+vec2(0.,2.)); vec3 j; cat(q+vec2(0.,2.),j); if(!front&&a<.5&&b>.5&&j.g>.75){ float n=h2(vec2(floor(p.x),floor(t*14.))); if(n>.86) c+=mix(vec3(.16,.22,.24)*night,vec3(.75),spot*.9)*(.4+.4*n); }
    if(!front) for(int i=0;i<4;i++){ vec2 d=drop[i]; if(d.y<foot.y&&abs(fp.x-d.x)<.6&&p.y>d.y-2.&&p.y<d.y+1.) c+=mix(vec3(.18,.26,.28)*night,vec3(.9,.88,.75),spot*ss(95.,60.,abs(d.x-334.))); } }
  // ---- 앞쪽 빛기둥(냥이 앞에도 얇게)
  if(k.a>.5) c+=vec3(.86,.95,.92)*beam*.22;
  // ---- 택시
  if(taxi.w>.5){ vec2 q=(p-taxi.xy)/taxi.z+vec2(68.,40.); bool hide=far>.0&&oc==2&&taxi.z<.42;
    if(q.x>0.&&q.y>-2.&&q.x<136.&&q.y<96.&&!hide){ vec4 x=vec4(0.); if(q.y<72.&&q.y>0.) x=taxi.z==1.?texelFetch(Taxi,ivec2(q),2):textureLod(Taxi,q/vec2(136.,72.),clamp(2.-log2(taxi.z),0.,6.)-.35);
      // 파란 불꽃
      vec2 noz[4]=vec2[4](vec2(19.7,65.),vec2(61.4,69.5),vec2(88.7,60.),vec2(119.8,57.2)); for(int i=0;i<4;i++){ vec2 d=q-noz[i]; float len=(9.+3.*h1(floor(t*24.)+float(i)*7.)+speed*8.)*(i==2?.7:1.); float a=clamp(1.-(d.y+1.)/len,0.,1.), w=(i==2?2.2:4.0)*sqrt(a)*(.86+.14*sin(d.y*1.7-t*37.699)); if(d.y>-3.&&d.y<len&&abs(d.x)<w&&(x.a<.5||d.y>.5)){ float in1=a*a*(1.15-abs(d.x)/w); vec3 f=mix(vec3(.08,.36,.82),vec3(.80,1.,1.),clamp(in1*1.25,0.,1.)); c=mix(c,f,.25+.75*a); gl+=f*a*.75; x.a=0.; } }
      if(x.a>.5){ vec3 b=x.rgb; float mx=max(b.r,max(b.g,b.b)); float red=ss(.35,.55,b.r-b.g)*ss(.5,.75,b.r), lampy=ss(.72,.86,b.b)*ss(.02,.10,b.b-b.r), amber=ss(.35,.6,b.r-b.b)*ss(.45,.6,b.g);
        float up=ss(70.,20.,q.y); vec3 l=mix(vec3(.17,.24,.30),vec3(.42,.52,.58),up)*mix(.75,1.,night)+vec3(.10,.40,.52)*ss(44.,70.,q.y)*.9+spot*vec3(.20,.22,.20)*ss(40.,68.,q.y); vec3 s=b*l*1.12; s=mix(s,b*vec3(1.1),max(red,max(lampy,amber*.55)));
        s=mix(s,vec3(.10,.20,.23)+s*.6,far*.5); c=s; gl+=b*(red*.62+lampy*.65+amber*.05); }
      // 지붕 위의 hello world: 켜진 글자까지만 보이고 끝에 커서가 깜빡인다
      { vec2 b=q-vec2(17.,-1.); if(b.x>=0.&&b.x<112.&&b.y>=0.&&b.y<18.){ vec2 v=texelFetch(Sign,ivec2(b)+ivec2(0,18.*word),0).rg; float on=b.x<sign2.x?1.:0.; float cur=sign2.y>.5&&b.x>=sign2.x+(sign2.x<1.?2.:0.)&&b.x<sign2.x+(sign2.x<1.?11.:9.)&&b.y>=13.&&b.y<16.?1.:0.; float lt=max(v.r*on,cur);
        if(v.g*on>.5) c*=.30; if(lt>.5){ c=mix(word==1.?vec3(1.,.26,.18):vec3(.45,1.,.62),word==1.?vec3(1.,.62,.50):vec3(.86,1.,.90),ss(11.,4.,abs(b.y-9.))*.55)*mix(1.,.55,far); gl+=(word==1.?vec3(1.,.12,.06)*1.25:vec3(.10,.95,.42))*.62*(1.-far*.7); } } }
      // 배 밑의 등
      vec2 d=(p-vec2(taxi.x+8.,taxi.y+24.5)); if(spot>0.){ float a=ss(1.,.4,length(d/vec2(7.,2.3))); c=mix(c,vec3(1.,1.,.94),a*spot); gl+=vec3(1.,.98,.9)*a*spot*1.2; } } }
  // ---- 가까운 비
  float dry=(k.a>.5||(cp.x>27.&&cp.x<79.&&cp.y>37.&&cp.y<127.))?0.:1.;
  c+=rain(p,11.,.16,13.,21.,slant)*(rl*.42+vec3(.95,.98,.94)*inb*.85)*dry;
  c+=rain(p,29.,.045,30.,32.,slant)*(rl*.55+vec3(.9)*inb*.30)*(k.a>.5?.4:1.);
  // ---- 가게의 김
  { vec2 a=(p-vec2(136.,212.))/vec2(26.,44.), b=(p-vec2(566.,212.))/vec2(24.,42.); float n=vn(vec2(p.x*.09,p.y*.07+t*1.5),15.)*.6+vn(vec2(p.x*.2,p.y*.16+t*3.),30.)*.4; float s=(exp(-dot(a,a)*1.7)+exp(-dot(b,b)*1.7))*ss(.42,.85,n); c+=vec3(.36,.36,.38)*s*.55*night; }
  c*=1.-.26*pow(length((p-R*.5)/R)*1.25,2.6);
  o=vec4(clamp(c,0.,1.),1.); g=vec4(clamp(gl,0.,1.),1.);
}`;
// ---- 뒤쪽 액션: 비 오는 거리 위로 코드의 비가 쏟아지고(WORLD), 그 위에 동작 그림을 한 장씩 얹는다(SPRITE). 두 배 크기의 화면에 그린다
const WORLD = HEAD + `layout(location=0) out vec4 o; layout(location=1) out vec4 g; uniform sampler2D C,G,Stage,Code; uniform float zoom,green,fire,alarm,t; uniform vec2 shake,org,at,who,rain,sign; uniform ivec2 cell;
float h2(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
vec3 code(vec2 p){ vec3 k=max(texelFetch(Code,ivec2(mod(floor(p),R))+cell*ivec2(R),0).rgb-vec3(.030,.072,.078),0.); float v=pow(min(k.g*2.75,1.),.62); return mix(vec3(.05,.72,.34),vec3(.62,1.,.76),smoothstep(.62,1.,v))*v; }   // 받은 그림은 배경용이라 어두워서, 거리 위에서 읽히게 밝힌다
float inside(vec2 p){ float n=(h2(vec2(floor(p.x/12.),1.))-.5)*110.; return step(p.y,rain.x+n)*step(rain.y+n,p.y); }
void main(){ vec2 p=floor(org+(vec2(gl_FragCoord.x,2.*R.y-gl_FragCoord.y)*.5+shake)/zoom)+.5; vec2 e=vec2(p.x,abs(p.y)); ivec2 s=ivec2(clamp(vec2(e.x,R.y-e.y),vec2(0.),R-1.)), si=ivec2(clamp(e,vec2(0.),R-1.)); vec3 c=texelFetch(C,s,0).rgb, gl=texelFetch(G,s,0).rgb, al=texelFetch(Stage,si,0).rgb;
  // 코드의 비: 하늘과 건물 앞에서는 진하고 바닥에서는 젖은 길에 비친다. 냥이 둘레에서는 옅다
  vec2 d=(p-who)/vec2(58.,56.); float near=exp(-dot(d,d)); vec3 k=vec3(0.); if(p.y<312.) k=max(code(p),code(p+vec2(10.,-131.))*.52)*1.18*inside(p)*mix(1.,.6,smoothstep(150.,312.,p.y));
  vec2 m=vec2(p.x+floor((h2(vec2(floor(p.y),floor(t*12.)))-.5)*4.),312.-(p.y-312.)*2.2); if(p.y>=312.) k=code(m)*inside(m)*.30;
  vec2 sd2=(p-sign)/vec2(74.,24.); k*=(1.-.62*near)*(1.-.85*exp(-dot(sd2,sd2))); float wet=inside(p); c=mix(c,c*vec3(.70,.92,.82),wet*.8); c=1.-(1.-c)*(1.-min(k*.86,1.)); gl=gl*(1.-.3*wet)+max(k-.25,0.)*.42;
  // 터지는 빛이 건물과 길을 비춘다
  float fd=length((p-at)*vec2(1.,1.15)); vec3 gc=vec3(.45,1.,.66), fc=vec3(1.,.62,.28), rc=vec3(1.,.16,.10); float a=green*(exp(-fd/60.)*.9+exp(-fd/220.)*.5), f=fire*(exp(-fd/70.)*1.1+exp(-fd/260.)*.75);
  float sd=length((p-sign)*vec2(1.,1.2)); vec3 ag=mix(al,vec3(dot(al,vec3(.3,.5,.2))),.7), lit=al*gc*a*1.5+ag*(fc*f*2.4+rc*alarm*(exp(-sd/70.)*.8+exp(-sd/240.)*.30)); c=1.-(1.-min(c,1.))*(1.-min(lit,1.)); vec3 air=gc*a*.34+fc*f*.17; c=1.-(1.-c)*(1.-min(air,1.)); gl+=air*.5;
  o=vec4(clamp(c,0.,1.),1.); g=vec4(clamp(gl,0.,1.),1.); }`;
const SPRITE = [`#version 300 es
uniform vec4 at; uniform vec2 org,shake; uniform float flip,zoom; out vec2 d; const vec2 R=vec2(${W}.,${H}.);
void main(){ d=(vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.)*at.z; vec2 w=at.xy+d; if(flip>.5) w.y=682.-w.y; gl_Position=vec4(((w-org)*zoom-shake)/R*vec2(2.,-2.)+vec2(-1.,1.),0,1); }`, HEAD + `
layout(location=0) out vec4 o; layout(location=1) out vec4 g; in vec2 d; uniform sampler2D S; uniform ivec2 off; uniform vec4 at,line; uniform vec2 size,piv; uniform float flip,ghost,hot,glow,lit,rim,t,hf,rot,scale,cut,burn,slide,zoom,bot,warm;
float h1(float n){ return fract(sin(n*127.1)*43758.5453); }
vec4 px(vec2 p){ return p.x<0.||p.y<0.||p.x>=size.x||p.y>=size.y?vec4(0.):texelFetch(S,ivec2(p)+off,0); }
vec4 get(vec2 q){ q/=scale; for(float i=0.;i<rot;i++) q=vec2(-q.y,q.x); if(hf>.5) q.x=-q.x; q=floor(q+piv); vec4 c=px(q); if(rim>0.&&c.a<.5){ if(px(q+vec2(1,0)).a+px(q-vec2(1,0)).a+px(q+vec2(0,1)).a+px(q-vec2(0,1)).a>.5) return vec4(.22,1.,.52,rim*.85); } return c; }
void main(){ vec2 q=d; if(flip>.5) q.x+=floor((h1(floor(q.y)+floor(t*12.)*7.)-.5)*4.); float hotline=0.;
  // 벤 자리: 선의 위쪽은 선을 따라 미끄러지고, 자른 곳은 주황색으로 탄다
  if(cut>.5){ vec2 n=vec2(-line.w,line.z), P=at.xy+q; if(n.y>0.) n=-n; vec2 mv=floor(line.zw*slide+n*slide*.32+.5); float su=dot(P-mv-line.xy,n), sl=dot(P-line.xy,n), u, ds; if(su>0.){ q-=mv; ds=su; u=dot(P-mv-line.xy,line.zw); } else { if(sl>0.) discard; ds=-sl; u=dot(P-line.xy,line.zw); } hotline=step(u,mix(-170.,230.,burn))*(exp(-ds*ds/5.)+.55*exp(-ds/7.))*(.85+.3*h1(floor(u/3.)+floor(t*24.)*3.)); }
  float e=.25*fwidth(d.x); vec4 c=vec4(0.); for(int i=0;i<4;i++){ vec4 k=get(q+vec2(float(i&1)*2.-1.,float(i>>1)*2.-1.)*e); c+=vec4(k.rgb*k.a,k.a)*.25; } if(c.a<.02) discard; float a=c.a; c.rgb/=a; if(warm>.5) c.rgb=c.grb;
  if(ghost>0.){ float l=dot(c.rgb,vec3(.3,.6,.1)); c.rgb=vec3(.12,1.,.50)*(.30+l); a*=ghost; }
  vec3 gl=c.rgb*glow; if(glow==0.) gl=c.rgb*step(.62,c.g)*step(c.r,c.g*.80)*.7*lit; if(bot>.5) gl=c.rgb*step(.62,c.r)*step(c.b,c.r*.55)*.75;   // 초록 불과 로봇의 붉은 눈만 번진다
  c.rgb*=lit; if(bot>.5) c.rgb*=mix(vec3(.74,.86,.95),vec3(1.),step(c.b,c.r*.6)); c.rgb=1.-(1.-c.rgb)*(1.-vec3(1.,.42,.10)*hot*(.35+1.6*dot(c.rgb,vec3(.33)))); gl+=vec3(1.,.36,.08)*hot*.35; float hl=min(hotline,1.); c.rgb=mix(c.rgb,mix(vec3(1.,.36,.05),vec3(1.,.95,.70),smoothstep(.45,1.,hl)),hl); gl+=vec3(1.,.42,.08)*hl;
  if(flip>.5){ a*=.38*max(0.,1.-(341.-at.y-d.y)/120.); gl*=.4; } o=vec4(c.rgb*a,a); g=vec4(clamp(gl,0.,1.)*a,a); }`];
// 노란 빛줄기: 냥이가 지나온 길
const TRAIL = [`#version 300 es
layout(location=0) in vec3 v; uniform vec2 org,shake; uniform float zoom; out float k; const vec2 R=vec2(${W}.,${H}.); void main(){ k=v.z; gl_Position=vec4(((v.xy-org)*zoom-shake)/R*vec2(2.,-2.)+vec2(-1.,1.),0,1); }`, `#version 300 es
precision highp float; layout(location=0) out vec4 o; layout(location=1) out vec4 g; in float k; void main(){ float a=clamp(k,0.,1.); vec3 c=mix(vec3(1.,.56,.08),vec3(1.,.90,.48),a); o=vec4(c*a*.9,a*.8); g=vec4(vec3(1.,.62,.12)*a*.7,a*.6); }`];
// 잔불꽃: 거리의 도트 한 점과 같은 크기의 점
const DOTS = [`#version 300 es
layout(location=0) in vec3 v; uniform vec2 org,shake; uniform float zoom; out float k; const vec2 R=vec2(${W}.,${H}.); void main(){ k=v.z; gl_PointSize=2.*zoom; gl_Position=vec4(((v.xy-org)*zoom-shake)/R*vec2(2.,-2.)+vec2(-1.,1.),0,1); }`, `#version 300 es
precision highp float; layout(location=0) out vec4 o; layout(location=1) out vec4 g; in float k; void main(){ vec3 c=k>.72?mix(vec3(1.,.78,.32),vec3(1.,.97,.82),(k-.72)/.28):k>.35?mix(vec3(1.,.40,.06),vec3(1.,.78,.32),(k-.35)/.37):mix(vec3(.55,.10,.03),vec3(1.,.40,.06),k/.35); o=vec4(c,1.); g=vec4(vec3(1.,.42,.10)*(.25+.75*k),1.); }`];
const BLUR = HEAD + `out vec4 o; uniform sampler2D S; uniform vec2 d;
void main(){ vec2 u=gl_FragCoord.xy/(R*.5); vec3 c=vec3(0.); float w=0.; for(int i=-12;i<=12;i++){ float k=exp(-float(i*i)/52.)+.10; c+=texture(S,u+d*float(i)/(R*.5)).rgb*k; w+=k; } o=vec4(c/w,1.); }`;
const SHOW = HEAD + `out vec4 o; uniform sampler2D C,B; uniform vec2 V,N;
void main(){ vec2 u=gl_FragCoord.xy/V*N, s=V/N, i=floor(u), f=u-i; vec2 q=i+.5+clamp((f-.5)*s+0.,-.5,.5)*0.; vec2 e=clamp(f*s,0.,.5)+clamp((f-1.)*s+.5,0.,.5); q=i+e; q=clamp(q,vec2(.5),N-.5);
  vec3 c=texture(C,q/N).rgb, b=texture(B,(i+.5)/N).rgb; c=1.-(1.-c)*(1.-min(b*1.15,1.)); c=pow(c,vec3(.97)); o=vec4(c,1.); }`;
export async function createRenderer(canvas, art) {
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, preserveDrawingBuffer: true }); if (!gl) throw new Error('WebGL2 없음');
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
  const prog = (fs, vs = VS) => { const p = gl.createProgram(); for (const [k, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const h = gl.createShader(k); gl.shaderSource(h, s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(h)); gl.attachShader(p, h); } gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p)); const c = {}; return { p, u: (n) => (n in c ? c[n] : c[n] = gl.getUniformLocation(p, n)) }; };
  const load = (src) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error('그림을 읽지 못함')); i.src = src; });
  const names = ['stage', 'mask', 'glow', 'cat', 'info', 'taxi', 'people', 'sign'], img = await Promise.all([...names, 'taxi1'].map((n) => load(art[n])));
  const tx = (min, mag) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, min); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, mag); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); return t; };
  const texs = names.map((n, i) => { const taxi = n === 'taxi', t = tx(taxi ? gl.LINEAR_MIPMAP_LINEAR : gl.NEAREST, taxi ? gl.LINEAR : gl.NEAREST); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, img[i]); if (taxi) { gl.generateMipmap(gl.TEXTURE_2D); gl.texSubImage2D(gl.TEXTURE_2D, 2, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, img[8]); } return t; });
  // 동작 그림
  const clips = {}; await Promise.all(Object.keys(CLIPS).map(async (n) => { const i = await load(art['c-' + n]); clips[n] = tx(gl.NEAREST, gl.NEAREST); gl.bindTexture(gl.TEXTURE_2D, clips[n]); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, i); }));
  const target = (w, h, f, n = 1) => { const t = [], b = gl.createFramebuffer(); for (let i = 0; i < n; i++) { t[i] = tx(f, f); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); gl.bindFramebuffer(gl.FRAMEBUFFER, b); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + i, gl.TEXTURE_2D, t[i], 0); } gl.drawBuffers(t.map((_, i) => gl.COLOR_ATTACHMENT0 + i)); return { b, t, w, h }; };
  const A = target(W, H, gl.LINEAR, 2), A2 = target(W * 2, H * 2, gl.LINEAR, 2), pw = prog(WORLD), pq = prog(SPRITE[1], SPRITE[0]), pt = prog(TRAIL[1], TRAIL[0]), pd = prog(DOTS[1], DOTS[0]), B1 = target(W / 2, H / 2, gl.LINEAR), B2 = target(W / 2, H / 2, gl.LINEAR), ps = prog(SCENE), pb = prog(BLUR), pv = prog(SHOW); const strip = gl.createVertexArray(), sb = gl.createBuffer(); gl.bindVertexArray(strip); gl.bindBuffer(gl.ARRAY_BUFFER, sb); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0); const none = gl.createVertexArray(); gl.bindVertexArray(none);
  const bind = (p, list) => list.forEach(([n, t], i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(p.u(n), i); });
  const go = (f, w, h) => { gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.viewport(0, 0, w, h); gl.drawArrays(gl.TRIANGLES, 0, 3); };
  // 액션이 있는 때에만: 거리 그림(A) 위에 코드의 비와 빛을 얹고(A2) 그림들을 겹 순서대로 그린다
  const ribbon = (T) => { const o = [], n = T.length / 3; for (let i = 0; i < n; i++) { const j = Math.min(i, n - 2) * 3, dx = T[j + 3] - T[j], dy = T[j + 4] - T[j + 1], l = Math.hypot(dx, dy) || 1, w = T[i * 3 + 2], k = Math.min(1, w / 5.5); for (const s of [1, -1]) o.push(T[i * 3] - dy / l * w * s, T[i * 3 + 1] + dx / l * w * s, k); } return new Float32Array(o); };
  const act = (S) => { const a = S.act, c = CLIPS.code_rain; gl.useProgram(pw.p); bind(pw, [['C', A.t[0]], ['G', A.t[1]], ['Stage', texs[0]], ['Code', clips.code_rain]]); gl.uniform2i(pw.u('cell'), a.frame % c.n, Math.floor(a.frame / c.n)); gl.uniform2f(pw.u('sign'), S.taxi[0], S.taxi[1] - 34);
    for (const n of ['shake', 'org', 'at', 'cat', 'rain']) gl.uniform2f(pw.u(n === 'cat' ? 'who' : n), ...a[n]); for (const n of ['zoom', 'green', 'fire', 'alarm', 't']) gl.uniform1f(pw.u(n), a[n]); go(A2.b, W * 2, H * 2); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    const cam = (p) => { gl.useProgram(p.p); gl.uniform1f(p.u('zoom'), a.zoom); gl.uniform2f(p.u('org'), ...a.org); gl.uniform2f(p.u('shake'), ...a.shake); };
    const one = (l, flip) => { const c = CLIPS[l.clip], z = l.scale || 1, py = l.body ? c.ay - 60 : c.ay; bind(pq, [['S', clips[l.clip]]]); gl.uniform2i(pq.u('off'), l.frame % c.n * c.w, Math.floor(l.frame / c.n) * c.h); gl.uniform4f(pq.u('at'), z === 1 ? Math.round(l.x) : l.x, z === 1 ? Math.round(l.y) : l.y, Math.max(c.w, c.h) * z * 1.05, 0); gl.uniform2f(pq.u('size'), c.w, c.h); gl.uniform2f(pq.u('piv'), c.ax, py); gl.uniform4f(pq.u('line'), ...CUTLINE); gl.uniform1f(pq.u('scale'), z);
      for (const [n, v] of [['flip', flip], ['glow', l.add ? .55 : 0], ['lit', l.lit ?? (l.bot ? 1.08 : 1)]]) gl.uniform1f(pq.u(n), v); for (const n of ['ghost', 'hot', 'rim', 'hf', 'rot', 'cut', 'burn', 'slide', 'bot', 'warm']) gl.uniform1f(pq.u(n), l[n] || 0); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); };
    cam(pq); gl.uniform1f(pq.u('t'), a.t); for (const l of a.sprites) if (l.mirror) one(l, 1);
    let lit = !a.trail.length; for (const l of a.sprites) { if (!lit && l.body) { lit = true; const v = ribbon(a.trail); cam(pt); gl.bindVertexArray(strip); gl.bindBuffer(gl.ARRAY_BUFFER, sb); gl.bufferData(gl.ARRAY_BUFFER, v, gl.DYNAMIC_DRAW); gl.drawArrays(gl.TRIANGLE_STRIP, 0, v.length / 3); gl.bindVertexArray(none); cam(pq); } one(l, 0); } if (a.dots.length) { cam(pd); gl.bindVertexArray(strip); gl.bindBuffer(gl.ARRAY_BUFFER, sb); gl.bufferData(gl.ARRAY_BUFFER, a.dots, gl.DYNAMIC_DRAW); gl.drawArrays(gl.POINTS, 0, a.dots.length / 3); gl.bindVertexArray(none); } gl.disable(gl.BLEND); return A2; };
  return { canvas, draw(time, slow = 0) {   // slow: 깃허브용. 싸우는 동안 거리와 코드의 비만 1초에 몇 번 움직이게 해서 그림의 크기를 줄인다
    const b = slow && time >= AT.err && time < AT.back ? Math.max(Math.floor(time * slow + 1e-4) / slow, ...[AT.err, AT.drop, AT.morph + .02, 4.3, AT.strike, AT.hit, AT.boom - .2, AT.boom - .08, AT.boom, AT.ok].filter((e) => e <= time)) : time, S = frame(b); if (b !== time) { const a = action(time); for (const n of ['rain', 'frame', 'green', 'fire', 'alarm', 'at', 'cat']) a[n] = S.act[n]; S.act = a; if (time >= AT.swap) S.foot = frame(time).foot; }
     gl.useProgram(ps.p); bind(ps, ['Stage', 'Mask', 'Glow', 'Cat', 'Info', 'Taxi', 'People', 'Sign'].map((n, i) => [n, texs[i]]));
    for (const n of ['t', 't12', 'spot', 'ahead', 'aheadX', 'aheadS', 'night', 'eye', 'far', 'speed', 'finger']) gl.uniform1f(ps.u(n), S[n]);
    gl.uniform4fv(ps.u('taxi'), S.taxi); gl.uniform2fv(ps.u('sign2'), S.sign); gl.uniform1f(ps.u('word'), S.word); gl.uniform2fv(ps.u('foot'), S.foot); gl.uniform2i(ps.u('pose'), ...S.pose); gl.uniform2fv(ps.u('drop'), S.drop.flat()); gl.uniform4fv(ps.u('walk'), S.walk.flat()); go(A.b, W, H); const O = S.act ? act(S) : A;
    gl.useProgram(pb.p); bind(pb, [['S', O.t[1]]]); gl.uniform2f(pb.u('d'), 1, 0); go(B1.b, W / 2, H / 2); bind(pb, [['S', B1.t[0]]]); gl.uniform2f(pb.u('d'), 0, 1); go(B2.b, W / 2, H / 2);
    gl.useProgram(pv.p); bind(pv, [['C', O.t[0]], ['B', B2.t[0]]]); gl.uniform2f(pv.u('V'), canvas.width, canvas.height); gl.uniform2f(pv.u('N'), O.w, O.h); go(null, canvas.width, canvas.height);
  } };
}
