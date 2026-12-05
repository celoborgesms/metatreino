// =====================================================================
// 9996. RC 27 — Carga combinada (musculação + corrida): análise e ajustes com o aluno no controle
// ---------------------------------------------------------------------
// NÃO é um sistema novo de regras: a análise vem do MOTOR que já existe (partes 86 e 98 — mtMotor), que lê os
// registros das duas modalidades (grupos musculares, esforço informado 1–10 ou estimado com aviso, minutos, km,
// extras fora do plano, carga dos últimos 7 dias × as 3 semanas anteriores, volume de corrida) e o plano de hoje e
// de amanhã. Esta parte transforma os avisos do motor em AJUSTES que o aluno decide:
//   • pernas_corrida (corrida forte hoje com as pernas carregadas)     → corrida de hoje em versão leve
//   • corrida_pernas (pernas hoje depois de cardio forte)              → pernas com 1 série a menos, sem subir carga
//   • pernas_amanha (pernas hoje e corrida de qualidade amanhã)        → pernas sem subir carga, longe da falha
//   • esforco_seguido (3 dos últimos 4 dias com esforço ≥ 8 registrado) → sessão de hoje mais leve
//   • carga_pico / corrida_volume (semana bem acima do normal)         → corrida forte de hoje em versão leve
// Cada ajuste mostra: o que está programado, o que é sugerido, o porquê (os registros que geraram o aviso) e
// Aplicar / Agora não / Mais tarde. Aplicado, pode ser desfeito. Nada muda sozinho: o plano e a ficha NÃO são
// reescritos — o ajuste vale só para aquele dia (séries a menos e "mantenha a carga" na musculação; aviso com a
// versão leve na corrida) e a sessão registrada guarda que foi feita com ajuste (ajusteCarga).
// Aviso estimado (sem esforço registrado) com poucos dados (< 3 atividades em 14 dias): não vira proposta.
// RECUSAS: "Agora não" ou "Desfazer" esconde o ajuste no dia; o mesmo tipo recusado 2 vezes em 14 dias não volta
// como cartão por 14 dias (continua visível na análise). Dados: state.cargaComb = { ajustes:[…], decisoes:[…] }.
// ANÁLISE DA SEMANA (ccAnalise): 7 dias com esforço de cada atividade, carga × o seu normal, km de corrida × o seu
// normal, próximos 3 dias do plano, conflitos fixos da programação (pernas no dia anterior a corrida de qualidade)
// e o seu esforço típico — só números que existem nos registros.
// =====================================================================
const CC_DIA = 86400000;
function _cc(){ if(!state.cargaComb || typeof state.cargaComb !== 'object') state.cargaComb = { ajustes:[], decisoes:[] };
  const c = state.cargaComb; if(!Array.isArray(c.ajustes)) c.ajustes = []; if(!Array.isArray(c.decisoes)) c.decisoes = []; return c; }
const _ccPerna = ex=>ex && MT_GRUPO_PERNA.test(String(ex.part || '') + ' ' + String(ex.sub || ''));
const _ccForte = w=>!!w && MOT_CORRIDA_FORTE.test(String(w.name || '') + ' ' + String((w.motor || {}).tipo || ''));
const _ccMin = w=>Math.round(+w.duration || 0);
function _ccSeries(w, filtro){ let n = 0, menos = 0; (w.exercises || []).forEach(ex=>{ if(filtro && !filtro(ex)) return; const s = +ex.sets || 0; n += s; if(s >= 3) menos++; }); return { n, menos }; }
// o que cada tipo de ajuste propõe (texto do "programado" e do "sugerido")
const CC_TIPOS = {
  run_leve: { mod:'run', curto:'Corrida leve hoje',
    de: w=>`${mtEsc(w.name)}${_ccMin(w) ? ` · ${_ccMin(w)} min` : ''}`,
    para: w=>{ const m = Math.max(20, Math.round(_ccMin(w) * 0.75 / 5) * 5 || 30); return `Corrida leve de ${m} min em ritmo de conversa (esforço até 5/10), sem trechos fortes`; } },
  lift_pernas_leve: { mod:'lift', curto:'Pernas mais leves hoje',
    de: w=>{ const S = _ccSeries(w, _ccPerna); return `${mtEsc(w.name)} · pernas: ${S.n} séries`; },
    para: w=>{ const S = _ccSeries(w, _ccPerna); return `Mesmo treino; nos exercícios de perna, 1 série a menos (${S.n - S.menos} séries) e sem subir carga`; } },
  lift_pernas_manter: { mod:'lift', curto:'Pernas sem subir carga hoje',
    de: w=>`${mtEsc(w.name)} · com tentativa de subir carga quando o registro indicar`,
    para: ()=>'Mesmo treino; nas pernas, mantenha as cargas de hoje e pare 1–2 repetições antes da falha' },
  lift_leve: { mod:'lift', curto:'Musculação mais leve hoje',
    de: w=>{ const S = _ccSeries(w); return `${mtEsc(w.name)} · ${S.n} séries`; },
    para: w=>{ const S = _ccSeries(w); return `Mesmo treino com 1 série a menos nos exercícios de 3+ séries (${S.n - S.menos} séries) e sem subir carga`; } }
};
// ---------- propostas do dia (a partir do motor) ----------
function ccPropostas(){
  const out = [];
  try{
    if(!state || !state.user || (typeof vacationActive === 'function' && vacationActive())) return out;
    const M = mtMotor(), H = _motHoje(), dia = mtDia0();
    const runP = H.run && !H.run.feito ? H.run.w : null, liftP = H.lift && !H.lift.feito ? H.lift.w : null;
    const liftPernas = liftP && (liftP.exercises || []).some(_ccPerna);
    const sin = id=>M.sinais.find(s=>s.id === id);
    const add = (tipo, s, w)=>{ if(!s || !w || out.some(p=>p.mod === CC_TIPOS[tipo].mod)) return;
      if(s.estimado && M.dados && M.dados.pouco) return;   // sem registro suficiente: não propõe como se fosse real
      out.push({ id:`cc_${tipo}_${dia}`, tipo, mod:CC_TIPOS[tipo].mod, sinal:s.id, dia, k:w.k, titulo:s.titulo, texto:s.texto, motivos:(s.motivos || []).slice(0, 4), estimado:!!s.estimado,
        de:CC_TIPOS[tipo].de(w), para:CC_TIPOS[tipo].para(w) }); };
    add('run_leve', sin('pernas_corrida'), runP);
    if(liftPernas) add('lift_pernas_leve', sin('corrida_pernas'), liftP);
    if(liftPernas) add('lift_pernas_manter', sin('pernas_amanha'), liftP);
    const es = sin('esforco_seguido'); if(es){ add('lift_leve', es, liftP); add('run_leve', es, runP); }
    const pico = sin('carga_pico') || sin('corrida_volume'); if(pico && _ccForte(runP)) add('run_leve', pico, runP);
  }catch(e){ console.log('carga combinada:', e); }
  return out;
}
// ---------- decisões ----------
const ccAjuste = id=>_cc().ajustes.find(a=>a.id === id);
function ccAjusteHoje(mod){ const d = mtDia0(); return _cc().ajustes.find(a=>a.dia === d && a.mod === mod) || null; }
function _ccSilenciado(sinal){ const lim = Date.now() - 14*CC_DIA; return _cc().decisoes.filter(d=>d.sinal === sinal && d.em >= lim && (d.acao === 'ignorou' || d.acao === 'desfez')).length >= 2; }
function ccVisivel(p){
  if(ccAjuste(p.id)) return 'aplicado';
  const D = _cc().decisoes.filter(d=>d.id === p.id);
  if(D.some(d=>d.acao === 'ignorou' || d.acao === 'desfez')) return '';
  if(D.some(d=>d.acao === 'adiou' && d.ate > Date.now())) return '';
  if(_ccSilenciado(p.sinal)) return 'silenciado';
  return 'proposta';
}
function _ccLog(o){ const c = _cc(); c.decisoes.push(Object.assign({ em:Date.now() }, o)); if(c.decisoes.length > 60) c.decisoes = c.decisoes.slice(-60); }
function ccDecide(id, acao){
  try{
    const p = ccPropostas().find(x=>x.id === id); const c = _cc();
    if(acao === 'aplicar' && p){ if(!ccAjuste(id)) c.ajustes.push({ id, dia:p.dia, tipo:p.tipo, mod:p.mod, k:p.k, sinal:p.sinal, de:p.de, para:p.para, em:Date.now() }); _ccLog({ id, sinal:p.sinal, tipo:p.tipo, acao:'aplicou' }); toast('Ajuste aplicado para hoje. Dá para desfazer no mesmo cartão.'); }
    else if(acao === 'ignorar' && p){ _ccLog({ id, sinal:p.sinal, tipo:p.tipo, acao:'ignorou' }); toast('Combinado: o treino segue como está.'); }
    else if(acao === 'adiar' && p){ _ccLog({ id, sinal:p.sinal, tipo:p.tipo, acao:'adiou', ate:Date.now() + 3*3600000 }); toast('Volto a mostrar daqui a 3 horas.'); }
    else if(acao === 'desfazer'){ const a = ccAjuste(id); if(a){ c.ajustes = c.ajustes.filter(x=>x.id !== id); _ccLog({ id, sinal:a.sinal, tipo:a.tipo, acao:'desfez' }); toast('Ajuste desfeito: o treino volta ao programado.'); } }
    // ajustes de dias passados não servem mais (a sessão registrada guarda o ajusteCarga)
    const d0 = mtDia0() - 7*CC_DIA; c.ajustes = c.ajustes.filter(a=>a.dia >= d0);
    saveData();
  }catch(e){ console.log('carga combinada (decisão):', e); }
  ccRedesenha();
}
function ccRedesenha(){ try{ ccHome(); }catch(e){} try{ if(document.getElementById('scr-sessions') && document.getElementById('scr-sessions').classList.contains('active')) renderSessions(); }catch(e){} try{ const mb = document.getElementById('modal-back'); if(document.getElementById('cc-analise') && mb && mb.classList.contains('on')) ccAnalise(); }catch(e){} }

// ---------- efeitos do ajuste aplicado (só hoje, só no treino de hoje) ----------
function _ccExHoje(exId){
  const a = ccAjusteHoje('lift'); if(!a || !/^lift_/.test(a.tipo)) return null;
  const w = ((state.modules.lift.plan || {}).workouts || []).find(x=>String(x.k) === String(a.k)); if(!w) return null;
  const ex = (w.exercises || []).find(e=>e.id === exId); if(!ex) return null;
  if(a.tipo !== 'lift_leve' && !_ccPerna(ex)) return null;
  return { a, ex };
}
if(typeof window.seriesPlanejadas === 'function'){
  const _spCC = window.seriesPlanejadas;
  window.seriesPlanejadas = function(exId){ const n = _spCC.apply(this, arguments);
    try{ const X = _ccExHoje(exId); if(X && X.a.tipo !== 'lift_pernas_manter' && typeof n === 'number' && n >= 3) return n - 1; }catch(e){} return n; };
}
if(typeof window.renderExerciseCard === 'function'){
  const _rexCC = window.renderExerciseCard;
  window.renderExerciseCard = function(ex){
    try{ const X = ex && _ccExHoje(ex.id); if(X && X.a.tipo !== 'lift_pernas_manter' && (+ex.sets || 0) >= 3){ const a = [...arguments]; a[0] = Object.assign({}, ex, { sets:+ex.sets - 1 }); return _rexCC.apply(this, a); } }catch(e){}
    return _rexCC.apply(this, arguments);
  };
}
if(typeof window.smartProgressionHint === 'function'){
  const _hintCC = window.smartProgressionHint;
  window.smartProgressionHint = function(exId){
    const h = _hintCC.apply(this, arguments);
    try{ const X = _ccExHoje(exId); if(X && h && h.cls === 'card-ok') return { cls:'card-info', ajuste:true, txt:'🧭 Ajuste de hoje (você aplicou): mantenha a carga desta vez. A dica de subir volta no próximo treino.' }; }catch(e){}
    return h;
  };
}
// a sessão registrada guarda que foi feita com ajuste (histórico e análises futuras sabem diferenciar)
function _ccMarcaFeito(mod){ try{ const a = ccAjusteHoje(mod); if(!a) return; const e = entriesHoje(state.modules[mod]).sort((x,y)=>y.at - x.at)[0]; if(e && !e.ajusteCarga){ e.ajusteCarga = a.tipo; saveData(); } }catch(e){} }
mtGancho('confirmLiftWorkout', { depois(){ setTimeout(()=>_ccMarcaFeito('lift'), 0); } });
mtGancho('saveRunLog', { depois(){ setTimeout(()=>_ccMarcaFeito('run'), 0); } });

// ---------- cartão (Início) e aviso (Treinos) ----------
function ccCartaoHTML(p, estado, compacto){
  const T = CC_TIPOS[p.tipo];
  if(estado === 'aplicado') return `<div class="cc-cab"><span class="cc-tag ok">${_icoHtml('check')} Ajuste aplicado · hoje</span></div>
    <p class="cc-ap"><b>Hoje:</b> ${p.para}.</p><p class="cc-ap-de">Programado era: ${p.de}.</p>
    <div class="cc-bts"><button type="button" class="btn btn-ghost" onclick="ccDecide('${p.id}','desfazer')">Desfazer</button>${compacto ? '' : `<button type="button" class="cc-link" onclick="ccAnalise()">Análise da semana ›</button>`}</div>`;
  return `<div class="cc-cab"><span class="cc-tag">${_icoHtml(p.mod === 'run' ? 'run' : 'dumbbell')} Ajuste sugerido · hoje</span></div>
    <b class="cc-tit">${mtEsc(p.titulo)}</b>
    <dl class="cc-dl"><dt>Programado</dt><dd>${p.de}</dd><dt>Sugestão</dt><dd>${p.para}</dd></dl>
    <details class="cc-pq"><summary>Por quê</summary><ul>${p.motivos.map(m=>`<li>${mtEsc(m)}</li>`).join('')}</ul>${p.estimado ? '<p class="cc-nota">Parte disso é estimada: há atividades sem esforço registrado.</p>' : ''}<p class="cc-nota">Pelos seus registros. É uma sugestão, não avaliação médica.</p></details>
    <div class="cc-bts"><button type="button" class="btn btn-primary" onclick="ccDecide('${p.id}','aplicar')">Aplicar</button><button type="button" class="btn btn-ghost" onclick="ccDecide('${p.id}','ignorar')">Agora não</button><button type="button" class="btn btn-ghost" onclick="ccDecide('${p.id}','adiar')">Mais tarde</button></div>
    ${compacto ? '' : `<button type="button" class="cc-link" onclick="ccAnalise()">Análise da semana ›</button>`}`;
}
// aplicado ontem/anteontem não aparece mais; o de hoje aparece até o fim do dia
function _ccDoDia(){
  const L = ccPropostas().map(p=>({ p, e:ccVisivel(p) })).filter(x=>x.e === 'proposta' || x.e === 'aplicado');
  // aplicado continua visível mesmo que o aviso do motor tenha mudado no meio do dia
  _cc().ajustes.filter(a=>a.dia === mtDia0() && !L.some(x=>x.p.id === a.id)).forEach(a=>L.push({ p:{ id:a.id, tipo:a.tipo, mod:a.mod, de:a.de, para:a.para, titulo:'', motivos:[] }, e:'aplicado' }));
  return L;
}
function ccHome(){
  try{
    const wrap = document.querySelector('#scr-home .wrap'); if(!wrap) return;
    let el = document.getElementById('cc-card'); const L = _ccDoDia();
    if(!L.length){ if(el) el.remove(); return; }
    if(!el){ el = document.createElement('section'); el.id = 'cc-card'; el.className = 'card cc-card'; const pr = document.getElementById('home-pront'); (pr && pr.parentNode === wrap) ? pr.after(el) : wrap.prepend(el); }
    el.dataset.estado = L[0].e;
    el.innerHTML = ccCartaoHTML(L[0].p, L[0].e) + (L.length > 1 ? `<div class="cc-mais">${L.slice(1).map(x=>ccCartaoHTML(x.p, x.e, true)).join('<hr class="cc-hr">')}</div>` : '');
  }catch(e){ console.log('carga combinada (início):', e); }
}
mtGancho('renderHome', { depois(){ ccHome(); } });
mtGancho('goTab', { depois(t){ if(t === 'home') setTimeout(ccHome, 0); } });
mtGancho('renderSessions', { depois(){
  try{
    document.querySelectorAll('#cc-treinos').forEach(e=>e.remove());
    const wrap = document.querySelector('#scr-sessions .wrap'); if(!wrap) return;
    const x = _ccDoDia().find(y=>y.p.mod === state.active); if(!x) return;
    const el = document.createElement('section'); el.id = 'cc-treinos'; el.className = 'card cc-card'; el.dataset.estado = x.e; el.innerHTML = ccCartaoHTML(x.p, x.e, true);
    // logo depois dos dias da semana (antes do treino em si), nunca acima do cabeçalho
    const ref = document.getElementById('sessions-chips');
    if(ref && ref.parentNode === wrap) ref.after(el); else { const sl = document.getElementById('session-detail-slot'); if(sl && sl.parentNode === wrap) sl.before(el); else wrap.appendChild(el); }
  }catch(e){ console.log('carga combinada (treinos):', e); }
} });
try{ if(Array.isArray(INICIO_BLOCOS) && !INICIO_BLOCOS.some(b=>b.k === 'ajuste')){ const i = INICIO_BLOCOS.findIndex(b=>b.k === 'prontidao'); INICIO_BLOCOS.splice(i >= 0 ? i + 1 : 0, 0, { k:'ajuste', nome:'Ajuste sugerido (musculação + corrida)', desc:'quando os registros pedem um dia mais leve — você decide', sel:['#cc-card'] }); } }catch(e){}
// entrada da análise pela prontidão
if(typeof window.mtProntidaoHTML === 'function'){
  const _ptHtmlCC = window.mtProntidaoHTML;
  window.mtProntidaoHTML = function(){ return _ptHtmlCC.apply(this, arguments) + `<button type="button" class="cc-link pt-cc" onclick="ccAnalise()">Carga da semana ›</button>`; };
}

// ---------- análise da semana ----------
function ccTipico(){
  const lim = Date.now() - 28*CC_DIA, out = {};
  [['musculacao','Musculação'], ['corrida','Corrida']].forEach(([t, nome])=>{
    const v = mtHist().filter(x=>x._t === t && x.at >= lim && +x.rpe >= 1 && +x.rpe <= 10).map(x=>+x.rpe).sort((a,b)=>a - b);
    if(v.length >= 3) out[t] = { nome, n:v.length, med:v[Math.floor(v.length / 2)] };
  });
  return out;
}
function ccConflitosPlano(){
  const out = [];
  try{
    const L = ((state.modules.lift && state.modules.lift.plan) || {}).workouts || [], R = ((state.modules.run && state.modules.run.plan) || {}).workouts || [];
    const DN = ['', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado', 'domingo'];
    L.filter(w=>(w.exercises || []).some(_ccPerna)).forEach(w=>{
      R.filter(_ccForte).forEach(r=>{
        const mesmo = r.dayIdx === w.dayIdx, seguinte = r.dayIdx === (w.dayIdx % 7) + 1;
        if(mesmo || seguinte) out.push({ txt:`${mtEsc(String(w.name).split(' — ')[0])} (pernas) na ${DN[w.dayIdx]} e ${mtEsc(r.name)} ${mesmo ? 'no mesmo dia' : `na ${DN[r.dayIdx]}`}` });
      });
    });
  }catch(e){}
  return out;
}
function ccAnalise(){
  let M = null; try{ M = mtMotor(); }catch(e){}
  const agora = Date.now(), h0 = mtDia0();
  const dias = [];
  for(let i = 6; i >= 0; i--){
    const d = h0 - i*CC_DIA, A = mtHist().filter(x=>x.at >= d && x.at < d + CC_DIA);
    dias.push({ d, A:A.map(x=>{ const o = _motAtv(x, M && M.kmMedio); return { nome:x.name || (x._t === 'musculacao' ? 'Musculação' : 'Atividade'), t:x._t, min:o.min, km:o.km, rpe:o.rpe, fato:o.rpeFato, pernas:o.pernas && x._t === 'musculacao', aj:x.ajusteCarga }; }) });
  }
  const wd = ['dom','seg','ter','qua','qui','sex','sáb'];
  const lin = o=>`<li><span class="ca-n">${mtEsc(o.nome)}</span><span class="ca-m">${o.km ? String(Math.round(o.km * 10) / 10).replace('.', ',') + ' km · ' : ''}${o.min ? Math.round(o.min) + ' min · ' : ''}esforço ${o.rpe}/10${o.fato ? '' : ' <i>(estimado)</i>'}${o.pernas ? ' · pernas' : ''}${o.aj ? ' · com ajuste' : ''}</span></li>`;
  const C = M && M.carga, K = M && M.corrida, TP = ccTipico(), CF = ccConflitosPlano();
  const prox = [];
  try{ for(let i = 0; i < 3; i++){ const di = ((getDayIdx() - 1 + i) % 7) + 1; const it = []; ['lift','run'].forEach(m=>{ const w = (((state.modules[m] || {}).plan || {}).workouts || []).find(x=>x.dayIdx === di); if(w) it.push(`${m === 'run' ? 'Corrida' : 'Musculação'}: ${mtEsc(w.name)}${m === 'run' && _ccForte(w) ? ' <b>(qualidade)</b>' : ''}${m === 'lift' && (w.exercises || []).some(_ccPerna) ? ' <b>(pernas)</b>' : ''}`); }); prox.push({ i, it }); } }catch(e){}
  const sinais = M ? M.sinais.filter(s=>s.nivel !== 'positivo') : [];
  const P = ccPropostas().map(p=>({ p, e:ccVisivel(p) }));
  $('modal-inner').innerHTML = `<div id="cc-analise" class="ca">
    <h3>Carga da semana</h3><p class="ca-sub">Musculação e corrida juntas, pelos seus registros.</p>
    ${P.length ? `<section class="ca-sec">${P.map(x=>x.e === 'silenciado' ? `<p class="ca-sil">${mtEsc(x.p.titulo)} — você preferiu não ajustar nas últimas vezes; não mostro como cartão por 14 dias.</p>` : x.e ? `<div class="cc-card ca-cc" data-estado="${x.e}">${ccCartaoHTML(x.p, x.e, true)}</div>` : '').join('')}</section>` : ''}
    <section class="ca-sec"><h4>Últimos 7 dias</h4><ol class="ca-dias">${dias.map(D=>`<li${D.d === h0 ? ' class="hoje"' : ''}><b>${D.d === h0 ? 'hoje' : wd[new Date(D.d).getDay()]}</b>${D.A.length ? `<ul>${D.A.map(lin).join('')}</ul>` : `<span class="ca-desc">${D.d === h0 ? 'nada registrado ainda' : 'sem registro'}</span>`}</li>`).join('')}</ol></section>
    <section class="ca-sec"><h4>Comparado com o seu normal</h4>
      ${C && C.ok ? `<p>Carga dos últimos 7 dias (minutos × esforço): <b>${Math.round(C.semana)}</b> · média das 3 semanas anteriores: <b>${Math.round(C.media3)}</b> → <b>${Math.round(C.razao * 100)}%</b> do normal${C.razao >= 1.5 ? ' — bem acima' : C.razao >= 1.2 ? ' — um pouco acima' : C.razao <= 0.6 ? ' — abaixo (semana mais leve)' : ''}.${C.estimada ? ' <i>Algumas atividades sem esforço registrado entraram com valor típico.</i>' : ''}</p>` : '<p>Ainda não há 4 semanas de registros para comparar com o seu normal.</p>'}
      ${K && K.km3 ? `<p>Corrida: <b>${mtFmtKm(K.km7)} km</b> nos últimos 7 dias · média das 3 semanas anteriores: <b>${mtFmtKm(K.km3)} km</b>.</p>` : ''}
      ${Object.keys(TP).length ? `<p>Seu esforço típico (últimas 4 semanas): ${Object.values(TP).map(t=>`${t.nome.toLowerCase()} ${t.med}/10 (${t.n} registros)`).join(' · ')}.</p>` : '<p>Esforço típico: registre o esforço ao salvar os treinos (1 a 10) para o app comparar com o seu normal.</p>'}</section>
    ${sinais.length ? `<section class="ca-sec"><h4>Pontos de atenção</h4><ul class="ca-sin">${sinais.map(s=>`<li><b>${mtEsc(s.titulo)}</b><span>${mtEsc(s.texto)}</span></li>`).join('')}</ul></section>` : '<section class="ca-sec"><h4>Pontos de atenção</h4><p>Nada nos registros pede ajuste agora.</p></section>'}
    <section class="ca-sec"><h4>Próximos dias no plano</h4><ul class="ca-prox">${prox.map(x=>`<li><b>${x.i === 0 ? 'Hoje' : x.i === 1 ? 'Amanhã' : 'Depois'}</b><span>${x.it.length ? x.it.join('<br>') : 'descanso'}</span></li>`).join('')}</ul>
      ${CF.length ? `<p class="ca-cf">Toda semana: ${CF.map(c=>c.txt).join('; ')}. Se as corridas de qualidade estiverem pesando, vale trocar um dos dias em <b>Perfil › Ajustar plano</b> — o app não troca dias sozinho.</p>` : ''}</section>
    <p class="ca-nota">O que entra na conta: os grupos musculares de cada treino, o esforço que você informa ao salvar (quando falta, um valor típico, sempre marcado como estimado), minutos e km das corridas, atividades extras e o plano de hoje e dos próximos dias. Não é avaliação médica.</p>
    <button type="button" class="btn btn-primary btn-block" onclick="closeModal()">Fechar</button></div>`;
  $('modal-back').classList.add('on');
}

// ---------- acabamento (revisão geral RC 27) ----------
// Perfil › Meu progresso corporal mostrava "80.0kg", "↓ 1.0kg" e "IMC 26.1" (ponto e sem espaço), enquanto o
// histórico de peso e o resto do app usam "80,0 kg". Só o texto do cartão é ajustado; os valores salvos não mudam.
function mtFmtBRNo(raiz){
  try{ if(!raiz) return; const w = document.createTreeWalker(raiz, NodeFilter.SHOW_TEXT); let n;
    while((n = w.nextNode())){ const v = n.nodeValue; if(!v || !/\d\.\d|\dkg/.test(v)) continue;
      const x = v.replace(/\b(\d{1,3})\.(\d{1,2})\b/g, '$1,$2').replace(/(\d)kg\b/g, '$1 kg'); if(x !== v) n.nodeValue = x; } }catch(e){}
}
mtGancho('renderProfile', { depois(){
  const c = document.getElementById('pf-body-card'); if(!c) return; mtFmtBRNo(c);
  // os números do cartão são escritos de novo depois (animação de contagem): acompanha só este cartão
  if(!c.__fmtBR){ c.__fmtBR = true; let ag = 0; try{ new MutationObserver(()=>{ clearTimeout(ag); ag = setTimeout(()=>mtFmtBRNo(c), 30); }).observe(c, { childList:true, subtree:true, characterData:true }); }catch(e){} }
} });

(function(){ if(document.getElementById('rc27-css')) return; const s = document.createElement('style'); s.id = 'rc27-css';
s.textContent = `
#scr-home .wrap > #cc-card{order:22!important}
.cc-card{padding:14px 14px 12px;border:1px solid var(--line-warn,var(--border));background:linear-gradient(180deg,var(--tint-warn,transparent),transparent 70%),var(--surface)}
.cc-card[data-estado="aplicado"]{border-color:var(--line-primary,var(--border));background:var(--surface)}
.cc-cab{display:flex;align-items:center;justify-content:space-between;margin-bottom:6px}
.cc-tag{display:inline-flex;align-items:center;gap:6px;font-size:11.5px;font-weight:800;letter-spacing:.06em;text-transform:uppercase;color:var(--text-mute)}
.cc-tag svg{width:15px;height:15px} .cc-tag .ico{color:inherit!important} .cc-tag.ok{color:var(--accent)}
.cc-tit{display:block;font-size:16px;line-height:1.3;color:var(--text-strong);margin-bottom:8px}
.cc-dl{display:grid;grid-template-columns:auto 1fr;gap:6px 10px;margin:0 0 8px;font-size:13.5px;line-height:1.45}
.cc-dl dt{font-size:11.5px;font-weight:800;letter-spacing:.04em;text-transform:uppercase;color:var(--text-mute);padding-top:2px}
.cc-dl dd{margin:0;color:var(--text)} .cc-dl dd:nth-of-type(2){color:var(--text-strong);font-weight:600}
.cc-pq{margin:2px 0 10px;font-size:13px} .cc-pq summary{cursor:pointer;color:var(--primary);font-weight:700;min-height:32px;display:flex;align-items:center}
.cc-pq ul{margin:4px 0 6px;padding-left:18px;color:var(--text-dim);line-height:1.5} .cc-nota{margin:4px 0 0;font-size:12px;color:var(--text-mute)}
.cc-bts{display:flex;flex-wrap:wrap;gap:8px} .cc-bts .btn{flex:1 1 90px;min-height:42px;padding:8px 10px;font-size:13.5px}
.cc-link{display:inline-flex;align-items:center;min-height:36px;margin-top:6px;padding:0;border:0;background:transparent;color:var(--primary);font:700 13px/1 Outfit,system-ui,sans-serif;cursor:pointer}
.pt-cc{margin-top:2px}
.cc-ap{margin:0 0 4px;font-size:14px;line-height:1.45;color:var(--text)} .cc-ap-de{margin:0 0 10px;font-size:12.5px;color:var(--text-dim)}
.cc-mais{margin-top:10px} .cc-hr{border:0;border-top:1px solid var(--border);margin:12px 0}
#cc-treinos{margin-bottom:12px}
/* análise */
.ca h3{margin:0} .ca-sub{margin:2px 0 12px;font-size:13px;color:var(--text-dim)}
.ca-sec{margin:0 0 14px} .ca-sec h4{margin:0 0 6px;font-size:12px;font-weight:800;letter-spacing:.06em;text-transform:uppercase;color:var(--text-mute)}
.ca-sec p{margin:0 0 6px;font-size:13.5px;line-height:1.5;color:var(--text)}
.ca-dias{list-style:none;margin:0;padding:0;display:grid;gap:4px}
.ca-dias > li{display:grid;grid-template-columns:42px 1fr;gap:8px;padding:6px 8px;border-radius:10px;background:var(--surface-2);font-size:13px}
.ca-dias > li.hoje{outline:1px solid var(--line-primary,var(--border))}
.ca-dias > li > b{font-size:12px;text-transform:uppercase;color:var(--text-dim);padding-top:1px}
.ca-dias ul{list-style:none;margin:0;padding:0;display:grid;gap:2px} .ca-n{display:block;font-weight:700;color:var(--text-strong)} .ca-m{display:block;font-size:12px;color:var(--text-dim)}
.ca-desc{color:var(--text-mute)}
.ca-sin{list-style:none;margin:0;padding:0;display:grid;gap:8px} .ca-sin li{display:grid;gap:2px;font-size:13px} .ca-sin span{color:var(--text-dim);line-height:1.45}
.ca-prox{list-style:none;margin:0 0 6px;padding:0;display:grid;gap:4px} .ca-prox li{display:grid;grid-template-columns:64px 1fr;gap:8px;font-size:13px} .ca-prox b{color:var(--text-dim)}
.ca-cf{font-size:13px;color:var(--text-dim)!important} .ca-sil{font-size:13px;color:var(--text-dim)}
.ca-cc{margin-bottom:10px} .ca-nota{font-size:12px;color:var(--text-mute);line-height:1.5;margin:4px 0 12px}
`; document.head.appendChild(s); })();
Object.assign(window, { ccPropostas, ccDecide, ccVisivel, ccAjusteHoje, ccHome, ccAnalise, ccTipico, ccConflitosPlano, CC_TIPOS });
