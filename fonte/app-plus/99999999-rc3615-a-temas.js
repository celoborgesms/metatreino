// =====================================================================
// RC 36.15 (parte A) — TRÊS TEMAS, liberados para todos, e a marca nova.
//   Noite = chave "zepp" (padrão) · Entardecer = "ardosia" (claro e quente) · Dia = "areia" (claro).
//   As chaves antigas ficaram porque dezenas de pontos do app usam "zepp" e "areia"
//   como reserva; mudar só o nome e as cores evita quebrar esses caminhos.
//   Natal e Ano Novo continuam como temas de temporada, com as mesmas regras (parte 990).
//   Quem usava um tema retirado passa ao equivalente, na conta e no aparelho, com um aviso só.
// As cores ficam no index.html ([data-theme]), como sempre.
// =====================================================================
(function(){
  if(typeof window === 'undefined' || typeof THEMES === 'undefined') return;
  const TROCA = { esmeralda:'zepp', aurora:'zepp', oceano:'zepp', classico:'zepp', amoled:'zepp', ametista:'zepp', rubi:'ardosia', claro:'areia', coral:'areia' };
  const NOMES = { classico:'Clássico', amoled:'AMOLED', ametista:'Ametista', rubi:'Rubi', claro:'Claro', coral:'Coral' };
  const SO = ['zepp', 'ardosia', 'areia', 'natal', 'anonovo'];
  try{
    Object.assign(MT_TEMA_SAIU, TROCA);
    Object.assign(RC29_TEMAS_SAIRAM, { oceano:'zepp', aurora:'zepp' });
    Object.keys(THEMES).forEach(k => { if(!SO.includes(k)) delete THEMES[k]; });
    Object.assign(THEMES.zepp, { nome:'Noite', sub:'Escuro, azul da noite', bar:'#0a1420', premium:false, prev:{ bg:'#142434', a:'#f3a22c', b:'#0f1c2a', c:'#62b7ea' } });
    Object.assign(THEMES.ardosia, { nome:'Entardecer', sub:'Claro e quente', bar:'#a8907f', premium:false, prev:{ bg:'#e9b98a', a:'#f3a22c', b:'#fffaf5', c:'#1f6ba4' } });
    Object.assign(THEMES.areia, { nome:'Dia', sub:'Claro, painel branco', bar:'#5c9fc8', premium:false, prev:{ bg:'#7fb8dc', a:'#f3a22c', b:'#ffffff', c:'#1f6ba4' } });
    Object.assign(THEMES.natal, { sub:'Temporada: pisca-pisca e estrela, até 25/12', bar:'#182441', prev:{ bg:'#142434', a:'#f3a22c', b:'#0f1c2a', c:'#62b7ea' } });
    Object.assign(THEMES.anonovo, { sub:'Temporada: fogos, até 6/1', bar:'#182441', prev:{ bg:'#162241', a:'#f3a22c', b:'#101a33', c:'#62b7ea' } });
    { const m = document.querySelector('meta[name="theme-color"]'), t = THEMES[document.documentElement.getAttribute('data-theme')]; if(m && t) m.setAttribute('content', document.documentElement.hasAttribute('data-foco') ? '#050505' : t.bar); }   // RC 36.61: a barra do aparelho ficava com a cor dos temas antigos
    const fica = (L, novos) => { if(Array.isArray(L)){ const s = L.filter(k => SO.includes(k)); novos.forEach(k => { if(!s.includes(k)) s.push(k); }); L.length = 0; L.push(...s); } };
    fica(TEMAS_GRATIS, SO);
    fica(TEMAS_NOTURNOS, ['zepp']); { const i = TEMAS_NOTURNOS.indexOf('ardosia'); if(i >= 0) TEMAS_NOTURNOS.splice(i, 1); }
    fica(TEMAS_CLAROS, ['areia', 'ardosia']);
    TEMA_ORDEM_CAD.splice(0, TEMA_ORDEM_CAD.length, 'zepp', 'ardosia', 'areia', ...((typeof temporadaAtual === 'function' && temporadaAtual()) ? [temporadaAtual()] : []));
    if(typeof MT_RECURSOS !== 'undefined') delete MT_RECURSOS.temas;   // tema não é mais diferença entre os planos
  }catch(e){ console.log('temas (36.15):', e); }

  // comparação dos planos: os temas são iguais para todos
  try{
    if(typeof MT354 !== 'undefined' && MT354.planosLinhas){
      const _l = MT354.planosLinhas;
      MT354.planosLinhas = function(){ return _l.apply(this, arguments).map(x => x[0] === 'Temas' ? ['Temas', 'todos', 'todos'] : x); };
      MT354.temasResumo = function(){ return 'Automático, Dia, Entardecer, Noite e Foco, liberados para todos.'; };
    }
  }catch(e){}

  // migração (mesmo mecanismo da RC 25.1) + aviso uma vez
  const _m = window.mtTemaMigra;
  window.mtTemaMigra = function(){
    let de = null;
    try{
      const P = state && state.prefs, sai = v => v && TROCA[v] ? v : null;
      de = (P && (sai(P.tema) || sai(P.temaPremium))) || sai(localStorage.getItem('metatreino_theme'));
      const e = JSON.parse(localStorage.getItem('mt_tema_escolha') || 'null');
      if(e && TROCA[e.t]){ e.t = TROCA[e.t]; localStorage.setItem('mt_tema_escolha', JSON.stringify(e)); }
      if(P && P.temaPremium){ delete P.temaPremium; }
    }catch(e){}
    const r = typeof _m === 'function' ? _m.apply(this, arguments) : false;
    try{
      if(de && state && state.user && state.prefs && !state.prefs.tema3615){
        state.prefs.tema3615 = { de, para:TROCA[de], em:Date.now() }; saveData();
        if(NOMES[de]) setTimeout(() => { try{ toast(`O tema ${NOMES[de]} deu lugar ao ${THEMES[TROCA[de]].nome}. Você pode trocar em Perfil, Aparência.`, 6000); }catch(e){} }, 2600);
      }
    }catch(e){}
    return r;
  };
  try{ mtTemaMigra = window.mtTemaMigra; }catch(e){}
  try{ window.mtTemaMigra(); }catch(e){}
  Object.assign(window, { MT3615_TEMAS: { TROCA, SO } });
})();

// ---------- medidas, marca e barra ----------
(function(){
  if(typeof document === 'undefined' || document.getElementById('rc3615-base')) return;
  const PICOS = "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 30 24' fill='none'%3E%3Cpath d='M2 21 10 8l5 7 5-12 8 18' stroke='%23000' stroke-width='3.2' stroke-linejoin='round' stroke-linecap='round'/%3E%3C/svg%3E\")";
  const s = document.createElement('style'); s.id = 'rc3615-base';
  s.textContent = `
:root{--t-rc:22px;--t-rb:16px;--radius-card:22px;--radius-btn:16px;--radius-note:14px}
html h1,html h2,html h3{font-stretch:108%;letter-spacing:-.01em}
#scr-home .greet h1{font-stretch:112%;font-weight:750}
.mono,.stat-val,.stat-mini-val,.set-in,.ex-meta,.rec-val,.qs-v,.ev-mv{font-variant-numeric:tabular-nums}
/* números que eram muito finos na letra anterior */
.act-center b,.act-val,.met-v,.mealc .mk b,.mt-num,.adm-kpi b{font-weight:600!important}
/* marca: o M desenhado como dois picos, no lugar da letra */
html .brand-logo:not([style*="accent"]){position:relative;font-size:0!important;background:none!important;box-shadow:none!important;color:var(--primary)!important;border-radius:0!important;overflow:visible!important}
html .brand-logo:not([style*="accent"])::before{content:'';position:absolute;inset:4px 0;background:currentColor;-webkit-mask:${PICOS} center/contain no-repeat;mask:${PICOS} center/contain no-repeat}
.brand-name{letter-spacing:.06em!important;font-stretch:112%}
.auth-logo img{border-radius:24px!important}
/* cartões do treino: superfícies cheias, nada aparece por trás do texto */
html .screen .stud,html .trophy{background:var(--surface)}
.filter-chip.on,.seg.on,.nd.on{color:var(--on-primary)!important}
/* barra inferior: as cinco áreas de sempre, a ativa preenchida */
html:not(.mt-desk) .tab .tab-icon{padding:4px 17px;transition:none!important}   /* RC 36.29: troca na hora; com o aparelho ocupado, a transição parava no meio e o ícone sumia */
html:not(.mt-desk) .tab.active .tab-icon{background:var(--cheio,var(--primary))!important;color:var(--on-primary)!important;animation:none!important}
html:not(.mt-desk) .tab,html:not(.mt-desk) .tab span,html:not(.mt-desk) .tab *{transition:none!important}
html:not(.mt-desk) .tab.active .tab-icon .tf{fill:currentColor;fill-opacity:.22}
.tab{color:var(--text-dim)}
.tab.active,.tab.active span{color:var(--text-strong)!important}
.tab span,.tab.active span{font-size:12px!important}
@media (max-width:350px){html:not(.mt-desk) .tab .tab-icon{padding:4px 11px}.tab span,.tab.active span{font-size:11px!important}}
@keyframes mt3615aba{from{transform:scale(.82)}}
.today-diff{color:var(--accent-2)!important}
html #scr-home .today,html #scr-sessions .today{background:linear-gradient(160deg,rgba(var(--primary-rgb),.20),transparent 64%),var(--surface)!important;border:1px solid var(--line-primary)!important}
html.tema-claro #scr-home .today,html.tema-claro #scr-sessions .today{background:linear-gradient(160deg,rgba(var(--primary-rgb),.13),transparent 64%),var(--surface)!important}
.btn-primary{box-shadow:none!important}
.btn:active{transform:scale(.985)}
:focus-visible{outline:3px solid var(--primary);outline-offset:2px}
/* escolha do tema: cada um mostra a própria paisagem */
#wz-temas{display:block!important}
.mt354-temas{display:grid!important;grid-template-columns:repeat(2,minmax(0,1fr))!important;gap:10px}
.mt354-tema{position:relative}
.mt354-tema .mt354-tema-prev{position:relative;display:flex!important;align-items:flex-end;gap:6px;height:84px!important;padding:8px!important;border-radius:calc(var(--t-rb) - 4px)!important;overflow:hidden;box-sizing:border-box}
.mt354-tema-prev::before,.mt354-tema-prev::after{content:'';position:absolute;inset:0}
.mt354-tema-prev::before{background:url('./cena/vale-faixa-noite.webp') 50% 60%/cover no-repeat}
.mt354-tema-prev::after{background:linear-gradient(180deg,transparent 50%,rgba(4,14,20,.6))}
.mt354-tema-prev i{position:relative;z-index:1;flex:0 0 22px!important;width:22px!important;height:8px!important;border-radius:4px!important}
.mt354-tema[data-k="areia"] .mt354-tema-prev::before{background-image:url('./cena/vale-faixa-dia.webp')}
.mt354-tema[data-k="ardosia"] .mt354-tema-prev::before{background-image:url('./cena/vale-faixa-tarde.webp')}
.mt354-tema[data-k="natal"] .mt354-tema-prev::before{background-image:url('./cena/vale-faixa-natal.webp')}
.mt354-tema[data-k="foco"] .mt354-tema-prev{background:#050505!important}
.mt354-tema[data-k="foco"] .mt354-tema-prev::before{filter:grayscale(1) brightness(.6)}
html .cq-cont span{letter-spacing:-.02em;text-overflow:clip!important}
#app-deco,#natal-orn,#anonovo-orn{display:none!important}
@media (prefers-reduced-motion:reduce){html:not(.mt-desk) .tab.active .tab-icon{animation:none}.btn:active{transform:none}}
`;
  document.head.appendChild(s);
})();
