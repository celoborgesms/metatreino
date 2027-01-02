// =====================================================================
// 2027.4 — LISTA CURTA DO TREINO (01/01/2027)
//  • Em Treinos, cada exercício ocupa uma linha: desenho, nome, séries e o que já foi feito. Tocar só mostra
//    (desenho, técnica, vídeo) e oferece "Trocar": o tempo não conta. Registrar é pelo Começar ou Continuar treino.
//  • Os cartões antigos continuam montados, sem aparecer: é deles que saem ordem, trocas e extras. Ação que só existia no cartão
//    (ex.: tirar um exercício extra) vira um botão na linha.
//  • Registrar por qualquer caminho (Início, aviso do descanso, assistente) abre a tela de treino.
// =====================================================================
(function(){
  if(typeof window === 'undefined' || typeof mtGancho !== 'function' || typeof window.mtTreinoTela !== 'function') return;
  const $i = id => document.getElementById(id), esc = t => mtEsc(String(t == null ? '' : t)), R = document.documentElement;
  const OK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5.5 12.5l4.2 4.2L18.5 7.5"/></svg>', VAI = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9.5 5.5L16 12l-6.5 6.5"/></svg>';
  const CONHECIDAS = /openSetLog\(|playExercise\(|openSwapExercise\(|openExProgress\(|mtFavAlternar\(|openExerciseSheet\(|mt358Execucao\(|mt354VideoExecucao/;
  const h0 = () => new Date().setHours(0, 0, 0, 0), series = id => ((state.progress || {})[id] || []).filter(x => x && x.date >= h0()).reduce((n, x) => n + (x.sets || []).length, 0);
  const idDe = c => c.dataset.ex || ((/openSetLog\(\s*'((?:[^'\\]|\\.)*)'/.exec((c.querySelector('[onclick*="openSetLog("]') || { getAttribute(){ return ''; } }).getAttribute('onclick')) || [])[1] || '').replace(/\\(.)/g, '$1');
  const liberado = () => !!$i('trc') && !$i('mt39-dia');
  const wkAtual = () => { try{ return String(_twk(currentSelectedWorkout(state.modules.lift))); }catch(e){ return ''; } };

  function monta(){
    const s = $i('session-detail-slot'), v = $i('tl-lista'); if(!s) return;
    const C = state.active === 'lift' ? [...s.querySelectorAll('.block .ex')].filter(idDe) : [];
    if(!C.length){ if(v) v.remove(); return; }
    const abre = liberado(); let feitos = 0; const J = [];
    C.forEach((c, k) => {
      const id = idDe(c), nome = nomeDoEx(id) || id, al = c.querySelector('.ex-desc b'), n = series(id), pl = seriesPlanejadas(id) || 0, im = c.querySelector('.exi-mini img'), js = esc(mtJsStr(id)), ok = n > 0; if(ok) feitos++;
      const ex = [...c.querySelectorAll('button[onclick],a[onclick]')].filter(b => !CONHECIDAS.test(b.getAttribute('onclick')) && b.textContent.trim());
      const st = ok ? (pl && n < pl ? `${n} de ${pl} séries` : n === 1 ? '1 série' : `${n} séries`) : '';
      J.push(`<li class="${ok ? 'ok' : ''}"><button type="button" class="tl-v" onclick="mtTL('${js}')" aria-label="${esc(nome)}${ok ? ', registrado: ' + st : ''}"><span class="tl-im">${im ? `<img src="${esc(im.getAttribute('src'))}" alt="" width="52" height="52" loading="lazy" decoding="async" onerror="this.remove()">` : ''}<i>${ok ? OK : k + 1}</i></span><span class="tl-t"><b>${esc(nome)}</b><small>${[al ? esc(al.textContent.trim()) : '', st && `<em>${st}</em>`].filter(Boolean).join(' · ')}</small></span><span class="tl-s">${VAI}</span></button>${ex.map(b => `<button type="button" class="tl-a" onclick="${esc(b.getAttribute('onclick'))}">${esc(b.textContent.trim())}</button>`).join('')}</li>`);
    });
    const h = `<div class="tl-c"><h3>Exercícios</h3><span>${abre || feitos ? `${feitos} de ${C.length} ${feitos === 1 ? 'feito' : 'feitos'}` : C.length}</span></div><ol>${J.join('')}</ol>`;
    let e = v; const and = s.querySelector(':scope>.tr-anda'), antes = and || s.querySelector(':scope>#mg-card') || s.querySelector(':scope>.block');
    if(!e){ e = document.createElement('section'); e.id = 'tl-lista'; e.className = 'card'; }
    if(antes && e.nextElementSibling !== antes) antes.before(e); else if(!antes && !e.parentNode) s.appendChild(e);
    if(e.__h !== h){ e.innerHTML = h; e.__h = h; }
    s.querySelectorAll(':scope>.block').forEach(b => b.classList.toggle('tl-some', !!b.querySelector('.ex')));
    const sv = [...s.querySelectorAll('button[onclick*="finishLiftWorkout("]')]; sv.forEach(b => b.classList.toggle('tl-some', !feitos || /registre ao menos/i.test(b.textContent)));
  }
  const tenta = () => { try{ monta(); R.classList.add('tl-on'); }catch(e){ R.classList.remove('tl-on'); const v = $i('tl-lista'); if(v) v.remove(); console.log('lista curta:', e); } };
  const logo = () => { tenta(); olha(); [0, 90].forEach(ms => setTimeout(tenta, ms)); };
  ['renderSessions', 'selectSession', 'mtTrocaAplicar'].forEach(f => { if(typeof window[f] === 'function') mtGancho(f, { depois:logo }); });
  mtGancho('goTab', { depois(t){ if(t === 'sessions') logo(); } });

  // a página troca partes dela depois (dia liberado, treino pulado, extra): a lista acompanha
  let ag = 0, olho = null;
  const olha = () => { const s = $i('session-detail-slot'); if(!s || olho === s) return; olho = s; new MutationObserver(() => { if(ag) return; ag = setTimeout(() => { ag = 0; tenta(); }, 60); }).observe(s, { childList:true }); };
  window.mtTL = function(id){
    (window.openExerciseSheet || playExercise)(nomeDoEx(id) || id, id);
    const poe = () => { const m = $i('modal-inner'), b = $i('modal-back'); if(!m || !b || !b.classList.contains('on') || $i('tl-trocar') || series(id)) return;   // já tem série hoje: trocar apagaria o sentido do registro
      const f = [...m.querySelectorAll('button')].filter(x => /^\s*Fechar\s*$/.test(x.textContent)).pop(); if(!f) return;
      const t = document.createElement('button'); t.type = 'button'; t.id = 'tl-trocar'; t.className = 'btn btn-ghost btn-block'; t.textContent = 'Trocar exercício'; t.onclick = () => openSwapExercise(id); f.before(t); };
    poe(); setTimeout(poe, 120);
  };

  // um caminho só para registrar
  const reg0 = window.openSetLog;
  window.openSetLog = function(id){
    if(!mtTT.aberto() && state.active === 'lift'){ try{ const s = $i('scr-sessions'); if(s && !s.classList.contains('active')) goTab('sessions'); if(liberado() && [...document.querySelectorAll('#session-detail-slot .block .ex')].some(c => idDe(c) === id)) return mtTreinoTela(wkAtual(), id); }catch(e){ console.log('registrar:', e); } }
    else mtTT.segue(id);   // par combinado: "Ir para…" muda de exercício dentro da própria tela
    return reg0.apply(this, arguments);
  };

  // "Começar/Continuar treino" do Início já entra na tela de treino
  const hoje0 = window.mtHojeComeca;
  if(typeof hoje0 === 'function') window.mtHojeComeca = function(m){ const r = hoje0.apply(this, arguments); if(m === 'lift') setTimeout(() => { const s = $i('scr-sessions'), b = $i('modal-back'); if(s && s.classList.contains('active') && !(b && b.classList.contains('on')) && !mtTT.aberto() && liberado() && $i('tl-lista')) mtTreinoTela(wkAtual()); }, 160); return r; };

  const st = document.createElement('style'); st.id = 'rc3702b'; st.textContent = `
.tl-on #session-detail-slot>.tl-some,.tl-on #session-detail-slot .tl-some[onclick],.tl-on #session-detail-slot>#tl-lista~.tr-anda{display:none!important}
#tl-lista{padding:14px 14px 6px;margin:14px 0 12px}.tl-c{display:flex;justify-content:space-between;align-items:baseline;margin-bottom:4px}.tl-c h3{margin:0;font-size:17px;color:var(--text-strong)}.tl-c span{font-size:13.5px;color:var(--text-dim)}
#tl-lista ol{list-style:none;margin:0;padding:0}#tl-lista li{display:flex;align-items:center;gap:8px;border-top:1px solid var(--border)}#tl-lista li:first-child{border-top:0}
.tl-v{flex:1;min-width:0;display:flex;align-items:center;gap:12px;min-height:70px;padding:8px 0;border:0;background:none;color:var(--text);font:inherit;text-align:left;cursor:pointer}
.tl-im{position:relative;flex:none;width:52px;height:52px;border-radius:12px;background:var(--surface-2)}.tl-im img{display:block;width:52px;height:52px;border-radius:12px;object-fit:cover}.tl-im i{position:absolute;left:-5px;top:-5px;min-width:22px;height:22px;border-radius:50%;box-sizing:border-box;display:grid;place-items:center;font-style:normal;font-size:12px;font-weight:800;background:var(--bg-2);color:var(--text-strong);border:1.5px solid var(--border-strong)}
.tl-im:not(:has(img)) i{left:15px;top:15px}#tl-lista .ok .tl-im i{background:var(--primary);border-color:var(--primary)}.tl-im i svg{width:14px;height:14px;fill:none;stroke:#17130a;stroke-width:3;stroke-linecap:round;stroke-linejoin:round}html.tema-claro .tl-im i svg{stroke:#fff}
.tl-t{flex:1;min-width:0}.tl-t b,.tl-t small{display:block}.tl-t b{font-size:16px;line-height:1.25;color:var(--text-strong)}.tl-t small{margin-top:2px;font-size:13.5px;color:var(--text-dim)}.tl-t em{font-style:normal;color:var(--primary-2,var(--primary));font-weight:700}
.tl-s svg{display:block;width:20px;height:20px;fill:none;stroke:var(--text-dim);stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round}
#tl-trocar{margin-bottom:8px!important}body:has(#rest-timer-banner.min) .mt311-sem{padding-bottom:64px}
.mt311-sem-mais{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:12px}.mt311-sem-mais .btn{min-height:46px;font-size:14px;padding:6px 8px}
.tl-a{flex:none;min-height:44px;padding:0 12px;border:1px solid var(--border-strong);border-radius:12px;background:none;color:var(--text);font:inherit;font-size:13.5px;font-weight:700;cursor:pointer}`;
  document.head.appendChild(st);
})();
