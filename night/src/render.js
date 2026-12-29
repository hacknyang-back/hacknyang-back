// 그림(재료)은 moon이 제미나이로 뽑은 것이고, 어둠과 빛, 비와 반사는 모두 여기서 계산한다
import { W, H, T, WALK, frame } from './scene.js';
const VS = `#version 300 es
void main(){ vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2); gl_Position=vec4(p*2.-1.,0,1); }`;
const HEAD = `#version 300 es
precision highp float; precision highp int; const vec2 R=vec2(${W}.,${H}.); const float T=${T}.;
`;
const SCENE = HEAD + `
layout(location=0) out vec4 o; layout(location=1) out vec4 g;
uniform sampler2D Stage,Mask,Glow,Cat,Info,Taxi,People,Sign;
uniform float t,t12,spot,ahead,aheadX,aheadS,night,eye,far,speed,finger; uniform vec4 taxi; uniform vec2 foot; uniform ivec2 pose; uniform vec4 walk[${WALK.length}]; uniform vec2 sign2; uniform vec2 drop[4];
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
  float fl=1.; if(id==2) fl=(t>1.9&&t<2.0)||(t>2.1&&t<2.16)||(t>8.65&&t<8.72)?.25:1.; if(id==5) fl=.42*(fract(t*1.8+.2)<.12||fract(t*.5)<.1?.3:1.); if(id==4) fl=.86; if(id==3) fl=.94+.06*sin(t/T*6.2832*10.);
  vec3 sg=nl*fl*mix(1.,night,.6); if(floorp) sg*=0.; c=max(c,sg*.96); gl+=sg*(id==1?.55:id==5?.35:.62); gl+=al*em*(floorp?.10:.30)*night*(1.-fog*.8);
  // ---- 택시의 빛이 벽과 바닥을 훑는다
  float Z=1./max(taxi.z,.1), hue=1.; vec3 Lp=vec3((taxi.x-325.)*Z/70.,(270.-(taxi.y+26.*taxi.z))*Z/70.,Z);
  if(taxi.w>.5){ vec3 d=Lp-P; float D2=dot(d,d); float nd=max(dot(N,d)/sqrt(D2),0.); float I=nd/(1.+D2*.16)*(1.-fog)*(floorp?.42:2.0)*(1.-.45*ss(.3,.7,speed))*(1.-ss(.72,.97,speed));
    c+=al*vec3(.42,.86,1.10)*I*(1.+speed*1.2); vec3 hd=normalize(vec3(-.8,-.25,-.55)); float hb=pow(max(dot(normalize(P-Lp),hd),0.),5.)*(1.-fog)*(1.-ss(.6,.95,speed)); c+=al*vec3(1.,1.02,1.05)*hb*1.1/(1.+D2*.05)*(floorp?.5:1.4)*max(dot(N,-hd),.15)*2.;
    c+=vec3(.30,.62,.75)*fog*.22*exp(-length((p-taxi.xy)/vec2(70.,46.)/max(taxi.z,.25))*1.7); }
  // ---- 젖은 바닥: 다가오는 빛이 길게 늘어진다
  float hl=ss(.16,.55,lum), wob=vn(vec2(p.x*.10,p.y*.55-t*2.),20.);
  if(floorp&&ahead>0.){ float dx=(p.x-aheadX+ (wob-.5)*16.)/(10.+46.*aheadS+ (p.y-270.)*.18), f=exp(-dx*dx*1.6)*ss(270.,288.,p.y)*(1.-.35*ss(330.,378.,p.y)); float line=ss(.42,.75,vn(vec2(p.x*.05+7.,p.y*.8-floor(t12*4.)),40.));
    vec3 k=vec3(.50,.80,.90)*(.06+hl*.85+line*.16)*f*ahead*(1.-.62*spot); c+=k*.55; gl+=k*.10; float r=exp(-pow((p.x-aheadX-2.)/(5.+9.*aheadS),2.))*f; c+=vec3(.16,1.,.46)*r*(hl*.8+line*.3)*ahead*.45*(1.-.5*spot)*(.15+.85*min(sign2.x/99.,1.)); }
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
      { vec2 b=q-vec2(17.,-1.); if(b.x>=0.&&b.x<112.&&b.y>=0.&&b.y<18.){ vec2 v=texelFetch(Sign,ivec2(b),0).rg; float on=b.x<sign2.x?1.:0.; float cur=sign2.y>.5&&b.x>=sign2.x+(sign2.x<1.?2.:0.)&&b.x<sign2.x+(sign2.x<1.?11.:9.)&&b.y>=13.&&b.y<16.?1.:0.; float lt=max(v.r*on,cur);
        if(v.g*on>.5) c*=.30; if(lt>.5){ c=mix(vec3(.45,1.,.62),vec3(.86,1.,.90),ss(11.,4.,abs(b.y-9.))*.55)*mix(1.,.55,far); gl+=vec3(.10,.95,.42)*.62*(1.-far*.7); } } }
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
const BLUR = HEAD + `out vec4 o; uniform sampler2D S; uniform vec2 d;
void main(){ vec2 u=gl_FragCoord.xy/(R*.5); vec3 c=vec3(0.); float w=0.; for(int i=-12;i<=12;i++){ float k=exp(-float(i*i)/52.)+.10; c+=texture(S,u+d*float(i)/(R*.5)).rgb*k; w+=k; } o=vec4(c/w,1.); }`;
const SHOW = HEAD + `out vec4 o; uniform sampler2D C,B; uniform vec2 V;
void main(){ vec2 u=gl_FragCoord.xy/V*R, s=V/R, i=floor(u), f=u-i; vec2 q=i+.5+clamp((f-.5)*s+0.,-.5,.5)*0.; vec2 e=clamp(f*s,0.,.5)+clamp((f-1.)*s+.5,0.,.5); q=i+e; q=clamp(q,vec2(.5),R-.5);
  vec3 c=texture(C,q/R).rgb, b=texelFetch(B,ivec2(i*.5),0).rgb; b=texture(B,(i+.5)/R).rgb; c=1.-(1.-c)*(1.-min(b*1.15,1.)); c=pow(c,vec3(.97)); o=vec4(c,1.); }`;
export async function createRenderer(canvas, art) {
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, preserveDrawingBuffer: true }); if (!gl) throw new Error('WebGL2 없음');
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
  const prog = (fs) => { const p = gl.createProgram(); for (const [k, s] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, fs]]) { const h = gl.createShader(k); gl.shaderSource(h, s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(h)); gl.attachShader(p, h); } gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p)); const c = {}; return { p, u: (n) => (n in c ? c[n] : c[n] = gl.getUniformLocation(p, n)) }; };
  const load = (src) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error('그림을 읽지 못함')); i.src = src; });
  const names = ['stage', 'mask', 'glow', 'cat', 'info', 'taxi', 'people', 'sign'], img = await Promise.all([...names, 'taxi1'].map((n) => load(art[n])));
  const tx = (min, mag) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, min); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, mag); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); return t; };
  const texs = names.map((n, i) => { const taxi = n === 'taxi', t = tx(taxi ? gl.LINEAR_MIPMAP_LINEAR : gl.NEAREST, taxi ? gl.LINEAR : gl.NEAREST); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, img[i]); if (taxi) { gl.generateMipmap(gl.TEXTURE_2D); gl.texSubImage2D(gl.TEXTURE_2D, 2, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, img[8]); } return t; });
  const target = (w, h, f, n = 1) => { const t = [], b = gl.createFramebuffer(); for (let i = 0; i < n; i++) { t[i] = tx(f, f); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); gl.bindFramebuffer(gl.FRAMEBUFFER, b); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + i, gl.TEXTURE_2D, t[i], 0); } gl.drawBuffers(t.map((_, i) => gl.COLOR_ATTACHMENT0 + i)); return { b, t, w, h }; };
  const A = target(W, H, gl.LINEAR, 2), B1 = target(W / 2, H / 2, gl.LINEAR), B2 = target(W / 2, H / 2, gl.LINEAR), ps = prog(SCENE), pb = prog(BLUR), pv = prog(SHOW); gl.bindVertexArray(gl.createVertexArray());
  const bind = (p, list) => list.forEach(([n, t], i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(p.u(n), i); });
  const go = (f, w, h) => { gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.viewport(0, 0, w, h); gl.drawArrays(gl.TRIANGLES, 0, 3); };
  return { canvas, draw(time) {
    const S = frame(time); gl.useProgram(ps.p); bind(ps, ['Stage', 'Mask', 'Glow', 'Cat', 'Info', 'Taxi', 'People', 'Sign'].map((n, i) => [n, texs[i]]));
    for (const n of ['t', 't12', 'spot', 'ahead', 'aheadX', 'aheadS', 'night', 'eye', 'far', 'speed', 'finger']) gl.uniform1f(ps.u(n), S[n]);
    gl.uniform4fv(ps.u('taxi'), S.taxi); gl.uniform2fv(ps.u('sign2'), S.sign); gl.uniform2fv(ps.u('foot'), S.foot); gl.uniform2i(ps.u('pose'), ...S.pose); gl.uniform2fv(ps.u('drop'), S.drop.flat()); gl.uniform4fv(ps.u('walk'), S.walk.flat()); go(A.b, W, H);
    gl.useProgram(pb.p); bind(pb, [['S', A.t[1]]]); gl.uniform2f(pb.u('d'), 1, 0); go(B1.b, W / 2, H / 2); bind(pb, [['S', B1.t[0]]]); gl.uniform2f(pb.u('d'), 0, 1); go(B2.b, W / 2, H / 2);
    gl.useProgram(pv.p); bind(pv, [['C', A.t[0]], ['B', B2.t[0]]]); gl.uniform2f(pv.u('V'), canvas.width, canvas.height); go(null, canvas.width, canvas.height);
  } };
}
