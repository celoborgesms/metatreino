// =====================================================================
// 86. RC 11 — Atualização 3: motor de orientações (local, determinístico, sem API)
// ---------------------------------------------------------------------
// Não é uma IA de conversa: são regras explícitas e contas simples sobre os registros do aluno.
// Uma fonte única — mtMotor() — usada pelo Início (cartão de sugestão), pelo Meta Assistente
// ("Recuperação e treino", "Análise da corrida") e pela semana (extras). Assim as telas não se contradizem.
//
// O que ele REAPROVEITA (não recalcula de outro jeito):
//   fadiga por grupo muscular → fatigueOf (app.js) · sono → sonoSinal / sonoMinDe (parte 76)
//   progressão e platô de carga → mtProgResumo / mtPlato (parte 70; compara sempre o MESMO exercício)
//   histórico unificado → mtHist (parte 00)
// O que ele ACRESCENTA:
//   carga de cada atividade = minutos × esforço (1–10). Esforço registrado = FATO; sem esforço registrado,
//   usa um valor típico do tipo de atividade e marca como ESTIMATIVA. Atividade leve (esforço ≤ 4) não
//   conta como estresse para as pernas.
//
// Regras (cada orientação diz o que a motivou; nenhuma muda o plano sozinha):
//   pernas_corrida   pernas fortes nas últimas 36 h + corrida forte hoje (planejada, ainda não feita)
//   corrida_pernas   corrida forte/longa ou bike forte nas últimas 36 h + pernas hoje no plano
//   sono             o mesmo sinal do módulo de sono (noite curta/ruim; 2 de 3 noites ruins), com cochilo citado
//   esforco_seguido  3 dos últimos 4 dias com esforço registrado 8+/10 (só fatos)
//   extras           atividade fora do plano nos últimos 3 dias (60 min+ ou esforço 7+) — entra na conta
//   carga_pico       carga dos últimos 7 dias ≥ 1,5× a média semanal das 3 semanas anteriores
//                    (só com 4 semanas de histórico e 8+ atividades no período)
//   corrida_volume   km de corrida em 7 dias > 1,5× a média das 3 semanas anteriores e 10 km+ (regra antiga do
//                    assistente, agora daqui)
//   evolucao_*       cargas prontas para subir (regra da parte 70); ritmo melhorando em distâncias parecidas
//   estagnacao       exercícios em platô (regra da parte 70)
// Sem dados: menos de 3 atividades em 14 dias → diz isso, sem análise de carga. Dias sem registro não são
// tratados como descanso confirmado ("sem registro" ≠ "sem atividade").
// Não diagnostica dor/lesão nem substitui avaliação profissional (o texto diz isso).
// =====================================================================
const MOT_DIA = 86400000;
const MOT_RPE_TIPICO = { musculacao:6, corrida:6, caminhada:3, bike:5 };
const MOT_FEEL_RPE = { leve:4, facil:4, tranquilo:4, ok:6, normal:6, bom:6, cansado:7, pesado:8, exausto:9 };
const MOT_PERNAS = ['Pernas','Glúteos','Panturrilha','Quadríceps','Posterior'];
const MOT_CORRIDA_FORTE = /interval|tiro|fartlek|ritmo|tempo|limiar|longa|longão|longao|progressiv|forte|prova/i;

function _motDia0(t){ const d = new Date(t); d.setHours(0,0,0,0); return d.getTime(); }
function _motTipo(x){ return x._t || 'corrida'; }
// esforço: fato (registrado) ou estimativa (típico do tipo / sensação registrada)
function mtMotorRpe(x){
  const r = +x.rpe;
  if(r >= 1 && r <= 10) return { v:r, fato:true };
  const f = MOT_FEEL_RPE[String(x.feel||'').toLowerCase()];
  if(f) return { v:f, fato:false, de:'sensação registrada' };
  return { v: MOT_RPE_TIPICO[_motTipo(x)] || 5, fato:false, de:'típico do tipo de atividade' };
}
function _motMin(x){ const m = +x.duration; if(m > 0 && m < 600) return m; return _motTipo(x) === 'musculacao' ? 50 : null; }
// mesma regra da semana (parte 81): adicional, 2ª atividade da modalidade no dia, ou modalidade sem plano
function mtExtrasEntre(a, b){
  const planos = { lift: !!(state.modules.lift && state.modules.lift.plan), run: !!(state.modules.run && state.modules.run.plan) };
  const runWs = (planos.run && state.modules.run.plan.workouts) || []; const cc = runWs.some(w=>w.motor && ['caminhada','camcorre'].includes(w.motor.tipo));
  const modDe = x=>x._t === 'musculacao' ? (planos.lift ? 'lift' : null) : (x._t === 'corrida' || (x._t === 'caminhada' && cc)) ? (planos.run ? 'run' : null) : null;
  const vistos = new Set(); const out = [];
  mtHist().filter(x=>x.at >= a && x.at < (b || Infinity)).forEach(x=>{ if(x.adicional){ out.push(x); return; } const m = modDe(x); const k = m + '|' + mtDia0(x.at); if(m && !vistos.has(k)) vistos.add(k); else out.push(x); });
  return out;
}
// atividade normalizada (o que cada regra precisa, com a origem de cada número)
function _motAtv(x, kmMedio){
  const tipo = _motTipo(x); const R = mtMotorRpe(x); const min = _motMin(x);
  const km = +x.distance > 0 ? +x.distance : null;
  const pernas = tipo === 'musculacao' ? (x.parts||[]).some(p=>MOT_PERNAS.includes(p)) : true;
  const longa = tipo === 'corrida' && km && kmMedio && km >= kmMedio*1.5 && km >= 8;
  const forte = R.v >= 7 || longa;
  const leve = R.v <= 4 && !longa;
  return { x, at:x.at, tipo, rpe:R.v, rpeFato:R.fato, rpeDe:R.de, min, minFato: +x.duration > 0, km, pernas, longa, forte, leve,
    carga: min ? min * R.v : null, nome: tipo === 'musculacao' ? String(x.name || 'Musculação') : ({ corrida:'Corrida', caminhada:'Caminhada', bike:'Bike' }[tipo] || 'Atividade') };
}
const _motNomeTipo = t=>({ musculacao:'musculação', corrida:'corrida', caminhada:'caminhada', bike:'bike' }[t] || t);
function _motQuando(at){ const d = Math.round((_motDia0(Date.now()) - _motDia0(at))/MOT_DIA); return d === 0 ? 'hoje' : d === 1 ? 'ontem' : `há ${d} dias`; }
function _motDescr(a){
  const partes = [a.tipo === 'musculacao' ? `${a.nome}${a.pernas ? ' (pernas)' : ''}` : _motNomeTipo(a.tipo)];
  if(a.km) partes.push(`${mtFmtKm(a.km)} km`);
  if(a.minFato) partes.push(fmtDur(a.min));
  partes.push(a.rpeFato ? `esforço ${a.rpe}/10` : `esforço não registrado`);
  return `${partes.join(', ')} — ${_motQuando(a.at)}`;
}
// plano de hoje (o que ainda falta)
function _motHoje(){
  const di = getDayIdx(); const out = {};
  ['lift','run'].forEach(m=>{ const mod = state.modules[m]; const w = mod && mod.plan ? (mod.plan.workouts||[]).find(x=>x.dayIdx === di) : null;
    const feito = !!(mod && entriesHoje(mod).length); out[m] = w ? { w, feito } : null; });
  return out;
}

// ---------- o motor ----------
let _motCache = null;
function mtMotor(){
  const chave = [Date.now() - Date.now() % 60000, (mtHist()||[]).length, JSON.stringify(((state.sono||{}).n||{})).length, state.active].join('|');
  if(_motCache && _motCache.chave === chave) return _motCache.r;
  const r = _mtMotorCalc(); _motCache = { chave, r }; return r;
}
function _mtMotorCalc(){
  const agora = Date.now(), hoje0 = _motDia0(agora);
  const H = mtHist().filter(x=>x.at <= agora && x.at >= agora - 70*MOT_DIA);
  const runs28 = H.filter(x=>x._t === 'corrida' && +x.distance > 0 && x.at >= agora - 28*MOT_DIA);
  const kmMedio = runs28.length >= 3 ? runs28.reduce((s,x)=>s + +x.distance, 0)/runs28.length : null;
  const A = H.map(x=>_motAtv(x, kmMedio));
  const em = (a, b)=>A.filter(o=>o.at >= a && o.at < b);
  const r14 = em(agora - 14*MOT_DIA, agora + 1);
  const dados = { atv14: r14.length, pouco: r14.length < 3, estimadas14: r14.filter(o=>!o.rpeFato).length, primeiro: A.length ? A[0].at : null };
  const S = []; const hojeP = _motHoje();
  const add = s=>{ if(s) S.push(s); };

  // 1) pernas → corrida forte hoje
  const ult36 = em(agora - 36*MOT_DIA/24, agora + 1);
  const pernasFortes = ult36.filter(o=>o.tipo === 'musculacao' && o.pernas && (o.rpe >= 7 && o.rpeFato));
  let fadPernas = 0; try{ fadPernas = typeof fatigueOf === 'function' ? fatigueOf('Pernas') : 0; }catch(e){}
  const runHoje = hojeP.run && !hojeP.run.feito ? hojeP.run.w : null;
  if(runHoje && MOT_CORRIDA_FORTE.test(String(runHoje.name||'') + ' ' + String((runHoje.motor||{}).tipo||'')) && (pernasFortes.length || fadPernas >= 70)){
    const mot = pernasFortes.map(_motDescr); if(!pernasFortes.length) mot.push(`fadiga estimada das pernas em ${Math.round(fadPernas)}% (pelos treinos recentes)`);
    mot.push(`hoje no plano: ${runHoje.name}`);
    add({ id:'pernas_corrida', nivel:'atencao', mod:'run', hoje:true, titulo:'Corrida forte com as pernas ainda carregadas',
      texto:'Faça a corrida de hoje mais controlada: comece leve e, se a passada pesar, encurte ou troque os trechos fortes por ritmo confortável. Não é para cancelar.',
      motivos: mot, estimado: !pernasFortes.length });
  }
  // 2) corrida/bike forte → pernas hoje na musculação
  const liftHoje = hojeP.lift && !hojeP.lift.feito ? hojeP.lift.w : null;
  const liftPernas = liftHoje && (liftHoje.parts||[]).some(p=>MOT_PERNAS.includes(p));
  const cardioForte = ult36.filter(o=>(o.tipo === 'corrida' || o.tipo === 'bike') && o.forte && (o.rpeFato || o.longa) && _motDia0(o.at) < hoje0);
  if(liftPernas && cardioForte.length){
    add({ id:'corrida_pernas', nivel:'atencao', mod:'lift', hoje:true, titulo:'Pernas hoje depois de cardio forte',
      texto:'Mantenha as cargas das pernas (sem tentar subir hoje) e, se as primeiras séries pesarem mais que o normal, tire uma série de cada exercício de perna.',
      motivos: cardioForte.map(_motDescr).concat([`hoje no plano: musculação com ${(liftHoje.parts||[]).filter(p=>MOT_PERNAS.includes(p)).map(p=>p.toLowerCase()).join(' e ')}`]), estimado:false });
  }
  // 3) sono (mesma regra do módulo de sono)
  try{
    const s = typeof sonoSinal === 'function' ? sonoSinal() : null;
    if(s){
      const mot = []; (typeof _sonoUltimas === 'function' ? _sonoUltimas(3) : []).forEach((o, i)=>{ if(!o.x) return; const m = sonoMinDe(o.x); const q = typeof _sonoQ5 === 'function' ? _sonoQ5(o.x) : null;
        mot.push(`${i === 0 ? 'última noite' : i === 1 ? 'noite anterior' : 'há 3 noites'}: ${m != null ? sonoFmtMin(m) : 'sem duração'}${q ? ` · ${SONO_Q5[q][0].toLowerCase()}${o.x.qs ? ' (estimada pelo app)' : ''}` : ''}`); });
      const cz = typeof sonoCochiloMin === 'function' ? sonoCochiloMin(_sonoHoje()) : 0; if(cz) mot.push(`cochilo hoje: ${cz} min (não soma à noite)`);
      add({ id:'sono', nivel: s.k === 'varias' ? 'atencao' : 'info', mod:null, hoje:true, titulo: s.k === 'varias' ? 'Sono abaixo do normal nos últimos dias' : 'Noite curta ou ruim',
        texto: s.txt.replace(/\s*Isso é orientação, não regra\.?/, ''), motivos: mot, estimado:false });
    }
  }catch(e){}
  // 4) vários dias de esforço alto (só esforço registrado)
  const dias4 = [1,2,3,4].map(k=>hoje0 - k*MOT_DIA).filter(d=>em(d, d + MOT_DIA).some(o=>o.rpeFato && o.rpe >= 8));
  if(dias4.length >= 3){
    add({ id:'esforco_seguido', nivel:'atencao', mod:null, hoje:true, titulo:`${dias4.length} dos últimos 4 dias com esforço alto`,
      texto:'Vale um dia mais leve: faça o treino de hoje no esforço mais baixo da faixa, ou troque por caminhada leve/mobilidade. Se dor ou cansaço não passarem, procure um profissional.',
      motivos: em(hoje0 - 4*MOT_DIA, hoje0).filter(o=>o.rpeFato && o.rpe >= 8).map(_motDescr), estimado:false });
  }
  // 5) extras recentes (fora do plano) entram na conta
  const ex = mtExtrasEntre(hoje0 - 3*MOT_DIA, agora + 1).map(x=>_motAtv(x, kmMedio)).filter(o=>(o.min && o.min >= 60) || (o.rpeFato && o.rpe >= 7));
  if(ex.length){
    const pernasHoje = (liftPernas) || (runHoje && MOT_CORRIDA_FORTE.test(String(runHoje.name||'')));
    const exPernas = ex.filter(o=>o.pernas && !o.leve);
    add({ id:'extras', nivel: exPernas.length && pernasHoje ? 'atencao' : 'info', mod:null, hoje: !!(exPernas.length && pernasHoje),
      titulo: ex.length === 1 ? 'Atividade extra recente entrou na conta' : `${ex.length} atividades extras recentes entraram na conta`,
      texto: exPernas.length && pernasHoje ? 'Elas também cansam as pernas. Hoje, no que for de pernas, priorize a execução e só suba carga ou ritmo se estiver se sentindo bem.'
        : 'Elas contam na sua carga da semana. Nada a mudar hoje: só não some outro treino forte extra nos próximos dias sem sentir o corpo.',
      motivos: ex.map(_motDescr), estimado: ex.some(o=>!o.rpeFato) });
  }
  // 6) carga da semana × as 3 anteriores (minutos × esforço)
  const carga = { semana:null, media3:null, razao:null, estimada:false, ok:false };
  const base = em(agora - 28*MOT_DIA, agora + 1);
  if(dados.primeiro && agora - dados.primeiro >= 27*MOT_DIA && base.length >= 8){
    const soma = L=>L.reduce((s,o)=>s + (o.carga||0), 0);
    carga.semana = soma(em(agora - 7*MOT_DIA, agora + 1)); carga.media3 = soma(em(agora - 28*MOT_DIA, agora - 7*MOT_DIA))/3;
    carga.estimada = base.some(o=>!o.rpeFato); carga.ok = carga.media3 > 0; carga.razao = carga.ok ? carga.semana/carga.media3 : null;
    if(carga.ok && carga.razao >= 1.5){
      add({ id:'carga_pico', nivel:'atencao', mod:null, hoje:false, titulo:'Semana bem acima do seu normal',
        texto:`A carga dos últimos 7 dias está ${Math.round((carga.razao - 1)*100)}% acima da média das 3 semanas anteriores. Aumentos grandes e rápidos são os que mais cansam: nos próximos dias, mantenha ou reduza um pouco em vez de somar mais.`,
        motivos:[`carga = minutos × esforço de cada atividade`, `últimos 7 dias: ${Math.round(carga.semana)} · média das 3 semanas anteriores: ${Math.round(carga.media3)}`].concat(carga.estimada ? ['algumas atividades sem esforço registrado: usado um valor típico (estimativa)'] : []),
        estimado: carga.estimada });
    }
  }
  // 7) corrida: volume e ritmo (comparando só distâncias parecidas)
  const corr = mtMotorCorrida();
  if(corr.volumePico) add({ id:'corrida_volume', nivel:'atencao', mod:'run', hoje:false, titulo:'Volume de corrida subiu rápido',
    texto:'O volume desta semana passou bastante do seu normal. Segure o crescimento perto de 10% por semana e deixe a maioria das corridas leves.',
    motivos:[`últimos 7 dias: ${mtFmtKm(corr.km7)} km`, `média das 3 semanas anteriores: ${mtFmtKm(corr.km3)} km`], estimado:false });
  if(corr.ritmo && corr.ritmo.melhorou) add({ id:'evolucao_corrida', nivel:'positivo', mod:'run', hoje:false, titulo:'Ritmo melhorando',
    texto:`Nas corridas de ${corr.ritmo.faixa}, o ritmo melhorou ${corr.ritmo.seg} s/km. Mantenha a maioria das corridas leves: é ela que sustenta essa evolução.`,
    motivos:[`últimas ${corr.ritmo.nU}: ${mtPaceStr(corr.ritmo.pU)} · ${corr.ritmo.nA} anteriores: ${mtPaceStr(corr.ritmo.pA)} (mesma faixa de distância)`], estimado:false });
  // 8) musculação: regras da parte 70 (subir / platô), sempre exercício a exercício
  let prog = null; try{ if(typeof mtProgResumo === 'function' && state.modules.lift && state.modules.lift.plan) prog = mtProgResumo(); }catch(e){}
  if(prog){
    const sub = prog.lista.filter(e=>e.k === 'subir'), rev = prog.lista.filter(e=>e.k === 'rever');
    if(sub.length) add({ id:'evolucao_cargas', nivel:'positivo', mod:'lift', hoje:false, titulo: sub.length === 1 ? '1 exercício pronto para subir a carga' : `${sub.length} exercícios prontos para subir a carga`,
      texto:'Você fechou as repetições do topo da faixa nesses exercícios. Na próxima sessão, suba um degrau de carga (o registro de séries mostra quanto).',
      motivos: sub.slice(0, 4).map(e=>`${e.name}: última referência ${e.ult ? e.ult.txt : '—'}`), estimado:false });
    if(rev.length) add({ id:'estagnacao', nivel:'info', mod:'lift', hoje:false, titulo: rev.length === 1 ? '1 exercício sem evoluir há semanas' : `${rev.length} exercícios sem evoluir há semanas`,
      texto:'4 sessões em 3+ semanas sem subir carga nem repetições. Confira sono, alimentação e intervalo entre treinos; se continuar, alivie ~10% e reconstrua, ou troque por uma variação.',
      motivos: rev.slice(0, 4).map(e=>`${e.name}: ${e.ult ? e.ult.txt : ''} (comparado com ele mesmo)`), estimado:false });
  }
  const ordemNivel = { atencao:0, info:1, positivo:2 };
  S.sort((a,b)=>(ordemNivel[a.nivel] - ordemNivel[b.nivel]) || ((b.hoje?1:0) - (a.hoje?1:0)));
  return { sinais:S, dados, carga, corrida:corr, kmMedio, calculadoEm:agora };
}
// corrida: volume (regra antiga do assistente) e ritmo só entre distâncias parecidas
function mtMotorCorrida(){
  const agora = Date.now();
  const runs = mtHist().filter(x=>x._t === 'corrida' && +x.distance > 0 && +x.duration > 0);
  const km7 = runs.filter(x=>x.at >= agora - 7*MOT_DIA).reduce((s,x)=>s + +x.distance, 0);
  const km3 = runs.filter(x=>x.at >= agora - 28*MOT_DIA && x.at < agora - 7*MOT_DIA).reduce((s,x)=>s + +x.distance, 0)/3;
  const volumePico = km3 > 0 && km7 > km3*1.5 && km7 >= 10;
  const FAIXAS = [[0,5,'até 5 km'],[5,8,'5 a 8 km'],[8,12,'8 a 12 km'],[12,99,'mais de 12 km']];
  let ritmo = null;
  FAIXAS.forEach(([a,b,nome])=>{
    const L = runs.filter(x=>+x.distance >= a && +x.distance < b && x.at >= agora - 120*MOT_DIA); if(L.length < 4) return;
    const pace = x=>(+x.duration)/(+x.distance);
    const U = L.slice(-2), An = L.slice(-6, -2); if(An.length < 2) return;
    const pU = U.reduce((s,x)=>s+pace(x),0)/U.length, pA = An.reduce((s,x)=>s+pace(x),0)/An.length;
    const seg = Math.round((pA - pU)*60);
    const r = { faixa:nome, pU, pA, nU:U.length, nA:An.length, seg, melhorou: seg >= 10, piorou: seg <= -15 };
    if(!ritmo || L.length > (ritmo._n||0)) ritmo = Object.assign(r, { _n:L.length });
  });
  return { km7, km3, volumePico, ritmo, n: runs.length };
}

// ---------- respostas (Meta Assistente) ----------
const MOT_ICO = { atencao:'⚠️', info:'ℹ️', positivo:'📈' };
function mtMotorHTML(filtro){
  const M = mtMotor(); const L = M.sinais.filter(filtro || (()=>true));
  let t = '<b>Recuperação e treino</b><br>';
  t += `<span style="font-size:12px;opacity:.8">Baseado nos seus registros dos últimos 14 dias (${M.dados.atv14} ${M.dados.atv14 === 1 ? 'atividade' : 'atividades'})${M.dados.estimadas14 ? `; ${M.dados.estimadas14} sem esforço registrado, com valor estimado` : ''}.</span><br><br>`;
  if(M.dados.pouco && !L.length) return t + 'Ainda não tenho dados suficientes para analisar a sua recuperação: preciso de pelo menos 3 atividades registradas nos últimos 14 dias (de preferência com o esforço de 1 a 10). Dias sem registro eu não trato como descanso, porque podem só não ter sido anotados.';
  if(!L.length) return t + 'Nada nos seus registros pede ajuste agora: sem sinais de excesso de esforço, de sono curto ou de aumento brusco de volume. Siga o plano normalmente. 👍';
  L.forEach(s=>{
    t += `${MOT_ICO[s.nivel]} <b>${mtEsc(s.titulo)}</b><br>${mtEsc(s.texto)}<br><span style="font-size:12px;opacity:.85">Por quê: ${s.motivos.map(mtEsc).join('; ')}${s.estimado ? ' · <i>inclui estimativa</i>' : ''}.</span><br><br>`;
  });
  t += '<span style="font-size:12px;opacity:.8">Orientações a partir do que foi registrado, não diagnóstico. Nada muda no seu plano sozinho. Dor que não passa: procure um profissional.</span>';
  return t;
}
function respostaRecuperacao(){ return mtMotorHTML(); }

// Início: o cartão de sugestão mostra a orientação mais importante DE HOJE que nenhum outro cartão já mostra
function mtMotorHojeHome(){
  try{
    const M = mtMotor();
    const vis = id=>{ const e = $(id); return !!(e && !e.classList.contains('hidden') && e.offsetParent !== null); };
    const pernasCard = vis('card-plan-alert') && /pernas/i.test(($('card-plan-alert').textContent||''));
    const sonoCard = vis('sono-manha');
    return M.sinais.find(s=>s.hoje && s.nivel === 'atencao'
      && !(s.id === 'pernas_corrida' && pernasCard) && !(s.id === 'sono' && sonoCard) && (!s.mod || !state.active || s.mod === state.active || s.id === 'esforco_seguido')) || null;
  }catch(e){ return null; }
}

Object.assign(MA_ANSWERS, { recuperacao: respostaRecuperacao });
MA_SUGGESTIONS.splice(1, 0, { lbl:'🧠 Recuperação e treino', key:'recuperacao' });
try{ MA_KEYS_PREMIUM.add('recuperacao'); const f = MA_ANSWERS.recuperacao; MA_ANSWERS.recuperacao = function(){ return mtTem('assistente') ? f.apply(this, arguments) : maRespostaPremium('A análise de recuperação'); }; }catch(e){}
const _maInterpretMot = maInterpret;
maInterpret = function(txt){
  const t = mtNorm(txt); const has = (...w)=>w.some(x=>t.includes(x));
  if(has('recuperac','estou cansad','to cansad','tô cansad','posso correr hoje','posso treinar hoje','treino forte hoje','overtraining','sobrecarga','excesso de treino','carga da semana','devo descansar','preciso descansar')) return 'recuperacao';
  return _maInterpretMot(txt);
};
// lembrete do assistente: a orientação de hoje, uma vez por dia por orientação (sem repetir)
const _maNudgeMot = window.maNudge;
window.maNudge = function(){
  const n = _maNudgeMot.apply(this, arguments); if(n) return n;
  try{
    if((state.ui && state.ui.nudgeSeen) === new Date().toDateString()) return null;   // mesmo limite do assistente: 1 aviso por dia
    const s = mtMotorHojeHome(); if(!s) return null;
    if(mtLS('mt_mot_visto_' + s.id) === String(mtDia0())) return null;               // esta orientação já foi vista hoje
    window._motNudgeId = s.id;
    return { text:`🧠 ${s.titulo}`, tone:'important', dica:{ completa: respostaRecuperacao() } };
  }catch(e){ return null; }
};
mtGancho('openAssistant', { depois(){ try{ if(window._motNudgeId){ mtLS('mt_mot_visto_' + window._motNudgeId, String(mtDia0())); window._motNudgeId = null; } }catch(e){} } });
(function(){ if(document.getElementById('mot-css')) return; const st = document.createElement('style'); st.id = 'mot-css';
  st.textContent = '.smart-por{display:block;margin-top:6px;font-size:12px;color:var(--text-mute);line-height:1.4}'; document.head.appendChild(st); })();
Object.assign(window, { mtMotor, mtMotorRpe, mtExtrasEntre, mtMotorCorrida, mtMotorHTML, mtMotorHojeHome, respostaRecuperacao });
