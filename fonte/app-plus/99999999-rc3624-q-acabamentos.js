// =====================================================================
// RC 36.24 — acabamentos
// ---------------------------------------------------------------------
//  1. Biblioteca: cada exercício com o próprio desenho (os 54 sem desenho exato continuam com o músculo).
//  2. Registrar atividade: uma tela só. A versão curta (saveActivityLog) fica como reserva.
//  3. Configurações: "Notificações e som" num lugar só, com ícones certos.
//  4. Plano: "Intermediário" com acento. Histórico: botão "Mostrar" do tamanho do texto.
// =====================================================================
(function(){
  if(typeof document === 'undefined') return;
  const $id = i => document.getElementById(i), depois = (f, g) => { try{ if(typeof mtGancho === 'function' && typeof window[f] === 'function') mtGancho(f, { depois:g }); }catch(e){} };
  const chave = n => String(n || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

  // 1. Biblioteca
  function biblioteca(){
    document.querySelectorAll('#lib-list .lx-item:not([data-ds]),#scr-library .lx-item:not([data-ds])').forEach(el => { el.dataset.ds = '1'; const n = el.querySelector('.lx-name'), i = el.firstElementChild; if(!n || !i || i.classList.contains('lx-info')) return;
      const x = (window.MT_EXI || {})[chave(n.textContent)]; if(!x) return; const im = document.createElement('img'); im.className = 'lx-ds'; im.width = im.height = 56; im.loading = 'lazy'; im.decoding = 'async'; im.alt = ''; im.src = './exercicios/' + x[0][x[0].length - 1] + '.webp'; im.onerror = () => im.replaceWith(i); i.replaceWith(im); }); }
  depois('renderLibrary', biblioteca); depois('filterLib', biblioteca); depois('setLibFilter', biblioteca);
  try{ const b = $id('lib-search'); if(b) b.placeholder = 'Buscar exercício, músculo ou equipamento'; const l = $id('lib-list'); if(l) new MutationObserver(biblioteca).observe(l, { childList:true }); }catch(e){}

  // 2. Registrar atividade: a tela completa serve para corrida, caminhada e bike, com ou sem plano
  const curta = window.openActivityLog;
  if(typeof curta === 'function' && typeof window.openRunLog === 'function'){
    window.openActivityLog = function(tipo){
      if(!(typeof state !== 'undefined' && state && state.modules && state.modules.run)) return curta.apply(this, arguments);
      const r = window.openRunLog('livre'); const o = /^(corrida|caminhada|bike)$/.test(tipo || '') && document.querySelector('#rl-type .opt[data-val="' + tipo + '"]'); if(o) o.click(); return r; };
    try{ openActivityLog = window.openActivityLog; }catch(e){}
  }
  depois('saveRunLog', () => { try{ const h = state.modules.run.history || [], e = h[h.length - 1]; if(e && /\d\.\d+\s?km/.test(e.name || '')){ e.name = e.name.replace(/(\d)\.(\d+)\s?km/, '$1,$2 km'); saveData(); } }catch(x){} });

  // 3. Configurações
  const SINO = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 9a6 6 0 1 0-12 0c0 6-2.500 7-2.500 7h17S18 15 18 9"/><path d="M10 20a2.200 2.200 0 0 0 4 0"/></svg>',
    SOM = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 10v4h3.500L12 18V6L7.500 10z"/><path d="M15.500 9.500a3.500 3.500 0 0 1 0 5M18 7a7 7 0 0 1 0 10"/></svg>';
  function config(){
    document.querySelectorAll('#cfg-menu [data-k="assistente"]').forEach(e => { e.style.display = 'none'; });
    document.querySelectorAll('#cfg-menu [data-k="sons"]').forEach(e => { e.hidden = false; e.style.removeProperty('display'); e.classList.add('cfg-volta'); const t = e.querySelector('.cfg-txt'); if(t && !/^Notificações e som/.test(t.textContent)) t.innerHTML = '<b>Notificações e som</b><small>avisos, cronômetro, música e vibração</small>'; });
    const v = $id('cfg-vista'), t = $id('cfg-titulo'); if(v && t && v.dataset.sec === 'sons' && t.textContent !== 'Notificações e som') t.textContent = 'Notificações e som';
    const troca = (id, svg) => { const r = $id(id), s = r && r.firstElementChild; if(s && !s.dataset.q){ const n = document.createElement('span'); n.className = 'cfg-ic24'; n.dataset.q = '1'; n.setAttribute('aria-hidden', 'true'); n.innerHTML = svg; s.replaceWith(n); } };
    troca('mt359-cfg-notif-row', SINO); troca('audio-row', SOM); }
  ['renderProfile', 'cfgIr', 'goTab', 'mt359Limpar'].forEach(f => depois(f, () => { config(); mtLogo(config, 60); })); config();

  // 4. Plano
  depois('renderPlan', () => { const d = $id('plan-details') || $id('scr-plan'); if(!d) return; const w = document.createTreeWalker(d, 4), T = { Intermediario:'Intermediário', Avancado:'Avançado', intermediario:'Intermediário', avancado:'Avançado', iniciante:'Iniciante' }; let n; while((n = w.nextNode())){ const k = n.nodeValue.trim(); if(T[k]) n.nodeValue = n.nodeValue.replace(k, T[k]); } });

  const s = document.createElement('style'); s.id = 'rc3624-acab-css';
  s.textContent = `
#modal-inner .pf-toggle-row{display:flex!important;flex-direction:row!important;align-items:center;justify-content:space-between;gap:12px}#modal-inner .pf-toggle-row>span{flex:1;min-width:0}#modal-inner .pf-toggle-row input{flex:none!important;width:22px!important;height:22px!important;margin:0!important}
.lx-ds{flex:none;width:56px;height:56px;border-radius:13px;object-fit:cover;background:#d8f0fb}html:not(.tema-claro) .lx-ds{filter:brightness(.93)}
#lib-search{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%238a97a8' stroke-width='2.2' stroke-linecap='round'%3E%3Ccircle cx='11' cy='11' r='6.500'/%3E%3Cpath d='m16 16 4.500 4.500'/%3E%3C/svg%3E");background-repeat:no-repeat;background-position:14px 50%;background-size:20px;padding-left:44px!important}
.cfg-ic24{display:inline-grid;place-items:center;width:24px;height:24px;color:var(--primary-2,var(--primary));flex:none}.cfg-ic24 svg{display:block}
.fc-entrada{border-radius:16px!important;border:1px solid var(--line-primary,var(--border))!important;background:linear-gradient(160deg,rgba(var(--primary-rgb),.14),transparent 70%),var(--surface)!important;font-size:16px!important;min-height:64px!important;color:var(--text-strong,var(--text))!important}
#rl-type .opt{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;min-height:58px}
.sec-tg{min-width:84px!important;padding:10px 14px!important}
.col-btn,.mt355-mostrar,#scr-history .card button[aria-expanded]:not(.col-chev),#scr-perf .card button[aria-expanded].col-txt{width:auto!important;min-width:0!important;height:auto!important;min-height:36px!important;padding:6px 14px!important;border-radius:99px!important;white-space:nowrap}
`;
  document.head.appendChild(s);
})();
