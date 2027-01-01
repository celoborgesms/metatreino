// =====================================================================
// RC 36.62 — REGISTRO DE SÉRIES MAIS BAIXO. Teste: testes/ia/rc3662_registro.py
//  Com o descanso rodando, o cronômetro e as dicas empurravam as séries para fora da tela. Agora:
//  • Cronômetro dentro do registro em duas linhas: tempo e próxima série; −15s, Pausar, +15s, Pular. Som, vibração e Reiniciar ficam em "Mais".
//  • A instrução de como registrar só aparece até o terceiro treino salvo; a dica de como anotar a carga, só na primeira vez do exercício.
//  • "Última vez" ocupa uma linha e abre ao toque.
//  Nada muda na conta do tempo, nas séries ou no que é salvo. O cronômetro flutuante (fora do registro) continua igual.
// =====================================================================
(function(){
  if(typeof window === 'undefined' || typeof document === 'undefined' || typeof mtGancho !== 'function') return;
  let mais = false, aberta = '';
  const SETA = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>';
  function crono(){
    const el = document.querySelector('#rt-dock > .rt2'); if(!el) return;
    let b = el.querySelector('.mt62-mais');
    if(!b){ b = document.createElement('button'); b.type = 'button'; b.className = 'mt62-mais'; b.innerHTML = '<span>Mais</span>' + SETA; b.onclick = () => { mais = !mais; crono(); }; el.querySelector('.rt2-cheio').appendChild(b); }
    if(el.classList.contains('mt62-ab') !== mais) el.classList.toggle('mt62-ab', mais);
    const v = String(mais); if(b.getAttribute('aria-expanded') !== v){ b.setAttribute('aria-expanded', v); b.setAttribute('aria-label', mais ? 'Fechar som, vibração e reiniciar' : 'Som, vibração e reiniciar'); }
  }
  function arruma(){
    const mi = document.getElementById('modal-inner'); if(!mi || typeof curLog === 'undefined' || !curLog || !document.getElementById('rt-dock')) return;
    const id = curLog.exId, novato = ((((state.modules || {}).lift || {}).history) || []).length < 3;
    const pr = mi.querySelector('.sl-prog'), p = pr && pr.closest('p'); if(p) p.classList.toggle('mt62-so', !novato);
    const c = document.getElementById('sl-carga-dica'); if(c){ let ja = false; try{ ja = !!getLastLog(id); }catch(e){} c.hidden = ja; c.style.display = ja ? 'none' : ''; }
    const d = mi.querySelector('.mt3512-dica'); if(d && !d.dataset.mt62 && /ltima vez:/.test(d.textContent)){ d.dataset.mt62 = '1'; d.classList.add('mt62-uma');
      const poe = v => { d.classList.toggle('ab', v); d.setAttribute('aria-expanded', String(v)); }; d.setAttribute('role', 'button'); d.tabIndex = 0; poe(aberta === id);
      const vira = () => { aberta = aberta === id ? '' : id; poe(aberta === id); }; d.onclick = e => { if(!e.target.closest('button,a')) vira(); }; d.onkeydown = e => { if(e.key === 'Enter' || e.key === ' '){ e.preventDefault(); vira(); } }; }
    crono();
  }
  mtGancho('renderSetLogModal', { depois(){ arruma(); typeof mtLogo === 'function' ? mtLogo(arruma, 40) : setTimeout(arruma, 40); } });
  const des0 = window.restDesenha; if(typeof des0 === 'function') window.restDesenha = function(){ const r = des0.apply(this, arguments); try{ crono(); }catch(e){} return r; };

  const D = 'html #modal-inner #rt-dock .rt2.doca', st = document.createElement('style'); st.id = 'rc3662-registro'; st.textContent = `
html #modal-inner p.mt62-so{font-size:0!important;margin:0 0 8px!important;line-height:1}html #modal-inner p.mt62-so b{display:none}html #modal-inner p.mt62-so .sl-prog{margin:0!important;font-size:12.5px;line-height:1.4}
html #modal-inner #rt-dock:not(:empty){margin:0 0 10px!important}html #modal-inner #rt-dock:empty{margin:0!important}
${D}{padding:10px 12px!important;margin:0!important}
${D} .rt2-cheio{display:grid;grid-template-columns:auto minmax(0,1fr) auto;align-items:center;gap:8px 10px}
${D} .rt2-topo,${D} .rt-sub{display:none!important}${D} .rt2-corpo,${D} .rt2-lado{display:contents!important}
${D} .rt2-anel{display:flex!important;align-items:center;gap:8px;width:auto!important;height:36px!important;margin:0!important;filter:none!important;background:none!important;grid-area:1/1}
${D} .rt2-anel .rt2-svg{width:32px!important;height:32px!important;flex:none}${D} .rt2-anel .rt2-svg circle{stroke-width:13!important}
${D} .rt2-centro{position:static!important;display:block!important}${D} .rt-tempo{font-size:27px!important;line-height:1!important;min-width:2.1em;text-align:left}
${D} .rt2-prox{grid-area:1/2;min-height:0!important;margin:0!important;text-align:left!important;font-size:13px!important;line-height:1.3;text-wrap:balance}
${D} .mt62-mais{grid-area:1/3;display:flex;align-items:center;gap:2px;min-height:44px;padding:0 2px 0 8px;margin:-4px -4px -4px 0;border:0;background:none;color:var(--text-dim);font:inherit;font-size:13px;font-weight:700}
${D} .mt62-mais svg{width:18px;height:18px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round;transition:transform .2s}${D}.mt62-ab .mt62-mais svg{transform:rotate(180deg)}
${D} .rt2-botoes{grid-area:2/1/3/4;display:grid!important;grid-template-columns:repeat(4,minmax(0,1fr))!important;gap:6px!important;width:auto!important}
${D} .rt2-botoes .rt2-b{min-height:44px!important;height:44px!important;padding:0 2px!important;font-size:13.5px!important}${D} .rt2-botoes .rt2-b svg{display:none}
${D} .rt2-linha{grid-area:3/1/4/4;display:none!important}${D}.mt62-ab .rt2-linha{display:flex!important;justify-content:flex-start;gap:6px}${D} .rt2-linha .mt354-reiniciar{flex:1;min-height:44px;margin:0!important}${D} .rt2-linha .rt2-ic{width:44px;height:44px}
.rt2:not(.doca) .mt62-mais{display:none!important}
html #modal-inner .mt62-uma{padding:9px 12px!important;margin-bottom:10px!important;cursor:pointer}html #modal-inner .mt62-uma:not(.ab) .card-sub{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
html #modal-inner .mt62-uma{position:relative;padding-right:32px!important}html #modal-inner .mt62-uma::after{content:'';position:absolute;right:14px;top:14px;width:7px;height:7px;border:solid var(--text-dim);border-width:0 2px 2px 0;transform:rotate(45deg)}html #modal-inner .mt62-uma.ab::after{top:18px;transform:rotate(225deg)}html #modal-inner .mt62-uma .card-sub{margin:0}@media(prefers-reduced-motion:reduce){${D} .mt62-mais svg{transition:none}}`;
  document.head.appendChild(st);
})();
