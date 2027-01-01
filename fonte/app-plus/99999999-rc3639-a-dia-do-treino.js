// =====================================================================
// RC 36.39 · O dia de cada treino
//  • mtDataTreino(mk, w): a data em que o treino está marcado. Dia desta semana que ficou ANTES do início do
//    plano não conta como passado: vai para a semana seguinte (plano montado no sábado: SEG 28, não SEG 21).
//  • Treino com data futura abre só para ver. "Fazer hoje" libera aquele treino até o fim do dia.
//    Treino atrasado, de hoje, já feito ou em andamento nunca fica trancado. Nada muda nos registros.
// =====================================================================
(function(){
  'use strict';
  const $id = id => document.getElementById(id);
  const D = ['', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado', 'domingo'];
  const dia0 = t => { const d = new Date(t == null ? Date.now() : t); d.setHours(0, 0, 0, 0); return d.getTime(); };
  const mais = (t, n) => { const d = new Date(t); d.setDate(d.getDate() + n); d.setHours(0, 0, 0, 0); return d.getTime(); };
  const segunda = () => mais(Date.now(), 1 - (new Date().getDay() || 7));
  const mod = mk => (state.modules || {})[mk] || {};
  const inicio = mk => { const m = mod(mk); return m.startAt ? dia0(m.startAt) : 0; };
  const br = t => new Date(t).toLocaleDateString('pt-BR', { day:'2-digit', month:'2-digit' });
  const chave = w => String(w.k || w.dayIdx);

  window.mtDataTreino = function(mk, w){
    let t = mais(segunda(), (+w.dayIdx || 1) - 1); const i = inicio(mk);
    for(let n = 0; t < i && n < 60; n++) t = mais(t, 7);
    return t;
  };
  // primeiro dia de treino a partir de hoje (ou do dia da semana pedido): é quando um plano novo começa
  window.mtInicioDoPlano = function(dias, pedido){
    const ds = (dias || []).map(Number).filter(d => d >= 1 && d <= 7), h = dia0(), at = d => mais(h, (d - (new Date(h).getDay() || 7) + 7) % 7);
    const base = pedido ? at(pedido) : h; if(!ds.length) return base;
    for(let n = 0; n < 7; n++){ const t = mais(base, n); if(ds.includes(new Date(t).getDay() || 7)) return t; }
    return base;
  };
  window.mtDiaTexto = t => { const n = Math.round((dia0(t) - dia0()) / 864e5), q = D[new Date(t).getDay() || 7] + ', ' + br(t); return n === 0 ? 'hoje' : n === 1 ? 'amanhã, ' + br(t) : q; };

  // ---------- trancado? ----------
  const CH = 'mt_antecipa'; let livre = null;
  const hojeK = () => new Date(dia0()).toDateString();
  function lidos(){ if(!livre){ try{ livre = JSON.parse(localStorage.getItem(CH) || 'null'); }catch(e){} } if(!livre || livre.dia !== hojeK()) livre = { dia: hojeK(), ks:[] }; return livre; }
  const id = (mk, w) => mk + ':' + chave(w) + ':' + ((mod(mk).plan || {}).iaId || '');
  // treino registrado ANTES do plano atual começar não marca o plano novo como feito (a letra é a mesma, o treino não)
  const _ecs = window.entradaConcluidaSemana;
  if(typeof _ecs === 'function'){
    window.entradaConcluidaSemana = function(w, mk){
      const r = _ecs.apply(this, arguments);
      try{ const i = inicio(mk || state.active); if(r && r.at && i && r.at < i) return null; }catch(e){}
      return r;
    };
    try{ entradaConcluidaSemana = window.entradaConcluidaSemana; }catch(e){}
  }
  function feito(mk, w){ try{ return !!entradaConcluidaSemana(w, mk); }catch(e){ return false; } }
  window.mtTreinoTrancado = function(mk, w){
    if(!w || !(w.dayIdx >= 1)) return false;
    if(window.mtDataTreino(mk, w) <= dia0() || lidos().ks.includes(id(mk, w)) || feito(mk, w)) return false;
    if(mk === 'lift') try{
      const s = mtSessao(); if(s && String(s.wk) === String(w.k)) return false;
      const ex = new Set((state.modules.lift.plan.workouts || []).filter(o => o !== w).flatMap(o => window.mtDataTreino(mk, o) <= dia0() ? (o.exercises || []).map(e => e.id) : []));
      if((w.exercises || []).some(e => !ex.has(e.id) && _tgExFeito(e))) return false;   // já começou hoje
    }catch(e){}
    return true;
  };
  const sel = () => { const m = mod(state.active); try{ return m.plan ? currentSelectedWorkout(m) : null; }catch(e){ return null; } };
  window.mtTreinoFazerHoje = function(){
    const w = sel(); if(!w) return; const L = lidos(); L.ks.push(id(state.active, w));
    try{ localStorage.setItem(CH, JSON.stringify(L)); }catch(e){}
    pinta(); toast('Treino liberado para hoje');
  };

  // plano que começou no meio desta semana (ou ainda vai começar): sem escolha, abre o próximo treino, não o primeiro da lista
  const _sel = window.currentSelectedWorkout;
  if(typeof _sel === 'function'){
    window.currentSelectedWorkout = function(m){
      const r = _sel.apply(this, arguments);
      try{
        const mk = m === state.modules.run ? 'run' : 'lift', ws = m.plan.workouts;
        if(state.ui.selectedSession == null && inicio(mk) > segunda() && !ws.some(w => window.mtDataTreino(mk, w) === dia0()))
          return ws.filter(w => window.mtDataTreino(mk, w) > dia0()).sort((a, b) => window.mtDataTreino(mk, a) - window.mtDataTreino(mk, b))[0] || r;
      }catch(e){}
      return r;
    };
    try{ currentSelectedWorkout = window.currentSelectedWorkout; }catch(e){}
  }

  // ---------- tela de Treinos ----------
  const CAD = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="10.500" width="14" height="9.500" rx="2.500"/><path d="M8 10.500V8a4 4 0 0 1 8 0v2.500"/></svg>';
  function pinta(){
    try{
      const tela = $id('scr-sessions'), slot = $id('session-detail-slot'); if(!tela || !slot) return;
      const mk = state.active, ws = (mod(mk).plan || {}).workouts || [], w = sel();
      const chips = [...document.querySelectorAll('#sessions-chips .dia-chip')], meio = inicio(mk) > segunda();
      if(chips.length === ws.length) chips.forEach((c, i) => {
        const x = ws[i], t = window.mtDataTreino(mk, x), tr = window.mtTreinoTrancado(mk, x);
        const n = c.querySelector('.dc-n'), dd = String(new Date(t).getDate()); if(n && n.textContent !== dd) n.textContent = dd;
        c.style.order = meio ? String(Math.round((t - segunda()) / 864e5)) : '';
        const cad = c.querySelector('.dc-cad'); if(tr && !cad) c.insertAdjacentHTML('beforeend', `<span class="dc-cad">${CAD}</span>`); else if(!tr && cad) cad.remove();
        const r = c.title.replace(/ · só para ver$/, '') + (tr ? ' · só para ver' : ''); if(c.title !== r){ c.title = r; c.setAttribute('aria-label', r); }
      });
      const tr = !!w && window.mtTreinoTrancado(mk, w); tela.classList.toggle('mt39-trava', tr);
      let b = $id('mt39-dia');
      if(!tr){ if(b) b.remove(); }
      else {
        const hero = slot.querySelector('.detail-hero');
        if(!b){ b = document.createElement('div'); b.id = 'mt39-dia'; }
        const q = window.mtDiaTexto(window.mtDataTreino(mk, w)), h = `<span class="mt39-i">${CAD}</span><span class="mt39-t"><b>${q[0].toUpperCase() + q.slice(1)}</b><small>Por enquanto é só para ver. O registro abre no dia.</small></span><button type="button" onclick="mtTreinoFazerHoje()">Fazer hoje</button>`;
        if(b.dataset.h !== h){ b.dataset.h = h; b.innerHTML = h; }
        if(hero && hero.nextElementSibling !== b) hero.after(b);
      }
      slot.parentNode.querySelectorAll(':scope > *, #session-detail-slot > *').forEach(e => { if(e !== slot && e !== b && /^\s*Seu primeiro treino é .*eu ajusto a data/s.test(e.textContent)) e.classList.toggle('mt39-rep', tr); });
      // "Treino A — Treino A - Superior": o nome dado pela IA já trazia a letra
      const h2 = slot.querySelector('.detail-hero h2'); if(h2 && !h2.children.length){ const n = limpaNome(h2.textContent); if(n !== h2.textContent) h2.textContent = n; }
    }catch(e){ console.log('dia do treino:', e); }
  }
  const limpaNome = s => s.replace(/^(\s*Treino ([A-Z])\s*—\s*)Treino \2\s*[-—–:]\s*(?=\S)/i, '$1');
  ['renderSessions', 'selectSession'].forEach(f => mtGancho(f, { depois: pinta }));
  mtGancho('goTab', { depois(t){ if(t === 'sessions') pinta(); } });
  // a tela é redesenhada por partes (tempo, registros, troca): acompanha sem ficar consultando
  let ag = 0; const liga = () => { const s = $id('session-detail-slot'); if(!s || s.dataset.mt39) return; s.dataset.mt39 = '1'; new MutationObserver(() => { if(!ag) ag = requestAnimationFrame(() => { ag = 0; pinta(); }); }).observe(s, { childList:true }); };
  liga(); mtGancho('goTab', { depois: liga });
  document.addEventListener('visibilitychange', () => { if(!document.hidden && state && state.ui && state.ui.tab === 'sessions') pinta(); });

  // ---------- Início: o descanso diz qual é o próximo treino de verdade ----------
  function descanso(){
    try{
      const ps = document.querySelectorAll('#scr-home .rest-sub'), mk = state.active, ws = ((mod(mk).plan || {}).workouts || []);
      if(ps.length && ws.length){
        const h = dia0(), px = Math.min(...ws.map(w => { let t = window.mtDataTreino(mk, w); if(t <= h || feito(mk, w)) t = mais(t, 7); return t; }));
        ps.forEach(p => { if(/volta amanh/i.test(p.textContent)) p.textContent = 'Aproveite para recuperar. Próximo treino: ' + window.mtDiaTexto(px) + '.'; });
      }
      document.querySelectorAll('#scr-home :is(.list-name,h2,h3)').forEach(e => { if(!e.children.length){ const n = limpaNome(e.textContent); if(n !== e.textContent) e.textContent = n; } });
      // quem já tem histórico não está indo para o "primeiro treino"
      if(mod(mk).startAt > h0() && (mod(mk).history || []).length){ const w = document.createTreeWalker($id('scr-home'), NodeFilter.SHOW_TEXT); let n; while((n = w.nextNode())) if(/para o seu primeiro treino\b(?! do)/.test(n.nodeValue)) n.nodeValue = n.nodeValue.replace('para o seu primeiro treino', 'para o primeiro treino do novo plano'); }
    }catch(e){ console.log('dia do treino (início):', e); }
  }
  const h0 = () => dia0();
  mtGancho('renderHome', { depois: descanso }); mtGancho('goTab', { depois(t){ if(t === 'home') descanso(); } });

  const s = document.createElement('style'); s.id = 'mt39-css';
  s.textContent = `
/* RC 36.41: link comprido no crédito do vídeo alargava a ficha e abria um vazio ao puxar para o lado */
.ex-scroll{overflow-x:hidden!important}.vc-cred,.vc-cred *,.lx-cred{overflow-wrap:anywhere;min-width:0;max-width:100%}
#mt39-dia{display:grid;grid-template-columns:auto 1fr auto;align-items:center;gap:12px;padding:14px 16px;border:1px solid var(--border);border-radius:22px;background:var(--surface);margin:12px 0 0}
html:not(.mt-desk) #session-detail-slot>#mt39-dia{order:2;margin:0;border-top:0;border-radius:0 0 22px 22px}
html:not(.mt-desk) .mt39-trava #session-detail-slot>.detail-hero{border-bottom-left-radius:0!important;border-bottom-right-radius:0!important;border-bottom-color:transparent}
#mt39-dia svg,.dc-cad svg{fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
.mt39-i{color:var(--text-dim);display:grid}.mt39-i svg{width:24px;height:24px}
.mt39-t{min-width:0}.mt39-t b{display:block;color:var(--text-strong);font-size:16px}.mt39-t small{display:block;color:var(--text-dim);font-size:13px;line-height:1.35}
#mt39-dia button{min-height:44px;padding:8px 14px;border-radius:14px;border:1px solid var(--border-2,var(--border));background:var(--surface-2,transparent);color:var(--text-strong);font:inherit;font-weight:700;font-size:14px;cursor:pointer}
.dc-cad{position:absolute;top:4px;right:5px;color:var(--text-mute);line-height:0}.dc-cad svg{width:10px;height:10px;stroke-width:2.4}.dia-chip.on .dc-cad{color:var(--on-primary,#1d1303)}
.mt39-trava #session-detail-slot :is(#trc,.tr-anda,[onclick^="openSetLog"],[onclick^="finishLiftWorkout"],[onclick^="openAddExtra"],[onclick^="openTreinoDupla"],[onclick^="openRunLog"],[onclick^="mtSessaoComecar"]){display:none!important}
html:not(.mt-desk) .mt39-trava #session-detail-slot>.mg-card{margin-top:12px!important}
#scr-sessions .mt39-rep{display:none!important}
#mt358-treinos-acoes{gap:8px!important}
#mt358-treinos-acoes button,#mt358-treinos-acoes .mt26-bib{border-radius:14px!important;min-height:64px;border:1px solid var(--border)!important;background:var(--surface)!important;color:var(--text-strong)!important;line-height:1.2}`;
  document.head.appendChild(s);
})();
