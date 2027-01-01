// =====================================================================
// RC 36.26 — "Movimento da paisagem" em Aparência
//  • Automático: tudo se move; em aparelho que não acompanha, passa sozinho para o Leve.
//  • Leve: menos camadas, com a mesma fluidez.   • Parado: a paisagem fica, sem movimento.
// O motor está na parte rc3615-b (window.mt3615Cena). A escolha fica só neste aparelho: cada celular aguenta uma coisa.
// =====================================================================
(function(){
  if(typeof document === 'undefined' || typeof mtGancho !== 'function' || !window.mt3615Cena) return;
  const OP = [['auto', 'Automático'], ['completo', 'Completo'], ['leve', 'Leve'], ['parado', 'Parado']];
  function poe(){
    const mi = document.getElementById('modal-inner'); if(!mi) return; let on = true; try{ on = decoEnabled(); }catch(e){}
    const sw = [...mi.querySelectorAll('.ap-switch')].find(x => /Fundo decorativo/.test(x.textContent)); const velho = document.getElementById('mt26-mov'); if(velho) velho.remove(); if(!sw || !on) return;
    const v = window.mt3615Cena.movimento(), d = document.createElement('div'); d.id = 'mt26-mov';
    d.innerHTML = `<b>Movimento da paisagem</b><div class="mt26-op" role="group" aria-label="Movimento da paisagem">${OP.map(o => `<button type="button" aria-pressed="${o[0] === v}" onclick="mt3626Mov('${o[0]}')">${o[1]}</button>`).join('')}</div>
      <small role="status">${window.mt3615Cena.motivoParada() || (v === 'auto' ? (window.mt3615Cena.leve() ? 'O app escolheu o modo leve.' : 'O app ajusta os efeitos ao desempenho do aparelho.') : v === 'leve' ? 'Menos efeitos para poupar bateria.' : 'Efeitos completos podem exigir mais do aparelho.')} A escolha vale só neste aparelho.</small>`;
    sw.after(d); if(window.mt3630Mov && !window.mt3615Cena.motivoParada()) window.mt3630Mov(d);
  }
  window.mt70AtualizarMov = poe;
  window.mt3626Mov = v => { window.mt3615Cena.movimento(v); poe();
    document.querySelector('#mt26-mov > .mt26-op button[aria-pressed="true"]')?.focus({preventScroll:true}); };
  mtGancho('openAparencia', { depois(){ poe(); } });
  const s = document.createElement('style'); s.id = 'rc3626-css'; s.textContent = `
#mt26-mov{padding:12px 0 4px}#mt26-mov b{font-size:14px}#mt26-mov small{display:block;color:var(--text-mute);font-size:12px;line-height:1.45}
.mt26-op{display:grid;grid-template-columns:1fr 1fr;gap:6px;margin:8px 0}.mt26-op button{min-height:44px;border-radius:12px;border:1px solid var(--border);background:var(--bg);color:var(--text);font:inherit;font-size:14px;font-weight:600;cursor:pointer}
.mt26-op button[aria-pressed="true"]{border-color:var(--primary);box-shadow:inset 0 0 0 1px var(--primary);color:var(--text-strong)}
#mt358-treinos-acoes{flex-wrap:wrap}#mt358-treinos-acoes button{flex:1 1 calc(50% - .5rem)}#mt358-treinos-acoes .mt26-bib{flex:1 1 100%}
.mt355-atalho:not([data-atalho="sair"]){display:flex;flex-direction:column;align-items:flex-start;justify-content:flex-start}`;
  document.head.appendChild(s);
})();
