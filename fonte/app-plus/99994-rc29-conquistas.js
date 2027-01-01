// ============================================================================================
// RC 29 · Etapa D — conquistas: catálogo revisado e reconstrução segura pelo histórico.
// A RC 22 reduziu 101 → 30 e APAGOU da conta as removidas e as datas (parte 996, em todo salvamento).
// Aqui voltam 20 que tinham significado (secretas de treino, especiais de calistenia e dupla, marcos longos),
// sem voltar às 101: saem de vez as de abrir o app, peso corporal, sono, alimentação e os degraus repetidos.
//
// Reconstrução (uma vez por conta, marca state.rc29Conq):
//  1. cópia de segurança antes de qualquer gravação: state.rc29ConqBackup (conquistas, datas, medalhas) e uma
//     cópia no aparelho (mt_rc29_conq_backup_<conta>);
//  2. EVIDÊNCIA = as mesmas regras do app: checkTrophies (com mtChecaConquistas63) roda com um coletor no
//     lugar do unlockTrophy — nada é gravado por ele, só se anota quais das que voltam já estão cumpridas;
//     mais "Nova distância", que no app só era dada no momento da corrida (recalculada pelo histórico);
//  3. DATA = o registro que cumpriu o critério (horário, dia, distância acumulada…). Quando o histórico não
//     guarda mais o momento (limpeza de 90 dias, critério de grupo), a data é a da recuperação e fica marcada
//     como aproximada (state.trophyReconst[id].aprox) — nunca uma data inventada;
//  4. só ACRESCENTA: nenhuma conquista existente sai, nenhuma data existente muda, medalhas não são tocadas,
//     revogadas (state.conqRevogadas) continuam fora, e sem a fila de comemorações (um aviso só).
// Até a reconstrução rodar na conta, as que voltam não são dadas pelo caminho normal (senão sairiam com a
// data de hoje e uma comemoração por conquista). Depois, voltam a ser ganhas normalmente.
// ============================================================================================
const RC29_CONQ_NUCLEO = [
  { secret:true, id:'monday',        emoji:'😤', name:'Segunda Não Assusta', desc:'Treinou em 4 segundas-feiras',                              cat:'geral' },
  { secret:true, id:'early_bird',    emoji:'🐓', name:'Antes do Galo',       desc:'Treinou antes das 6h da manhã',                             cat:'geral' },
  { secret:true, id:'night_owl',     emoji:'🦉', name:'Coruja Fitness',      desc:'Treinou depois das 22h',                                    cat:'geral' },
  { secret:true, id:'humble',        emoji:'🧘', name:'Sabedoria',           desc:'Adaptou o treino por dor em vez de forçar',                  cat:'geral' },
  { secret:true, id:'marathon_time', emoji:'🐢', name:'Sem Pressa',          desc:'Registrou um treino/atividade de mais de 2 horas',          cat:'geral' },
  { secret:true, id:'newyear',       emoji:'🎆', name:'Ano Novo, Corpo Novo',desc:'Registrou um treino em 1º de janeiro',                       cat:'geral' },
  { secret:true, id:'double',        emoji:'⚡', name:'Dose Dupla',          desc:'Musculação e corrida no mesmo dia',                          cat:'geral' },
  { secret:true, id:'friday13',      emoji:'🍀', name:'Azar é Não Treinar',  desc:'Treinou numa sexta-feira 13',                                cat:'geral' },
  { secret:true, id:'christmas',     emoji:'🎄', name:'Espírito Natalino',   desc:'Treinou no dia de Natal (25/12)',                            cat:'geral' },
  { secret:true, id:'versatile',     emoji:'🤹', name:'Faz-Tudo',            desc:'Registrou 3 modalidades diferentes (musculação, corrida, caminhada ou bike)', cat:'geral' },
  { id:'run_pr_distance', emoji:'📈', name:'Nova distância',    desc:'Bateu recorde de distância',  cat:'run',  nv:'rara' },
  { id:'run_km_500',      emoji:'🚀', name:'500 km acumulados', desc:'Meio milhar de km correndo',  cat:'run',  nv:'especial' },
  { id:'bike_km_500',     emoji:'🌍', name:'500 km pedalados',  desc:'Distância total 500 km',      cat:'bike', nv:'especial' }
];
const RC29_CONQ_63 = ['cali_prancha', 'cali_skill', 'cali_mestre', 'hib_4sem', 'dupla_5', 'dupla_20', 'sec_dupla4sem'];
const RC29_CONQ_JUN = { id:'jun_4sem', emoji:'🤝', name:'Quatro Semanas Juntos', desc:'4 semanas seguidas em que todos do desafio bateram a meta', cat:'dupla', nv:'rara' };
const RC29_VOLTAM = RC29_CONQ_NUCLEO.map(t=>t.id).concat(RC29_CONQ_63, [RC29_CONQ_JUN.id]);
const RC29_VOLTAM_SET = new Set(RC29_VOLTAM);

// ---------- catálogo ----------
try{
  const ids = new Set(TROPHIES.map(t=>t.id));
  RC29_CONQ_NUCLEO.forEach(t=>{ if(!ids.has(t.id)) TROPHIES.push(Object.assign({}, t)); });
  if(typeof MT_TROFEUS_63 !== 'undefined') MT_TROFEUS_63.filter(t=>RC29_CONQ_63.includes(t.id)).forEach(t=>{ if(!ids.has(t.id)) TROPHIES.push(Object.assign({}, t)); });
  if(!ids.has(RC29_CONQ_JUN.id)) TROPHIES.push(Object.assign({}, RC29_CONQ_JUN));
  // marcos de longo prazo deixam de ser "secretos" (eram metas conhecidas, não descobertas)
  const marco = (id, nv)=>{ const t = TROPHIES.find(x=>x.id === id); if(t){ delete t.secret; t.nv = nv; } };
  marco('century', 'especial'); marco('consistent', 'rara');
  // a limpeza da RC 22 não apaga mais as que voltam (nem no salvamento, nem no unlock)
  for(let i = MT_CONQ_SAIRAM.length - 1; i >= 0; i--) if(RC29_VOLTAM_SET.has(MT_CONQ_SAIRAM[i])) MT_CONQ_SAIRAM.splice(i, 1);
  RC29_VOLTAM.forEach(id=>{ if(!MT_CONQ_FICAM.includes(id)) MT_CONQ_FICAM.push(id); });
}catch(e){ console.log('conquistas (rc29 catálogo):', e); }

// ---------- trava até a reconstrução ----------
(function(){
  const _u = window.unlockTrophy; if(typeof _u !== 'function') return;
  window.unlockTrophy = function(id){
    if(RC29_VOLTAM_SET.has(id) && !(state && state.rc29Conq) && !window.__rc29ConqSessao) return false;
    return _u.apply(this, arguments);
  };
})();

// ---------- datas pelo histórico ----------
function _rc29Hist(){ try{ return mtHist(); }catch(e){ return []; } }
function rc29ConqData(id){
  const H = _rc29Hist(); const L = H.filter(x=>x._t === 'musculacao'), R = H.filter(x=>x._t === 'corrida');
  const pri = f=>{ const x = H.find(f); return x ? x.at : null; };
  const d = t=>new Date(t);
  switch(id){
    case 'early_bird': return pri(x=>{ const h = d(x.at).getHours(); return h >= 4 && h < 6; });
    case 'night_owl': return pri(x=>d(x.at).getHours() >= 22);
    case 'marathon_time': return pri(x=>x.duration >= 120);
    case 'newyear': return pri(x=>d(x.at).getMonth() === 0 && d(x.at).getDate() === 1);
    case 'friday13': return pri(x=>d(x.at).getDay() === 5 && d(x.at).getDate() === 13);
    case 'christmas': return pri(x=>d(x.at).getDate() === 25 && d(x.at).getMonth() === 11);
    case 'humble': return pri(x=>x.adaptedWith && /dor/i.test(x.adaptedWith));
    case 'monday': { const vistos = new Set(); for(const x of H){ if(d(x.at).getDay() !== 1) continue; vistos.add(mtDia0(x.at)); if(vistos.size >= 4) return x.at; } return null; }
    case 'double': { const dl = new Set(L.map(x=>mtDia0(x.at))); const dr = new Set(R.map(x=>mtDia0(x.at))); const x = H.find(x=>dl.has(mtDia0(x.at)) && dr.has(mtDia0(x.at)) && H.some(y=>y !== x && mtDia0(y.at) === mtDia0(x.at) && y._t !== x._t && y.at <= x.at)); return x ? x.at : null; }
    case 'versatile': { const prim = {}; H.forEach(x=>{ if(['musculacao','corrida','caminhada','bike'].includes(x._t) && !(x._t in prim)) prim[x._t] = x.at; }); const v = Object.values(prim).sort((a,b)=>a-b); return v.length >= 3 ? v[2] : null; }
    case 'run_pr_distance': { let max = null; for(const x of R){ const km = +x.distance || 0; if(max != null && km > max + 0.001) return x.at; if(max == null || km > max) max = km; } return null; }
    case 'run_km_500': { let s = 0; for(const x of R){ s += +x.distance || 0; if(s >= 500) return x.at; } return null; }
    case 'bike_km_500': { let s = 0; for(const x of H.filter(x=>x._t === 'bike')){ s += +x.distance || 0; if(s >= 500) return x.at; } return null; }
    case 'cali_prancha': case 'cali_skill': case 'cali_mestre': {
      try{
        const ok = r=>{ const e = CALI_EX[r.id]; if(!e) return false;
          if(id === 'cali_prancha') return e.unit === 't' && /core|prancha/i.test((e.grupo||'') + (e.cadeia||'')) && r.sets.some(s=>(+s.reps||0) >= 60);
          if(id === 'cali_skill') return !!e.skill; return e.nivel >= 4; };
        const C = _mtCaliRegistros().filter(ok).sort((a,b)=>a.date - b.date); return C.length ? C[0].date : null;
      }catch(e){ return null; }
    }
  }
  return null;   // critério de grupo ou de semanas: sem momento exato guardado
}
// evidência: as próprias regras do app, com um coletor no lugar do unlockTrophy (nada é gravado)
let _rc29Coletando = false;
function rc29ConqEvidencias(){
  const achou = new Set(); _rc29Coletando = true;
  // coleta SEM efeitos: nada é gravado, nenhum desafio do mês é avaliado, nenhuma fila ou aviso é criado
  const neutros = ['unlockTrophy', 'checkMonthly', 'queueAward', 'saveData', 'toast'];
  const orig = {}; neutros.forEach(k=>{ orig[k] = window[k]; });
  const fila = JSON.stringify({ p: state.conqPend || null, s: state.stats || null });
  window.unlockTrophy = function(id){ if(RC29_VOLTAM_SET.has(id) && !(window.mt3661Regra && mt3661Regra.tem(id) && !mt3661Regra.ok(id))) achou.add(id); return false; };
  ['checkMonthly', 'queueAward', 'saveData', 'toast'].forEach(k=>{ if(typeof orig[k] === 'function') window[k] = function(){}; });
  try{ checkTrophies(); }catch(e){ console.log('conquistas (coleta):', e); }
  try{ if(typeof window.__conqChecadores !== 'undefined') window.__conqChecadores.forEach(f=>{ try{ f(); }catch(e){} }); }catch(e){}
  finally{
    neutros.forEach(k=>{ window[k] = orig[k]; }); _rc29Coletando = false;
    try{ const v = JSON.parse(fila); if(v.p === null) delete state.conqPend; else state.conqPend = v.p; }catch(e){}
  }
  if(rc29ConqData('run_pr_distance')) achou.add('run_pr_distance');   // no app era dada só no momento da corrida
  return achou;
}
// prévia sem gravar nada (painel do administrador, testes)
function rc29ConqPrevia(){
  const tem = new Set(state.trophies || []), rev = state.conqRevogadas || {};
  return [...rc29ConqEvidencias()].filter(id=>!tem.has(id) && !rev[id]).map(id=>{ const t = rc29ConqData(id); const def = TROPHIES.find(x=>x.id === id) || {}; return { id, nome:def.name, data:t, aprox:!t }; });
}
let _rc29Reconstruindo = false;
function rc29ConqReconstroi(){
  try{
    if(!state || !state.user || state.rc29Conq) return null;
    if(!Array.isArray(state.trophies)) state.trophies = [];
    const temDados = (state.stats && ((state.stats.liftTotal||0) + (state.stats.runTotal||0) + (state.stats.walkTotal||0) + (state.stats.bikeTotal||0)) > 0) || _rc29Hist().length > 0;
    // conta sem nenhum registro (nova, ou a nuvem ainda não respondeu): nada a reconstruir agora. Libera ganhar
    // normalmente nesta sessão e tenta de novo quando houver registros — sem marcar a conta como reconstruída.
    if(!temDados){ window.__rc29ConqSessao = true; return []; }
    if(_rc29Reconstruindo) return null;
    _rc29Reconstruindo = true;
    let previa = [];
    try{ previa = rc29ConqPrevia(); } finally{ _rc29Reconstruindo = false; }
    // 1. cópia de segurança antes de gravar
    const copia = { em:Date.now(), trophies:state.trophies.slice(), trophyDates:Object.assign({}, state.trophyDates || {}), medals:JSON.parse(JSON.stringify(state.medals || [])) };
    if(!state.rc29ConqBackup) state.rc29ConqBackup = copia;
    try{ localStorage.setItem('mt_rc29_conq_backup_' + (typeof uidDados === 'function' ? uidDados() : 'local'), JSON.stringify(copia)); }catch(e){}
    // 2. só acrescenta
    const agora = Date.now(); state.trophyDates = state.trophyDates || {}; state.trophyReconst = state.trophyReconst || {};
    const voltaram = [];
    previa.forEach(p=>{
      if(state.trophies.includes(p.id)) return;
      state.trophies.push(p.id);
      if(!state.trophyDates[p.id]) state.trophyDates[p.id] = p.data || agora;
      state.trophyReconst[p.id] = { em:agora, aprox:!p.data };
      voltaram.push(p.id);
    });
    state.rc29Conq = { v:1, em:agora, voltaram };
    try{ saveData(); }catch(e){}
    if(voltaram.length) setTimeout(()=>{ try{ toast(`${voltaram.length === 1 ? '1 conquista recuperada' : voltaram.length + ' conquistas recuperadas'} pelo seu histórico. Veja em Desafios › Conquistas.`, 5000); }catch(e){} }, 3500);
    return voltaram;
  }catch(e){ console.log('conquistas (reconstrução):', e); return null; }
}
// roda depois que a conta carregou (os dados da nuvem chegam no bootAfterAuth) e, de novo, antes de qualquer
// conferência de conquistas enquanto a conta ainda não foi reconstruída (cobre a nuvem que responde tarde)
mtGancho('bootAfterAuth', { depois(){ setTimeout(()=>{ try{ rc29ConqReconstroi(); }catch(e){} }, 2500); } });
mtGancho('checkTrophies', { antes(){ try{ if(!_rc29Reconstruindo && !_rc29Coletando && state && state.user && !state.rc29Conq) rc29ConqReconstroi(); }catch(e){} } });

// nota na tela de conquistas
mtGancho('openTrophies', { depois(){
  try{
    const R = state.rc29Conq; if(!R || !R.voltaram || !R.voltaram.length) return;
    const mi = $('modal-inner'); if(!mi || mi.querySelector('.rc29-conq-nota')) return;
    const aprox = R.voltaram.filter(id=>(state.trophyReconst || {})[id] && state.trophyReconst[id].aprox).length;
    const h = mi.querySelector('h3, h2');
    const nota = `<p class="rc29-conq-nota">${R.voltaram.length === 1 ? '1 conquista voltou' : R.voltaram.length + ' conquistas voltaram'} em ${mtFmtData(R.em)}, reconstruída${R.voltaram.length === 1 ? '' : 's'} pelo seu histórico de treinos.${aprox ? ` ${R.voltaram.length === 1 ? 'Ela leva' : aprox === 1 ? 'Uma delas leva' : aprox + ' delas levam'} a data da recuperação, porque o histórico não guarda mais o dia exato.` : ''}</p>`;
    // depois da linha do título (que é uma linha flexível com o ✕), nunca dentro dela
    let ref = h; while(ref && ref.parentElement && ref.parentElement !== mi && getComputedStyle(ref.parentElement).display.includes('flex') && ref.parentElement.children.length <= 3) ref = ref.parentElement;
    if(ref && ref !== mi) ref.insertAdjacentHTML('afterend', nota); else mi.insertAdjacentHTML('afterbegin', nota);
  }catch(e){}
}});
(function(){ if(document.getElementById('rc29-conq-css')) return; const s = document.createElement('style'); s.id = 'rc29-conq-css';
s.textContent = `.rc29-conq-nota{margin:4px 0 12px;padding:10px 12px;border-radius:12px;background:var(--tint-primary);border:1px solid var(--line-primary);font-size:12px;line-height:1.5;color:var(--text-dim)}`;
document.head.appendChild(s); })();

Object.assign(window, { RC29_VOLTAM, rc29ConqPrevia, rc29ConqReconstroi, rc29ConqData, rc29ConqEvidencias });
