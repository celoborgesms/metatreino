// =====================================================================
// 990. RC 19 — Temporadas de Natal e Ano Novo: regras do tema, aviso e abertura
// ---------------------------------------------------------------------
// A) REGRAS DO TEMA (valem para alunos novos e antigos; datas de Brasília, como os temas — parte 87)
//    • O tema Natal continua disponível de 1º/11 a 26/12 e o Ano Novo de 27/12 a 2/1 (nada mudou nas datas dos
//      temas; quem nunca escolheu tema continua com o Natal desde 1º/11, parte 89).
//    • AVISO uns dias antes (cartão no Início + mensagem do Meta Assistente, uma vez): de 26 a 30/11 para o Natal
//      (com "Aplicar agora") e de 23 a 26/12 para o Ano Novo. Botão "Manter meu tema" = não trocar nesta temporada.
//    • NO DIA EM QUE COMEÇA, o tema é aplicado sozinho para todos: Natal em 1º/12 (início da época de Natal do app,
//      a mesma da abertura de Natal) e Ano Novo em 27/12. O tema de antes fica guardado e volta em 3/1.
//    • TROCA MANUAL depois disso (ou "Manter meu tema"): vale a escolha da pessoa até o fim da temporada — o app
//      não aplica mais Natal nem Ano Novo neste ciclo; no próximo ano, a regra recomeça.
//    • Guardado na conta (state.prefs.temaTemp = {c: ciclo, recusa, semAno, aplicado:{natal,anonovo}, aviso:{...}})
//      e espelhado no aparelho (localStorage mt_saz_tema) para a abertura já sair no tema certo.
// B) ABERTURA: com o tema Natal ativo, de 1º a 25/12, a abertura de sempre (parte 97, não alterada) ganha, no
//    mesmo desenho, a MESMA ilustração do Início no tema Natal (NATAL_CENA, parte 87): estrela de Belém com o feixe
//    de luz, a lapinha com Maria, José e o Menino na manjedoura, e o pinheiro com luzes — maior, aparecendo em
//    sequência depois da bandeira. Mensagem do dia abaixo do METATREINO. Com o tema Ano Novo ativo (27/12 a 2/1):
//    fogos acima da montanha e o ano em destaque. Sem o tema da temporada → abertura normal.
//    Segura a abertura até ~3,8 s para dar tempo de ler (só se o app ficaria pronto antes; limite de 9 s mantido).
//    "Reduzir movimento": a mesma cena parada (~3 s). Virada com o app aberto (25/12 e 1º/1): a cena passa uma vez.
// =====================================================================

// ---------------- A) regras do tema ----------------
const MT_TT_LS = 'mt_saz_tema';
function _ttData(d){ try{ return _dataBR(d); }catch(e){ d = d || new Date(); return { a:d.getFullYear(), m:d.getMonth()+1, dia:d.getDate() }; } }
function _ttCiclo(d){ const { a, m, dia } = _ttData(d); if(m >= 11) return a; if(m === 1 && dia <= 2) return a - 1; return null; }   // 1º/11 a 2/1
function _ttVazio(c){ return { c, recusa:false, semAno:false, ativo:false, aplicado:{}, aviso:{} }; }
function _ttCfg(){
  const c = _ttCiclo(); if(c == null) return null;
  let conta = null, ap = null;
  try{ conta = state && state.prefs && state.prefs.temaTemp; }catch(e){}
  try{ ap = JSON.parse(localStorage.getItem(MT_TT_LS) || 'null'); }catch(e){}
  const ok = x=>x && x.c === c;
  // RC 26: as duas cópias valem; a mais NOVA ganha (antes a da conta sempre ganhava: escolher outro tema e fechar o
  // app antes de a nuvem gravar fazia a conta "desfazer" a escolha e a abertura voltava a ser de Natal)
  if(ok(conta) && ok(ap) && (+ap.em || 0) > (+conta.em || 0)) return Object.assign(_ttVazio(c), ap, { aplicado:Object.assign({}, ap.aplicado), aviso:Object.assign({}, ap.aviso) });
  if(ok(conta)) return Object.assign(_ttVazio(c), conta, { aplicado:Object.assign({}, conta.aplicado), aviso:Object.assign({}, conta.aviso) });
  if(ok(ap)) return Object.assign(_ttVazio(c), ap, { aplicado:Object.assign({}, ap.aplicado), aviso:Object.assign({}, ap.aviso) });
  return _ttVazio(c);
}
function _ttSalva(cfg, nuvem){
  cfg.em = Date.now();
  try{ localStorage.setItem(MT_TT_LS, JSON.stringify(cfg)); }catch(e){}
  try{ if(state && state.user){ state.prefs = state.prefs || {}; state.prefs.temaTemp = cfg; if(nuvem !== false) saveData(); } }catch(e){}
}
function _ttGuardaAntes(){   // o tema de antes, para a volta em 3/1 (mecanismo da parte 87)
  try{ const antes = currentTheme(); if(antes && !temaSazonal(antes)){ localStorage.setItem(NATAL_FORA_KEY, antes); state.prefs = state.prefs || {}; state.prefs.temaForaNatal = antes; } }catch(e){}
}
// o tema da temporada deve ser aplicado sozinho agora?
function _ttAutoAgora(se){ const { m } = _ttData(); return se === 'anonovo' || (se === 'natal' && m === 12); }   // Natal: a partir de 1º/12
function mtTemaTempConfere(nuvem){
  try{
    const se = temporadaAtual(), cfg = _ttCfg();
    if(!se || !cfg){
      // fora das temporadas: quem estava no tema por esta regra volta ao de antes (a parte 87 já faz isso ao aplicar)
      let ap = null; try{ ap = JSON.parse(localStorage.getItem(MT_TT_LS) || 'null'); }catch(e){}
      if(ap && ap.ativo){ ap.ativo = false; try{ localStorage.setItem(MT_TT_LS, JSON.stringify(ap)); }catch(e){} if(temaSazonal(_currentThemeNatal())) applyTheme((typeof mtTemaManual === 'function' && mtTemaManual()) || temaForaNatal()); }
      return;
    }
    if(cfg.recusa || !_ttAutoAgora(se)) return;
    if(se === 'anonovo' && cfg.semAno){
      // não quis o Ano Novo: no fim do Natal volta ao tema de antes (e não entra no Ano Novo)
      if(temaSazonal(currentTheme())){ const alvo = temaForaNatal(); state.prefs = state.prefs || {}; if(state.user) state.prefs.tema = alvo; applyTheme(alvo); cfg.ativo = false; _ttSalva(cfg, nuvem); }
      return;
    }
    if(!cfg.aplicado[se]){ _ttGuardaAntes(); cfg.aplicado[se] = true; cfg.ativo = true; _ttSalva(cfg, nuvem); }
    if(cfg.ativo && document.documentElement.getAttribute('data-theme') !== se) applyTheme(se);   // guarda no aparelho: a próxima abertura já sai no tema
  }catch(e){ console.log('tema da temporada:', e); }
}
// troca MANUAL de tema durante o ciclo (1º/11 a 2/1) = escolha da pessoa para esta temporada
let _mtUltGesto = 0;
['pointerup','touchend','keydown','click'].forEach(ev=>{ try{ window.addEventListener(ev, e=>{ if(e.isTrusted) _mtUltGesto = Date.now(); }, true); }catch(e){} });
function mtGestoRecente(){ return Date.now() - _mtUltGesto < 8000; }
if(typeof window.setTheme === 'function'){
  const _setThemeTT = window.setTheme;
  window.setTheme = function(t){
    try{
      const cfg = _ttCfg(), novo = normalizaTema(t);
      // só conta como escolha da pessoa um toque de verdade (o app também chama setTheme sozinho, ex.: ao abrir).
      // RC 25.1: além da ativação do navegador, vale um toque/tecla nos últimos 8 s — o carrossel de temas aplica
      // quando para de rolar, às vezes depois que a ativação do navegador já expirou (aí a escolha "não pegava").
      const toque = mtGestoRecente() || ((navigator.userActivation && typeof navigator.userActivation.isActive === 'boolean') ? navigator.userActivation.isActive : !!(window.event && window.event.isTrusted));
      if(cfg && toque){
        if(temaSazonal(novo)){ if(temporadaAtual() === novo){ cfg.recusa = false; cfg.semAno = false; cfg.ativo = true; cfg.aplicado[novo] = true; } }
        else { cfg.recusa = true; cfg.ativo = false; }
        _ttSalva(cfg, false);   // o setTheme já salva a escolha na conta
      }
    }catch(e){}
    return _setThemeTT.apply(this, arguments);
  };
}
// aviso uns dias antes
function mtTemaAvisoAtual(){
  try{
    const cfg = _ttCfg(); if(!cfg || cfg.recusa) return null;
    const { m, dia } = _ttData(), em = document.documentElement.getAttribute('data-theme');
    if(m === 11 && dia >= 26 && !cfg.aviso.natal && em !== 'natal') return { id:'natal', titulo:'O Natal chega ao MetaTreino', texto:'Em 1º de dezembro o app muda sozinho para o tema Natal (até 26/12) e depois volta ao seu tema. Quer aplicar agora?' };
    if(m === 12 && dia >= 23 && dia <= 26 && !cfg.aviso.anonovo && !cfg.semAno) return { id:'anonovo', titulo:'Ano Novo no MetaTreino', texto:'Em 27 de dezembro o app muda sozinho para o tema Ano Novo (até 2/1) e depois volta ao seu tema.' };
  }catch(e){}
  return null;
}
function mtTemaAvisoResponde(id, acao){
  try{
    const cfg = _ttCfg(); if(!cfg) return;
    cfg.aviso[id] = true;
    if(acao === 'aplicar' && id === 'natal'){ _ttSalva(cfg); setTheme('natal'); }
    else if(acao === 'manter'){ if(id === 'natal') cfg.recusa = true; else cfg.semAno = true; _ttSalva(cfg); toast('Combinado: seu tema continua como está.'); }
    else _ttSalva(cfg);
  }catch(e){}
  const c = document.getElementById('tt-aviso'); if(c) c.remove();
}
function _ttCartao(){
  try{
    const old = document.getElementById('tt-aviso'), A = mtTemaAvisoAtual();
    if(!A){ if(old) old.remove(); return; }
    if(old) return;
    const wrap = document.querySelector('#scr-home .wrap'); if(!wrap) return;
    const el = document.createElement('div'); el.id = 'tt-aviso'; el.className = 'card tt-aviso';
    el.innerHTML = `<button type="button" class="tt-x" aria-label="Fechar aviso" onclick="mtTemaAvisoResponde('${A.id}','ok')">✕</button>
      <div class="tt-tit">${mtEsc(A.titulo)}</div><p>${mtEsc(A.texto)}</p>
      <div class="tt-bts">${A.id === 'natal' ? `<button type="button" class="btn btn-primary" onclick="mtTemaAvisoResponde('natal','aplicar')">Aplicar agora</button>` : `<button type="button" class="btn btn-primary" onclick="mtTemaAvisoResponde('anonovo','ok')">Ok</button>`}
      <button type="button" class="btn btn-ghost" onclick="mtTemaAvisoResponde('${A.id}','manter')">Manter meu tema</button></div>`;
    const q = wrap.querySelector('.quote'); if(q) q.after(el); else wrap.prepend(el);
  }catch(e){}
}
// o mesmo aviso chega pelo Meta Assistente (uma vez por dia enquanto não respondido; parte 98)
if(typeof window.mtAvisoImportante === 'function'){
  const _mtAvisoImpTT = window.mtAvisoImportante;
  window.mtAvisoImportante = function(){
    const r = _mtAvisoImpTT.apply(this, arguments); if(r) return r;
    const A = mtTemaAvisoAtual(); if(!A) return null;
    return { id:'tema_' + A.id + '_' + _ttCiclo(), titulo:A.titulo, html:`🎨 <b>${mtEsc(A.titulo)}</b><br>${mtEsc(A.texto)} Dá para responder no aviso do Início ou trocar quando quiser em Perfil › Tema.` };
  };
}
mtGancho('bootAfterAuth', { depois(){ mtTemaTempConfere(); } });
mtGancho('renderHome', { depois(){ _ttCartao(); } });
// RC 25.1: NADA de tema da temporada antes de a conta responder. A aplicação antecipada (RC 19) usava a
// configuração guardada NESTE aparelho — que podia não existir (aparelho novo, depois de sair da conta) ou estar
// velha (a pessoa escolheu outro tema em outro aparelho) — e aí a abertura saía de Natal em outro tema. Agora a
// abertura começa neutra e a parte 9994 resolve o tema com a conta (mtTemaResolve) e só então decide a cena.
// passou a meia-noite com o app aberto (1º/12, 27/12, 3/1): confere de novo
if(!window.__mtTTInt) window.__mtTTInt = setInterval(()=>{ try{ if(state && state.user) mtTemaTempConfere(); }catch(e){} }, 60000);

// ---------------- B) abertura ----------------
const MT_SAZ_MSG = {
  natalPreparo: { tit:'Tempo de Natal', msg:'Que a esperança e a união preparem nossos corações para o Natal.' },
  natal:        { tit:'Feliz Natal!',   msg:'Que o nascimento de Jesus renove a esperança, a fé e o amor em nossos corações.' },
  anoAntes:     { tit:'Um novo ciclo se aproxima', msg:'Que a renovação traga novos começos e novas conquistas.' },
  anoNovo:      { tit:'Feliz Ano Novo!', msg:'Que seja um ano de novas conquistas!' }
};
const MT_SAZ_SEGURA = 3800;
// fase pela data local; só vale com o tema da temporada ativo
function mtSazonalAtual(d){
  d = d || new Date();
  const m = d.getMonth(), dia = d.getDate(), a = d.getFullYear();
  if(m === 11 && dia <= 24) return { id:'natal', fase:'preparo', ano:a };
  if(m === 11 && dia === 25) return { id:'natal', fase:'dia', ano:a };
  if(m === 11) return { id:'anonovo', fase:'antes', ano:a + 1 };
  if(m === 0 && dia <= 5) return { id:'anonovo', fase:'dia', ano:a };
  return null;
}
function _mtSazNoTema(o){ try{ return !!o && document.documentElement.getAttribute('data-theme') === o.id && temporadaAtual() === o.id; }catch(e){ return false; } }
const _mtSazFaseKey = o => o ? `${o.id}-${o.fase}-${o.ano}` : '';
function _mtSazTextos(o){ return o.id === 'natal' ? (o.fase === 'dia' ? MT_SAZ_MSG.natal : MT_SAZ_MSG.natalPreparo) : (o.fase === 'dia' ? MT_SAZ_MSG.anoNovo : MT_SAZ_MSG.anoAntes); }
// enquadramento: Natal aproxima a montanha e a lapinha (como no Início); Ano Novo abre o céu para os fogos
const MT_SAZ_VB = { natal:'228 -8 166 114', anonovo:'150 -58 240 166' };
function _sazCeuPontos(seed, x0, w, y0, h){ let s = seed; const r = ()=>(s = s*16807 % 2147483647)/2147483647; let o = ''; for(let i=0;i<18;i++) o += `<circle cx="${(x0 + r()*w).toFixed(1)}" cy="${(y0 + r()*h).toFixed(1)}" r="${(0.25 + r()*0.4).toFixed(2)}" style="animation-delay:${(r()*2).toFixed(2)}s"/>`; return o; }
function _sazNatalCeu(){ return `<g class="szt szt-natal-ceu"><g class="szt-ceu">${_sazCeuPontos(11, 230, 160, -6, 40)}</g><g class="szt-estrela">${NATAL_CENA.estrelaBelem}</g><g class="szt-feixe">${NATAL_CENA.feixe}</g></g>`; }
function _sazNatalChao(){ return `<g class="szt szt-natal-chao"><g class="szt-arvore">${NATAL_CENA.arvore}</g><g class="szt-presepio">${NATAL_CENA.presepio}</g></g>`; }
function _sazCamadaAnoNovo(){
  const fogo = (cx, cy, r, cor, atraso)=>`<g class="szt-fogo" transform="translate(${cx} ${cy})">${Array.from({length:16},(_,i)=>{ const a = i*22.5*Math.PI/180; return `<line x1="${(Math.cos(a)*r*0.25).toFixed(2)}" y1="${(Math.sin(a)*r*0.25).toFixed(2)}" x2="${(Math.cos(a)*r).toFixed(2)}" y2="${(Math.sin(a)*r).toFixed(2)}" stroke="${cor}" style="animation-delay:${atraso}s"/>`; }).join('')}<circle r=".9" fill="${cor}" style="animation-delay:${atraso}s"/></g>`;
  return `<g class="szt szt-anonovo"><g class="szt-ceu">${_sazCeuPontos(23, 152, 236, -56, 70)}</g>
    <g stroke-width=".7" stroke-linecap="round">${fogo(180,-28,19,'#f5d27a',0.5)}${fogo(250,-38,23,'var(--primary,#ff6a2b)',0.9)}${fogo(304,-12,15,'#c9b6ff',1.3)}${fogo(364,-34,19,'#e0b04a',1.7)}${fogo(214,-2,11,'#9fb4e8',2.1)}${fogo(330,-50,11,'#e0b04a',2.5)}</g>
    <path class="szt-clarao" d="M236 100l46-36 14 10 40-44 54 56v14z" fill="#f5d27a"/></g>`;
}
function _sazTextoHTML(o){
  const T = _mtSazTextos(o);
  return `<div class="ab-saz">${o.id === 'anonovo' ? `<div class="ab-saz-ano">${o.ano}</div>` : ''}<div class="ab-saz-tit">${mtEsc(T.tit)}</div><div class="ab-saz-msg">${mtEsc(T.msg)}</div></div>`;
}
function _mtSazDecora(raiz, o){
  const svg = raiz.querySelector('.ab-svg'); if(!svg || raiz.querySelector('.szt')) return false;
  svg.setAttribute('viewBox', MT_SAZ_VB[o.id]);
  if(o.id === 'natal'){ svg.insertAdjacentHTML('afterbegin', _sazNatalCeu()); svg.insertAdjacentHTML('beforeend', _sazNatalChao()); }
  else svg.insertAdjacentHTML('beforeend', _sazCamadaAnoNovo());
  const marca = raiz.querySelector('.ab-marca'); if(marca) marca.insertAdjacentHTML('afterend', _sazTextoHTML(o));
  raiz.classList.add('saz-temp', 'saz-' + o.id, 'saz-' + o.fase);
  const T = _mtSazTextos(o); raiz.setAttribute('aria-label', `${T.tit} ${T.msg}`); raiz.setAttribute('role', 'img');
  return true;
}
// RC 25.1: chamada pela parte 9994 DEPOIS de o tema estar resolvido com a conta. Só decora se o tema final
// for o da temporada. Devolve 'abertura' | 'parada' | '' (nada).
function mtSazAberturaDecide(){
  try{
    const o = mtSazonalAtual(); if(!_mtSazNoTema(o)) return '';
    const ab = document.getElementById('mt-abertura');
    if(ab && !ab.classList.contains('ab-sai')){
      if(!_mtSazDecora(ab, o)) return '';
      ab.classList.remove('ab-neutra', 'ab-neutra-clara');
      try{ sessionStorage.setItem('mt_saz_fase', _mtSazFaseKey(o)); }catch(e){}
      // segura até ~3,8 s desde o início da abertura, e pelo menos 2,6 s depois de a cena entrar (o tempo das animações dela)
      const iniAb = Date.now() - Math.max(0, performance.now() - (+ab.dataset.ini || performance.now()));
      window.__mtSazAte = Math.max(iniAb + MT_SAZ_SEGURA, Date.now() + 2600);
      if(typeof _mtAppPronto === 'function' && !_mtAppPronto.__saz){
        const orig = _mtAppPronto;
        window._mtAppPronto = function(){ if(window.__mtSazAte && Date.now() < window.__mtSazAte) return false; return orig.apply(this, arguments); };
        window._mtAppPronto.__saz = true;
      }
      return 'abertura';
    }
    // "reduzir movimento": a abertura animada não aparece (parte 97); a mesma cena parada, uma vez por sessão
    const reduz = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    let ja = ''; try{ ja = sessionStorage.getItem('mt_saz_fase') || ''; }catch(e){}
    let descanso = null; try{ descanso = JSON.parse(localStorage.getItem('mt_descanso') || 'null'); }catch(e){}
    if(reduz && ja !== _mtSazFaseKey(o) && !ab && !(descanso && descanso.fim && descanso.fim > Date.now())){
      try{ sessionStorage.setItem('mt_saz_fase', _mtSazFaseKey(o)); }catch(e){}
      mtSazonalMostra(o, { estatico:true, duracao:3000 });
      return 'parada';
    }
  }catch(e){ console.log('datas especiais (abertura):', e); }
  return '';
}
// a mesma cena fora da abertura (virada com o app aberto; testes)
function mtSazonalMostra(o, op){
  op = op || {}; o = o || mtSazonalAtual() || { id:'natal', fase:'preparo', ano:new Date().getFullYear() };
  document.querySelectorAll('#mt-saz-ov').forEach(e=>e.remove());
  const reduz = op.estatico || (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  const ov = document.createElement('div'); ov.id = 'mt-saz-ov'; if(reduz) ov.classList.add('ab-estatico');
  ov.innerHTML = `<div class="ab-cena">${typeof MT_ABERTURA_SVG === 'string' ? MT_ABERTURA_SVG : '<svg class="ab-svg"></svg>'}<div class="ab-marca">METATREINO</div></div>
    <button type="button" class="saz-fechar" aria-label="Fechar">Fechar</button>`;
  _mtSazDecora(ov, o);
  const sai = ()=>{ if(!ov.isConnected || ov.classList.contains('ab-sai')) return; ov.classList.add('ab-sai'); clearTimeout(t1); setTimeout(()=>ov.remove(), 650); };
  ov.addEventListener('click', sai);
  document.body.appendChild(ov);
  const t1 = setTimeout(sai, op.duracao || (reduz ? 3000 : 4800));
  return ov;
}
function _mtSazLivre(){
  try{
    if(!state || !state.user || !(state.user.profile && state.user.profile.quiz_done)) return false;
    if(document.hidden) return false;
    if(document.getElementById('mt-abertura') || document.getElementById('mt-saz-ov') || document.getElementById('mt-monta-ov')) return false;
    if(document.querySelector('#modal-back.on, #building-ov.on, #mt-etapas-ov')) return false;
    const home = document.getElementById('scr-home'); if(!home || !home.classList.contains('active')) return false;
    if(typeof restTimerInt !== 'undefined' && restTimerInt != null) return false;
    const ws = ((state.modules.lift||{}).plan||{}).workouts || [];
    if(typeof mtTemSeriesAbertasHoje === 'function' && ws.some(w=>(w.exercises||[]).some(ex=>mtTemSeriesAbertasHoje(ex.id)))) return false;
    return true;
  }catch(e){ return false; }
}
function mtSazonalVirada(){
  try{
    const o = mtSazonalAtual(); if(!o || o.fase !== 'dia' || !_mtSazNoTema(o)) return false;
    let vista = ''; try{ vista = sessionStorage.getItem('mt_saz_fase') || ''; }catch(e){}
    if(vista === _mtSazFaseKey(o) || !_mtSazLivre()) return false;
    try{ sessionStorage.setItem('mt_saz_fase', _mtSazFaseKey(o)); }catch(e){}
    mtSazonalMostra(o); return true;
  }catch(e){ return false; }
}
if(!window.__mtSazIntervalo) window.__mtSazIntervalo = setInterval(()=>{
  try{ const d = new Date(); if((d.getMonth() === 11 && d.getDate() === 25) || (d.getMonth() === 0 && d.getDate() === 1)){ let v = ''; try{ v = sessionStorage.getItem('mt_saz_fase') || ''; }catch(e){} if(v && v !== _mtSazFaseKey(mtSazonalAtual())) mtSazonalVirada(); } }catch(e){}
}, 30000);

(function(){ if(document.getElementById('rc19-saz-css')) return; const s = document.createElement('style'); s.id = 'rc19-saz-css';
const ESC = ['#mt-abertura', '#mt-saz-ov'];
const em = (sel, regra)=>ESC.map(r=>sel.split(',').map(x=>`${r} ${x.trim()}`).join(',')).join(',') + `{${regra}}`;
s.textContent = `
#mt-abertura.saz-temp .ab-cena,#mt-saz-ov .ab-cena{width:min(92vw,420px);gap:10px}
#mt-abertura.saz-temp .ab-svg,#mt-saz-ov .ab-svg{width:100%;height:auto;overflow:visible}
.ab-saz{display:grid;justify-items:center;gap:6px;text-align:center;padding:0 18px;max-width:380px;margin-top:4px}
.ab-saz-ano{font:800 clamp(44px,15vw,68px)/1 Outfit,system-ui,sans-serif;letter-spacing:.02em;background:linear-gradient(100deg,#b8913c 0%,#f3dc9c 45%,#d9b25a 60%,#b8913c 100%);background-size:220% 100%;-webkit-background-clip:text;background-clip:text;color:transparent;animation:abSobe .7s 1.1s ease-out both,sztBrilha 2.6s 1.6s ease-in-out both}
.saz-antes .ab-saz-ano{font-size:clamp(36px,12vw,54px);opacity:.92}
.ab-saz-tit{font:800 clamp(22px,6.6vw,28px)/1.15 Outfit,system-ui,sans-serif;color:var(--text-strong,var(--text,#fff));animation:abSobe .7s 1.35s ease-out both}
.ab-saz-msg{font:500 14.5px/1.45 Outfit,system-ui,sans-serif;color:var(--text-dim,#aab);max-width:32ch;animation:abSobe .7s 1.6s ease-out both}
${em('.szt-ceu circle', 'fill:color-mix(in srgb,var(--text,#fff) 70%,transparent);opacity:.35;animation:sztPisca 2.2s ease-in-out infinite alternate')}
/* ilustração do Início no tema Natal (mesmas cores da parte 87, aqui dentro da abertura) */
${em('.c-arvore', 'fill:color-mix(in srgb,#5f9e78 52%,var(--bg));stroke:#7fbf98;stroke-opacity:.5;stroke-width:.8')}
${em('.c-arvore2', 'fill:color-mix(in srgb,#5f9e78 60%,var(--bg))')}
${em('.c-arvore3', 'fill:color-mix(in srgb,#5f9e78 68%,var(--bg))')}
${em('.c-tronco', 'fill:color-mix(in srgb,var(--prep,#c9a24a) 45%,var(--bg));stroke:none')}
${em('.c-fita', 'stroke:var(--primary);stroke-opacity:.55;stroke-width:.9;fill:none')}
${em('.c-luzes', 'fill:#e8cf8f;stroke:none')}
${em('.nat-feixe', 'fill:#f5cd4f;fill-opacity:.12;stroke:none')}
${em('.nat-estrela', 'fill:#f5cd4f;stroke:none')}
${em('.nat-lapa', 'fill:color-mix(in srgb,var(--text) 7%,var(--bg));stroke:none')}
${em('.nat-teto', 'stroke:var(--primary);stroke-width:2;stroke-opacity:.85;fill:none')}
${em('.nat-viga', 'stroke:color-mix(in srgb,var(--primary) 55%,var(--bg));stroke-width:1.6;fill:none')}
${em('.nat-fig', 'fill:color-mix(in srgb,var(--text) 55%,var(--bg));stroke:none')}
${em('.nat-cajado', 'stroke:color-mix(in srgb,var(--text) 55%,var(--bg));stroke-width:1.1;fill:none')}
${em('.nat-manj', 'fill:color-mix(in srgb,var(--primary) 50%,var(--bg));stroke:none')}
${em('.nat-bebe', 'fill:var(--primary-2,var(--primary));stroke:none')}
${em('.nat-luz', 'fill:var(--primary);fill-opacity:.16;stroke:none')}
/* sequência: depois da bandeira, a estrela acende, o feixe desce, o pinheiro e a lapinha aparecem */
${em('.szt-estrela', 'opacity:0;animation:sztAparece .8s 1.1s ease-out forwards')}
${em('.nat-estrela', 'transform-box:fill-box;transform-origin:center;animation:natBrilho 4s 2s ease-in-out infinite')}
${em('.szt-feixe', 'opacity:0;animation:sztAparece 1.2s 1.6s ease-out forwards')}
${em('.szt-arvore', 'opacity:0;animation:sztSobe .8s 1.9s ease-out forwards')}
${em('.szt-presepio', 'opacity:0;animation:sztSobe .9s 2.2s ease-out forwards')}
${em('.c-luzes circle', 'animation:natPisca 2.2s 2.6s ease-in-out infinite')}
${em('.c-luzes circle:nth-child(2n)', 'animation-delay:1.7s')}
${em('.nat-luz', 'animation:natLuz 5s 2.6s ease-in-out infinite')}
${em('.szt-fogo line', 'stroke-dasharray:30;stroke-dashoffset:30;opacity:0;animation:sztFogo 2.4s ease-out infinite')}
${em('.szt-fogo circle', 'opacity:0;animation:sztFagulha 2.4s ease-out infinite')}
${em('.szt-clarao', 'opacity:0;animation:sztClarao 2.4s 1s ease-in-out infinite')}
@keyframes sztAparece{from{opacity:0}to{opacity:1}}
@keyframes sztSobe{from{opacity:0;transform:translateY(3px)}to{opacity:1;transform:none}}
@keyframes sztPisca{from{opacity:.25}to{opacity:1}}
@keyframes sztFogo{0%{opacity:0;stroke-dashoffset:30}12%{opacity:1}45%{opacity:1;stroke-dashoffset:0}75%,100%{opacity:0;stroke-dashoffset:-15}}
@keyframes sztFagulha{0%{opacity:1}30%,100%{opacity:0}}
@keyframes sztClarao{0%,100%{opacity:0}25%{opacity:.08}}
@keyframes sztBrilha{from{background-position:120% 0}to{background-position:-20% 0}}
@keyframes natBrilho{0%,100%{opacity:.65;transform:scale(.92)}50%{opacity:1;transform:scale(1.08)}}
@keyframes natPisca{0%,40%{opacity:1}55%,80%{opacity:.12}100%{opacity:1}}
@keyframes natLuz{0%,100%{opacity:.75}50%{opacity:1}}
/* a mesma cena fora da abertura: mesmas animações da parte 97 */
#mt-saz-ov{position:fixed;inset:0;z-index:99000;display:grid;place-items:center;background:var(--bg,#0b0e12);transition:opacity .6s ease;cursor:pointer}
#mt-saz-ov.ab-sai{opacity:0;pointer-events:none}
#mt-saz-ov .ab-cena{display:grid;justify-items:center;animation:abFundo .5s ease-out both}
#mt-saz-ov .ab-serra{animation:abSobe .6s .2s ease-out both}
#mt-saz-ov .ab-mont{stroke-dasharray:100;stroke-dashoffset:100;fill-opacity:0;animation:abDesenha .85s .3s ease-in-out forwards,abEnche .5s .95s ease-out forwards}
#mt-saz-ov .ab-neve,#mt-saz-ov .ab-frente{animation:abSobe .5s 1s ease-out both}
#mt-saz-ov .ab-mastro{stroke-dasharray:100;stroke-dashoffset:100;animation:abDesenha .4s 1.3s ease-out forwards}
#mt-saz-ov .ab-band{transform-box:fill-box;transform-origin:0 50%;animation:abBandeira .5s 1.65s cubic-bezier(.2,.8,.3,1.2) both}
#mt-saz-ov .ab-m{stroke-dasharray:100;stroke-dashoffset:100;animation:abDesenha .45s 2.05s ease-out forwards}
#mt-saz-ov .ab-marca{font:800 12px/1 Outfit,system-ui,sans-serif;letter-spacing:.32em;color:var(--text-dim,#aab);animation:abSobe .6s .9s ease-out both;padding-left:.32em}
#mt-saz-ov .saz-fechar{position:absolute;right:16px;top:calc(14px + env(safe-area-inset-top,0px));min-height:40px;padding:8px 16px;border-radius:999px;border:1px solid color-mix(in srgb,var(--text,#fff) 25%,transparent);background:transparent;color:var(--text,#fff);font:700 13px/1 Outfit,system-ui,sans-serif;cursor:pointer}
#mt-saz-ov.ab-estatico *{animation:none!important}
#mt-saz-ov.ab-estatico .ab-mont{stroke-dashoffset:0;fill-opacity:1}
#mt-saz-ov.ab-estatico .ab-mastro,#mt-saz-ov.ab-estatico .ab-m{stroke-dashoffset:0}
#mt-saz-ov.ab-estatico .szt-estrela,#mt-saz-ov.ab-estatico .szt-feixe,#mt-saz-ov.ab-estatico .szt-arvore,#mt-saz-ov.ab-estatico .szt-presepio{opacity:1}
#mt-saz-ov.ab-estatico .szt-fogo line{stroke-dashoffset:0;opacity:.8}
#mt-saz-ov.ab-estatico .szt-fogo circle{opacity:1}
/* aviso de temporada no Início */
.tt-aviso{position:relative;order:11!important;padding:14px 16px;border:1px solid color-mix(in srgb,var(--primary) 35%,transparent)}
.tt-aviso .tt-tit{font-weight:800;font-size:15px;margin-right:28px}
.tt-aviso p{margin:6px 0 10px;font-size:13.5px;line-height:1.45;color:var(--text-dim)}
.tt-aviso .tt-bts{display:flex;gap:8px;flex-wrap:wrap}
.tt-aviso .tt-bts .btn{flex:1 1 140px;min-height:40px;padding:8px 12px;font-size:13.5px}
.tt-aviso .tt-x{position:absolute;right:8px;top:8px;width:36px;height:36px;border:0;background:transparent;color:var(--text-mute);font-size:15px;cursor:pointer}
@media (prefers-reduced-motion:reduce){#mt-saz-ov *,#mt-abertura .szt *{animation:none!important}#mt-abertura .szt-estrela,#mt-abertura .szt-feixe,#mt-abertura .szt-arvore,#mt-abertura .szt-presepio{opacity:1}}
`; document.head.appendChild(s); })();
try{ if(!MT_LOCAL_PESSOAL_PREFIXOS.includes('mt_saz_')) MT_LOCAL_PESSOAL_PREFIXOS.push('mt_saz_'); }catch(e){}
Object.assign(window, { mtSazAberturaDecide, mtGestoRecente, mtSazonalAtual, mtSazonalMostra, mtSazonalVirada, mtTemaTempConfere, mtTemaAvisoAtual, mtTemaAvisoResponde, MT_SAZ_MSG });
