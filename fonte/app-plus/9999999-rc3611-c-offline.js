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
  // RC 36.73: cada conta tem sua própria pendência, baixada somente pelo envio confirmado.
  const pill = (t, tipo, ms) => { try{ if(typeof mtSyncPill === 'function') mtSyncPill(t, tipo, ms); }catch(e){} };
  const logado = () => { try{ return typeof fbUser !== 'undefined' && !!fbUser; }catch(e){ return false; } };
  let ultimoAviso = 0;
  function marcaPendente(){
    if(mtFalhaLocal73 || !mtPendente73(uidDados())) return;
    if(Date.now() - ultimoAviso > 45000){ ultimoAviso = Date.now(); pill('Salvo neste aparelho · sincroniza quando a internet voltar', 'off', 3200); }
  }
  window.mt3611Pendente = () => logado() ? +mtPendente73(uidDados()) || 0 : 0;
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

  // abriu o app sem internet: avisa uma vez, sem bloquear nada
  setTimeout(() => {
    try{
      if(navigator.onLine === false && !mtFalhaLocal73) pill('Sem conexão · salvamento local', 'off', 4200);
      else if(window.mt3611Pendente()){ pill('Sincronizando suas informações…', 'sync'); try{ if(typeof syncToCloud === 'function') syncToCloud(); }catch(e){}
        const fim = () => window.mtNuvemFim(12000).then(ok => { if(!ok) return pill('A nuvem ainda não confirmou o envio', 'off', 4200); pill('Informações sincronizadas', 'ok', 2200); });   // RC 36.49: só confirma o que a nuvem confirmou
        try{ (typeof db !== 'undefined' && db.waitForPendingWrites ? db.waitForPendingWrites() : Promise.resolve()).then(fim, fim); }catch(e){ fim(); } }
    }catch(e){}
  }, 1800);
})();
