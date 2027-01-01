// =====================================================================
// RC 36.32 — SEMANAS NO RITMO. Teste: testes/ia/rc3632_ritmo.py
// A sequência do app passa a ser contada em SEMANAS, e não em dias: quem segue o plano treina 3 ou 5 dias e descansa nos outros,
// e a contagem por dias zerava justamente em quem descansava como o plano manda.
//  • Semana no ritmo = 75% ou mais dos treinos do plano (mesma regra que o app já usava em "Semanas na meta"; é o mesmo número, com nome novo).
//  • Descanso não quebra. Semana de férias não conta nem quebra; férias em parte da semana diminuem a meta. A semana atual só soma.
//  • O histórico recente do aparelho guarda 90 dias, então cada semana fechada fica anotada na conta (state.ritmo.s), uma letra por semana.
//    Uma semana anotada não muda depois, nem quando o plano muda.
//  • As conquistas de 7 e 30 dias seguidos continuam como estão.
// =====================================================================
(function(){
  if(typeof document === 'undefined' || typeof mtSemanaAtiv !== 'function') return;
  const D = 864e5, sem = (ini, k) => { const d = new Date(ini); d.setDate(d.getDate() - 7*k); return d.getTime(); };
  const chave = t => { const d = new Date(t); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  // treinos previstos na semana, com e sem os dias de férias
  function previstos(a){ let n = 0, livres = 0; ['lift', 'run'].forEach(m => { const M = state.modules[m]; ((M && M.plan && M.plan.workouts) || []).forEach(w => { if(!w || !w.dayIdx) return; n++; const d = new Date(a); d.setDate(d.getDate() + w.dayIdx - 1); d.setHours(12); if(typeof isVacationDay === 'function' && isVacationDay(d)) livres++; }); }); return { n, livres }; }
  // 's' no ritmo · 'f' férias (congela) · 'n' abaixo · '' antes do plano
  function avalia(a){
    const b = sem(a, -1), B = mtAdesao(a, Math.min(b, Date.now() + 1)); if(!B || !B.porSem) return '';
    const p = previstos(a), pre = p.n || B.porSem, disp = Math.max(0, pre - p.livres); const feitos = Math.min(B.feitos, B.porSem);
    if(!disp) return 'f'; if(feitos >= Math.max(1, Math.ceil(disp*.75))) return 's';
    if(B.inicio != null && B.inicio > a) return B.inicio >= b ? '' : 'f';   // o plano começou no meio (ou depois) desta semana
    return 'n'; }
  let memo = null;
  function ritmo(){
    if(!state || !state.modules) return { semanas:0, melhor:0, lista:[], agora:'' };
    const ini = mtSemanaIni(Date.now()), H = mtHist(), k0 = [ini, H.length, (H[H.length - 1] || {}).at, JSON.stringify(state.vacation || state.ferias || 0).length, ((state.modules.lift || {}).plan || {}).createdAt, chave(Date.now())].join(); if(memo && memo.k === k0 && memo.st === state) return memo.r;
    const R = state.ritmo && typeof state.ritmo === 'object' ? state.ritmo : (state.ritmo = {}); R.s = R.s && typeof R.s === 'object' ? R.s : {}; let novo = false;
    // semanas fechadas que ainda estão no histórico do aparelho (até 11 para trás: dentro dos 90 dias)
    for(let k = 1; k <= 11; k++){ const a = sem(ini, k), c = chave(a), ja = R.s[c]; if(ja === 's' || ja === 'f' || (ja && k > 2)) continue;   // as duas últimas ainda podem receber registro atrasado
      const v = avalia(a); if(v && v !== ja){ R.s[c] = v; novo = true; } }
    const ks = Object.keys(R.s).sort(); if(ks.length > 160){ ks.slice(0, ks.length - 160).forEach(c => delete R.s[c]); novo = true; }
    const agora = avalia(ini); let n = agora === 's' ? 1 : 0; const lista = [{ a:ini, v:agora === 'n' ? '' : agora, atual:true }]; let parou = false;
    for(let k = 1; k <= 160; k++){ const a = sem(ini, k), v = R.s[chave(a)]; if(!v) break; if(lista.length < 12) lista.push({ a, v }); if(v === 'n') parou = true; if(!parou && v === 's') n++; if(parou && lista.length >= 12) break; }
    let m = 0, c = 0, ant = null; Object.keys(R.s).sort().forEach(x => { const t = new Date(x + 'T00:00:00').getTime(); if(ant != null && Math.round((t - ant)/D) > 8) c = 0; ant = t; if(R.s[x] === 's') m = Math.max(m, ++c); else if(R.s[x] === 'n') c = 0; });
    m = Math.max(m, n, +R.m || 0); if(m > (+R.m || 0)){ R.m = m; novo = true; }
    const r = { semanas:n, melhor:m, lista, agora }; memo = { k:k0, st:state, r };
    if(novo) setTimeout(() => { try{ saveData(); }catch(e){} }, 1500);
    return r; }
  window.mtRitmo = ritmo; const tx = n => `${n} ${n === 1 ? 'semana' : 'semanas'}`;
  const _S = window.mtSemanaAtiv; window.mtSemanaAtiv = function(){ const S = _S.apply(this, arguments); try{ if(S.metaSem) S.semanas = ritmo().semanas; }catch(e){} return S; };

  // ---------- janela ----------
  const _D = window.openAwDetalhe;
  window.openAwDetalhe = function(tipo){ if(tipo !== 'semanas') return _D.apply(this, arguments);
    const R = ritmo(), S = _S(), nome = { s:'no ritmo', f:'férias', n:'abaixo', '':'em andamento' };
    $('modal-inner').innerHTML = `<h3>Semanas no ritmo</h3><div class="rit-n"><b>${R.semanas}</b><span>${R.semanas === 1 ? 'semana seguida' : 'semanas seguidas'}<small>Melhor fase: ${tx(R.melhor)}</small></span></div>
      ${S.metaSem ? `<p class="integ-p">Uma semana está no ritmo quando você faz pelo menos <b>${S.metaSem}</b> dos ${S.plan} treinos do plano.</p>` : '<p class="integ-p">Monte um plano para começar a contar.</p>'}
      <div class="rit-l" role="list">${R.lista.slice().reverse().map(x => `<div role="listitem" class="rit-${x.v || 'a'}"><i aria-hidden="true"></i><span>${x.atual ? 'Esta' : mtFmtData(x.a)}</span><small>${nome[x.v]}</small></div>`).join('')}</div>
      <p class="integ-mini">Dia de descanso não quebra a contagem. Semana de férias não soma nem quebra. Treino a mais não adianta semana: descansar faz parte do ritmo.</p>
      <button class="btn btn-ghost btn-block" style="margin-top:12px" onclick="closeModal()">Fechar</button>`; $('modal-back').classList.add('on'); };

  // ---------- Início ----------
  function inicio(){
    const R = ritmo(), g = $('home-goal');
    if(g){ const w = document.createTreeWalker(g, NodeFilter.SHOW_TEXT); let n; while((n = w.nextNode())){ let t = n.nodeValue; t = t.replace(/\b\d+ dias? de sequência\.\s*/i, R.semanas >= 2 ? `${tx(R.semanas)} no ritmo. ` : '').replace(/mantendo a corrente/i, 'no seu ritmo'); if(t !== n.nodeValue) n.nodeValue = t; } }
    document.querySelectorAll('#scr-home button').forEach(b => { const w = document.createTreeWalker(b, NodeFilter.SHOW_TEXT); let n; while((n = w.nextNode())) if(/sem perder a sequência/.test(n.nodeValue)) n.nodeValue = n.nodeValue.replace('sem perder a sequência', 'sem perder o ritmo'); });
    const c = document.querySelector('#scr-home .si-cab'), v = document.getElementById('rit-inicio'); if(v) v.remove();
    if(c && R.melhor){ const p = c.parentElement, b = document.createElement('button'); b.type = 'button'; b.id = 'rit-inicio'; b.className = 'rit-i'; b.onclick = e => { e.stopPropagation(); openAwDetalhe('semanas'); };
      b.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12a8 8 0 0 1 13.7-5.6L20 8.500M20 4v4.500h-4.500M20 12a8 8 0 0 1-13.7 5.600L4 15.500M4 20v-4.500h4.500"/></svg><span>${R.semanas ? `<b>${tx(R.semanas)}</b> no ritmo` : 'Feche esta semana e comece uma nova fase'}</span><i aria-hidden="true">›</i>`; p.appendChild(b); }
  }
  // ---------- Progresso e computador ----------
  function progresso(){ const R = ritmo(); [['m-streak', R.semanas, 'Semanas no ritmo'], ['m-best', R.melhor, 'Melhor fase']].forEach(([id, n, t]) => { const v = $(id); if(!v) return; v.innerHTML = `${n}<small> sem</small>`; const c = v.closest('.stat-mini'), l = c && c.querySelector('.stat-mini-lbl'); if(l) l.textContent = t; if(c) c.onclick = () => openAwDetalhe('semanas'); }); }
  window.mtRitmoTelas = { inicio, progresso };
  mtGancho('renderHome', { depois(){ inicio(); mtLogo(inicio, 60); } }); mtGancho('renderPerf', { depois(){ progresso(); mtLogo(progresso, 60); } }); mtGancho('goTab', { depois(t){ setTimeout(t === 'perf' ? progresso : inicio, 90); } });
  const s = document.createElement('style'); s.textContent = `
.rit-i{display:flex;align-items:center;gap:9px;width:100%;min-height:44px;margin:8px 0 -6px;padding:6px 0 0;border:0;border-top:1px solid var(--border);background:none;color:var(--text-dim);font:inherit;font-size:14px;text-align:left;cursor:pointer}.rit-i b{color:var(--text)}.rit-i svg{width:19px;height:19px;flex:none;fill:none;stroke:var(--primary);stroke-width:2;stroke-linecap:round;stroke-linejoin:round}.rit-i i{margin-left:auto;font-style:normal;font-size:18px}
.rit-n{display:flex;align-items:center;gap:14px;margin:4px 0 12px}.rit-n>b{font-size:54px;line-height:1;font-weight:830;font-stretch:80%;color:var(--primary)}.rit-n span{font-size:16px;font-weight:650;line-height:1.3}.rit-n small{display:block;font-size:13px;font-weight:500;color:var(--text-dim)}
.rit-l{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px;margin:12px 0}.rit-l>div{border:1px solid var(--border);border-radius:12px;padding:9px 6px;text-align:center;font-size:13px;line-height:1.3}.rit-l i{display:block;height:6px;border-radius:9px;background:var(--border-strong);margin:0 6px 7px}.rit-l .rit-s i{background:var(--cheio,var(--primary))}.rit-l .rit-f i{background:var(--info,#62b7ea)}.rit-l small{display:block;color:var(--text-dim);font-size:12px}
.stat-mini-val>small{font-size:.6em;font-weight:600}`; document.head.appendChild(s);
})();
