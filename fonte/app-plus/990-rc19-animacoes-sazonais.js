// =====================================================================
// 990. RC 19 — Temporadas de Natal e Ano Novo: regras do tema, aviso e abertura
// ---------------------------------------------------------------------
// A) REGRAS DO TEMA (valem para alunos novos e antigos; datas de Brasília, como os temas — parte 87)
//    • O tema Natal continua disponível de 1º a 25/12 e o Ano Novo de 26/12 a 6/1 (nada mudou nas datas dos
//      temas; quem nunca escolheu tema continua com o Natal desde 1º/11, parte 89).
//    • AVISO uns dias antes (cartão no Início + mensagem do Meta Assistente, uma vez): de 26 a 30/11 para o Natal
//      (com "Aplicar agora") e de 22 a 25/12 para o Ano Novo. Botão "Manter meu tema" = não trocar nesta temporada.
//    • NO DIA EM QUE COMEÇA, o tema é aplicado sozinho para todos: Natal em 1º/12 (início da época de Natal do app,
//      a mesma da abertura de Natal) e Ano Novo em 26/12. O tema de antes fica guardado e volta em 7/1.
//    • TROCA MANUAL depois disso (ou "Manter meu tema"): vale a escolha da pessoa até o fim da temporada — o app
//      não aplica mais Natal nem Ano Novo neste ciclo; no próximo ano, a regra recomeça.
//    • Guardado na conta (state.prefs.temaTemp = {c: ciclo, recusa, semAno, aplicado:{natal,anonovo}, aviso:{...}})
//      e espelhado no aparelho (localStorage mt_saz_tema) para a abertura já sair no tema certo.
// B) ABERTURA: com o tema Natal ativo, de 1º a 25/12, a abertura de sempre (parte 97, não alterada) ganha, no
//    mesmo desenho, a MESMA ilustração do Início no tema Natal (NATAL_CENA, parte 87): estrela de Belém com o feixe
//    de luz, a lapinha com Maria, José e o Menino na manjedoura, e o pinheiro com luzes — maior, aparecendo em
//    sequência depois da bandeira. Mensagem do dia abaixo do METATREINO. Com o tema Ano Novo ativo (26/12 a 6/1):
//    fogos acima da montanha e o ano em destaque. Sem o tema da temporada → abertura normal.
//    RC 36.43: só na PRIMEIRA abertura do dia, e segura ~3 s para dar tempo de ler. Nas outras, a abertura normal de ~1,5 s.
//    "Reduzir movimento": a mesma cena parada (~3 s). Virada com o app aberto (25/12 e 1º/1): a cena passa uma vez.
// =====================================================================

// ---------------- A) regras do tema ----------------
const MT_TT_LS = 'mt_saz_tema';
function _ttData(d){ try{ return _dataBR(d); }catch(e){ d = d || new Date(); return { a:d.getFullYear(), m:d.getMonth()+1, dia:d.getDate() }; } }
function _ttCiclo(d){ const { a, m, dia } = _ttData(d); if(m >= 11) return a; if(m === 1 && dia <= 6) return a - 1; return null; }   // 1º/11 a 6/1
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
function _ttGuardaAntes(){   // o tema de antes, para a volta em 7/1 (mecanismo da parte 87)
  try{ const antes = currentTheme(); if(antes && !temaSazonal(antes)){ localStorage.setItem(NATAL_FORA_KEY, antes); state.prefs = state.prefs || {}; state.prefs.temaForaNatal = antes; } }catch(e){}
}
// RC 36.37: trocar de tema durante o Natal vale para o Natal; o Ano Novo é outra temporada e entra uma vez. Quem tocou em
// "Manter meu tema" continua fora das duas.
function _ttRecusou(cfg, se){ if(!cfg || !cfg.recusa) return false; if(se === 'anonovo' && cfg.recusaEm !== 'anonovo' && !(cfg.aviso.natal && !cfg.aplicado.natal)) return false; return true; }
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
    if(_ttRecusou(cfg, se) || !_ttAutoAgora(se)) return;
    if(se === 'anonovo' && cfg.semAno){
      // não quis o Ano Novo: no fim do Natal volta ao tema de antes (e não entra no Ano Novo)
      if(temaSazonal(currentTheme())){ const alvo = temaForaNatal(); state.prefs = state.prefs || {}; if(state.user) state.prefs.tema = alvo; applyTheme(alvo); cfg.ativo = false; _ttSalva(cfg, nuvem); }
      return;
    }
    if(!cfg.aplicado[se]){ _ttGuardaAntes(); cfg.aplicado[se] = true; cfg.ativo = true; cfg.recusa = false; _ttSalva(cfg, nuvem); }
    if(cfg.ativo && document.documentElement.getAttribute('data-theme') !== se) applyTheme(se);   // guarda no aparelho: a próxima abertura já sai no tema
  }catch(e){ console.log('tema da temporada:', e); }
}
// troca MANUAL de tema durante o ciclo (1º/11 a 6/1) = escolha da pessoa para esta temporada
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
      if(cfg && toque && !window.__mtTemaHora){   // __mtTemaHora: o Automático trocou pela hora, não foi a pessoa
        if(temaSazonal(novo)){ if(temporadaAtual() === novo){ cfg.recusa = false; cfg.semAno = false; cfg.ativo = true; cfg.aplicado[novo] = true; } }
        else { cfg.recusa = true; cfg.recusaEm = temporadaAtual(); cfg.ativo = false; }
        _ttSalva(cfg, false);   // o setTheme já salva a escolha na conta
      }
    }catch(e){}
    return _setThemeTT.apply(this, arguments);
  };
}
// aviso uns dias antes
function mtTemaAvisoAtual(){
  try{
    const cfg = _ttCfg(); if(!cfg) return null;
    const { m, dia } = _ttData(), em = document.documentElement.getAttribute('data-theme');
    if(m === 11 && dia >= 26 && !cfg.recusa && !cfg.aviso.natal && em !== 'natal') return { id:'natal', titulo:'O Natal chega ao MetaTreino', texto:'Em 1º de dezembro o app muda sozinho para o tema Natal (até 25/12) e depois entra o Ano Novo.' };
    if(m === 12 && dia >= 22 && dia <= 25 && !_ttRecusou(cfg, 'anonovo') && !cfg.aviso.anonovo && !cfg.semAno) return { id:'anonovo', titulo:'Ano Novo no MetaTreino', texto:'Em 26 de dezembro o app muda sozinho para o tema Ano Novo (até 6/1) e depois volta ao seu tema.' };
  }catch(e){}
  return null;
}
function mtTemaAvisoResponde(id, acao){
  try{
    const cfg = _ttCfg(); if(!cfg) return;
    cfg.aviso[id] = true;
    if(acao === 'aplicar' && id === 'natal'){ _ttSalva(cfg); setTheme('natal'); }
    else if(acao === 'manter'){ if(id === 'natal'){ cfg.recusa = true; cfg.recusaEm = 'natal'; } cfg.semAno = true; _ttSalva(cfg); toast('Combinado: seu tema continua como está.'); }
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
      <div class="tt-bts"><button type="button" class="btn btn-primary" onclick="mtTemaAvisoResponde('${A.id}','ok')">Ok</button>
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
// passou a meia-noite com o app aberto (1º/12, 26/12, 7/1): confere de novo
if(!window.__mtTTInt) window.__mtTTInt = setInterval(()=>{ try{ if(state && state.user) mtTemaTempConfere(); }catch(e){} }, 60000);

// ---------------- B) abertura ----------------
const MT_SAZ_MSG = {
  natalPreparo: { tit:'Tempo de Natal', msg:'Que a esperança e a união preparem nossos corações para o Natal.' },
  natal:        { tit:'Feliz Natal!',   msg:'Que o nascimento de Jesus renove a esperança, a fé e o amor em nossos corações.' },
  anoAntes:     { tit:'Um novo ciclo se aproxima', msg:'Que a renovação traga novos começos e novas conquistas.' },
  anoNovo:      { tit:'Feliz Ano Novo!', msg:'Que seja um ano de novas conquistas!' }
};
const MT_SAZ_SEGURA = 3000;
// mensagem da temporada: uma vez por dia neste aparelho (a chave tem a data e a fase; mudou o dia ou a fase, aparece de novo)
const _mtSazHoje = o => { const d = new Date(); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}|${_mtSazFaseKey(o)}`; };
const _mtSazViu = o => { try{ return localStorage.getItem('mt_saz_dia') === _mtSazHoje(o); }catch(e){ return false; } };
const _mtSazMarca = o => { try{ localStorage.setItem('mt_saz_dia', _mtSazHoje(o)); }catch(e){} };
// fase pela data local; só vale com o tema da temporada ativo
function mtSazonalAtual(d){
  d = d || new Date();
  const m = d.getMonth(), dia = d.getDate(), a = d.getFullYear();
  if(m === 11 && dia <= 24) return { id:'natal', fase:'preparo', ano:a };
  if(m === 11 && dia === 25) return { id:'natal', fase:'dia', ano:a };
  if(m === 11) return { id:'anonovo', fase:'antes', ano:a + 1 };
  if(m === 0 && dia <= 6) return { id:'anonovo', fase:'dia', ano:a };
  return null;
}
function _mtSazNoTema(o){ try{ return !!o && document.documentElement.getAttribute('data-theme') === o.id && temporadaAtual() === o.id; }catch(e){ return false; } }
const _mtSazFaseKey = o => o ? `${o.id}-${o.fase}-${o.ano}` : '';
function _mtSazTextos(o){ return o.id === 'natal' ? (o.fase === 'dia' ? MT_SAZ_MSG.natal : MT_SAZ_MSG.natalPreparo) : (o.fase === 'dia' ? MT_SAZ_MSG.anoNovo : MT_SAZ_MSG.anoAntes); }
// RC 36.20: nada de árvore, presépio ou estrela desenhados. Natal = estrela, luzes e vaga-lumes; Ano Novo = fogos no céu e o ano.
function _sazSorte(seed){ let s = seed; return ()=>(s = s*16807 % 2147483647)/2147483647; }
function _sazNatal(){ const r = _sazSorte(2412); let o = '';
  for(let i=0;i<20;i++) o += `<i class="szt-luz" style="left:${(r()*100).toFixed(1)}%;bottom:${(20 + r()*15).toFixed(1)}%;scale:${(.45 + r()*.5).toFixed(2)};animation-delay:${(r()*2).toFixed(2)}s"></i>`;
  o += '<i class="szt-estrela"></i>';
  return `<div class="szt" aria-hidden="true">${o}</div>`; }
function _sazAnoNovo(){ const F = [[22,17,150,'255,214,130',.3],[76,11,190,'255,120,150',.9],[52,6,130,'130,214,255',1.5],[88,30,120,'255,236,190',2.0],[10,33,120,'170,255,210',2.4]];
  return `<div class="szt" aria-hidden="true">${F.map(([x,y,t,c,d])=>`<i class="szt-fogo" style="left:${x}%;top:${y}%;animation-delay:${d}s;--c:${c}"><svg viewBox="-50 -50 100 100" width="${t}" height="${t}">${Array.from({length:22},(_,i)=>{ const a = i*Math.PI/11, k = i%2 ? 46 : 34; return `<line x1="${(Math.cos(a)*k*.32).toFixed(1)}" y1="${(Math.sin(a)*k*.32).toFixed(1)}" x2="${(Math.cos(a)*k).toFixed(1)}" y2="${(Math.sin(a)*k + 3).toFixed(1)}" stroke="rgba(${c},.95)" stroke-width="1.3" stroke-linecap="round"/><circle cx="${(Math.cos(a)*(k+2)).toFixed(1)}" cy="${(Math.sin(a)*(k+2) + 3).toFixed(1)}" r="1.1" fill="#fff"/>`; }).join('')}</svg></i>`).join('')}</div>`; }
function _sazTextoHTML(o){
  const T = _mtSazTextos(o);
  return `<div class="ab-saz">${o.id === 'anonovo' ? `<div class="ab-saz-ano">${o.ano}</div>` : ''}<div class="ab-saz-tit">${mtEsc(T.tit)}</div><div class="ab-saz-msg">${mtEsc(T.msg)}</div></div>`;
}
function _mtSazDecora(raiz, o){
  const cena = raiz.querySelector('.abx'); if(!cena || raiz.querySelector('.szt')) return false;
  cena.insertAdjacentHTML('beforeend', o.id === 'natal' ? _sazNatal() : _sazAnoNovo());
  raiz.insertAdjacentHTML('beforeend', _sazTextoHTML(o));
  raiz.classList.add('saz-temp', 'saz-' + o.id, 'saz-' + o.fase);
  const T = _mtSazTextos(o); raiz.setAttribute('aria-label', `${T.tit} ${T.msg}`); raiz.setAttribute('role', 'img');
  return true;
}
// RC 25.1: chamada pela parte 9994 DEPOIS de o tema estar resolvido com a conta. Só decora se o tema final
// for o da temporada. Devolve 'abertura' | 'parada' | '' (nada).
function mtSazAberturaDecide(){
  if(window.mtViradaTick && new Date().getMonth()===0 && new Date().getDate()===1) return '';
  try{
    const o = mtSazonalAtual(); if(!_mtSazNoTema(o) || _mtSazViu(o)) return '';
    const ab = document.getElementById('mt-abertura');
    if(ab && !ab.classList.contains('ab-sai')){
      if(!_mtSazDecora(ab, o)) return '';
      _mtSazMarca(o);
      try{ sessionStorage.setItem('mt_saz_fase', _mtSazFaseKey(o)); }catch(e){}
      // segura até ~3 s desde o início da abertura, e pelo menos 2,2 s depois de a mensagem entrar (o tempo de ler)
      const iniAb = Date.now() - Math.max(0, performance.now() - (+ab.dataset.ini || performance.now()));
      window.__mtSazAte = Math.max(iniAb + MT_SAZ_SEGURA, Date.now() + 2200);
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
      _mtSazMarca(o); mtSazonalMostra(o, { estatico:true, duracao:3000 });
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
  ov.innerHTML = `${window.__abHTML || ''}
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
  if(window.mtViradaTick && new Date().getMonth()===0 && new Date().getDate()===1) return false;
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
s.textContent = `
.ab-saz{position:absolute;left:0;right:0;bottom:calc(7% + env(safe-area-inset-bottom,0px));display:grid;justify-items:center;gap:6px;text-align:center;padding:0 24px;text-shadow:0 2px 14px rgba(0,0,0,.55)}
.ab-saz-ano{font:850 clamp(64px,22vw,104px)/.95 Archivo,system-ui,sans-serif;letter-spacing:-.01em;color:#ffe2a6;animation:abxNome2 .7s .2s ease-out both}
.saz-antes .ab-saz-ano{font-size:clamp(44px,15vw,72px)}
.ab-saz-tit{font:800 clamp(24px,7vw,30px)/1.15 Archivo,system-ui,sans-serif;color:#fff;animation:abSobe .5s .35s ease-out both}
.ab-saz-msg{font:500 15px/1.45 Archivo,system-ui,sans-serif;color:rgba(255,255,255,.92);max-width:32ch;animation:abSobe .5s .5s ease-out both}
.saz-anonovo .ab-saz{bottom:auto;top:calc(44% + env(safe-area-inset-top,0px))}
.szt{position:absolute;inset:0;overflow:hidden;animation:sztEntra 1.4s ease-out both}@keyframes sztEntra{from{opacity:0}}
.szt-estrela{left:50%;top:6%;width:min(38vw,170px);aspect-ratio:210/260;margin-left:min(12vw,70px);background:url(./cena/vale-estrela.webp) center/100% 100% no-repeat;animation:sztPisca 2.4s ease-in-out infinite alternate}
.szt-luz{width:26px;height:26px;margin:-13px;border-radius:50%;background:radial-gradient(circle,rgba(255,238,200,.95) 0 10%,rgba(255,200,110,.5) 26%,transparent 68%);animation:sztPisca 2.6s ease-in-out infinite alternate}
.szt-fogo{transform:translate(-50%,-50%)}.szt-fogo svg{display:block;overflow:visible;filter:drop-shadow(0 0 8px rgba(var(--c),.9));opacity:0;animation:sztFogo 2.6s cubic-bezier(.1,.7,.3,1) infinite;animation-delay:inherit}
@keyframes sztPisca{from{opacity:.35}to{opacity:1}}
@keyframes sztFogo{0%{opacity:0;transform:scale(.05)}8%{opacity:1}45%{opacity:1;transform:scale(1)}80%,100%{opacity:0;transform:scale(1.08) translateY(6px)}}
@keyframes abxNome2{from{opacity:0;transform:scale(.86)}}
#mt-saz-ov{z-index:99000;cursor:pointer}
#mt-saz-ov .saz-fechar{position:absolute;right:16px;top:calc(14px + env(safe-area-inset-top,0px));min-height:44px;padding:8px 18px;border-radius:999px;border:1px solid rgba(255,255,255,.4);background:rgba(4,12,24,.4);color:#fff;font:600 14px Archivo,system-ui,sans-serif;cursor:pointer}
#mt-saz-ov.ab-estatico *{animation:none!important}#mt-saz-ov.ab-estatico .abx-p{stroke-dashoffset:0}
#mt-saz-ov.ab-estatico .szt-fogo svg{opacity:1}
/* aviso de temporada no Início */
.tt-aviso{position:relative;order:11!important;padding:14px 16px;border:1px solid color-mix(in srgb,var(--primary) 35%,transparent)}
.tt-aviso .tt-tit{font-weight:800;font-size:16px;margin-right:28px}
.tt-aviso p{margin:6px 0 10px;font-size:13px;line-height:1.45;color:var(--text-dim)}
.tt-aviso .tt-bts{display:flex;gap:8px;flex-wrap:wrap}
.tt-aviso .tt-bts .btn{flex:1 1 140px;min-height:40px;padding:8px 12px;font-size:13px}
.tt-aviso .tt-x{position:absolute;right:8px;top:8px;width:36px;height:36px;border:0;background:transparent;color:var(--text-mute);font-size:16px;cursor:pointer}
@media (prefers-reduced-motion:reduce){#mt-saz-ov *{animation:none!important}#mt-saz-ov .abx-p{stroke-dashoffset:0}#mt-saz-ov .szt-fogo svg{opacity:1}}
`; document.head.appendChild(s); })();
try{ if(!MT_LOCAL_PESSOAL_PREFIXOS.includes('mt_saz_')) MT_LOCAL_PESSOAL_PREFIXOS.push('mt_saz_'); }catch(e){}
Object.assign(window, { mtSazAberturaDecide, mtGestoRecente, mtSazonalAtual, mtSazonalMostra, mtSazonalVirada, mtTemaTempConfere, mtTemaAvisoAtual, mtTemaAvisoResponde, MT_SAZ_MSG });
