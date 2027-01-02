// =====================================================================
// 9992. RC 25 — nova identidade visual e Início organizado
// ---------------------------------------------------------------------
// 1) (RC 25.1) O tema "MetaTreino" (esmeralda) criado na RC 25 foi retirado: era quase igual ao Natal. Quem o
//    escolheu vai para o Zepp (parte 9994). Os demais temas foram refinados no index.html.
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

// ---------- 1. (RC 25.1) o tema "MetaTreino" saiu: era quase igual ao Natal. Fica só a proteção do carrossel ----------
// Um carrossel de temas que já saiu da tela não aplica mais tema (o "parou de rolar" dele ainda podia chegar depois).
if(typeof window._tcAplica === 'function'){ const _tcaRC25 = window._tcAplica; window._tcAplica = function(tc){ if(tc && tc.isConnected === false) return; if(typeof mtGestoRecente === 'function' && !mtGestoRecente()) return; return _tcaRC25.apply(this, arguments); };   /* RC 25.1: só depois de um toque (a rolagem inicial do carrossel, feita pelo app, não é escolha) */ }

// ---------- 3. Início ----------
const SI_DIA = 86400000, SI_NOMES = ['Seg','Ter','Qua','Qui','Sex','Sáb','Dom'];
function _siMods(){ return ['lift','run'].filter(m=>state.modules?.[m]); }
// a semana integrada: por dia, o que estava previsto e o que foi feito em cada modalidade
function _siTipo(h, m, prev, camVale){
  if(m !== 'run') return m;
  if(h.activity === 'bike' || h.activity === 'ciclismo') return 'bike';   // 36.49 teste 2: pedal é ciclismo mesmo quando foi feito no lugar da corrida do plano
  if(prev && String(h.id) === String(prev.k)) return 'run';
  const a = h.activity || 'corrida';
  if(a === 'caminhada') return 'walk';
  return a === 'bike' || a === 'ciclismo' ? 'bike' : 'run';
}
function mtSemanaIntegrada(){
  const ini = mtSemanaIni(Date.now()), h0 = mtDia0(), mods = _siMods();
  const agenda = _awPlanoSemana();
  const dias = []; const tot = { lift:{ p:0, f:0 }, run:{ p:0, f:0, km:0, min:0 }, walk:{ p:0, f:0, km:0, min:0 }, bike:{ p:0, f:0, km:0, min:0 } };
  for(let d = 0; d < 7; d++){
    const t0 = ini + d*SI_DIA, t1 = t0 + SI_DIA; const itens = [];
    mods.forEach(m=>{
      const mod = state.modules[m];
      // RC 27.1: as sessões de calistenia (plano de calistenia ou dias de calistenia do híbrido) são treinos do plano
      // como os outros — antes ficavam de fora (o dia aparecia vazio e a contagem não as somava)
      const slot = agenda.find(i=>i.m===m && i.w.dayIdx === d+1);
      const prev = slot && slot.w;
      // RC 36.14: caminhada e bike registradas são da modalidade delas, e não "corrida" (a não ser que sejam a sessão do plano de corrida)
      const doDia = (mod.history||[]).filter(h=>h && h.at >= t0 && h.at < t1 && h.at <= Date.now() && (m !== 'run' || h.activity !== 'forca'));
      const camPlano = prev && prev.motor && ['caminhada','camcorre'].includes(prev.motor.tipo);
      const feitos = doDia.filter(h=>_siTipo(h, m, prev, camPlano) === m);
      const pulou = slot?.st === 'desc';
      if(prev) tot[m].p++;
      if(slot && slot.feito) tot[m].cumpridos=(tot[m].cumpridos||0)+1;
      feitos.forEach(h=>{ tot[m].f++; if(m === 'run'){ tot.run.km += +h.distance || 0; tot.run.min += +h.duration || 0; } });
      const ehCali = h=>m === 'lift' && !!((h && h.cali) || (h && h.id && (mod.plan?.workouts||[]).some(w=>w.k === h.id && w.cali)) || (!h && prev && prev.cali));
      const antesDoPlano = t0 < h0 && mod.startAt && t0 < mtDia0(mod.startAt);   // o plano ainda não existia neste dia
      if(feitos.length) feitos.forEach(h=>itens.push({ m, mk:m, cali:ehCali(h), st:'feito', nome:h.name || (prev && prev.name) || '', at:h.at, id:h.id || null, km:+h.distance || 0, min:+h.duration || 0 }));
      if(prev && !antesDoPlano && !slot.feito) itens.push({ m, mk:m, cali:ehCali(null), st: pulou ? 'pulou' : t0 > h0 ? 'previsto' : t0 === h0 ? 'hoje' : 'faltou', nome:prev.name || '', min:+prev.duration || 0 });
    });
    const Rn = (state.modules||{}).run, pRun = Rn && Rn.plan ? (Rn.plan.workouts||[]).find(w=>w.dayIdx === d + 1) : null;
    const camRun = pRun && pRun.motor && ['caminhada','camcorre'].includes(pRun.motor.tipo);
    for(const h of Rn?.history || []){
      if(h?.activity!=='forca' || !(h.at>=t0 && h.at<t1 && h.at<=Date.now())) continue;
      tot.lift.f++;
      itens.push({m:'lift',mk:'run',st:'feito',nome:h.name || 'Musculação',at:h.at,id:h.id || null,min:+h.duration || 0});
    }
    const prova=pRun?.motor?.tipo==='prova' && pRun;
    if(prova && (!Rn.startAt || t0>=mtDia0(Rn.startAt)) && !mtVinculosSemana('run').has(String(prova.k))){
      itens.push({m:'run',mk:'run',nome:prova.name || 'Prova',min:+prova.duration || 0,st:t0>h0?'previsto':t0===h0?'hoje':'faltou'});
    }
    ['walk','bike'].forEach(m=>{
      const feitos = ((Rn && Rn.history)||[]).filter(h=>h && h.at >= t0 && h.at < t1 && h.at <= Date.now() && _siTipo(h, 'run', pRun, camRun) === m);
      feitos.forEach(h=>{ tot[m].f++; tot[m].km += +h.distance || 0; tot[m].min += +h.duration || 0; itens.push({ m, mk:'run', st:'feito', nome:h.name || '', at:h.at, id:h.id || null, km:+h.distance || 0, min:+h.duration || 0 }); });
    });
    dias.push({ d:d + 1, t0, hoje: t0 === h0, futuro: t0 > h0, itens });
  }
  const plan=agenda.length, feitos=agenda.filter(i=>i.feito).length;
  for(const m of ['lift','run']){
    const T=tot[m], n=T.cumpridos || 0;
    T.extras=Math.max(0,T.f-agenda.filter(i=>i.m===m && i.feito && _siTipo(i.feito,m,i.w,false)===m).length);
    T.f=n+T.extras; T.cumpridos=n;
  }
  return { dias, tot, plan, feitos, ferias: typeof vacationActive === 'function' && vacationActive() };
}
// RC 27.1: calistenia tem o próprio desenho (pessoa na barra fixa), no mesmo traço dos outros ícones
try{ if(typeof ICO_SVG !== 'undefined' && !ICO_SVG.cali) ICO_SVG.cali = '<path d="M3.5 3.5h17"/><path d="M8.6 3.5l1.6 5.2M15.4 3.5l-1.6 5.2"/><circle cx="12" cy="7.2" r="1.7"/><path d="M10.2 8.7l1.8 1.2 1.8-1.2M12 9.9v5.3M12 15.2l-2.2 5.3M12 15.2l2.2 5.3"/>'; }catch(e){}
try{ if(typeof ICO_SVG !== 'undefined' && !ICO_SVG.walk) ICO_SVG.walk = '<circle cx="12.6" cy="4" r="1.9"/><path d="M11.8 8v6M11.8 14l-3.3 6.5M11.8 14l2.9 2.8.8 3.7M11.8 8.4l-3.6 2.4-.4 3.2M11.8 8.4l2.6 3 3 1"/>'; }catch(e){}
const _siIco = (m, cali)=>_icoHtml(m !== 'lift' ? m : cali ? 'cali' : 'dumbbell');
const _siCali = it=>it.m === 'lift' && it.cali;
const _siNomeMod = it=>it.m === 'run' ? 'Corrida' : it.m === 'walk' ? 'Caminhada' : it.m === 'bike' ? 'Ciclismo' : it.cali ? 'Calistenia' : 'Musculação';
// nome da modalidade de força na legenda: o do plano (Musculação, Calistenia ou Híbrido)
const _siNomeLift = ()=>{ try{ return ({ calistenia:'Calistenia', hibrido:'Híbrido' })[modalidadeAtual()] || 'Musculação'; }catch(e){ return 'Musculação'; } };
const SI_ST = { feito:'feito', previsto:'previsto', hoje:'hoje', faltou:'não feito', pulou:'pulado' };
const SI_ST_TX = { feito:'Feito', previsto:'Previsto', hoje:'Hoje', faltou:'Não feito', pulou:'Pulado' };
const SI_DIA_LONGO = ['Segunda-feira','Terça-feira','Quarta-feira','Quinta-feira','Sexta-feira','Sábado','Domingo'];
let _siSel = null;   // dia com 2+ atividades aberto na lista (t0); null = o padrão
// RC 25.1: dia com UMA atividade = o ícone de sempre. Dia com DUAS OU MAIS = um marcador único com o número
// (anel nas cores das modalidades; cheio quando tudo foi feito, meio cheio quando parte) e, embaixo da grade,
// uma linha por atividade (modalidade, nome, situação e km/min), cada uma abre a própria atividade.
function _siMarcador(x){
  if(!x.itens.length) return '<i class="si-m livre">–</i>';
  const ms = [...new Set(x.itens.map(i=>i.m))];
  const extra = x.itens.length > ms.length ? `<b class="si-cont" aria-hidden="true">${x.itens.length}</b>` : '';
  if(ms.length === 1){
    // uma modalidade (uma ou mais vezes no dia): o ícone de sempre; se repetiu, um número pequeno no canto
    const its=x.itens, st=its.find(i=>i.st!=='feito')?.st || 'feito';
    return `<i class="si-m ${ms[0]} ${st}${extra ? ' com-cont' : ''}">${_siIco(ms[0], its.every(_siCali))}${extra}</i>`;
  }
  // RC 26: musculação + corrida no mesmo dia = um círculo cortado na diagonal: metade do halter (na cor da
  // musculação) encontrando metade do corredor (na cor da corrida). Cada metade mostra a situação da sua modalidade.
  const st = m=>{ const a = x.itens.filter(i=>i.m === m); return a.find(i=>i.st!=='feito')?.st || 'feito'; };
  // RC 36.14: três ou mais modalidades = um anel com o número e a cor de cada uma (a lista do dia mostra os nomes)
  if(ms.length > 2){ const f = 100 / ms.length, n = ms.filter(m=>st(m) === 'feito').length;
    return `<i class="si-m si-n3${n === ms.length ? ' tudo' : ''}" style="background:linear-gradient(var(--surface),var(--surface)) padding-box,conic-gradient(${ms.map((m, k)=>`var(--${m}) ${f*k}% ${f*(k+1)}%`).join(',')}) border-box">${ms.length}</i>`; }
  const [mA, mB] = ms;
  const u = 'sd' + x.t0, ico = k=>(typeof ICO_SVG !== 'undefined' && ICO_SVG[k]) || '';
  return `<i class="si-m si-duo L-${st(mA)} R-${st(mB)}${extra ? ' com-cont' : ''}" style="--cl:var(--${mA});--cr:var(--${mB})"><svg viewBox="0 0 28 28" aria-hidden="true">
    <defs><clipPath id="${u}a"><path d="M0 0H28L0 28Z"/></clipPath><clipPath id="${u}b"><path d="M28 0V28H0Z"/></clipPath><clipPath id="${u}c"><circle cx="14" cy="14" r="14"/></clipPath></defs>
    <g clip-path="url(#${u}c)"><path class="sd-fl" d="M0 0H28L0 28Z"/><path class="sd-fr" d="M28 0V28H0Z"/>
    <g clip-path="url(#${u}a)" class="sd-il"><g transform="translate(3 3) scale(.52)">${ico(mA !== 'lift' ? mA : x.itens.filter(i=>i.m === 'lift').every(_siCali) ? 'cali' : 'dumbbell')}</g></g>
    <g clip-path="url(#${u}b)" class="sd-ir"><g transform="translate(12.5 12.5) scale(.52)">${ico(mB)}</g></g>
    <path class="sd-corte" d="M28 0L0 28"/></g></svg>${extra}</i>`;
}
// dia que abre a lista embaixo da grade: 2+ atividades, ou caminhada/ciclismo (para mostrar tempo e intensidade)
const _siAbre = x=>x.itens.length > 1 || x.itens.some(i=>i.m === 'walk' || i.m === 'bike');
function _siPadraoSel(W){
  const hj = W.dias.find(x=>x.hoje); if(hj && _siAbre(hj)) return hj.t0;
  const multi = W.dias.filter(x=>x.itens.length > 1); if(!multi.length) return null;
  const passados = multi.filter(x=>!x.futuro); return (passados.length ? passados[passados.length - 1] : multi[0]).t0;
}
function _siLinhas(x){
  if(!x || !_siAbre(x)) return '';
  const det = i=>i.m !== 'lift' ? (i.km ? `${(Math.round(i.km*100)/100).toLocaleString('pt-BR')} km` : i.min ? `${Math.round(i.min)} min` : '') : (i.min ? `${Math.round(i.min)} min` : '');
  return `<div class="si-lista" role="group" aria-label="${SI_DIA_LONGO[x.d-1]}: ${x.itens.length} ${x.itens.length === 1 ? 'atividade' : 'atividades'}">
    <div class="si-lista-t">${x.hoje ? 'Hoje · ' : ''}${SI_DIA_LONGO[x.d-1]}</div>
    ${x.itens.map((i, k)=>`<button type="button" class="si-linha ${i.m} ${i.st}" onclick="mtSiAbrir(${x.t0},${k})">
      <i class="si-m ${i.m} ${i.st}">${_siIco(i.m, i.cali)}</i>
      <span class="si-l-t"><b>${_siNomeMod(i)}</b><small>${mtEsc(i.nome || '')}</small></span>
      <span class="si-l-s"><em class="si-st ${i.st}">${SI_ST_TX[i.st]}</em>${det(i) ? `<small>${det(i)}</small>` : ''}</span><span class="si-l-v" aria-hidden="true">›</span></button>`).join('')}
  </div>`;
}
function mtSemanaCartaoHTML(){
  const W = mtSemanaIntegrada(); const pct = W.plan ? Math.min(100, Math.round(W.feitos / W.plan * 100)) : 0;
  let sel = _siSel != null && W.dias.some(x=>x.t0 === _siSel && _siAbre(x)) ? _siSel : _siPadraoSel(W);
  const dia = x=>{ const lab = x.itens.length ? x.itens.map(i=>`${_siNomeMod(i).toLowerCase()} ${SI_ST[i.st]}`).join(', ') : 'descanso';
    const multi = _siAbre(x);
    return `<button type="button" class="si-dia${x.hoje ? ' hoje' : ''}${x.futuro ? ' fut' : ''}${multi && x.t0 === sel ? ' sel' : ''}" onclick="${multi ? `mtSiDia(${x.t0})` : `openDayDetail(${x.t0})`}" aria-label="${SI_NOMES[x.d-1]}: ${lab}"${multi ? ` aria-expanded="${x.t0 === sel}"` : ''}>
      <span class="si-n">${SI_NOMES[x.d-1]}</span><span class="si-it">${_siMarcador(x)}</span></button>`; };
  // feitos além do previsto aparecem como "extra" (antes: "4 de 2")
  const cont = T=>T.p ? `<b>${T.cumpridos || 0}</b> de ${T.p}${T.extras ? ` + ${T.extras} ${T.extras === 1 ? 'extra' : 'extras'}` : ''}` : `<b>${T.f}</b>`;
  const L = []; if(W.tot.lift.p || W.tot.lift.f) L.push(`<span class="si-leg lift">${_siIco('lift', _siNomeLift() === 'Calistenia')} ${_siNomeLift()} ${cont(W.tot.lift)}</span>`);
  if(W.tot.run.p || W.tot.run.f) L.push(`<span class="si-leg run">${_siIco('run')} Corrida ${cont(W.tot.run)}${W.tot.run.km ? ` · ${(Math.round(W.tot.run.km*100)/100).toLocaleString('pt-BR')} km` : ''}</span>`);
  if(W.tot.walk.p || W.tot.walk.f) L.push(`<span class="si-leg walk">${_siIco('walk')} Caminhada ${cont(W.tot.walk)}</span>`);
  if(W.tot.bike.p || W.tot.bike.f) L.push(`<span class="si-leg bike">${_siIco('bike')} Ciclismo ${cont(W.tot.bike)}</span>`);
  const resumo = W.ferias ? 'Férias: a semana não conta' : W.plan ? `<b>${W.feitos}</b> de ${W.plan} ${W.plan === 1 ? 'treino' : 'treinos'}` : W.feitos ? `<b>${W.feitos}</b> ${W.feitos === 1 ? 'atividade' : 'atividades'}` : 'Sem treinos previstos';
  return `<div class="si-cab"><h3>Semana</h3><span class="si-res">${resumo}</span></div>
    <div class="si-dias">${W.dias.map(dia).join('')}</div>
    ${_siLinhas(W.dias.find(x=>x.t0 === sel))}
    ${W.plan ? `<div class="si-barra" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pct}" aria-label="Progresso da semana"><i style="width:${pct}%"></i></div>` : ''}
    ${L.length ? `<div class="si-legs">${L.join('')}</div>` : ''}`;
}
function mtSiDia(t0){ _siSel = t0; mtSemanaCartao(); }
// abre a atividade: feita → o registro dela (na modalidade dela); prevista para hoje → a aba Treinos; outra → o dia
function mtSiAbrir(t0, k){
  try{
    const x = mtSemanaIntegrada().dias.find(d=>d.t0 === t0); const i = x && x.itens[k]; if(!i) return;
    if(i.st === 'feito'){
      const mk = i.mk || i.m; const h = (state.modules[mk].history || []); const idx = h.findIndex(e=>e && e.at === i.at && (i.id == null || e.id === i.id));
      if(idx < 0) return openDayDetail(t0);
      if(state.active !== mk && typeof switchModule === 'function') switchModule(mk);
      return openHistoryEntry(idx);
    }
    if(i.st === 'hoje'){ if(state.active !== i.m && typeof switchModule === 'function') switchModule(i.m); return goTab('sessions'); }
    openDayDetail(t0);
  }catch(e){ console.log('semana (abrir):', e); try{ openDayDetail(t0); }catch(_){} }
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
  const ia = INICIO_BLOCOS.find(b=>b.k === 'atividade'); if(ia){ ia.nome = 'Semana'; ia.desc = 'Os 7 dias com musculação, corrida, caminhada e ciclismo, e o progresso da semana'; }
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
    // RC 36.26: primeiro lê, depois escreve (misturado, cada leitura refazia o estilo da tela inteira: 108 vezes por visita)
    const vis = personal ? [] : PF_SECOES.map(S=>S.ks.some(s=>{ const e = wrap.querySelector(':scope > ' + s); return !!e && getComputedStyle(e).display !== 'none'; }));
    const k = personal ? 'p' : vis.join(); if(wrap.dataset.pfsec === k && wrap.querySelectorAll(':scope > .pf-sec').length === vis.filter(Boolean).length) return; wrap.dataset.pfsec = k;
    wrap.querySelectorAll('.pf-sec').forEach(e=>e.remove());
    if(personal){ st.textContent = ''; return; }
    const R = [];
    PF_SECOES.forEach((S, n)=>{
      S.ks.forEach((s, i)=>R.push(`#scr-perf .wrap > ${s}{order:${S.o + 1 + i}!important}`));
      if(!vis[n]) return;
      const h = document.createElement('h2'); h.className = 'pf-sec'; h.dataset.sec = S.id; h.textContent = S.t; h.style.order = S.o; wrap.appendChild(h);
    });
    if(st.textContent !== R.join('\n')) st.textContent = R.join('\n');
  }catch(e){ console.log('progresso (seções):', e); }
}
if(typeof window.perfAplica === 'function') mtGancho('perfAplica', { depois(){ clearTimeout(window._pfSecT); window._pfSecT = mtLogo(mtProgressoSecoes, 0); } });
mtGancho('goTab', { depois(t){ if(t === 'perf'){ clearTimeout(window._pfSecT); window._pfSecT = mtLogo(mtProgressoSecoes, 30); } } });

// ---------- 2. camada visual comum ----------
(function(){ if(document.getElementById('rc25-visual-css')) return; const s = document.createElement('style'); s.id = 'rc25-visual-css';
s.textContent = `
/* números alinhados em todo lugar que mostra medida */
.si-res,.he-t b,.stat,.stat-mini,.met-v,.ev-pct,.pt-nivel,.today .t-dur{font-variant-numeric:tabular-nums}
/* títulos de seção (Progresso, Desafios, Perfil) */
.pf-sec{margin:22px 2px 10px;font-size:13px;font-weight:800;letter-spacing:.06em;text-transform:uppercase;color:var(--primary)}
.pf-sec:first-of-type{margin-top:14px}
#scr-challenges .chal-sec > h2,#scr-challenges .chal-sec > h3,#scr-profile .section-lbl{letter-spacing:.06em;text-transform:uppercase;font-size:12px;font-weight:800;color:var(--primary)}
/* Início: treino de hoje como peça principal */
#scr-home .today{border-radius:20px}
#scr-home .today h2,#scr-home .today .t-name{letter-spacing:-.01em}
#scr-home .mod-toggle{background:var(--surface);border:1px solid var(--border);border-radius:16px;padding:4px;gap:4px}
#scr-home .mod-toggle .seg{border-radius:12px;min-height:40px}
/* SEMANA (cartão único) */
#scr-home .week{display:none!important}
#home-quick.si-card{display:block;padding:14px 14px 12px;border-radius:16px;background:var(--surface);border:1px solid var(--border)}
.si-cab{display:flex;align-items:baseline;justify-content:space-between;gap:8px;margin-bottom:10px}
.si-cab h3{margin:0;font-size:16px;color:var(--text-strong)}
.si-res{font-size:13px;color:var(--text-dim)} .si-res b{color:var(--text-strong);font-size:16px}
.si-dias{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:4px}
.si-dia{display:flex;flex-direction:column;align-items:center;gap:6px;padding:8px 0 7px;border-radius:12px;border:1px solid transparent;background:transparent;color:var(--text-dim);font:inherit;cursor:pointer;min-width:0}
.si-dia.hoje{border-color:var(--line-primary);background:var(--tint-primary)}
.si-n{font-size:12px;font-weight:700;letter-spacing:.02em}
.si-dia.hoje .si-n{color:var(--primary)}
.si-it{display:flex;flex-direction:column;align-items:center;gap:3px;min-height:30px;justify-content:center}
.si-m{display:grid;place-items:center;width:24px;height:24px;border-radius:50%;font-style:normal;font-size:12px;line-height:1;color:var(--text-mute);border:1.5px solid var(--border-strong,var(--border))}
.si-m .ico,.si-m svg{width:14px;height:14px}
.si-m .ico{color:inherit!important}
.si-m.feito.lift{background:var(--lift);border-color:var(--lift);color:var(--on-primary)}
.si-m.feito.run{background:var(--run);border-color:var(--run);color:#0b1a12}
${(typeof TEMAS_CLAROS !== 'undefined' ? TEMAS_CLAROS : ['claro','areia']).map(t=>`[data-theme="${t}"] .si-m.feito.run,[data-theme="${t}"] .si-m.si-multi.tudo.run`).join(',')}{color:#fff!important}
${(typeof TEMAS_CLAROS !== 'undefined' ? TEMAS_CLAROS : ['claro','areia']).map(t=>`[data-theme="${t}"] .si-duo.R-feito .sd-ir path,[data-theme="${t}"] .si-duo.R-feito .sd-ir circle`).join(',')}{stroke:#fff!important}
.si-m.previsto.lift,.si-m.hoje.lift{border-color:var(--lift);color:var(--lift)}
.si-m.previsto.run,.si-m.hoje.run{border-color:var(--run);color:var(--run)}
.si-m.feito.walk{background:var(--walk);border-color:var(--walk);color:#1a1206} .si-m.feito.bike{background:var(--bike);border-color:var(--bike);color:#120a24}
.si-m.previsto.walk,.si-m.hoje.walk,.si-m.livre2.walk{border-color:var(--walk);color:var(--walk)} .si-m.previsto.bike,.si-m.hoje.bike,.si-m.livre2.bike{border-color:var(--bike);color:var(--bike)}
.si-m.si-n3{border:3px solid transparent;font-size:12px;font-weight:800;color:var(--text-strong)}
.si-m.hoje{box-shadow:0 0 0 3px var(--tint-primary)}
.si-m.faltou,.si-m.pulou{opacity:.45;border-style:dashed}
.si-m.livre{border-color:transparent;color:var(--text-mute)}
.si-m.si-duo{position:relative;border:0;padding:0;background:none;overflow:visible}
.si-m.si-duo svg{width:100%!important;height:100%!important;display:block}
.si-duo .sd-fl{fill:color-mix(in srgb,var(--cl,var(--lift)) 22%,var(--surface))} .si-duo .sd-fr{fill:color-mix(in srgb,var(--cr,var(--run)) 22%,var(--surface))}
.si-duo.L-feito .sd-fl{fill:var(--cl,var(--lift))} .si-duo.R-feito .sd-fr{fill:var(--cr,var(--run))}
.si-duo .sd-il path,.si-duo .sd-il circle{fill:none;stroke:var(--cl,var(--lift));stroke-width:2.8;stroke-linecap:round;stroke-linejoin:round}
.si-duo .sd-ir path{fill:none;stroke:var(--cr,var(--run));stroke-width:2.8;stroke-linecap:round;stroke-linejoin:round} .si-duo .sd-ir circle{fill:none;stroke:var(--cr,var(--run));stroke-width:2.2}
.si-duo.L-feito .sd-il path,.si-duo.L-feito .sd-il circle{stroke:var(--on-primary)}
.si-duo.R-feito .sd-ir path,.si-duo.R-feito .sd-ir circle{stroke:#0b1a12}
.si-duo .sd-corte{stroke:var(--surface);stroke-width:1.6}
.si-duo.L-faltou .sd-fl,.si-duo.L-pulou .sd-fl,.si-duo.R-faltou .sd-fr,.si-duo.R-pulou .sd-fr{opacity:.45}
.si-m.com-cont{position:relative}
.si-cont{position:absolute;top:-5px;right:-7px;min-width:15px;height:15px;padding:0 3px;border-radius:999px;background:var(--text-strong);color:var(--bg);font:800 10px/15px Outfit,system-ui,sans-serif;text-align:center;font-style:normal}
.si-m.si-multi{font-size:12px;font-weight:800;font-variant-numeric:tabular-nums;color:var(--text-strong);border:2px solid var(--border-strong,var(--border))}
.si-m.si-multi.mix{border-color:transparent;background:linear-gradient(var(--surface),var(--surface)) padding-box,conic-gradient(var(--lift) 0 50%,var(--run) 0 100%) border-box}
.si-m.si-multi.lift{border-color:var(--lift)} .si-m.si-multi.run{border-color:var(--run)}
.si-m.si-multi.tudo.mix{background:linear-gradient(90deg,var(--lift) 50%,var(--run) 50%);color:var(--on-primary)}
.si-m.si-multi.tudo.lift{background:var(--lift);color:var(--on-primary)} .si-m.si-multi.tudo.run{background:var(--run);color:#0b1a12}
.si-m.si-multi.parte.mix{background:linear-gradient(var(--surface),var(--surface)) padding-box,conic-gradient(var(--lift) 0 50%,var(--run) 0 100%) border-box;box-shadow:inset 0 -11px 0 color-mix(in srgb,var(--text) 22%,transparent)}
.si-dia.sel{border-color:var(--border-strong,var(--border));background:color-mix(in srgb,var(--text) 6%,transparent)}
.si-dia.hoje.sel{border-color:var(--line-primary);background:var(--tint-primary)}
.si-lista{margin:10px 0 0;border-top:1px solid var(--border);padding-top:8px;display:grid;gap:2px}
.si-lista-t{font-size:12px;font-weight:800;letter-spacing:.05em;text-transform:uppercase;color:var(--text-mute);margin:0 2px 4px}
.si-linha{display:flex;align-items:center;gap:10px;width:100%;min-height:48px;padding:6px 4px;border:0;border-radius:12px;background:transparent;color:var(--text);font:inherit;text-align:left;cursor:pointer}
.si-linha:active{background:color-mix(in srgb,var(--text) 7%,transparent)}
.si-linha .si-m{flex:0 0 28px;width:28px;height:28px}
.si-l-t{flex:1;min-width:0;display:flex;flex-direction:column;gap:1px}
.si-l-t b{font-size:14px;color:var(--text-strong)} .si-l-t small{font-size:12px;color:var(--text-dim);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.si-l-s{display:flex;flex-direction:column;align-items:flex-end;gap:2px;flex:0 0 auto}
.si-l-s small{font-size:12px;color:var(--text-dim);font-variant-numeric:tabular-nums}
.si-st{font-style:normal;font-size:12px;font-weight:800;padding:2px 8px;border-radius:999px;background:color-mix(in srgb,var(--text) 8%,transparent);color:var(--text-dim)}
.si-st.feito{background:color-mix(in srgb,var(--accent) 18%,transparent);color:var(--text-strong)}
.si-st.hoje{background:var(--tint-primary);color:var(--primary)}
.si-st.faltou,.si-st.pulou{color:var(--text-mute)}
.si-l-v{color:var(--text-mute);font-size:18px}
.si-barra{height:6px;border-radius:999px;background:var(--surface-2);overflow:hidden;margin:12px 2px 0}
.si-barra i{display:block;height:100%;border-radius:999px;background:var(--grad-primary,var(--primary))}
.si-legs{display:flex;flex-wrap:wrap;gap:6px 14px;margin:10px 2px 0;font-size:12px;color:var(--text-dim)}
.si-leg{display:inline-flex;align-items:center;gap:5px} .si-leg b{color:var(--text-strong)}
.si-leg .ico,.si-leg svg{width:14px;height:14px}
.si-leg.lift .ico{color:var(--lift)} .si-leg.run .ico{color:var(--run)} .si-leg.walk .ico{color:var(--walk)} .si-leg.bike .ico{color:var(--bike)}
/* evolução e meta (compacto) */
#home-evo{order:33;padding:4px 6px;border-radius:16px}
#home-evo .he-btn{display:flex;align-items:center;gap:12px;width:100%;padding:10px 8px;background:transparent;border:0;color:var(--text);font:inherit;text-align:left;cursor:pointer}
#home-evo .he-ico{flex:0 0 38px;height:38px;border-radius:12px;display:grid;place-items:center;background:var(--tint-primary);color:var(--primary)}
#home-evo .he-ico svg{width:20px;height:20px}
#home-evo .he-t{flex:1;min-width:0;display:flex;flex-direction:column;gap:1px}
#home-evo .he-t small{font-size:12px;font-weight:700;letter-spacing:.05em;text-transform:uppercase;color:var(--text-mute)}
#home-evo .he-t b{font-size:16px;color:var(--text-strong);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
#home-evo .he-t b em{font-style:normal;color:var(--accent)}
#home-evo .he-t span{font-size:12px;color:var(--text-dim)}
#home-evo .he-v{color:var(--text-mute);font-size:20px}
#home-evo .he-meta{display:flex;align-items:center;gap:10px;padding:8px 8px 10px;border-top:1px solid var(--border);font-size:12px;color:var(--text-dim)}
#home-evo .he-meta > span:first-child{display:inline-flex;align-items:center;gap:5px;white-space:nowrap}
#home-evo .he-meta .ico,#home-evo .he-meta svg{width:14px;height:14px;color:var(--primary)}
#home-evo .he-bar{flex:1;height:6px;border-radius:999px;background:var(--surface-2);overflow:hidden}
#home-evo .he-bar i{display:block;height:100%;background:var(--accent);border-radius:999px}
#home-evo .he-pc{font-weight:800;color:var(--text-strong);font-variant-numeric:tabular-nums}
#pf-mod.mod-current{flex-wrap:wrap;row-gap:10px} #pf-mod.mod-current > div[style*="flex:1"]{min-width:0} #pf-mod.mod-current .btn{white-space:nowrap;flex:0 0 auto;margin-left:auto}
@media (max-width:360px){ .si-m{width:21px;height:21px} .si-n{font-size:12px} .si-dias{gap:2px} }
`; document.head.appendChild(s); })();
Object.assign(window, { mtSiDia, mtSiAbrir, mtSemanaIntegrada, mtSemanaCartaoHTML, mtSemanaCartao, mtInicioEvo, mtInicioEvoHTML, mtProgressoSecoes, mtInicioOrdemRC25 });
