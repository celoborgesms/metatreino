// =====================================================================
// 2027.2.4 — CORREÇÕES DO PENTE FINO (01/01/2027)
// 1. O mesmo exercício com dois nomes no mesmo treino ("Flexão Diamante" e "Flexão Fechada (diamante)"): a regra existia, mas uma
//    camada posterior (rodízio da semana) trazia o repetido de volta. Agora é a última conferência, para qualquer caminho.
// 2. Exercício com o peso do corpo não recebe prescrição de carga máxima (4-6, 6-8): sem peso para somar, a faixa é 8-12.
// 3. Corrida abria no dia errado quando o último treino aberto era de musculação.
// 4. Plano de corrida que ainda não começou não diz "Ficou treino para trás".
// 5. Exercício improvisado (garrafa, mochila, toalha) diz "Objetos de casa", não "Peso do corpo".
// =====================================================================
(function(){
  if(typeof window === 'undefined' || typeof mtGancho !== 'function') return;
  const $i = id => document.getElementById(id);
  const item = nome => { for(const c of EX_BANK) for(const x of c.items) if(x.name === nome) return x; return null; };

  // ---------- 1 e 2 ----------
  function semRepetir(w, setup){
    const L = w.exercises || [], fixos = new Set(L.filter(e => e && e.troca).map(e => e.id)), c = {};
    const rep = L.some(e => treinoChaves(e.name).some(k => k.igual && (c[k.k] = (c[k.k] || 0) + 1) > k.max)); if(!rep) return null;
    const n = treinoSemRepeticao(L, setup || {}, fixos), ids = x => x.map(e => e.id).join(); if(ids(n) === ids(L)) return null;
    w.exercises = n; return { sai: L.filter(e => !n.some(x => x.id === e.id)).map(e => e.name), entra: n.filter(e => !L.some(x => x.id === e.id)).map(e => e.name) };
  }
  function faixaDoCorpo(w){
    (w.exercises || []).forEach(e => { if(e.unit === 'tempo' || e.cali) return; const x = item(e.name); if(!x || !(x.equip || []).includes('casa') || /barra fixa|chin-?up|mergulho/i.test(x.name)) return;
      const hi = +String(e.reps).split('-').pop().replace(/\D.*/, ''); if(!hi || hi > 8) return; if(x.improv){ e.reps = '10-15'; e.rest = '60-75s'; } else { e.reps = '8-12'; e.rest = '90s'; } });
  }
  const gera = window.generatePlan;
  if(typeof gera === 'function') window.generatePlan = function(m, setup){
    const p = gera.apply(this, arguments);
    try{ if(m === 'lift' && p && setup && setup.modalidade !== 'calistenia') (p.workouts || []).forEach(w => { if(!w || w.cali) return; semRepetir(w, setup); faixaDoCorpo(w); }); }catch(e){ console.log('conferência do treino:', e); }
    return p;
  };
  // plano já salvo: troca só o repetido, nunca num treino com série registrada hoje nem na ficha montada pela pessoa
  function confere(){
    try{
      const L = (state.modules || {}).lift; if(!L || !L.plan || !L.setup || L.setup.modalidade === 'calistenia' || (typeof mtFichaAtiva === 'function' && mtFichaAtiva())) return;
      const hj = new Date().setHours(0, 0, 0, 0), T = [];
      (L.plan.workouts || []).forEach(w => { if(!w || w.cali || (w.exercises || []).some(e => ((state.progress || {})[e.id] || []).some(r => r && new Date(r.date).setHours(0, 0, 0, 0) === hj))) return; const r = semRepetir(w, L.setup); if(r) T.push(r); });
      if(!T.length) return; setTimeout(() => { try{ saveData(); toast(T[0].entra.length ? T[0].sai[0] + ' repetia outro exercício do treino. No lugar entrou ' + T[0].entra[0] + '.' : T[0].sai[0] + ' era repetido no treino e saiu.'); }catch(e){} }, 0);
    }catch(e){ console.log('treino repetido:', e); }
  }
  ['renderHome', 'renderSessions'].forEach(f => mtGancho(f, { antes: confere }));

  // ---------- 3 ----------
  const sel = window.currentSelectedWorkout;
  if(typeof sel === 'function') window.currentSelectedWorkout = function(m){
    try{ const s = state.ui && state.ui.selectedSession; if(s != null && m && m.plan && !(m.plan.workouts || []).some(w => String(w.k) === String(s) || String(w.dayIdx) === String(s))) state.ui.selectedSession = null; }catch(e){}
    return sel.apply(this, arguments);
  };

  // ---------- 4 ----------
  const rj = window.rjSemana;
  if(typeof rj === 'function') window.rjSemana = function(){
    const r = rj.apply(this, arguments);
    try{ const ini = new Date(planStartTs(state.modules.run)).setHours(0, 0, 0, 0), h = new Date(), seg = new Date(h.getFullYear(), h.getMonth(), h.getDate() - ((h.getDay() || 7) - 1)).getTime(); if(r && ini > seg && ini >= new Date().setHours(0, 0, 0, 0)) r.perdidos = 0; }catch(e){}
    return r;
  };
  const nomePlano = () => { try{
    if(state.active !== 'run' || !((state.modules.run || {}).history || []).some(h => (h.activity || 'corrida') === 'corrida')) return;
    const r = $i('scr-sessions'), W = document.createTreeWalker(r, NodeFilter.SHOW_TEXT); let n; while((n = W.nextNode())) if(/^\s*Seu primeiro treino é/.test(n.textContent)){ n.textContent = n.textContent.replace('Seu primeiro treino é', 'Este plano começa'); break; }
  }catch(e){} };
  mtGancho('renderSessions', { depois(){ nomePlano(); setTimeout(nomePlano, 0); } });

  // ---------- 5 ----------
  mtGancho('openExerciseSheet', { depois(nome){ try{
    const x = item(nome); if(!x || !x.improv) return;
    [...document.querySelectorAll('#modal-inner span,#modal-inner .chip')].filter(e => !e.children.length && e.textContent.trim() === 'Peso do corpo').slice(0, 1).forEach(e => { e.textContent = 'Objetos de casa'; });
  }catch(e){} } });

  // ---------- desafio do mês: em tela estreita a medalha cobria o título ----------
  const s = document.createElement('style'); s.id = 'rc3700-e'; s.textContent = `@media (max-width:420px){#scr-challenges .ev-hero .ev-kicker,#scr-challenges .ev-hero .ev-title{padding-right:112px}#scr-challenges .ev-hero .ev-title{overflow-wrap:anywhere}}`;
  document.head.appendChild(s);
})();
