// =====================================================================
// 9992. RC 25 — nova identidade visual e Início organizado
// ---------------------------------------------------------------------
// 1) TEMA "MetaTreino" (chave esmeralda): verde profundo, esmeralda e dourado — o tema-assinatura. Variáveis no
//    index.html (pinta sem piscar); aqui ele entra na lista de temas (grátis), no topo da escolha e vira o padrão
//    de aparelho SEM tema guardado (quem já escolheu um tema continua nele). Natal/Ano Novo não mudam.
// 2) CAMADA VISUAL COMUM (todos os temas, só variáveis do tema): cartões com o mesmo raio e borda, títulos de
//    seção, números tabulares, segmentos e barras iguais. Nada de cor fixa: cada tema mantém a sua paleta.
// 3) INÍCIO, nesta ordem: treino de hoje (o mesmo cartão, mais destacado) → prontidão → SEMANA (um cartão só:
//    os 7 dias com o que estava previsto e o que foi feito de cada modalidade + "4 de 5 treinos") → evolução e
//    meta (resumo compacto) → os outros cartões (peso, sugestão, desafio, fase…), que continuam em
//    "Personalizar início". Os anéis concêntricos (com o texto que estourava) e a grade "Semana" repetiam a
//    mesma informação: viraram o cartão SEMANA. Quem tinha escondido os dois continua sem; quem mudou a ordem
//    do Início mantém a ordem (a SEMANA ocupa o lugar da "Atividade da semana").
// 4) PROGRESSO em três perguntas (quando a ordem não foi personalizada): "Estou ficando mais forte?",
//    "Estou melhorando na corrida?" e "Estou sendo constante?". Os mesmos blocos de antes, agrupados.
// =====================================================================

// ---------- 1. tema MetaTreino ----------
try{
  THEMES.esmeralda = { nome:'MetaTreino', sub:'Assinatura · verde profundo, esmeralda e dourado', bar:'#06120d', prev:{ bg:'#06120d', a:'#cfa95e', b:'#4fc08d', c:'#163024' } };
  if(!TEMAS_GRATIS.includes('esmeralda')) TEMAS_GRATIS.unshift('esmeralda');
  if(typeof TEMAS_NOTURNOS !== 'undefined' && !TEMAS_NOTURNOS.includes('esmeralda')) TEMAS_NOTURNOS.unshift('esmeralda');
  if(typeof TEMA_ORDEM_CAD !== 'undefined' && !TEMA_ORDEM_CAD.includes('esmeralda')) TEMA_ORDEM_CAD.unshift('esmeralda');
  if(typeof MT_RECURSOS !== 'undefined' && MT_RECURSOS.temas) MT_RECURSOS.temas.txt = 'Os temas do app. No Básico ficam MetaTreino (verde e dourado), Brasa (escuro), Areia (claro), Ardósia e os de temporada: Natal (1º/11 a 26/12) e Ano Novo (27/12 a 2/1).';
  // o app.js aplicou o tema antes desta parte existir: se o aparelho guardou "esmeralda", reaplica
  const guardado = localStorage.getItem('metatreino_theme');
  if(guardado === 'esmeralda' && document.documentElement.getAttribute('data-theme') !== 'esmeralda' && !temaSazonal(document.documentElement.getAttribute('data-theme'))) applyTheme('esmeralda', true);
}catch(e){ console.log('tema MetaTreino:', e); }
// o padrão do app (sem escolha guardada) passa a ser o MetaTreino; um nome de tema desconhecido também cai nele
if(typeof window.normalizaTema === 'function'){
  const _ntRC25 = window.normalizaTema;
  window.normalizaTema = function(t){ if(t === 'esmeralda') return t; if(t === 'dark' || t === 'light' || THEMES[t]) return _ntRC25.apply(this, arguments); return 'esmeralda'; };
}
if(typeof window.temaPadraoApp === 'function') window.temaPadraoApp = function(){ return (typeof temporadaAtual === 'function' && temporadaAtual()) || 'esmeralda'; };
if(typeof window.temaGratisDe === 'function'){ const _tgRC25 = window.temaGratisDe; window.temaGratisDe = function(t){ const r = _tgRC25.apply(this, arguments); return r === 'zepp' ? 'esmeralda' : r; }; }
// o app.js aplica o tema antes desta parte existir e, sem conhecer "esmeralda", grava "zepp" no aparelho.
// Aqui desfaz SÓ isso: se antes de o app rodar o aparelho não tinha tema (ou tinha o MetaTreino), volta para ele.
try{
  const ini = window.__mtTemaInicial, agora = localStorage.getItem('metatreino_theme');
  if((ini === null || ini === undefined || ini === 'esmeralda') && (agora === 'zepp' || (agora === null && document.documentElement.getAttribute('data-theme') === 'zepp'))){
    if(ini === 'esmeralda') localStorage.setItem('metatreino_theme', 'esmeralda'); else if(agora !== null) localStorage.removeItem('metatreino_theme');
    const sz = document.documentElement.getAttribute('data-theme');
    if(!temaSazonal(sz)) applyTheme(ini === 'esmeralda' ? 'esmeralda' : temaPadraoApp(), true);
  }
}catch(e){ console.log('tema MetaTreino (início):', e); }
// o carrossel de temas do cadastro pode ter sido montado antes do MetaTreino existir: remonta com ele.
// Um carrossel que já saiu da tela não aplica mais tema (o "parou de rolar" dele ainda podia chegar depois).
if(typeof window._tcAplica === 'function'){ const _tcaRC25 = window._tcAplica; window._tcAplica = function(tc){ if(tc && tc.isConnected === false) return; return _tcaRC25.apply(this, arguments); }; }
try{ if(document.querySelector('#wz-temas .tc') && typeof wzRenderTemas === 'function') wzRenderTemas(); }catch(e){}
try{ if(state && state.user && typeof mtTemaPadraoConfere === 'function') mtTemaPadraoConfere(); }catch(e){}
if(typeof window.temaForaNatal === 'function'){
  const _tfnRC25 = window.temaForaNatal;
  window.temaForaNatal = function(){ let t = null; try{ t = (state && state.prefs && state.prefs.temaForaNatal) || localStorage.getItem(NATAL_FORA_KEY); }catch(e){} return t ? _tfnRC25.apply(this, arguments) : 'esmeralda'; };
}

// ---------- 3. Início ----------
const SI_DIA = 86400000, SI_NOMES = ['Seg','Ter','Qua','Qui','Sex','Sáb','Dom'];
function _siMods(){ return ['lift','run'].filter(m=>state.modules && state.modules[m] && state.modules[m].plan); }
// a semana integrada: por dia, o que estava previsto e o que foi feito em cada modalidade
function mtSemanaIntegrada(){
  const ini = mtSemanaIni(Date.now()), h0 = mtDia0(), mods = _siMods();
  const dias = []; const tot = { lift:{ p:0, f:0 }, run:{ p:0, f:0, km:0, min:0 } };
  for(let d = 0; d < 7; d++){
    const t0 = ini + d*SI_DIA, t1 = t0 + SI_DIA; const itens = [];
    mods.forEach(m=>{
      const mod = state.modules[m];
      const prev = (mod.plan.workouts||[]).find(w=>w.dayIdx === d + 1 && !w.cali);
      const feitos = (mod.history||[]).filter(h=>h && h.at >= t0 && h.at < t1);
      const pulou = (state.skips||[]).some(s=>s.module === m && s.at >= t0 && s.at < t1);
      if(prev) tot[m].p++;
      feitos.forEach(h=>{ tot[m].f++; if(m === 'run'){ tot.run.km += +h.distance || 0; tot.run.min += +h.duration || 0; } });
      if(feitos.length) feitos.forEach(h=>itens.push({ m, st:'feito', nome:h.name || (prev && prev.name) || '' }));
      else if(prev) itens.push({ m, st: t0 > h0 ? 'previsto' : t0 === h0 ? 'hoje' : (pulou ? 'pulou' : 'faltou'), nome:prev.name || '' });
    });
    dias.push({ d:d + 1, t0, hoje: t0 === h0, futuro: t0 > h0, itens });
  }
  let S = null; try{ S = mtSemanaAtiv(); }catch(e){}
  const plan = S ? S.plan : tot.lift.p + tot.run.p, feitos = S ? S.feitos : tot.lift.f + tot.run.f;
  return { dias, tot, plan, feitos, ferias: typeof vacationActive === 'function' && vacationActive() };
}
const _siIco = m=>_icoHtml(m === 'run' ? 'run' : 'dumbbell');
function mtSemanaCartaoHTML(){
  const W = mtSemanaIntegrada(); const pct = W.plan ? Math.min(100, Math.round(W.feitos / W.plan * 100)) : 0;
  const ST = { feito:'feito', previsto:'previsto', hoje:'hoje', faltou:'não feito', pulou:'pulado' };
  const dia = x=>{ const lab = x.itens.length ? x.itens.map(i=>`${i.m === 'run' ? 'corrida' : 'musculação'} ${ST[i.st]}`).join(', ') : 'descanso';
    return `<button type="button" class="si-dia${x.hoje ? ' hoje' : ''}${x.futuro ? ' fut' : ''}" onclick="openDayDetail(${x.t0})" aria-label="${SI_NOMES[x.d-1]}: ${lab}">
      <span class="si-n">${SI_NOMES[x.d-1]}</span><span class="si-it">${x.itens.length ? x.itens.slice(0,2).map(i=>`<i class="si-m ${i.m} ${i.st}">${_siIco(i.m)}</i>`).join('') : '<i class="si-m livre">–</i>'}</span></button>`; };
  const L = []; if(W.tot.lift.p || W.tot.lift.f) L.push(`<span class="si-leg lift">${_siIco('lift')} Musculação <b>${W.tot.lift.f}</b>${W.tot.lift.p ? ' de ' + W.tot.lift.p : ''}</span>`);
  if(W.tot.run.p || W.tot.run.f) L.push(`<span class="si-leg run">${_siIco('run')} Corrida <b>${W.tot.run.f}</b>${W.tot.run.p ? ' de ' + W.tot.run.p : ''}${W.tot.run.km ? ` · ${W.tot.run.km.toFixed(1).replace('.', ',')} km` : ''}</span>`);
  const resumo = W.ferias ? 'Férias: a semana não conta' : W.plan ? `<b>${W.feitos}</b> de ${W.plan} ${W.plan === 1 ? 'treino' : 'treinos'}` : W.feitos ? `<b>${W.feitos}</b> ${W.feitos === 1 ? 'atividade' : 'atividades'}` : 'Sem treinos previstos';
  return `<div class="si-cab"><h3>Semana</h3><span class="si-res">${resumo}</span></div>
    <div class="si-dias">${W.dias.map(dia).join('')}</div>
    ${W.plan ? `<div class="si-barra" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pct}" aria-label="Progresso da semana"><i style="width:${pct}%"></i></div>` : ''}
    ${L.length ? `<div class="si-legs">${L.join('')}</div>` : ''}`;
}
function mtSemanaCartao(){
  try{ const el = $('home-quick'); if(!el) return; el.classList.add('si-card'); el.style.cursor = 'default'; el.innerHTML = mtSemanaCartaoHTML(); }catch(e){ console.log('semana (início):', e); }
}
if(typeof window.renderQuickStats === 'function'){
  const _rqsRC25 = window.renderQuickStats;
  window.renderQuickStats = function(){ const r = _rqsRC25.apply(this, arguments); mtSemanaCartao(); return r; };
}
// personalização: a "Semana" (grade) some da lista — o cartão SEMANA ocupa o lugar da "Atividade da semana"
try{
  const ia = INICIO_BLOCOS.find(b=>b.k === 'atividade'); if(ia){ ia.nome = 'Semana'; ia.desc = 'Os 7 dias com musculação e corrida, e o progresso da semana'; }
  const is = INICIO_BLOCOS.findIndex(b=>b.k === 'semana'); if(is >= 0) INICIO_BLOCOS.splice(is, 1);
  if(!INICIO_BLOCOS.some(b=>b.k === 'evolucao')){ const ip = INICIO_BLOCOS.findIndex(b=>b.k === 'peso');
    INICIO_BLOCOS.splice(ip >= 0 ? ip : INICIO_BLOCOS.length, 0, { k:'evolucao', nome:'Evolução e meta', desc:'O exercício que mais evoluiu e a sua meta, se houver', sel:['#home-evo'] }); }
}catch(e){ console.log('início (blocos):', e); }
if(typeof window.inicioOcultos === 'function'){
  const _ocRC25 = window.inicioOcultos;
  window.inicioOcultos = function(){
    const r = (_ocRC25.apply(this, arguments) || []).slice();
    try{
      // antes eram dois blocos: se a pessoa deixou um deles visível, a SEMANA aparece
      const sv = Array.isArray(state.inicioOcultos) && !state.inicioOcultos.includes('semana');
      if(r.includes('atividade') && sv && state.inicioOcultos && !state.inicioOcultos.includes('__rc25')) r.splice(r.indexOf('atividade'), 1);
    }catch(e){}
    return r.filter(k=>k !== 'semana');
  };
}
// evolução e meta (compacto)
function mtInicioEvoHTML(){
  let b = null; try{ b = mtEvolucaoExercicios().find(x=>x.pct > 0); }catch(e){}
  let S = null; try{ S = mtMetaPesoStatus(); }catch(e){}
  if(!b && !S) return '';
  const pct = x=>(typeof _evPct === 'function' ? _evPct(x) : '+' + x.pct + '%');
  return `<button type="button" class="he-btn" onclick="mtEvolucaoAbrir()"><span class="he-ico">${_icoHtml('chart')}</span><span class="he-t"><small>Sua evolução</small>${b ? `<b>${mtEsc(b.nome)} <em>${pct(b)}</em></b><span>força estimada em ${b.dias} dias${b.conf === 'boa' ? '' : ' · poucos registros'}</span>` : '<b>Registre as séries</b><span>a evolução aparece com 3 semanas de registros</span>'}</span><span class="he-v">›</span></button>
    ${S ? `<div class="he-meta"><span>${_icoHtml('target')} Meta de peso: <b>${String(S.m.kg).replace('.', ',')} kg</b></span><span class="he-bar"><i style="width:${S.pct}%"></i></span><span class="he-pc">${S.pct}%</span></div>` : ''}`;
}
function mtInicioEvo(){
  try{
    const wrap = document.querySelector('#scr-home .wrap'); if(!wrap) return;
    let el = $('home-evo'); const h = mtInicioEvoHTML();
    if(!h){ if(el) el.remove(); return; }
    if(!el){ el = document.createElement('div'); el.id = 'home-evo'; el.className = 'card he-card'; const q = $('home-quick'); (q && q.parentNode === wrap) ? q.after(el) : wrap.appendChild(el); }
    el.innerHTML = h;
  }catch(e){ console.log('início (evolução):', e); }
}
mtGancho('renderHome', { depois(){ mtSemanaCartao(); mtInicioEvo(); mtInicioOrdemRC25(); } });
mtGancho('goTab', { depois(t){ if(t === 'home') setTimeout(()=>{ mtSemanaCartao(); mtInicioEvo(); }, 0); } });
// ordem padrão (só para quem nunca reordenou o Início): a sugestão inteligente desce para depois da semana
function mtInicioOrdemRC25(){
  try{ let st = document.getElementById('rc25-ordem-css'); if(!st){ st = document.createElement('style'); st.id = 'rc25-ordem-css'; document.head.appendChild(st); }
    st.textContent = (Array.isArray(state.inicioOrdem) && state.inicioOrdem.length) ? '' : '#scr-home .wrap > #home-smart{order:36!important} #scr-home .wrap > #home-evo{order:33!important}'; }catch(e){}
}

// ---------- 4. Progresso em três perguntas ----------
const PF_SECOES = [
  { id:'forca', t:'Estou ficando mais forte?', ks:['#ev-card','#mm-entrada','#perf-evo','#card-records','#perf-cali'], o:6 },
  { id:'corrida', t:'Estou melhorando na corrida?', ks:['#perf-run-card','#cd-entrada'], o:30 },
  { id:'const', t:'Estou sendo constante?', ks:['#perf-resumo','[data-pb="calendario"]','[data-pb="constancia"]','[data-pb="metas"]','[data-pb="distribuicao"]'], o:50 }
];
function mtProgressoSecoes(){
  try{
    const wrap = document.querySelector('#scr-perf .wrap'); if(!wrap) return;
    let personal = false; try{ personal = !!_pfCfg().ordem; }catch(e){}
    let st = document.getElementById('rc25-pf-css'); if(!st){ st = document.createElement('style'); st.id = 'rc25-pf-css'; document.head.appendChild(st); }
    wrap.querySelectorAll('.pf-sec').forEach(e=>e.remove());
    if(personal){ st.textContent = ''; return; }
    const R = [];
    PF_SECOES.forEach(S=>{
      const vis = S.ks.map(s=>wrap.querySelector(':scope > ' + s)).filter(e=>e && getComputedStyle(e).display !== 'none');
      S.ks.forEach((s, i)=>R.push(`#scr-perf .wrap > ${s}{order:${S.o + 1 + i}!important}`));
      if(!vis.length) return;
      const h = document.createElement('h2'); h.className = 'pf-sec'; h.dataset.sec = S.id; h.textContent = S.t; h.style.order = S.o; wrap.appendChild(h);
    });
    st.textContent = R.join('\n');
  }catch(e){ console.log('progresso (seções):', e); }
}
if(typeof window.perfAplica === 'function') mtGancho('perfAplica', { depois(){ setTimeout(mtProgressoSecoes, 0); } });
mtGancho('goTab', { depois(t){ if(t === 'perf') setTimeout(mtProgressoSecoes, 30); } });

// ---------- 2. camada visual comum ----------
(function(){ if(document.getElementById('rc25-visual-css')) return; const s = document.createElement('style'); s.id = 'rc25-visual-css';
s.textContent = `
/* números alinhados em todo lugar que mostra medida */
.si-res,.he-t b,.stat,.stat-mini,.met-v,.ev-pct,.pt-nivel,.today .t-dur{font-variant-numeric:tabular-nums}
/* títulos de seção (Progresso, Desafios, Perfil) */
.pf-sec{margin:22px 2px 10px;font-size:13px;font-weight:800;letter-spacing:.06em;text-transform:uppercase;color:var(--primary)}
.pf-sec:first-of-type{margin-top:14px}
#scr-challenges .chal-sec > h2,#scr-challenges .chal-sec > h3,#scr-profile .section-lbl{letter-spacing:.06em;text-transform:uppercase;font-size:12.5px;font-weight:800;color:var(--primary)}
/* Início: treino de hoje como peça principal */
#scr-home .today{border-radius:22px}
#scr-home .today h2,#scr-home .today .t-name{letter-spacing:-.01em}
#scr-home .mod-toggle{background:var(--surface);border:1px solid var(--border);border-radius:14px;padding:4px;gap:4px}
#scr-home .mod-toggle .seg{border-radius:10px;min-height:40px}
/* SEMANA (cartão único) */
#scr-home .week{display:none!important}
#home-quick.si-card{display:block;padding:14px 14px 12px;border-radius:18px;background:var(--surface);border:1px solid var(--border)}
.si-cab{display:flex;align-items:baseline;justify-content:space-between;gap:8px;margin-bottom:10px}
.si-cab h3{margin:0;font-size:16px;color:var(--text-strong)}
.si-res{font-size:13px;color:var(--text-dim)} .si-res b{color:var(--text-strong);font-size:15px}
.si-dias{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:4px}
.si-dia{display:flex;flex-direction:column;align-items:center;gap:6px;padding:8px 0 7px;border-radius:12px;border:1px solid transparent;background:transparent;color:var(--text-dim);font:inherit;cursor:pointer;min-width:0}
.si-dia.hoje{border-color:var(--line-primary);background:var(--tint-primary)}
.si-n{font-size:11px;font-weight:700;letter-spacing:.02em}
.si-dia.hoje .si-n{color:var(--primary)}
.si-it{display:flex;flex-direction:column;align-items:center;gap:3px;min-height:52px;justify-content:center}
.si-m{display:grid;place-items:center;width:24px;height:24px;border-radius:50%;font-style:normal;font-size:12px;line-height:1;color:var(--text-mute);border:1.5px solid var(--border-strong,var(--border))}
.si-m .ico,.si-m svg{width:14px;height:14px}
.si-m.feito.lift{background:var(--lift);border-color:var(--lift);color:var(--on-primary)}
.si-m.feito.run{background:var(--run);border-color:var(--run);color:#0b1a12}
${(typeof TEMAS_CLAROS !== 'undefined' ? TEMAS_CLAROS : ['claro','areia']).map(t=>`[data-theme="${t}"] .si-m.feito.run`).join(',')}{color:#fff}
.si-m.previsto.lift,.si-m.hoje.lift{border-color:var(--lift);color:var(--lift)}
.si-m.previsto.run,.si-m.hoje.run{border-color:var(--run);color:var(--run)}
.si-m.hoje{box-shadow:0 0 0 3px var(--tint-primary)}
.si-m.faltou,.si-m.pulou{opacity:.45;border-style:dashed}
.si-m.livre{border-color:transparent;color:var(--text-mute)}
.si-barra{height:6px;border-radius:999px;background:var(--surface-2);overflow:hidden;margin:12px 2px 0}
.si-barra i{display:block;height:100%;border-radius:999px;background:var(--grad-primary,var(--primary))}
.si-legs{display:flex;flex-wrap:wrap;gap:6px 14px;margin:10px 2px 0;font-size:12.5px;color:var(--text-dim)}
.si-leg{display:inline-flex;align-items:center;gap:5px} .si-leg b{color:var(--text-strong)}
.si-leg .ico,.si-leg svg{width:14px;height:14px}
.si-leg.lift .ico{color:var(--lift)} .si-leg.run .ico{color:var(--run)}
/* evolução e meta (compacto) */
#home-evo{order:33;padding:4px 6px;border-radius:18px}
#home-evo .he-btn{display:flex;align-items:center;gap:12px;width:100%;padding:10px 8px;background:transparent;border:0;color:var(--text);font:inherit;text-align:left;cursor:pointer}
#home-evo .he-ico{flex:0 0 38px;height:38px;border-radius:12px;display:grid;place-items:center;background:var(--tint-primary);color:var(--primary)}
#home-evo .he-ico svg{width:20px;height:20px}
#home-evo .he-t{flex:1;min-width:0;display:flex;flex-direction:column;gap:1px}
#home-evo .he-t small{font-size:11.5px;font-weight:700;letter-spacing:.05em;text-transform:uppercase;color:var(--text-mute)}
#home-evo .he-t b{font-size:15px;color:var(--text-strong);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
#home-evo .he-t b em{font-style:normal;color:var(--accent)}
#home-evo .he-t span{font-size:12px;color:var(--text-dim)}
#home-evo .he-v{color:var(--text-mute);font-size:20px}
#home-evo .he-meta{display:flex;align-items:center;gap:10px;padding:8px 8px 10px;border-top:1px solid var(--border);font-size:12.5px;color:var(--text-dim)}
#home-evo .he-meta > span:first-child{display:inline-flex;align-items:center;gap:5px;white-space:nowrap}
#home-evo .he-meta .ico,#home-evo .he-meta svg{width:14px;height:14px;color:var(--primary)}
#home-evo .he-bar{flex:1;height:6px;border-radius:999px;background:var(--surface-2);overflow:hidden}
#home-evo .he-bar i{display:block;height:100%;background:var(--accent);border-radius:999px}
#home-evo .he-pc{font-weight:800;color:var(--text-strong);font-variant-numeric:tabular-nums}
#pf-mod.mod-current{flex-wrap:wrap;row-gap:10px} #pf-mod.mod-current > div[style*="flex:1"]{min-width:0} #pf-mod.mod-current .btn{white-space:nowrap;flex:0 0 auto;margin-left:auto}
@media (max-width:360px){ .si-m{width:21px;height:21px} .si-n{font-size:10.5px} .si-dias{gap:2px} }
`; document.head.appendChild(s); })();
Object.assign(window, { mtSemanaIntegrada, mtSemanaCartaoHTML, mtSemanaCartao, mtInicioEvo, mtInicioEvoHTML, mtProgressoSecoes, mtInicioOrdemRC25 });
