// =====================================================================
// RC 36.34 — CARTAS COM VIDA. A própria cena da carta aberta se mexe: fogo (quadros de uma simulação), água, lanternas, trilhas de luz, sinos, bandeira.
//  • Uma carta por vez, só enquanto está aberta e de frente. Fechou, virou ou saiu do app: para e devolve a memória da placa de vídeo.
//  • Cada carta liga só os efeitos que usa (o programa é montado sob medida). Se o aparelho não acompanhar, a nitidez cai; se ainda assim
//    não der, a carta fica parada, como era. Com "reduzir movimento" ligado, ou sem placa de vídeo, nada disso roda.
//  • Quanto mais rara, mais coisa acontece: comum = um gesto; incomum e rara = a cena viva; épica = cena + luz; lendária = tudo + onda dourada.
// Medidas em 540 × 756. f fogo [x, topo, base, meia largura] · g luz que treme [x, y, raio] · a água a partir de y · s partes firmes sobre a água
// [x, y, rx, ry] · t trilha de luz a partir de y (tb = trilha branca) · m gesto [tipo, x, y, rx, ry, força, ritmo, eixo x, eixo y] · l luas · k pisca [x, y, rx, ry]
// · o fogos de artifício [x, y, raio] · h halo [x, y, rx, ry] · v faíscas · p profundidade · q reflexo que passa
// =====================================================================
(function(){
  'use strict';
  if(typeof document === 'undefined' || !window.MT_CARTAS || !window.mtGancho) return;
  const V = {
    first_workout:{ q:.5 }, week_goal:{}, lift_10:{ q:.5 }, first_pr:{}, run_10:{ q:.4 }, walk_10:{ g:[[172, 392, 40], [268, 360, 26]] }, bike_10:{ q:.5 }, cali_1:{}, dupla_1:{ q:.5 }, hib_semana:{ q:.4 },
    consistent:{ a:235, g:[[344, 392, 62], [252, 305, 34], [241, 268, 26], [281, 250, 22]], s:[[299, 588, 96, 74], [343, 483, 76, 50], [342, 410, 54, 46], [312, 375, 42, 24], [280, 345, 40, 22], [248, 310, 34, 52]] },
    streak_7:{ base:1, f:[[84, 170, 322, 44], [182, 172, 304, 33], [256, 172, 280, 25], [312, 174, 268, 20], [354, 176, 258, 17], [386, 178, 252, 14], [412, 180, 246, 12]], v:8 }, run_5k_run:{ t:300 }, walk_5k:{ g:[[85, 425, 60], [388, 425, 60], [196, 342, 28], [306, 342, 28], [226, 322, 18], [312, 322, 18]] },
    run_pr_pace:{}, run_pr_distance:{ g:[[243, 222, 60]], h:[243, 222, 300, 70] }, dupla_5:{ q:.8 }, cali_prancha:{ a:455, s:[[262, 440, 150, 62]] },
    lift_50:{ p:.5, v:8, h:[250, 190, 120, 90] }, run_50:{ t:290, p:.6, g:[[28, 146, 60], [470, 124, 60]] }, run_10k_run:{ t:325, p:.7 }, lift_100:{ crina:1, p:.8, v:14, h:[330, 240, 160, 140] },
    run_km_100:{ t:290, p:.6, k:[446, 165, 100, 85] }, bike_50k:{ w:[[164, 368, 68, 100, 1.5], [317, 328, 42, 92, 1.7]], p:.7, v:5 }, pr_20:{ u:[[98, 380], [152, 366], [213, 348], [280, 326], [360, 308], [454, 274]], p:.6, v:10 }, cali_barra5:{ h:[318, 340, 70, 110], p:.7, v:8 }, hib_4sem:{ t:310, p:.6 }, jun_4sem:{ base:1, f:[[266, 120, 390, 78]], v:13 },
    century:{ raios:[274, 285], g:[[78, 520, 44], [396, 520, 44], [138, 450, 30], [342, 450, 30], [174, 405, 22], [316, 405, 22], [474, 716, 50]], h:[274, 285, 90, 110], p:.8 }, run_21k_run:{ t:380, p:.9, h:[270, 340, 70, 110] }, run_km_500:{ t:325, p:.9, h:[390, 260, 120, 90], v:8 }, bike_km_500:{ v:14 }, hib_12:{ t:360, p:.8, h:[266, 226, 125, 125] }, dupla_20:{ b:[[252, 343], [279, 343]] }, cali_skill:{ v:12 },
    streak_30:{ base:1, a:458, f:[[266, 372, 516, 42]], s:[[265, 545, 70, 75], [265, 618, 112, 44]], l:1 },
    run_42k_run:{ base:1, t:345, p:1, v:26, raios:[271, 285], h:[271, 285, 150, 95], f:[[163, 495, 568, 28], [417, 498, 576, 34], [305, 468, 514, 20], [459, 470, 514, 20], [447, 425, 464, 16], [346, 426, 464, 14], [335, 389, 414, 11], [263, 390, 416, 10], [253, 362, 383, 9], [211, 343, 361, 8], [200, 362, 383, 9]] },
    cali_mestre:{ v:26, raios:[272, 250], h:[272, 260, 190, 140] },
    comeback:{ base:1, f:[[264, 170, 410, 62]], v:13 }, bday_active:{ g:[[266, 205, 60], [222, 232, 40], [324, 232, 40]], v:8 }, monday:{}, early_bird:{ h:[270, 420, 200, 110] }, night_owl:{ olhos:[[240.6, 271, 10.4], [276.3, 268.8, 10.4]], h:[290, 150, 190, 150] },
    humble:{}, marathon_time:{ h:[270, 230, 90, 180], q:.7, v:8 }, newyear:{ o:[[195, 200, 105], [364, 262, 72], [162, 334, 48], [313, 338, 40]], a:445, s:[[256, 600, 95, 200]] }, double:{ t:270, tb:1 }, friday13:{ q:1.1 }, christmas:{ k:[266, 340, 110, 200], g:[[30, 520, 44], [464, 510, 44], [266, 98, 60]] }, versatile:{}, sec_dupla4sem:{ a:300, g:[[190, 410, 90], [334, 400, 90], [104, 340, 36], [420, 320, 36]], s:[[190, 400, 70, 90], [334, 395, 70, 85]] },
    // RC 36.63: as dez novas · ch chuva caindo
    ano_12meses:{ v:26, raios:[267, 40], h:[267, 237, 120, 120], p:.8 }, lift_mil_ton:{ v:26, p:.6, g:[[270, 520, 120], [110, 545, 70], [440, 525, 80]], h:[350, 345, 90, 90] }, hib_100:{ t:310, p:1, v:18, h:[395, 330, 90, 70] },
    sec_1ano:{ v:10, h:[266, 288, 120, 120] }, sec_namosca:{ q:.9, h:[263, 288, 80, 80] }, sec_chuva:{ ch:1, g:[[354, 452, 70]] }, walk_km_200:{ p:.7, v:8, h:[245, 297, 110, 80], g:[[374, 486, 56], [263, 387, 24], [288, 365, 16]] }, meio_ano:{ v:14, q:.8 }, corpo_inteiro:{ p:.6, v:8, q:.8 }, bike_20k:{ q:.6 }
  };
  const n2 = x => { const s = String(+(+x).toFixed(4)); return /[.e]/.test(s) ? s : s + '.'; }, vec = a => `vec${a.length}(${a.map(n2).join()})`;
  // RC 36.48: a peça que se move foi filmada em 3D, com o cenário parado (fonte/arte/cartas/filma48.py). [x0, y0, x1, y1 do recorte em 432 × 605, quadros, colunas,
  // linhas] e a hora de cada quadro: k = quadro (fração mistura dois vizinhos; floor mostra um só)
  const FILME = {bike_km_500:[52,31,402,407,30,5,6],cali_1:[73,0,361,320,18,5,4],cali_barra5:[87,138,335,195,11,2,6],cali_mestre:[95,89,343,303,36,6,6],cali_skill:[9,63,419,356,20,4,5],dupla_20:[11,98,423,310,32,4,8],early_bird:[83,111,335,268,24,4,6],first_pr:[65,99,353,447,20,5,4],humble:[0,52,432,305,14,3,5],lift_50:[3,140,391,338,18,3,6],monday:[79,38,351,419,3,2,2],pr_20:[304,162,432,255,16,4,4],run_pr_pace:[122,152,306,339,60,8,8],versatile:[142,142,284,336,20,5,4],week_goal:[188,141,272,211,16,4,4]};
  const vai = (n, v) => `k=${n2(n - 1)}*(.5+asin(sin(t*${n2(v)})*.985)/3.05);`;   // ida e volta: os quadros já nasceram com a pausa nas pontas
  const HORA = {
    bike_km_500:'k=floor(mod(t*26.,30.));', cali_mestre:'k=mod(t*12.,36.);', cali_skill:vai(20, .9), lift_50:'float g=fract(t/5.);k=17.*(smoothstep(.04,.36,g)-smoothstep(.60,.90,g));',
    pr_20:'k=15.*(.5-.5*cos(t*1.25));', cali_barra5:'float g=mod(t,3.4);k=5.+4.9*exp(-g*1.5)*sin(g*15.);', first_pr:vai(20, 1.7), cali_1:vai(18, 1.15), run_pr_pace:'k=floor(mod(t*5.,60.));',
    monday:'float g=mod(t,4.);k=g<1.5?1.+sign(sin(t*62.)):1.;', early_bird:vai(24, .55), versatile:'k=9.5+8.5*sin(t*1.1)*(.55+.45*sin(t*.37));', week_goal:'k=mod(t*13.,16.);', humble:vai(14, .7),
    // um bate, depois o outro: sobe devagar, espera, desce rápido
    dupla_20:'float g=mod(t,3.2),l=step(1.6,g);g=mod(g,1.6);k=floor(15.*(smoothstep(.62,.80,g)-smoothstep(.90,1.55,g))+.5)+l*16.;'
  };
  window.MT_VIDA = V; window.MT_FILME = FILME;

  const VS = 'attribute vec2 p;varying vec2 v;void main(){v=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0,1);}';
  function programa(c, id){
    const F = FILME[id], [a0, b0, a1, b1, nq, col, lin] = F || [], fw = a1 - a0, fh = b1 - b0;
    const peca = !F ? '' : `{vec2 f=u*vec2(432.,605.)-${vec([a0, b0])},z=${vec([fw, fh])};if(f.x>0.&&f.y>0.&&f.x<z.x&&f.y<z.y){float k=0.;${HORA[id]}k=clamp(k,0.,${n2(nq - .001)});float i=floor(k),m=k-i;vec3 A=celF(f,i);if(m>.01)A=mix(A,celF(f,mod(i+1.,${n2(nq)})),m);vec2 d=min(f,z-f);float w=1.;${a0 > 4 ? 'w*=smoothstep(0.,9.,f.x);' : ''}${b0 > 4 ? 'w*=smoothstep(0.,9.,f.y);' : ''}${a1 < 428 ? 'w*=smoothstep(0.,9.,z.x-f.x);' : ''}${b1 < 601 ? 'w*=smoothstep(0.,9.,z.y-f.y);' : ''}c=mix(c,A,w);}}`;
    const cada = (A, f) => (A || []).map(f).join('\n'); let antes = '', depois = '';
    // ---- movimento da imagem ----
    if(c.p) antes += `{float d=smoothstep(.40,1.,v.y);u=(u-.5)*${n2(1 - .035*c.p)}+.5;u+=o*${n2(c.p)}*(d*.022-.006);x=u*P;}\n`;
    // crina: só os fios vermelhos tremem, e só onde há vermelho em volta (o contorno e o fundo ficam no lugar)
    if(c.crina) antes += `{float w=1.;for(int i=0;i<5;i++){vec2 d=i==0?vec2(0.):i==1?vec2(9.,0.):i==2?vec2(-9.,0.):i==3?vec2(0.,9.):vec2(0.,-9.);vec3 k=texture2D(T,(x+d)/P).rgb;w=min(w,smoothstep(.44,.30,k.g/max(k.r,.02))*smoothstep(.16,.28,k.r));}x+=w*vec2(3.2*sin(t*2.1+x.y*.05)+1.6*sin(t*5.3+x.x*.09),1.4*sin(t*3.1+x.x*.07));u=x/P;}\n`;
    antes += 'float lz=0.;\n';
    if(c.a) antes += `{float w=smoothstep(${n2(c.a)},${n2(c.a + 18)},x.y);${cada(c.s, s => `w*=smoothstep(.82,1.25,length((x-${vec(s.slice(0, 2))})/${vec(s.slice(2))}));`)}float d=clamp((x.y-${n2(c.a)})/${n2(756 - c.a)},0.,1.);u.x+=w*((n(vec2(x.x*.012+t*.10,x.y*mix(.22,.05,d)-t*.55))-.5)*.012*d+(n(vec2(x.x*.03,x.y*mix(.5,.12,d)+t*.8))-.5)*.004);lz+=w*smoothstep(.72,.95,n(vec2(x.x*.02+t*.12,x.y*mix(.45,.13,d)-t*.4)))*.06;}\n`;
    antes += cada(c.f, (k, i) => `{float D=length((x-${vec([k[0], k[2] + (k[1] - k[2])*.25])})/vec2(1.,.8))/${n2(k[3]*3.4)};lz+=exp(-D*D)*(.16+.16*(n(vec2(${n2(i*3.7)},t*2.2))-.5)+.10*(n(vec2(${n2(i*5.1)},t*5.))-.5));}`) + '\n';
    // ---- luz por cima ----
    depois += cada(c.g, (k, i) => `{float D=length(x-${vec(k.slice(0, 2))})/${n2(k[2])};lz+=exp(-D*D)*(.10+.42*(n(vec2(${n2(i*9 + 1)},t*2.6))-.25));}`) + '\n';
    depois += 'c+=lz*vec3(1.,.62,.28)*(.35+b);\n';
    if(c.h) depois += `{vec2 q=(x-${vec(c.h.slice(0, 2))})/${vec(c.h.slice(2))};float S=exp(-dot(q,q));c+=S*(1.-b*.75)*(c+vec3(.10,.07,.03))*(.16+.16*sin(t*1.1));}\n`;
    if(c.t) depois += `{float y=x.y/756.,y0=${n2(c.t/756)},z=1./max(.03,y-y0+.12),q=smoothstep(${c.tb ? '.55,.8' : '.58,.84'},b)*smoothstep(y0+.02,y0+.09,y)${c.tb ? '' : '*smoothstep(.0,.10,c.r-c.b)'};${cada(c.f, k => `q*=smoothstep(.9,1.5,length((x-${vec([k[0], (k[1] + k[2])/2])})/${vec([k[3], (k[2] - k[1])*.6])}));`)}float f=(x.x-270.)*z*.05,p1=h(vec2(floor(f*1.7),3.)),p2=h(vec2(floor(f*2.9+7.),9.));float r=pow(fract(-z*.30-t*(.42+.16*p1)+p1),5.)+.8*pow(fract(-z*.21-t*(.30+.2*p2)+p2),7.);c=mix(c,c*(.46+1.5*r)+vec3(1.,.93,.8)*r*r*.35,q);}\n`;
    // raios da roda refletindo a luz (elipse em perspectiva)
    depois += cada(c.w, (k, i) => `{vec2 q=(x-${vec(k.slice(0, 2))})/${vec(k.slice(2, 4))};float R=length(q),A=atan(q.y,q.x)+t*${n2(k[4])};float l=pow(abs(cos(A*${k[2] > 150 ? '9' : '4'}.)),${k[2] > 150 ? '90' : '46'}.)*smoothstep(.16,.3,R)*(1.-smoothstep(.80,.88,R))+pow(abs(cos(A*.5)),24.)*smoothstep(.84,.9,R)*(1.-smoothstep(.97,1.02,R))*1.5;c+=l*(${k[2] > 150 ? 'vec3(.13,.10,.05)' : 'vec3(.34,.38,.46)'});}`) + '\n';
    // coruja: pisca
    depois += cada(c.olhos, k => `{vec2 q=(x-${vec(k.slice(0, 2))})/${n2(k[2])};float g=mod(t,4.7),p=max(smoothstep(.0,.07,g)-smoothstep(.10,.20,g),smoothstep(.34,.40,g)-smoothstep(.43,.53,g));c=mix(c,vec3(.23,.15,.12)*(.8+.3*q.y),(1.-smoothstep(.86,1.,length(q)))*step(q.y,p*2.2-1.1));}`) + '\n';
    // degraus que acendem um a um
    if(c.u) depois += `{float s=mod(t*1.7,${n2(c.u.length + 2.5)});${c.u.map((k, i) => `{vec2 q=(x-${vec(k)})/vec2(34.,17.);float g=s-${n2(i)};c+=exp(-dot(q,q))*step(0.,g)*exp(-g*1.5)*(c+vec3(.25,.24,.2))*1.1;}`).join('')}}\n`;
    // batida: clarão e faíscas que saltam do ponto do golpe
    if(c.b) depois += `{float G=mod(t,3.2),l=step(1.6,G),s=mod(G,1.6)-.79;vec2 e=mix(${vec(c.b[0])},${vec(c.b[1])},l);if(s>0.){vec2 r=x-e;c+=exp(-dot(r,r)/1500.)*exp(-s*11.)*vec3(1.1,.8,.42);for(int i=0;i<14;i++){float I=float(i),A=h(vec2(I,floor(t/1.6)))*3.1416,V=110.+150.*h(vec2(I,3.));vec2 p=e+vec2(cos(A)*V*s,-sin(A)*V*s+260.*s*s),d=x-p;c+=exp(-dot(d,d)/4.)*exp(-s*3.6)*vec3(1.4,.9,.38);}}}\n`;
    if(c.k) depois += `{vec2 q=(x-${vec(c.k.slice(0, 2))})/${vec(c.k.slice(2))};float w=1.-smoothstep(.8,1.,length(q)),s=smoothstep(.5,.8,b);c*=1.+w*s*(1.5*n(vec2(floor(x.x/9.)*3.1+floor(x.y/9.)*7.7,t*1.7))-.72);}\n`;
    depois += cada(c.o, (k, i) => `{float R=length(x-${vec(k.slice(0, 2))})/${n2(k[2])},a=fract(t*.23+${n2(i*.29)}),f=a*1.35,s=smoothstep(1.25,1.,R);float on=smoothstep(f+.05,f-.12,R)*(1.-smoothstep(.55,1.,a))*(.8+.5*n(x*.35+t*5.));c=mix(c,c*(.52+.75*on),s*smoothstep(.28,.6,b));c+=exp(-pow((R-f)*9.,2.))*(1.-a)*step(R,1.1)*vec3(1.,.85,.7)*.22;}`) + '\n';
    if(c.l) depois += `{float an=atan(x.x-270.,345.-x.y),R=length(x-vec2(270,350));float on=mod(t*.42,1.6)-.8;float G=exp(-pow((an/2.4-on)*4.,2.))*smoothstep(44.,8.,abs(R-133.))*smoothstep(372.,330.,x.y);c+=G*(vec3(.5,.8,.72)*.04+c*c*.55);}\n`;
    if(c.raios) depois += `{vec2 e=${vec(c.raios)},r=x-e;float an=atan(r.x,-r.y);c+=pow(max(0.,sin(an*9.+t*.25)*sin(an*5.-t*.17)),2.)*smoothstep(430.,60.,length(r))*smoothstep(e.y+60.,e.y,x.y)*vec3(1.,.82,.5)*.26;}\n`;
    if(c.q) depois += `{float s=(x.x+x.y*.55)/900.-(mod(t*.16+.25,1.7)-.35);float z=1.-smoothstep(.35,.95,b);c+=(exp(-s*s*150.)*.55+exp(-s*s*1100.)*.6)*(c+.05)*z*${n2(c.q)};}\n`;
    if(c.f) depois += cada(c.f, (k, i) => { const cam = k[3] > 25 ? 3 : 2; return `{float I=0.;` + [0, 1, 2].slice(0, cam).map(j => { const e = [1, .74, .62][j]; return `{vec2 q=vec2((x.x-${n2(k[0] + [0, -.42, .44][j]*k[3])})/${n2(k[3]*3*(j ? .86 : 1))}+.5,(x.y-${n2(k[2])})/${n2((k[2] - k[1])*1.08*e)}+1.);${j === 1 ? 'q.x=1.-q.x;' : ''}if(q.x>0.&&q.x<1.&&q.y>0.&&q.y<1.)I=max(I,quadro(q,t*${n2([21, 23, 19][j])}+${n2(i*11 + j*17)})*${j ? '.92' : '1.'});}`; }).join('') + `if(I>0.){vec3 F=fogo(I);float a=smoothstep(.04,.42,I);c=mix(c,F,a*.93)+F*(1.-a)*.35;}}`; }) + '\n';
    if(c.v){ const z = (c.f && c.f[0]) || [270, 260, 640, 120], larg = c.f && c.f.length < 3 ? z[3]*2 : 480, cx = c.f && c.f.length < 3 ? z[0] : 270, bs = c.f && c.f.length < 3 ? z[2] - 20 : 680, tp = c.f && c.f.length < 3 ? z[1] - 150 : 120;
      depois += `for(int i=0;i<${c.v};i++){float I=float(i),q=fract(t*(.07+.08*h(vec2(I,2.)))+h(vec2(I,5.)));vec2 E=vec2(${n2(cx)}+(h(vec2(I,8.))-.5)*${n2(larg)}+sin(t*1.3+I*2.)*26.*q,mix(${n2(bs)},${n2(tp)},q));vec2 r=x-E;c+=exp(-dot(r,r)/(3.2+3.*h(vec2(I,1.))))*vec3(1.,.72,.34)*sin(q*3.14)*1.1;}\n`; }
    if(c.ch) depois += `for(int i=0;i<3;i++){float I=float(i),e=1.+.5*I;vec2 q=vec2(x.x+x.y*.10,x.y)/vec2(17.*e,150.*e);float k=floor(q.x),r=h(vec2(k,I+3.)),f=fract(q.y-t*(2.6+1.1*r)/e+r*7.);c+=smoothstep(.10,.0,abs(fract(q.x)-.5))*smoothstep(.0,.05,f)*smoothstep(.34,.05,f)*step(.35,h(vec2(k,floor(q.y-t*(2.6+1.1*r)/e+r*7.))))*vec3(.62,.70,1.)*(.10+.16*I);}\n`;
    if(c.onda) depois += `{float a=mod(t,8.5)/1.9,R=length((x-vec2(270,360))/vec2(1.,1.25))/420.;if(a<1.25){float w=exp(-pow((R-a)*7.,2.))*(1.-smoothstep(.6,1.25,a));c+=w*(c*.9+vec3(1.,.8,.42)*.16);}}\n`;
    return `precision highp float;varying vec2 v;uniform sampler2D T,Q,S;uniform float t;uniform vec2 o;
float h(vec2 p){p=fract(p*vec2(123.34,345.45));p+=dot(p,p+34.3);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),q=fract(p);q=q*q*(3.-2.*q);return mix(mix(h(i),h(i+vec2(1,0)),q.x),mix(h(i+vec2(0,1)),h(i+1.),q.x),q.y);}
${F ? `vec3 celF(vec2 f,float k){vec2 o=vec2(mod(k,${n2(col)}),floor(k/${n2(col)}+.001));return texture2D(S,(o*${vec([fw + 4, fh + 4])}+f+2.)/${vec([col*(fw + 4), lin*(fh + 4)])}).rgb;}` : ''}
${c.f ? `float cel(vec2 q,float k){k=mod(k,48.);vec2 o=vec2(mod(k,8.),floor(k/8.));return texture2D(Q,(o+clamp(q,.012,.988))/vec2(8.,6.)).r;}
float quadro(vec2 q,float k){float a=floor(k);return mix(cel(q,a),cel(q,a+1.),k-a)*1.32;}
vec3 fogo(float I){vec3 c=mix(vec3(0.),vec3(.34,.03,.0),smoothstep(0.,.10,I));c=mix(c,vec3(.93,.24,.02),smoothstep(.08,.30,I));c=mix(c,vec3(1.,.53,.09),smoothstep(.28,.52,I));c=mix(c,vec3(1.,.82,.38),smoothstep(.5,.76,I));return mix(c,vec3(1.,.96,.78),smoothstep(.74,1.,I));}` : ''}
void main(){vec2 u=v,P=vec2(540,756),x=u*P;
${antes}vec3 c=texture2D(T,u).rgb;${peca}float b=dot(c,vec3(.3,.6,.1));x=u*P;
${depois}gl_FragColor=vec4(c,1.);}`;
  }

  let vivo = null;
  const img = s => new Promise((r, j) => { const i = new Image(); i.onload = () => r(i); i.onerror = j; i.src = s; });
  function para(){ const a = vivo; vivo = null; if(!a) return; cancelAnimationFrame(a.q); try{ a.cv.remove(); const e = a.gl.getExtension('WEBGL_lose_context'); if(e) e.loseContext(); }catch(e){} }
  async function liga(id, preso){   // preso (RC 36.63): fica no primeiro quadro enquanto a carta nasce de partículas
    para(); const c = V[id], b = document.querySelector('#modal-inner .ct-vira'); if(!c || !b || !(state.trophies || []).includes(id) || !mtAnimaCarta69()) return;
    const im = b.querySelector('.ct-gi>.ct:not(.ct-vs)>.ct-im'); if(!im) return;
    const cv = document.createElement('canvas'), gl = cv.getContext('webgl', { alpha:false, antialias:false, depth:false, powerPreference:'low-power', failIfMajorPerformanceCaveat:!window.__mtTeste }); if(!gl) return;
    const a = vivo = { cv, gl, q:0, id, preso:!!preso }; cv.className = 'ct-im cv-gl'; cv.width = 432; cv.height = 605; cv.setAttribute('aria-hidden', 'true');
    let ts; try{ ts = await Promise.all([img(`./cartas/${c.base ? 'base/' : ''}${id}.webp`), c.f ? img('./cartas/chama.webp') : null, FILME[id] ? img(`./cartas/gesto/${id}.webp`) : null]); }catch(e){ if(vivo === a) para(); return; }
    if(vivo !== a || !im.isConnected || !cartaAtual74(b)) return vivo === a ? para() : undefined;
    const pg = gl.createProgram(); let ok = true;
    for(const [k, s] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, programa(c, id)]]){ const h = gl.createShader(k); gl.shaderSource(h, s); gl.compileShader(h); if(!gl.getShaderParameter(h, gl.COMPILE_STATUS) && !gl.isContextLost()){ ok = false; console.log('carta viva', id, gl.getShaderInfoLog(h)); } gl.attachShader(pg, h); }
    gl.linkProgram(pg); if(!ok || !gl.getProgramParameter(pg, gl.LINK_STATUS)) return para();
    gl.useProgram(pg); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); const p = gl.getAttribLocation(pg, 'p'); gl.enableVertexAttribArray(p); gl.vertexAttribPointer(p, 2, gl.FLOAT, false, 0, 0);
    ts.forEach((m, i) => { if(!m) return; gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, m); for(const w of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, w, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); });
    const U = k => gl.getUniformLocation(pg, k), ut = U('t'), uo = U('o'); gl.uniform1i(U('T'), 0); gl.uniform1i(U('Q'), 1); gl.uniform1i(U('S'), 2);
    let ox = 0, oy = 0, t = 0, solto = preso ? 0 : 9, ant = 0, n = 0, soma = 0, baixou = 0; const mb = document.getElementById('modal-back');
    a.passo = dt => { a.t = t += dt; const g = parseFloat(b.style.getPropertyValue('--ry')) || 0, w = parseFloat(b.style.getPropertyValue('--rx')) || 0; ox += (g/9 - ox)*.08; oy += (-w/9 - oy)*.08; gl.viewport(0, 0, cv.width, cv.height); gl.uniform1f(ut, t); gl.uniform2f(uo, ox, oy); gl.drawArrays(gl.TRIANGLES, 0, 3); };
    t = 2; a.passo(0); im.after(cv); requestAnimationFrame(() => cv.classList.add('on')); b.classList.add('gl-on');
    const roda = ms => {
      if(vivo !== a) return; if(!cv.isConnected || !mb || !mb.classList.contains('on') || gl.isContextLost()) return para();
      a.q = requestAnimationFrame(roda); const d = ms - ant; ant = ms; if(document.hidden || a.preso || b.classList.contains('v') || d > 400){ n = soma = 0; return; }
      // depois de nascer de partículas (RC 36.63): 1 s parada e o movimento entra aos poucos em 2 s, para o objeto não parecer que pulou
      solto += d/1000; const f = Math.max(0, Math.min(1, (solto - 1)/2)); a.passo(d/1000*f*f*(3 - 2*f));
      if(++n > 20) soma += d; if(n === 80){ const m = soma/60; n = soma = 0; if(m > 27){ if(baixou++ > 1){ b.classList.remove('gl-on'); para(); return; } cv.width = Math.round(cv.width*.72); cv.height = Math.round(cv.height*.72); } }
    };
    a.q = requestAnimationFrame(roda); return a;
  }
  window.mtVida = { liga, para, programa, agora:() => vivo };
  const det0 = window.openTrophyDetail;
  window.openTrophyDetail = function(id){ const r = det0.apply(this, arguments); try{ const alvo = document.querySelector('#modal-inner .ct-vira');
    if(V[id] && alvo) setTimeout(() => {
      if(cartaAtual74(alvo) && !(window.mt63 && mt63.agora())) liga(id);
    }, 60); else para(); }catch(e){} return r; };
  mtGancho('closeModal', { depois(){ setTimeout(() => { const m = document.getElementById('modal-back'); if(!m || !m.classList.contains('on')) para(); }, 80); } });

  const s = document.createElement('style'); s.id = 'rc3634-vida';
  s.textContent = `
.ct>.cv-gl{position:absolute;inset:0;width:100%;height:100%;opacity:0;transition:opacity .45s,transform .5s cubic-bezier(.2,.7,.3,1)!important}.ct>.cv-gl.on{opacity:1}
.ct-vira.gl-on .cv-fa,.ct-vira.gl-on .cv-sol{display:none}.ct-vira.gl-on .ct-im{animation:none!important}
.ct-vira.cv-lendaria{filter:drop-shadow(0 0 22px rgba(255,196,84,.42))}`;
  document.head.appendChild(s);
})();
