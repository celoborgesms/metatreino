// =====================================================================
// RC 36.22 — METAMORFOSE NO META ASSISTENTE
// Ao confirmar um treino montado pelo Assistente, a mesma animação da montagem aparece por cima. O plano JÁ foi aplicado e
// salvo antes dela: é só visual, um toque pula, e Confirmar, Desfazer e o plano não mudam. Os textos vêm do plano aplicado.
// Ajustes pequenos (trocar exercício, séries, descanso, metas) continuam sem animação.
// =====================================================================
(function(){
  if(typeof window === 'undefined' || typeof document === 'undefined') return;
  const D = ['', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'];
  const lista = L => L.length < 2 ? L.join('') : L.slice(0, -1).join(', ') + ' e ' + L[L.length - 1];
  const dias = P => lista([...new Set((P.workouts || []).map(w => +w.dayIdx).filter(Boolean))].sort((a, b) => a - b).map(d => D[d] || ''));
  const plano = m => ((state.modules || {})[m] || {}).plan, tem = x => !!x && !x.remover;
  function etapas(p){
    const forca = p.tipo === 'ficha' || (p.tipo === 'plano_semanal' && tem(p.musculacao)) || (p.tipo === 'plano_dupla' && p.modo === 'mesmo_treino'), corre = p.tipo === 'plano_semanal' && tem(p.corrida);
    const L = forca ? plano('lift') : null, R = corre ? plano('run') : null, E = []; if(!L && !R) return null;
    if(L){
      const W = L.workouts || [], ex = W.reduce((s, w) => s + (w.exercises || []).length, 0), se = W.reduce((s, w) => s + (w.exercises || []).reduce((t, e) => t + (+e.sets || 0), 0), 0);
      if(ex) E.push({ forma:'halter', fase:'Colocando os exercícios na ficha', txt:`<b>${ex} exercícios</b> em ${W.length} ${W.length === 1 ? 'treino' : 'treinos'}` });
      if(dias(L)) E.push({ forma:'ficha', fase:'Organizando a semana', txt:`Musculação: <b>${dias(L)}</b>` });
      if(se) E.push({ forma:'barra', fase:'Organizando séries e repetições', txt:`<b>${se} séries</b> na semana` });
    }
    if(R){ const n = (R.workouts || []).length;
      if(n) E.push({ forma:'tenis', fase:'Montando as corridas', txt:`<b>${n} ${n === 1 ? 'corrida' : 'corridas'}</b> por semana` });
      if(dias(R)) E.push({ forma:'cronometro', fase:'Marcando os dias de corrida', txt:`Corrida: <b>${dias(R)}</b>` }); }
    E.push({ emo:'✅', forma:'m', fase:'Plano salvo', txt:'Dá para desfazer quando quiser' });
    return { mod: L ? 'lift' : 'run', E };
  }
  window.mt3622Etapas = etapas;
  // devolve true se a animação apareceu (aí o aviso "Aplicado" sai no fim dela)
  window.mt3622Mostra = function(p, depois){
    try{
      if(typeof window.mtMetamorfose !== 'function' || !p || document.hidden || (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches)) return false;
      const x = etapas(p); if(!x) return false;
      let feito = false, ov = null; const fim = () => { if(feito) return; feito = true; if(ov){ ov.classList.add('mf-sai'); ov.style.pointerEvents = 'none'; setTimeout(() => ov.remove(), 520); } if(depois) depois(); };
      ov = window.mtMetamorfose(x.mod, x.E, fim); ov.classList.add('mf-toque'); ov.addEventListener('click', fim); setTimeout(fim, 20000); return true;
    }catch(e){ console.log('metamorfose do assistente:', e); return false; }
  };
})();
