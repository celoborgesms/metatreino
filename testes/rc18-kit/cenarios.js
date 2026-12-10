// RC 29.1 — alunos simulados para a auditoria do Meta Assistente e da progressão.
// mtCenario(nome) monta o aluno a partir do mtSemente e ajusta o histórico do caso. Devolve o exercício-alvo.
// mtSonda(exId) junta o que o app diria (dica do registro, situação, prontidão, motor, retomada, sugestão do card).
// mtPergunta(txt) passa o texto pelo mesmo caminho do campo do assistente e devolve a resposta (sem HTML).
(function(){
  const D = 864e5;
  const dia0 = t=>{ const d = new Date(t); d.setHours(0,0,0,0); return d.getTime(); };
  function alvoDeHoje(){
    const di = getDayIdx(); const w = (state.modules.lift.plan.workouts || []).find(x=>x.dayIdx === di) || state.modules.lift.plan.workouts[0];
    const ex = w.exercises.find(e=>exTipoRegistro(e.id) === 'carga' && !exCargaOpcional(e.id)) || w.exercises[0];
    return { w, ex };
  }
  // n sessões do exercício, espaçadas, com séries e esforço da sessão
  function sessoes(exId, lista){
    const L = state.modules.lift; state.progress[exId] = [];
    lista.forEach((s, i)=>{
      const at = dia0(s.at) + 18*3600e3;
      state.progress[exId].push({ date: at, sets: s.sets.map(([kg, r])=>({ peso:kg, reps:r })), sid:'cen' + i });
      const h = L.history.find(x=>dia0(x.at) === dia0(at));
      if(h){ h.rpe = s.rpe; if(!(h.exercisesDone||[]).some(e=>e.id === exId)) (h.exercisesDone = h.exercisesDone || []).push({ id:exId, name:'alvo', sets:s.sets.length }); }
      else L.history.push({ id:'X', name:'Treino', at, duration:55, module:'lift', rpe:s.rpe, parts:['Peito'], exercisesDone:[{ id:exId, name:'alvo', sets:s.sets.length }] });
    });
    L.history.sort((a,b)=>a.at - b.at);
  }
  const agora = ()=>Date.now();
  window.mtCenario = function(nome){
    mtSemente({ semanas:6 });
    state.relatosCansaco = []; if(state.user) state.user.pain = [];
    const { w, ex } = alvoDeHoje(); const R = repRangeFor(ex.id); const hi = R.hi, lo = R.lo;
    const semanas = k=>agora() - k*7*D;
    const out = { exId: ex.id, nome: ex.name, faixa: `${lo}-${hi}` };
    switch(nome){
      case 'evoluindo':     // cargas subindo, topo da faixa, esforço moderado
        sessoes(ex.id, [ { at:semanas(3), sets:[[40,hi],[40,hi],[40,hi-1]], rpe:7 }, { at:semanas(2), sets:[[42,hi-1],[42,hi-1],[42,hi-2]], rpe:7 },
                         { at:semanas(1)-2*D, sets:[[42,hi],[42,hi],[42,hi]], rpe:7 }, { at:semanas(0)-2*D, sets:[[42,hi],[42,hi],[42,hi]], rpe:6 } ]); break;
      case 'esforco_alto':  // topo da faixa, mas esforço 9-10 repetido
        sessoes(ex.id, [ { at:semanas(2), sets:[[50,hi],[50,hi],[50,hi]], rpe:9 }, { at:semanas(1), sets:[[50,hi],[50,hi],[50,hi]], rpe:10 },
                         { at:semanas(0)-2*D, sets:[[50,hi],[50,hi],[50,hi]], rpe:9 } ]);
        state.modules.lift.history.filter(x=>x.at > agora() - 6*D).forEach(x=>{ x.rpe = 9; }); break;
      case 'esforco_8':     // topo da faixa com esforço 8 em 3 sessões seguidas
        sessoes(ex.id, [ { at:semanas(2), sets:[[50,hi],[50,hi],[50,hi]], rpe:8 }, { at:semanas(1), sets:[[50,hi],[50,hi],[50,hi]], rpe:8 },
                         { at:semanas(0)-2*D, sets:[[50,hi],[50,hi],[50,hi]], rpe:8 } ]); break;
      case 'pernas_corrida': {   // pernas pesado ontem + corrida intervalada hoje
        const ontem = dia0(agora()) - D + 18*3600e3;
        state.modules.lift.history = state.modules.lift.history.filter(x=>dia0(x.at) !== dia0(ontem));
        state.modules.lift.history.push({ id:'B', name:'Treino B — Pernas', at:ontem, duration:60, module:'lift', rpe:8, parts:['Pernas','Glúteos'], exercisesDone:[] });
        state.modules.lift.history.sort((a,b)=>a.at - b.at);
        const di = getDayIdx(); const rw = state.modules.run.plan.workouts;
        let r = rw.find(x=>x.dayIdx === di); if(!r){ r = Object.assign({}, rw[0], { dayIdx:di }); rw.push(r); }
        r.name = 'Intervalado 6×400 m'; out.corridaHoje = r.name; break; }
      case 'parado_15':     // 15 dias sem treinar
        ['lift','run'].forEach(m=>{ state.modules[m].history = state.modules[m].history.filter(x=>x.at < agora() - 15*D); });
        Object.keys(state.progress).forEach(k=>{ state.progress[k] = state.progress[k].filter(p=>p.date < agora() - 15*D); }); break;
      case 'estagnado':     // 4 sessões em 3+ semanas, mesma carga, abaixo do topo
        sessoes(ex.id, [ { at:semanas(4), sets:[[60,lo],[60,lo],[60,lo-1]], rpe:8 }, { at:semanas(3), sets:[[60,lo],[60,lo],[60,lo-1]], rpe:8 },
                         { at:semanas(2), sets:[[60,lo],[60,lo-1],[60,lo-1]], rpe:8 }, { at:semanas(1), sets:[[60,lo],[60,lo-1],[60,lo-1]], rpe:8 } ]); break;
      case 'corrida_rapida': {   // volume de corrida dobrou na última semana
        const H = state.modules.run.history = state.modules.run.history.filter(x=>x.at < agora() - 7*D);
        [6, 5, 4, 3, 1].forEach(d=>H.push({ id:'R', name:'Corrida', at:dia0(agora() - d*D) + 7*3600e3, duration:60, distance:9, module:'run', activity:'corrida', rpe:7 }));
        H.sort((a,b)=>a.at - b.at); break; }
      case 'sem_evolucao':  // treina sempre, nada sobe (todos os exercícios parados)
        Object.keys(state.progress).forEach(k=>{ const L = state.progress[k]; if(!L.length) return; const s0 = L[0].sets; L.forEach(p=>{ p.sets = s0.map(s=>Object.assign({}, s)); }); }); break;
      case 'poucos':        // 1 treino só
        ['lift','run'].forEach(m=>{ state.modules[m].history = state.modules[m].history.slice(-1); });
        Object.keys(state.progress).forEach(k=>{ state.progress[k] = state.progress[k].slice(-1); });
        state.modules.run.history = []; break;
      case 'cansado':       // relatou cansaço + esforço alto
        sessoes(ex.id, [ { at:semanas(1), sets:[[42,hi],[42,hi],[42,hi]], rpe:7 }, { at:semanas(0)-2*D, sets:[[42,hi],[42,hi],[42,hi]], rpe:7 } ]);
        state.relatosCansaco = [{ at: agora() - 3600e3, txt:'estou muito cansado, não consegui completar' }]; break;
      case 'iniciante':     // 3 semanas, cargas leves subindo
        state.modules.lift.setup.level = 'iniciante';
        sessoes(ex.id, [ { at:semanas(2), sets:[[10,hi],[10,hi],[10,hi-2]], rpe:6 }, { at:semanas(1), sets:[[10,hi],[10,hi],[10,hi]], rpe:6 }, { at:semanas(0)-2*D, sets:[[10,hi],[10,hi],[10,hi]], rpe:5 } ]); break;
      case 'avancado':      // carga alta, ganhos pequenos
        state.modules.lift.setup.level = 'avancado';
        sessoes(ex.id, [ { at:semanas(3), sets:[[120,lo],[120,lo],[120,lo]], rpe:8 }, { at:semanas(2), sets:[[120,lo+1],[120,lo],[120,lo]], rpe:8 }, { at:semanas(1), sets:[[120,lo+1],[120,lo+1],[120,lo]], rpe:8 }, { at:semanas(0)-2*D, sets:[[120,lo+2],[120,lo+1],[120,lo+1]], rpe:8 } ]); break;
      case 'deload':        // como 'evoluindo', mas na semana leve (deload) do ciclo
        sessoes(ex.id, [ { at:semanas(3), sets:[[40,hi],[40,hi],[40,hi-1]], rpe:7 }, { at:semanas(2), sets:[[42,hi-1],[42,hi-1],[42,hi-2]], rpe:7 },
                         { at:semanas(1)-2*D, sets:[[42,hi],[42,hi],[42,hi]], rpe:7 }, { at:semanas(0)-2*D, sets:[[42,hi],[42,hi],[42,hi]], rpe:6 } ]);
        { const L = state.modules.lift; L.startAt = L.createdAt = agora() - (7*7+2)*D; } break;
      case 'parado_9':      // pausa curta: 9 dias
        ['lift','run'].forEach(m=>{ state.modules[m].history = state.modules[m].history.filter(x=>x.at < agora() - 9*D); });
        Object.keys(state.progress).forEach(k=>{ state.progress[k] = state.progress[k].filter(p=>p.date < agora() - 9*D); }); break;
      case 'consistente':   // 6 semanas no plano (semente) + esforço moderado, cargas subindo devagar
        sessoes(ex.id, [ { at:semanas(4), sets:[[30,hi-2],[30,hi-2],[30,hi-3]], rpe:7 }, { at:semanas(3), sets:[[30,hi],[30,hi],[30,hi-1]], rpe:7 },
                         { at:semanas(2), sets:[[32,hi-2],[32,hi-2],[32,hi-2]], rpe:7 }, { at:semanas(1), sets:[[32,hi-1],[32,hi-1],[32,hi-1]], rpe:7 }, { at:semanas(0)-2*D, sets:[[32,hi],[32,hi],[32,hi-1]], rpe:7 } ]); break;
      case 'multimodal':    // musculação + corrida + caminhada + bike na mesma semana
        { const H = state.modules.run.history; [[5,'caminhada',4,45],[3,'bike',20,50],[2,'caminhada',5,55]].forEach(([d,a,km,min])=>H.push({ id:'R', name:a, at:dia0(agora() - d*D) + 17*3600e3, duration:min, distance:km, module:'run', activity:a, rpe:5 })); H.sort((a,b)=>a.at - b.at); } break;
      case 'irregular':     // treinos espalhados, com buracos de 6–9 dias
        ['lift','run'].forEach(m=>{ const H = state.modules[m].history; state.modules[m].history = H.filter((x, i)=>i % 3 === 0); });
        Object.keys(state.progress).forEach(k=>{ state.progress[k] = state.progress[k].filter((x, i)=>i % 3 === 0); }); break;
    }
    try{ ensureStats(); }catch(e){}
    try{ if(typeof mtProntidaoLimpa === 'function') mtProntidaoLimpa(); }catch(e){}
    try{ _motCache = null; }catch(e){}
    try{ saveData(); }catch(e){}
    return out;
  };
  const txt = h=>String(h == null ? '' : (typeof h === 'object' ? (h.txt || h.msg || JSON.stringify(h)) : h)).replace(/<br\s*\/?>/g, ' / ').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
  window.mtSonda = function(exId){
    const o = {};
    try{ o.dica = txt(smartProgressionHint(exId)); }catch(e){ o.dica = 'ERRO ' + e; }
    try{ o.situacao = mtProgSituacao(exId).k; }catch(e){ o.situacao = 'ERRO ' + e; }
    try{ const P = mtProntidao(); o.prontidao = P.nivel + ' — ' + P.titulo; o.prontidaoPorque = P.motivos; }catch(e){ o.prontidao = 'ERRO ' + e; }
    try{ o.motor = mtMotor().sinais.map(s=>s.id + ':' + s.nivel); o.motorPouco = mtMotor().dados && mtMotor().dados.pouco; }catch(e){ o.motor = 'ERRO ' + e; }
    try{ const E = estadoTreino(); o.estado = E.tipo + (E.pausa ? ' ' + E.pausa + 'd' : ''); }catch(e){ o.estado = 'ERRO ' + e; }
    try{ const s = liftLoadSuggestion(); o.cardHoje = s ? txt(s) : null; }catch(e){ o.cardHoje = 'ERRO ' + e; }
    try{ const c = cicloAtual(); o.ciclo = c ? c.nome + ' (sem. ' + c.sem + ')' : null; }catch(e){}
    try{ if(typeof mtEvolucao === 'function'){ const R = mtEvolucao(); o.evolucao = { xp:R.xp, nivel:R.nivel + ' ' + R.nome, atr:Object.fromEntries(Object.keys(R.atr).map(k=>[k, R.atr[k].pts + ' (nv ' + R.atr[k].nivel + ')'])) }; } }catch(e){ o.evolucao = 'ERRO ' + e; }
    return o;
  };
  window.mtPergunta = function(t){
    let resp = null;
    const orig = window.maReply; window.maReply = function(x){ try{ resp = typeof mtPersonaRedige === 'function' ? mtPersonaRedige(x) : x; }catch(e){ resp = x; } };
    try{
      let inp = document.getElementById('ma-input');
      if(!inp){ inp = document.createElement('input'); inp.id = 'ma-input'; inp.style.display = 'none'; document.body.appendChild(inp); }
      inp.value = t; maAskText();
    }catch(e){ resp = 'ERRO ' + e; }
    finally{ window.maReply = orig; }
    return txt(resp);
  };
})();
