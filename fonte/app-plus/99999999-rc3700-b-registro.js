// =====================================================================
// 2027.2 — REGISTRO: menos toques e nenhuma resposta inventada.
// • Ao abrir um exercício, as séries do plano já vêm preenchidas (última vez ou a meta do plano). Só a confirmada (✓) é salva.
// • Esforço (1 a 10) começa em branco: sem tocar num número, o treino não é salvo com um valor que a pessoa não deu.
// • O primeiro treino de uma conta nova é o "A", seja qual for o dia em que ela começa.
// =====================================================================
(function(){
  if(typeof window === 'undefined' || typeof mtGancho !== 'function') return;
  const $i = id => document.getElementById(id);

  // ---------- séries do plano já preenchidas ----------
  function preenche(){
    if(!curLog || curLog.entry.sets.length) return; const id = curLog.exId, tempo = exUsaTempo(id), n = Math.max(1, Math.min(6, seriesPlanejadas(id) || 3)), alvo = repsAlvoDe(id) || (tempo ? 30 : 10);
    const h0 = new Date().setHours(0, 0, 0, 0), u = ((state.progress || {})[id] || []).filter(p => p.sets && p.sets.length && p.date < h0).pop(), us = u ? u.sets.filter(s => +s.reps > 0) : [];
    let max = Infinity; try{ const e = estadoTreino(); if(e.tipo === 'retomada' && us.length && !ehCali(id) && !tempo){ const c = cargaRetomada(id, e); if(c && c.sugerido > 0) max = c.sugerido; } }catch(e){}
    curLog.entry.sets = Array.from({ length:n }, (_, i) => { const s = us[i] || us[us.length - 1]; return { peso: s ? Math.min(+s.peso || 0, max) : 0, reps: s ? +s.reps : alvo, __pre:true }; });
    curLog.feitas = curLog.entry.sets.map(() => false); curLog.daUltima = !!us.length; curLog.reduz = us.some(s => +s.peso > max); renderSetLogModal();
  }
  mtGancho('openSetLog', { depois(){ try{ preenche(); }catch(e){ console.log('séries preenchidas:', e); } } });
  mtGancho('renderSetLogModal', { depois(){ try{ const n = $i('sl-copia'); if(n && curLog && curLog.daUltima === false && n.tagName === 'P') n.textContent = 'Séries do seu plano. Ponha a carga e confirme cada uma (✓). Série não confirmada não é salva.'; else if(n && curLog && curLog.daUltima && n.tagName === 'P') n.textContent = (curLog.reduz ? 'Preenchido com a última vez, já com a carga menor da retomada. ' : 'Preenchido com a última vez. ') + 'Ajuste o que mudar e confirme cada série (✓). Série não confirmada não é salva.'; }catch(e){} } });

  // ---------- esforço obrigatório só quando a pergunta está na tela ----------
  const falta = () => { const b = $i('rpe-bars'); if(!b || window.__rpe) return false; b.scrollIntoView({ block:'center' }); toast('Toque num número de 1 a 10 para dizer como foi o esforço.'); try{ b.querySelector('button').focus({ preventScroll:true }); }catch(e){} return true; };
  ['confirmLiftWorkout', 'saveRunLog', 'saveActivityLog'].forEach(f => { const o = window[f]; if(typeof o === 'function') window[f] = function(){ return falta() ? undefined : o.apply(this, arguments); }; });

  // ---------- primeira semana começa pelo treino A ----------
  const gera = window.generatePlan; if(typeof gera === 'function') window.generatePlan = function(m){
    const p = gera.apply(this, arguments);
    try{
      const W = p && p.workouts; if(m !== 'lift' || !W || W.length < 2 || W.some(w => !w || w.cali) || ((state.modules.lift || {}).history || []).length > 3) return p;
      const el = $i('lift-start-date'), h = new Date().setHours(0, 0, 0, 0), v = el && el.value ? new Date(el.value + 'T00:00:00').getTime() : 0, d = new Date(Math.max(h, v || 0)).getDay() || 7;
      const S = W.slice().sort((a, b) => a.dayIdx - b.dayIdx), i = S.findIndex(w => w.dayIdx >= d), k = i < 0 ? 0 : i; if(!k) return p;
      const dias = S.map(w => ({ dayIdx:w.dayIdx, dayName:w.dayName })); S.forEach((w, j) => Object.assign(w, dias[(j + k) % S.length])); p.workouts = S.sort((a, b) => a.dayIdx - b.dayIdx);
    }catch(e){ console.log('primeiro treino:', e); }
    return p;
  };
  const s = document.createElement('style'); s.textContent = '#session-detail-slot.tr-salvo>#trc{display:none!important}'; document.head.appendChild(s);
})();
