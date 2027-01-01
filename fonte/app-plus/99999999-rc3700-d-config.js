// =====================================================================
// 2027.2.3 — CONFIGURAÇÕES e blocos do Início para quem tem os dois planos.
// O Início não é mais separado por modalidade; aqui saem os restos dessa separação:
// • Treino e plano: a mesma troca Musculação | Corrida da aba Treinos; só muda o que aparece embaixo.
// • "Abrir na modalidade do dia" vale só para a aba Treinos, e o texto diz isso.
// • Início: "Seus treinos" junta as duas modalidades e "Fase do plano" diz de qual plano é.
// Nada novo é gravado: a preferência state.prefs.modAuto continua a mesma.
// =====================================================================
(function(){
  if(typeof window === 'undefined' || typeof mtGancho !== 'function') return;
  const $i = id => document.getElementById(id), MK = ['lift', 'run'], esc = s => mtEsc(String(s == null ? '' : s));
  const mod = k => (state.modules || {})[k] || null, temPlano = k => !!(mod(k) && mod(k).plan), dois = () => !!(state && state.modules) && MK.every(temPlano);
  const nome = k => k === 'run' ? (((mod('run') || {}).setup || {}).caminhar ? 'Caminhada' : 'Corrida') : ({ calistenia:'Calistenia', hibrido:'Híbrido' })[typeof modalidadeAtual === 'function' ? modalidadeAtual() : ''] || 'Musculação';

  // ---------- Configurações › Treino e plano ----------
  function config(){
    const c = $i('pf-mod'), D = dois(), run = D && state.active === 'run'; let b = $i('cfg-seg');
    ['pf-modalidade-row', 'pf-cargaextra-row'].forEach(id => { const e = $i(id); if(e) e.classList.toggle('cfg-so-lift', run); });
    if(c) c.classList.toggle('cfg-trocado', D);
    if(!D){ if(b) b.remove(); return; }
    if(c){
      if(!b){ b = document.createElement('div'); b.id = 'cfg-seg'; b.className = 'mod-toggle'; b.setAttribute('role', 'group'); b.setAttribute('aria-label', 'Plano mostrado abaixo'); }
      b.innerHTML = MK.map(k => `<button type="button" class="seg ${state.active === k ? 'on' : ''}" aria-pressed="${state.active === k}" onclick="mtCfgModo('${k}')">${esc(nome(k))}</button>`).join('');
      if(c.previousElementSibling !== b) c.before(b);
    }
    const r = $i('pf-modauto-row'), t = r && r.querySelector('b'), s = r && r.querySelector('small');
    if(t) t.textContent = 'Treinos abre na modalidade do dia';
    if(s) s.textContent = 'Em dia de corrida, a aba Treinos já abre na corrida; nos outros, na musculação. O Início sempre mostra as duas.';
  }
  window.mtCfgModo = k => { if(state.active !== k && temPlano(k)) switchModule(k); };
  window.mtModAutoLigar = function(on){ state.prefs = state.prefs || {}; state.prefs.modAuto = !!on; saveData(); toast(on ? 'A aba Treinos abre na modalidade do dia.' : 'A aba Treinos abre na última modalidade que você escolheu.'); };
  mtGancho('renderProfile', { depois: config });

  // ---------- Início ----------
  let ativo = '';
  function inicio(){
    if(!dois()) return;
    const L = $i('your-list'), h = typeof getDayIdx === 'function' ? getDayIdx() : 1, s = $i('plan-week');
    if(s && ativo){ const t = s.textContent.replace(/^.* · (?=Semana)/, ''); s.textContent = nome(ativo) + ' · ' + t; }
    if(!L) return;
    const T = MK.flatMap(k => mod(k).plan.workouts.map(w => ({ k, w, o: (w.dayIdx - h + 7) % 7 }))).sort((a, b) => a.o - b.o || (a.k === 'lift' ? -1 : 1)).slice(0, 4);
    L.innerHTML = T.map(({ k, w }) => { const n = k === 'lift' ? 'Treino ' + w.k + ' — ' + w.name : String(w.name || nome('run')).replace(/\s*—\s*treino \d+$/, '');
      return `<div class="list-item" role="button" tabindex="0" onclick="mtHojeAbre('${k}','${w.k || w.dayIdx}')">${k === 'lift' ? `<div class="list-badge">${esc(w.k)}</div>` : '<div class="list-dot"></div>'}<div class="list-info"><div class="list-tag">${esc((w.dayName || '').toUpperCase())} · ${esc(nome(k).toUpperCase())}</div><div class="list-name">${esc(n)}</div></div><div class="list-right"><span class="mono">~${+w.duration || 0}min</span> ›</div></div>`; }).join('');
  }
  mtGancho('renderHome', { antes(){ ativo = state && state.active || ''; }, depois(){ try{ inicio(); }catch(e){ console.log('início (dois planos):', e); } } });
  try{ const b = INICIO_BLOCOS.find(x => x.k === 'treinos'); if(b) b.desc = 'os próximos treinos dos seus planos (também na aba Treinos)'; }catch(e){}

  const st = document.createElement('style'); st.id = 'rc3700-config'; st.textContent = `
#pf-mod.cfg-trocado,.cfg-so-lift{display:none!important}
#cfg-seg{margin:12px}#cfg-seg .seg{min-height:44px;flex:1}`;
  document.head.appendChild(st);
})();
