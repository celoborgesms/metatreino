// RC 36.18 — anel de ouro com diamante (traçado de raios com refração e dispersão). Só roda na bancada.
// gcc -O3 -march=native -ffast-math -fopenmp anel.c -lm -o anel ; ./anel tamanho amostras graus 0 saida.rgba
#include <math.h>
#include <stdio.h>
#include <stdlib.h>
#include <stdint.h>
typedef struct{float x,y,z;}V;
static inline V v(float a,float b,float c){V r={a,b,c};return r;}
static inline V add(V a,V b){return v(a.x+b.x,a.y+b.y,a.z+b.z);} static inline V sub(V a,V b){return v(a.x-b.x,a.y-b.y,a.z-b.z);}
static inline V mul(V a,float s){return v(a.x*s,a.y*s,a.z*s);} static inline float dot(V a,V b){return a.x*b.x+a.y*b.y+a.z*b.z;}
static inline V nrm(V a){return mul(a,1/sqrtf(dot(a,a)));}
static inline float rnd(uint32_t*s){*s^=*s<<13;*s^=*s>>17;*s^=*s<<5;return (*s>>8)*(1.f/16777216);}
static V N[80];static float D[80];static int NP=0;
static void pl(float th,float ph,float d){N[NP]=v(cosf(th)*cosf(ph),sinf(th),cosf(th)*sinf(ph));D[NP++]=d;}
static void gema(){ // lapidação brilhante, raio 1, cinta em y=0
  float P=3.14159265f; N[NP]=v(0,1,0);D[NP++]=.34f;
  for(int i=0;i<8;i++){float a=i*P/4;float t=(90-34.5f)*P/180;pl(t,a,cosf(t)*1.0f+sinf(t)*.03f);        // coroa principal
    float s=(90-22)*P/180;pl(s,a+P/8,cosf(s)*.60f+sinf(s)*.325f);                                      // estrelas
    float p=-(90-41)*P/180;pl(p,a,cosf(p)*1.0f+(-sinf(p))*.03f);}                                       // pavilhão
  for(int i=0;i<16;i++){float a=(i+.5f)*P/8;float t=(90-41)*P/180;pl(t,a,cosf(t)*1.0f+sinf(t)*.03f);float p=-(90-43)*P/180;pl(p,a,cosf(p)*1.0f+(-sinf(p))*.03f);pl(0,a,.995f);}
}
static struct{V c;float s;float ca,sa;}G[16];static int NG=0;
static int hitG(V o,V d,int g,float*t0,float*t1,V*n0,V*n1){ // espaço da gema (gira em Z)
  V q=sub(o,G[g].c);float ca=G[g].ca,sa=G[g].sa,is=1/G[g].s;V O=mul(v(ca*q.x+sa*q.y,-sa*q.x+ca*q.y,q.z),is),E=mul(v(ca*d.x+sa*d.y,-sa*d.x+ca*d.y,d.z),is);
  float a=-1e9,b=1e9;int ia=0,ib=0;
  for(int i=0;i<NP;i++){float de=dot(N[i],E),di=D[i]-dot(N[i],O);if(fabsf(de)<1e-9f){if(di<0)return 0;continue;}float t=di/de;if(de<0){if(t>a){a=t;ia=i;}}else if(t<b){b=t;ib=i;}if(a>b)return 0;}
  *t0=a;*t1=b;V m=N[ia];*n0=v(ca*m.x-sa*m.y,sa*m.x+ca*m.y,m.z);m=N[ib];*n1=v(ca*m.x-sa*m.y,sa*m.x+ca*m.y,m.z);return 1;}
static inline float smin(float a,float b,float k){float h=fmaxf(k-fabsf(a-b),0)/k;return fminf(a,b)-h*h*k*.25f;}
static inline float caps(V p,V a,V b,float ra,float rb){V pa=sub(p,a),ba=sub(b,a);float h=dot(pa,ba)/dot(ba,ba);h=h<0?0:h>1?1:h;V q=sub(pa,mul(ba,h));return sqrtf(dot(q,q))-(ra+(rb-ra)*h);}
#define GY .92f
#define GS .46f
static V PA[6],PB[6],PC[6];
static float sdf(V p){
  float r=sqrtf(p.x*p.x+p.y*p.y);float t=(p.y/(r+1e-6f)+1)*.5f; // aro afina em direção à pedra
  float w=.150f-.045f*t*t,e=.082f;float qx=(r-1.0f)/e,qz=p.z/w;float k=sqrtf(qx*qx+qz*qz);float d=(k-1)*fminf(e,w)*.86f;
  if(p.y>.55f){float s=1e9;for(int i=0;i<6;i++){s=fminf(s,caps(p,PA[i],PB[i],.034f,.030f));s=fminf(s,caps(p,PB[i],PC[i],.036f,.034f));}
    // galeria: anel fino sob a pedra
    float rr=sqrtf(p.x*p.x+p.z*p.z)-.26f,yy=p.y-(GY+.20f);s=fminf(s,sqrtf(rr*rr+yy*yy)-.026f);d=smin(d,s,.05f);}
  return d;}
static V grad(V p){float e=5e-4;return nrm(v(sdf(add(p,v(e,0,0)))-sdf(sub(p,v(e,0,0))),sdf(add(p,v(0,e,0)))-sdf(sub(p,v(0,e,0))),sdf(add(p,v(0,0,e)))-sdf(sub(p,v(0,0,e)))));}
static float march(V o,V d,float tmax){V c=v(0,.1f,0);V oc=sub(o,c);float b=dot(oc,d),q=dot(oc,oc)-2.6f;float h=b*b-q;if(h<0)return -1;h=sqrtf(h);float t=fmaxf(-b-h,2e-3f),te=fminf(-b+h,tmax);
  for(int i=0;i<110&&t<te;i++){float s=sdf(add(o,mul(d,t)));if(s<3e-4f)return t;t+=s;}return -1;}
static float CR,SR; // giro do anel
static inline float box(V d,V n,V u,float a,float b,float s){float c=dot(d,n);if(c<=.05f)return 0;V w=v(n.y*u.z-n.z*u.y,n.z*u.x-n.x*u.z,n.x*u.y-n.y*u.x);float x=fabsf(dot(d,u)/c),y=fabsf(dot(d,w)/c);float k=(x<a?1:expf(-(x-a)*s))*(y<b?1:expf(-(y-b)*s));return k;}
static V sky(V d){V w=v(CR*d.x+SR*d.z,d.y,-SR*d.x+CR*d.z); // volta para o estúdio
  float g=.5f+.5f*w.y;V c=v(.10f+.26f*g,.09f+.25f*g,.10f+.27f*g);
  static V k1,k2,k3,k4,k5,u1,u2,u3,u4,u5;static int ok=0;
  if(!ok){k1=nrm(v(-.5f,.9f,.55f));u1=nrm(v(1,.55f,0));k2=nrm(v(.95f,.25f,.35f));u2=nrm(v(-.35f,0,.95f));k3=nrm(v(-.95f,-.05f,.30f));u3=nrm(v(.30f,0,.95f));k4=nrm(v(.25f,.35f,1));u4=nrm(v(1,0,-.25f));k5=nrm(v(.2f,.6f,-1));u5=nrm(v(1,0,.2f));ok=1;}
  c=add(c,mul(v(1,.97f,.92f),4.6f*box(w,k1,u1,.55f,.38f,14)));c=add(c,mul(v(1,.94f,.86f),3.4f*box(w,k2,u2,.14f,.9f,16)));c=add(c,mul(v(.86f,.93f,1),2.6f*box(w,k3,u3,.16f,.9f,16)));
  c=add(c,mul(v(1,1,1),1.5f*box(w,k4,u4,.5f,.10f,18)));c=add(c,mul(v(1,.9f,.95f),2.2f*box(w,k5,u5,.6f,.35f,10)));
  // pontos de luz pequenos: é deles que vem a cintilação
  static const float L[9][4]={{.3f,.9f,.3f,26},{-.2f,.75f,.65f,22},{.7f,.6f,.4f,24},{-.75f,.55f,.3f,20},{.05f,.5f,.86f,20},{.5f,.8f,-.3f,20},{-.45f,.85f,-.25f,22},{.85f,.2f,.5f,16},{-.6f,.25f,.76f,16}};
  for(int i=0;i<9;i++){float q=dot(w,nrm(v(L[i][0],L[i][1],L[i][2])));if(q>.988f){float s=(q-.988f)/.012f;c=add(c,mul(v(1,.98f,.95f),L[i][3]*s));}}
  if(w.y<-.2f){float f=1+w.y*.55f;c=mul(c,f<.35f?.35f:f);}
  return c;}
static float trace(V o,V d,int ch,uint32_t*s,float*alfa){
  static const float ior[3]={2.405f,2.425f,2.460f};static const float ouro[3]={1.0f,.71f,.32f};float T=1;*alfa=1;
  for(int b=0;b<9;b++){
    float tg=1e9;int ig=-1;V n0,n1,a0;float t0,t1;for(int g=0;g<NG;g++){V q=sub(G[g].c,o);float c=dot(q,d),h=dot(q,q)-c*c;if(h>G[g].s*G[g].s*1.1f)continue;V x0,x1;if(hitG(o,d,g,&t0,&t1,&x0,&x1)&&t0>1e-3f&&t0<tg){tg=t0;ig=g;a0=x0;}}
    float tm=march(o,d,tg);
    if(tm>0){V p=add(o,mul(d,tm)),n=grad(p);float c=-dot(n,d);if(c<0)c=0;float f=ouro[ch]+(1-ouro[ch])*powf(1-c,5);V r=add(d,mul(n,2*c));float ru=.018f;r=nrm(add(r,v((rnd(s)-.5f)*ru*2,(rnd(s)-.5f)*ru*2,(rnd(s)-.5f)*ru*2)));T*=f*.97f;o=add(p,mul(n,2e-3f));d=r;continue;}
    if(ig<0){if(b==0){*alfa=0;return 0;}V c=sky(d);return T*(ch==0?c.x:ch==1?c.y:c.z);}
    V p=add(o,mul(d,tg));V n=a0;float c=-dot(n,d);float R0=(ior[ch]-1)/(ior[ch]+1);R0*=R0;float F=R0+(1-R0)*powf(1-c,5);
    if(rnd(s)<F){d=add(d,mul(n,2*c));o=add(p,mul(n,1e-3f));continue;}
    float e=1/ior[ch],k=1-e*e*(1-c*c);d=nrm(add(mul(d,e),mul(n,e*c-sqrtf(k))));o=add(p,mul(d,1e-4f));int saiu=0;
    for(int i=0;i<14;i++){float q0,q1;V m0,m1;if(!hitG(o,d,ig,&q0,&q1,&m0,&m1)||q1<0){saiu=1;break;}
      p=add(o,mul(d,q1));c=dot(m1,d);float s2=ior[ch]*ior[ch]*(1-c*c);float Fr=1;if(s2<1){float ct=sqrtf(1-s2);Fr=R0+(1-R0)*powf(1-ct,5);}
      T*=.992f;if(rnd(s)<Fr){d=sub(d,mul(m1,2*c));o=add(p,mul(m1,-1e-4f));}
      else{float ct=sqrtf(1-s2);d=nrm(add(mul(sub(d,mul(m1,c)),ior[ch]),mul(m1,ct)));o=add(p,mul(m1,2e-3f));saiu=1;break;}}
    if(!saiu)return T*.25f;
  }V c=sky(d);return T*(ch==0?c.x:ch==1?c.y:c.z)*.6f;}
static float aces(float x){x*=.62f;float r=(x*(2.51f*x+.03f))/(x*(2.43f*x+.59f)+.14f);return r<0?0:r>1?1:r;}
int main(int c,char**a){int S=atoi(a[1]),K=atoi(a[2]);float ang=3.14159265f*atof(a[3])/180;CR=cosf(ang);SR=sinf(ang);gema();
  G[0].c=v(0,GY+.47f,0);G[0].s=GS;G[0].ca=1;G[0].sa=0;NG=1;
  for(int i=0;i<4;i++)for(int l=-1;l<=1;l+=2){float t=l*(.40f+i*.185f);float r=1.0f+.066f;G[NG].c=v(sinf(t)*r,cosf(t)*r,0);G[NG].s=.078f-.004f*i;G[NG].ca=cosf(-t);G[NG].sa=sinf(-t);NG++;}
  for(int i=0;i<6;i++){float t=i*3.14159265f/3+.5236f,x=cosf(t),z=sinf(t);PA[i]=v(x*.05f,GY+.04f,z*.05f);PB[i]=v(x*.475f,GY+.47f,z*.475f);PC[i]=v(x*.415f,GY+.565f,z*.415f);}
  uint8_t*o=malloc(S*S*4);float el=.24f;V cam=v(0,.24f+sinf(el)*7,cosf(el)*7),al=v(0,.24f,0),f=nrm(sub(al,cam)),r=v(1,0,0),u=v(0,cosf(el),-sinf(el));
  #pragma omp parallel for schedule(dynamic,4)
  for(int y=0;y<S;y++)for(int x=0;x<S;x++){uint32_t s=(uint32_t)(y*7919+x*104729+17)*2654435761u|1;float C[3]={0,0,0};float A=0;int n=K;
    for(int k=0;k<n;k++){float px=((x+rnd(&s))/S-.5f)*2.80f/7,py=(.5f-(y+rnd(&s))/S)*2.80f/7;V d=nrm(add(f,add(mul(r,px),mul(u,py))));V O=v(CR*cam.x-SR*cam.z,cam.y,SR*cam.x+CR*cam.z),E=v(CR*d.x-SR*d.z,d.y,SR*d.x+CR*d.z);
      for(int ch=0;ch<3;ch++){float al2;float q=trace(O,E,ch,&s,&al2);if(q>14)q=14;C[ch]+=q;if(ch==0)A+=al2;}if(k==7&&A==0){n=8;break;}}
    float al2=A/n;uint8_t*p=o+4*(y*S+x);for(int ch=0;ch<3;ch++){float q=al2>0?C[ch]/A:0;p[ch]=(uint8_t)(255*powf(aces(q),1/2.0f)+.5f);}p[3]=(uint8_t)(255*al2+.5f);}
  FILE*w=fopen(a[5],"wb");fwrite(o,1,S*S*4,w);fclose(w);return 0;}
