// Mesin air OrgaFlow. Satu konteks WebGL dipakai bersama oleh semua permukaan:
// tiap frame digambar di kanvas tersembunyi lalu disalin ke kanvas masing-masing.
// Dengan begitu jumlah permukaan tidak dibatasi batas konteks WebGL browser.

export type Rgb = readonly [number, number, number];

const hex = (h: string): Rgb => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255) as unknown as Rgb;

export const AIR = {
  tinta: hex("#24384A"),
  teal: hex("#0F8B8D"),
  /** Teal yang cukup gelap untuk teks putih kecil di atasnya. */
  tealTeks: hex("#0C7779"),
  mint: hex("#7FD0C9"),
  batu: hex("#3E5F78"),
  dalam: hex("#0A5F66"),
  malam: hex("#1F2D3B"),
  muda: hex("#A9E0DA"),
  pucat: hex("#D9F1EF"),
  kuning: hex("#E0A23B"),
  kuningTua: hex("#A86F14"),
  tengah: hex("#58B8B5"),
} as const;

// Titik kendali aliran tersebar merata sepanjang arah alir.
export const KNOTS = 8;
const MAX_STREAMS = 6;
const MAX_RIPPLES = 8;
const MAX_RUNS = 6;

export type Stream = {
  /** Posisi tengah aliran di 8 titik, 0..1 dari sisi lintang. */
  y: readonly number[];
  /** Tebal penuh di 8 titik: di bawah 1 = bagian dari sisi lintang, selain itu piksel. */
  w: readonly number[];
  color: Rgb;
  /** Mulai dari posisi ini (0..1) air digambar pucat: belum terjadi. */
  clear?: number;
};

export type Scene =
  | {
      kind: "streams";
      streams: readonly Stream[];
      vertical?: boolean;
      amp?: number;
      goo?: number;
    }
  | {
      /** Sungai zig-zag: masuk dari kanan, berbelok kiri dan kanan bergantian, lalu keluar layar. Semua dalam piksel. */
      kind: "snake";
      /** Garis tengah air di sisi kiri dan kanan. */
      x0: number;
      x1: number;
      /** Tinggi tiap lintasan mendatar, dari atas ke bawah (paling banyak 6). */
      ys: readonly number[];
      /** Jari-jari belokan. */
      r: number;
      width: number;
    }
  | {
      kind: "pool";
      cx: number;
      cy: number;
      /** Jari-jari sebagai bagian dari lebar (rx) dan tinggi (ry). Samakan `round` untuk lingkaran. */
      rx: number;
      ry: number;
      round?: boolean;
      bands: readonly [number, number, number];
      colors: readonly [Rgb, Rgb, Rgb, Rgb];
      soft?: number;
      /** Tebal air yang mengucur dari atas (piksel). */
      pour?: number;
      wave?: number;
      /** Genangan bebas alih-alih elips: lekuk dua sisi, lekuk tiga sisi, arah lekuk, dan kekotakan (2 = bulat). */
      shape?: readonly [number, number, number, number];
      /** Pusaran: batas warna dan riak melengkung menjadi spiral yang berputar. 0 = kolam biasa. */
      swirl?: number;
    }
  | {
      /** Permukaan laut dari samping: empat lapis ombak yang naik dari bawah mengikuti `progress`. */
      kind: "ombak";
      /** Tinggi muka air tiap lapis dari belakang ke depan (0 = atas, 1 = bawah). */
      level: readonly [number, number, number, number];
      /** Pengganti `level` di layar sempit (di bawah 768px). */
      sempit?: readonly [number, number, number, number];
    }
  | { kind: "vessel"; up?: boolean; radius: number; inset?: number; a: Rgb; b: Rgb };

/** Nilai yang boleh diubah tiap frame (misalnya oleh ScrollTrigger). */
export type Live = {
  /** 0..1: panjang aliran yang sudah datang, isi ular, isi bejana, atau besar kolam. */
  progress: number;
  /** Pengali kecepatan arus. */
  speed: number;
  /** Geser lintang tiap aliran (piksel), untuk paralaks. */
  shift: number[];
  /** Pita kolam yang disorot (0..3), -1 tanpa sorotan. */
  band: number;
  /** Pengali tebal tiap aliran: aliran yang dipilih bisa menggembung. */
  swell: number[];
  /** Batas air untuk semua aliran (0..1), menggantikan `clear` di adegan. -1 = ikut adegan. */
  wet: number;
};

export const live = (v: Partial<Live> = {}): Live => ({ progress: 1, speed: 1, shift: [], band: -1, swell: [], wet: -1, ...v });

/** Kemiringan tiap titik kendali. Nol di puncak dan lembah supaya aliran tidak meliuk lewat titiknya. */
function slopes(y: readonly number[]) {
  return y.map((_, j) => {
    const a = j > 0 ? y[j] - y[j - 1] : 0;
    const b = j < y.length - 1 ? y[j + 1] - y[j] : 0;
    return a * b <= 0 ? 0 : (2 * a * b) / (a + b);
  });
}

/** Tengah aliran pada posisi u (0..1), dalam satuan yang sama dengan `y`. */
export function streamAt(y: readonly number[], u: number) {
  const f = Math.min(Math.max(u, 0), 1) * (KNOTS - 1);
  const i = Math.min(Math.floor(f), KNOTS - 2);
  const m = slopes(y);
  const t = f - i;
  const s = t * t * (3 - 2 * t);
  return y[i] * (1 - s) + y[i + 1] * s + t * (1 - t) * ((1 - t) * m[i] - t * m[i + 1]);
}

const VERT = `attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}`;

const COMMON = `
precision highp float;
uniform vec2 uRes; uniform float uPx; uniform float uBot; uniform float uT; uniform float uFlow; uniform float uProg;
uniform vec3 uPale; uniform float uTurn; uniform float uShadow; uniform vec4 uRip[${MAX_RIPPLES}]; uniform vec3 uPtr;
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);
 return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y)*2.-1.;}
float rip(vec2 p){float h=0.;for(int i=0;i<${MAX_RIPPLES};i++){vec4 r=uRip[i];if(r.w<=0.)continue;
 float d=distance(p,r.xy),age=r.z;float f=age*130.;
 h+=r.w*sin((d-f)*.19)*exp(-abs(d-f)*.035)*exp(-age*1.7);}return h;}
struct F{float d;vec2 uv;vec3 col;float clr;};
`;

// Tiap adegan menyediakan `F field(vec2 p)`, `BEAD`, dan `float extra(vec2 p,F f)`. Ombak punya `main` sendiri.
const SCENES: Record<Scene["kind"], string> = {
  streams: `
#define N ${MAX_STREAMS}
#define K ${KNOTS}
uniform float uY[N*K]; uniform float uM[N*K]; uniform float uW[N*K]; uniform vec3 uC[N]; uniform float uClr[N]; uniform float uHead[N];
uniform float uCount; uniform float uVert; uniform float uAmp; uniform float uGoo;
float BEAD(){return 20.;}
F field(vec2 q){
 vec2 p=uVert>.5?q.yx:q; float L=uVert>.5?uRes.y:uRes.x;
 float u=clamp(p.x/L,0.,1.)*float(K-1); float sum=0.; vec3 c=vec3(0.); float cw=0.; float cl=0.; vec2 uv=vec2(0.);
 float bulge=7.*uPtr.z*exp(-pow((p.x-(uVert>.5?uPtr.y:uPtr.x))/90.,2.));
 for(int i=0;i<N;i++){ if(float(i)>=uCount)break;
  float y=0.,w=0.,s=0.;
  for(int j=0;j<K-1;j++){float t=u-float(j); if(t>=0.&&(t<1.||(j==K-2&&t<=1.))){
    float y0=uY[i*K+j],y1=uY[i*K+j+1],w0=uW[i*K+j],w1=uW[i*K+j+1]; float m=t*t*(3.-2.*t),m0=uM[i*K+j],m1=uM[i*K+j+1];
    y=mix(y0,y1,m)+t*(1.-t)*((1.-t)*m0-t*m1); w=mix(w0,w1,m);
    s=((y1-y0)*6.*t*(1.-t)+m0*(1.-t)*(1.-3.*t)+m1*t*(3.*t-2.))*float(K-1)/L;}}
  float fi=float(i);
  y+=uAmp*(sin(p.x/210.-uFlow*.9+fi*2.1)*.6+sin(p.x/97.-uFlow*1.3+fi)*.3);
  w=w*.5*(1.+.07*sin(p.x/150.-uFlow*1.1+fi*1.7))+bulge*exp(-pow((p.y-(uVert>.5?uPtr.x:uPtr.y))/70.,2.));
  float d=(w-abs(p.y-y))/sqrt(1.+s*s);
  float over=p.x-(uHead[i]-w); if(over>0.) d=w-length(vec2(over,p.y-y));
  float e=exp(clamp(d/uGoo,-30.,30.)); sum+=e; float k=e*e; c+=uC[i]*k; cw+=k;
  cl+=k*smoothstep(-16.,16.,p.x-uClr[i]+vn(vec2(p.y/14.,uFlow*.35+fi*9.))*9.); uv+=k*vec2(p.x,p.y-y);
 }
 F f; f.d=uGoo*log(max(sum,1e-12)); cw=max(cw,1e-20); f.col=c/cw; f.clr=cl/cw; f.uv=uv/cw; return f;}
float extra(vec2 p,F f){return 0.;}
`,
  snake: `
uniform vec4 uS; uniform float uYs[${MAX_RUNS}]; uniform float uWd;
float BEAD(){return min(26.,uWd*.46);}
F field(vec2 p){
 float r=uS.z,hp=1.5708*r; int last=int(uS.w)-1; float s0=0.,best=1e9,bs=0.,lat=0.,total=0.;
 for(int i=0;i<${MAX_RUNS};i++){ if(i>last)break;
  bool left=mod(float(i),2.)<.5; float sd=left?-1.:1.; float y=uYs[i];
  float a=i==0?uRes.x+120.:(left?uS.y-r:uS.x+r); float b=i==last?(left?-120.:uRes.x+120.):(left?uS.x+r:uS.y-r); float len=abs(b-a);
  float t=clamp((p.x-a)*sd,0.,len); vec2 o=p-vec2(a+sd*t,y); float d=length(o); if(d<best){best=d;bs=s0+t;lat=left?-o.y:o.y;}
  s0+=len;
  if(i<last){ float y2=uYs[i+1],V=y2-y-2.*r; vec2 v=p-vec2(b,y+r);
   if(v.x*sd>0.){
    if(v.y<0.){ float l=length(v); if(abs(l-r)<best){best=abs(l-r);bs=s0+atan(v.x*sd,-v.y)*r;lat=(r-l)*sd;} }
    else if(v.y<=V){ float x=v.x-sd*r; if(abs(x)<best){best=abs(x);bs=s0+hp+v.y;lat=-x;} }
    else { v.y-=V; float l=length(v); if(abs(l-r)<best){best=abs(l-r);bs=s0+hp+V+atan(v.y,v.x*sd)*r;lat=(r-l)*sd;} } }
   s0+=2.*hp+V; } }
 float P=uProg*s0;
 float w=uWd*.5*(1.+.08*sin(bs/150.-uFlow*1.1)+.05*sin(bs/61.-uFlow*1.6));
 w+=uWd*.12*uPtr.z*exp(-dot(p-uPtr.xy,p-uPtr.xy)/8100.);
 float wet=smoothstep(22.,-22.,bs-P+vn(vec2(lat/16.,uFlow*.6))*10.+lat*lat*.012); if(uProg>=1.) wet=1.;
 w*=mix(.80,1.,wet);
 F f; f.d=w-best; f.uv=vec2(bs,lat); f.clr=1.-wet;
 vec3 teal=vec3(.059,.545,.553); f.col=mix(teal,vec3(.04,.42,.45),smoothstep(-.2,1.,vn(vec2(bs/190.-uFlow*.4,lat/30.))));
 return f;}
float extra(vec2 p,F f){return 0.;}
`,
  pool: `
uniform vec4 uE; uniform vec3 uB; uniform vec3 uCo[4]; uniform float uSoft; uniform float uPour; uniform float uWave; uniform float uBand; uniform vec4 uShape; uniform float uSwirl;
float BEAD(){return 22.;}
F field(vec2 p){
 float grow=uPour>0.?smoothstep(.28,1.,uProg):uProg; vec2 R=max(uE.zw*mix(uPour>0.?.04:.0,1.,grow),vec2(1.));
 vec2 v=(p-uE.xy)/R; float n=uShape.w; float e=n>2.01?pow(pow(abs(v.x),n)+pow(abs(v.y),n),1./n):length(v); float m=min(R.x,R.y);
 float a=atan(v.y,v.x); float wob=1.+.006*sin(a*3.+uT*.7)+.004*sin(a*5.-uT*.9);
 if(n>2.01){ wob+=uShape.x*cos(a*2.+uShape.z)+uShape.y*(1.+.18*sin(uT*.6))*cos(a*3.-uShape.z*1.7+.12*sin(uT*.45)); e/=wob; wob=1.; }
 float d=(wob-e)*m; if(abs(R.x-R.y)>2.) d=(wob-e)*e/max(length(v/R),1e-5);
 if(uPour>0.){ float tip=smoothstep(0.,.34,uProg)*uE.y; float w=uPour*.5*(1.+.16*sin(p.y/74.-uFlow*2.4)+.06*sin(p.y/29.-uFlow*3.5));
  w*=mix(1.35,.8,clamp(p.y/uE.y,0.,1.)); float x=uE.x+5.*sin(p.y/120.-uFlow*1.1); float k=w-abs(p.x-x);
  float ov=p.y-(tip-w); if(ov>0.) k=w-length(vec2(ov,p.x-x));
  d=14.*log(exp(clamp(d/14.,-30.,30.))+exp(clamp(k/14.,-30.,30.))); }
 float ee=e+.006*vn(p/40.+uT*.2); float s=uSoft;
 vec3 c=uCo[0]; c=mix(c,uCo[1],smoothstep(uB.x-s,uB.x+s,ee)); c=mix(c,uCo[2],smoothstep(uB.y-s,uB.y+s,ee)); c=mix(c,uCo[3],smoothstep(uB.z-s,uB.z+s,ee));
 float lo=uBand<.5?0.:(uBand<1.5?uB.x:(uBand<2.5?uB.y:uB.z)); float hi=uBand<.5?uB.x:(uBand<1.5?uB.y:(uBand<2.5?uB.z:1.));
 if(uBand>=0.) c=mix(c,c*.86+vec3(0.,.07,.07),smoothstep(lo-s,lo+s,ee)*smoothstep(hi+s,hi-s,ee));
 if(uSwirl>0.){
  // Pusaran: gelap dan dalam di pusat, lengan spiral logaritmik terang yang berputar masuk.
  float ph=a*4.+log(max(ee,.03))*7.-uT*1.3*uSwirl+.35*vn(p/120.+uT*.08);
  float arm=smoothstep(.72,1.,sin(ph))*smoothstep(.28,.78,ee);
  float fine=smoothstep(.86,1.,sin(ph*2.+1.))*smoothstep(.4,.9,ee);
  c=mix(uCo[0],uCo[1],smoothstep(.12,.68,ee)); c=mix(c,uCo[2],smoothstep(.62,1.,ee));
  c=mix(c,uCo[3],clamp(arm*.55+fine*.3,0.,1.));
  c*=.62+.38*smoothstep(0.,.5,ee);
 }
 F f; f.d=d; f.uv=p; f.col=c; f.clr=0.; return f;}
float extra(vec2 p,F f){vec2 v=(p-uE.xy)/max(uE.zw,vec2(1.)); float r=length(v)*min(uE.z,uE.w);
 if(uSwirl>0.){ float e=max(length(v),.03); float ph=atan(v.y,v.x)*4.+log(e)*7.-uT*1.3*uSwirl;
  return uWave*(sin(ph)*smoothstep(.15,.7,e)+.4*sin(ph*2.+1.)*smoothstep(.3,.85,e)-2.*exp(-e*e*10.)); }
 return uWave*sin(r/11.-uT*2.2)*exp(-r/(min(uE.z,uE.w)*.8));}
`,
  vessel: `
uniform float uUp; uniform float uRad; uniform float uIn; uniform vec3 uA; uniform vec3 uBb; uniform float uTilt;
float BEAD(){return clamp(min(uRes.x,uRes.y)*.16,5.,20.);}
float box(vec2 p){vec2 h=uRes*.5-uIn; float r=min(uRad,min(h.x,h.y)); vec2 q=abs(p-uRes*.5)-h+r; return -(length(max(q,0.))+min(max(q.x,q.y),0.)-r);}
F field(vec2 p){
 float d=box(p); vec2 c=p/uRes*2.-1.; float s;
 if(uUp>.5){ float y=uRes.y-uIn-(uRes.y-2.*uIn)*uProg; y+=uTilt*c.x*uRes.x*.10+sin(c.x*3.2+uFlow*1.6)*uRes.x*.018+sin(c.x*6.1-uFlow*2.1)*uRes.x*.008; s=p.y-y; }
 else { float x=uIn+(uRes.x-2.*uIn)*uProg; x+=uTilt*c.y*uRes.y*.22-(c.y*c.y)*uRes.y*.10+sin(c.y*3.+uFlow*1.7)*uRes.y*.035; s=x-p.x; }
 if(uProg>=.999) s=1e3; if(uProg<=.001) s=-1e3;
 float k=3.; float h=clamp(.5+.5*(s-d)/k,0.,1.); d=mix(s,d,h)-k*h*(1.-h);
 F f; f.d=d; f.uv=uUp>.5?p.yx:p; f.clr=0.;
 f.col=mix(uA,uBb,smoothstep(-.8,1.1,vn(p/vec2(90.,36.)-vec2(uFlow*.25,0.))*.8+(uUp>.5?c.y*.7:0.))); return f;}
float extra(vec2 p,F f){return 0.;}
`,
  ombak: `
uniform vec4 uLv; uniform float uGelap;
// Puncak lebih runcing dari lembah dan tingginya tidak seragam, seperti ombak sungguhan.
// Bercak buih: derau yang diputar dan dibengkokkan, supaya tidak tampak kotak-kotak.
float bercak(vec2 q){ q+=vec2(vn(q*.45+3.1),vn(q*.45+8.7))*1.1; q=mat2(.79,.61,-.61,.79)*q; return vn(q)*.62+vn(mat2(.6,.8,-.8,.6)*q*2.1+5.)*.38; }
float ombak(float x,float s,float k,float v){
 float ph=x/(150.*k)-uT*v+s*2.1+.9*vn(vec2(x/(330.*k)-uT*.07,s*5.));
 float a=.62+.38*vn(vec2(x/(520.*k)+s*3.,uT*.09));
 return a*(sin(ph)-.24*cos(2.*ph))+.16*sin(x/(43.*k)+uT*(.6+v)+s)+.07*sin(x/(19.*k)-uT*1.3+s*4.);}
void main(){
 vec2 p=vec2(gl_FragCoord.x,uBot-gl_FragCoord.y)/uPx; float H=uRes.y, k=clamp(uRes.x/1280.,.5,1.15), rp=rip(p);
 vec3 col=vec3(0.); float A=0.; float naik=uProg*uProg*(3.-2.*uProg);
 for(int i=0;i<4;i++){
  float f=float(i), z=f/3.; float lv=i==0?uLv.x:(i==1?uLv.y:(i==2?uLv.z:uLv.w));
  float amp=mix(9.,30.,z)*mix(.75,1.,k), kk=k*mix(.62,1.25,z), v=(i==0||i==2?1.:-1.)*mix(.28,.5,z);
  // Lapisan depan menyusul lapisan belakang.
  float n=clamp(naik*1.3-z*.3,0.,1.);
  float base=mix(H*1.06+amp,H*lv,n);
  float d=p.y-base+amp*ombak(p.x,f*1.7+.4,kk,v)+rp*1.6*z;
  // Bayangan lembut di air belakangnya.
  if(A>0.) col*=1.-.20*exp(-max(-d,0.)/mix(12.,30.,z))*(1.-clamp(d*uPx+.5,0.,1.));
  float a=clamp(d*uPx+.5,0.,1.); if(a<=0.) continue;
  vec3 atas=i==0?vec3(.72,.90,.885):(i==1?vec3(.46,.785,.765):(i==2?vec3(.17,.60,.605):vec3(.047,.455,.465)));
  vec3 bawah=i==0?vec3(.50,.81,.79):(i==1?vec3(.24,.66,.655):(i==2?vec3(.05,.49,.50):vec3(.035,.335,.365)));
  float dalam=1.-exp(-max(d,0.)/(H*.26)); vec3 c=mix(atas,bawah,dalam);
  // Riak permukaan: jaring cahaya yang pipih karena dilihat dari samping, makin lebar ke bawah.
  float per=mix(5.,17.,clamp(d/(H*.5),0.,1.))*mix(.7,1.,z); vec2 q=vec2(p.x/(per*6.5),d/per);
  float n1=vn(q+vec2(-uT*v*.55,uT*.10)+f*7.),n2=vn(q*vec2(1.35,1.2)+vec2(uT*.22,-uT*.13)+n1*.7+f*3.);
  float jaring=pow(max(1.-abs(n1+n2)*1.9,0.),4.);
  c+=(1.-c)*(jaring*.13*exp(-d/(H*.42))+max(n1,0.)*.035); c*=1.-max(-n2,0.)*.05;
  // Air tipis di puncak tembus cahaya, lalu buih yang pecah-pecah.
  c+=(1.-c)*.30*exp(-max(d,0.)/mix(9.,20.,z));
  float b=bercak(vec2(p.x/11.-uT*v*1.8,d/5.5+f*11.)),b2=vn(vec2(p.x/70.-uT*v*.5,f*13.+uT*.12));
  float buih=smoothstep(mix(2.2,4.2,z)+1.8*b2,.4,d)*.72+smoothstep(.10,.50,b+b2*.40)*exp(-max(d,0.)/mix(5.,11.,z))*.5;
  c=mix(c,vec3(.965,.992,.99),clamp(buih,0.,1.)*mix(.6,1.,z));
  c+=(1.-c)*clamp(rp,0.,2.)*.07*z;
  col=A>0.?mix(col,c,a):c; A=max(A,a);
 }
 // Tepi bawah menyapu daratan: garis buih yang maju mundur.
 float tepi=H-20.-6.*sin(uT*.55)+8.*ombak(p.x,9.3,k*.9,.18)-p.y;
 float busa=smoothstep(7.,2.,tepi+2.5*vn(vec2(p.x/11.,uT*.3)))+.55*smoothstep(.0,.45,bercak(vec2(p.x/14.+uT*.1,tepi/7.)))*exp(-max(tepi,0.)/13.);
 col=mix(col,vec3(.965,.992,.99),clamp(busa,0.,1.)*.9);
 A*=clamp(tepi*uPx+.5,0.,1.);
 col*=mix(1.,.72,uGelap);
 gl_FragColor=vec4(col*A,A);
}
`,
};

const MAIN = `
float height(vec2 p,F f){ float B=BEAD(); float q=clamp(f.d/B,0.,1.);
 float h=sqrt(max(1.-(1.-q)*(1.-q),0.))*B;
 float w=vn(vec2(f.uv.x/88.-uFlow*.8,f.uv.y/19.))*1.25+vn(vec2(f.uv.x/37.-uFlow*1.5,f.uv.y/10.+4.))*.42;
 return h+q*(w+extra(p,f)+rip(p));}
void main(){
 vec2 p=vec2(gl_FragCoord.x,uBot-gl_FragCoord.y)/uPx; F f=field(p);
 float a=clamp(f.d*uPx+.5,0.,1.);
 // Di bawah air yang pekat bayangannya tidak terlihat, jadi tidak dihitung.
 float sh=0.; if(uShadow>0.&&(a<1.||f.clr>.01)){ F s=field(p-vec2(0.,11.)); sh=uShadow*smoothstep(-24.,12.,s.d)*(1.-.5*s.clr); }
 if(a<=0.){ gl_FragColor=vec4(vec3(.03,.16,.19)*sh,sh); return; }
 float e=1.1,h=height(p,f); vec2 px=p+vec2(e,0.),py=p+vec2(0.,e);
 vec2 gr=clamp(vec2(height(px,field(px))-h,height(py,field(py))-h)/e,-3.,3.); vec3 n=normalize(vec3(-gr,1.));
 F c=field(p+n.xy*9.); vec3 col=c.d>0.?c.col:f.col; float clr=c.d>0.?c.clr:f.clr;
 float q=clamp(f.d/BEAD(),0.,1.); float dep=q*q*(3.-2.*q);
 // Aliran tegak disinari dari samping, supaya kilaunya sama dengan aliran mendatar. Sungai zig-zag punya keduanya.
 vec3 nl=uTurn>.5&&uTurn<1.5?n.yxz:n; float tilt=clamp(nl.y*.9+nl.x*.35,-1.,1.);
 col*=1.+.22*smoothstep(.05,.85,tilt)-.16*smoothstep(.05,.9,-tilt)*(1.-.4*dep);
 col+=(1.-col)*.20*smoothstep(.15,.9,tilt);
 vec2 nv=vec2(f.uv.x/58.-uFlow*.5,f.uv.y/24.); nv=mat2(.83,.56,-.56,.83)*nv+vn(nv*.7+uFlow*.2)*.6; float net=exp(-abs(vn(nv+n.xy))*7.)*dep; col+=(1.-col)*net*.035;
 vec3 hv=normalize(normalize(vec3(-.42,-.62,.66))+vec3(0.,0.,1.)); float sp=max(dot(nl,hv),0.); if(uTurn>1.5) sp=max(sp,dot(n.yxz,hv));
 float spec=smoothstep(.955,.995,sp)*.80*smoothstep(.02,.25,q)*(1.-smoothstep(.75,1.,q)*.72)+smoothstep(.990,.9995,sp)*dep*.10;
 vec3 pale=mix(col,uPale,.60); col=mix(col,pale,clr);
 col+=(1.-col)*clamp(spec,0.,1.)*(1.-.45*clr);
 col*=1.-(1.-smoothstep(0.,.2,q))*.14*(1.-.5*clr);
 float al=a*mix(.985,.80,clr); float A=al+sh*(1.-al);
 gl_FragColor=vec4(col*al+vec3(.03,.16,.19)*sh*(1.-al),A);
}`;

type Program = { p: WebGLProgram; u: (name: string) => WebGLUniformLocation | null };
type Ripple = { x: number; y: number; born: number; force: number };

export type Surface = {
  canvas: HTMLCanvasElement;
  scene: Scene;
  live: Live;
  /** Batas frame per detik. */
  fps: number;
  shadow: number;
  still: boolean;
  /** Dipanggil sekali saat air pertama kali tergambar dengan WebGL. */
  siap?: () => void;
  /** Dipanggil tiap kali air selesai digambar, untuk lapisan lain yang harus sejalan dengannya. */
  tiap?: () => void;
};

type Entry = Surface & {
  ctx: CanvasRenderingContext2D | null;
  w: number;
  h: number;
  seen: boolean;
  last: number;
  flow: number;
  ripples: Ripple[];
  ptr: { x: number; y: number; on: number; to: number };
  tilt: number;
  vel: number;
  prev: number;
  dirty: boolean;
  /** Nilai gerak terakhir dan kapan terakhir berubah: air yang tenang digambar lebih jarang. */
  key: number;
  moved: number;
};

let gl: WebGLRenderingContext | null = null;
let stage: HTMLCanvasElement | null = null;
let failed = false;
const programs = new Map<string, Program>();
const building = new Map<string, WebGLProgram>();
let parallel: { COMPLETION_STATUS_KHR: number } | null = null;
const entries = new Set<Entry>();
let raf = 0;
// Mutu gambar turun sendiri kalau perangkat tidak sanggup mengejar.
let quality = 1;
let pace = 16;
let lastFrame = 0;
let scrolled = 0;
/** Frame per detik saat air hanya mengalir sendiri, tanpa gulir atau kursor. */
const TENANG = 30;
/** Cadangan di luar layar yang ikut digambar, untuk gulir (px). */
const CADANGAN = 160;

/** Turunkan mutu air dan matikan pembiasan kaca (lihat [data-hemat] di globals.css). */
function hemat() {
  quality *= 0.75;
  document.documentElement.dataset.hemat = "";
}

const gerak = (v: Live) => v.progress + v.band * 7 + v.wet * 13 + [...v.shift, ...v.swell].reduce((a, b, i) => a + b * (i + 1), 0);
let sight: IntersectionObserver | null = null;
let size: ResizeObserver | null = null;

function start(): WebGLRenderingContext | null {
  if (gl || failed) return gl;
  stage = document.createElement("canvas");
  gl = stage.getContext("webgl", { alpha: true, premultipliedAlpha: true, antialias: false, powerPreference: "low-power" });
  if (!gl) {
    failed = true;
    return null;
  }
  const { hardwareConcurrency: inti = 8, deviceMemory: memori = 8 } = navigator as Navigator & { deviceMemory?: number };
  if (quality === 1 && (inti <= 4 || memori <= 4)) hemat();
  parallel = gl.getExtension("KHR_parallel_shader_compile");
  const b = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, b);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  stage.addEventListener("webglcontextlost", (e) => {
    // Konteks hilang (GPU direset): buat ulang di frame berikutnya.
    e.preventDefault();
    gl = null;
    stage = null;
    programs.clear();
    building.clear();
  });
  return gl;
}

/** "tunggu" selama kartu grafis masih menyusun shader di latar. */
function program(kind: Scene["kind"]): Program | null | "tunggu" {
  const have = programs.get(kind);
  if (have) return have;
  const g = gl!;
  const make = (type: number, src: string) => {
    const s = g.createShader(type)!;
    g.shaderSource(s, src);
    g.compileShader(s);
    return s;
  };
  let p = building.get(kind);
  if (!p) {
    p = g.createProgram()!;
    g.attachShader(p, make(g.VERTEX_SHADER, VERT));
    g.attachShader(p, make(g.FRAGMENT_SHADER, COMMON + SCENES[kind] + (kind === "ombak" ? "" : MAIN)));
    g.bindAttribLocation(p, 0, "a");
    g.linkProgram(p);
    building.set(kind, p);
  }
  if (parallel && !g.getProgramParameter(p, parallel.COMPLETION_STATUS_KHR)) return "tunggu";
  if (!g.getProgramParameter(p, g.LINK_STATUS)) {
    console.error("Shader air gagal:", kind, g.getProgramInfoLog(p));
    return null;
  }
  const cache = new Map<string, WebGLUniformLocation | null>();
  const made: Program = {
    p,
    u: (n) => {
      if (!cache.has(n)) cache.set(n, g.getUniformLocation(p, n));
      return cache.get(n)!;
    },
  };
  programs.set(kind, made);
  return made;
}

/** Menyusun shader lebih awal, supaya air sudah siap saat permukaannya muncul. */
export function panaskan(kind: Scene["kind"]) {
  if (start()) program(kind);
}

const isDark = () => document.documentElement.dataset.theme === "dark";

/** Ujung aliran ke-i dari n saat datang (px). Aliran datang bergantian, bukan serempak. */
export const ujungAliran = (progress: number, i: number, n: number, L: number) =>
  -60 + (L + 260) * Math.min(Math.max(progress * (1 + 0.16 * (n - 1)) - i * 0.16, 0), 1);

/** Mengembalikan false kalau belum bisa menggambar. */
function draw(e: Entry, now: number): boolean {
  const g = start();
  if (!g || !stage) {
    plain(e);
    return true;
  }
  const pr = program(e.scene.kind);
  if (pr === "tunggu") return false;
  if (!pr) {
    plain(e);
    return true;
  }
  const { w, h, scene, live: v } = e;
  // Permukaan besar digambar pada kerapatan lebih rendah; air halus, jadi tidak terlihat. Yang dihitung luas yang tampak.
  const px = Math.min(window.devicePixelRatio || 1, Math.max(1, Math.min(1.5, Math.sqrt(1_100_000 / (w * Math.min(h, 900)))))) * quality;
  const W = Math.max(1, Math.round(w * px));
  const H = Math.max(1, Math.round(h * px));
  if (stage.width < W) stage.width = W;
  // Panggung hanya setinggi layar, bukan setinggi kanvas: seluruh isinya disalin tiap frame.
  const tinggi = e.still ? H : Math.min(H, Math.ceil((window.innerHeight + CADANGAN * 2) * px) + 2);
  if (stage.height < tinggi) stage.height = tinggi;
  if (e.canvas.width !== W || e.canvas.height !== H) {
    e.canvas.width = W;
    e.canvas.height = H;
    e.canvas.style.background = "none";
  }
  // Hanya bagian yang tampak di layar (plus cadangan untuk gulir) yang digambar.
  const box = e.canvas.getBoundingClientRect();
  const y0 = e.still ? 0 : Math.max(0, Math.floor((-box.top - CADANGAN) * px));
  const y1 = e.still ? H : Math.min(H, Math.ceil((window.innerHeight - box.top + CADANGAN) * px));
  const part = y1 - y0;
  if (part < 1) return true;
  g.viewport(0, 0, W, part);
  g.enable(g.SCISSOR_TEST);
  g.scissor(0, 0, W, part);
  g.useProgram(pr.p);
  g.enableVertexAttribArray(0);
  g.vertexAttribPointer(0, 2, g.FLOAT, false, 0, 0);
  g.clearColor(0, 0, 0, 0);
  g.clear(g.COLOR_BUFFER_BIT);
  const { u } = pr;
  const t = now / 1000;
  const dark = isDark();
  g.uniform2f(u("uRes"), w, h);
  g.uniform1f(u("uPx"), px);
  g.uniform1f(u("uBot"), y1);
  g.uniform1f(u("uT"), e.still ? 2 : t % 1000);
  g.uniform1f(u("uFlow"), e.flow);
  g.uniform1f(u("uProg"), v.progress);
  g.uniform1f(u("uTurn"), scene.kind === "snake" ? 2 : scene.kind === "streams" && scene.vertical ? 1 : 0);
  g.uniform1f(u("uShadow"), e.shadow * (dark ? 1.5 : 1));
  if (dark) g.uniform3f(u("uPale"), 0.11, 0.17, 0.23);
  else g.uniform3f(u("uPale"), 0.95, 0.985, 0.985);
  g.uniform3f(u("uPtr"), e.ptr.x, e.ptr.y, e.ptr.on);
  const rip = new Float32Array(MAX_RIPPLES * 4);
  e.ripples.slice(-MAX_RIPPLES).forEach((r, i) => rip.set([r.x, r.y, (now - r.born) / 1000, r.force], i * 4));
  g.uniform4fv(u("uRip"), rip);

  if (scene.kind === "streams") {
    const L = scene.vertical ? h : w;
    const C = scene.vertical ? w : h;
    const n = Math.min(scene.streams.length, MAX_STREAMS);
    const ys = new Float32Array(MAX_STREAMS * KNOTS);
    const ms = new Float32Array(MAX_STREAMS * KNOTS);
    const ws = new Float32Array(MAX_STREAMS * KNOTS);
    const cs = new Float32Array(MAX_STREAMS * 3);
    const cl = new Float32Array(MAX_STREAMS).fill(1e5);
    const hd = new Float32Array(MAX_STREAMS).fill(1e5);
    for (let i = 0; i < n; i++) {
      const s = scene.streams[i];
      for (let j = 0; j < KNOTS; j++) {
        const wd = s.w[Math.min(j, s.w.length - 1)];
        ys[i * KNOTS + j] = s.y[j] * C + (v.shift[i] ?? 0);
        ws[i * KNOTS + j] = (wd < 1 ? wd * C : wd) * (v.swell[i] ?? 1);
      }
      ms.set(slopes(Array.from(ys.subarray(i * KNOTS, (i + 1) * KNOTS))), i * KNOTS);
      cs.set(s.color, i * 3);
      const batas = v.wet >= 0 ? v.wet : s.clear;
      if (batas !== undefined) cl[i] = batas * L;
      if (v.progress < 1) hd[i] = ujungAliran(v.progress, i, n, L);
    }
    g.uniform1fv(u("uY[0]"), ys);
    g.uniform1fv(u("uM[0]"), ms);
    g.uniform1fv(u("uW[0]"), ws);
    g.uniform3fv(u("uC[0]"), cs);
    g.uniform1fv(u("uClr[0]"), cl);
    g.uniform1fv(u("uHead[0]"), hd);
    g.uniform1f(u("uCount"), n);
    g.uniform1f(u("uVert"), scene.vertical ? 1 : 0);
    g.uniform1f(u("uAmp"), e.still ? 0 : (scene.amp ?? 4));
    g.uniform1f(u("uGoo"), scene.goo ?? 5);
  } else if (scene.kind === "snake") {
    const ys = new Float32Array(MAX_RUNS);
    ys.set(scene.ys.slice(0, MAX_RUNS));
    g.uniform4f(u("uS"), scene.x0, scene.x1, scene.r, Math.min(scene.ys.length, MAX_RUNS));
    g.uniform1fv(u("uYs[0]"), ys);
    g.uniform1f(u("uWd"), scene.width);
  } else if (scene.kind === "pool") {
    const rx = scene.rx * w;
    g.uniform4f(u("uE"), scene.cx * w, scene.cy * h, scene.round ? Math.min(rx, scene.ry * h) : rx, scene.round ? Math.min(rx, scene.ry * h) : scene.ry * h);
    g.uniform3f(u("uB"), ...scene.bands);
    g.uniform3fv(u("uCo[0]"), new Float32Array(scene.colors.flat()));
    g.uniform1f(u("uSoft"), scene.soft ?? 0.03);
    g.uniform1f(u("uPour"), scene.pour ?? 0);
    g.uniform1f(u("uWave"), scene.wave ?? 2);
    g.uniform1f(u("uBand"), v.band);
    g.uniform4f(u("uShape"), ...(scene.shape ?? ([0, 0, 0, 2] as const)));
    g.uniform1f(u("uSwirl"), scene.swirl ?? 0);
  } else if (scene.kind === "ombak") {
    g.uniform4f(u("uLv"), ...((w < 768 && scene.sempit) || scene.level));
    g.uniform1f(u("uGelap"), dark ? 1 : 0);
  } else {
    g.uniform1f(u("uUp"), scene.up ? 1 : 0);
    g.uniform1f(u("uRad"), scene.radius);
    g.uniform1f(u("uIn"), scene.inset ?? 4);
    g.uniform3f(u("uA"), ...scene.a);
    g.uniform3f(u("uBb"), ...scene.b);
    g.uniform1f(u("uTilt"), e.tilt);
  }
  g.drawArrays(g.TRIANGLES, 0, 3);
  e.ctx?.clearRect(0, y0, W, part);
  e.ctx?.drawImage(stage, 0, stage.height - part, W, part, 0, y0, W, part);
  e.siap?.();
  e.siap = undefined;
  e.tiap?.();
  return true;
}

// Tanpa WebGL: bentuk yang sama, warna datar.
function plain(e: Entry) {
  const { ctx, scene, w, h, live: v } = e;
  if (!ctx) return;
  e.canvas.width = w;
  e.canvas.height = h;
  e.canvas.style.background = "none";
  const css = (c: Rgb, a = 1) => `rgb(${c.map((x) => Math.round(x * 255)).join(" ")} / ${a})`;
  if (scene.kind === "streams") {
    const L = scene.vertical ? h : w;
    const C = scene.vertical ? w : h;
    scene.streams.forEach((s, i) => {
      for (let x = 0; x < L * v.progress; x++) {
        const wd = streamAt(Array.from({ length: KNOTS }, (_, j) => s.w[Math.min(j, s.w.length - 1)]), x / L);
        const t = (wd < 1 ? wd * C : wd) * (v.swell[i] ?? 1);
        const y = streamAt(s.y, x / L) * C + (v.shift[i] ?? 0) - t / 2;
        ctx.fillStyle = css(s.color, (v.wet >= 0 ? v.wet : (s.clear ?? 2)) * L < x ? 0.35 : 1);
        if (scene.vertical) ctx.fillRect(y, x, t, 1);
        else ctx.fillRect(x, y, 1, t);
      }
    });
  } else if (scene.kind === "snake") {
    ctx.lineWidth = scene.width;
    ctx.strokeStyle = css(AIR.teal);
    ctx.beginPath();
    ctx.moveTo(w, scene.ys[0]);
    scene.ys.slice(1).forEach((y2, i) => {
      const x = i % 2 ? scene.x1 : scene.x0;
      ctx.arcTo(x, scene.ys[i], x, y2, scene.r);
      ctx.arcTo(x, y2, w / 2, y2, scene.r);
    });
    ctx.lineTo(scene.ys.length % 2 ? 0 : w, scene.ys[scene.ys.length - 1]);
    ctx.stroke();
  } else if (scene.kind === "pool") {
    const rx = scene.rx * w;
    const R = scene.round ? [Math.min(rx, scene.ry * h), Math.min(rx, scene.ry * h)] : [rx, scene.ry * h];
    [1, scene.bands[2], scene.bands[1], scene.bands[0]].forEach((k, i) => {
      ctx.fillStyle = css(scene.colors[3 - i]);
      ctx.beginPath();
      ctx.ellipse(scene.cx * w, scene.cy * h, R[0] * k, R[1] * k, 0, 0, Math.PI * 2);
      ctx.fill();
    });
  } else if (scene.kind === "ombak") {
    [AIR.muda, AIR.mint, AIR.teal, AIR.dalam].forEach((c, i) => {
      ctx.fillStyle = css(c);
      ctx.fillRect(0, h * (1 - (1 - ((w < 768 && scene.sempit) || scene.level)[i]) * v.progress), w, h);
    });
  } else {
    ctx.fillStyle = css(scene.a);
    ctx.beginPath();
    ctx.roundRect(4, 4, w - 8, h - 8, Math.min(scene.radius, Math.min(w, h) / 2));
    ctx.clip();
    if (scene.up) ctx.fillRect(0, h * (1 - v.progress), w, h);
    else ctx.fillRect(0, 0, w * v.progress, h);
  }
}

function frame(now: number) {
  raf = 0;
  let busy = false;
  const gap = now - lastFrame;
  lastFrame = now;
  if (gap < 250) {
    pace += (gap - pace) * 0.04;
    if (pace > 26 && quality > 0.6) {
      hemat();
      pace = 16;
    }
  }
  for (const e of entries) {
    if (!e.seen || e.w < 2 || e.h < 2) continue;
    if (e.still) {
      const key = gerak(e.live);
      if (e.dirty || key !== e.prev) {
        e.prev = key;
        e.dirty = !draw(e, now);
      }
      busy = true;
      continue;
    }
    busy = true;
    const dt = now - e.last;
    const key = gerak(e.live);
    if (Math.abs(key - e.key) > 1e-4) e.moved = now;
    e.key = key;
    const ramai = now - Math.max(e.moved, scrolled) < 300 || e.ripples.length > 0 || Math.abs(e.vel) > 0.05;
    if (dt < 1000 / (ramai ? e.fps : Math.min(e.fps, TENANG)) - 2) continue;
    const s = Math.min(dt, 60) / 1000;
    e.last = now;
    e.flow += s * e.live.speed;
    e.ptr.on += (e.ptr.to - e.ptr.on) * Math.min(1, s * 6);
    // Guncangan bejana: pegas teredam yang dipicu perubahan isi atau kursor.
    e.vel += (e.live.progress - e.prev) * 9;
    e.prev = e.live.progress;
    e.vel += (-e.tilt * 42 - e.vel * 2.6) * s;
    e.tilt = Math.max(-1.4, Math.min(1.4, e.tilt + e.vel * s));
    e.ripples = e.ripples.filter((r) => now - r.born < 3200);
    draw(e, now);
  }
  if (busy) raf = requestAnimationFrame(frame);
}

const wake = () => {
  if (!raf && entries.size) raf = requestAnimationFrame(frame);
};

const onScroll = () => void (scrolled = performance.now());

// Kursor dibaca di window karena label dan kartu menutupi kanvas air.
function onMove(ev: PointerEvent) {
  for (const e of entries) {
    if (!e.seen || e.still) continue;
    const r = e.canvas.getBoundingClientRect();
    const x = ((ev.clientX - r.left) / r.width) * e.w;
    const y = ((ev.clientY - r.top) / r.height) * e.h;
    const inside = x >= 0 && y >= 0 && x <= e.w && y <= e.h;
    e.ptr.to = inside ? 1 : 0;
    if (!inside) continue;
    const last = e.ripples[e.ripples.length - 1];
    if (e.scene.kind === "vessel") e.vel += Math.max(-3, Math.min(3, (x - e.ptr.x) * 0.05));
    else if (!last || Math.hypot(last.x - x, last.y - y) > 46) e.ripples.push({ x, y, born: performance.now(), force: 1.5 });
    e.ptr.x = x;
    e.ptr.y = y;
    e.moved = performance.now();
  }
}

function onDown(ev: PointerEvent) {
  for (const e of entries) {
    if (!e.seen || e.still) continue;
    const r = e.canvas.getBoundingClientRect();
    const x = ((ev.clientX - r.left) / r.width) * e.w;
    const y = ((ev.clientY - r.top) / r.height) * e.h;
    if (x < 0 || y < 0 || x > e.w || y > e.h) continue;
    e.ripples.push({ x, y, born: performance.now(), force: 4.5 });
    e.vel += 2.4;
  }
}

/** Jatuhkan riak di titik tertentu (0..1) pada satu permukaan. */
export function splash(canvas: HTMLCanvasElement | null, x: number, y: number, force = 4) {
  for (const e of entries) if (e.canvas === canvas) e.ripples.push({ x: x * e.w, y: y * e.h, born: performance.now(), force });
}

export function addSurface(s: Surface) {
  const e: Entry = {
    ...s,
    ctx: s.canvas.getContext("2d"),
    w: s.canvas.clientWidth,
    h: s.canvas.clientHeight,
    seen: false,
    last: 0,
    flow: Math.random() * 40,
    ripples: [],
    ptr: { x: -999, y: -999, on: 0, to: 0 },
    tilt: 0,
    vel: 0,
    prev: s.live.progress,
    dirty: true,
    key: 0,
    moved: 0,
  };
  if (!entries.size) {
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerdown", onDown, { passive: true });
    window.addEventListener("scroll", onScroll, { passive: true });
  }
  entries.add(e);
  const find = (t: Element) => [...entries].filter((x) => x.canvas === t);
  sight ??= new IntersectionObserver(
    (list) => {
      for (const i of list) for (const x of find(i.target)) x.seen = i.isIntersecting;
      wake();
    },
    { rootMargin: "120px" },
  );
  size ??= new ResizeObserver((list) => {
    for (const i of list)
      for (const x of find(i.target)) {
        x.w = i.contentRect.width;
        x.h = i.contentRect.height;
        x.dirty = true;
      }
    wake();
  });
  sight.observe(s.canvas);
  size.observe(s.canvas);
  wake();
  return {
    update(next: Partial<Surface>) {
      Object.assign(e, next);
      e.dirty = true;
      if (next.scene) e.moved = performance.now();
      wake();
    },
    remove() {
      entries.delete(e);
      sight?.unobserve(s.canvas);
      size?.unobserve(s.canvas);
      if (!entries.size) {
        window.removeEventListener("pointermove", onMove);
        window.removeEventListener("pointerdown", onDown);
        window.removeEventListener("scroll", onScroll);
      }
    },
  };
}
