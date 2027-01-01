// =====================================================================
// 993. RC 20 (Etapa 2) — Meta Assistente: voz de cada personalidade, cumprimento por período e iniciativa
// ---------------------------------------------------------------------
// Tudo local, sem servidor e sem custo. Nada aqui muda plano, cargas ou histórico: o assistente OBSERVA os
// registros e OFERECE caminhos; quem decide é o aluno (botões).
// 1) VOZ: cada personalidade tem frases próprias para os momentos principais (cumprimento, treino de hoje,
//    treino feito, fechamento e as observações abaixo). O filtro da RC 18 (mtPersonaRedige) continua por cima.
// 2) CUMPRIMENTO: uma vez por período (manhã 5–12h, tarde 12–18h, noite 18–5h). Abrir de novo no mesmo
//    período não repete "Bom dia"; num período novo com a conversa retomada, chega um cumprimento curto.
// 3) INICIATIVA (observações). Só com dado registrado; no máximo uma por abertura; cada uma uma vez:
//    • falta    — treino do plano de ONTEM sem registro e sem "pular" (não em férias; não se já treinou hoje)
//    • descanso — ontem foi "pular treino" ou houve relato de cansaço, e hoje tem treino
//    • parado   — 3 a 5 dias sem nenhum treino (6+ continua com a mensagem de retomada que já existe)
//    • cargas   — (Premium, como a pergunta "cargas estagnaram?") mesma melhor série em 4 treinos seguidos de
//                 um exercício, num intervalo de 14+ dias. Não aparece se a recuperação está ruim ou se o
//                 motor já indicou subir a carga
//    • semana   — todos os treinos do plano da semana feitos
//    Aparecem no balão do botão (quando não há aviso mais importante), na abertura do assistente ou no
//    cumprimento do período. Botões: "Fazer hoje" (só abre o treino), "Hoje não", "Estou bem", "Ainda cansado"
//    (usa o fluxo de cansaço que já existe e PERGUNTA antes de deixar leve), "Ver evolução" e "Não falar disso".
// 4) CONTROLE: Personalidade › "Iniciativa do assistente" liga/desliga cada tipo, o cumprimento e tudo de uma
//    vez (state.prefs.maProativo = { nada, off:{tipo:true} } — vai com a conta, sem regra nova no Firestore).
// =====================================================================
const MA_PER_ROTULO = { manha:'Bom dia', tarde:'Boa tarde', noite:'Boa noite' };
function _maPeriodo(t){ const d = new Date(t == null ? Date.now() : t); const h = d.getHours();
  const p = h >= 5 && h < 12 ? 'manha' : h >= 12 && h < 18 ? 'tarde' : 'noite';
  const base = new Date(d); if(h < 5) base.setDate(base.getDate() - 1);   // madrugada é a noite do dia anterior
  return { p, chave: chaveDia(base) + '|' + p, rotulo: MA_PER_ROTULO[p] }; }
function _maK(k){ let u = ''; try{ u = (maThreadChave() || '').slice(13); }catch(e){} return 'mt_ma_' + u + '_' + k; }
function _maProCfg(){ const c = (state.prefs && state.prefs.maProativo) || {}; return { nada: !!c.nada, off: Object.assign({}, c.off || {}) }; }
function mtMaProLigado(tipo){ const c = _maProCfg(); if(tipo === 'saud') return !c.off.saud; return !c.nada && !c.off[tipo]; }
function _maNome(){ try{ return mtEsc(maName()); }catch(e){ return 'atleta'; } }
function _maTreinoTxt(mod, w){ return mod === 'lift' ? 'Treino ' + w.k + ' — ' + w.name : 'treino “' + String(w.name || 'corrida').split('(')[0].trim() + '”'; }
const _maB = (txt, js, prim)=>`<button class="btn ${prim ? 'btn-primary' : 'btn-ghost'}" style="padding:9px 14px;font-size:13px;margin:3px 6px 3px 0" onclick="${js}">${txt}</button>`;

// ---------- 1. voz de cada personalidade ----------
const MA_VOZ = {
  parceiro: {
    saud:(s,n)=>`${s}, <b>${n}</b>! 👋 Que bom te ver.`,
    retorno:n=>`De volta, <b>${n}</b>! 😊`,
    hoje:t=>`💪 Hoje tem <b>${t}</b> no plano. Bora?`,
    feito:()=>'✅ Treino de hoje feito. Mandou bem!',
    fecho:()=>'É só perguntar ou tocar numa sugestão abaixo. 💪',
    falta:(t)=>`Notei que o <b>${t}</b> de ontem não foi registrado. Aconteceu alguma coisa? Sem cobrança: se quiser, dá para fazer hoje.`,
    descanso:(m)=>`Ontem você deu uma pausa${m}. Como você está hoje?`,
    parado:(d)=>`Faz <b>${d} dias</b> desde o último treino registrado. Tô aqui quando você quiser voltar — um treino leve já conta. 💙`,
    cargas:(e,c,n)=>`Reparei que no <b>${e}</b> a sua melhor série está em <b>${c}</b> nos últimos ${n} treinos. Isso acontece! Se as séries estão saindo com folga, tenta 1 repetição a mais em cada série no próximo treino, antes de subir a carga.`,
    semana:(f)=>`🏁 Semana do plano completa: <b>${f} de ${f}</b> treinos. Que semana!`,
    fazer:t=>`Fechado! Abri o <b>${t}</b> para você. 💪`,
    hojeNao:nx=>`Tranquilo! O plano segue normal.${nx ? ` Próximo: <b>${nx}</b>.` : ''}`,
    bem:()=>'Que ótimo! Então bora pro treino de hoje. 💪',
    desligado:()=>'Combinado, não falo mais disso. Se mudar de ideia, é em <b>Personalidade › Iniciativa do assistente</b>.'
  },
  direto: {
    saud:(s,n)=>`${s}, ${n}. Vamos ao que importa.`,
    retorno:n=>`${n}, de volta. Direto ao ponto:`,
    hoje:t=>`Hoje: <b>${t}</b>. Está no plano.`,
    feito:()=>'Treino de hoje: feito.',
    fecho:()=>'Pergunte ou escolha uma opção abaixo.',
    falta:(t)=>`O <b>${t}</b> de ontem não foi registrado. Duas opções: fazer hoje ou seguir o plano e deixar esse para trás.`,
    descanso:(m)=>`Ontem foi descanso${m}. E hoje?`,
    parado:(d,nx)=>`${d} dias sem treino registrado. O que importa agora é o próximo treino${nx ? `: <b>${nx}</b>` : ''}.`,
    cargas:(e,c,n)=>`<b>${e}</b>: ${c} nos últimos ${n} treinos, sem evolução. No próximo, busque 1 repetição a mais por série. Fechou o topo da faixa com folga, suba a carga.`,
    semana:(f)=>`Semana do plano: ${f} de ${f}. Completa.`,
    fazer:t=>`Aberto: <b>${t}</b>.`,
    hojeNao:nx=>`Entendido.${nx ? ` Próximo do plano: <b>${nx}</b>.` : ''} Não tente compensar tudo de uma vez.`,
    bem:()=>'Então siga o plano de hoje.',
    desligado:()=>'Feito. Não toco mais nesse assunto. Para reativar: <b>Personalidade › Iniciativa do assistente</b>.'
  },
  calmo: {
    saud:(s,n)=>`${s}, ${n}. Que bom que você passou por aqui.`,
    retorno:n=>`Oi de novo, ${n}.`,
    hoje:t=>`Hoje o plano tem <b>${t}</b>. Faça no seu ritmo.`,
    feito:()=>'Treino de hoje feito. Agora é recuperar bem.',
    fecho:()=>'Quando quiser, pergunte ou toque numa sugestão abaixo.',
    falta:(t)=>`Vi que o <b>${t}</b> de ontem ficou de fora. Tudo bem, imprevistos acontecem. Se fizer sentido, dá para fazer hoje, com calma. Se não, o plano segue normalmente.`,
    descanso:(m)=>`Ontem foi dia de pausa${m}. Como você se sente hoje?`,
    parado:(d)=>`Já são ${d} dias desde o último treino registrado. Sem pressa e sem culpa: recomeçar leve é um bom caminho.`,
    cargas:(e,c,n)=>`No <b>${e}</b>, a sua melhor série está em ${c} nos últimos ${n} treinos. Fases assim são normais. Com sono e alimentação em dia, tente 1 repetição a mais por série antes de pensar em subir a carga.`,
    semana:(f)=>`Semana do plano completa (${f} de ${f}). Lembre de descansar bem também.`,
    fazer:t=>`Abri o <b>${t}</b>. Faça no seu ritmo.`,
    hojeNao:nx=>`Tudo bem. Descansar também faz parte.${nx ? ` O próximo do plano é <b>${nx}</b>.` : ''}`,
    bem:()=>'Que bom. Então siga com o treino de hoje, no seu ritmo.',
    desligado:()=>'Certo, não volto a esse assunto. Se quiser reativar, fica em <b>Personalidade › Iniciativa do assistente</b>.'
  },
  analitico: {
    saud:(s,n)=>`${s}, ${n}. Resumo com base nos seus registros:`,
    retorno:n=>`${n}, atualização:`,
    hoje:t=>`Hoje no plano: <b>${t}</b>.`,
    feito:()=>'Treino de hoje: registrado.',
    fecho:()=>'Pergunte algo específico ou use uma sugestão abaixo.',
    falta:(t,P)=>`Sem registro do <b>${t}</b> (ontem).${P && P.previstos ? ` Plano da semana: ${P.feitos} de ${P.previstos} feitos até hoje.` : ''} Fazer hoje recupera o volume da semana; seguir o plano mantém os dias de descanso como estão.`,
    descanso:(m)=>`Ontem: descanso${m}. Como está a disposição hoje?`,
    parado:(d)=>`${d} dias desde o último registro. Depois de uma pausa assim, vale começar com cargas um pouco abaixo do habitual.`,
    cargas:(e,c,n,desde)=>`<b>${e}</b>: melhor série ${c} em ${n} treinos seguidos (desde ${desde}), sem progressão de carga nem de repetições. Próximo passo: +1 repetição por série; ao fechar o topo da faixa, subir a carga.`,
    semana:(f)=>`Semana do plano: ${f}/${f} treinos (100%).`,
    fazer:t=>`Aberto: <b>${t}</b>.`,
    hojeNao:nx=>`Registrado: hoje sem o treino perdido.${nx ? ` Próximo do plano: <b>${nx}</b>.` : ''}`,
    bem:()=>'Ok. Siga o plano de hoje.',
    desligado:()=>'Desativado. Para reativar: <b>Personalidade › Iniciativa do assistente</b>.'
  }
};
function mtMaVoz(){ let p = 'parceiro'; try{ p = mtPersona(); }catch(e){} return MA_VOZ[p] || MA_VOZ.parceiro; }

// ---------- 2. observações ----------
function _maHistMod(m){ return ((state.modules[m] || {}).history) || []; }
function _maTreinouHoje(){ const h0 = mtDia0(); return ['lift','run'].some(m=>_maHistMod(m).some(x=>x.at >= h0)) || (state.atividades||[]).some(x=>(+x.at||0) >= h0); }
function _maOntem(){ const h0 = mtDia0(); const d = new Date(h0); d.setDate(d.getDate() - 1); return d.getTime(); }
function _maDayIdxDe(t){ const wd = new Date(t).getDay(); return wd === 0 ? 7 : wd; }
function _maObsFalta(){
  if(typeof vacationActive === 'function' && vacationActive()) return null;
  if(_maTreinouHoje()) return null;
  const ont = _maOntem(), di = _maDayIdxDe(ont);
  for(const m of [state.active, state.active === 'lift' ? 'run' : 'lift']){
    const mod = state.modules[m]; if(!mod || !mod.plan) continue;
    const w = (mod.plan.workouts || []).find(x=>x.dayIdx === di); if(!w) continue;
    const ini = (typeof planStartTs === 'function' && planStartTs(mod)) || mod.createdAt || 0;
    if(ini && mtDia0(ini) > ont) continue;   // o plano começou depois de ontem
    if((state.skips||[]).some(s=>s.module === m && mtDia0(s.at) === ont && skipEDoTreino(s, w))) continue;
    if((mod.history||[]).some(h=>h.at >= ont && (h.id === w.k || h.dayIdx === w.dayIdx))) continue;
    return { tipo:'falta', id:'falta_' + m + '_' + w.k + '_' + ont, mod:m, w, t:_maTreinoTxt(m, w) };
  }
  return null;
}
function _maTreinoHoje(){ for(const m of [state.active, state.active === 'lift' ? 'run' : 'lift']){ const mod = state.modules[m]; const w = mod && mod.plan ? (mod.plan.workouts||[]).find(x=>x.dayIdx === getDayIdx()) : null; if(w) return { mod:m, w }; } return null; }
function _maObsDescanso(){
  if(typeof vacationActive === 'function' && vacationActive()) return null;
  if(_maTreinouHoje() || !_maTreinoHoje()) return null;
  const ont = _maOntem(), h0 = mtDia0();
  const pulou = (state.skips||[]).some(s=>mtDia0(s.at) === ont);
  const cans = (state.relatosCansaco||[]).some(r=>{ const t = +r.at || +r || 0; return t >= ont && t < h0; });
  if(!pulou && !cans) return null;
  return { tipo:'descanso', id:'descanso_' + ont, motivo: cans ? ' (você contou que estava cansado)' : '' };
}
function _maObsParado(){
  if(typeof vacationActive === 'function' && vacationActive()) return null;
  if(!(state.modules.lift && state.modules.lift.plan) && !(state.modules.run && state.modules.run.plan)) return null;
  const all = [..._maHistMod('lift'), ..._maHistMod('run')]; if(!all.length) return null;
  const ult = Math.max(...all.map(x=>+x.at || 0)); const d = Math.floor((mtDia0() - mtDia0(ult)) / 86400000);
  if(d < 3 || d > 5) return null;
  return { tipo:'parado', id:'parado_' + mtDia0(ult), d };
}
function _maBest(s){ const m = /^\s*([\d.,]+)\s*kg\s*[×x]\s*(\d+)/i.exec(String(s||'')); if(!m) return null; const kg = parseFloat(m[1].replace(',', '.')); return kg > 0 ? { kg, reps:+m[2], txt: m[1].replace('.', ',') + ' kg × ' + m[2] } : null; }
function mtMaCargasParadas(){
  const H = _maHistMod('lift').slice().sort((a,b)=>a.at - b.at); const por = {};
  H.forEach(h=>(h.exercisesDone||[]).forEach(e=>{ const b = _maBest(e.best); if(!b || !e.id) return; (por[e.id] = por[e.id] || { nome:e.name || e.id, l:[] }).l.push({ at:h.at, b }); }));
  const out = [];
  Object.entries(por).forEach(([id, o])=>{
    const ult = o.l.slice(-4); if(ult.length < 4) return;
    const a = ult[0].b; if(!ult.every(x=>x.b.kg === a.kg && x.b.reps <= a.reps)) return;
    if(ult[3].at - ult[0].at < 14*86400000) return;
    if(Date.now() - ult[3].at > 10*86400000) return;   // exercício que saiu do plano não conta
    out.push({ id, nome:o.nome, best:a.txt, n:ult.length, desde:ult[0].at, ult:ult[3].at });
  });
  return out.sort((x,y)=>(y.ult - y.desde) - (x.ult - x.desde));
}
function _maObsCargas(){
  try{ if(typeof mtTem === 'function' && !mtTem('assistente')) return null; }catch(e){ return null; }
  try{ const M = mtMotor(); if(M.sinais.some(s=>s.id === 'evolucao_cargas' || s.id === 'sono_corrida' || s.id === 'esforco_seguido')) return null; }catch(e){}
  try{ if(typeof _mtRelatouCansaco === 'function' && _mtRelatouCansaco(3)) return null; }catch(e){}
  const L = mtMaCargasParadas().filter(x=>{ const v = +mtLS(_maK('cargas_' + x.id)) || 0; return Date.now() - v > 7*86400000; });
  if(!L.length) return null; const x = L[0];
  return { tipo:'cargas', id:'cargas_' + x.id + '_' + x.ult, ex:x };
}
function _maObsSemana(){
  let total = 0; ['lift','run'].forEach(m=>{ const mod = state.modules[m]; if(mod && mod.plan) total += (mod.plan.workouts||[]).length; });
  if(total < 2) return null;
  let P; try{ P = mtPlanoSemana(); }catch(e){ return null; }
  if(P.previstos < total || P.feitos < P.previstos) return null;
  return { tipo:'semana', id:'semana_' + mtSemanaIni(Date.now()), f:P.feitos };
}
const MA_OBS_ORDEM = [['falta', _maObsFalta], ['descanso', _maObsDescanso], ['parado', _maObsParado], ['cargas', _maObsCargas], ['semana', _maObsSemana]];
function _maVisto(id){ return !!mtLS(_maK('obs_' + id)); }
function _maMarca(o){ if(!o) return; mtLS(_maK('obs_' + o.id), String(Date.now())); if(o.tipo === 'cargas') mtLS(_maK('cargas_' + o.ex.id), String(Date.now())); }
// próxima observação ainda não mostrada (ou null). todas=true devolve a lista, para testes e diagnóstico.
function mtMaObservacao(todas){
  const L = [];
  for(const [tipo, fn] of MA_OBS_ORDEM){
    if(!mtMaProLigado(tipo)) continue;
    let o = null; try{ o = fn(); }catch(e){ console.log('observação ' + tipo + ':', e); }
    if(o && (todas || !_maVisto(o.id))){ if(!todas) return o; L.push(o); }
  }
  return todas ? L : null;
}
function _maProxTxt(){ try{ return maNextWorkout(); }catch(e){ return null; } }
function mtMaObsHTML(o){
  const V = mtMaVoz(); const off = `mtMaAcao('desliga','${o.tipo}')`;
  if(o.tipo === 'falta'){ let P = null; try{ P = mtPlanoSemana(); }catch(e){}
    return V.falta(mtEsc(o.t), P) + '<br><br>' + _maB('Fazer hoje', `mtMaAcao('fazer','${o.mod}','${mtEsc(String(o.w.k))}')`, true) + _maB('Hoje não', `mtMaAcao('hojenao')`) + _maB('Não falar de faltas', off); }
  if(o.tipo === 'descanso') return V.descanso(o.motivo) + '<br><br>' + _maB('Estou bem', `mtMaAcao('bem')`, true) + _maB('Ainda cansado', `mtMaAcao('cansado')`) + _maB('Não perguntar isso', off);
  if(o.tipo === 'parado'){ const nx = _maProxTxt(); return V.parado(o.d, nx ? mtEsc(nx) : '') + '<br><br>' + _maB('Ver treino de hoje', `mtMaAcao('treinos')`, true) + _maB('Não avisar disso', off); }
  if(o.tipo === 'cargas'){ const x = o.ex; return V.cargas(mtEsc(x.nome), x.best, x.n, new Date(x.desde).toLocaleDateString('pt-BR', { day:'2-digit', month:'2-digit' })) + '<br><br>' + _maB('Ver evolução', `mtMaAcao('evolucao','${mtEsc(x.id)}')`, true) + _maB('Não avisar de cargas', off); }
  if(o.tipo === 'semana') return V.semana(o.f);
  return '';
}
function mtMaObsBolha(o){
  if(o.tipo === 'falta'){ const t = o.t.split(' — ')[0]; return `${t.charAt(0).toUpperCase() + t.slice(1)} de ontem ficou sem registro. Quer encaixar hoje?`; }
  if(o.tipo === 'descanso') return 'Ontem foi descanso. Como você está hoje?';
  if(o.tipo === 'parado') return `${o.d} dias sem treino registrado. Treinou e não registrou? Dá para lançar.`;
  if(o.tipo === 'cargas') return `${o.ex.nome}: mesma carga há ${o.ex.n} treinos. Tenho uma sugestão.`;
  if(o.tipo === 'semana') return 'Semana do plano completa! 🏁';
  return '';
}

// ---------- 3. ações dos botões (sempre escolha do aluno) ----------
function _maDiz(eu, resp){ try{ if(eu) maThread.push({ who:'user', txt:eu }); renderAssistant(); maReply(resp); }catch(e){ console.log('assistente (ação):', e); } }
function mtMaAcao(a, x, y){
  const V = mtMaVoz();
  if(a === 'fazer'){
    const mod = state.modules[x]; const w = mod && mod.plan ? (mod.plan.workouts||[]).find(z=>String(z.k) === String(y)) : null; if(!w) return;
    try{ maThread.push({ who:'user', txt:'Vou fazer hoje' }); maThread.push({ who:'bot', txt:V.fazer(mtEsc(_maTreinoTxt(x, w))) }); }catch(e){}
    closeAssistant();
    if(state.active !== x){ state.active = x; saveData(); }
    goTab('sessions'); selectSession(w.k);
    return;
  }
  if(a === 'hojenao'){ const nx = _maProxTxt(); return _maDiz('Hoje não', V.hojeNao(nx ? mtEsc(nx) : '')); }
  if(a === 'bem') return _maDiz('Estou bem', V.bem());
  if(a === 'cansado'){ let r = null; const th = _maTreinoHoje(), ant = state.active;
    // o fluxo de cansaço olha só a modalidade ativa: se o treino de hoje é da outra, olha a dela
    try{ if(th && th.mod !== ant) state.active = th.mod; r = maTired(); }catch(e){} finally { state.active = ant; } return _maDiz('Ainda estou cansado', (r && r.msg) || 'Entendi. Descansar hoje também é uma escolha válida.'); }
  if(a === 'treinos'){ try{ maThread.push({ who:'user', txt:'Ver treino de hoje' }); }catch(e){} closeAssistant(); goTab('sessions'); return; }
  if(a === 'evolucao'){ closeAssistant(); setTimeout(()=>{ try{ openExProgress(x); }catch(e){} }, 200); return; }
  if(a === 'desliga'){ mtMaProDefine(x, false); return _maDiz('Não falar mais disso', V.desligado()); }
}
function mtMaProDefine(tipo, ligado){
  state.prefs = state.prefs || {}; const c = _maProCfg();
  if(tipo === 'tudo') c.nada = !ligado; else if(ligado) delete c.off[tipo]; else c.off[tipo] = true;
  state.prefs.maProativo = { nada:c.nada, off:c.off }; saveData();
}

// ---------- 4. abertura, cumprimento e balão ----------
function _maJaCumprimentou(){ return mtLS(_maK('saud')) === _maPeriodo().chave; }
function _maMarcaCumprimento(){ mtLS(_maK('saud'), _maPeriodo().chave); }
function _maSaudLinha(){ const V = mtMaVoz(), n = _maNome(); return _maJaCumprimentou() ? V.retorno(n) : V.saud(_maPeriodo().rotulo, n); }
if(typeof window.maOpeningSummary === 'function'){
  const _maAberturaE2 = window.maOpeningSummary;
  window.maOpeningSummary = function(){
    const t = _maAberturaE2.apply(this, arguments);
    try{
      if(typeof t !== 'string') return t;
      const V = mtMaVoz(); let L = t.split('<br>');
      if(/^(Bom dia|Boa tarde|Boa noite), /.test(L[0])) L[0] = _maSaudLinha();
      L = L.map(l=>{
        if(l === '✅ Você já treinou hoje — mandou bem!') return V.feito();
        const m = /^💪 Hoje é dia de treino: <b>(.*)<\/b>\.$/.exec(l); if(m) return V.hoje(m[1]);
        if(l === 'É só perguntar ou tocar numa sugestão abaixo. 💪') return V.fecho();
        return l;
      });
      const o = mtMaObservacao();
      if(o){
        // a observação substitui a cobrança genérica da semana e o "percebi isso" (para não ficar comprido)
        if(o.tipo === 'falta' || o.tipo === 'parado') L = L.filter(l=>!/^(🟡|🔴) /.test(l));
        const i = L.findIndex(l=>/^🔎 <b>Percebi isso sobre você:<\/b>$/.test(l)); if(i >= 0) L.splice(i, 2);
        const fim = L.length - 1; L.splice(fim, 0, mtMaObsHTML(o), ''); _maMarca(o);
        L = L.join('<br>').replace(/(<br>){3,}/g, '<br><br>').split('<br>');
      }
      _maMarcaCumprimento();
      return L.join('<br>');
    }catch(e){ console.log('abertura (E2):', e); return t; }
  };
}
// espera a conversa ficar parada (sem "digitando") antes de falar, para não atropelar outra mensagem
function _maFala(html, tentativas){
  tentativas = tentativas == null ? 24 : tentativas;
  const modal = document.querySelector('#modal-back.on'); if(!modal) return;
  if(tentativas > 0 && (maThread||[]).some(m=>m.typing || m.working)) return setTimeout(()=>_maFala(html, tentativas - 1), 350);
  try{ maReply(html); }catch(e){}
}
mtGancho('openAssistant', {
  antes(){
    try{
      window.__maE2 = null;
      const n = (typeof maNudgeAtivo !== 'undefined') ? maNudgeAtivo : null;
      if(n){ if(n._obs){ _maMarca(n._obs); } return; }
      const ant = maLoadThread(); if(ant && ant.length) window.__maE2 = 'retoma';
    }catch(e){}
  },
  depois(){
    try{
      if(window.__maE2 !== 'retoma') return; window.__maE2 = null;
      const partes = [];
      if(mtMaProLigado('saud') && !_maJaCumprimentou()){ partes.push(mtMaVoz().saud(_maPeriodo().rotulo, _maNome())); _maMarcaCumprimento(); }
      const o = mtMaObservacao(); if(o){ partes.push(mtMaObsHTML(o)); _maMarca(o); }
      if(partes.length) setTimeout(()=>_maFala(partes.join('<br><br>')), 1500);
    }catch(e){ console.log('assistente (período):', e); }
  }
});
if(typeof window.maNudge === 'function'){
  const _maNudgeE2 = window.maNudge;
  window.maNudge = function(){
    const n = _maNudgeE2.apply(this, arguments);
    try{
      if(n && n.tone !== 'curio') return n;
      if((state.ui && state.ui.nudgeSeen) === new Date().toDateString()) return n;
      const o = mtMaObservacao(); if(!o) return n;
      return { text: mtMaObsBolha(o), tone:'curio', dica:{ completa: mtMaObsHTML(o) }, _obs:o };
    }catch(e){ return n; }
  };
}

// ---------- 5. controle do aluno (na tela de personalidade) ----------
const MA_PRO_ITENS = [
  ['saud', 'Cumprimentar uma vez por período', 'Bom dia, boa tarde ou boa noite só na primeira conversa de cada período.'],
  ['falta', 'Treinos que ficaram para trás', 'Quando o treino de ontem não foi registrado.'],
  ['descanso', 'Perguntar como você está', 'No dia seguinte a um descanso ou a um relato de cansaço.'],
  ['parado', 'Dias sem registro', 'Depois de 3 a 5 dias sem nenhum treino registrado.'],
  ['cargas', 'Cargas paradas', 'Quando a melhor série de um exercício se repete há 4 treinos (Premium).'],
  ['semana', 'Semana completa', 'Quando todos os treinos do plano da semana forem feitos.']
];
function _maProHTML(){
  const c = _maProCfg();
  const sw = (k, on, tit, sub, dis)=>`<button type="button" class="ma-ini${on ? ' on' : ''}" role="switch" aria-checked="${on}"${dis ? ' disabled' : ''} onclick="mtMaProAlterna('${k}')"><span><b>${tit}</b><small>${sub}</small></span><i aria-hidden="true"></i></button>`;
  return `<div id="ma-ini"><h4>Iniciativa do assistente</h4>
    <p class="integ-mini">O assistente pode puxar assunto com base nos seus registros. Ele só sugere — nunca muda o seu plano sozinho.</p>
    ${sw('tudo', !c.nada, 'Puxar assunto sozinho', 'Desligado, ele só responde quando você pergunta.')}
    ${MA_PRO_ITENS.map(([k,t,s])=>sw(k, k === 'saud' ? !c.off.saud : (!c.nada && !c.off[k]), t, s, k !== 'saud' && c.nada)).join('')}</div>`;
}
function mtMaProAlterna(k){ const c = _maProCfg(); const on = k === 'tudo' ? !c.nada : !c.off[k]; mtMaProDefine(k, !on); const el = document.getElementById('ma-ini'); if(el) el.outerHTML = _maProHTML(); }
if(typeof window.mtPersonaTela === 'function'){
  const _maPersTelaE2 = window.mtPersonaTela;
  window.mtPersonaTela = function(){
    const r = _maPersTelaE2.apply(this, arguments);
    try{ const box = document.querySelector('#ma-persona'); const volta = box && box.querySelector('button.btn-ghost'); if(box && !box.querySelector('#ma-ini')){ const d = document.createElement('div'); d.innerHTML = _maProHTML(); (volta ? volta.before(d.firstElementChild) : box.appendChild(d.firstElementChild)); } }catch(e){ console.log('iniciativa:', e); }
    return r;
  };
}
try{
  MA_ANSWERS.iniciativa = ()=>{ const c = _maProCfg(); return `${c.nada ? 'Hoje eu <b>não puxo assunto</b> sozinho: só respondo quando você pergunta.' : 'Hoje eu puxo assunto quando vejo algo nos seus registros (treino que ficou para trás, dias sem treinar, cargas paradas…). Eu só sugiro: quem decide é você.'} Dá para escolher o que eu posso comentar.<br><br>${_maB('Ajustar iniciativa', 'mtPersonaTela()', true)}`; };
}catch(e){}
if(typeof maInterpret === 'function'){
  const _maInterpretE2 = maInterpret;
  maInterpret = function(txt){
    const t = mtNorm(txt); const has = (...w)=>w.some(x=>t.includes(x));
    if(has('pare de me cobrar','para de me cobrar','nao me cobre','pare de puxar assunto','para de puxar assunto','nao puxe assunto','iniciativa do assistente','pare de me avisar','para de me avisar')) return 'iniciativa';
    return _maInterpretE2(txt);
  };
}

(function(){ if(document.getElementById('rc20-e2-css')) return; const s = document.createElement('style'); s.id = 'rc20-e2-css';
s.textContent = `
#ma-ini{margin-top:16px;padding-top:12px;border-top:1px solid var(--border)}
#ma-ini h4{margin:0 0 4px;font-size:16px;color:var(--text-strong)}
.ma-ini{display:flex;align-items:center;gap:12px;width:100%;text-align:left;margin:6px 0 0;padding:10px 12px;border-radius:12px;border:1px solid var(--border);background:var(--surface);color:var(--text);cursor:pointer;font:inherit;min-height:48px}
.ma-ini span{flex:1;min-width:0}
.ma-ini b{display:block;font-size:13px;color:var(--text-strong)}
.ma-ini small{display:block;font-size:12px;line-height:1.35;color:var(--text-dim);margin-top:2px}
.ma-ini i{flex:0 0 auto;width:40px;height:24px;border-radius:999px;background:var(--surface-2);border:1px solid var(--border-strong,var(--border));position:relative;transition:background .2s}
.ma-ini i::after{content:'';position:absolute;top:2px;left:2px;width:18px;height:18px;border-radius:50%;background:var(--text-mute,#999);transition:transform .2s,background .2s}
.ma-ini.on i{background:var(--cheio,var(--primary));border-color:var(--primary)}
.ma-ini.on i::after{transform:translateX(16px);background:#fff}
.ma-ini[disabled]{opacity:.5;cursor:default}
`; document.head.appendChild(s); })();
Object.assign(window, { MA_VOZ, mtMaVoz, mtMaObservacao, mtMaObsHTML, mtMaObsBolha, mtMaAcao, mtMaProDefine, mtMaProLigado, mtMaProAlterna, mtMaCargasParadas });
