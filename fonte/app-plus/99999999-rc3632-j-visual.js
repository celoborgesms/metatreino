// =====================================================================
// RC 36.32 — VISUAL aprovado no Teste 9.
//  • Topo próprio de cada aba (Treinos, Desafios, Progresso, Histórico e Perfil): o vale com uma cena que diz o que é a tela.
//    Uma imagem só, parada, da cor do tema em uso. "Fundo decorativo" desligado: fica só o título.
//  • Ordem das telas: o mais importante primeiro. Quem já escolheu a própria ordem em "Personalizar" continua com ela.
//  • Corpo com volume e fibras (imagem de luz por cima do desenho; toques, cores e legendas são os de antes).
// Nada é removido: blocos mudam de lugar e as sugestões de Treinos ficam atrás de uma linha que abre.
// =====================================================================
(function(){
  if(typeof document === 'undefined') return;
  const $id = i => document.getElementById(i), R = document.documentElement;
  const hora = () => { const t = R.getAttribute('data-theme'); return t === 'areia' ? 'dia' : t === 'ardosia' ? 'tarde' : 'noite'; };

  // ---------- topo das abas ----------
  const TOPO = { 'scr-sessions':['treinos', 'Treinos'], 'scr-challenges':['desafios', 'Desafios'], 'scr-perf':['progresso', 'Progresso'], 'scr-history':['progresso', 'Histórico'], 'scr-profile':['perfil', 'Perfil'] };
  function sub(id){
    const mod = state.active === 'run' ? 'Corrida' : ({ calistenia:'Calistenia', hibrido:'Híbrido' })[typeof modalidadeAtual === 'function' ? modalidadeAtual() : ''] || 'Musculação';
    return id === 'scr-history' ? 'Todos os seus treinos' : id === 'scr-perf' && !R.classList.contains('mt-desk') ? 'Como você está evoluindo' : id === 'scr-challenges' ? 'Suas conquistas' : id === 'scr-profile' ? 'Seu canto no app' : mod;
  }
  // 36.49 teste 2: na corrida o topo de Treinos é a pista e na calistenia são as barras (antes, sempre os halteres)
  const cenaDe = (id, c) => { if(id !== 'scr-sessions') return c; const m = sub(id); return m === 'Corrida' ? 'corrida' : m === 'Calistenia' ? 'calistenia' : c; };
  function topo(id){
    const T = TOPO[id], s = T && $id(id), w = s && s.querySelector(':scope > .wrap'); if(!w) return;
    let h = s.querySelector(':scope > .v9-topo');
    if(!h){ h = document.createElement('header'); h.className = 'v9-topo'; h.innerHTML = `<img alt="" decoding="async" hidden><div><h1>${T[1]}</h1><p></p></div>`; w.before(h); s.classList.add('v9-tela');
      const i = h.firstChild; i.onload = () => { i.hidden = false; h.classList.remove('v9-espera'); }; i.onerror = () => { i.hidden = true; i.removeAttribute('src'); i.dataset.u = ''; h.classList.add('v9-espera'); }; }
    const p = h.querySelector('p'), t = sub(id); if(p.textContent !== t) p.textContent = t;
    let on = true; try{ on = decoEnabled(); }catch(e){}
    const i = h.firstChild, u = on ? './cena/vale-topo-' + cenaDe(id, T[0]) + '-' + hora() + '.webp' : '';
    h.classList.toggle('sem', !on);
    // RC 36.45: até a imagem do tema novo chegar, o topo fica na cor do tema (a antiga sai na hora e o título não fica branco no claro)
    if((i.dataset.u || '') !== u){ i.dataset.u = u; i.hidden = true; h.classList.add('v9-espera'); if(u) i.src = u; else i.removeAttribute('src'); }
  }
  const poe = id => { if(TOPO[id]) try{ topo(id); }catch(e){ console.log('topo da aba:', e); } };
  // a imagem é pedida só quando a aba vai aparecer (e antes de ela aparecer: nada pula depois)
  const DA_ABA = { sessions:'scr-sessions', challenges:'scr-challenges', perf:'scr-perf', history:'scr-history', profile:'scr-profile' };
  const ativa = () => { const s = document.querySelector('.screen.active'); if(s) poe(s.id); };
  try{ mtGancho('goTab', { antes(a){ poe(DA_ABA[a]); }, depois(a){ poe(DA_ABA[a]); } }); mtGancho('showScreen', { antes(id){ poe(id); } }); if(typeof window.toggleDeco === 'function') mtGancho('toggleDeco', { depois(){ ativa(); } }); mtGancho('renderSessions', { depois(){ if($id('scr-sessions').classList.contains('v9-tela')) poe('scr-sessions'); } }); }catch(e){}
  new MutationObserver(ativa).observe(R, { attributes:true, attributeFilter:['data-theme'] }); ativa();

  // ---------- Início: o seletor de modalidade faz parte do cartão do treino ----------
  function inicio(){
    const w = document.querySelector('#scr-home > .wrap'), m = $id('mod-toggle'), t = $id('today-slot'); if(!w || !m || !t) return;
    const junto = !m.hidden && !m.classList.contains('hidden') && m.style.display !== 'none' && m.children.length > 1 && !!t.firstElementChild;
    if(w.classList.contains('v9-junto') !== junto) w.classList.toggle('v9-junto', junto);
  }
  try{ mtGancho('renderHome', { depois(){ inicio(); } }); }catch(e){}

  // ---------- Treinos: atalhos com ícone e sugestões numa linha ----------
  const IC = { ajustar:'<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>', resumo:'<path d="M4 6h16v14H4zM4 10h16M8 3v5M16 3v5M8.500 15l2.500 2 4.500-4"/>', biblioteca:'<path d="M4 5h6a2 2 0 0 1 2 2v13a2 2 0 0 0-2-2H4zM20 5h-6a2 2 0 0 0-2 2v13a2 2 0 0 1 2-2h6z"/>' };
  const SUG = '#rc32-cartao-sess-prestart, #mt34-equilibrio, #mt34-proposta';
  let aberta = false;
  function treinos(){
    const s = $id('scr-sessions'), w = s && s.querySelector(':scope > .wrap'); if(!w) return;
    const a = $id('mt358-treinos-acoes');
    if(a && !a.dataset.v9){ a.dataset.v9 = '1'; [...a.children].forEach((b, i) => { const k = ['ajustar', 'resumo', 'biblioteca'][i]; if(k) b.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${IC[k]}</svg><span>${['Ajustar hoje', 'Resumo', 'Biblioteca'][i]}</span>`; if(i === 1) b.setAttribute('aria-label', 'Resumo da semana'); if(i === 2) b.setAttribute('aria-label', 'Biblioteca de exercícios'); }); }
    const L = [...w.querySelectorAll(SUG)].filter(e => e.textContent.trim() && !e.closest('.hidden,.mt358-oculto')), t = L.map(e => { const h = e.querySelector('h3, b, .mt34-t'); return h ? h.textContent.trim() : ''; }).filter(Boolean);
    let b = $id('v9-sug');
    L.forEach(e => e.classList.add('v9-sug-c'));
    if(!L.length){ if(b) b.remove(); w.classList.remove('v9-sug-on'); return; }
    if(!b){ b = document.createElement('button'); b.type = 'button'; b.id = 'v9-sug'; b.onclick = () => { aberta = !aberta; pinta(); }; }
    const alvo = L[0].closest('#session-detail-slot') ? w.querySelector('#session-detail-slot') : L[0]; if(b.nextElementSibling !== alvo) alvo.before(b);
    const html = `<span><b>${L.length === 1 ? '1 sugestão para o seu plano' : L.length + ' sugestões para o seu plano'}</b><small>${mtEsc(t.join(' · '))}</small></span><i aria-hidden="true">›</i>`; if(b.dataset.h !== html){ b.dataset.h = html; b.innerHTML = html; }
    function pinta(){ w.classList.toggle('v9-sug-on', aberta); b.setAttribute('aria-expanded', aberta); } pinta();
  }
  // as sugestões chegam um instante depois do desenho da tela: a linha acompanha, sem repetir trabalho
  try{ let pede = 0; const vai = () => { if(!pede){ pede = 1; Promise.resolve().then(() => { pede = 0; try{ treinos(); }catch(e){ console.log('treinos (sugestões):', e); } }); } };
    const w = document.querySelector('#scr-sessions > .wrap'); if(w) new MutationObserver(vai).observe(w, { childList:true }); mtGancho('renderSessions', { depois:vai }); vai(); }catch(e){}

  // ---------- Progresso: a resposta primeiro; recuperação e metas vazias depois ----------
  function progresso(){
    const s = $id('scr-perf'); if(!s) return; let personal = false; try{ personal = !!_pfCfg().ordem; }catch(e){}
    const c = personal ? '' : state.active === 'run' ? 'run' : 'lift', v = !!s.querySelector('#mt-metas .md-vazio') && !personal; if((s.dataset.v9 || '') !== c) s.dataset.v9 = c; if(s.classList.contains('v9-semmeta') !== v) s.classList.toggle('v9-semmeta', v);
    const q = s.querySelector('.pf-sec[data-sec="forca"]'), x = state.active === 'run' ? 'Como estou evoluindo?' : 'Estou ficando mais forte?'; if(q && q.textContent !== x) q.textContent = x;
  }
  try{ mtGancho('renderPerf', { depois(){ progresso(); mtLogo(progresso, 60); } }); mtGancho('goTab', { depois(t){ if(t === 'perf') mtLogo(progresso, 40); } }); }catch(e){}

  // ---------- corpo: mãos, pés, rosto e a imagem de luz ----------
  try{ corpo(); }catch(e){ console.log('corpo:', e); }
  function corpo(){
    if(typeof mmCorpoSVG !== 'function' || typeof MM_CABECA === 'undefined') return;
    // a coxa feminina tinha um degrau (o fator saltava de 0,92 para 1,14 no meio da perna): agora é uma curva só
    const FY=[0,64,72,130,166,194,222,250,290,320,440], FV=[.9,.9,.82,.84,.77,.87,1.11,1.12,1.04,.98,.97];
    _mmFator = window._mmFator=(y,t)=>{ let i=0; while(i<FY.length-2&&y>FY[i+1])i++; const u=Math.max(0,Math.min(1,(y-FY[i])/(FY[i+1]-FY[i]))),s=u*u*(3-2*u); return 1+(FV[i]+(FV[i+1]-FV[i])*s-1)*t; };
    const poe=(a,n)=>a.splice(0,a.length,...n);
    poe(MM_CABECA,[[100,10],[91,11.6],[85,17],[82.2,26],[82.4,36],[84,44.5],[87.2,52],[92,58],[96.5,61],[100,61.6]]);
    const br=MM_BRACO.slice(), i=br.findIndex(p=>p[1]>=230), j=br.length-1-br.slice().reverse().findIndex(p=>p[1]>=230);
    poe(MM_BRACO,[...br.slice(0,i),[25,231],[25.2,236],[30,238],[35,236.5],[36.2,231],...br.slice(j+1)]);
    for(const L of [MM_FRENTE,MM_COSTAS]) for(let k=L.length-1;k>=0;k--) if(L[k].g==='mao') L.splice(k,1);
    const pe=MM_FRENTE.find(p=>p.g==='pe'); pe.p=[[77,403],[73.5,413],[70,421],[70.5,428],[77,431.5],[88,431.5],[92.5,427],[92,415],[91,404]];
    for(const k in _mmCache) delete _mmCache[k];
    const novo = (svg, vista, sexo) =>{ const t=_mmT(sexo==='n'?null:sexo), costas=vista==='costas', W=p=>_mmWarp(p,t,'mao'), E=p=>p.map(([x,y])=>[200-x,y]);
     const palma=[[25,233.5],[22.4,240],[21,248],[22.4,254.5],[28,256.5],[33.4,254],[36,247],[36.6,239.5],[35.6,233.5]];
     const dedos=[[[22.9,252],[21.2,259],[21.8,265]],[[26.3,254],[25.2,262],[25.8,269.5]],[[29.7,254],[29.2,262],[29.6,270]],[[32.9,252],[33,259],[33,266.5]]], pol=[[35.4,239],[38.8,245.5],[39,252.5]];
     const L=p=>`M${p[0].map(n=>n.toFixed(1)).join(' ')}Q${p[1].map(n=>n.toFixed(1)).join(' ')} ${p[2].map(n=>n.toFixed(1)).join(' ')}`; let h='';
     for(const f of [p=>W(p),p=>E(W(p))]){ const d=[...dedos,pol].map(q=>L(f(q)));
       h+=d.map(x=>`<path class="mm-dl" d="${x}"/>`).join('')+`<path class="mm-ext" d="${_mmPath(f(palma))}"/>`+d.map(x=>`<path class="mm-dd" d="${x}"/>`).join('')+(costas?dedos.map(q=>{const [a]=f([q[0]]);return `<path class="mm-lin" d="M${a[0].toFixed(1)} ${(a[1]-2.5).toFixed(1)}l0 -7"/>`}).join(''):`<path class="mm-lin" d="${L(f([[34.5,243],[31,247],[30.5,253]]))}"/>`); }
     if(!costas){ for(const s of [x=>x,x=>200-x]) h+=[74.6,78.4,82.2,86].map((x,n)=>`<path class="mm-lin" d="M${s(x).toFixed(1)} ${(425.5-n*.2).toFixed(1)}v5"/>`).join('');
       h+=`<path class="mm-lin" d="M94.6 60.5L98 73M105.4 60.5L102 73"/><path class="mm-pl" d="M85 31Q92 27 97.5 31.5L97 43.5Q100 46.5 103 43.5L102.5 31.5Q108 27 115 31Q113 37 107 36.5L104 35L103.5 45Q100 48.5 96.5 45L96 35L93 36.5Q87 37 85 31ZM94.5 52Q100 50.4 105.5 52Q100 55.6 94.5 52Z"/>`; }
      return svg.replace('</svg>',`${h}</svg>`); };
   
    const antes = window.mmCorpoSVG;
    // simples = true: sem a imagem (miniatura e PDF, que não carregam arquivo de fora)
    window.mmCorpoSVG = function(v, s, simples){ const x = v === 'costas' ? 'costas' : 'frente', k = s === 'f' ? 'f' : s === 'm' ? 'm' : 'n'; let g = novo(antes.call(this, v, s), x, k);
      if(!simples) g = g.replace('<svg class="mm-svg"', '<svg class="mm-svg mm-relevo"').replace('</svg>', `<image class="mm-rel" href="./cena/vale-corpo-${k}-${x}.webp" x="12" y="2" width="176" height="434" preserveAspectRatio="none" onerror="this.closest('svg').classList.remove('mm-relevo');this.remove()"/></svg>`);
      return g; };
    try{ mmCorpoSVG = window.mmCorpoSVG; }catch(e){}
  }

  const s = document.createElement('style'); s.id = 'v9-css'; s.textContent = `
.v9-topo{position:relative;height:min(50vw,215px);margin-bottom:-38px;overflow:hidden;background:var(--bg-2)}
.v9-topo img{position:absolute;inset:0;width:100%;height:calc(100% - 2px);object-fit:cover;object-position:50% 72%}
.v9-topo::after{content:"";position:absolute;inset:0;background:linear-gradient(transparent 50%,var(--bg) 97%),linear-gradient(90deg,rgba(6,18,30,.66),rgba(6,18,30,.3) 42%,transparent 66%)}
.v9-topo>div{position:relative;z-index:1;padding:calc(16px + env(safe-area-inset-top,0px)) 18px 0;max-width:60%}
.v9-topo h1{margin:0;font-size:31px!important;font-weight:800!important;font-stretch:82%;line-height:1.1;letter-spacing:-.3px;color:#fff!important;text-shadow:0 1px 10px rgba(4,12,22,.5)}
.v9-topo p{margin:2px 0 0;font-size:14px;font-weight:600;color:#fff;text-shadow:0 1px 8px rgba(4,12,22,.6)}
.v9-topo.v9-espera{background:linear-gradient(var(--bg-2) 35%,transparent 97%)}.v9-topo.v9-espera::after{display:none}.v9-topo.v9-espera :is(h1,p){color:var(--text-strong)!important;text-shadow:none}
.v9-topo.sem{height:auto;margin-bottom:12px;background:none}.v9-topo.sem::after{display:none}.v9-topo.sem :is(h1,p){color:var(--text-strong)!important;text-shadow:none}
html[data-foco] .v9-topo img{filter:grayscale(.88) brightness(.6)}
.v9-tela>.wrap{position:relative;z-index:1;padding-top:0!important}
.v9-tela>.wrap>.brand,#scr-sessions>.wrap>.row:has(>#sessions-title),#scr-perf>.wrap>div:has(>div>h1),#scr-history>.wrap>#hist-title,#scr-challenges>.wrap>.scr-h1{display:none!important}#scr-challenges.v9-tela>.wrap>#chal-root{padding-top:38px}
#scr-profile.v9-tela{position:relative}#scr-profile.v9-tela>.wrap{z-index:auto;position:static}
#scr-profile.v9-tela:not([data-vista="cfg"]):not([data-vista="com"])>.wrap>.brand{display:block!important;position:absolute;z-index:3;top:calc(12px + env(safe-area-inset-top,0px));right:16px;margin:0;padding:0;width:auto;background:none;border:0}
#scr-profile.v9-tela>.wrap>.brand>:not(#pf-topo-ac){display:none!important}
#scr-profile[data-vista="cfg"]>.v9-topo,#scr-profile[data-vista="com"]>.v9-topo{display:none}#scr-profile[data-vista="cfg"]>.wrap,#scr-profile[data-vista="com"]>.wrap{padding-top:calc(12px + env(safe-area-inset-top,0px))!important}
#pf-vista{position:relative;z-index:1}
html.mt-desk .v9-topo{height:210px;margin-bottom:-24px}html.mt-desk .v9-topo img{left:auto;width:min(560px,60%)}html.mt-desk .v9-topo::after{background:linear-gradient(transparent 60%,var(--bg) 98%),linear-gradient(90deg,var(--bg) 0,var(--bg) calc(100% - min(560px,60%)),transparent calc(100% - min(380px,40%)))}html.mt-desk .v9-topo :is(h1,p){color:var(--text-strong)!important;text-shadow:none}
/* Início */
#scr-home #home-greet-row{order:9!important}#scr-home #mod-toggle,#scr-home #today-slot{order:10!important}
#scr-home .tt-aviso{order:22!important}
#scr-home #card-feriado{order:11!important}   /* a pergunta é sobre o treino de hoje: fica junto dele */
html:not(.mt-desk) #scr-home .v9-junto>#mod-toggle{margin-bottom:-15px!important;border-radius:22px 22px 0 0;border-bottom-color:transparent;padding:6px;background:var(--surface)}
html:not(.mt-desk) #scr-home .v9-junto>#today-slot{margin-top:0}html:not(.mt-desk) #scr-home .v9-junto>#today-slot>:first-child{margin-top:0;border-top-left-radius:0!important;border-top-right-radius:0!important;border-top-color:transparent}
/* Treinos */
html:not(.mt-desk) #session-detail-slot>.detail-hero:has(+#trc){border-bottom-left-radius:0!important;border-bottom-right-radius:0!important;border-bottom-color:transparent}html:not(.mt-desk) #session-detail-slot>.detail-hero+#trc{margin-top:0;border-top-color:transparent;border-radius:0 0 22px 22px;padding:12px 16px 16px}
#trc .trc-b[onclick^="mtSessaoComecar"]{min-height:50px;border-radius:16px;background:var(--cheio,#f3a22c);border-color:transparent;color:#1d1303;font-size:16px}
html:not(.mt-desk) #trc:has(.trc-b[onclick^="mtSessaoComecar"]) .trc-t{grid-column:span 4!important}html:not(.mt-desk) #trc:has(.trc-b[onclick^="mtSessaoComecar"]) .trc-org{order:2;grid-column:span 2!important;min-height:44px}html:not(.mt-desk) #trc:has(.trc-b[onclick^="mtSessaoComecar"]) .trc-b[onclick^="mtSessaoComecar"]{order:3;grid-column:1/-1!important}
#mt358-treinos-acoes button{display:grid!important;justify-items:center;align-content:center;gap:4px;min-height:62px}#mt358-treinos-acoes svg{width:22px;height:22px;fill:none;stroke:var(--primary);stroke-width:1.9;stroke-linecap:round;stroke-linejoin:round}#mt358-treinos-acoes button,#mt358-treinos-acoes .mt26-bib{flex:1 1 0!important;font-size:13px;padding:6px 4px}
#v9-sug{display:flex;align-items:center;gap:10px;width:100%;min-height:56px;margin:12px 0 0;padding:10px 16px;border-radius:18px;border:1px solid var(--border);background:var(--surface);color:var(--text);font:inherit;text-align:left;cursor:pointer}#v9-sug span{flex:1;min-width:0}#v9-sug b{display:block;color:var(--text-strong);font-size:15px}#v9-sug small{display:block;color:var(--text-dim);font-size:13px}#v9-sug i{font-style:normal;font-size:20px;color:var(--text-mute);transition:transform .15s}#v9-sug[aria-expanded="true"] i{transform:rotate(90deg)}
#scr-sessions>.wrap:not(.v9-sug-on) .v9-sug-c{display:none!important}
html:not(.mt-desk) #scr-sessions>.wrap{display:flex;flex-direction:column}
html:not(.mt-desk) #scr-sessions>.wrap>#session-detail-slot{display:contents}
html:not(.mt-desk) #scr-sessions>.wrap>*{order:5}html:not(.mt-desk) #session-detail-slot>*{order:5}
html:not(.mt-desk) #scr-sessions #sessions-chips{order:-2}html:not(.mt-desk) #session-detail-slot>.detail-hero{order:1;margin:12px 0 0}html:not(.mt-desk) #session-detail-slot>#trc{order:2;margin-bottom:0}html:not(.mt-desk) #session-detail-slot>.tr-anda{margin-top:12px}
html:not(.mt-desk) #scr-sessions #mt358-treinos-acoes{order:3;margin:12px 0 0}html:not(.mt-desk) #scr-sessions :is(#v9-sug,.v9-sug-c){order:4}html:not(.mt-desk) #scr-sessions>.wrap>:is(.help,#dupla-linha){order:6}
/* Progresso */
#scr-perf[data-v9="lift"] .wrap>#mt36-rec-perf{order:12!important}#scr-perf[data-v9="lift"].v9-semmeta .wrap>#mt-metas{order:13!important}
#scr-perf[data-v9="run"] .wrap>#mt36-rec-perf{order:48!important}#scr-perf[data-v9="run"].v9-semmeta .wrap>#mt-metas{order:49!important}
/* Perfil */
#pf-vista{display:flex;flex-direction:column}#pf-vista[hidden]{display:none}#pf-vista>*{order:4}#pf-vista>.profile-head{order:1}#pf-vista>#evo-perfil{order:2}#pf-vista>#pf-social{order:3}#pf-vista>#mt355-perfil-atalhos{order:5}
/* corpo */
.mm-dl{fill:none;stroke:var(--mm-linha,#141b25);stroke-width:5;stroke-linecap:round}.mm-dd{fill:none;stroke:var(--mm-corpo,#44505f);stroke-width:3.7;stroke-linecap:round}.mm-pl{fill:#000;opacity:.09;stroke:none}
.mm-svg.mm-relevo :is(.mm-vol,.mm-luz,.mm-fib){display:none}.mm-rel{pointer-events:none}
`; document.head.appendChild(s);
  inicio(); progresso();
})();
