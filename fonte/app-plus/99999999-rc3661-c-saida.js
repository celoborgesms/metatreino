// =====================================================================
// RC 36.61 — SAIR DA CONTA. Teste: testes/ia/rc3661_saida.py
//  Antes a entrada aparecia três vezes: "Saindo…" no tema antigo, sem formatação depois de recarregar e só então pronta.
//  Agora uma capa só ("Saindo da conta…") cobre a troca toda. A capa mora no index.html para existir antes deste arquivo.
// =====================================================================
(function(){
  if(typeof window === 'undefined' || typeof document === 'undefined' || !window.mt61Capa) return;
  if(typeof mtGancho === 'function') mtGancho('doLogout', { antes(){ try{ sessionStorage.setItem('mt61_saindo', '1'); }catch(e){} window.mt61Capa('Saindo da conta…'); } });
  // entrada pronta: o app terminou de montar e o tema já foi aplicado
  const pronto = () => { if(!window.__mtSaindo) setTimeout(() => { if(!window.__mtSaindo) window.mt61Descobre(); }, 350); };
  if(document.readyState === 'complete') pronto(); else window.addEventListener('load', pronto, { once:true });
})();
