// =====================================================================
// RC 36.32 — RECOMEÇO DAS CONQUISTAS ("marco zero"). Teste: testes/ia/rc3632_recomeco.py
// Zera conquistas, medalhas, XP e desafios de uma conta SEM apagar treino, carga, peso ou plano.
//  • O app calcula conquistas e XP a partir dos treinos; por isso só apagar não adianta (quase tudo volta). O recomeço grava
//    uma data na conta (state.marcoZero.at) e, dali em diante, só o que for registrado depois dela conta.
//  • Os cálculos rodam sobre uma VISTA temporária do histórico. O histórico de verdade não é tocado: enquanto a vista está de
//    pé nada é salvo (o salvamento espera), e mesmo uma cópia do estado feita nessa hora sai com o histórico inteiro.
//  • Quem pede é o administrador principal, na ficha da pessoa. O pedido vai em usuariosAutorizados/{e-mail}.recomeco, que a
//    própria conta já lê ao entrar: nenhuma leitura nova e nenhuma regra nova. A conta se zera sozinha ao abrir.
//  • Tudo o que sai fica guardado em state.recomecoCopia, e o administrador pode desfazer.
//  • A conquista especial (state.specialTrophy e config/specialAward) não é lida nem alterada aqui.
// =====================================================================
(function(){
  if(typeof window === 'undefined' || typeof state === 'undefined') return;
  const CAMPOS = ['trophies','trophyDates','trophyReconst','trophyExp','conqPend','conqVistas','conqRevogadas','medals','monthly','rc357Constancia','desafiosEncerrados','eventos','eventosRecusados','eventosApagados'];
  const VAZIO = { trophies:[], trophyDates:{}, medals:[], conqPend:[], conqVistas:[], desafiosEncerrados:[], eventos:{} };
  const marco = () => { try{ const z = state && state.marcoZero && +state.marcoZero.at; return z > 0 && z <= Date.now() + 60000 ? z : 0; }catch(e){ return 0; } };
  const mesDe = t => { const d = new Date(t); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0'); };
  const cru = v => JSON.parse(JSON.stringify(v === undefined ? null : v));
  window.mtMarcoZero = marco;

  // ---------- a vista: só o que veio depois do recomeço ----------
  let dentro = false;
  function filtra(L, z, campo){ const F = L.filter(x => x && +x[campo] >= z); Object.defineProperty(F, 'toJSON', { value: () => L }); return F; }
  function vista(f, eu, args){
    const z = marco(); if(!z || dentro || !state.modules) return f.apply(eu, args);
    const volta = [], S = state, salva0 = window.saveData; let quer = false;
    dentro = true;
    try{
      ['lift','run'].forEach(m => { const M = S.modules[m]; if(!M || !Array.isArray(M.history)) return; const L = M.history, F = filtra(L, z, 'at'), n = F.length; M.history = F;
        volta.push(() => { if(M.history === F) M.history = L; if(F.length > n) F.slice(n).forEach(x => { if(!L.includes(x)) L.push(x); }); }); });
      const P = S.progress; if(P && typeof P === 'object'){ const V = {}; Object.keys(P).forEach(k => { if(!Array.isArray(P[k])){ V[k] = P[k]; return; } const F = filtra(P[k], z, 'date'); if(F.length) V[k] = F; });
        Object.defineProperty(V, 'toJSON', { value: () => P }); S.progress = V; volta.push(() => { if(S.progress === V) S.progress = P; }); }
      const T = S.stats, base = (S.marcoZero && S.marcoZero.stats) || {}; if(T && typeof T === 'object'){ const V = Object.assign({}, T); Object.keys(base).forEach(k => { if(typeof V[k] === 'number') V[k] = Math.max(0, V[k] - base[k]); }); const ini = Object.assign({}, V);
        Object.defineProperty(V, 'toJSON', { value: () => T }); S.stats = V;
        // o que o cálculo somou nos contadores vale para os de verdade
        volta.push(() => { Object.keys(V).forEach(k => { if(V[k] === ini[k]) return; T[k] = typeof V[k] === 'number' && typeof ini[k] === 'number' && typeof T[k] === 'number' ? T[k] + V[k] - ini[k] : V[k]; }); if(S.stats === V) S.stats = T; }); }
      if(typeof salva0 === 'function'){ const espera = function(){ quer = true; }; window.saveData = espera; volta.push(() => { if(window.saveData === espera) window.saveData = salva0; }); }
      return f.apply(eu, args);
    } finally { volta.reverse().forEach(v => { try{ v(); }catch(e){ console.log('recomeço (volta):', e); } }); dentro = false; if(quer && typeof salva0 === 'function') window.saveData(); }
  }
  window.mtVistaRecomeco = f => vista(f, null, []);

  // ---------- zerar, conferir e desfazer ----------
  function contadores(z){ // contadores de vida inteira no momento do recomeço, sem o que já foi treinado depois dele
    const T = Object.assign({}, state.stats || {}), B = {}, tira = (k, v) => { if(typeof T[k] === 'number') T[k] = Math.max(0, T[k] - v); };
    (((state.modules || {}).lift || {}).history || []).forEach(x => { if(x && +x.at >= z) tira('liftTotal', 1); });
    (((state.modules || {}).run || {}).history || []).forEach(x => { if(!x || !(+x.at >= z)) return; const k = { caminhada:'walk', bike:'bike' }[x.activity] || (!x.activity || x.activity === 'corrida' ? 'run' : ''); if(k){ tira(k + 'Total', 1); tira(k + 'KmTotal', +x.distance || 0); } });
    Object.keys(T).forEach(k => { if(typeof T[k] === 'number' && T[k] > 0) B[k] = T[k]; }); return B;
  }
  // recordes de carga: a conta guarda o total de cada exercício; o recomeço desconta os que já existiam
  const prTotal0 = typeof window.mtPrTotal === 'function' ? window.mtPrTotal : null;
  function prAte(z){ if(!prTotal0) return 0; let n = 0; try{ if(typeof mtPrRecalcularTudo === 'function') mtPrRecalcularTudo(); n = +prTotal0() || 0; Object.values(state.prs || {}).forEach(r => { if(r && +r.at >= z) n--; }); }catch(e){} return Math.max(0, n); }
  if(prTotal0) window.mtPrTotal = function(){ const n = +prTotal0.apply(this, arguments) || 0; return marco() ? Math.max(0, n - (+state.marcoZero.pr || 0)) : n; };
  function zera(z){
    const antes = state.marcoZero ? null : {}; if(antes) CAMPOS.forEach(k => { if(state[k] !== undefined) antes[k] = cru(state[k]); });
    if(antes) state.recomecoCopia = { em:Date.now(), dados:antes };          // só a primeira vez: não troca a cópia boa por uma vazia
    state.marcoZero = { at:z, stats:contadores(z), pr:prAte(z) };
    const velhos = Object.keys(state.eventos || {});
    CAMPOS.forEach(k => { if(VAZIO[k]) state[k] = cru(VAZIO[k]); else delete state[k]; });
    try{ if(typeof awardQueue !== 'undefined' && Array.isArray(awardQueue)) awardQueue.length = 0; }catch(e){}
    try{ if(fbUser) velhos.forEach(k => db.collection('desafiosTematicos').doc(k).collection('participantes').doc(uidDados()).delete().catch(() => {})); }catch(e){}
    depois();
  }
  function desfaz(){
    const c = state.recomecoCopia && state.recomecoCopia.dados; if(!state.marcoZero || !c) return false;
    const agora = {}; CAMPOS.forEach(k => { agora[k] = state[k]; });
    CAMPOS.forEach(k => { if(c[k] !== undefined) state[k] = cru(c[k]); });
    const L = state.trophies = state.trophies || [], D = state.trophyDates = state.trophyDates || {};   // o que foi ganho depois do recomeço continua
    (agora.trophies || []).forEach(id => { if(!L.includes(id)) L.push(id); if((agora.trophyDates || {})[id] && !D[id]) D[id] = agora.trophyDates[id]; });
    (agora.medals || []).forEach(m => { if(m && !(state.medals = state.medals || []).some(x => x.id === m.id && x.month === m.month)) state.medals.push(m); });
    if(agora.monthly && (!state.monthly || state.monthly.key !== agora.monthly.key)) state.monthly = agora.monthly;
    delete state.marcoZero; delete state.recomecoCopia; depois(); return true;
  }
  // cópia antiga da conta (aparelho que ficou dias sem abrir): tira o que é de antes do recomeço
  function confere(){
    const z = marco(); if(!z) return 0; let n = 0; const D = state.trophyDates || {}, mz = mesDe(z);
    if(Array.isArray(state.trophies)){ const F = state.trophies.filter(id => +D[id] >= z); n += state.trophies.length - F.length; if(F.length !== state.trophies.length){ state.trophies = F; Object.keys(D).forEach(id => { if(!(+D[id] >= z)) delete D[id]; }); } }
    if(Array.isArray(state.medals)){ const F = state.medals.filter(m => m && (+m.at ? +m.at >= z : String(m.month || '') > mz)); n += state.medals.length - F.length; if(F.length !== state.medals.length) state.medals = F; }
    if(Array.isArray(state.conqPend)){ const F = state.conqPend.filter(p => p && +p.at >= z); n += state.conqPend.length - F.length; if(F.length !== state.conqPend.length) state.conqPend = F; }
    if(Array.isArray(state.desafiosEncerrados)){ const F = state.desafiosEncerrados.filter(d => d && String(d.key) >= mz); n += state.desafiosEncerrados.length - F.length; if(F.length !== state.desafiosEncerrados.length) state.desafiosEncerrados = F; }
    const E = state.eventos || {}; Object.keys(E).forEach(k => { const r = E[k]; if(r && !(+(r.concluidoEm || r.entrouEm) >= z)){ delete E[k]; n++; } });
    const C = state.rc357Constancia; if(C && typeof C === 'object') Object.keys(C).forEach(k => { if(/^\d{4}-\d{2}$/.test(k) && k < mz){ delete C[k]; n++; } });
    const M = state.monthly; if(M && Array.isArray(M.done)){ const A = M.doneAt || {}, F = M.done.filter(id => !A[id] || +A[id] >= z); if(F.length !== M.done.length){ n += M.done.length - F.length; M.done = F; } }
    return n;
  }
  function depois(){
    try{ if(typeof saveData === 'function') saveData(); }catch(e){}
    try{ vista(() => { ensureMonthly(); checkTrophies(); }, null, []); }catch(e){}
    try{ if(typeof cqIndicadores === 'function') cqIndicadores(); }catch(e){}
    try{ const t = state.ui && state.ui.tab; if(t === 'home') renderHome(); else if(t === 'challenges') renderChallenges(); else if(t === 'profile') renderProfile(); }catch(e){}
  }
  // o pedido do administrador chega junto com o acesso da conta
  function atende(){
    try{
      if(!state || !state.modules || !state.user) return; const a = (typeof myAccess !== 'undefined' && myAccess) || {}, z = +a.recomeco || 0, d = +a.recomecoDesfeito || 0, tem = +((state.marcoZero || {}).at) || 0;
      if(z && z > d && z > tem && z <= Date.now() + 60000) zera(z); else if(tem && d > tem) desfaz(); else if(confere()) saveData();
    }catch(e){ console.log('recomeço:', e); }
  }
  window.mtRecomecoAtende = atende; window.mtRecomecoAqui = z => zera(z || Date.now()); window.mtRecomecoDesfaz = desfaz; window.mtRecomecoConfere = confere;
  mtGancho('bootAfterAuth', { depois(){ [600, 2600, 9000].forEach(t => setTimeout(atende, t)); } });
  mtGancho('checkTrophies', { antes(){ confere(); } });

  // ---------- semanas do "desafio juntos": as de antes do recomeço não contam ----------
  if(typeof window.djSemanas === 'function'){ const _dj = window.djSemanas; window.djSemanas = function(){ const R = _dj.apply(this, arguments), z = marco(); if(!z || !R) return R; const J = (R.juntas || []).filter(w => w >= z - 6 * 86400000 && w + 7 * 86400000 > z); let s = 0, b = 0, p = null; J.forEach(w => { s = p != null && Math.round((w - p) / 86400000) === 7 ? s + 1 : 1; b = Math.max(b, s); p = w; }); return Object.assign({}, R, { juntas:J, seguidas:b }); }; }

  // ---------- quem calcula ou mostra conquista, XP, medalha e desafio ----------
  ['checkTrophies','recomputeAchievements','checkMonthly','ensureMonthly','checkEventos','mtRevisaConquistas','mtEvolucao','unlockTrophy','trophyProgress','rc29ConqReconstroi','rc29ConqPrevia','desafiosDoMes','desafioPorId',
   'mt357eReconstruir','mt357eProxima','mt357eProximas','mt357eConstancia','progressoEvento','missoesDoEvento','cqAutoParticipa','participaEvento','cqFotoDoMes','cqResumoMes','cqIndicadores','cqGrade','cqStatus','cqCartaoInicio','cqVerItem',
   'openMedals','openTrophyDetail','renderChallenges','openHistoricoEventos','openMedalhas','openEvolucao'].forEach(n => {
    const f = window[n]; if(typeof f !== 'function') return; window[n] = function(){ return dentro || !marco() ? f.apply(this, arguments) : vista(f, this, arguments); }; });

  // ---------- Admin: na ficha da pessoa ----------
  const nomeDe = e => { try{ const u = usuariosCache[e], a = allowCache[e] || {}; return (u && u.nome) || a.name || e; }catch(x){ return e; } };
  window.mtRecomecoPede = function(email){
    if(!mtPrincipal()){ toast('Somente o administrador principal.'); return; }
    const minha = email === String((state.user || {}).email || '').toLowerCase(), nome = nomeDe(email), so = minha ? { t:(state.trophies || []).length, m:(state.medals || []).length, n:(() => { try{ return mtEvolucao().nivel; }catch(e){ return 0; } })() } : null;
    $('modal-inner').innerHTML = `<h3>Recomeçar conquistas</h3><p class="mt-muted" style="margin:0 0 12px">${mtEsc(nome)}</p>
      <div class="tf-lista"><div><b>O que zera</b><ul><li>Conquistas${so ? ` (${so.t})` : ''}, medalhas${so ? ` (${so.m})` : ''} e avisos de conquista</li><li>XP e nível${so ? ` (hoje no nível ${so.n})` : ''}: voltam ao começo</li><li>Desafio do mês, metas do mês e histórico de desafios</li></ul></div>
      <div><b>O que fica</b><ul><li>Todos os treinos, cargas, corridas, peso, fotos e planos</li><li>A conquista especial, na conta e no Admin</li><li>Publicações e seguidores da Comunidade</li></ul></div>
      <div><b>Daqui para a frente</b><span>Só o que for registrado a partir de agora conta para conquistas e XP. ${minha ? 'Vale na hora.' : 'A pessoa recebe na próxima vez que abrir o app com internet.'} O que sai fica guardado na conta, e dá para desfazer nesta tela.</span></div></div>
      <button type="button" class="btn btn-primary btn-block" style="margin-top:12px" id="rcm-ok">Recomeçar as conquistas</button><button type="button" class="btn btn-ghost btn-block" style="margin-top:8px" onclick="closeModal()">Cancelar</button>`;
    $('modal-back').classList.add('on'); $('rcm-ok').onclick = () => grava(email, minha, true);
  };
  async function grava(email, minha, sim){
    const b = $('rcm-ok'); if(b) b.disabled = true; const t = Date.now();
    try{
      if(minha){ if(sim) zera(t); else desfaz(); }
      else { const p = sim ? { recomeco:t } : { recomecoDesfeito:t }; await _mtPrazo(db.collection('usuariosAutorizados').doc(email).set(p, { merge:true }), 9000); if(allowCache[email]) Object.assign(allowCache[email], p); }
      closeModal(); toast(sim ? 'Recomeço pedido. Os treinos continuam no histórico.' : 'Recomeço desfeito.'); try{ if(typeof openStudent === 'function' && !minha) openStudent(email); else if(minha) goAdmin(); }catch(e){}
    }catch(e){ if(b) b.disabled = false; toast('Não deu certo. Confira a internet e tente de novo.'); }
  }
  window.mtRecomecoVolta = function(email){ if(!mtPrincipal()) return; const minha = email === String((state.user || {}).email || '').toLowerCase(); appConfirm('As conquistas, medalhas e desafios de antes voltam, junto com o que foi ganho depois.', () => grava(email, minha, false), { title:'Desfazer o recomeço?', okLabel:'Desfazer' }); };
  mtGancho('openStudent', { depois(email){
    const box = $('stud-content'); if(!box || !mtPrincipal() || $('rcm-bloco')) return; const e = String(email).toLowerCase(), minha = e === String((state.user || {}).email || '').toLowerCase(), a = allowCache[email] || {};
    const ja = minha ? marco() : (+a.recomeco || 0) > (+a.recomecoDesfeito || 0) ? +a.recomeco : 0, d = document.createElement('div'); d.id = 'rcm-bloco';
    d.innerHTML = `<div class="section-lbl">Conquistas</div><div class="card" style="font-size:13px;line-height:1.55">${ja ? `Recomeço em ${new Date(ja).toLocaleDateString('pt-BR')}. Só conta o que veio depois.` : 'Zera conquistas, medalhas, XP e desafios desta conta. Os treinos ficam.'}</div><button type="button" class="btn btn-ghost btn-block" style="margin-top:8px">${ja ? 'Desfazer o recomeço' : 'Recomeçar conquistas'}</button>`;
    d.querySelector('button').onclick = () => ja ? mtRecomecoVolta(e) : mtRecomecoPede(e); box.appendChild(d);
  } });
})();
