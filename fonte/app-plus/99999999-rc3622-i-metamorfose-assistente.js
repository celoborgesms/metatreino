// =====================================================================
// RC 36.22 — METAMORFOSE NO META ASSISTENTE
// Ao confirmar um treino montado pelo Assistente, a mesma animação da montagem aparece por cima. O plano JÁ foi aplicado e
// salvo antes dela: é só visual, e Confirmar, Desfazer e o plano não mudam. Os textos vêm do plano aplicado.
// Ajustes pequenos (trocar exercício, séries, descanso, metas) continuam sem animação.
// =====================================================================
(function(){
  if(typeof window === 'undefined' || typeof document === 'undefined') return;
  const D = ['', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'];
  const lista = L => L.length < 2 ? L.join('') : L.slice(0, -1).join(', ') + ' e ' + L[L.length - 1];
  const dias = P => lista([...new Set((P.workouts || []).map(w => +w.dayIdx).filter(Boolean))].sort((a, b) => a - b).map(d => D[d] || ''));
  const plano = m => ((state.modules || {})[m] || {}).plan, tem = x => !!x && !x.remover;
  function etapas(p){
    const forca = p.tipo === 'ficha' || (p.tipo === 'plano_semanal' && tem(p.musculacao)) || (p.tipo === 'plano_dupla' && p.modo === 'mesmo_treino'), corre = p.tipo === 'plano_semanal' && (tem(p.corrida) || tem(p.caminhada)), anda = !!((((state.modules || {}).run || {}).setup || {}).caminhar);
    const L = forca ? plano('lift') : null, R = corre ? plano('run') : null, E = []; if(!L && !R) return null;
    const q = (n, s, p) => `<b>${n} ${n === 1 ? s : p}</b>`, WL = (L && L.workouts) || [], WR = (R && R.workouts) || [], corr = anda ? ['caminhada', 'caminhadas'] : ['corrida', 'corridas'], sl = ((state.modules || {}).lift || {}).setup || {}, sr = ((state.modules || {}).run || {}).setup || {};
    const metaL = ({ hipertrofia:'ganhar massa', forca:'ganhar força', emagrecimento:'emagrecer', resistencia:'resistência' })[sl.goal] || '', metaR = anda ? 'caminhar com regularidade' : (typeof RGOAL !== 'undefined' && RGOAL[sr.goal] ? RGOAL[sr.goal].nome.toLowerCase() : '');
    // todas as etapas contam o que está mesmo no plano montado
    const metas = [L && metaL ? `Musculação: <b>${mtEsc(metaL)}</b>` : '', R && metaR ? `${anda ? 'Caminhada' : 'Corrida'}: <b>${mtEsc(metaR)}</b>` : ''].filter(Boolean).join('<br>');
    if(metas) E.push({ forma: L ? 'anilha' : 'pino', fase: L && R ? 'Definindo os objetivos' : 'Definindo o objetivo', txt: metas });
    const ex = WL.flatMap(w => w.exercises || []), se = ex.reduce((t, e) => t + (+e.sets || 0), 0), gr = [...new Set(ex.map(e => e.part).filter(Boolean))];
    if(ex.length){
      E.push({ forma:'halter', fase:'Selecionando os exercícios', txt:`${q(ex.length, 'exercício', 'exercícios')} para ${q(gr.length, 'grupo muscular', 'grupos musculares')}` });
      if(se) E.push({ forma:'barra', fase:'Organizando séries e repetições', txt:`${q(se, 'série', 'séries')} na semana, em ${q(WL.length, 'treino', 'treinos')}` });
    }
    if(WR.length){
      E.push({ forma:'tenis', fase: anda ? 'Montando as caminhadas' : 'Montando as corridas', txt:`${q(WR.length, corr[0], corr[1])} por semana` });
      const d = WR.map(w => +w.duration || 0).filter(Boolean), mi = Math.min(...d), ma = Math.max(...d), zero = !anda && R.motor && R.motor.nivel === 0 && R.motor.estagio === 0;
      if(d.length) E.push({ forma:'cronometro', fase:'Ajustando o tempo ao seu nível', txt:`<b>${mi === ma ? mi : mi + ' a ' + ma} min</b> por treino${zero ? ', começando com caminhada' : ''}` });
    }
    const todos = dias({ workouts:WL.concat(WR) }), outro = L && !R ? plano('run') : R && !L ? plano('lift') : null, cheios = new Set(WL.concat(WR, (outro && outro.workouts) || []).map(w => +w.dayIdx)), livres = [1, 2, 3, 4, 5, 6, 7].filter(d => !cheios.has(d));
    if(todos) E.push({ forma:'ficha', fase:'Organizando a semana', txt:`<b>${todos}</b>${livres.length && livres.length < 4 ? `<br>Descanso: ${lista(livres.map(d => D[d]))}` : ''}` });
    E.push({ emo:'✅', forma:'m', fase:'Preparando seu treino', txt: L && R ? 'Juntando os dois planos na sua semana' : 'Conferindo o plano' });
    if(L && R) return { mod:'lift', E, rot:{ tag:'Sua semana de treinos', fim:'Sua semana está pronta', resumo:`${WL.length} de musculação · ${WR.length} de ${corr[0]}` } };
    return { mod: L ? 'lift' : 'run', E };
  }
  window.mt3622Etapas = etapas;
  // devolve true se a animação apareceu (aí o aviso "Aplicado" sai no fim dela)
  window.mt3622Mostra = function(p, depois){
    try{
      if(typeof window.mtMetamorfose !== 'function' || !p || document.hidden || (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches)) return false;
      const x = etapas(p); if(!x) return false;
      let feito = false, ov = null; const fim = () => { if(feito) return; feito = true; if(ov){ ov.classList.add('mf-sai'); ov.style.pointerEvents = 'none'; setTimeout(() => ov.remove(), 520); } if(depois) depois(); };
      ov = window.mtMetamorfose(x.mod, x.E, fim, x.rot); setTimeout(fim, 30000); return true;
    }catch(e){ console.log('metamorfose do assistente:', e); return false; }
  };
})();
