// =====================================================================
// RC 36.61 — NAVEGAÇÃO. Teste: testes/ia/rc3661_navegacao.py
//  1) Tocar de novo na aba em que já está: volta ao topo, sem redesenhar a tela.
//  2) Descanso: faltando 20 s, um aviso ao lado do cronômetro conta 5 s ("Voltando ao treino em 5 s", com "Ficar aqui"); aos 15 s a pessoa
//     volta ao registro de séries, uma vez por descanso. Com o descanso pausado, nada acontece. Escrevendo, com formulário preenchido ou
//     numa janela que espera resposta (esforço do treino, salvar, confirmar), a janela nunca é fechada: o aviso só mostra quanto falta.
//  3) Sino e Assistente: com notificação não lida, abrem em Notificações.
//  4) Janela aberta por uma notificação: ao fechar (✕, Fechar ou o Voltar do Android), volta para Notificações, no mesmo ponto da lista.
// =====================================================================
(function(){
  if(typeof window === 'undefined' || typeof document === 'undefined') return;
  const $i = id => document.getElementById(id), mb = () => $i('modal-back'), aberta = () => { const b = mb(); return !!(b && b.classList.contains('on')); };
  const calmo = () => !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);

  // ---------- 1) mesma aba: topo ----------
  const PRINCIPAL = { home:['scr-home'], sessions:['scr-sessions'], challenges:['scr-challenges'], progress:['scr-perf', 'scr-history'], profile:['scr-profile'] };
  document.addEventListener('click', e => {
    const b = e.target && e.target.closest && e.target.closest('#tabbar .tab'); if(!b || !b.classList.contains('active')) return;
    const s = document.querySelector('.screen.active'), L = PRINCIPAL[b.dataset.tab]; if(!s || !L || !L.includes(s.id)) return;   // Biblioteca e Plano ficam dentro de Treinos: ali o toque volta para Treinos, como antes
    if(s.id === 'scr-profile'){ const v = $i('cfg-vista'); if((s.dataset.vista && s.dataset.vista !== 'pf') || (v && v.dataset.sec)) return; }   // Configurações: volta para o Perfil, como antes
    if(document.documentElement.classList.contains('mt-editando')) return;
    e.preventDefault(); e.stopImmediatePropagation();
    if(aberta()) closeModal();
    if(scrollY > 0) window.scrollTo({ top:0, behavior: calmo() ? 'auto' : 'smooth' });
  }, true);

  // ---------- 2) descanso: volta ao registro ----------
  const FALTAM = 15, AVISO = 5; let voltou = false, sujo = null, devendo = 0, sai = 0, faixa = null;
  // formulário mexido: guarda a janela ou a tela em que a pessoa digitou e ainda não saiu
  document.addEventListener('input', e => { const t = e.target; if(!t || !t.matches || !t.matches('input:not([type=checkbox]):not([type=radio]):not([type=range]):not([type=search]),textarea,select')) return; const m = t.closest('#modal-inner'); sujo = m ? { m:1, h:m.firstElementChild } : { s:t.closest('.screen') }; }, true);
  // janela que espera uma resposta: fechar perderia o que a pessoa ia informar
  const ESPERA = '.rpe,input:not([type=search]):not([type=range]):not([type=hidden]),textarea,select,[onclick*="onfirm"],[onclick*="salva" i],[onclick*="save"],[onclick*="exclu" i],[onclick*="apaga" i]';
  function ocupado(){
    const mi = $i('modal-inner'); if(aberta() && !$i('rt-dock') && mi && [...mi.querySelectorAll(ESPERA)].some(e => e.offsetParent)) return true;
    const a = document.activeElement; if(a && a.matches('textarea,input:not([type=checkbox]):not([type=radio]):not([type=button])') && (String(a.value || '').trim() || document.documentElement.classList.contains('jan-teclado'))) return true;
    if($i('mt-perg') || $i('mt358-sheet') || document.querySelector('#building-ov.on,#mt-monta-ov,.sa-stage,.sa-intro,.fv-full,#nr-fundo.on,#mc-fundo.on') || document.documentElement.classList.contains('mt-editando')) return true;
    const s = document.querySelector('.screen.active'); if(s && /scr-(runlog|quiz|setup|admin|auth)/.test(s.id)) return true;
    if(sujo && sujo.m) return aberta() && !!sujo.h && sujo.h.isConnected; if(sujo && sujo.s) return s === sujo.s && [...s.querySelectorAll('input,textarea')].some(x => x.offsetParent && x.type !== 'checkbox' && x.type !== 'radio' && x.value !== x.defaultValue);
    return false;
  }
  const noRegistro = () => aberta() && !!$i('rt-dock');
  // o exercício do descanso; depois de reabrir o app só sobra o nome dele
  function exercicio(){
    try{ if(_rtEx && _rtEx.id) return _rtEx; const n = (_rtEx && _rtEx.name) || restNomeEx; if(!n) return null;
      const L = [].concat(...((((state.modules || {}).lift || {}).plan || {}).workouts || []).map(w => w.exercises || []), typeof extrasDeHoje === 'function' ? extrasDeHoje() : []), x = L.find(e => e && e.name === n); return x ? { id:x.id, name:x.name } : null; }catch(e){ return null; }
  }
  function volta(ex){
    voltou = true; tira(); const s = document.querySelector('.screen.active');
    try{
      if(aberta()){ window.mtSeguraFundo && mtSeguraFundo(); origem = null; closeModal(); }
      if(!s || s.id !== 'scr-sessions') goTab('sessions');
      openSetLog(ex.id, ex.name); if(typeof restDesenha === 'function' && restTimerInt) restDesenha();
      const mi = $i('modal-inner'); if(mi && !calmo()){ mi.classList.remove('mt61-chega'); void mi.offsetWidth; mi.classList.add('mt61-chega'); setTimeout(() => mi.classList.remove('mt61-chega'), 450); }
      return true;
    }catch(e){ console.log('descanso, volta:', e); return false; }
  }
  // ---------- aviso ao lado do cronômetro ----------
  function tira(){ sai = 0; if(faixa){ const f = faixa; faixa = null; f.classList.add('sai'); setTimeout(() => f.remove(), 200); } }
  function mostra(txt, conta, p){
    if(!faixa){ faixa = document.createElement('div'); faixa.id = 'mt61-volta'; faixa.setAttribute('role', 'status'); faixa.innerHTML = '<span></span><button type="button">Ficar aqui</button><i></i>'; faixa.querySelector('button').onclick = () => { voltou = true; tira(); }; document.body.appendChild(faixa); }
    const t = faixa.firstChild; if(t.textContent !== txt) t.textContent = txt; faixa.classList.toggle('so', !conta); faixa.lastChild.style.transform = `scaleX(${p})`;
    const r = _rtEl && _rtEl.getBoundingClientRect(); if(r && r.width) faixa.style.bottom = Math.round(innerHeight - r.top + 8) + 'px';
  }
  window.mt3661DescansoVolta = function(resta){
    if(noRegistro()){ if(resta <= FALTAM) voltou = true; tira(); return false; }
    let pausa = false; try{ pausa = restPausaRestante != null; }catch(e){}
    if(voltou || pausa || document.hidden || !(resta > 0 && resta <= FALTAM + AVISO)){ if(faixa) tira(); return false; }
    const ex = exercicio(); if(!ex){ tira(); return false; }
    if(ocupado()){ sai = 0; mostra(`Faltam ${resta} s de descanso`, false, 0); return false; }
    // a contagem do aviso sempre dura 5 s; sem tempo para isso, a pessoa fica onde está e o fim do descanso avisa
    const agora = Date.now(); if(!sai){ if(resta <= AVISO + 1){ tira(); return false; } sai = Math.max(agora + AVISO*1000, (typeof restFimEm === 'number' ? restFimEm : 0) - FALTAM*1000 - 999); sai = Math.min(sai, agora + AVISO*1000 + 999); }
    const f = sai - agora; if(f <= 0) return volta(ex);
    mostra(`Voltando ao treino em ${Math.min(AVISO, Math.ceil(f/1000))} s`, true, Math.min(1, f/(AVISO*1000))); return false;
  };
  const ini0 = window.startRestTimer;
  if(typeof ini0 === 'function') window.startRestTimer = function(){ voltou = false; devendo = 0; tira(); return ini0.apply(this, arguments); };
  const para0 = window.stopRestTimer;
  if(typeof para0 === 'function') window.stopRestTimer = function(){ tira(); return para0.apply(this, arguments); };
  const des0 = window.restDesenha;
  if(typeof des0 === 'function') window.restDesenha = function(){ const r = des0.apply(this, arguments); try{ if(restTimerInt) window.mt3661DescansoVolta(restRestante()); }catch(e){} return r; };
  if(typeof mtGancho === 'function') mtGancho('finishLiftWorkout', { antes(){ voltou = true; devendo = 0; tira(); } });   // terminou o treino: nada mais puxa a pessoa de volta
  // o descanso acabou com o app em segundo plano: ao voltar (até 5 min), a pessoa cai no registro
  const fim0 = window.restTermina;
  if(typeof fim0 === 'function') window.restTermina = function(){
    let ex = null, at = 0; try{ ex = exercicio(); at = Date.now() - restFimEm; }catch(e){} const r = fim0.apply(this, arguments);
    if(!voltou && ex && at < 5*60000 && !noRegistro()){ if(document.hidden) devendo = { ex, at:Date.now() }; else if(at > 1500 && !ocupado()) volta(ex); } return r; };
  document.addEventListener('visibilitychange', () => { if(document.hidden || !devendo) return; const d = devendo; devendo = 0; if(Date.now() - d.at < 5*60000) setTimeout(() => { try{ if(!restTimerInt && !noRegistro() && !ocupado()) volta(d.ex); }catch(e){} }, 250); });

  // ---------- 3) Notificações primeiro ----------
  const pendentes = () => { try{ return ((state.notif || {}).itens || []).filter(x => x && !x.lida).length; }catch(e){ return 0; } };
  const central0 = window.mt36Central;
  if(typeof central0 === 'function'){
    // sem aba pedida (sino) e com a central fechada; dentro dela, a troca de aba é livre
    window.mt36Central = function(aba){ const a = [].slice.call(arguments), mi = $i('modal-inner'), dentro = aberta() && mi && (mi.dataset.tela === 'mt36-central' || $i('ma-thread')); if(!aba && !dentro){ try{ if(!a[2] && typeof mt36NotifAtualizar === 'function'){ mt36NotifAtualizar(); a[2] = true; } }catch(e){} if(pendentes()) a[0] = 'not'; } return central0.apply(this, a); };
    window.mt36Assistente = () => window.mt36Central(window.mt367IaPronta && window.mt367IaPronta()?'ia':'voce');
  }

  // ---------- 4) de onde a janela veio ----------
  let origem = null, vig = 0;
  const abre0 = window.mt36Abrir;
  if(typeof abre0 === 'function') window.mt36Abrir = function(chave){
    const mi = $i('modal-inner'), y = mi ? mi.scrollTop : 0, r = abre0.apply(this, arguments); clearTimeout(vig);
    origem = { y, fase:0 };   // 0 = esperando a janela da notificação abrir; 1 = aberta
    let n = 0; const espera = () => { const o = origem; if(!o || o.fase) return; const c = mi && mi.dataset.tela === 'mt36-central' && mi.querySelector('.mt36-central'); if(aberta() && !c){ o.fase = 1; o.tela = (document.querySelector('.screen.active') || {}).id; return; } if(++n > 14){ origem = null; return; } vig = setTimeout(espera, 80); }; vig = setTimeout(espera, 40);
    return r; };
  const b = mb();
  if(b && window.MutationObserver){
    let era = aberta();
    new MutationObserver(() => {
      const on = aberta(); if(on === era) return; era = on; if(on || !origem || !origem.fase) return; const o = origem;
      // muitas janelas fecham para abrir outra logo depois: só volta se nada abrir e a pessoa não tiver mudado de tela
      setTimeout(() => { if(origem !== o || aberta()) return; origem = null; if(((document.querySelector('.screen.active') || {}).id) !== o.tela || noRegistro()) return; central0.call(window, 'not', null, true); const mi = $i('modal-inner'); if(mi) mi.scrollTop = o.y; }, 90);
    }).observe(b, { attributes:true, attributeFilter:['class'] });
  }
  if(typeof mtGancho === 'function') mtGancho('goTab', { antes(){ if(origem && origem.fase) origem = null; } });
  // entrou na central por qualquer caminho: a viagem terminou
  const c1 = window.mt36Central; if(typeof c1 === 'function') window.mt36Central = function(){ if(origem && origem.fase) origem = null; return c1.apply(this, arguments); };
  window.MT3661 = { ocupado, exercicio, origem:() => origem, pendentes };

  // ---------- acabamentos vistos nos prints ----------
  const st = document.createElement('style'); st.id = 'rc3661-nav'; st.textContent = `
.rt2-anel .rt2-svg{overflow:visible}
.sl-prog{display:inline-block;margin:8px 0 10px}
#mt61-volta{position:fixed;right:12px;bottom:150px;z-index:600;display:flex;align-items:center;gap:4px;max-width:calc(100vw - 24px);min-height:44px;padding:0 4px 0 14px;overflow:hidden;border-radius:14px;border:1px solid var(--border-strong,var(--border));background:var(--bg-2);color:var(--text);box-shadow:var(--shadow-md);font-size:14px;font-weight:600;font-variant-numeric:tabular-nums;animation:mt61sobe .25s ease-out both;transition:opacity .2s}
#mt61-volta.sai{opacity:0;pointer-events:none}#mt61-volta.so{padding-right:14px}#mt61-volta.so button,#mt61-volta.so i{display:none}
#mt61-volta button{min-height:44px;padding:0 10px;border:0;background:none;color:var(--primary);font:inherit;font-weight:700}
#mt61-volta i{position:absolute;left:0;right:0;bottom:0;height:3px;background:var(--cheio,var(--primary));transform-origin:left;transition:transform .26s linear}
@keyframes mt61sobe{from{opacity:0;transform:translateY(8px)}}@keyframes mt61chega{from{opacity:0;transform:translateY(14px)}}
#modal-inner.mt61-chega{animation:mt61chega .4s ease-out both!important}
@media(prefers-reduced-motion:reduce){#mt61-volta{animation:none}}
#modal-inner>.mt358-toast-inline:first-child{margin:0 52px 14px 0!important}`;
  document.head.appendChild(st);
})();
