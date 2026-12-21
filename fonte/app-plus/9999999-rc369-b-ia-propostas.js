// =====================================================================
// RC 36.9 — ETAPA D: sugestões da IA com Aplicar e Desfazer
// A IA nunca muda nada sozinha. Uma sugestão só vira mudança quando o aluno
// toca em Aplicar E confirma vendo o "antes → depois". Toda mudança guarda o
// estado anterior exato e pode ser desfeita.
//
// O que pode ser aplicado (sempre no plano de musculação):
//  • trocar_exercicio: só se o exercício novo estiver entre as alternativas
//    COMPATÍVEIS que o próprio MetaTreino calcula (mesma lógica do botão Trocar).
//    A IA não consegue colocar um exercício que o app não reconhece como equivalente.
//  • ajustar_series: 1 a 10 séries; repetições no formato 8, 8-12 ou 20-30s.
//  • descanso: só informativo (o app não mexe no calendário por sugestão da IA).
// O exercício citado precisa existir no plano atual (nome comparado sem acento e
// sem diferença de maiúsculas). Se não achar, a sugestão fica só como texto.
// Histórico de aplicações: state.iaAplicadas (últimas 20; sem nada da conversa).
// =====================================================================
(function(){
  if(typeof window === 'undefined') return;
  const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ').trim();
  const clone = o => JSON.parse(JSON.stringify(o));
  function lift(){ try{ const m = state.modules && state.modules.lift; return m && m.plan && Array.isArray(m.plan.workouts) ? m : null; }catch(e){ return null; } }
  function acharNoPlano(nome){
    const m = lift(); if(!m) return null;
    const alvo = norm(nome); if(!alvo) return null;
    const achados = [];
    m.plan.workouts.forEach((w, wi) => (w.exercises || []).forEach((ex, idx) => { if(ex && norm(ex.name) === alvo) achados.push({ w, wi, idx, ex }); }));
    return achados.length ? achados : null;
  }
  function candidatoPorNome(w, ex, nome){
    if(typeof mtCandidatosTroca !== 'function') return null;
    const alvo = norm(nome);
    for(const motivo of ['preferencia', 'ocupado', 'grupo']){
      let r = null; try{ r = mtCandidatosTroca(w, ex, motivo); }catch(e){ r = null; }
      if(!r) continue;
      const todos = [].concat(r.favs || [], r.mais || [], r.compat || [], r.mesmoEq || [], r.secund || []);
      const it = todos.find(x => x && x.ex && norm(x.ex.name) === alvo);
      if(it) return it;
    }
    return null;
  }
  const REPS = /^\d{1,2}(\s*-\s*\d{1,2})?\s*s?$/i;

  // devolve { ok, titulo, antes, depois, motivo } ou { ok:false, porque }
  window.mt369Analisar = function(p){
    if(!p || !p.tipo) return { ok:false, porque:'Sugestão sem formato reconhecido.' };
    if(p.tipo === 'descanso') return { ok:false, info:true, porque:'Descanso é decisão sua: o app não muda o calendário por sugestão da IA. Se quiser, pule o treino do dia normalmente.' };
    if(!lift()) return { ok:false, porque:'Você ainda não tem um plano de musculação para aplicar esta sugestão.' };
    if(p.tipo === 'trocar_exercicio'){
      const a = acharNoPlano(p.de);
      if(!a) return { ok:false, porque:'Não encontrei "' + p.de + '" no seu plano. Para trocar, use o botão Trocar no treino.' };
      const alvo = a[0];
      const it = candidatoPorNome(alvo.w, alvo.ex, p.para);
      if(!it) return { ok:false, porque:'"' + p.para + '" não está entre as alternativas compatíveis que o MetaTreino calcula para ' + alvo.ex.name + '. Use o botão Trocar no treino para ver as opções.' };
      const onde = a.map(x => 'Treino ' + (x.w.k || (x.wi + 1))).join(', ');
      return { ok:true, titulo:'Trocar exercício', antes: alvo.ex.name + ' (' + onde + ')', depois: it.ex.name + ' · mesmas séries, repetições e descanso', alvos: a, novoId: it.id, novo: it.ex };
    }
    if(p.tipo === 'ajustar_series'){
      const a = acharNoPlano(p.exercicio);
      if(!a) return { ok:false, porque:'Não encontrei "' + p.exercicio + '" no seu plano.' };
      const series = Math.round(+p.series);
      const reps = String(p.repeticoes == null ? '' : p.repeticoes).trim();
      if(!(series >= 1 && series <= 10)) return { ok:false, porque:'Número de séries fora do razoável (1 a 10).' };
      if(!REPS.test(reps)) return { ok:false, porque:'Repetições num formato que o app não entende (use 8, 8-12 ou 20-30s).' };
      const ex = a[0].ex;
      return { ok:true, titulo:'Ajustar séries', antes: ex.name + ': ' + ex.sets + ' × ' + ex.reps, depois: ex.name + ': ' + series + ' × ' + reps.replace(/\s+/g, ''), alvos: a, series, reps: reps.replace(/\s+/g, '') };
    }
    return { ok:false, porque:'Este tipo de sugestão não pode ser aplicado automaticamente.' };
  };

  function registrar(reg){
    state.iaAplicadas = (Array.isArray(state.iaAplicadas) ? state.iaAplicadas : []).concat([reg]).slice(-20);
  }
  function redesenhaTreino(){ try{ if(state.ui && state.ui.tab === 'sessions' && typeof renderSessions === 'function') renderSessions(); }catch(e){} }

  // aplica e devolve o id da aplicação (para o Desfazer)
  window.mt369Aplicar = function(p){
    const an = window.mt369Analisar(p);
    if(!an.ok) return { ok:false, porque: an.porque };
    const id = 'ia' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    const antes = an.alvos.map(x => ({ wi: x.wi, idx: x.idx, ex: clone(x.ex), pins: Array.isArray(x.w.pins) ? clone(x.w.pins) : null }));
    if(p.tipo === 'trocar_exercicio'){
      an.alvos.forEach(x => {
        const cur = x.ex, nx = an.novo;
        const isoNovo = !!nx.iso, isoVelho = cur.unit === 'tempo';
        const reps = isoNovo && !isoVelho ? '20-30s' : (!isoNovo && isoVelho ? '10-12' : cur.reps);
        const novo = { id: an.novoId, name: nx.name, sub: nx.sub, sets: cur.sets, reps, rest: cur.rest, part: cur.part, equip: nx.equip, unit: isoNovo ? 'tempo' : 'reps', pinned: true, ia: id };
        const pin = (x.w.pins || []).find(q => q.id === cur.id);
        const origId = pin ? pin.origId : ((cur.troca && cur.troca.orig && cur.troca.orig.id) || cur.id);
        x.w.exercises[x.idx] = novo;
        x.w.pins = (x.w.pins || []).filter(q => q.id !== cur.id).concat([{ part: cur.part, id: an.novoId, origId }]);
      });
    } else {
      an.alvos.forEach(x => { x.ex.sets = an.series; x.ex.reps = an.reps; x.ex.ia = id; });
    }
    registrar({ id, em: Date.now(), tipo: p.tipo, de: an.antes, para: an.depois, antes });
    try{ saveData(); }catch(e){}
    redesenhaTreino();
    return { ok:true, id, resumo: an.depois };
  };

  window.mt369Desfazer = function(id){
    const lista = Array.isArray(state.iaAplicadas) ? state.iaAplicadas : [];
    const reg = lista.find(r => r.id === id);
    const m = lift();
    if(!reg || !m) return { ok:false, porque:'Esta mudança não pode mais ser desfeita.' };
    // só desfaz se o exercício ainda for o que a IA colocou (o aluno pode ter mexido depois)
    const conflito = reg.antes.some(a => { const w = m.plan.workouts[a.wi]; const ex = w && w.exercises && w.exercises[a.idx]; return !ex || ex.ia !== id; });
    if(conflito) return { ok:false, porque:'O plano mudou depois desta sugestão (troca manual ou plano novo). Desfaça pelo botão Trocar no treino.' };
    reg.antes.forEach(a => { const w = m.plan.workouts[a.wi]; w.exercises[a.idx] = clone(a.ex); if(a.pins) w.pins = clone(a.pins); else delete w.pins; });
    state.iaAplicadas = lista.filter(r => r.id !== id);
    try{ saveData(); }catch(e){}
    redesenhaTreino();
    return { ok:true };
  };
  window.mt369Aplicada = id => (Array.isArray(state.iaAplicadas) ? state.iaAplicadas : []).some(r => r.id === id);
})();
