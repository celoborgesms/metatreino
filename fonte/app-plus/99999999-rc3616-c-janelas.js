// =====================================================================
// RC 36.16 (Etapa C) — UMA JANELA SÓ para o app inteiro.
//  • Topo fixo com título e ✕, sempre à vista; ações principais (Salvar, Confirmar…) fixas embaixo; o meio rola.
//  • Teclado do celular: a janela encolhe para a área livre e o campo em uso fica visível.
//  • Celular deitado, tablet e computador têm largura e altura próprias; no computador todas abrem no centro.
//  • mtPerguntar(): confirmações e perguntas no visual do app, no lugar de confirm() e prompt() do navegador.
//  • Avisos rápidos sobem para o topo (não cobrem mais o botão principal).
// O conteúdo das janelas não muda: o topo e o rodapé são montados sobre o que cada tela já desenhava,
// logo depois de desenhar e antes de aparecer (sem piscar). Exercício, vídeo, conversa com IA e prêmio têm desenho próprio e ficam como estão.
// =====================================================================
(function(){
  if(typeof window === 'undefined' || typeof document === 'undefined') return;
  const $id = i => document.getElementById(i);
  const mb = $id('modal-back'), mi = $id('modal-inner'); if(!mb || !mi) return;
  const FECHA = /^\s*(✕|×|x|✖)?\s*(fechar)?\s*$/i;
  const propria = () => mb.classList.contains('award-dark') || mb.classList.contains('video-open') || mb.classList.contains('ex-open') || mb.classList.contains('mt367-tela-chat') || mi.classList.contains('modal-ex') || mi.classList.contains('modal-video');
  const some = e => e.tagName === 'STYLE' || e.tagName === 'SCRIPT' || e.hidden || e.classList.contains('modal-x') || getComputedStyle(e).display === 'none';
  let fazendo = false, voltaFoco = null;

  function soBotoes(e){
    if(e.matches('button,a.btn')) return true;
    if(!/^(DIV|FOOTER|NAV)$/.test(e.tagName) || e.querySelector('input,select,textarea,h1,h2,h3,h4,p,svg.graf')) return false;
    const b = [...e.querySelectorAll('button,a.btn')]; if(!b.length || b.length > 3) return false;
    const limpo = t => (t || '').replace(/\s+/g, ''); return limpo(e.textContent) === limpo(b.map(x => x.textContent).join(''));
  }
  function arruma(){
    if(fazendo) return; fazendo = true;
    try{
      const vazia = !mi.firstElementChild;
      if(propria() || vazia){ mi.classList.remove('jan', 'jan-com-pe'); return; }
      mi.classList.add('jan');
      if(!mi.hasAttribute('role')){ mi.setAttribute('role', 'dialog'); mi.setAttribute('aria-modal', 'true'); mi.tabIndex = -1; }
      let topo = mi.querySelector(':scope > .jan-topo');
      let raiz = mi; const filhos = r => [...r.children].filter(e => !e.classList.contains('jan-topo') && !e.classList.contains('jan-descarta') && !some(e));
      for(let i = 0; i < 3; i++){ const f = filhos(raiz); if(f.length === 1 && /^(DIV|FORM|SECTION)$/.test(f[0].tagName) && f[0].children.length > 1 && !getComputedStyle(f[0]).display.includes('grid')) raiz = f[0]; else break; }
      if(!topo){
        topo = document.createElement('header'); topo.className = 'jan-topo';
        const x = document.createElement('button'); x.type = 'button'; x.className = 'jan-x'; x.setAttribute('aria-label', 'Fechar'); x.innerHTML = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>';
        x.onclick = () => closeModal();
        const pri = filhos(raiz)[0]; let tit = null;
        if(pri && (/^H[1-4]$/.test(pri.tagName) || (pri.offsetHeight <= 104 && pri.querySelector('h1,h2,h3,h4') && !pri.querySelector('input,select,textarea')))) tit = pri;
        if(tit) topo.appendChild(tit); else topo.classList.add('sem-titulo');
        topo.appendChild(x); mi.prepend(topo);
        const h = topo.querySelector('h1,h2,h3,h4') || mi.querySelector('h1,h2,h3,h4'); mi.setAttribute('aria-label', ((h && h.textContent) || 'Janela').trim().slice(0, 80));
        // um ✕ só: os que cada tela desenhava somem
        mi.querySelectorAll('.modal-x').forEach(b => b.classList.add('jan-some'));
        topo.querySelectorAll('button:not(.jan-x)').forEach(b => { if(FECHA.test(b.textContent) && /fechar/i.test((b.getAttribute('aria-label') || '') + b.textContent + (b.getAttribute('onclick') || '').replace('closeModal', 'fechar'))) b.classList.add('jan-some'); });
      }
      if(!mi.querySelector('.jan-pe')){
        const f = filhos(raiz).filter(e => !e.classList.contains('jan-salvo')), pe = []; let alt = 0;
        for(let i = f.length - 1; i > 0 && pe.length < 3; i--){ if(!soBotoes(f[i])) break; alt += f[i].offsetHeight + 8; if(alt > 176) break; pe.unshift(f[i]); }
        const bt = pe.flatMap(e => e.matches('button,a') ? [e] : [...e.querySelectorAll('button,a.btn')]);
        bt.filter(b => /^\s*Fechar\s*$/i.test(b.textContent)).forEach(b => b.classList.add('jan-some'));       // o ✕ do topo já faz isso
        if(bt.filter(b => !b.classList.contains('jan-some')).length && bt.some(b => b.classList.contains('btn-primary') || /salvar|confirmar|aplicar|registrar|concluir|usar |pronto|continuar/i.test(b.textContent))){
          const d = document.createElement('div'); d.className = 'jan-pe'; pe[0].before(d); pe.forEach(e => d.appendChild(e));
        }
      }
      mi.classList.toggle('jan-com-pe', !!mi.querySelector('.jan-pe'));
    }catch(e){ console.log('janela:', e); }
    finally{ ob.takeRecords(); fazendo = false; }
  }
  const ob = new MutationObserver(() => arruma());
  ob.observe(mi, { childList:true });
  new MutationObserver(() => {
    const on = mb.classList.contains('on');
    if(on && !mb.__on){ mb.__on = true; voltaFoco = document.activeElement; arruma(); teclado(); try{ if(!mi.contains(document.activeElement)) mi.focus({ preventScroll:true }); }catch(e){} }
    else if(!on && mb.__on){ mb.__on = false; try{ if(voltaFoco && voltaFoco.isConnected && voltaFoco !== document.body) voltaFoco.focus({ preventScroll:true }); }catch(e){} voltaFoco = null; }
    else if(on) arruma();
  }).observe(mb, { attributes:true, attributeFilter:['class'] });
  // Tab fica dentro da janela
  document.addEventListener('keydown', e => {
    if(e.key !== 'Tab') return; const cx = $id('mt-perg') || (mb.classList.contains('on') ? mi : null); if(!cx) return;
    const f = [...cx.querySelectorAll('button,a[href],input,select,textarea,[tabindex]:not([tabindex="-1"])')].filter(x => !x.disabled && x.offsetParent); if(!f.length) return;
    const a = document.activeElement, i = f.indexOf(a);
    if(!cx.contains(a) || (e.shiftKey && i <= 0)) { e.preventDefault(); f[e.shiftKey ? f.length-1 : 0].focus(); } else if(!e.shiftKey && i === f.length-1){ e.preventDefault(); f[0].focus(); }
  });

  // ---------- teclado do celular ----------
  const vv = window.visualViewport;
  function teclado(){
    if(!vv) return; const aberto = window.innerHeight - vv.height > 120 && vv.scale < 1.05, h = document.documentElement;
    h.classList.toggle('jan-teclado', aberto);
    if(aberto){ h.style.setProperty('--vvh', Math.round(vv.height) + 'px'); h.style.setProperty('--vvt', Math.round(vv.offsetTop) + 'px'); }
    const a = document.activeElement;
    if(aberto && a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName) && (mi.contains(a) || a.closest('#mt-perg')) && !mb.classList.contains('mt367-tela-chat')){ clearTimeout(teclado.t); teclado.t = setTimeout(() => { try{ a.scrollIntoView({ block:'center', behavior:'auto' }); }catch(e){} }, 60); }
  }
  if(vv){ vv.addEventListener('resize', teclado); vv.addEventListener('scroll', teclado); }
  mi.addEventListener('focusin', () => setTimeout(teclado, 280));

  // ---------- perguntas do app ----------
  let perg = null, ignora = null;
  function resolve(r){
    if(!perg) return; const p = perg; perg = null; p.el.remove(); try{ if(p.foco && p.foco.isConnected) p.foco.focus({ preventScroll:true }); }catch(e){}
    // tira do histórico a entrada da pergunta ANTES de responder: o Voltar do Android não fecha a janela de baixo por engano
    if(history.state && history.state.mtPerg){ let ok = false; const fim = () => setTimeout(() => { if(ok) return; ok = true; ignora = null; p.ok(r); }, 0); ignora = fim; setTimeout(fim, 400); history.back(); }
    else p.ok(r);
  }
  window.mtPerguntar = function(o){
    if(perg) resolve(perg.nao);
    return new Promise(ok => {
      const campo = 'valor' in o, el = document.createElement('div'); el.id = 'mt-perg';
      el.innerHTML = `<div class="mp-cx" role="${campo ? 'dialog' : 'alertdialog'}" aria-modal="true" aria-labelledby="mp-t"><h3 id="mp-t">${mtEsc(o.titulo)}</h3>${o.texto ? `<p>${mtEsc(o.texto)}</p>` : ''}${campo ? `<input class="input" id="mp-v" aria-labelledby="mp-t" value="${mtEsc(o.valor)}" placeholder="${mtEsc(o.exemplo || '')}" maxlength="${o.max || 200}" ${o.modo ? `inputmode="${o.modo}"` : ''}>` : ''}<div class="mp-a"><button type="button" class="btn btn-ghost" data-r="0">${mtEsc(o.nao || 'Cancelar')}</button><button type="button" class="btn ${o.perigo ? 'mp-perigo' : 'btn-primary'}" data-r="1">${mtEsc(o.sim || 'Confirmar')}</button></div></div>`;
      const nao = campo ? null : false; perg = { el, ok, nao, foco:document.activeElement };
      const sim = () => resolve(campo ? el.querySelector('#mp-v').value : true);
      el.addEventListener('click', e => { const b = e.target.closest('button'); if(b) b.dataset.r === '1' ? sim() : resolve(nao); else if(e.target === el) resolve(nao); });
      el.addEventListener('keydown', e => { if(e.key === 'Escape'){ e.preventDefault(); e.stopPropagation(); resolve(nao); } else if(e.key === 'Enter' && e.target.id === 'mp-v'){ e.preventDefault(); sim(); } });
      document.body.appendChild(el); try{ history.pushState({ mtPerg:1 }, ''); }catch(e){}
      const f = el.querySelector(campo ? '#mp-v' : '[data-r="0"]'); try{ f.focus({ preventScroll:true }); if(campo) f.select(); }catch(e){} teclado();
    });
  };
  const _fecha = window.closeModal;
  window.closeModal = function(){ if(ignora) return; if(perg){ const p = perg; if(history.state && history.state.mtPerg) return resolve(p.nao); perg = null; p.el.remove(); p.ok(p.nao); return; } return _fecha.apply(this, arguments); };
  try{ closeModal = window.closeModal; }catch(e){}
  // antes dos outros ouvintes: o Voltar com pergunta aberta é só da pergunta (a janela de baixo e o "sair do app" não reagem)
  addEventListener('popstate', e => {
    if(ignora){ e.stopImmediatePropagation(); const f = ignora; f(); return; }
    if(perg && !(history.state && history.state.mtPerg)){ e.stopImmediatePropagation(); const p = perg; perg = null; p.el.remove(); p.ok(p.nao); }
  }, true);

  // ---------- computador: a grade reserva a altura de TODOS os cartões ----------
  function grade(){
    if(!document.documentElement.classList.contains('mt-desk')) return;
    const w = document.querySelector('.screen.active .wrap.dk-grade'); if(!w) return;
    [...w.children].forEach(e => { const c = getComputedStyle(e); if(c.display === 'none' || c.position === 'absolute') return; const h = Math.ceil(e.getBoundingClientRect().height); if(!h) return; const s = 'span ' + Math.ceil((h + 20)/4); if(e.style.gridRowEnd !== s) e.style.gridRowEnd = s; });
  }
  let tg = 0; const agenda = () => { cancelAnimationFrame(tg); tg = requestAnimationFrame(grade); };
  try{
    const ro = new ResizeObserver(agenda), vistos = new WeakSet();
    const liga = () => { document.querySelectorAll('.wrap.dk-grade > *').forEach(e => { if(!vistos.has(e)){ vistos.add(e); ro.observe(e); } }); agenda(); };
    document.querySelectorAll('.screen .wrap').forEach(w => new MutationObserver(liga).observe(w, { childList:true, attributes:true, attributeFilter:['class'] }));
    document.querySelectorAll('.screen').forEach(s => new MutationObserver(liga).observe(s, { attributes:true, attributeFilter:['class'] }));
    addEventListener('resize', liga); liga();
  }catch(e){}

  const s = document.createElement('style'); s.id = 'rc3616-janelas';
  s.textContent = `
.modal-back{padding:max(14px,env(safe-area-inset-top,0px)) 14px max(14px,env(safe-area-inset-bottom,0px))}
html #modal-inner.jan{padding:0 20px;max-width:440px;max-height:calc(100dvh - 28px - env(safe-area-inset-top,0px) - env(safe-area-inset-bottom,0px));overflow-y:auto;overscroll-behavior:contain;scrollbar-width:thin;scroll-padding:72px 0 88px;outline:0}
#modal-inner.jan:not(.jan-com-pe)::after{content:'';display:block;height:20px}
.jan-topo{position:sticky;top:0;z-index:6;display:flex;align-items:center;gap:8px;margin:0 -20px 12px;padding:10px 8px 10px 20px;background:var(--t-modal,var(--bg-2));border-bottom:1px solid var(--border)}
.jan-topo>:first-child:not(.jan-x){flex:1 1 auto;min-width:0;margin:0!important}
#modal-inner .jan-topo h1,#modal-inner .jan-topo h2,#modal-inner .jan-topo h3{font-size:20px;line-height:1.2;margin:0!important;text-align:left;overflow-wrap:anywhere}
.jan-x{flex:none;width:44px;height:44px;border:0;border-radius:50%;background:none;color:var(--text-dim);display:grid;place-items:center;cursor:pointer;margin-left:auto}
.jan-x:hover{background:var(--surface-2);color:var(--text-strong)}
.jan-topo.sem-titulo{height:0;padding:0;margin:0;border:0;background:none;overflow:visible;align-items:flex-start}
.jan-topo.sem-titulo .jan-x{margin:8px -12px 0 auto;background:var(--surface-2);width:40px;height:40px;box-shadow:0 2px 8px rgba(0,0,0,.18)}
.jan-topo.sem-titulo + *{margin-top:22px}
.jan-some{display:none!important}
.jan-pe{position:sticky;bottom:0;z-index:5;margin:14px -20px 0;padding:12px 20px 14px;background:var(--t-modal,var(--bg-2));border-top:1px solid var(--border);display:flex;flex-direction:column;gap:8px}
.jan-pe>*{margin:0!important}
.jan-topo ~ .jan-descarta{z-index:7}
/* teclado aberto: a janela ocupa a área livre */
html.jan-teclado .modal-back.on:not(.mt367-tela-chat),html.jan-teclado #mt-perg{top:var(--vvt,0);bottom:auto;height:var(--vvh,100dvh);padding:6px}
html.jan-teclado .modal-back.on:not(.mt367-tela-chat) #modal-inner{max-height:calc(var(--vvh,100dvh) - 12px)!important}
html.jan-teclado .modal-back.ex-open #modal-inner.modal-ex{height:calc(var(--vvh,100dvh) - 12px)!important}
html.jan-teclado .jan-topo{padding-top:4px;padding-bottom:4px}
html.jan-teclado .jan-pe{padding:8px 20px}
/* tablet, deitado e computador */
@media (min-width:700px){html #modal-inner.jan{max-width:600px}}
@media (max-height:500px){
  .modal-back{padding:6px max(10px,env(safe-area-inset-right,0px)) 6px max(10px,env(safe-area-inset-left,0px))}
  html #modal-inner.jan{max-width:680px;max-height:calc(100dvh - 12px)}
  .jan-topo{padding-top:2px;padding-bottom:2px;margin-bottom:8px}
  .jan-pe{flex-direction:row-reverse;padding:7px 20px}.jan-pe>*{flex:1 1 0;min-width:0}
}
html.mt-desk .modal-back.dk-painel{justify-content:center;align-items:center;padding:24px}
html.mt-desk .modal-back.dk-painel .modal,html.mt-desk #modal-inner.jan{width:100%;max-width:640px;height:auto;max-height:calc(100vh - 48px);border-radius:var(--t-rm,22px);border:1px solid var(--t-modal-bd,var(--border-strong));animation:mtModalIn .22s ease-out}
html.mt-desk .jan-pe{flex-direction:row-reverse;justify-content:flex-start}
html.mt-desk .jan-pe>*{width:auto;flex:0 1 auto;min-width:150px}
html.mt-desk .jan-pe>div{display:flex;flex:1 1 auto}
html.mt-desk #scr-perf .wrap.dk-grade>.pf-sec{display:none}
/* avisos rápidos: no topo, sem cobrir botões */
html #toast-wrap,html body:has(#rest-timer-banner) #toast-wrap,html body:has(#rest-timer-banner.min) #toast-wrap{top:calc(10px + env(safe-area-inset-top,0px));bottom:auto;right:14px;z-index:640}
html #toast-wrap .toast{border-radius:14px;max-width:440px!important}
/* perguntas */
#mt-perg{position:fixed;inset:0;z-index:660;display:grid;place-items:center;padding:18px;background:var(--scrim)}
.mp-cx{width:100%;max-width:400px;max-height:100%;overflow:auto;box-sizing:border-box;padding:20px;border-radius:var(--t-rm,20px);background:var(--bg-2);border:1px solid var(--border-strong);box-shadow:var(--shadow-md);animation:mtModalIn .2s ease-out}
.mp-cx h3{margin:0 0 6px;font-size:20px;line-height:1.25;color:var(--text-strong)}
.mp-cx p{margin:0 0 4px;font-size:16px;line-height:1.45;color:var(--text-dim)}
.mp-cx .input{width:100%;box-sizing:border-box;margin-top:10px;font-size:18px;min-height:50px}
.mp-a{display:flex;gap:10px;margin-top:18px}.mp-a .btn{flex:1 1 0;min-height:48px}
.mp-perigo{background:var(--danger);color:#1c0506;border:0;font-weight:700}
html.tema-claro .mp-perigo{color:#fff}
@media (prefers-reduced-motion:reduce){.mp-cx,html.mt-desk #modal-inner.jan{animation:none}}
`;
  document.head.appendChild(s);
  if(mb.classList.contains('on')) arruma();
})();
