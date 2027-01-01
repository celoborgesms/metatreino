// =====================================================================
// RC 36.6 (parte B) — PERFIL, SEUS DADOS, PERSONALIZAR TELAS E TOM DE PELE
// (prints reais da 36.5).
// 1) Perfil × Comunidade: três caminhos levavam à MESMA tela (ícone de pessoas no
//    topo, "publicações" e o botão "Comunidade"). Agora:
//      • um bloco só da comunidade: "Comunidade · @usuário ›" (abre o feed / perfil
//        social) com os números logo abaixo;
//      • seguidores e seguindo abrem Pessoas já na lista certa;
//      • o ícone duplicado do topo saiu; as solicitações pendentes aparecem no
//        próprio bloco ("2 solicitações"), que leva direto a elas;
//      • o segundo botão vira uma ação que não existia aqui: "Compartilhar atividade".
// 2) Seus dados: cada linha com ícone, nome, descrição curta e seta (as duas
//    primeiras apareciam só com ícone: o nome virava ícone; corrigido na fonte rc30-d).
// 3) Personalizar Início e Progresso com três modos distintos:
//      Padrão = configuração recomendada do app (enxuta, ordem original);
//      Tudo = todos os blocos disponíveis, ordem original;
//      Personalizado = a sua escolha, bloco a bloco e na sua ordem — guardada à
//        parte: trocar para Padrão ou Tudo e voltar para Personalizado devolve
//        exatamente o que você tinha montado. Premium respeitado: no Básico,
//        Personalizado aparece com cadeado e explica o porquê.
// 4) Tom de pele: as amostras viravam o ícone de halter (o conversor de emoji em
//    ícone pegava o 💪). Agora cada opção mostra 💪 🏃 👋 no próprio tom, a troca
//    vale na hora (sem recarregar o app) e o tom chega a todos os emojis que aceitam
//    tom; objetos (🏆 🔥 💧 halter) nunca mudam.
// =====================================================================
(function(){
  if(typeof window === 'undefined') return;
  const $id = id => document.getElementById(id);
  const esc = s => (typeof mtEsc === 'function' ? mtEsc(String(s == null ? '' : s)) : String(s == null ? '' : s));
  const svg = (k, cls) => (typeof _pfSvg === 'function' ? _pfSvg(k, cls) : '');

  // ===================== 1) Perfil × Comunidade =====================
  window.pfIrPessoas = async function(sec){
    try{ await socAbrir('pessoas'); }catch(e){ return; }
    setTimeout(() => {
      try{
        const h = [...document.querySelectorAll('#com-corpo .soc-sec')].find(x => new RegExp('^' + (sec === 'seguidores' ? 'Seguidores' : 'Seguindo')).test(x.textContent.trim()));
        if(h) h.scrollIntoView({ block:'start', behavior:'smooth' });
      }catch(e){}
    }, 80);
  };
  const _pfRenderSocialOrig = window.pfRenderSocial;
  async function pfRenderSocial366(forcar){
    const box = $id('pf-social'); if(!box) return;
    try{ const bt = $id('pf-bt-com'); if(bt) bt.remove(); }catch(e){}
    if(typeof socCarregar !== 'function'){ box.innerHTML = ''; return; }
    // 36.55: o bloco aparece na hora com o que se sabia da última vez (só contagens e o próprio @, neste aparelho) e é conferido em seguida.
    // Antes ele entrava depois da resposta do servidor e empurrava o resto do Perfil: a tela pulava na primeira visita
    const uid = typeof socUid === 'function' ? socUid() : '', ch = 'mt_pfcom_' + uid;
    if(!box.childElementCount && uid){ let g = null; try{ g = JSON.parse(localStorage.getItem(ch)); }catch(e){} desenha(box, g && g.pr, g && g.L, !!(g && g.off)); }
    const pr = await socCarregar(forcar); let L = null;
    if(!MTC.desativado && pr){ L = MTC._listas; try{ L = await socListas(forcar); }catch(e){} }
    const n = x => ((x || []).length);
    try{ if(uid) localStorage.setItem(ch, JSON.stringify({ off: !!MTC.desativado, pr: pr ? { usuario: pr.usuario, privado: !!pr.privado } : null, L: L ? { meus: L.meus, seguidores: n(L.seguidores), seguindo: n(L.seguindo), pend: n(L.pend) } : null })); }catch(e){}
    desenha(box, pr, L, MTC.desativado);
  }
  function desenha(box, pr, L, off){
    const n = x => Array.isArray(x) ? x : { length: +x || 0 };
    if(off || !pr){
      box.innerHTML = `<button type="button" class="pf-convite" onclick="socAbrir('feed')">${svg('gente')}<span><b>Comunidade</b><small>${off ? 'ainda não ativada no servidor' : 'siga família e amigos · você escolhe o que compartilhar'}</small></span>${svg('seta')}</button>
        <div class="pf-bts pf-bts-1"><button type="button" class="btn btn-ghost" onclick="openModal('edit-profile')">Editar perfil</button></div>`;
      return;
    }
    L = L || {}; L = { meus: +L.meus || 0, seguidores: n(L.seguidores), seguindo: n(L.seguindo), pend: n(L.pend) };
    const num = (n, l, fn, aria) => `<button type="button" class="pf-num" onclick="${fn}" aria-label="${esc(aria)}"><b>${n}</b><small>${l}</small></button>`;
    const pend = (L.pend || []).length;
    box.innerHTML = `<div class="pf366-com">
        <button type="button" class="pf366-com-cab" onclick="socAbrir('feed')" aria-label="Abrir a comunidade (feed e seu perfil social)">
          ${svg('gente')}<span><b>Comunidade</b><small>@${esc(pr.usuario)}${pr.privado ? ' · perfil privado' : ' · perfil público'}</small></span>${svg('seta')}</button>
        ${pend ? `<button type="button" class="pf366-pend" onclick="socAbrir('pedidos')">${pend} ${pend === 1 ? 'solicitação para seguir você' : 'solicitações para seguir você'} ›</button>` : ''}
        <div class="pf-nums">${num(L.meus, L.meus === 1 ? 'publicação' : 'publicações', "socAbrir('feed')", 'Publicações: abrir o feed')}${num(L.seguidores.length, L.seguidores.length === 1 ? 'seguidor' : 'seguidores', "pfIrPessoas('seguidores')", 'Ver seguidores')}${num(L.seguindo.length, 'seguindo', "pfIrPessoas('seguindo')", 'Ver quem você segue')}</div>
      </div>
      <div class="pf-bts"><button type="button" class="btn btn-ghost" onclick="openModal('edit-profile')">Editar perfil</button><button type="button" class="btn btn-ghost" onclick="typeof socUiEscolherAtividade==='function'?socUiEscolherAtividade():socAbrir('feed')">Compartilhar atividade</button></div>`;
  }
  if(typeof _pfRenderSocialOrig === 'function' || typeof pfRenderSocial === 'function'){
    window.pfRenderSocial = pfRenderSocial366;
    try{ pfRenderSocial = pfRenderSocial366; }catch(e){}
  }

  // ===================== 2) Seus dados =====================
  const DADOS = [
    ['[onclick="arqRelatorio()"]', 'Relatório em PDF', 'Gráficos e números do seu histórico, para guardar ou mostrar.'],
    ['#pf-pdf-plano', 'Plano de treino em PDF', 'A sua ficha atual, para imprimir ou levar para a academia.'],
    ['[onclick="arqSeusDados()"]', 'Espaço e arquivo dos dados', 'Quanto a sua conta ocupa e o arquivo com todos os seus registros.'],
    ['[onclick="openSincronizacao()"]', 'Sincronização entre aparelhos', 'Mantém celular, tablet e computador com os mesmos dados.'],
    ['[onclick*="\'backup\'"]', 'Backup e restauração', 'Cópia de segurança e volta para uma cópia anterior.']
  ];
  function dadosLinhas(){
    try{
      const L = $id('cfg-l-dados'); if(!L) return;
      DADOS.forEach(([sel, tit, desc]) => {
        const r = [...L.querySelectorAll(':scope > ' + sel)][0]; if(!r) return;
        // nome: o primeiro <span> com letras que não é o valor da direita
        let nome = r.querySelector('.mt366-nome');
        if(!nome){
          nome = [...r.children].find(e => e.tagName === 'SPAN' && /[A-Za-zÀ-ÿ]/.test(e.textContent) && !(e.id || '').endsWith('-val') && !(e.getAttribute('style') || '').includes('margin-left:auto') && !e.classList.contains('pl-mini'));
          if(!nome){ nome = document.createElement('span'); const ico = r.querySelector('svg, .ico'); if(ico) ico.after(nome); else r.prepend(nome); }
          nome.classList.add('mt366-nome');
        }
        const html = `<b>${esc(tit)}</b><small>${esc(desc)}</small>`;
        if(nome.innerHTML !== html) nome.innerHTML = html;
        // indicador de navegação: toda linha tem a seta
        const temSeta = /›\s*$/.test(r.textContent.trim());
        if(!temSeta && !r.querySelector('.mt366-seta')) r.insertAdjacentHTML('beforeend', '<span class="mt366-seta" aria-hidden="true">›</span>');
        r.setAttribute('role', 'button'); r.setAttribute('tabindex', '0');
        if(!r.dataset.mt366Tecla){ r.dataset.mt366Tecla = '1'; r.addEventListener('keydown', ev => { if(ev.key === 'Enter' || ev.key === ' '){ ev.preventDefault(); r.click(); } }); }
      });
    }catch(e){ console.log('seus dados (linhas):', e); }
  }
  window.mt366DadosLinhas = dadosLinhas;
  if(typeof mtGancho === 'function'){
    try{ mtGancho('renderProfile', { depois(){ mtLogo(dadosLinhas, 0); setTimeout(dadosLinhas, 450); } }); }catch(e){}
    try{ mtGancho('cfgIr', { depois(k){ if(k === 'dados') mtLogo(dadosLinhas, 0); } }); }catch(e){}
  }

  // ===================== 3) Personalizar: Padrão × Tudo × Personalizado =====================
  const premium = () => { try{ return !(typeof _planoConhecido === 'function' && _planoConhecido()) || (typeof mtTem === 'function' && mtTem('inicioCompleto')); }catch(e){ return true; } };
  const TXT = {
    inicio:{ padrao:'o essencial do dia a dia, na ordem original', tudo:'todos os blocos disponíveis, na ordem original', pers:'a sua escolha, bloco a bloco e na sua ordem' },
    perf:{ padrao:'resumo, peso e corpo, mapa, evolução, calendário, recordes e metas', tudo:'todos os blocos, incluindo constância e distribuição', pers:'a sua escolha, bloco a bloco e na sua ordem' }
  };
  function modosHtml(tela, atual, fn, temSalvo){
    const pr = premium();
    const b = (m, t, d, extra) => `<button type="button" class="pl-op mt366-modo ${atual === m ? 'on' : ''}" aria-pressed="${atual === m}" onclick="${fn}('${m}')"><b>${t}${extra || ''}</b><small>${d}</small></button>`;
    const persDesc = !pr ? 'Recurso Premium: escolher bloco a bloco e mudar a ordem.' : atual === 'personalizado' ? TXT[tela].pers + '. Mexa nos blocos abaixo.' : temSalvo ? 'Volta exatamente ao que você montou.' : 'Comece daqui e mexa nos blocos abaixo.';
    return `<div class="mt366-modos" role="group" aria-label="Modo da tela">${b('padrao', 'Padrão', 'Recomendado: ' + TXT[tela].padrao + '.')}${b('tudo', 'Tudo', TXT[tela].tudo[0].toUpperCase() + TXT[tela].tudo.slice(1) + '.')}${b('personalizado', 'Personalizado', persDesc, pr ? '' : ' <span class="mt366-pl">Premium</span>')}</div>`;
  }

  // ---- Início ----
  const presetInicio = () => { try{ return MT33.presetAtual(state, (typeof INICIO_BLOCOS !== 'undefined' ? INICIO_BLOCOS : []).map(b => b.k)); }catch(e){ return 'personalizado'; } };
  const aplicarRC33 = window.mt33AplicarPreset;
  function guardaPersonalInicio(){
    state.inicioPersonal = { ocultos:(Array.isArray(state.inicioOcultos) ? state.inicioOcultos.slice() : []),
      ordem: Array.isArray(state.inicioOrdem) ? state.inicioOrdem.slice() : null, ordemInd: Array.isArray(state.inicioOrdemInd) ? state.inicioOrdemInd.slice() : null, em: Date.now() };
  }
  function reabreInicio(){ const mi = $id('modal-inner'); const sc = mi ? mi.scrollTop : 0; try{ window.openPersonalizarInicio(); }catch(e){} if(mi) mi.scrollTop = sc; }
  window.mt366ModoInicio = function(m){
    const atual = presetInicio();
    if(m === 'personalizado' && !premium()){ try{ mtPremiumAviso('inicioCompleto'); }catch(e){} return; }
    if(atual === 'personalizado' && m !== 'personalizado') guardaPersonalInicio();
    if(m === 'personalizado'){
      const p = state.inicioPersonal;
      state.inicioPreset = 'personalizado';
      if(p){ state.inicioOcultos = (p.ocultos || []).slice(); state.inicioOrdem = p.ordem ? p.ordem.slice() : null; state.inicioOrdemInd = p.ordemInd ? p.ordemInd.slice() : null; }
      try{ saveData(); }catch(e){}
      try{ if(typeof aplicaInicio === 'function') aplicaInicio(); }catch(e){}
      try{ toast(p ? 'Tela inicial: a sua personalização voltou.' : 'Personalizado: mexa nos blocos abaixo.'); }catch(e){}
    } else {
      state.inicioOrdem = null; state.inicioOrdemInd = null;   // Padrão e Tudo usam a ordem original
      if(typeof aplicarRC33 === 'function') aplicarRC33(m);
    }
    reabreInicio();
  };
  window.mt33AplicarPreset = function(m){ return window.mt366ModoInicio(m); };
  function modosInicio(){
    try{
      const mi = $id('modal-inner'); if(!mi) return;
      const html = modosHtml('inicio', presetInicio(), 'mt366ModoInicio', !!state.inicioPersonal);
      const ja = mi.querySelector('.mt366-modos-box');
      if(ja){ if(ja.innerHTML !== html) ja.innerHTML = html; return; }
      const box = mi.querySelector('.mt33-presets') || mi.querySelector('.pi-presets'); if(!box) return;
      const novo = document.createElement('div'); novo.className = 'mt366-modos-box';
      novo.innerHTML = html;
      box.replaceWith(novo);
    }catch(e){ console.log('personalizar início:', e); }
  }
  if(typeof mtGancho === 'function') try{ mtGancho('openPersonalizarInicio', { depois(){ modosInicio(); } }); }catch(e){}
  // qualquer mudança feita à mão (interruptor ou ordem) redesenha os modos: a seleção vira "Personalizado" na hora
  try{
    const _pa = window.piAlterar;
    if(typeof _pa === 'function') window.piAlterar = function(){ const r = _pa.apply(this, arguments); mtLogo(modosInicio, 0); return r; };
  }catch(e){}

  // ---- Progresso ----
  const PERF_REC = ['resumo', 'corpo', 'anatomia', 'evolucao', 'corrida', 'calendario', 'recordes', 'metas'];
  function cfgP(){ try{ return _pfCfg(); }catch(e){ return {}; } }
  function modoPerf(c){
    c = c || cfgP();
    if(c.modo === 'padrao' || c.modo === 'tudo' || c.modo === 'personalizado') return c.modo;
    // contas de antes da 36.6: nada mudado = Tudo (é o que já viam); "Só o essencial" = Padrão; mexeu = Personalizado
    if(c.basico === 'essencial') return 'padrao';
    if((Array.isArray(c.ocultos) && c.ocultos.length) || Array.isArray(c.ordem)) return 'personalizado';
    return 'tudo';
  }
  const TODOS_PERF = () => (typeof PERF_PADRAO !== 'undefined' ? PERF_PADRAO : []);
  window.perfOcultos = function(){
    if(typeof state === 'undefined' || !state) return [];
    const c = cfgP(), m = modoPerf(c);
    if(m === 'tudo') return [];
    if(m === 'padrao' || !premium()) return m === 'personalizado' && !premium() ? TODOS_PERF().filter(k => !PERF_REC.includes(k)) : TODOS_PERF().filter(k => !PERF_REC.includes(k));
    return Array.isArray(c.ocultos) ? c.ocultos.filter(k => TODOS_PERF().includes(k)) : [];
  };
  window.perfOrdem = function(){
    const c = cfgP();
    const o = (modoPerf(c) === 'personalizado' && premium() && Array.isArray(c.ordem)) ? c.ordem.filter(k => TODOS_PERF().includes(k)) : [];
    TODOS_PERF().forEach(k => { if(!o.includes(k)) o.push(k); });
    return o;
  };
  try{ perfOcultos = window.perfOcultos; perfOrdem = window.perfOrdem; }catch(e){}
  function viraPersonalizadoPerf(){
    const c = cfgP(); if(modoPerf(c) === 'personalizado') return;
    // começa do que está na tela agora
    c.ocultos = window.perfOcultos(); c.ordem = window.perfOrdem(); c.modo = 'personalizado';
  }
  function reabrePerf(){ const mi = $id('modal-inner'); const sc = mi ? mi.scrollTop : 0; try{ window.openPersonalizarProgresso(); }catch(e){} if(mi) mi.scrollTop = sc; }
  window.mt366ModoPerf = function(m){
    const c = cfgP();
    if(m === 'personalizado' && !premium()){ try{ mtPremiumAviso('inicioCompleto'); }catch(e){} return; }
    if(m === 'personalizado'){
      const p = c.personal;
      c.modo = 'personalizado';
      if(p){ c.ocultos = (p.ocultos || []).slice(); c.ordem = p.ordem ? p.ordem.slice() : null; }
      else { c.ocultos = c.ocultos || []; }
    } else {
      if(modoPerf(c) === 'personalizado') c.personal = { ocultos:(c.ocultos || []).slice(), ordem: Array.isArray(c.ordem) ? c.ordem.slice() : null, em: Date.now() };
      c.modo = m; c.basico = m === 'padrao' ? 'essencial' : 'completo';
    }
    try{ saveData(); }catch(e){}
    try{ perfAplica(); }catch(e){}
    try{ toast(m === 'padrao' ? 'Progresso no Padrão.' : m === 'tudo' ? 'Progresso com todos os blocos.' : c.personal ? 'Progresso: a sua personalização voltou.' : 'Personalizado: mexa nos blocos abaixo.'); }catch(e){}
    reabrePerf();
  };
  // as funções antigas viram os modos novos
  window.pfPreset = function(p){ window.mt366ModoPerf(p === 'essencial' ? 'padrao' : 'tudo'); };
  window.pfBasico = function(k){ window.mt366ModoPerf(k === 'essencial' ? 'padrao' : 'tudo'); };
  window.pfPadrao = function(){ window.mt366ModoPerf('padrao'); };
  try{ pfPreset = window.pfPreset; pfBasico = window.pfBasico; pfPadrao = window.pfPadrao; }catch(e){}
  try{
    const _pfAlt = window.pfAlterar;
    window.pfAlterar = function(el){
      if(!premium()){ try{ mtPremiumAviso('inicioCompleto'); }catch(e){} el.checked = !el.checked; return; }
      viraPersonalizadoPerf();
      const r = _pfAlt.apply(this, arguments);
      mtLogo(modosPerf, 0);
      return r;
    };
    try{ pfAlterar = window.pfAlterar; }catch(e){}
  }catch(e){}
  try{
    const _pso = window._piSalvaOrdem;
    window._piSalvaOrdem = function(lista){
      if(lista && lista.dataset.grupo === 'perf'){ viraPersonalizadoPerf(); const r = _pso.apply(this, arguments); mtLogo(modosPerf, 0); return r; }
      const r = _pso.apply(this, arguments); mtLogo(modosInicio, 0); return r;
    };
  }catch(e){}
  function modosPerf(){
    try{
      const mi = $id('modal-inner'); if(!mi || !/Personalizar progresso/.test((mi.querySelector('h3') || {}).textContent || '')) return;
      const html = modosHtml('perf', modoPerf(), 'mt366ModoPerf', !!cfgP().personal);
      let box = mi.querySelector('.mt366-modos-box');
      if(!box){
        const alvo = mi.querySelector('.pi-presets') || mi.querySelector('.pl-opcoes'); if(!alvo) return;
        box = document.createElement('div'); box.className = 'mt366-modos-box'; alvo.replaceWith(box);
      }
      box.innerHTML = html;
      // "Voltar ao padrão" duplicava o modo Padrão
      [...mi.querySelectorAll('button')].filter(b => /pfPadrao\(\)/.test(b.getAttribute('onclick') || '')).forEach(b => b.remove());
      // a lista de blocos (Premium) mostra o modo atual; mexer nela vira Personalizado
      const lista = $id('perf-lista');
      if(lista){
        const oc = window.perfOcultos();
        lista.querySelectorAll('.pi-sw').forEach(i => { i.checked = !oc.includes(i.dataset.k); });
      }
    }catch(e){ console.log('personalizar progresso:', e); }
  }
  if(typeof mtGancho === 'function') try{ mtGancho('openPersonalizarProgresso', { depois(){ modosPerf(); } }); }catch(e){}

  // ===================== 4) Tom de pele =====================
  const modDe = id => { try{ return (EMOJI_TONES.find(x => x.id === id) || EMOJI_TONES[0]).mod; }catch(e){ return ''; } };
  function garanteObservador(){
    try{
      if(window.__tomObs) return;
      let agendado = false;
      const obs = new MutationObserver(() => { if(agendado) return; agendado = true; requestAnimationFrame(() => { agendado = false; try{ obs.disconnect(); window.aplicaTomEmoji(document.body); }finally{ obs.observe(document.body, { childList:true, subtree:true, characterData:true }); } }); });
      obs.observe(document.body, { childList:true, subtree:true, characterData:true });
      window.__tomObs = obs;
    }catch(e){}
  }
  function garanteCanvas(){
    try{
      const C = CanvasRenderingContext2D.prototype; if(C.__tomEmoji) return;
      C.__tomEmoji = 'dinamico';
      ['fillText', 'strokeText', 'measureText'].forEach(fn => { const o = C[fn]; C[fn] = function(t, ...a){ return o.call(this, typeof t === 'string' ? _aplicaTomTexto(t, modDe(_emojiTone)) : t, ...a); }; });
    }catch(e){}
  }
  window.setEmojiTone = function(id){
    id = String(id || '');
    try{ localStorage.setItem('metatreino_emojitone', id); }catch(e){}
    try{ _emojiTone = id; }catch(e){}
    garanteCanvas(); garanteObservador();
    try{ window.aplicaTomEmoji(document.body); }catch(e){}
    // a tela de escolha é redesenhada já com a opção nova marcada
    try{ const mi = $id('modal-inner'); if(mi && mi.querySelector('.tom-grade')){ const sc = mi.scrollTop; openEstiloIconesB40(); mi.scrollTop = sc; } }catch(e){}
    // 36.53: sem aviso: a opção já fica marcada, e o aviso cobria o título da janela
  };
  try{ setEmojiTone = window.setEmojiTone; }catch(e){}
  function amostras(){
    try{
      const g = document.querySelector('#modal-inner .tom-grade'); if(!g) return;
      g.querySelectorAll('.tom-op').forEach((b, i) => {
        const t = EMOJI_TONES[i]; if(!t) return;
        const e = b.querySelector('.tom-emo'); if(!e) return;
        const html = ['💪', '🏃', '👋'].map(x => x + t.mod).join('');
        e.setAttribute('data-manter-emoji', ''); e.setAttribute('data-tom-fixo', '');
        if(e.textContent !== html) e.textContent = html;
        e.setAttribute('aria-hidden', 'true');
      });
      const p = g.previousElementSibling;
      if(p && /emojis de pessoas e mãos/.test(p.textContent) && !p.dataset.mt366){ p.dataset.mt366 = '1'; p.textContent = 'Muda os emojis de pessoas e mãos em todo o app. Objetos, como troféu, fogo e halter, não mudam. Vale neste aparelho.'; }
    }catch(e){}
  }
  try{ const _oe = window.openEstiloIconesB40 || openEstiloIconesB40; window.openEstiloIconesB40 = function(){ const r = _oe.apply(this, arguments); amostras(); return r; }; try{ openEstiloIconesB40 = window.openEstiloIconesB40; openEstiloIcones = window.openEstiloIconesB40; }catch(e){} }catch(e){}

  if(!$id('rc366-b-css')){
    const s = document.createElement('style'); s.id = 'rc366-b-css';
    s.textContent = `
#pf-bt-com{display:none!important}
.pf366-com{border:1px solid var(--border);border-radius:16px;background:var(--surface);padding:4px 6px 2px;margin:8px 0 10px}
.pf366-com-cab{display:flex;align-items:center;gap:10px;width:100%;background:none;border:0;padding:10px 8px 6px;color:var(--text);font:inherit;text-align:left;cursor:pointer}
.pf366-com-cab>span{flex:1;min-width:0;display:flex;flex-direction:column}
.pf366-com-cab b{font-size:16px;color:var(--text-strong)}.pf366-com-cab small{font-size:12px;color:var(--text-dim);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.pf366-com-cab>.pf-ic:first-child{color:var(--primary)}
.pf366-pend{display:block;margin:0 8px 4px;background:color-mix(in srgb,var(--primary) 12%,transparent);border:0;border-radius:12px;padding:6px 10px;color:var(--text-strong);font:inherit;font-size:12px;font-weight:600;text-align:left;cursor:pointer;width:calc(100% - 16px)}
.pf366-com .pf-nums{margin:2px 0 4px;border-top:1px solid var(--border);padding-top:4px}
#cfg-l-dados > .list-row{align-items:center}
#cfg-l-dados .mt366-nome{flex:1 1 auto;min-width:0;display:flex;flex-direction:column;gap:2px}
#cfg-l-dados .mt366-nome b{font-size:16px;font-weight:600;color:var(--text)}
#cfg-l-dados .mt366-nome small{font-size:12px;font-weight:500;color:var(--text-mute);line-height:1.35}
#cfg-l-dados > .list-row > span[style*="margin-left:auto"],#cfg-l-dados > .list-row > [id$="-val"]{flex:0 0 auto;max-width:42%;text-align:right;white-space:normal}
#cfg-l-dados .mt366-seta{margin-left:auto;color:var(--text-mute);font-size:18px;line-height:1}
.mt366-modos{display:grid;gap:8px;margin:4px 0 12px}
.mt366-modo{text-align:left}
.mt366-modo b{display:flex;align-items:center;gap:8px}
.mt366-pl{font-size:12px;font-weight:800;letter-spacing:.04em;padding:2px 7px;border-radius:99px;background:color-mix(in srgb,var(--primary) 18%,transparent);color:var(--primary)}
.tom-op .tom-emo{font-size:20px!important;letter-spacing:1px;white-space:nowrap}
`;
    document.head.appendChild(s);
  }
})();
