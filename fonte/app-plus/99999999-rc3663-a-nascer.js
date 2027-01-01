// =====================================================================
// RC 36.63 — A CARTA NASCE DE PARTÍCULAS. Teste: testes/ia/rc3663_nascer.py
//  Ao abrir uma conquista nova (pelo aviso ou pela coleção), a imagem da própria carta se forma ponto a ponto. Quanto mais rara, mais etapas:
//  comum: poeira que sobe e assenta · incomum: anel que gira e fecha · rara: a figura em relevo, uma onda e faíscas ·
//  épica: galáxia em espiral, figura girando, raios · lendária: céu inteiro de pontos, volta completa, clarão e chuva dourada · secreta: primeiro um "?".
//  • Nada para baixar: os pontos saem da imagem que a carta já usa. A conta toda é da placa de vídeo; o aparelho só passa a hora.
//  • RC 36.69: a abertura automática segue a preferência do aparelho. Pelas setas, só na primeira vez de cada uma. O palco é escuro em todos
//    os temas: no tema claro os pontos sumiam no branco. "Rever a abertura" repete. Tocar na tela pula. A coleção continua parada.
//  • Aparelho que não acompanha: metade dos pontos; se ainda assim não der, a carta aparece direto. "Reduzir movimento" ou sem placa de vídeo: como era.
//  • A animação da carta aberta (rc3632-w-vida) espera esta acabar. Critérios, datas, XP e avisos não são tocados.
// =====================================================================
(function(){
  'use strict';
  if(typeof document === 'undefined' || !window.MT_CARTAS || typeof window.openTrophyDetail !== 'function') return;
  const C = window.MT_CARTAS, tem = id => (state.trophies || []).includes(id);
  // n pontos · junta: até formar a figura · segura: tempo da figura · pousa: volta a ser carta · resto: faíscas e saída · veu: escurece o fundo · z relevo · giro (radianos)
  const N = {
    comum:{ k:0, n:6500, junta:.80, segura:0, pousa:.22, resto:.45, veu:.985, z:0, giro:0, fa:0, cor:[.86, .92, .95] },
    incomum:{ k:1, n:10000, junta:1.10, segura:.10, pousa:.35, resto:.65, veu:.985, z:.10, giro:.45, fa:60, cor:[1, .74, .52] },
    rara:{ k:2, n:15000, junta:1.35, segura:.55, pousa:.45, resto:.95, veu:.985, z:.26, giro:1.0, fa:190, onda:1, cor:[.66, .84, 1] },
    epica:{ k:3, n:20000, junta:1.85, segura:1.0, pousa:.55, resto:1.25, veu:.985, z:.40, giro:2.2, fa:380, onda:2, raios:.5, cor:[1, .86, .52] },
    lendaria:{ k:4, n:28000, junta:2.50, segura:1.60, pousa:.65, resto:2.30, veu:.985, z:.42, giro:6.2832, fa:820, onda:3, raios:.85, clarao:1, cor:[1, .82, .42] },
    secreta:{ k:5, n:17000, junta:1.35, enigma:1.0, vira:1.0, segura:.35, pousa:.5, resto:1.1, veu:.985, z:.24, giro:1.4, fa:260, onda:1, cor:[.80, .70, 1] } };
  // o relógio da abertura anda mais devagar que o de verdade: LENTO até a carta surgir, SAIDA depois (teste 2: o Marcelo achou rápido)
  const LENTO = .58, SAIDA = .85, dura = p => T3de(p)/LENTO + (total(p) - T3de(p))/SAIDA, T3de = p => pousaEm(p) + p.pousa*.55;
  const pousaEm = p => p.junta + (p.enigma || 0) + (p.vira || 0) + p.segura, total = p => pousaEm(p) + p.pousa + p.resto;

  const VS = `precision highp float;attribute vec4 a;attribute vec3 c;attribute vec4 r;attribute vec2 q;uniform vec2 R,O,S;uniform float t,m,K,D,J,E,V,P0,PD,Z,G,FF;uniform vec3 X;varying vec4 w;
float s(float x){x=clamp(x,0.,1.);return x*x*(3.-2.*x);}float o(float x){x=1.-clamp(x,0.,1.);return 1.-x*x*x;}
void main(){vec3 p;float A=1.,g=1.;
if(m<.5){
 float pousa=s((t-P0)/(PD*.5)),at=.42*r.x*J,e=s((t-at)/(J-at));vec3 F=vec3((a.xy-.5)*S,a.z*Z*S.x*(1.-pousa));
 float an=G*(1.-s((t-J*.45)/(P0+PD*.5-J*.45)));vec3 f=vec3(F.x*cos(an)+F.z*sin(an),F.y,F.z*cos(an)-F.x*sin(an));
 vec3 i;float h=6.2832*r.y;
 if(K<.5)i=vec3((a.x-.5)*S.x*1.12+18.*sin(t*2.+h),S.y*(.62+.45*r.z)-t*S.y*.22,0.);
 else if(K<1.5){float b=h+t*(2.6-1.2*r.z);i=vec3(cos(b)*S.x*(.72+.16*r.z),sin(b)*S.x*.26+S.y*(r.w-.5)*.5,sin(b)*S.x*.5);}
 else if(K<2.5){float b=h+t*1.1,y=r.z*2.-1.,k=sqrt(1.-y*y);i=vec3(cos(b)*k,y,sin(b)*k)*S.x*(1.05+.35*r.w-.25*t);}
 else if(K<3.5){float d=.12+1.05*sqrt(r.z),b=h*.12+floor(r.y*3.)*2.0944+d*5.2+t*(2.3-1.1*d);i=vec3(cos(b)*d*S.x,sin(b)*d*S.x*.42+(r.w-.5)*S.x*.10,sin(b)*d*S.x*.8);}
 else if(K<4.5){float v=s(t/(J*.62)),b;vec2 L=(vec2(r.y,r.z)-.5)*R*1.15;float d=mix(length(L),S.x*(.18+.62*r.w),v);b=atan(L.y,L.x)+v*(4.+3.*r.w);i=vec3(cos(b)*d,sin(b)*d*mix(1.,.55,v),sin(b)*d*.7*v);}
 else{i=vec3(cos(h+t)*S.x*(.5+.8*r.z),sin(h*1.7+t*.8)*S.y*(.3+.5*r.w),sin(h)*S.x*.5);}
 if(K>4.5){float e2=s((t-J-E-.35*r.w*V)/(V*.65));vec3 Q=vec3((q-.5)*S.x*.95,(r.z-.5)*S.x*.10);float b=.5*sin(t*1.3);Q=vec3(Q.x*cos(b)+Q.z*sin(b),Q.y,Q.z*cos(b)-Q.x*sin(b));Q.xy+=2.2*vec2(sin(t*3.+h),cos(t*2.6+h));vec3 M=mix(i,Q,e);float so=sin(3.1416*e2);p=mix(M,f,e2)+vec3(cos(h),sin(h),sin(h*2.))*so*S.x*.30;}
 else p=mix(i,f,e);
 float solto=1.-e;p.xy+=solto*9.*vec2(sin(t*2.7+h*3.),cos(t*2.3+h*2.))+(1.-pousa)*e*1.1*vec2(sin(t*4.+h),cos(t*3.4+h*2.));
 A=s(t/(K>3.5&&K<4.5?.9:.35)-r.x*.5)*(1.-s((t-P0-PD*.45)/(PD*.75)))*mix(1.,.60,e);g=(.75+.55*r.w)*(1.+solto*.55*r.z);w=vec4(mix(mix(c,X,.35*solto),c,e),1.);
 if(K>4.5)w.rgb=mix(w.rgb,X*(.62+.5*r.z),(1.-s((t-J-E)/V))*.85);
}else{
 float u=t-P0-PD*.45-a.w;h2: ;
 float an=r.x*6.2832,v=(.35+1.15*r.y*r.y)*S.x;
 if(r.w<.5){float k=(1.-exp(-2.4*u))/2.4;p=vec3((a.xy-.5)*S+vec2(cos(an),sin(an)-.35)*v*k*1.9+vec2(0.,S.x*.34*u*u),0.);A=step(0.,u)*(1.-s(u/(.55+.75*r.z)));}
 else{p=vec3((r.x-.5)*R.x*1.05+16.*sin(u*2.+an),-O.y-10.+u*(.20+.22*r.y)*R.y,0.);A=step(0.,u)*s(u*4.)*(1.-s((u-1.1)/.9));}
 g=.7+1.1*r.z;w=vec4(mix(X,vec3(1.),.45*r.y),1.);A*=.55+.45*sin(u*17.+an);
}
 float d=S.x*3.4,z=d/(d-p.z);vec2 y=(O+p.xy*z)/R*2.-1.;gl_Position=vec4(y.x,-y.y,0.,1.);gl_PointSize=max(1.,FF*g*z*D);w.a=max(0.,A);}`.replace('h2: ;', '');
  const FS = 'precision mediump float;varying vec4 w;void main(){float d=length(gl_PointCoord-.5)*2.;float k=smoothstep(1.,.25,d);gl_FragColor=vec4(w.rgb*w.a*k,0.);}';

  // ---------- pontos: mais onde a imagem tem luz e contorno, para a figura aparecer no escuro ----------
  const azar = a => () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0)/4294967296; };
  function pontos(im, p){
    const W = 220, H = 308, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const x = cv.getContext('2d', { willReadFrequently:true }); x.drawImage(im, 0, 0, W, H); const d = x.getImageData(0, 0, W, H).data, L = new Float32Array(W*H); for(let i = 0; i < W*H; i++) L[i] = (d[i*4]*.3 + d[i*4 + 1]*.59 + d[i*4 + 2]*.11)/255;
    const ac = new Float32Array(W*H); let s = 0; for(let j = 0; j < H; j++) for(let i = 0; i < W; i++){ const k = j*W + i, e = Math.abs(L[k] - L[k + (i < W - 1 ? 1 : 0)]) + Math.abs(L[k] - L[k + (j < H - 1 ? W : 0)]); s += (.05 + L[k]*.75 + Math.min(.6, e*3.2))*(j > H*.66 ? .45 : 1); ac[k] = s; }
    const r = azar(4177), T = p.n + p.fa, B = new Float32Array(T*13); let Q = null;
    if(p.enigma){ const c = document.createElement('canvas'); c.width = c.height = 120; const g = c.getContext('2d', { willReadFrequently:true }); g.font = '900 128px Archivo, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff'; g.fillText('?', 60, 66); const D = g.getImageData(0, 0, 120, 120).data; Q = []; for(let i = 0; i < 14400; i++) if(D[i*4 + 3] > 120) Q.push(i); }
    for(let n = 0; n < T; n++){ const o = n*13; let u = r(), v = r(), z = 0, sd = 0, R = 1, G = 1, A = 1;
      if(n < p.n){ const q = r()*s; let a = 0, b = W*H - 1; while(a < b){ const m = (a + b) >> 1; ac[m] < q ? a = m + 1 : b = m; } const i = a % W, j = a/W | 0; u = (i + r())/W; v = (j + r())/H; const cx = (u - .5)*2, cy = (v - .42)*2; z = (L[a] - .38)*.75 + .42*Math.max(0, 1 - cx*cx*1.3 - cy*cy) - .12; const f = 1.12; R = Math.min(1, d[a*4]/255*f + .03); G = Math.min(1, d[a*4 + 1]/255*f + .03); A = Math.min(1, d[a*4 + 2]/255*f + .03); }
      else { const l = r(); if(l < .5){ u = l < .25 ? 0 : 1; } else v = l < .75 ? 0 : 1; }
      const chuva = n >= p.n && p.k === 4 && r() < .45; if(n >= p.n) sd = chuva ? r()*.9 : r()*.12;
      B.set([u, v, z, sd, R, G, A, r(), r(), r(), n >= p.n ? (chuva ? .9 : .1) : r()], o); if(Q){ const i = Q[r()*Q.length | 0]; B[o + 11] = (i % 120 + r())/120; B[o + 12] = ((i/120 | 0) + r())/120; } }
    return B; }

  let vivo = null;
  const fim = (a, mostra) => { if(!a || a.morto) return; a.morto = 1; cancelAnimationFrame(a.q); if(vivo === a) vivo = null; if(a.pv) a.pv.then(v => { if(v) v.preso = false; }); if(mostra !== 0 && a.b.isConnected) surge(a); a.b.classList.remove('cp-nasce'); a.ov.classList.add('sai'); setTimeout(() => { try{ const e = a.gl && a.gl.getExtension('WEBGL_lose_context'); if(e) e.loseContext(); }catch(e){} a.ov.remove(); }, 380); if(a.b.isConnected && window.mtVida) setTimeout(() => { if(!vivo && cartaAtual74(a.b) && !(mtVida.agora() && mtVida.agora().cv.isConnected)) mtVida.liga(a.id); }, 60); };
  function surge(a){ if(a.surgiu) return; a.surgiu = 1; const b = a.b; b.classList.remove('nova', 'cp-nasce'); if(b.classList.contains('v')) b.click(); b.classList.add('cp-surge', 'cp-' + a.r); setTimeout(() => b.classList.add('brilha'), 160); setTimeout(() => b.classList.remove('cp-surge', 'cp-' + a.r), 1300); a.ov.classList.add('luz'); }
  function nasce(id){
    const b = document.querySelector('#modal-inner .ct-vira'), r = C[id] && C[id][0], p = N[r], im = b && b.querySelector('.ct-gi>.ct:not(.ct-vs)>.ct-im'); if(!p || !im || !mtAnimaCarta69() || document.hidden) return false;
    if(vivo) fim(vivo, 0); if(window.mtVida) mtVida.para(); const cv = document.createElement('canvas'), gl = cv.getContext('webgl', { alpha:true, premultipliedAlpha:true, antialias:false, depth:false, powerPreference:'low-power', failIfMajorPerformanceCaveat:!window.__mtTeste }); if(!gl) return false;
    const ov = document.createElement('div'); ov.className = 'cp-ov cp-n-' + r; ov.setAttribute('aria-hidden', 'true'); const T3 = T3de(p); ov.style.cssText = `--v:${p.veu};--t3:${T3.toFixed(2)}s;--jt:${(p.junta*.7/LENTO).toFixed(2)}s;--c:rgb(${p.cor.map(x => Math.round(x*255)).join()})`;
    ov.innerHTML = `<i class="cp-veu"></i>${p.raios ? `<i class="cp-ra" style="--o:${p.raios}"></i>` : ''}`; ov.appendChild(cv); ov.insertAdjacentHTML('beforeend', `${p.clarao ? '<i class="cp-cl"></i>' : ''}${'<i class="cp-on"></i>'.repeat(p.onda || 0)}${p.k > 0 ? '<span class="cp-pu">Toque para pular</span>' : ''}`); [...ov.querySelectorAll('.cp-on')].forEach((e, i) => e.style.setProperty('--i', i));
    const a = vivo = { id, r, b, ov, cv, gl, q:0, t:0, n:p.n, p, T3, T:total(p) }; b.classList.add('cp-nasce'); b.classList.remove('brilha');
    const pronta = im.complete && im.naturalWidth ? Promise.resolve(im) : new Promise((ok, no) => { im.addEventListener('load', () => ok(im), { once:true }); im.addEventListener('error', no, { once:true }); setTimeout(no, 2500); });
    // a carta que vai aparecer é montada já, escondida e parada no primeiro quadro: os pontos saem dela, então nada muda de lugar quando ela surge
    pronta.then(() => vivo === a && cartaAtual74(b) && window.mtVida ? Promise.race([a.pv = mtVida.liga(id, 1).catch(() => null), new Promise(r => setTimeout(r, 1800))]) : null).then(v => { if(vivo !== a || !cartaAtual74(b)) return fim(a, 0); a.vida = v && v === mtVida.agora() ? v : null; monta(a, im); }).catch(() => fim(a)); return true; }
  function monta(a, im){
    const { gl, p, cv, ov, b } = a, pg = gl.createProgram(); for(const [k, s] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]]){ const h = gl.createShader(k); gl.shaderSource(h, s); gl.compileShader(h); if(!gl.getShaderParameter(h, gl.COMPILE_STATUS) && !gl.isContextLost()){ console.log('carta nasce:', gl.getShaderInfoLog(h)); return fim(a); } gl.attachShader(pg, h); }
    gl.linkProgram(pg); if(!gl.getProgramParameter(pg, gl.LINK_STATUS)) return fim(a); gl.useProgram(pg); let B; try{ if(a.vida) a.vida.passo(0); B = pontos(a.vida ? a.vida.cv : im, p); }catch(e){ console.log('carta nasce:', e); return fim(a); }
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, B, gl.STATIC_DRAW); [['a', 4, 0], ['c', 3, 16], ['r', 4, 28], ['q', 2, 44]].forEach(([n, k, o]) => { const l = gl.getAttribLocation(pg, n); if(l < 0) return; gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, k, gl.FLOAT, false, 52, o); });
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.clearColor(0, 0, 0, 0);
    document.body.appendChild(ov); const W = innerWidth, H = innerHeight, dpr = escalaCarta74(W,H,devicePixelRatio); cv.width = Math.round(W*dpr); cv.height = Math.round(H*dpr); gl.viewport(0, 0, cv.width, cv.height);
    const U = {}, u = (n, ...v) => { const l = U[n] || (U[n] = gl.getUniformLocation(pg, n)); if(l) gl['uniform' + v.length + 'f'](l, ...v); }; u('R', W, H); u('K', p.k); u('D', dpr); u('J', p.junta); u('E', p.enigma || 0); u('V', p.vira || .001); u('P0', pousaEm(p)); u('PD', p.pousa); u('Z', p.z); u('G', p.giro); u('X', ...p.cor);
    const mb = document.getElementById('modal-back'); let S = 0;
    const desenha = () => { const k = (a.vida && a.vida.cv.isConnected ? a.vida.cv : im).getBoundingClientRect(); if(!k.width) return; const x = k.left + k.width/2, y = k.top + k.height/2; u('O', x, y); u('S', k.width, k.height); if(S !== k.width){ S = k.width; ov.style.setProperty('--x', x + 'px'); ov.style.setProperty('--y', y + 'px'); ov.style.setProperty('--w', k.width + 'px'); } u('t', a.t); u('FF', Math.max(1.7, Math.sqrt(k.width*k.height/p.n)*1.02)); gl.clear(gl.COLOR_BUFFER_BIT); u('m', 0); gl.drawArrays(gl.POINTS, 0, a.n); if(p.fa && a.t > a.T3 - .5){ u('m', 1); gl.drawArrays(gl.POINTS, p.n, p.fa); } }; a.desenha = desenha;
    let ant = 0, c = 0, soma = 0, corte = 0; const roda = ms => { if(a.morto) return; if(!b.isConnected || !mb || !mb.classList.contains('on') || gl.isContextLost()) return fim(a, 0); if(innerWidth !== W || innerHeight !== H) return fim(a); a.q = requestAnimationFrame(roda); if(document.hidden || a.segura){ ant = 0; return; } const d = ant ? ms - ant : 0; ant = ms; a.t += Math.min(.05, d/1000)*(a.t < a.T3 ? LENTO : SAIDA);
      if(d && ++c > 4){ soma += d; if(c === 18){ const m = soma/14; c = soma = 0; if(m > 42){ if(corte++) return fim(a); a.n = Math.round(a.n*.5); } } }
      if(a.t >= a.T3) surge(a); if(a.vida && a.t > pousaEm(p) + p.pousa*1.3) a.vida.preso = false; if(a.t >= a.T) return fim(a); desenha(); };
    // tocar no ✕ fecha a carta na hora; em qualquer outro lugar, pula a abertura
    const xis = e => [...mb.querySelectorAll('.jan-x')].find(q => { const k = q.getBoundingClientRect(); return e.clientX >= k.left - 4 && e.clientX <= k.right + 4 && e.clientY >= k.top - 4 && e.clientY <= k.bottom + 4; });
    ov.addEventListener('click', e => { const q = xis(e); if(q){ fim(a, 0); q.click(); } });
    ov.addEventListener('pointerdown', e => { if(xis(e)) return; e.preventDefault(); if(a.t < a.T3 - .12) fim(a); }); { const q = mb && mb.querySelector('.jan-x'), k = q && q.getBoundingClientRect(); if(k && k.width) ov.insertAdjacentHTML('beforeend', `<svg class="cp-x" style="left:${k.left + k.width/2 - 20}px;top:${k.top + k.height/2 - 20}px" viewBox="0 0 40 40"><circle cx="20" cy="20" r="19" fill="rgba(255,255,255,.10)"/><path d="M14 14l12 12M26 14 14 26" stroke="#fff" stroke-width="2.2" stroke-linecap="round"/></svg>`); }
    requestAnimationFrame(() => ov.classList.add('on')); a.q = requestAnimationFrame(roda); }

  // ---------- quando toca ----------
  const det0 = window.openTrophyDetail; window.openTrophyDetail = function(id){ if(vivo) fim(vivo, 0); const mo = document.getElementById('modal-back'), setas = !!(mo && mo.classList.contains('on') && document.querySelector('#modal-inner .ct-vira')); const r = det0.apply(this, arguments); try{ const b = document.querySelector('#modal-inner .ct-vira'); if(b && C[id] && tem(id) && !b.dataset.cp){ b.dataset.cp = '1'; if(mtAnimaCarta69()){
      botao(b, id);
      if(mtAbertura69(vista(id),setas) && nasce(id)) vista(id,true);
    } } }catch(e){ console.log('carta nasce:', e); } return r; };
  // cartas cuja abertura já tocou neste aparelho; '*' = não tocar sozinha (usado nos testes)
  function vista(id, salvar){
    try{
      const k = 'mt_cartas_vistas';
      const v = JSON.parse(localStorage.getItem(k) || '[]');
      if(v === '*') return '*';
      if(v.includes(id)) return true;
      if(salvar) localStorage.setItem(k, JSON.stringify(v.concat(id)));
      return false;
    }catch(e){ return true; }
  }
  function botao(b, id){ const d = b.parentNode.querySelector('.ct-dica'); if(!d) return; const l = document.createElement('div'); l.className = 'cp-li'; d.replaceWith(l); l.appendChild(d); const n = document.createElement('button'); n.type = 'button'; n.className = 'cp-re'; n.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4.5 12a7.5 7.5 0 1 0 2.4-5.5M4.5 4.5v4h4"/></svg>Rever a abertura'; n.onclick = () => { if(!vivo && nasce(id)) vista(id,true); }; l.appendChild(n); }
  mtGancho('closeModal', { depois(){ if(vivo) setTimeout(() => { const m = document.getElementById('modal-back'); if(vivo && (!m || !m.classList.contains('on'))) fim(vivo, 0); }, 60); } });
  if(MT_POUCO_MOV.addEventListener) MT_POUCO_MOV.addEventListener('change', e => {
    if(!e.matches) return;
    if(vivo) fim(vivo, 0);
    if(window.mtVida) mtVida.para();
    const b = document.querySelector('#modal-inner .ct-vira');
    if(b){
      b.classList.add('ct-parada69');
      b.classList.remove('gl-on','cv','toca');
      const replay = b.parentNode.querySelector('.cp-re');
      if(replay) replay.remove();
    }
  });
  window.mt63 = { pontos, dura, nasce, agora:() => vivo, N, total, pousaEm };

  const s = document.createElement('style'); s.id = 'rc3663-nascer'; s.textContent = `
.ct-vira.cp-nasce{opacity:0!important;animation:none!important}.ct-vira.cp-surge{animation:cpSurge .7s ease-out both!important}.ct-vira.cp-epica.cp-surge,.ct-vira.cp-lendaria.cp-surge{animation-duration:.9s!important}
@keyframes cpSurge{from{opacity:0}to{opacity:1}}
.cp-ov{position:fixed;inset:0;z-index:100050;overflow:hidden;touch-action:none;transition:opacity .35s}.cp-ov.sai{opacity:0;pointer-events:none}.cp-ov.luz{pointer-events:none}.cp-ov canvas{position:absolute;inset:0;width:100%;height:100%}.cp-ov i{position:absolute;display:block;pointer-events:none}
.cp-pu{position:absolute;left:0;right:0;bottom:calc(26px + env(safe-area-inset-bottom));text-align:center;font-size:13px;color:rgba(235,240,255,.72);opacity:0}.cp-ov.on .cp-pu{animation:cpPu .6s ease-out 1.8s both}.cp-ov.luz .cp-pu{display:none}@keyframes cpPu{to{opacity:1}}
.cp-x{position:absolute;width:40px;height:40px;opacity:0;transition:opacity .4s}.cp-ov.on .cp-x{opacity:.8}.cp-ov.luz .cp-x{opacity:0}
.cp-veu{inset:0;background:#04060f;background:radial-gradient(circle at var(--x,50%) var(--y,42%),#141b30,#070b17 46%,#04060f 78%);opacity:0;transition:opacity .35s}.cp-ov.on .cp-veu{opacity:var(--v)}.cp-ov.luz .cp-veu{opacity:0;transition-duration:1s}
.cp-ra{left:var(--x);top:var(--y);width:calc(var(--w)*3.4);height:calc(var(--w)*3.4);margin:calc(var(--w)*-1.7) 0 0 calc(var(--w)*-1.7);opacity:0;background:repeating-conic-gradient(from 0deg,transparent 0 9deg,var(--c) 14deg,transparent 19deg 30deg);-webkit-mask:radial-gradient(closest-side,#0000 12%,#000 30%,#0000 96%);mask:radial-gradient(closest-side,#0000 12%,#000 30%,#0000 96%)}
.cp-ov.on .cp-ra{animation:cpRaio 9s linear both,cpAcende 1.1s ease-out var(--jt) both}.cp-ov.luz .cp-ra{animation:cpRaio 9s linear both,cpApaga .9s ease-out both}@keyframes cpRaio{to{transform:rotate(70deg)}}@keyframes cpAcende{from{opacity:0}to{opacity:calc(var(--o)*.36)}}@keyframes cpApaga{from{opacity:calc(var(--o)*.36)}to{opacity:0}}
.cp-on{left:var(--x);top:var(--y);width:var(--w);height:var(--w);margin:calc(var(--w)/-2) 0 0 calc(var(--w)/-2);border-radius:50%;border:2px solid var(--c);opacity:0}.cp-ov.luz .cp-on{animation:cpOnda .95s cubic-bezier(.15,.7,.3,1) calc(var(--i)*.14s) both}@keyframes cpOnda{from{opacity:.85;transform:scale(.35)}to{opacity:0;transform:scale(2.5)}}
.cp-cl{left:var(--x);top:var(--y);width:calc(var(--w)*3.6);height:calc(var(--w)*3.6);margin:calc(var(--w)*-1.8) 0 0 calc(var(--w)*-1.8);opacity:0;background:radial-gradient(closest-side,#fffdf2,#ffe9a8d9 22%,#ffc94c55 48%,#ffc94c00)}.cp-ov.luz .cp-cl{animation:cpClarao .9s ease-out both}@keyframes cpClarao{0%{opacity:0;transform:scale(.3)}16%{opacity:.95}to{opacity:0;transform:scale(1)}}
.cp-li{display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:0 14px;margin-top:4px}.cp-li .ct-dica{margin:0}.cp-re{display:inline-flex;align-items:center;gap:6px;min-height:44px;padding:0 6px;border:0;background:none;color:var(--primary);font:inherit;font-size:13px;font-weight:700}.cp-re svg{width:16px;height:16px;fill:none;stroke:currentColor;stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round}`;
  document.head.appendChild(s);
})();
