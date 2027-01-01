// RC 36.18 — Etapa D, parte 2.
//  • Início: recuperação em um cartão curto e a próxima conquista em "Seu progresso".
//  • Metas do mês e Medalhas: medalhas desenhadas no lugar dos textos e explicações recolhidas.
//  • Comunidade: toque duplo curte; de novo, tira a curtida (RC 36.23).
//  • Conquista especial de pedido de casamento: desde a RC 36.62, duas alianças lisas em 3D (fonte/arte/historia/alianca62.py). O anel antigo continua em medalhas/pedido*.webp.
(function(){
  if(window.mt3618) return;
  const $id = i => document.getElementById(i), parado = () => { try{ return matchMedia('(prefers-reduced-motion: reduce)').matches; }catch(e){ return false; } };

  // ---------- anel do pedido ----------
  const N = 48, LADO = 340, COL = 8; let giro = null, foto = null;
  const carrega = u => { const i = new Image(); i.decoding = 'async'; i.src = u; return i; };
  const ok = i => i && i.complete && i.naturalWidth > 0;
  // brilho de estrela que nasce e some sobre a pedra
  function faisca(g, x, y, r, a){ if(a <= .02) return; g.save(); g.translate(x, y); g.globalCompositeOperation = 'lighter';
    const c = g.createRadialGradient(0, 0, 0, 0, 0, r*.5); c.addColorStop(0, `rgba(255,250,235,${a})`); c.addColorStop(1, 'rgba(255,230,190,0)'); g.fillStyle = c; g.globalAlpha = .55; g.fillRect(-r, -r, 2*r, 2*r); g.globalAlpha = 1;
    [[r, .018*r], [r*.7, .018*r]].forEach((v, k) => { g.beginPath(); if(k){ g.moveTo(0, -v[0]); g.quadraticCurveTo(0, 0, v[1], 0); g.quadraticCurveTo(0, 0, 0, v[0]); g.quadraticCurveTo(0, 0, -v[1], 0); g.quadraticCurveTo(0, 0, 0, -v[0]); }
      else{ g.moveTo(-v[0], 0); g.quadraticCurveTo(0, 0, 0, v[1]); g.quadraticCurveTo(0, 0, v[0], 0); g.quadraticCurveTo(0, 0, 0, -v[1]); g.quadraticCurveTo(0, 0, -v[0], 0); } g.fillStyle = `rgba(255,252,244,${a})`; g.fill(); });
    g.restore(); }
  const desenho = { desenha(g, cx, cy, u, t){
    if(!giro){ giro = carrega('./medalhas/alianca-giro.webp'); foto = carrega('./medalhas/alianca.webp'); }
    const e = Math.max(0, Math.min(1, (t - .7)/1.5)), s = 1 - Math.pow(1 - e, 3); if(s <= 0) return;
    const L = 640*u*(.82 + .18*s), x = cx - L/2, y = cy - L/2 - 14*u;
    g.save(); const h = g.createRadialGradient(cx, cy - 210*u, 0, cx, cy - 120*u, 520*u); h.addColorStop(0, `rgba(255,226,186,${.20*s})`); h.addColorStop(.35, `rgba(255,150,160,${.10*s})`); h.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = h; g.fillRect(cx - 540*u, cy - 660*u, 1080*u, 1080*u);
    g.globalAlpha = s; g.imageSmoothingQuality = 'high';
    // vai e volta devagar, com passagem suave entre um quadro e o seguinte
    const f = (N-1)*(.5 - .5*Math.cos((t - .7)*.82)), i = Math.floor(f), m = f - i;
    const quadro = (k, a) => { if(k > N-1) k = N-1; g.globalAlpha = a; g.drawImage(giro, (k%COL)*LADO, Math.floor(k/COL)*LADO, LADO, LADO, x, y, L, L); };
    if(ok(giro)){ quadro(i, s); if(m > .03) quadro(i+1, s*m); } else if(ok(foto)) g.drawImage(foto, x, y, L, L);
    g.restore();
    const B = [[.12,-.29,2.9,0],[-.22,-.23,3.7,1.3],[.37,-.06,4.3,2.6],[-.42,.04,5.1,3.9],[-.06,.25,4.7,.7]];
    B.forEach(b => { const q = ((t + b[3]) % b[2])/b[2], a = q < .22 ? Math.sin(q/.22*Math.PI) : 0; faisca(g, cx + b[0]*L, cy - 14*u + b[1]*L, (70 + 40*a)*u, a*s); });
  } };
  window.mt3618Anel = emo => /💍/.test(String(emo || '💍')) ? desenho : null;
  // prepara as imagens antes de abrir, para o primeiro quadro já ter o anel
  ['saPalco', 'openMinhaConquistaShare', 'showSpecialReveal'].forEach(f => { const antes = window[f]; if(typeof antes !== 'function') return;
    window[f] = function(){ if(!giro){ giro = carrega('./medalhas/alianca-giro.webp'); foto = carrega('./medalhas/alianca.webp'); } return antes.apply(this, arguments); }; });
  setTimeout(() => { try{ if(state.specialTrophy && !giro && !(navigator.connection && navigator.connection.saveData)){ giro = carrega('./medalhas/alianca-giro.webp'); foto = carrega('./medalhas/alianca.webp'); } }catch(e){} }, 12000);

  // ---------- metas do mês ----------
  function mes(){
    const mi = $id('modal-inner'); if(!mi || mi.querySelector('.mt3618-mes')) return;
    const h = mi.querySelector('h3'); if(!h || !/degraus/i.test(mi.textContent)) return; const cab = h.parentElement; cab.classList.add('mt3618-mes');
    let ev = null; try{ ev = eventoPrincipal(); }catch(e){}
    const ic = h.previousElementSibling; if(ic) ic.outerHTML = `<div class="mt3618-emblema">${ev && ev.nome && h.textContent.includes(ev.nome) ? medalSvg('ev_' + ev.arte, '', '', 'especial') : medalSvg('medal')}</div>`;
    const ps = [...mi.querySelectorAll(':scope > p')], bloco = mi.querySelector('.mt357e-mensal'), notas = bloco ? [...bloco.querySelectorAll(':scope > small')] : [];
    const regra = ps.find(p => /3 degraus/.test(p.textContent)); const juntar = [regra, ...notas].filter(Boolean);
    if(juntar.length){ const d = document.createElement('details'); d.className = 'mt3618-como mt3618-como-mes'; d.innerHTML = '<summary>Como funcionam as metas e o XP</summary>' + juntar.map(e => `<p>${e.innerHTML}</p>`).join(''); juntar.forEach(e => e.remove());
      const lista = mi.querySelector('[style*="overflow-y"]'); (lista || mi.lastElementChild).insertAdjacentElement(lista ? 'afterend' : 'beforebegin', d); }
    const lista = mi.querySelector('[style*="overflow-y"]'); if(lista){ lista.style.maxHeight = 'none'; lista.style.overflow = 'visible'; lista.insertAdjacentHTML('beforebegin', '<div class="mt-sec mt3618-sec">Metas do mês</div>'); }
    mi.querySelectorAll('.trophy span').forEach(s => { const m = /^\s*(🥉|🥈|🥇)\s*([\d.,]+)\s*$/.exec(s.textContent); if(!m) return; const n = { '🥉':'bronze', '🥈':'prata', '🥇':'ouro' }[m[1]];
      const ganho = s.style.background && s.style.background !== 'transparent'; s.removeAttribute('style'); s.className = 'mt3618-deg' + (ganho ? ' on' : ''); s.innerHTML = `<i class="mt3618-disco ${n}">${ganho ? '✓' : ''}</i><b>${m[2]}</b>`; s.setAttribute('aria-label', `${n}: ${m[2]}${ganho ? ', alcançado' : ''}`); });
  }
  function medalhas(){ const mi = $id('modal-inner'); if(!mi) return;
    mi.querySelectorAll('.mt357e-hist-l .mt357e-nivel').forEach(e => { const n = (/nv-(bronze|prata|ouro)/.exec(e.className) || [])[1]; if(!n || e.previousElementSibling) return; e.insertAdjacentHTML('beforebegin', `<img class="mt3618-hmed" src="./medalhas/3/mes-${n}.webp" alt="" width="52" height="52" loading="lazy">`); e.parentElement.appendChild(e); }); }
  if(typeof mtGancho === 'function'){ mtGancho('openMonthly', { depois(){ mes(); mtLogo(mes, 0); } }); mtGancho('openMedals', { depois(){ medalhas(); mtLogo(medalhas, 0); } }); }

  // ---------- Início ----------
  let _px = null, _pxEm = 0; const proxima = () => { if(Date.now() - _pxEm > 700){ _px = window.mt357eProxima ? mt357eProxima() : null; _pxEm = Date.now(); } return _px; };   // era calculada três vezes a cada abertura do Início
  // 36.49 teste 2: "10K em uma corrida" conta quilômetros; sem a unidade parecia faltar 3 corridas
  const un = (t, x) => /\d\s*k\b/i.test(t.name) && x.alvo === parseFloat((/(\d+)\s*k\b/i.exec(t.name) || [])[1]) ? ' km' : '';
  function inicio(){
    try{ // próxima conquista, com a medalha
      const c = $id('home-evo'); if(!c) return; const velho = c.querySelector('.mt3618-prox'); const x = proxima(); if(velho) velho.remove(); if(!x) return;
      const t = TROPHIES.find(y => y.id === x.id); if(!t || !c.querySelector('.sp-l')) return; const f = n => (Math.round(n*10)/10).toLocaleString('pt-BR');
      c.insertAdjacentHTML('beforeend', `<button type="button" class="sp-l mt3618-prox" onclick="openTrophyDetail('${t.id}')">${mtSeloProx(t, x.atual, x.alvo)}<span class="sp-t"><small>Próxima conquista</small><b>${mtEsc(t.name)}</b><small class="px-f">${x.alvo - x.atual > 0 ? `${x.alvo - x.atual === 1 ? 'Falta' : 'Faltam'} ${f(x.alvo - x.atual)}${un(t, x)} · ` : ''}${f(x.atual)} de ${f(x.alvo)}${un(t, x)}</small></span><span class="sp-v" aria-hidden="true">›</span></button>`);
    }catch(e){}
  }
  if(typeof mtGancho === 'function'){ mtGancho('renderHome', { depois(){ inicio(); mtLogo(inicio, 60); } }); mtGancho('goTab', { depois(t){ if(t === 'home') mtLogo(inicio, 60); } }); }

  // recordes: distância vinda do GPS aparecia com todas as casas decimais (6.166666… km)
  if(typeof mtGancho === 'function') mtGancho('renderRecords', { depois(){ document.querySelectorAll('.rec-val').forEach(e => { const t = e.textContent, n = t.replace(/\d+\.\d{3,}/g, x => (Math.round(+x*100)/100).toLocaleString('pt-BR')); if(n !== t) e.textContent = n; }); } });

  // ---------- comunidade: toque duplo ----------
  let ult = null, espera = null, liberado = false;
  function curte(post, x, y){
    const b = post.querySelector('.soc-acao[onclick^="socUiCurtir("]'); if(!b) return; const tira = b.classList.contains('on'); b.click();   // RC 36.23: dois toques de novo tiram a curtida
    const c = document.createElement('span'); c.className = 'mt3618-coracao' + (tira ? ' tira' : ''); c.setAttribute('aria-hidden', 'true'); c.style.left = x + 'px'; c.style.top = y + 'px';
    c.innerHTML = '<svg viewBox="0 0 24 24" width="96" height="96"><path d="M12 20.6S3.4 15.5 3.4 9.3A4.7 4.7 0 0 1 12 6.7a4.7 4.7 0 0 1 8.6 2.6c0 6.2-8.6 11.3-8.6 11.3Z"' + (tira ? ' fill="rgba(10,18,26,.35)" stroke="#fff" stroke-width="1.6"/>' : ' fill="#ff4d6d" stroke="#fff" stroke-width="1.1"/>') + '</svg>';
    document.body.appendChild(c); setTimeout(() => c.remove(), parado() ? 500 : 900); try{ mtVibrar && mtVibrar(18); }catch(e){}
  }
  document.addEventListener('click', e => {
    if(liberado) return; const post = e.target.closest && e.target.closest('.soc-post'); if(!post){ ult = null; return; }
    const foto = e.target.closest('.soc-foto'); if(!foto && e.target.closest('button,a,input,textarea,footer,header')) return;
    const agora = Date.now();
    if(ult && ult.post === post && agora - ult.t < 320 && Math.hypot(e.clientX - ult.x, e.clientY - ult.y) < 60){ clearTimeout(espera); espera = null; ult = null; e.preventDefault(); e.stopPropagation(); curte(post, e.clientX, e.clientY); return; }
    ult = { post, t:agora, x:e.clientX, y:e.clientY };
    // na foto, um toque só amplia: espera um instante para saber se vem o segundo (teclado e leitor de tela abrem na hora)
    if(foto && e.detail){ e.preventDefault(); e.stopPropagation(); clearTimeout(espera); espera = setTimeout(() => { espera = null; if(!foto.isConnected) return; liberado = true; try{ foto.click(); }finally{ liberado = false; } }, 320); }
  }, true);

  const s = document.createElement('style'); s.textContent = `
.mt3618-coracao{position:fixed;z-index:9999;pointer-events:none;transform:translate(-50%,-50%);filter:drop-shadow(0 6px 16px rgba(0,0,0,.35));animation:mt3618c .9s cubic-bezier(.2,1.3,.4,1) both}
@keyframes mt3618c{0%{opacity:0;transform:translate(-50%,-50%) scale(.2) rotate(-12deg)}22%{opacity:1;transform:translate(-50%,-50%) scale(1.12) rotate(4deg)}40%{transform:translate(-50%,-50%) scale(1)}70%{opacity:1}100%{opacity:0;transform:translate(-50%,-92%) scale(1)}}
.mt3618-coracao.tira{animation-name:mt3618t}@keyframes mt3618t{0%{opacity:0;transform:translate(-50%,-50%) scale(1.1)}20%{opacity:1;transform:translate(-50%,-50%) scale(1)}100%{opacity:0;transform:translate(-50%,-30%) scale(.55)}}
@media (prefers-reduced-motion:reduce){.mt3618-coracao{animation:none}}
.soc-post .soc-foto,.soc-post .soc-leg{touch-action:manipulation}
.cq-eterna-emo img{display:block;margin:-4px auto -2px;width:148px;height:148px;filter:drop-shadow(0 8px 20px rgba(0,0,0,.35))}
.mt3618-emblema{width:124px;height:124px;margin:0 auto 4px}.mt3618-emblema svg{width:100%;height:100%;filter:drop-shadow(0 8px 18px rgba(0,0,0,.32))}
.mt3618-mes h3{font-size:24px!important}
.mt3618-sec{margin:18px 0 0}
.mt3618-como{margin-top:8px;font-size:13px;color:var(--text-dim)}.mt3618-como summary{cursor:pointer;min-height:36px;display:flex;align-items:center;font-weight:600;color:var(--text);list-style:none}.mt3618-como summary::-webkit-details-marker{display:none}
.mt3618-como summary::after{content:'';width:7px;height:7px;margin:-3px 0 0 8px;border-right:2px solid currentColor;border-bottom:2px solid currentColor;transform:rotate(45deg)}.mt3618-como[open] summary::after{transform:rotate(225deg);margin-top:3px}
.mt3618-como p{margin:2px 0 8px;line-height:1.5;text-align:left}
.mt3618-como-mes{margin-top:14px;padding:4px 14px;border:1px solid var(--border);border-radius:16px}
.mt357e-degraus{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-top:12px}
.mt357e-deg,.mt357e-deg.on.nv-bronze,.mt357e-deg.on.nv-prata,.mt357e-deg.on.nv-ouro{display:flex;flex-direction:column;align-items:center;gap:0;padding:4px 2px;border:0;border-radius:14px;background:none;color:var(--text-dim)}
.mt357e-deg img{width:64px;height:64px;filter:grayscale(.75) brightness(1.1);opacity:.55}.mt357e-deg.on img{filter:drop-shadow(0 3px 8px rgba(0,0,0,.3));opacity:1}
.mt357e-deg b{font-size:13px;color:var(--text)}.mt357e-deg small{margin:0!important}
.mt3618-deg{display:inline-flex;align-items:center;gap:4px;padding:2px 10px 2px 2px;border-radius:99px;font-size:13px;color:var(--text-dim)}.mt3618-deg b{font-weight:700}
.mt3618-disco{display:grid;place-items:center;width:22px;height:22px;border-radius:50%;font:800 12px/1 inherit;font-style:normal;color:#1a1208;box-shadow:inset 0 0 0 2px rgba(0,0,0,.18),inset 0 2px 3px rgba(255,255,255,.55)}
.mt3618-disco.bronze{background:linear-gradient(160deg,#eab183,#a9622e)}.mt3618-disco.prata{background:linear-gradient(160deg,#f3f6fa,#98a3b3)}.mt3618-disco.ouro{background:linear-gradient(160deg,#ffe7a0,#d29a22)}
.mt3618-deg.on{background:var(--tint-primary);color:var(--text)}
.mt3618-hmed{flex:none;width:52px;height:52px}.mt357e-hist-l .mt357e-nivel{flex:none}
#home-evo .mt3618-pm{flex:none;width:44px;height:44px;margin:-2px -4px -2px -2px}.mt3618-pm .tbadge{display:block;width:44px;height:44px}
.mt3618-pb{display:block;height:6px;border-radius:99px;background:var(--surface-2);overflow:hidden;margin-top:6px}.mt3618-pb i{display:block;height:100%;border-radius:99px;background:var(--cheio,var(--primary))}
/* recuperação no Início: nota, situação e o que fazer; o resto fica em Detalhes */
#home-pront .mt36r-card{display:grid;grid-template-columns:auto 1fr;column-gap:14px;align-items:center}
#home-pront .mt36r-cab{display:contents}#home-pront .mt36r-cab>svg{grid-row:1/3}#home-pront .mt36r-tit{align-self:end}#home-pront .mt36r-rec{grid-column:2;margin:0;align-self:start}
#home-pront .mt36r-rec b{font-weight:500;font-size:14px;color:var(--text)}
#home-pront .mt36r-card[data-faixa="boa"] .mt36r-rec p,#home-pront .mt36r-card[data-faixa="otima"] .mt36r-rec p,#home-pront .mt36r-cob,#home-pront .mt3618-cf[data-c="ok"]{display:none}
#home-pront .mt36r-card>*:not(.mt36r-cab):not(.mt36r-rec){grid-column:1/-1}
#home-pront .mt36r-acoes{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:14px}
#home-pront .mt36r-link{min-height:40px;padding:8px 10px;border-radius:14px;background:var(--surface-2);color:var(--text);text-align:center}
#home-personalizar a{border-bottom:0!important;text-decoration:none!important;background:none!important}#home-personalizar a::after,#perf-personalizar a::after{border:0!important}
/* o ▶ virava uma bolinha solta nos botões: triângulo de verdade */
button .ico[data-i="dot"] svg{background:currentColor;clip-path:polygon(30% 18%,30% 82%,82% 50%)}button .ico[data-i="dot"] svg circle{display:none}
#perf-personalizar a{border-bottom:0!important;text-decoration:none!important}
/* gráficos */
svg text[fill="#e2e8f0"]{fill:var(--text-strong)}
.ch-bar{fill:var(--primary);opacity:.62}.ch-bar.cur{opacity:1}.ch-bar.mt355-parcial{opacity:.38;stroke:var(--primary);stroke-width:1.6;stroke-dasharray:3 3}
.ch-val{fill:var(--text);font-size:11px;font-weight:700}.ch-area2{fill:var(--primary);opacity:.13;stroke:none}.ch-line{stroke-width:2.8}
`; document.head.appendChild(s);
  window.mt3618 = { curte, inicio };
})();
