// =====================================================================
// RC 36.34 — ÍCONES SEM BONECO. As figuras de palito (correr, caminhar, calistenia, alongar, silhueta) viram objetos do esporte:
// tênis em movimento, pegadas, argolas, colchonete e fita métrica. Mesmo traço dos outros ícones; nenhum nome de ícone mudou.
// =====================================================================
(function(){
  'use strict';
  const correr = '<path d="M7.6 16.6V9.4c1.5.8 3.1.4 3.8-1l.5-1 5.1 4.9 3.2.8c1.1.3 1.8 1.2 1.8 2.3v1.2z"/><path d="M7.6 19.6H22M13 11.1l1.7-1.5M15.1 13.1l1.7-1.5"/><path d="M2 9.6h2.8M3.2 13.1h1.6M2 16.6h2.8"/>',
    andar = '<path d="M7.6 2.9c1.9 0 3 1.8 3 4.1 0 1.6-.6 2.5-.8 3.6H6C5.7 9.4 4.7 8.6 4.7 6.8c0-2.3 1.1-3.9 2.9-3.9z"/><path d="M6.1 13.2h3.7c.1 1.9-.5 3-1.8 3s-2-1.1-1.9-3z"/><path d="M16.4 7.1c1.8 0 2.9 1.6 2.9 3.9 0 1.8-1 2.6-1.3 3.8h-3.8c-.2-1.1-.8-2-.8-3.6 0-2.3 1.1-4.1 3-4.1z"/><path d="M14.2 17.4h3.7c.1 1.9-.6 3-1.9 3s-1.9-1.1-1.8-3z"/>',
    argolas = '<path d="M7 2.8v7.6M17 2.8v7.6M4.8 2.8h4.4M14.8 2.8h4.4"/><circle cx="7" cy="15" r="4.4"/><circle cx="17" cy="15" r="4.4"/>',
    colchonete = '<path d="M7.6 19.6h13.6v-2.4h-9.4"/><circle cx="7.6" cy="14.6" r="5"/><path d="M10 14.6a2.4 2.4 0 1 1-2.4-2.4"/>',
    fita = '<circle cx="9.5" cy="10.5" r="6"/><circle cx="9.5" cy="10.5" r="2"/><path d="M9.5 16.5h11.7v3.4H9.5a9.4 9.4 0 0 1-6.6-2.7M13.6 16.5v1.6M17.2 16.5v1.6"/>';
  try{ Object.assign(ICO_SVG, { run:correr, walk:andar, cali:argolas, stretch:colchonete }); }catch(e){}
  try{ Object.assign(CAD_ICO, { corredor:correr, silhueta:fita, invertido:argolas }); }catch(e){}
  // os que já estavam na tela quando esta parte chegou
  const troca = () => { try{ document.querySelectorAll('[data-i="run"]>svg,[data-i="walk"]>svg,[data-i="cali"]>svg,[data-i="stretch"]>svg').forEach(v => { v.innerHTML = ICO_SVG[v.parentElement.dataset.i]; });
    document.querySelectorAll('[data-ico="corredor"]>svg,[data-ico="silhueta"]>svg,[data-ico="invertido"]>svg').forEach(v => { v.innerHTML = CAD_ICO[v.parentElement.dataset.ico]; }); }catch(e){} };
  troca(); if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', troca, { once:true });
})();
