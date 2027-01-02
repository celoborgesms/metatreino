// =====================================================================
// 2027.5.2 — VIBRAÇÃO DO DESCANSO E VOLTA AO MESMO PONTO (01/01/2027)
//  • Vibração: o Android trata pulso de até 1 s como "toque" e obedece ao Feedback tátil; pulso maior entra como mídia. Por isso 1,2 s.
//  • Bipes: se o celular suspendeu o áudio com o app minimizado, a contagem final é agendada de novo na volta.
//  • Volta: com o app minimizado, o Android pode encerrar a página para liberar memória, e nenhum site impede isso. Ao abrir de novo, o app
//    volta ao exercício em que a pessoa estava (ou à aba). As séries confirmadas e o descanso já ficavam salvos.
//  • Versão nova não recarrega a página no meio de um treino, nem com o app minimizado.
//  O aviso com a tela bloqueada por áudio (2027.5.0) saiu a pedido: pausava a música de outros apps e calava os bipes.
// =====================================================================
const MT_VOLTA = {
  FORTE:[1200, 250, 1200],
  // m: { t, tela:'treino'|aba, ... } gravado ao sair. Treino vale 90 min; aba comum, 10.
  vale(m, agora){ if(!m || !m.t || !m.tela) return ''; const d = agora - m.t; if(d < 0) return ''; return m.tela === 'treino' ? (d < 90 * 60000 && new Date(m.t).toDateString() === new Date(agora).toDateString() ? 'treino' : '') : (d < 10 * 60000 && m.tela !== 'home' ? 'aba' : ''); }
};
if(typeof module !== 'undefined' && module.exports) module.exports = MT_VOLTA;

(function(){
  if(typeof window === 'undefined' || typeof document === 'undefined' || typeof mtGancho !== 'function') return;
  const CH = 'mt_volta', rodando = () => typeof restTimerInt !== 'undefined' && !!restTimerInt, pausado = () => typeof restPausaRestante !== 'undefined' && restPausaRestante != null;
  const le = () => { try{ return JSON.parse(localStorage.getItem(CH) || 'null'); }catch(e){ return null; } }, tira = () => { try{ localStorage.removeItem(CH); }catch(e){} };
  try{ ['mt_descanso_bloqueio', 'mt_descanso_bloqueio_perg', 'mt_descanso_laudo'].forEach(k => localStorage.removeItem(k)); }catch(e){}
  const marca = le(); tira();   // o que ficou da vez anterior; lido antes de qualquer outra coisa

  // ---------- vibração forte no fim ----------
  const fim0 = window.restTermina;
  if(typeof fim0 === 'function') window.restTermina = function(){
    const at = typeof restFimEm !== 'undefined' && +restFimEm ? Date.now() - restFimEm : 0, vib = typeof restVibrarLigado !== 'function' || restVibrarLigado(), r = fim0.apply(this, arguments);
    if(vib && at < 15000) try{ navigator.vibrate && navigator.vibrate(MT_VOLTA.FORTE); }catch(e){} return r; };

  // ---------- tela acesa no descanso ----------
  let trava = null, pedindo = false;
  async function acende(){ if(trava || pedindo || !('wakeLock' in navigator) || !rodando() || pausado() || document.hidden) return;
    pedindo = true; try{ const t = await navigator.wakeLock.request('screen'); if(!rodando()) t.release().catch(() => {}); else { trava = t; t.addEventListener('release', () => { if(trava === t) trava = null; }); } }catch(e){} pedindo = false; }
  const apaga = () => { const t = trava; trava = null; if(t) t.release().catch(() => {}); };
  ['startRestTimer', 'restPausa', 'restRetomar'].forEach(f => { if(typeof window[f] === 'function') mtGancho(f, { depois(){ if(pausado()) apaga(); else acende(); } }); });
  mtGancho('stopRestTimer', { depois:apaga });

  // ---------- sair e voltar ----------
  function grava(){ try{
    if(!window.__mtOk || !state.user) return; const p = window.mtTT && mtTT.ponto && mtTT.ponto(), m = { t:Date.now(), ativo:state.active };
    if(p) Object.assign(m, p, { tela:'treino' }); else m.tela = (state.ui && state.ui.tab) || 'home'; if(state.ui && state.ui.selectedSession != null) m.sel = state.ui.selectedSession;
    localStorage.setItem(CH, JSON.stringify(m)); }catch(e){} }
  window.addEventListener('pagehide', grava);
  document.addEventListener('visibilitychange', () => {
    if(document.hidden) return grava(); tira(); acende();
    if(rodando() && !pausado()) setTimeout(() => { try{ if(!rodando() || pausado() || restFimEm - Date.now() < 400) return; if(restAudioCtx && restAudioCtx.state !== 'running') restAudioCtx.resume().then(() => { if(rodando()) restAgendaSom(); }).catch(() => {}); else if(restAudioCtx) restAgendaSom(); }catch(e){} }, 150); });

  const q = MT_VOLTA.vale(marca, Date.now());
  if(q && !/[?&](mt351|mt359)=/.test(location.search)){
    let n = 0; const aberta = () => { const b = document.getElementById('modal-back'); return !!(b && b.classList.contains('on')); };
    const volta = () => {
      if(!window.__mtOk || !state || !state.user || !(state.user.profile || {}).quiz_done || !state.ui){ if(++n < 300) setTimeout(volta, 100); return; }
      try{
        const s = document.querySelector('.screen.active'); if(!s){ if(++n < 300) setTimeout(volta, 100); return; } if(aberta() || s.id !== 'scr-home') return;   // já foi para outro lugar
        if(q === 'aba'){ if(['sessions', 'challenges', 'perf', 'profile'].includes(marca.tela)) goTab(marca.tela); return; }
        if(typeof mtSessao !== 'function' || !mtSessao()) return;
        state.active = 'lift'; if(marca.sel != null) state.ui.selectedSession = marca.sel; goTab('sessions');
        setTimeout(() => { if(!aberta() && !mtTT.aberto() && mtSessao() && document.querySelector('#scr-sessions.active')) mtTreinoTela(marca.wk, marca.id); }, 200);
      }catch(e){ console.log('voltar ao ponto:', e); }
    };
    volta();
  }

  // ---------- versão nova: espera o treino acabar ----------
  const pode0 = window._podeAtualizarAgora;
  if(typeof pode0 === 'function') window._podeAtualizarAgora = function(){ try{ if(q === 'treino' && !window.__mtOk) return false; const s = typeof mtSessao === 'function' && window.__mtOk && mtSessao(); if(s && Date.now() - (+s.inicio || +s.at || Date.now()) < 4 * 3600000) return false; }catch(e){} return pode0.apply(this, arguments); };
})();
