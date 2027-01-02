// =====================================================================
// 2027.3 — PROGRESSO EM CARTÕES E DESAFIOS MAIS CURTO (01/01/2027)
//  • Desempenho abre com a semana e seis cartões; cada cartão abre o assunto dele, com os MESMOS blocos de antes
//    (nada foi recalculado nem apagado). Voltar, pela seta ou pelo botão do celular, retorna aos cartões.
//  • O que a pessoa escondeu em "Personalizar" continua escondido; assunto sem nenhum bloco não aparece.
//  • No computador a tela larga continua como era.
//  • Histórico: sem o gráfico que já está em Desempenho, registros mais baixos (horário e músculos ficam no detalhe, ao tocar).
//  • Desafios: novidades numa linha, um desafio, o nível junto das conquistas, uma fileira de selos.
// =====================================================================
(function(){
  if(typeof window === 'undefined' || typeof mtGancho !== 'function') return;
  const $i = id => document.getElementById(id), esc = t => mtEsc(String(t == null ? '' : t)), run = () => state.active === 'run';
  const svg = d => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`, T = e => e ? e.textContent.replace(/\s+/g, ' ').trim() : '';
  const num = (v, c) => (+v || 0).toLocaleString('pt-BR', { minimumFractionDigits:c || 0, maximumFractionDigits:c || 0 });
  const ICO = { forca:'<path d="M6.5 6.5v11M17.5 6.5v11M3.5 9.5v5M20.5 9.5v5M6.5 12h11"/>', corrida:'<path d="M3 17l5-6 4 4 4-7 5 9"/>', musculos:'<path d="M12 20s-7.5-4.6-7.5-10A4.2 4.2 0 0 1 12 7.4 4.2 4.2 0 0 1 19.5 10c0 5.4-7.5 10-7.5 10z"/>',
    corpo:'<rect x="4" y="4" width="16" height="16" rx="4"/><path d="M8.5 9.5a5 5 0 0 1 7 0L12 13z"/>', metas:'<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3.4"/>', const:'<rect x="4" y="5.5" width="16" height="14.5" rx="3"/><path d="M4 10h16M8.5 3.5v4M15.5 3.5v4"/>' };
  const NOME = { forca:'Força', corrida:'Corrida e cardio', musculos:'Músculos', corpo:'Peso e corpo', metas:'Metas', const:'Constância' };
  // assunto de cada bloco; bloco novo ou desconhecido cai em Constância e nunca some da tela
  function assunto(e){
    const id = e.id;
    if(['pg-semana', 'pg-cartoes', 'perf-personalizar', 'mt62-prog', 'perf-empty', 'perf-mod'].includes(id) || e.classList.contains('seg-nav')) return 'ini';
    if(id === 'pg-volta') return 'volta'; if(id === 'pg-qual') return 'const';
    if(e.classList.contains('pf-sec')) return 'x';
    if(id === 'ev-card' || id === 'perf-cali') return 'forca';
    if(id === 'card-records') return run() ? 'corrida' : 'forca';
    if(id === 'mm-entrada' || id === 'mt36-rec-perf') return 'musculos';
    if(id === 'perf-run-card' || id === 'cd-entrada') return 'corrida';
    if(id === 'pf-corpo-sec') return 'corpo';
    if(id === 'mt-metas' || e.querySelector('#goals-box')) return 'metas';
    return 'const';
  }
  const scr = () => $i('scr-perf'), wrap = () => document.querySelector('#scr-perf .wrap'), desk = () => document.documentElement.classList.contains('mt-desk');
  let visto = 'ini';
  function marca(){ const w = wrap(); if(!w) return; [...w.children].forEach(e => { const a = assunto(e); if(e.dataset.pg !== a) e.dataset.pg = a; }); }
  // quais assuntos têm algo para mostrar (sem contar o que a pessoa escondeu)
  function comConteudo(){
    const s = scr(), w = wrap(), v = s.dataset.vista; s.removeAttribute('data-vista');
    const S = new Set([...w.children].filter(e => NOME[e.dataset.pg] && getComputedStyle(e).display !== 'none').map(e => e.dataset.pg)); if(v) s.dataset.vista = v; return S;
  }

  // ---------- valores dos cartões ----------
  function valor(k){
    try{
      if(k === 'forca'){ const d = document.querySelector('#ev-card .ev-c-d'), p = /([+\-−]\s?[\d.,]+%)/.exec(T(d)), b = T(d && d.querySelector('b')); if(p && b) return [p[1], b]; const n = document.querySelectorAll('#records-list .rec-row').length; return n ? [T(document.querySelector('#records-list .rec-val')), 'seu maior recorde'] : ['Recordes', 'aparecem com os registros']; }
      if(k === 'corrida'){ const g = Date.now() - 30 * 864e5, L = ((state.modules.run || {}).history || []).filter(h => h && h.at >= g && h.activity !== 'forca'), km = L.reduce((s, h) => s + (+h.distance || 0), 0); return L.length ? [(Math.round(km * 100) / 100).toLocaleString('pt-BR') + ' km', 'nos últimos 30 dias'] : ['Sem registro', 'nos últimos 30 dias']; }
      if(k === 'musculos'){ const r = T(document.querySelector('.mt36r-perf-cab b')); const [a, ...b] = r.split(' · '); return /sem estimativa/i.test(a) ? ['Sem estimativa', 'aparece com os registros'] : r ? [a.replace(/^Músculos /i, '').replace(/^./, c => c.toUpperCase()), (b.join(' · ') || 'recuperação de hoje').replace(/^falta o sono$/i, 'sono ainda não informado')] : ['Mapa', 'músculos da semana']; }
      if(k === 'corpo'){ const W = (state.weights || []).filter(x => +x.weight).sort((a, b) => a.date - b.date), u = W[W.length - 1]; if(!u) return ['Registrar', 'peso, medidas e fotos']; const a = W.length > 1 ? u.weight - W[0].weight : 0; return [num(u.weight, 1) + ' kg', Math.abs(a) >= .1 ? `${a > 0 ? '+' : '−'}${num(Math.abs(a), 1)} kg desde o início` : 'última pesagem']; }
      if(k === 'metas'){ const L = mdItens(); if(!L.length) return ['Criar meta', 'força, corrida ou peso']; const p = mdPrincipal(); return [Math.round(p.pct) + '%', p.peso ? 'meta de peso' : p.m.nome || 'meta de corrida']; }
      if(k === 'const'){ const r = mtRitmo(); return r.melhor ? [`${r.semanas} ${r.semanas === 1 ? 'semana' : 'semanas'}`, `no ritmo · melhor: ${r.melhor}`] : ['Calendário', 'e gráficos']; }
    }catch(e){ console.log('progresso (cartão):', k, e); }
    return ['Abrir', ''];
  }
  function semana(){
    const S = mtSemanaIntegrada(), L = S.dias, D = ['S', 'T', 'Q', 'Q', 'S', 'S', 'D'], N = ['segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado', 'domingo'];
    const F = L.flatMap(d => d.itens.filter(i => i.st === 'feito')), min = F.reduce((s, i) => s + (+i.min || 0), 0), km = F.reduce((s, i) => s + (i.m === 'lift' ? 0 : +i.km || 0), 0);
    const falta = L.reduce((s, d) => s + d.itens.filter(i => i.st === 'hoje' || i.st === 'previsto').length, 0), h = Math.floor(min / 60), m = Math.round(min % 60);
    const est = d => d.itens.some(i => i.st === 'feito') ? ['f', 'treino feito'] : d.itens.some(i => i.st === 'hoje') ? ['h', 'treino de hoje'] : d.itens.some(i => i.st === 'previsto') ? ['p', 'treino previsto'] : d.itens.some(i => i.st === 'faltou' || i.st === 'pulou') ? ['n', 'não feito'] : ['', 'sem treino'];
    return `<div class="pg-sem-t"><b>Esta semana</b><small>${falta ? `${falta === 1 ? 'falta 1 treino' : `faltam ${falta} treinos`}` : F.length ? 'tudo feito' : 'sem treino previsto'}</small></div>
      <div class="pg-dias">${L.map((d, i) => { const [c, t] = est(d); return `<span class="${c}${d.hoje ? ' hoje' : ''}" role="img" aria-label="${N[i]}: ${t}"><i>${c === 'f' ? svg('<path d="M6 12.5l4 4 8-9"/>') : ''}</i><small>${D[i]}</small></span>`; }).join('')}</div>
      <div class="pg-nums"><span><b>${F.length}</b><small>${F.length === 1 ? 'treino' : 'treinos'}</small></span><span><b>${h ? `${h} h${m ? ' ' + String(m).padStart(2, '0') : ''}` : `${m} min`}</b><small>treinando</small></span>${km ? `<span><b>${(Math.round(km * 100) / 100).toLocaleString('pt-BR')} km</b><small>percorridos</small></span>` : ''}</div>`;
  }
  function desenha(){
    const w = wrap(), s = scr(); if(!w || !s || !state.modules) return;
    marca();
    if(desk()){ if(s.dataset.vista) s.removeAttribute('data-vista'); return; }
    let a = $i('pg-semana'), c = $i('pg-cartoes'), v = $i('pg-volta');
    if(!a){ a = document.createElement('section'); a.id = 'pg-semana'; a.className = 'card'; c = document.createElement('div'); c.id = 'pg-cartoes'; v = document.createElement('div'); v.id = 'pg-volta'; v.innerHTML = `<button type="button" onclick="mtProgressoVoltar()" aria-label="Voltar para Progresso">${svg('<path d="M14.5 5.5L8 12l6.5 6.5"/>')}</button><h2></h2>`; w.append(a, c, v); marca(); }
    const S = comConteudo(), M = state.modules, tL = !!M.lift, tR = !!M.run; if(tL) S.add('forca'); if(tR) S.add('corrida');
    const nl = ({ calistenia:'Calistenia', hibrido:'Musculação e calistenia' })[typeof modalidadeAtual === 'function' ? modalidadeAtual() : ''] || 'Musculação', G = [[nl, tL ? ['forca', 'musculos'] : []], ['Corrida e cardio', tR || S.has('corrida') ? ['corrida'] : []], ['Você', ['const', 'corpo', 'metas'].concat(tL ? [] : ['musculos'])]];
    const hs = semana(), hc = G.map(([t, ks]) => { const L = ks.filter(k => S.has(k)); return L.length ? `<h3>${esc(t)}</h3>` + L.map((k, i) => { const [x, y] = valor(k); return `<button type="button" class="card pg-c${L.length % 2 && i === L.length - 1 ? ' larga' : ''}" data-k="${k}" onclick="mtProgressoAbrir('${k}')"><span class="pg-k">${svg(ICO[k])}${k === 'corrida' ? 'Distância e ritmo' : NOME[k]}</span><b>${esc(x)}</b><small>${esc(y)}</small></button>`; }).join('') : ''; }).join('');
    if(a.__h !== hs){ a.innerHTML = hs; a.__h = hs; } if(c.__h !== hc){ c.innerHTML = hc; c.__h = hc; }
    if(visto !== 'ini' && !S.has(visto)) visto = 'ini';
    // Constância tem gráficos das duas modalidades: a escolha fica ali dentro
    let q = $i('pg-qual'); if(visto === 'const' && tL && tR){ if(!q){ q = document.createElement('div'); q.id = 'pg-qual'; q.className = 'mod-toggle'; q.setAttribute('role', 'group'); q.setAttribute('aria-label', 'Modalidade dos gráficos'); w.append(q); } const hq = [['lift', nl], ['run', 'Corrida e cardio']].map(([m, n]) => `<button type="button" class="seg ${state.active === m ? 'on' : ''}" aria-pressed="${state.active === m}" onclick="mtProgressoQual('${m}')">${esc(n)}</button>`).join(''); if(q.__h !== hq){ q.innerHTML = hq; q.__h = hq; } } else if(q) q.remove();
    if(s.dataset.vista !== visto) s.dataset.vista = visto;
    const h = v.querySelector('h2'), n = NOME[visto] || ''; if(h.textContent !== n) h.textContent = n;
  }
  function vai(k){ visto = k; desenha(); scrollTo(0, 0); if(k !== 'ini') try{ dispatchEvent(new Event('resize')); }catch(e){} }
  // cada assunto abre já na modalidade dele; ao sair de Progresso a modalidade volta a ser a de antes
  let antes = null;
  function usa(m){ if(!state.modules[m] || state.active === m) return; if(antes == null) antes = state.active; state.active = m; const v = visto; renderPerf(); visto = v; }
  window.mtProgressoQual = m => { usa(m); desenha(); };
  window.mtProgressoAbrir = function(k){
    if(!desk()){ if(k === 'forca') usa('lift'); else if(k === 'corrida') usa('run'); }
    const so = [...wrap().children].filter(e => e.dataset.pg === k), cd = $i('cd-entrada');   // só a porta do cardio: abre direto
    if(k === 'corrida' && !run() && cd && so.every(e => e === cd || e.id === 'perf-run-card')) return cd.click();
    try{ history.pushState({ mtPg:k }, ''); }catch(e){} vai(k);
  };
  window.mtProgressoVoltar = function(){ if(history.state && history.state.mtPg) history.back(); else vai('ini'); };
  addEventListener('popstate', () => { if(visto !== 'ini' && !(history.state && history.state.mtPg)){ const aqui = scr() && scr().classList.contains('active'); visto = 'ini'; if(aqui) vai('ini'); } });
  // tocar na aba (ou vir de outra tela) começa pelos cartões; redesenhar a própria tela não tira a pessoa de onde está
  addEventListener('click', e => { const t = e.target.closest && e.target.closest('.tab'); if(t && visto !== 'ini'){ visto = 'ini'; setTimeout(() => { if(scr().classList.contains('active')) vai('ini'); }, 0); } }, true);
  mtGancho('goTab', { antes(t){ if(t !== 'perf' && antes != null){ if(state.modules[antes]) state.active = antes; antes = null; } }, depois(t){ if(t !== 'perf') visto = 'ini'; if(t === 'perf'){ desenha(); [60, 400].forEach(ms => setTimeout(() => { if(state.ui && state.ui.tab === 'perf' || scr().classList.contains('active')) desenha(); }, ms)); } } });
  mtGancho('perfAplica', { depois(){ try{ desenha(); }catch(e){ console.log('progresso:', e); } } });
  // atalhos antigos que rolavam até um bloco
  const corpo0 = window.pfIrCorpo; if(typeof corpo0 === 'function') window.pfIrCorpo = function(){ if(desk()) return corpo0.apply(this, arguments); goTab('perf'); setTimeout(() => { try{ pfCorpoAtualiza(); }catch(e){} mtProgressoAbrir('corpo'); }, 120); };

  // ---------- Desafios ----------
  let novAberta = false;
  function desafios(){
    const r = $i('chal-root'); if(!r) return;
    const box = $i('chal-novidades');
    if(box && !box.querySelector('details')){ const L = [...box.querySelectorAll('.chal-nov-l')], n = +T(box.querySelector('.chal-nov-t span')) || L.length;
      if(n > 1){ const d = document.createElement('details'); d.open = novAberta; d.innerHTML = `<summary><span>${n}</span><b>novidades para ver</b></summary>`; L.forEach(x => d.appendChild(x)); d.addEventListener('toggle', () => { novAberta = d.open; }); box.replaceChildren(d); box.classList.add('pg-nov'); } }
    r.querySelectorAll('.chal-lista .chal-novo').forEach(e => { e.hidden = !!box; });   // o mesmo aviso já está em Novidades
    const cq = r.querySelector('.chal-cq'); if(cq && !$i('pg-nivel')){ const R = mtEvolucao(); cq.insertAdjacentHTML('afterbegin', `<button type="button" id="pg-nivel" onclick="openEvolucao()"><span class="pg-nv">${R.nivel}</span><span><b>Nível ${R.nivel} · ${esc(R.nome)}</b><small>Faltam ${num(R.falta)} XP para o próximo</small><i><u style="width:${Math.max(2, Math.min(100, R.pct))}%"></u></i></span></button>`); }
  }
  const D = () => { try{ desafios(); }catch(e){ console.log('desafios:', e); } }, depoisD = () => { typeof mtLogo === 'function' ? mtLogo(D, 0) : D(); setTimeout(D, 80); };
  mtGancho('renderChallenges', { depois:depoisD }); mtGancho('mtDesafiosNovidades', { depois:D }); mtGancho('goTab', { depois(t){ if(t === 'challenges') depoisD(); } });

  const st = document.createElement('style'); st.id = 'rc3701a';
  st.textContent = `
#scr-perf[data-vista=ini] .wrap>:not([data-pg=ini]),#scr-perf:not([data-vista]) :is(#pg-semana,#pg-cartoes,#pg-volta),#scr-perf[data-vista=ini] #pg-volta{display:none!important}
${Object.keys(NOME).map(k => `#scr-perf[data-vista=${k}] .wrap>:not([data-pg=${k}]):not(#pg-volta)`).join(',')}{display:none!important}
#scr-perf[data-vista] .wrap>.seg-nav{order:-50!important}#scr-perf .wrap>#pg-semana{order:-39!important;margin:0 0 12px;padding:16px}#scr-perf .wrap>#pg-cartoes{order:-38!important}#scr-perf .wrap>#pg-volta{order:-60!important}
#scr-perf[data-vista=ini] .wrap>#mt62-prog{order:-30!important;margin-top:12px}
.pg-sem-t{display:flex;justify-content:space-between;align-items:baseline;gap:10px}.pg-sem-t b{font-size:17px;color:var(--text-strong)}.pg-sem-t small{font-size:13px;color:var(--text-dim)}
.pg-dias{display:grid;grid-template-columns:repeat(7,1fr);margin:14px 0}.pg-dias span{display:grid;justify-items:center;gap:5px}.pg-dias i{width:30px;height:30px;border-radius:50%;box-sizing:border-box;background:var(--surface-2,rgba(128,128,128,.14));display:grid;place-items:center}
.pg-dias .f i{background:var(--primary)}.pg-dias .f svg{width:18px;height:18px;fill:none;stroke:var(--on-primary,#17130a);stroke-width:2.6;stroke-linecap:round;stroke-linejoin:round}.pg-dias :is(.p,.h) i{background:none;border:2px solid var(--border-strong)}.pg-dias .h i{border-color:var(--primary)}
.pg-dias small{font-size:12px;color:var(--text-dim)}.pg-dias .hoje small{color:var(--text-strong);font-weight:800}
.pg-nums{display:flex;gap:10px;border-top:1px solid var(--border);padding-top:12px}.pg-nums span{flex:1;min-width:0}.pg-nums b,.pg-nums small{display:block}.pg-nums b{font-size:19px;color:var(--text-strong);font-variant-numeric:tabular-nums;white-space:nowrap}.pg-nums small{font-size:12.5px;color:var(--text-dim)}
#pg-cartoes{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}#pg-cartoes h3{grid-column:1/-1;margin:10px 2px 0;font-size:16px;font-weight:800;color:var(--text-strong)}#pg-cartoes .larga{grid-column:1/-1;min-height:92px}#scr-perf .wrap>#pg-qual{order:-55!important;margin:0 0 12px}
html .pg-c.card{margin:0;padding:14px;min-height:112px;text-align:left;display:flex;flex-direction:column;cursor:pointer;color:var(--text);font:inherit}.pg-c:active{transform:scale(.985)}
.pg-k{display:flex;align-items:center;gap:7px;font-size:13px;font-weight:700;color:var(--text-dim);margin-bottom:auto;padding-bottom:10px}.pg-k svg{flex:none;width:19px;height:19px;fill:none;stroke:var(--primary);stroke-width:1.9;stroke-linecap:round;stroke-linejoin:round}
.pg-c>b{font-size:20px;line-height:1.2;color:var(--text-strong);font-variant-numeric:tabular-nums;overflow-wrap:anywhere}.pg-c>small{font-size:12.5px;line-height:1.35;color:var(--text-dim);margin-top:2px;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
#pg-volta{display:flex;align-items:center;gap:6px;margin:0 0 12px}#pg-volta h2{margin:0;font-size:20px;color:var(--text-strong)}#pg-volta button{width:44px;height:44px;margin-left:-8px;border:0;border-radius:50%;background:none;padding:0;display:grid;place-items:center;color:var(--text-strong)}#pg-volta svg{width:26px;height:26px;fill:none;stroke:currentColor;stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round}
html:not(.mt-desk) #scr-history #hist-evo{display:none!important}
#history-list .hist-card{padding-top:11px;padding-bottom:11px}#history-list .hist-meta{gap:4px 10px}#history-list .hist-chips,#history-list .hist-meta>span:first-child:not(:last-child){display:none}
#chal-novidades.pg-nov{padding:0 12px}.pg-nov summary{display:flex;align-items:center;gap:10px;min-height:52px;cursor:pointer;list-style:none}.pg-nov summary::-webkit-details-marker{display:none}.pg-nov summary span{min-width:24px;height:24px;padding:0 7px;box-sizing:border-box;border-radius:99px;display:grid;place-items:center;background:var(--primary);color:var(--on-primary,#17130a);font-size:13px;font-weight:800}.pg-nov summary b{flex:1;font-size:15px;color:var(--text-strong)}.pg-nov summary::after{content:'';width:9px;height:9px;margin:0 6px 4px 0;border:solid var(--text-dim);border-width:0 2px 2px 0;transform:rotate(45deg)}.pg-nov details[open] summary::after{transform:rotate(225deg);margin-bottom:-4px}.pg-nov details[open]{padding-bottom:6px}
.chal-lista [hidden]{display:none!important}#mt3660-mes>.chal-recomp{display:none}
#pg-nivel{display:flex;align-items:center;gap:12px;width:100%;min-height:56px;padding:0 0 14px;margin:0 0 12px;border:0;border-bottom:1px solid var(--border);background:none;text-align:left;color:var(--text);font:inherit;cursor:pointer}#pg-nivel>span:last-child{flex:1;min-width:0}.pg-nv{flex:none;width:48px;height:48px;border-radius:50%;box-sizing:border-box;border:2px solid var(--primary);display:grid;place-items:center;font-size:19px;font-weight:800;color:var(--text-strong)}
#pg-nivel b,#pg-nivel small{display:block}#pg-nivel b{font-size:15.5px;color:var(--text-strong)}#pg-nivel small{font-size:13px;color:var(--text-dim)}#pg-nivel i{display:block;height:5px;border-radius:9px;background:var(--surface-2,rgba(128,128,128,.2));margin-top:7px;overflow:hidden}#pg-nivel u{display:block;height:100%;background:var(--primary);border-radius:9px}
@media(max-width:899px){#scr-challenges .md3-v button:nth-child(n+5){display:none}}
#scr-challenges .mt357e-prox-ev{display:none}
#scr-perf[data-vista=corpo] .pf-corpo-t,#scr-perf[data-vista] .ed-dica-rod{display:none}
html.tema-claro .pg-dias .f svg{stroke:#fff}html.tema-claro .pg-nov summary span{color:#fff}
@media(max-width:350px){.pg-c>b{font-size:16px}.pg-nums b{font-size:16px}}`;
  document.head.appendChild(st);
  if(document.readyState !== 'loading') try{ if(state && state.user && scr() && scr().classList.contains('active')) desenha(); }catch(e){}
})();
