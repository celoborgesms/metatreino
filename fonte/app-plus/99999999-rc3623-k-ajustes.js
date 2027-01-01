// =====================================================================
// RC 36.23 — ajustes pedidos depois do teste no celular
// ---------------------------------------------------------------------
// 1. Início: saudação só com o primeiro nome (a montanha se ajusta sozinha; ver parte rc3615-b).
// 2. Conquistas: um aviso só, no sino. Saem o balão do rodapé e a bolinha da aba. No fim do treino, as novas aparecem na própria tela.
// 3. Plano: um lugar só (Perfil › Meu plano). O Início só avisa nos 3 últimos dias.
// 4. Como fazer: os desenhos primeiro; o vídeo só toca quando a pessoa pede, dentro do app e sem ser cortado.
// 5. Temas iguais para todos: nada mais no app diz o contrário.
// =====================================================================
(function(){
  if(typeof document === 'undefined') return;
  const $id = i => document.getElementById(i), esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c]));
  const depois = (f, g) => { try{ if(typeof mtGancho === 'function' && typeof window[f] === 'function') mtGancho(f, { depois:g }); }catch(e){} };

  // ---------- 1. saudação ----------
  window.mt3623Saudacao = t => { const m = /^(.+?, )(.+?)([!.?]?)$/.exec(String(t || '').trim()); if(!m || m[2].length <= 11) return t; const p = m[2].trim().split(/\s+/); let n = p[0]; if(n.length < 4 && p[1]) n += ' ' + p[1]; return m[1] + n + m[3]; };
  const saudacao = () => { const h = $id('home-hi'); if(!h || h.children.length) return; const t = window.mt3623Saudacao(h.textContent); if(t !== h.textContent) h.textContent = t; };
  depois('renderHome', saudacao); saudacao();

  // ---------- 2. conquistas: só no sino ----------
  window.mtAvisoConquista = function(){};   // o sino já conta as conquistas novas (rc36-b)
  try{ mtAvisoConquista = window.mtAvisoConquista; }catch(e){}

  // ---------- 3. plano num lugar só ----------
  function planoTxt(){
    try{ const p = planoAtual(), d = accessDaysLeft(), dt = t => new Date(t).toLocaleDateString('pt-BR');
      if(p.admin) return 'Administrador: tudo liberado'; if(p.tipo === 'teste') return `Teste Premium · ${d === 1 ? 'falta 1 dia' : 'faltam ' + d + ' dias'}`;
      if(p.premium) return p.ate ? `Premium até ${dt(p.ate)}` : 'Premium'; return 'Básico · ver Premium e cupom';
    }catch(e){ return 'ver planos e cupom'; } }
  function perfil(){ const s = document.querySelector('.mt355-atalho[data-atalho="plano"] span'); if(s) s.textContent = planoTxt(); }
  depois('renderProfile', () => { perfil(); mtLogo(perfil, 90); }); depois('mtPlanoMudou', perfil);
  depois('renderHome', () => { try{ const c = $id('card-access-info'), p = planoAtual(); if(c && !(p.premium && !p.vitalicio && accessDaysLeft() <= 3)) c.classList.add('hidden'); }catch(e){} });

  // ---------- 5. temas ----------
  try{ delete MT_RECURSOS.temas; }catch(e){}

  // ---------- 4. vídeo só quando a pessoa pede ----------
  const ICO = '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><circle cx="12" cy="12" r="10" fill="currentColor" opacity=".16"/><path d="M10 8.2v7.6l6-3.8z" fill="currentColor"/></svg>';
  const botao = (sub) => `<button type="button" class="vd-bt">${ICO}<span><b>Ver a execução em vídeo</b><small>${sub}</small></span></button>`;
  const internet = () => navigator.onLine === false ? 'precisa de internet' : (navigator.connection && navigator.connection.saveData) ? 'toca aqui dentro · economia de dados ligada' : 'toca aqui dentro do app';
  const montar = window.mtMontarPlayer; let liberado = false, espera = null;
  if(typeof montar === 'function'){
    window.mtMontarPlayer = function(v, info){ if(!liberado){ espera = { v, info }; return; } return montar.apply(this, arguments); };
    try{ mtMontarPlayer = window.mtMontarPlayer; }catch(e){}
  }
  const toca = f => { liberado = true; try{ f(); } finally { liberado = false; } };
  if(typeof window.mtTentarVideo === 'function'){ const t = window.mtTentarVideo; window.mtTentarVideo = function(){ const a = arguments, eu = this; toca(() => t.apply(eu, a)); }; try{ mtTentarVideo = window.mtTentarVideo; }catch(e){} }
  function abre(vd){ vd.classList.add('on'); const p = espera; if(p) toca(() => montar(p.v, p.info)); setTimeout(() => vd.scrollIntoView({ block:'center', behavior:matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }), 60); }
  function fecha(vd){ vd.classList.remove('on'); try{ mtDestruirPlayer(); }catch(e){} const st = vd.querySelector('#ex-stage'); if(st){ st.className = 'ex-stage ' + (vd.dataset.v || 'h'); st.innerHTML = '<div class="ex-load" id="ex-load"><div class="ex-spin"></div><span>Carregando vídeo…</span></div><div id="ex-yt"></div>'; } }
  function organiza(nome, id){
    const mi = $id('modal-inner'); if(!mi || mi.querySelector('.vd')) return;
    const st = mi.querySelector('#ex-stage'), rol = mi.querySelector('.ex-scroll') || mi, fig = mi.querySelector('.exi');
    const vd = document.createElement('div'); vd.className = 'vd';
    if(st){
      vd.dataset.v = st.classList.contains('v') ? 'v' : 'h';
      vd.innerHTML = botao(internet()) + '<div class="vd-corpo"></div>'; const c = vd.querySelector('.vd-corpo'), tools = mi.querySelector('.ex-tools');
      c.appendChild(st);
      if(tools){ c.appendChild(tools); [...tools.children].forEach(b => { if(/openExProgress/.test(b.getAttribute('onclick') || '')) vd.insertAdjacentElement('beforeend', b); }); }
      const f = document.createElement('button'); f.type = 'button'; f.className = 'btn btn-ghost vd-fecha'; f.textContent = 'Fechar vídeo'; f.onclick = () => fecha(vd); (tools || c).appendChild(f);
      vd.querySelector('.vd-bt').onclick = () => abre(vd);
    } else {
      const a = mi.querySelector('.exi-yt,.ex-noVideo a,.exnv-b'); if(!a) return; const href = a.href;
      vd.innerHTML = botao(navigator.onLine === false ? 'precisa de internet' : 'procura uma demonstração para este exercício') + '<div class="vd-msg" role="status"></div>'; const bt = vd.querySelector('.vd-bt'), msg = vd.querySelector('.vd-msg');
      const caixa = mi.querySelector('.ex-noVideo'); if(caixa) caixa.remove(); else a.remove();
      bt.onclick = async () => {   // sem vídeo cadastrado: tenta achar um e tocar aqui; se não houver, diz a verdade
        if(navigator.onLine === false){ msg.innerHTML = '<p>Sem internet agora. Os desenhos e o passo a passo continuam funcionando.</p>'; return; }
        bt.disabled = true; msg.innerHTML = '<p>Procurando uma demonstração…</p>'; let r = null;
        try{ const k = id || slug(nome); r = typeof mt34BuscarVideoAuto === 'function' ? await Promise.race([mt34BuscarVideoAuto(nome, k), new Promise(s => setTimeout(s, 9000))]) : null; }catch(e){}
        if(!vd.isConnected) return; bt.disabled = false;
        if(r && r.videoId){ window.openExerciseSheet(nome, id); const n = document.querySelector('#modal-inner .vd'); if(n && n.querySelector('#ex-stage')){ abre(n); return; } }
        msg.innerHTML = `<p>Este exercício ainda não tem vídeo no MetaTreino.</p><a class="btn btn-ghost" href="${esc(href)}" target="_blank" rel="noopener">Procurar no YouTube (sai do app)</a>`; };
    }
    const cab = rol.querySelector('.ex-head') || mi.querySelector('.jan-topo,h3');   // ordem: nome, desenhos, vídeo, texto
    if(cab) fig ? cab.after(fig, vd) : cab.after(vd); else if(fig) fig.after(vd); else rol.prepend(vd);
  }
  ['openExerciseSheet', 'playExercise'].forEach(f => { const antes = window[f]; if(typeof antes !== 'function') return;
    window[f] = function(nome, id){ espera = null; const r = antes.apply(this, arguments); try{ organiza(nome, id); }catch(e){ console.log('vídeo sob pedido:', e); } return r; };
    try{ if(f === 'openExerciseSheet') openExerciseSheet = window[f]; else playExercise = window[f]; }catch(e){} });
  // fechar a janela (ou trocar de conteúdo) sempre para o vídeo
  depois('closeModal', () => { espera = null; try{ if(typeof MT_PLAYER !== 'undefined' && MT_PLAYER.p) mtDestruirPlayer(); }catch(e){} });

  const css = document.createElement('style'); css.id = 'rc3623-css';
  css.textContent = `
.tab .cq-dot,#cq-aviso{display:none!important}
#pf-status{display:none!important}
#cfg-l-conta .card:has(#pf-trial){display:none!important}
.mt355-atalhos-grade .mt355-atalho[data-atalho="sair"]{grid-column:1/-1;display:flex!important;flex-direction:row!important;align-items:center!important;justify-content:flex-start;gap:12px;min-height:58px}.mt355-atalho[data-atalho="sair"] .mt3619-at{margin:0!important}.mt355-atalho[data-atalho="sair"] span{margin:0 0 0 auto}
/* filtros das conquistas: cada botão do tamanho do texto */
.cq-filtros{display:flex!important;flex-wrap:wrap!important;gap:8px}
.cq-filtros .filter-chip{flex:0 1 auto!important;min-width:0;width:auto!important;padding:8px 14px!important;white-space:nowrap;overflow:visible!important}
.card.ev-medal.chal-recomp>div:first-child b{display:block;max-width:calc(100% - 4px);overflow-wrap:break-word}
@media (max-width:425px){.card.ev-medal.chal-recomp>div>b{font-size:20px!important}}
/* vídeo sob pedido */
.vd{margin:12px 0 4px;display:grid;gap:10px}
.vd-bt{display:flex;align-items:center;gap:12px;width:100%;min-height:58px;padding:9px 14px;border-radius:16px;border:1px solid var(--border);background:var(--surface);color:var(--text);font:inherit;text-align:left;cursor:pointer;-webkit-tap-highlight-color:transparent}
.vd-bt:active{transform:scale(.985)}.vd-bt[disabled]{opacity:.6}
.vd-bt svg{flex:none;width:36px;height:36px;color:var(--primary-2,var(--primary))}
.vd-bt b{display:block;font-size:15px;line-height:1.25;color:var(--text-strong,var(--text))}.vd-bt small{display:block;margin-top:2px;font-size:12.5px;color:var(--text-dim)}
.vd-corpo{display:none}.vd.on .vd-corpo{display:block}.vd.on .vd-bt{display:none}
.vd .ex-stage{border-radius:16px;overflow:hidden;margin:0 auto;width:100%}
.vd .ex-stage.v:not(:fullscreen){height:min(56vh,calc(var(--mt-vh,1vh)*56),560px);width:auto;aspect-ratio:9/16;max-width:100%}
.vd .ex-stage.v:not(:fullscreen) iframe{width:100%!important;height:100%!important;left:0!important;transform:none!important}
.vd .ex-stage.falha{width:100%!important;height:auto!important;aspect-ratio:auto!important;padding:18px 12px}
.vd .ex-tools{display:flex;flex-wrap:wrap;gap:8px;margin:10px 0 0}.vd .ex-tools .btn{flex:1 1 auto;min-height:42px}
.vd-msg p{margin:0 0 8px;font-size:14px;line-height:1.45;color:var(--text-dim)}.vd-msg .btn{width:100%}
.jan .mt358-toast-inline{margin:14px 0 0}
`;
  document.head.appendChild(css);
})();
