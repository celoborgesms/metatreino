// =====================================================================
// RC 36.11 — OFFLINE: aviso discreto de alterações aguardando sincronização
// O app já guarda tudo no aparelho (persistência do Firestore) e sincroniza sozinho quando a
// internet volta (aviso "Sincronizando…" / "Informações sincronizadas" da RC 28). Faltava:
//  • abrir o app já sem internet não avisava nada (o aviso só aparecia na troca online → offline);
//  • salvar algo sem internet não dizia que ficou guardado só no aparelho até sincronizar.
// Nada aqui chama a IA externa: quando a internet volta, só os dados do app sincronizam.
// =====================================================================
(function(){
  if(typeof window === 'undefined') return;
  const PEND = 'mt3611_pendente';
  const pill = (t, tipo, ms) => { try{ if(typeof mtSyncPill === 'function') mtSyncPill(t, tipo, ms); }catch(e){} };
  const logado = () => { try{ return typeof fbUser !== 'undefined' && !!fbUser; }catch(e){ return false; } };
  let ultimoAviso = 0;
  function marcaPendente(){
    try{ localStorage.setItem(PEND, String(Date.now())); }catch(e){}
    if(Date.now() - ultimoAviso > 45000){ ultimoAviso = Date.now(); pill('Salvo neste aparelho · sincroniza quando a internet voltar', 'off', 3200); }
  }
  window.mt3611Pendente = () => { try{ return +localStorage.getItem(PEND) || 0; }catch(e){ return 0; } };
  if(typeof window.saveData === 'function' && !window.saveData.__mt311){
    const orig = window.saveData;
    window.saveData = function(){
      const r = orig.apply(this, arguments);
      try{ if(navigator.onLine === false && logado()) marcaPendente(); }catch(e){}
      return r;
    };
    window.saveData.__mt311 = true;
    try{ saveData = window.saveData; }catch(e){}
  }
  window.addEventListener('online', () => { setTimeout(() => { try{ localStorage.removeItem(PEND); }catch(e){} }, 2500); });
  // abriu o app sem internet: avisa uma vez, sem bloquear nada
  setTimeout(() => {
    try{
      if(navigator.onLine === false) pill('Sem conexão · o app funciona normalmente e salva neste aparelho', 'off', 4200);
      else if(window.mt3611Pendente()){ pill('Sincronizando suas informações…', 'sync'); try{ if(typeof syncToCloud === 'function') syncToCloud(); }catch(e){}
        const fim = () => { try{ localStorage.removeItem(PEND); }catch(e){} pill('Informações sincronizadas', 'ok', 2200); };
        try{ (typeof db !== 'undefined' && db.waitForPendingWrites ? db.waitForPendingWrites() : Promise.resolve()).then(fim, fim); }catch(e){ fim(); } }
    }catch(e){}
  }, 1800);
})();
