// ============================================================================================
// RC 28 — Evolução visual (Etapa B, lotes B1–B3), aprovada pelo Marcelo em 06/12 ("todos os recomendados").
// Só aparência: nenhuma lógica de treino, cálculo, dado ou regra do Firebase muda aqui.
//  B1  críticos: filtros da Evolução roláveis · sem "undefined" nas linhas do plano · zoom bloqueado + campos 16 px
//  B2  componentes compartilhados: texto mínimo legível, botões/segmentados/chips padronizados com estados,
//      alvos de toque ≥ 40 px, cor de destaque com moderação, ícones de traço nos elementos de estrutura
//  B3  Início e Treinos: descanso compacto, sem dado repetido, treino do dia sem blocos redundantes, profundidade
// A Metamorfose e as animações sazonais não são tocadas.
// ============================================================================================

// ---------- B1 · C2: linha de detalhe sem valor não aparece (ex.: "Terreno: undefined" em plano de caminhada) ----------
function r28LimpaLinhas(raiz){
  try{
    if(!raiz) return;
    raiz.querySelectorAll('div').forEach(l=>{
      if(l.children.length !== 2) return;
      const v = l.children[1]; if(v.tagName !== 'B') return;
      const t = (v.textContent || '').trim();
      if(t === 'undefined' || t === 'null' || t === 'NaN' || t === '' || /^undefined\b|\bundefined$/.test(t)) l.style.display = 'none';
    });
  }catch(e){}
}
mtGancho('renderPlan', { depois(){ r28LimpaLinhas($('plan-details')); } });
mtGancho('renderProfile', { depois(){ r28LimpaLinhas($('pf-plan-card')); } });

// ---------- B1 · C3: sem zoom (pedido do Marcelo) ----------
// Android/Chrome: a meta viewport (index.html) já bloqueia. iPhone/Safari ignora essa meta desde o iOS 10:
// bloqueio do gesto de pinça aqui; o toque duplo sai com touch-action: manipulation (CSS abaixo).
// O mapa do percurso (Leaflet) continua com zoom próprio.
(function(){
  const livre = e=>{ const t = e.target; return !!(t && t.closest && t.closest('.leaflet-container, [data-permite-zoom]')); };
  try{
    ['gesturestart','gesturechange','gestureend'].forEach(ev=>document.addEventListener(ev, e=>{ if(!livre(e)) e.preventDefault(); }, { passive:false }));
    document.addEventListener('touchmove', e=>{ if(e.touches && e.touches.length > 1 && !livre(e)) e.preventDefault(); }, { passive:false });
  }catch(e){}
})();

// ---------- B2: ícones de traço nos elementos de ESTRUTURA também no estilo "emoji" ----------
// No estilo emoji, títulos, botões, rótulos e chips usavam emojis (📋 📚 ⏱️ 💪 📅…), que mudam de desenho em
// cada celular (o 📅 do Android mostra "July 17"). Agora esses lugares usam sempre o ícone de traço; o emoji
// continua nas mensagens, avisos, conversa do assistente e comemorações. Usa o mesmo conversor do estilo
// minimalista (sobrioProcessa), só que limitado à estrutura.
const R28_ESTRUTURA = 'button, .btn, h1, h2, h3, .card-icon, #plan-week, #plan-phase, .stat-mini-emo, #modal-inner > div > div[style*="font-size:40px"], .info-cell-icon, .rest-emoji, .sec-title, .section-lbl, .brand-tag, .nxchip, .filter-chip, .seg, .ql-btn, .tab, .nd, .plan-badge, .stat-lbl, .card-title, .pf-row-title';
const R28_MENSAGEM = '#toast, .toast, [data-manter-emoji], #modal-back.award-dark, .ma-msg, .ma-bolha, .chat-msg, .quote, #daily-quote';
function r28Estrutura(raiz){
  if(document.documentElement.classList.contains('sobrio') || typeof sobrioProcessa !== 'function') return;
  const alvos = new Set();
  if(raiz.nodeType === 3){ const p = raiz.parentElement && raiz.parentElement.closest(R28_ESTRUTURA); if(p) alvos.add(p); }
  else if(raiz.nodeType === 1){
    if(raiz.matches(R28_ESTRUTURA)) alvos.add(raiz);
    else { const p = raiz.closest(R28_ESTRUTURA); if(p) alvos.add(p); }
    raiz.querySelectorAll(R28_ESTRUTURA).forEach(e=>alvos.add(e));
  }
  alvos.forEach(e=>{ if(!e.closest(R28_MENSAGEM)) try{ sobrioProcessa(e); }catch(x){} });
}
(function(){
  let obs = null, agendado = false; const fila = new Set();
  function liga(){
    if(obs || document.documentElement.classList.contains('sobrio')) return;
    try{ r28Estrutura(document.body); }catch(e){}
    obs = new MutationObserver(muts=>{
      muts.forEach(mu=>{ mu.addedNodes && mu.addedNodes.forEach(nd=>fila.add(nd)); if(mu.type === 'characterData') fila.add(mu.target); });
      if(agendado) return; agendado = true;
      requestAnimationFrame(()=>{ agendado = false; if(!obs) return; obs.disconnect();
        try{ fila.forEach(nd=>{ if(document.body.contains(nd)) r28Estrutura(nd); }); }catch(e){} fila.clear();
        obs.observe(document.body, { childList:true, subtree:true, characterData:true }); });
    });
    obs.observe(document.body, { childList:true, subtree:true, characterData:true });
  }
  function desliga(){ if(obs){ obs.disconnect(); obs = null; } }
  window.r28EstruturaLiga = liga;
  // troca de estilo pelo Perfil: liga/desliga junto
  ['setEstiloIcones'].forEach(n=>{ if(typeof window[n] === 'function') mtGancho(n, { depois(){ setTimeout(()=>{ if(document.documentElement.classList.contains('sobrio')) desliga(); else liga(); }, 0); } }); });
  if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', liga); else setTimeout(liga, 0);
})();

// ---------- B3: Treinos — o treino do dia sem blocos redundantes ----------
// Antes: 3 blocos grandes (Duração · Exercícios · Dia). O "Dia" repete o seletor SEG/QUA/SEX logo acima.
// Agora: 2 etiquetas compactas dentro do cartão ("59 min" · "7 exercícios" / "5 km").
function r28InfoTreino(){
  try{
    document.querySelectorAll('#scr-sessions .info-grid:not(.r28-ok)').forEach(g=>{
      const cel = [...g.querySelectorAll('.info-cell')];
      const lbl = c=>((c.querySelector('.info-cell-lbl') || {}).textContent || '').trim().toUpperCase();
      const val = c=>((c.querySelector('.info-cell-val') || {}).textContent || '').trim();
      const dur = cel.find(c=>lbl(c) === 'DURAÇÃO'), ex = cel.find(c=>lbl(c) === 'EXERCÍCIOS'), dist = cel.find(c=>lbl(c) === 'DISTÂNCIA');
      if(!dur && !ex && !dist) return;
      const chip = (ico, txt)=>`<span class="r28-chip">${_icoHtml(ico)}<span>${txt}</span></span>`;
      const partes = [];
      if(dur) partes.push(chip('clock', `<b>${mtEsc(val(dur))}</b>`));
      if(ex){ const n = parseInt(val(ex), 10); partes.push(chip('dumbbell', `<b>${isNaN(n) ? mtEsc(val(ex)) : n}</b> ${n === 1 ? 'exercício' : 'exercícios'}`)); }
      if(dist){ const v = val(dist); partes.push(chip('route', `<b>${mtEsc(v)}</b>${/km|m\b/i.test(v) ? '' : ' km'}`)); }
      g.classList.add('r28-ok', 'r28-chips'); g.innerHTML = partes.join('');
    });
  }catch(e){ console.log('RC28 treino do dia:', e); }
}
mtGancho('renderSessionDetail', { depois(){ r28InfoTreino(); } });
mtGancho('renderSessions', { depois(){ r28InfoTreino(); } });
// subtítulo do topo de Treinos acompanha a modalidade do plano (Musculação / Híbrido / Calistenia / Corrida)
function r28TagTreinos(){
  try{
    const t = $('sessions-tag'); if(!t) return;
    const m = state.active === 'run' ? 'Corrida' : (({ calistenia:'Calistenia', hibrido:'Híbrido' })[typeof modalidadeAtual === 'function' ? modalidadeAtual() : ''] || 'Musculação');
    const novo = 'Sessões · ' + m; if(t.textContent !== novo) t.textContent = novo;
  }catch(e){}
}
mtGancho('renderSessions', { depois(){ r28TagTreinos(); } });

// ---------- B3: Início — o peso não aparece duas vezes ----------
// Se o bloco "Peso" estiver visível no Início, o "Seu progresso" não repete a linha do peso (e vice-versa,
// quem escondeu o bloco continua vendo o peso no "Seu progresso"). Nada é removido das opções.
function r28PesoUmaVez(){
  try{
    const bloco = document.querySelector('#home-metrics .met[onclick*="add-weight"]');
    const visivel = !!bloco && bloco.offsetParent !== null && getComputedStyle(bloco).display !== 'none';
    document.querySelectorAll('#home-evo .sp-l').forEach(l=>{ if(l.querySelector('[data-i="scale"]')) l.classList.toggle('r28-oculta', visivel); });
  }catch(e){}
}
mtGancho('renderHome', { depois(){ r28PesoUmaVez(); setTimeout(r28PesoUmaVez, 60); } });
if(typeof window.aplicaInicio === 'function') mtGancho('aplicaInicio', { depois(){ r28PesoUmaVez(); } });

// links soltos e pequenos (Personalizar início, Termos, Sair do desafio…): área de toque ampliada por fora,
// sem mudar o desenho. Links dentro de parágrafos ficam como estão.
function r28Links(){
  try{
    document.querySelectorAll('.screen.active a:not(.btn):not(.r28-lnk)').forEach(a=>{
      if(a.closest('p, li, .note, .card-sub')) return;
      const r = a.getBoundingClientRect(); if(r.height && r.height < 30) a.classList.add('r28-lnk');
    });
  }catch(e){}
}
mtGancho('goTab', { depois(){ setTimeout(r28Links, 80); } });

// ---------- B4: Progresso — a dica "Toque no gráfico para ver os valores" aparece só no 1º gráfico da tela ----------
function r28DicaGrafico(){
  try{ document.querySelectorAll('.screen.active').forEach(sc=>{ const d = [...sc.querySelectorAll('.ch-tip')].filter(x=>x.offsetParent !== null || x.style.display === 'none'); d.forEach((x,i)=>{ x.style.display = i === 0 ? '' : 'none'; }); }); }catch(e){}
}
mtGancho('goTab', { depois(){ setTimeout(r28DicaGrafico, 120); } });

// ---------- B5: confirmação com ícone de alerta em traço (o ⚠️ era emoji nos dois estilos) ----------
const R28_ALERTA = '<path d="M12 4.2 2.8 19.5h18.4L12 4.2z"/><path d="M12 10v4.4"/><circle cx="12" cy="16.9" r=".6" fill="currentColor"/>';
function r28IconeConfirma(){
  try{
    const d = document.querySelector('#modal-inner > div > div[style*="font-size:40px"]');
    if(d && /⚠/.test(d.textContent)) d.innerHTML = `<i class="ico r28-alerta" aria-hidden="true"><svg viewBox="0 0 24 24">${R28_ALERTA}</svg></i>`;
  }catch(e){}
}
if(typeof window.appConfirm === 'function') mtGancho('appConfirm', { depois(){ r28IconeConfirma(); } });

// ---------- estilos ----------
(function(){
  if(document.getElementById('rc28-visual-css')) return;
  const st = document.createElement('style'); st.id = 'rc28-visual-css';
  st.textContent = `
/* ===== B1 ===== */
html{touch-action:manipulation;-webkit-text-size-adjust:100%;text-size-adjust:100%}
/* campos com 16 px: o iPhone não dá zoom sozinho ao tocar num campo */
html input:not([type=checkbox]):not([type=radio]):not([type=range]):not([type=color]),html select,html textarea{font-size:16px!important}
/* filtros da Evolução: uma linha que ROLA (antes cortava 3 das 6 opções) */
html #perf-evo .evo-chips{flex-wrap:nowrap!important;overflow-x:auto!important;overflow-y:hidden;scrollbar-width:none;-webkit-overflow-scrolling:touch;
  scroll-padding-inline:6px;padding-bottom:2px;mask-image:linear-gradient(90deg,#000 86%,transparent);-webkit-mask-image:linear-gradient(90deg,#000 86%,transparent)}
html #perf-evo .evo-chips .nxchip{flex:0 0 auto!important;white-space:nowrap}

/* ===== B2 · tokens ===== */
:root{--r28-r-btn:14px;--r28-r-chip:999px;--r28-h-btn:46px;--r28-h-comp:38px;
  --r28-acc-suave:rgba(var(--primary-rgb,52,211,153),.12);--r28-acc-traco:rgba(var(--primary-rgb,52,211,153),.38)}

/* ===== B2 · texto mínimo legível (rótulos ≥ 11 px, leitura ≥ 12 px) ===== */
html .lx-tag,html .hist-chip,html .cal-wd,html .dc-dia,html .dc-ok,html .stat-lbl,html .stat-note,html .stat-mini-lbl,html .pr-per,
html .plan-badge,html .brand-tag,html .si-n,html .info-cell-lbl,html .dn-mark,html .cq-prog,html .cq-rar,html .tr-anda-st,html .smart-k,html .ev-kicker,html .cq-cont span,html .chal-cq-n small{font-size:11px!important}
html .hist-day-lbl,html .section-lbl,html .ed-dica-rod,html .note-line,html .sp-sub,html .sec-tg,html .tapdica,html .cq-desc,html .cq-grupo-t,html .antic-day,html .evf-seta,html .mt-sec{font-size:12px!important}
html .screen [style*="font-size:8px"],html .screen [style*="font-size:9px"],html .screen [style*="font-size:9.5px"],html .screen [style*="font-size:10px"],html .screen [style*="font-size:10.5px"],
html .modal [style*="font-size:9px"],html .modal [style*="font-size:9.5px"],html .modal [style*="font-size:10px"],html .modal [style*="font-size:10.5px"]{font-size:11px!important}
html .screen [style*="font-size:11.5px"],html .modal [style*="font-size:11.5px"]{font-size:12px!important}
/* números: algarismos de mesma largura (não "dançam" no cronômetro, kg, km, ritmo) */
html .mono,html .stat-val,html .info-cell-val,html .sp-t b,html .si-res,html .tm-num{font-variant-numeric:tabular-nums}

/* ===== B2 · botões: alturas, raios e estados padronizados ===== */
html .btn{min-height:var(--r28-h-comp);border-radius:var(--r28-r-btn);transition:transform .12s ease,filter .12s ease,background-color .15s,border-color .15s,opacity .15s}
html .btn-block,html .btn.btn-primary{min-height:var(--r28-h-btn)}
html .btn:active{transform:scale(.97);filter:brightness(.95)}
html .btn:disabled,html .btn[disabled],html .btn[aria-disabled="true"]{opacity:.45;pointer-events:none;box-shadow:none!important;filter:saturate(.6)}
html .btn:focus-visible,html .seg:focus-visible,html .nxchip:focus-visible,html .filter-chip:focus-visible,html button:focus-visible{outline:2px solid var(--primary-2,var(--primary));outline-offset:2px}
/* secundário com contorno: neutro (o acento fica para a ação principal) */
html .btn-outline{border:1px solid var(--border-strong)!important;color:var(--text)!important;background:var(--surface)!important}
html .btn-outline .ico,html .btn-ghost .ico{color:var(--primary-2)}
html .btn-ghost{border-color:var(--border-strong)}

/* ===== B2 · segmentados e chips: uma aparência só, altura confortável ===== */
html .seg-nav button{min-height:36px}
html .seg-nav.seg-sm button{min-height:34px}
html .nxchip,html .filter-chip{min-height:36px;display:inline-flex;align-items:center;justify-content:center;gap:6px;border-radius:var(--r28-r-chip)}
html .nxchip:not(.on),html .filter-chip:not(.on){background:var(--surface);border-color:var(--border);color:var(--text-dim)}
html .filter-chip{padding-top:0;padding-bottom:0}
/* linhas de filtros que rolam: borda esmaecida avisa que há mais */
html .lib-chips,html .filter-row,html .chips-row,html #ma-sugs{mask-image:linear-gradient(90deg,#000 88%,transparent);-webkit-mask-image:linear-gradient(90deg,#000 88%,transparent)}

/* ===== B2 · alvos de toque ≥ 40 px sem mudar o desenho (área ampliada por fora) ===== */
html .fav-btn,html .bd3-x,html .r28-alvo,html .card [aria-label="Ocultar hoje"],html .card button[onclick*="ocult" i]{position:relative}
html .fav-btn::after,html .bd3-x::after,html .card [aria-label="Ocultar hoje"]::after{content:"";position:absolute;inset:-9px}
html .r28-lnk,html #pf-remove-photo,html .sec-tg,html .mg-mapa,html .hist-evo-mais{display:inline-block;padding:12px 6px;margin:-12px -6px}

/* ===== B2 · cor de destaque com moderação ===== */
/* cartões: borda neutra (antes tingida da cor do tema); o acento fica no que é ação, progresso e seleção */
html:not(.tema-claro) .screen .card:not(.card-alert):not(.hl-primary):not(.bd4-card),html:not(.tema-claro) .screen .info-cell{border-color:var(--border)}
html .info-cell{background:var(--surface)}
/* ícones de estrutura no estilo emoji (convertidos pelo RC 28): mesma cor dos minimalistas */
html:not(.sobrio) .ico{color:var(--primary-2)}
html:not(.sobrio) .btn-primary .ico,html:not(.sobrio) .seg.on .ico,html:not(.sobrio) .nxchip.on .ico,html:not(.sobrio) .filter-chip.on .ico,html:not(.sobrio) .tab.active .ico,html:not(.sobrio) .nd.on .ico{color:inherit}

/* ===== B3 · Treinos: etiquetas do treino do dia ===== */
html .info-grid.r28-chips{display:flex!important;flex-wrap:wrap;gap:8px;grid-template-columns:none!important;margin:12px 0 4px}
html .r28-chip{display:inline-flex;align-items:center;gap:7px;min-height:34px;padding:0 13px;border-radius:999px;background:var(--surface-2);border:1px solid var(--border);
  font-size:13.5px;color:var(--text-dim)}
html .r28-chip b{color:var(--text-strong,var(--text));font-weight:800;font-variant-numeric:tabular-nums}
html .r28-chip .ico{width:16px;height:16px;color:var(--primary-2)}

/* ===== B3 · Início: descanso compacto (≈ 420 → ≈ 190 px) ===== */
html .rest-card{display:grid;grid-template-columns:auto 1fr;column-gap:12px;row-gap:2px;align-items:center;text-align:left;padding:16px!important}
html .rest-card .rest-emoji{grid-row:1/3;font-size:22px;width:42px;height:42px;display:grid;place-items:center;border-radius:12px;background:var(--r28-acc-suave);margin:0}
html .rest-card .rest-emoji .ico{width:22px;height:22px}
html .rest-card .rest-title{font-size:16.5px;margin:0;line-height:1.25}
html .rest-card .rest-sub{font-size:13px;margin:0;line-height:1.4}
html .rest-card .rest-outro{grid-column:1/-1;font-size:12.5px;margin:8px 0 0;color:var(--text-mute)}
html .rest-card .rest-divider{display:none}
html .rest-card > div[style*="font-weight"]{grid-column:1/-1;margin-top:12px;font-size:12px!important;font-weight:700!important;letter-spacing:.06em;text-transform:uppercase;color:var(--text-mute)}
html .rest-card .anticipate{grid-column:1/-1;display:flex!important;gap:8px;margin-top:8px;overflow-x:auto;scrollbar-width:none}
html .rest-card .antic-card{flex:1 1 0;min-width:92px;display:grid;grid-template-columns:auto 1fr;column-gap:8px;align-items:center;text-align:left;
  padding:9px 10px!important;border-radius:14px!important;background:var(--surface-2)!important;border:1px solid var(--border)!important;min-height:52px}
html .rest-card .antic-letter{grid-row:1/3;width:28px!important;height:28px!important;font-size:13px!important;margin:0!important}
html .rest-card .antic-name{font-size:13px;margin:0;white-space:nowrap}
html .rest-card .antic-day{font-size:11.5px;margin:0}
/* aviso "corrida + musculação hoje": mais enxuto */
html #card-combo{padding:13px 14px}
html #card-combo .card-sub{font-size:12.5px;line-height:1.45}
/* peso: uma vez só */
html #home-evo .sp-l.r28-oculta{display:none}


/* ===== B4 · Progresso, Histórico, Desafios/Conquistas, Biblioteca ===== */
/* indicadores: rótulo pode quebrar linha em vez de cortar ("KM DE CORRI…") */
html .stat-lbl,html .stat-mini-lbl,html .stat-note{white-space:normal!important;overflow:visible!important;text-overflow:clip!important;line-height:1.25}
html .stat-grid .stat{padding:12px 8px}
html .stat-grid .stat-val{font-variant-numeric:tabular-nums;letter-spacing:-.01em}
html .stat-mini-emo .ico{width:18px;height:18px}
html .ch-tip{font-size:12px!important;color:var(--text-mute)!important}
/* Biblioteca: o equipamento vira um complemento discreto do subtítulo (antes, uma pílula repetida em cada linha) */
html .lx-tag{background:none!important;border:0!important;padding:0!important;margin:0!important;color:var(--text-mute)!important;font-weight:600!important;letter-spacing:0!important;text-transform:none!important}
html .lx-tag::before{content:"· ";color:var(--text-mute)}
html .lx-item{min-height:56px}
/* Conquistas: cartões mais enxutos, mesmo conteúdo */
html .cq-tile{padding:12px 10px!important;gap:4px}
html .cq-desc{line-height:1.35}
html .cq-filtros button{min-height:36px}
/* ===== B5 · Perfil, Assistente, modais e avisos ===== */
/* um aviso por vez (o mais recente), sem cobrir o botão do assistente */
html #toast-wrap .toast:not(:last-child){display:none}
html #toast-wrap{right:78px}
html #toast-wrap .toast{font-size:13.5px;padding:10px 14px;border-color:var(--border-strong);line-height:1.4;max-width:100%!important;white-space:normal!important;overflow-wrap:anywhere;box-sizing:border-box}
html.mt-desk #toast-wrap{right:14px}
/* o aviso entrava deslizando da esquerda (a animação "pop" tem um deslocamento de -50% feito para outro elemento) */
html #toast-wrap .toast{animation:r28Aviso .25s ease-out}
@keyframes r28Aviso{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}
/* ícone da confirmação: traço na cor de alerta, sem emoji */
html #modal-inner > div > div[style*="font-size:40px"] .ico{width:40px;height:40px;color:var(--warn,var(--accent,#f59e0b))}
html .r28-alerta svg{fill:none;stroke:currentColor;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round;width:100%;height:100%}
/* módulo atual no Perfil: mais compacto */
html #pf-mod{padding:12px 14px}
html #pf-mod .btn{min-height:38px}
/* ===== B6 · temas: contraste dos textos discretos e do dia de hoje ===== */
html[data-theme="ardosia"]{--text-mute:#aab6c2}
html[data-theme="natal"],html[data-theme="anonovo"]{--text-mute:#a6ad9b}
html:not(.tema-claro) .si-dia.hoje .si-n{color:var(--primary-2)}
/* rubi: o rosa do tema com texto branco não alcança o contraste em marcas pequenas (✓, números) → tom mais escuro do próprio rubi */
html[data-theme="rubi"] .ex-num[style*="background:var(--primary)"],html[data-theme="rubi"] .ev-mission.ok .ev-mcheck,html[data-theme="rubi"] .dia-chip.on,html[data-theme="rubi"] .ap-opt.on .ap-name span{background:var(--primary-dark,#8f3f51)!important;background-image:none!important}
html[data-theme="rubi"] .ap-name span,html[data-theme="rubi"] .dia-chip:not(.on) .dc-ok{color:var(--primary-2)!important}
/* confirmação de exclusão: botão de perigo sólido e legível em todos os temas */
html #ex-abre{background:#c62828!important;color:#fff!important;border-color:transparent!important}

/* ===== B3 · profundidade sutil (sem imagem, só gradiente) ===== */
html:not(.tema-claro) #scr-home .today-card,html:not(.tema-claro) #scr-home .plan-card,html:not(.tema-claro) #scr-sessions .sd-hero{
  background-image:radial-gradient(120% 80% at 0% 0%,rgba(var(--primary-rgb,52,211,153),.10),transparent 60%)}
html:not(.tema-claro) .screen .card{box-shadow:inset 0 1px 0 rgba(255,255,255,.035),var(--shadow-sm,none)}
`;
  document.head.appendChild(st);
})();
