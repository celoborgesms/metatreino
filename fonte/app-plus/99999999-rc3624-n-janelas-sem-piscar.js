// =====================================================================
// RC 36.24 — janelas sem piscar
// ---------------------------------------------------------------------
//  • Abrir: fundo e janela aparecem juntos (antes o fundo ficava preto de uma vez e a janela acendia depois).
//  • Trocar uma janela por outra ou redesenhar a mesma: nada escurece; o conteúdo só troca.
//  • Fechar e abrir em seguida (muitos botões fazem isso): a janela antiga segura a tela até a nova chegar.
// =====================================================================
(function(){
  if(typeof document === 'undefined' || !window.MutationObserver) return;
  const b = document.getElementById('modal-back'), mi = document.getElementById('modal-inner'); if(!b || !mi || !b.animate) return;
  const mexe = () => !document.documentElement.hasAttribute('data-foco') && mtMovimentoOk();
  let aberta = b.classList.contains('on'), sai = null, fim = 0;
  // 36.54: quando o botão tocado fecha esta janela e, 60 a 350 ms depois, abre outra, a antiga segura a tela até a nova chegar.
  // Antes segurava 95 ms para todas: em celular mais lento a janela já estava apagando quando a outra abria, e a tela piscava.
  const TROCA = /close(?:Modal|SetLog)\([^)]*\);?\s*(?:return\s+)?setTimeout\(\s*(?:\(\)\s*=>\s*)?(?!\{?\s*goTab)/;
  // A cópia é tirada antes de fechar: há janelas (a do exercício) que mudam de forma assim que começam a fechar.
  let copia = null, tc = 0;
  const semCopia = suave => { clearTimeout(tc); const v = copia; copia = null; if(!v) return; if(suave){ v.style.transition = 'opacity .16s'; v.style.opacity = '0'; setTimeout(() => v.remove(), 180); } else v.remove(); };
  window.mtSeguraFundo = () => {
    if(copia || !b.classList.contains('on') || !mexe()) return;
    const v = b.cloneNode(true), A = [...b.querySelectorAll('*')], B = [...v.querySelectorAll('*')]; if(A.length !== B.length) return;
    v.classList.add('mt-copia'); v.setAttribute('aria-hidden', 'true'); v.inert = true; v.removeAttribute('onclick'); v.style.zIndex = (parseInt(getComputedStyle(b).zIndex, 10) || 200) + 1;
    const rola = A.map((e, k) => [B[k], e.scrollTop]).filter(x => x[1]);
    b.after(v); rola.forEach(([e, y]) => { e.scrollTop = y; }); copia = v;
    tc = setTimeout(() => { if(aberta) semCopia(false); else tc = setTimeout(() => semCopia(true), 640); }, 60);   // o toque não fechou nada: a cópia sai
  };
  addEventListener('click', e => { const x = e.target && e.target.closest && e.target.closest('[onclick]'); if(x && b.contains(x) && TROCA.test(x.getAttribute('onclick') || '')) try{ window.mtSeguraFundo(); }catch(er){} }, true);
  const solta = () => { clearTimeout(fim); if(sai){ sai.cancel(); sai = null; } b.classList.remove('jan-indo'); };
  new MutationObserver(() => {
    const on = b.classList.contains('on'); if(on === aberta) return; aberta = on;
    if(on){
      const troca = b.classList.contains('jan-indo') || !!copia; solta(); if(copia) requestAnimationFrame(() => requestAnimationFrame(() => semCopia(false))); if(troca || !mexe()) return;
      b.animate([{ opacity:0 }, { opacity:1 }], { duration:150, easing:'ease-out' });
      mi.animate([{ transform:'translateY(10px)' }, { transform:'none' }], { duration:190, easing:'cubic-bezier(.2,.8,.2,1)' });
    } else if(!copia && mexe() && mi.childElementCount){
      b.classList.add('jan-indo'); sai = b.animate([{ opacity:1 }, { opacity:1, offset:.5 }, { opacity:0 }], { duration:190, easing:'linear' });
      sai.onfinish = solta; fim = setTimeout(solta, 260);
    }
  }).observe(b, { attributes:true, attributeFilter:['class'] });
  const s = document.createElement('style'); s.textContent = `#modal-back.jan-indo:not(.on){display:var(--jan-disp,flex)!important;pointer-events:none!important}`; s.textContent += '.mt-copia,.mt-copia *{animation:none!important;pointer-events:none!important}'; document.head.appendChild(s);
})();
