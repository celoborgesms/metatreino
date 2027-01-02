// =====================================================================
// 2027.4 — TELA DE TREINO: um exercício por vez (01/01/2027)
//  • "Começar treino" (ou "Continuar") abre o primeiro exercício que falta: desenho, séries, descanso e "Próximo" na mesma tela.
//  • É o MESMO registro de séries de sempre, com outra apresentação: o que é salvo, a carga sugerida, o descanso, o som, a notificação,
//    a retomada e o esforço no fim não mudam.
//  • O descanso fica sempre no rodapé e diz o que vem depois: a próxima série ou o próximo exercício.
//  • O Voltar do celular, com o teclado de números aberto, fecha só o teclado.
//  • Série não confirmada (✓) não é salva. Sair guarda as confirmadas; "Continuar" volta ao ponto certo.
// =====================================================================
(function(){
  if(typeof window === 'undefined' || typeof mtGancho !== 'function' || typeof window.openSetLog !== 'function') return;
  const $i = id => document.getElementById(id), esc = t => mtEsc(String(t == null ? '' : t)), svg = d => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
  const SETA = '<path d="M14.5 5.5L8 12l6.5 6.5"/>', X = '<path d="M6 6l12 12M18 6L6 18"/>';
  let T = null;   // { wk, L:[{id, nome, alvo}], i, fora }
  const mi = () => $i('modal-inner'), aberta = () => { const b = $i('modal-back'); return !!(b && b.classList.contains('on')); };
  const h0 = () => new Date().setHours(0, 0, 0, 0);
  const salvas = id => ((state.progress || {})[id] || []).filter(x => x && x.date >= h0()).reduce((n, x) => n + (x.sets || []).length, 0);
  const meu = () => T && T.L[T.i], atual = () => T && typeof curLog !== 'undefined' && curLog && meu() && curLog.exId === meu().id ? curLog : null;
  const confirmadas = () => { const c = atual(); return c ? (c.feitas || []).filter(Boolean).length : 0; };
  const feito = e => salvas(e.id) > 0;

  // 2027.5: a ordem é uma lista só (state.treinoOrdem[treino].l), a mesma na página e aqui. Quem não mexeu segue a ordem do plano
  // (ou a que tinha escolhido no antigo "Organizar"). Exercício trocado
  // fica no lugar do antigo; exercício novo entra no fim.
  function ordena(L, id){ try{ const o = (state.treinoOrdem || {})[String(_twk(currentSelectedWorkout(state.modules.lift)))], l = o && o.l; if(!Array.isArray(l) || !l.length) return L; const ha = L.map(id), vago = l.filter(x => !ha.includes(x)), lugar = {}; ha.filter(x => !l.includes(x)).forEach((x, i) => { lugar[x] = i < vago.length ? l.indexOf(vago[i]) : 1e6; }); const p = x => { const k = id(x); return k in lugar ? lugar[k] : l.indexOf(k); }; return L.map((x, i) => [x, i]).sort((a, b) => p(a[0]) - p(b[0]) || a[1] - b[1]).map(x => x[0]); }catch(e){ return L; } }
  // ordem e nomes: os que estão na tela (já com trocas, extras e ordem pessoal)
  function lista(){
    const L = [], ja = new Set();
    document.querySelectorAll('#scr-sessions [onclick*="openSetLog("]').forEach(b => {
      const m = /openSetLog\(\s*'((?:[^'\\]|\\.)*)'/.exec(b.getAttribute('onclick') || ''), id = m && m[1].replace(/\\(.)/g, '$1'); if(!id || ja.has(id)) return; ja.add(id);
      const c = b.closest('.ex'), al = c && c.querySelector('.ex-desc b'); L.push({ id, nome:nomeDoEx(id) || id, alvo:al ? al.textContent.trim() : '' }); });
    return ordena(L, e => e.id);
  }
  function tempo(){ try{ const s = mtSessao(); return s ? _tsFmt(mtSessaoTempos(s).efetivo).replace(/^(\d+)m (\d+)s$/, '$1:$2') + (s.pausadoDesde ? ' ⏸' : '') : ''; }catch(e){ return ''; } }

  window.mtTreinoTela = function(wk, id){
    const L = lista(); if(!L.length) return toast('Não há exercícios para registrar neste dia.');
    let i = id ? L.findIndex(e => e.id === id) : -1;
    if(i < 0){ const u = ultimo(wk), k = L.findIndex(e => e.id === u); i = k >= 0 && salvas(u) < (seriesPlanejadas(u) || 1) ? k : L.findIndex((e, j) => j > k && !feito(e)); if(i < 0) i = L.findIndex(e => !feito(e)); }   // de onde parou
    if(i < 0) i = 0;
    T = { wk, L, i }; try{ if(!mtSessao()){ mtSessaoIniciar(wk, Date.now(), 'manual'); } else if(mtSessao().pausadoDesde) mtSessaoContinuar(true); }catch(e){}
    abre();
  };
  const CH = 'mt_tt_ultimo';   // só neste aparelho: em que exercício a pessoa estava hoje
  function ultimo(wk){ try{ const u = JSON.parse(localStorage.getItem(CH) || 'null'); return u && u.d === h0() && u.wk === wk ? u.id : ''; }catch(e){ return ''; } }
  function guardaPonto(){ try{ localStorage.setItem(CH, JSON.stringify({ d:h0(), wk:T.wk, id:meu().id })); }catch(x){} }
  function abre(){ const e = meu(); if(!e) return; guardaPonto(); document.body.classList.add('tt-on'); openSetLog(e.id, e.nome); if(!aberta()){ solta(); return; } completa(); veste(); const m = mi(); if(m) m.scrollTop = 0; }
  // voltou a um exercício pela metade: as séries que faltam do plano reaparecem, sem confirmar (só a confirmada é salva)
  function completa(){ try{ const c = atual(), S = c && c.entry.sets, n = c ? Math.min(6, seriesPlanejadas(c.exId) || 0) : 0; if(!S || !S.length || S.length >= n || !confirmadas()) return; const u = S[S.length - 1];
    while(S.length < n){ S.push({ peso:+u.peso || 0, reps:u.reps, __pre:true }); c.feitas.push(false); } renderSetLogModal(); }catch(e){ console.log('séries que faltam:', e); } }
  // saiu sem nenhuma série hoje: o tempo volta a zero sozinho
  function zera(){ try{ const s = mtSessao(); if(!s || Object.values(state.progress || {}).some(L => (L || []).some(x => x && x.date >= h0() && (x.sets || []).length))) return; state.liftSessao = null; saveData(); _tsAtualiza(); }catch(e){ console.log('tempo sem séries:', e); } }
  function solta(){ if(T) setTimeout(() => { if(!T) zera(); }, 160); T = null; document.body.classList.remove('tt-on'); const m = mi(); if(m) m.classList.remove('tt'); }
  // guarda as séries confirmadas do exercício aberto e fecha o registro dele
  function guarda(){ calado = Date.now() + 900; const c = atual(); if(!c) return; closeSetLog(confirmadas() > 0); }
  let indo = false;
  function vaiPara(i){ if(!T || indo || i < 0 || i >= T.L.length || i === T.i) return; indo = true; const t = T; document.body.classList.add('tt-indo'); guarda(); setTimeout(() => { indo = false; document.body.classList.remove('tt-indo'); if(T && T !== t) return; if(aberta() && atual()) return; T = t; T.i = i; abre(); }, 90); }
  window.mtTT = {
    aberto:() => !!T, ordena, ponto:() => T && meu() ? { wk:T.wk, id:meu().id } : null,
    segue(id){ const k = T ? T.L.findIndex(e => e.id === id) : -1; if(k >= 0 && k !== T.i){ T.i = k; guardaPonto(); } },
    vai:vaiPara, prox(){ if(!T) return; const f = T.L.findIndex((e, k) => k > T.i && !feito(e)); vaiPara(f >= 0 ? f : T.i + 1); },
    falta(){ const k = T.L.findIndex((e, j) => j !== T.i && !feito(e)); if(k >= 0) vaiPara(k); },
    sai(){ const t = T; indo = true; guarda(); setTimeout(() => { indo = false; if(aberta() && T === t && atual()) return; solta(); if(aberta()) closeModal(); goTab('sessions'); }, 90); },
    fim(){ const wk = T.wk; indo = true; guarda(); setTimeout(() => { indo = false; solta(); if(aberta()) closeModal(); goTab('sessions'); setTimeout(() => finishLiftWorkout(wk), 120); }, 120); },
    como(){ const e = meu(); T.fora = 'como'; (window.openExerciseSheet || playExercise)(e.nome, e.id); mi().classList.remove('tt'); },
    troca(){ const e = meu(); if(confirmadas()) return toast('Você já confirmou séries deste exercício. Para trocar, apague-as ou siga para o próximo.'); indo = true; closeSetLog(false); setTimeout(() => { indo = false; T.fora = 'troca'; document.body.classList.remove('tt-on'); openSwapExercise(e.id); const m = mi(); if(m) m.classList.remove('tt'); }, 90); },
    volta(){ if(!T) return; const f = T.fora; T.fora = ''; if(f === 'troca'){ const n = T.i; goTab('sessions'); setTimeout(() => { if(!T) return; const L = lista(); if(!L.length) return solta(); T.L = L; T.i = Math.min(n, L.length - 1); abre(); }, 160); } else abre(); }
  };

  // avisos que repetem o que a tela já mostra (série salva, grupo concluído) ficam de fora enquanto ela está aberta
  let calado = 0; const toast0 = window.toast;
  if(typeof toast0 === 'function') window.toast = function(t){ if((T || Date.now() < calado) && /^\W*Série salva|conclu[ií]d[oa]s? · seguindo para/i.test(String(t).replace(/<[^>]*>/g, '').trim())) return; return toast0.apply(this, arguments); };
  // ---------- apresentação ----------
  function veste(){
    const m = mi(), c = atual(); if(!m) return; if(!c || !$i('rt-dock')){ m.classList.remove('tt'); return; }
    m.classList.add('tt'); const e = meu(), n = T.L.length;
    let cab = m.querySelector('.tt-cab');
    if(!cab){ cab = document.createElement('div'); cab.className = 'tt-cab'; m.prepend(cab); }
    const hc = `<div class="tt-l1"><button type="button" class="tt-b" onclick="mtTT.sai()" aria-label="Sair da tela de treino. As séries confirmadas ficam salvas">${svg(X)}</button><span>Exercício <b>${T.i + 1}</b> de ${n}</span><span class="tt-tempo" aria-label="Tempo de treino">${tempo()}</span></div>
      <div class="tt-passos">${T.L.map((x, k) => `<button type="button" class="${k === T.i ? 'on' : ''}${feito(x) || (k === T.i && confirmadas()) ? ' ok' : ''}" onclick="mtTT.vai(${k})" aria-label="${esc(x.nome)}${feito(x) ? ', registrado' : ''}"${k === T.i ? ' aria-current="step"' : ''}><i></i></button>`).join('')}</div>`;
    if(cab.__h !== hc){ cab.innerHTML = hc; cab.__h = hc; }
    let f = m.querySelector('.tt-fig'); if(f && f.__id !== e.id){ f.remove(); f = null; }
    if(!f){ let fig = ''; try{ fig = mt3617.painel(e.nome, e.id); }catch(x){} f = document.createElement('div'); f.className = 'tt-fig' + (fig ? '' : ' sem'); f.__id = e.id;
      f.innerHTML = `${fig}<div class="tt-nl"><div class="tt-nome"><h2>${esc(e.nome)}</h2><small>${[esc(e.alvo), descanso(e.id)].filter(Boolean).join(' · ')}</small></div><div class="tt-ac"><button type="button" onclick="mtTT.como()">Técnica</button><button type="button" onclick="mtTT.troca()">Trocar</button></div></div>`; cab.after(f); }
    m.querySelectorAll(':scope>.mt3510-dica').forEach(d => { if(d.__tt) return; d.__tt = 1; d.addEventListener('click', () => d.classList.toggle('tt-ab')); });
    const pe = m.querySelector('.jan-pe'), d = $i('rt-dock');
    if(pe){
      if(d.parentNode !== pe) pe.prepend(d);
      const nv = pe.querySelector('[onclick="addSet()"]'); if(nv) pe.before(nv);   // "Nova série" fica junto das séries
      let r = pe.querySelector('.tt-pe'); if(!r){ r = document.createElement('div'); r.className = 'tt-pe'; pe.appendChild(r); }
      const total = (c.entry.sets || []).length, ok = confirmadas(), tudo = total > 0 && ok >= total, faltam = T.L.filter((x, k) => k !== T.i && !feito(x)).length, ult = T.i === n - 1;
      let hp = `<button type="button" class="tt-ant" onclick="mtTT.vai(${T.i - 1})" ${T.i ? '' : 'disabled'} aria-label="Exercício anterior">${svg(SETA)}</button>`;
      if(!faltam) hp += `<button type="button" class="tt-px${tudo ? ' pronto' : ''}" onclick="mtTT.fim()">Concluir treino</button>`;
      else if(ult) hp += `<button type="button" class="tt-px sec" onclick="mtTT.fim()">Concluir</button><button type="button" class="tt-px${tudo ? ' pronto' : ''}" onclick="mtTT.falta()">${faltam === 1 ? 'Falta 1 exercício' : `Faltam ${faltam} exercícios`}</button>`;
      else hp += `<button type="button" class="tt-px${tudo ? ' pronto' : ''}" onclick="mtTT.prox()">${ok ? 'Próximo exercício' : 'Pular por agora'}</button>`;
      if(r.__h !== hp){ r.innerHTML = hp; r.__h = hp; }
    }
  }
  function descanso(id){ try{ return 'descanso\u00a0' + fmtTempo(descansoDoExercicio(id)); }catch(e){ return ''; } }
  const veste2 = () => { if(!T || T.fora) return; try{ veste(); }catch(e){ console.log('tela de treino:', e); } };
  mtGancho('renderSetLogModal', { depois(){ if(!T) return; veste2(); [0, 50, 120].forEach(ms => setTimeout(veste2, ms)); } });
  // fechou por outro caminho (✕ de outra janela, Voltar do celular): volta para o exercício ou sai da tela de treino
  mtGancho('closeModal', { depois(){ if(!T || indo) return; const t = T; setTimeout(() => { if(T !== t || indo || aberta()) return; if(T.fora) mtTT.volta(); else { solta(); const s = document.querySelector('.screen.active'); if(s && s.id === 'scr-sessions') renderSessions(); } }, 60); } });
  setInterval(() => { if(!T || document.hidden) return; const e = document.querySelector('.tt .tt-tempo'); if(e){ const v = tempo(); if(e.textContent !== v) e.textContent = v; } }, 1000);
  // o descanso diz o que vem depois
  if(typeof _rtProx === 'function'){ const px0 = _rtProx; window._rtProx = function(){
    try{ const c = atual(); if(c && c.entry.sets.length && confirmadas() >= c.entry.sets.length){ const p = T.L.find((e, k) => k > T.i && !feito(e)) || T.L.find((e, k) => k !== T.i && !feito(e)); return p ? `Depois: ${esc(p.nome)}` : 'Última série feita'; }
      if(c) return `Próxima: série ${confirmadas() + 1} de ${Math.max(c.entry.sets.length, 1)}`; }catch(e){}
    return px0.apply(this, arguments); }; }

  // ---------- série confirmada sempre começa o descanso (2027.5.1) ----------
  // antes a última série de cada exercício não começava. Ficam de fora: o 1º do bi-set (descansa depois do par) e a última série do treino
  if(typeof window.concluirSerie === 'function'){ const c0 = window.concluirSerie; window.concluirSerie = function(i){
    const ok = () => { const c = atual(); return !!(c && (c.feitas || [])[i]); }, id = atual() && atual().exId, era = ok(), r = c0.apply(this, arguments);
    if(id && !era) setTimeout(() => { try{
      const c = atual(); if(!c || c.exId !== id || !ok() || (typeof restTimerInt !== 'undefined' && restTimerInt)) return;
      const bi = typeof mtBiPar === 'function' && mtBiPar(id); if(bi && bi.papel === 'primeiro') return;
      if(T && confirmadas() >= c.entry.sets.length && !T.L.some((e, k) => k !== T.i && !feito(e))) return;
      const s = +descansoDoExercicio(id) || 0; if(s > 0) startRestTimer(s, c.exName);
    }catch(e){ console.log('descanso da série:', e); } }, 60);
    return r; }; }

  // ---------- zerar o treino de hoje: só o tempo, ou tudo ----------
  // séries já fechadas num treino salvo (com sid) não entram: essas se apagam pelo Histórico
  const deHoje = () => Object.entries(state.progress || {}).map(([id, L]) => [id, (L || []).filter(x => x && x.date >= h0() && !x.sid && (x.sets || []).length)]).filter(x => x[1].length);
  window.mtTreinoZerar = function(){
    const H = deHoje(), n = H.reduce((a, x) => a + x[1].reduce((b, y) => b + y.sets.length, 0), 0), m = mi(), b = $i('modal-back'); if(!m || !b) return;
    m.classList.remove('modal-video', 'modal-ex');
    m.innerHTML = `<h3>Zerar o treino de hoje?</h3><p style="margin:0 0 14px;line-height:1.5;color:var(--text-dim)">${n ? `Você registrou ${n} ${n === 1 ? 'série' : 'séries'} em ${H.length} ${H.length === 1 ? 'exercício' : 'exercícios'} hoje. Seus treinos de outros dias não mudam.` : 'Ainda não há séries registradas hoje.'}</p>
      ${n ? `<button type="button" class="btn btn-block tt-apaga" onclick="mtTreinoZera(true)">Apagar ${n === 1 ? 'a série' : `as ${n} séries`} e começar do zero</button>` : ''}
      <button type="button" class="btn ${n ? 'btn-ghost' : 'btn-primary'} btn-block" style="margin-top:8px" onclick="mtTreinoZera(false)">Zerar só o tempo</button>
      <button type="button" class="btn btn-ghost btn-block" style="margin-top:8px" onclick="closeModal()">Cancelar</button>`;
    b.classList.add('on');
  };
  window.mtTreinoZera = function(tudo){
    try{
      if(tudo) deHoje().forEach(([id, L]) => { const S = new Set(L); state.progress[id] = state.progress[id].filter(x => !S.has(x)); if(!state.progress[id].length) delete state.progress[id]; });
      if(tudo && typeof mtPrRecalcularTudo === 'function') mtPrRecalcularTudo();
      state.liftSessao = null; try{ localStorage.removeItem(CH); }catch(e){} if(typeof restTimerInt !== 'undefined' && restTimerInt) stopRestTimer();
      saveData(); closeModal(); goTab('sessions'); toast(tudo ? 'Treino de hoje zerado. Pode começar de novo.' : 'Tempo zerado. As séries continuam salvas.');
    }catch(e){ console.log('zerar treino:', e); toast('Não consegui zerar agora. Nada foi apagado do histórico.'); }
  };

  // ---------- entrada: dentro da barra de tempo do treino ----------
  if(typeof _mtTreinoBarra === 'function'){ const b0 = _mtTreinoBarra; window._mtTreinoBarra = function(w){
    const h = b0.apply(this, arguments);
    try{ const wk = String(_twk(w)).replace(/['\\]/g, ''), E = (w && w.exercises) || [], n = E.filter(e => salvas(e.id) > 0).length, s = mtSessao(); if(!E.length) return h;
      const t = n >= E.length ? 'Rever o treino' : n || s ? 'Continuar treino' : 'Começar treino', sub = n >= E.length ? '' : n ? ` · ${n} de ${E.length}` : '';
      return h.replace(/<button[^>]*trc-org[\s\S]*?<\/button>/, n || s ? '<button type="button" class="trc-b tt-zera" onclick="mtTreinoZerar()">Zerar treino</button>' : '').replace(/<\/div>\s*$/, `<button type="button" class="tt-ir" onclick="mtTreinoTela('${wk}')">${t}${sub}</button></div>`).replace('class="trc"', `class="trc${s ? '' : ' tt-novo'}"`);
    }catch(e){ return h; } }; }

  // Voltar do celular com o teclado de números aberto: fecha só o teclado (antes fechava o registro inteiro)
  const fecha0 = window.closeModal;
  window.closeModal = function(){
    const e = window.event; if(!(e && e.type === 'popstate' && document.documentElement.classList.contains('nr-aberta') && aberta())) return fecha0.apply(this, arguments);
    nrFechar(); $i('modal-back').classList.add('on');   // a janela continua aberta e volta a registrar o Voltar
  };

  const st = document.createElement('style'); st.id = 'rc3702a'; st.textContent = `
.trc .tt-ir{grid-column:1/-1;order:9;min-height:54px;border:0;border-radius:16px;background:var(--cheio,var(--primary));color:var(--on-primary,#111);font:inherit;font-size:17px;font-weight:800;cursor:pointer}
.trc.tt-novo .trc-t+.trc-b{display:none}.trc.tt-novo .trc-t{grid-column:span 4!important}.trc.tt-novo .trc-t:not(:has(~.tt-zera)){grid-column:1/-1!important}.trc .tt-zera{grid-column:span 2;min-height:42px;margin:0;padding:6px 4px;font-size:13px;border-radius:12px}.trc:not(.tt-novo) .tt-zera{grid-column:1/-1}.trc .mt354-sessao-reiniciar,.trc .mt356-encerrar{display:none!important}
#modal-back:has(>#modal-inner.tt){padding:0!important;align-items:stretch!important}#modal-inner .tt-apaga{background:var(--danger);color:#1c0506;border:0;font-weight:800}html.tema-claro #modal-inner .tt-apaga{color:#fff}
body.tt-indo #modal-back{display:flex!important;opacity:1!important;visibility:visible!important}
html #modal-inner.tt{width:100%;max-width:560px;margin:0 auto;height:100dvh;max-height:none!important;min-height:0;border-radius:0!important;border:0!important;animation:none!important;display:flex;flex-direction:column;padding-top:0;padding-bottom:0;box-sizing:border-box}
.tt>*{flex:none}.tt>.jan-topo,.tt>h3,.tt #sl-copia,.tt .sl-auto,.tt .jan-pe>.row,.tt>.mt62-so,.tt>p:has(.sl-prog),.tt .exm-t,.tt .exi figcaption{display:none!important}
.tt-cab{position:sticky;top:0;z-index:7;margin:0 -20px 10px!important;padding:calc(6px + env(safe-area-inset-top,0px)) 14px 8px;background:var(--t-modal,var(--bg-2))}
.tt-l1{display:grid;grid-template-columns:44px 1fr auto;align-items:center;gap:6px;font-size:15px;color:var(--text-dim)}.tt-l1 b{color:var(--text-strong)}.tt-l1>span:nth-child(2){text-align:center;padding-left:20px}
.tt-b,.tt-ant{width:44px;height:44px;border:0;border-radius:50%;background:none;color:var(--text);display:grid;place-items:center;padding:0;cursor:pointer}.tt-b svg,.tt-ant svg{width:24px;height:24px;fill:none;stroke:currentColor;stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round}
.tt-tempo{min-width:64px;text-align:right;font-size:17px;font-weight:800;color:var(--text-strong);font-variant-numeric:tabular-nums}
.tt-passos{display:flex;gap:5px}.tt-passos button{flex:1;min-width:0;height:26px;padding:0;border:0;background:none;cursor:pointer;display:grid;align-items:center}.tt-passos i{display:block;height:5px;border-radius:9px;background:var(--border-strong);opacity:.6}.tt-passos .ok i{background:var(--primary);opacity:1}.tt-passos .on i{height:8px;opacity:1;box-shadow:0 0 0 2px var(--t-modal,var(--bg-2)),0 0 0 3.5px var(--primary)}
.tt-fig{margin-bottom:12px}.tt-fig .exi{margin:0 0 12px;border-radius:18px;overflow:hidden}.tt-fig .exm-q{max-height:min(21vh,190px)}.tt-fig .exi:not(.exm){background:#d8f0fb}.tt-fig .exi:not(.exm) .exi-par,.tt-fig .exi:not(.exm) .exi-par>div{height:min(21vh,190px)!important;aspect-ratio:auto!important;min-height:0}.tt-fig .exi:not(.exm) img{height:100%!important;width:100%!important;aspect-ratio:auto!important;object-fit:contain}
.tt-nome h2{margin:0;font-size:20px;line-height:1.2;color:var(--text-strong)}.tt-nome small{display:block;margin-top:3px;font-size:14px;color:var(--text-dim)}
.tt-nl{display:flex;align-items:center;gap:10px}.tt-nome{flex:1;min-width:0}.tt-ac{display:flex;gap:6px;flex:none}.tt-ac button{min-height:44px;padding:0 13px;border-radius:14px;border:1px solid var(--border-strong);background:none;color:var(--text);font:inherit;font-size:14px;font-weight:700;cursor:pointer}
.tt>.jan-pe{margin-top:auto;position:sticky;bottom:0;flex-direction:column!important;padding:10px 16px calc(12px + env(safe-area-inset-bottom,0px))!important}.tt>.jan-pe>*{width:100%!important;flex:none!important}
.tt-pe{display:flex;gap:10px;align-items:center}.tt-ant{flex:none;width:54px;height:54px;border-radius:16px;background:var(--surface-2)}.tt-ant:disabled{opacity:.35}
.tt-px{flex:1;min-height:54px;padding:0 10px;border:1px solid var(--border-strong);border-radius:16px;background:var(--surface-2);color:var(--text-strong);font:inherit;font-size:16.5px;font-weight:800;cursor:pointer}.tt-px.pronto{background:var(--cheio,var(--primary));border-color:transparent;color:var(--on-primary,#111)}.tt-px.sec{flex:.7}
.tt .rc29-prox .set-ok[aria-pressed=false]{background:none!important;border:2px solid var(--primary)!important;color:var(--primary)!important}
.tt #rt-dock>.rt2{width:100%!important;max-width:none!important;box-sizing:border-box}
.tt #rt-dock{position:static!important;margin:0!important;padding:0!important}
.tt>.mt3510-dica{padding:10px 12px!important;margin-bottom:8px!important;cursor:pointer}.tt>.mt3510-dica:not(.tt-ab) .card-sub{display:-webkit-box;-webkit-line-clamp:1;-webkit-box-orient:vertical;overflow:hidden}
.tt>[onclick="addSet()"]{min-height:44px;margin:8px 0 12px!important}
@media(max-width:350px){.tt-nl{flex-wrap:wrap}.tt-nome{flex:1 0 100%}}
@media(max-height:640px){.tt-fig .exi{display:none}}`;
  document.head.appendChild(st);
})();
