// =====================================================================
// RC 36.54 — acabamento antes de aparecer.
// Muitas telas são desenhadas por uma parte e arrumadas por outras, que esperavam de 30 a 160 ms. Nesse meio-tempo a tela aparecia
// sem acabamento e "piscava" ao se arrumar. mtLogo(fn, ms) arruma antes do primeiro quadro e repete depois, no tempo de sempre
// (para o que chega atrasado). Só para funções que podem rodar mais de uma vez.
// =====================================================================
(function(){
  if(typeof window === 'undefined') return;
  let fila = [], marcado = false, rodando = false;
  window.mtLogo = function(fn, ms){
    if(!rodando){
      if(!fila.some(x => x[0] === fn)) fila.push([fn, ms]);
      if(!marcado){ marcado = true; queueMicrotask(() => { marcado = false; const F = fila.sort((a, b) => a[1] - b[1]); fila = []; rodando = true;
        try{ F.forEach(x => { try{ x[0](); }catch(e){ console.log('acabamento:', e); } }); }finally{ rodando = false; } }); }
    }
    return setTimeout(fn, ms);
  };
})();
