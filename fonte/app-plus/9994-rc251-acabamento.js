// =====================================================================
// 9994. RC 25.1 — revisão corretiva: temas, abertura, aniversário, semana, Desafios e acabamento
// ---------------------------------------------------------------------
// 1) TEMA "MetaTreino" (esmeralda) RETIRADO: quase igual ao Natal (fundo verde-escuro + dourado). Quem estava nele
//    (no aparelho ou na conta) vai para o Zepp, que era o padrão antes da RC 25. Nada fica apontando para ele.
// 2) TEMA CERTO, SEMPRE PELA CONTA (mtTemaResolve): depois que a conta responde, calcula o tema que deve valer
//    (temporada só se a regra da temporada da CONTA mandar; senão a escolha da pessoa; senão o padrão) e aplica.
//    Guarda em mt_tema_conf o que a conta confirmou (o index.html só abre direto no Natal com essa confirmação).
// 3) ABERTURA NEUTRA: a montanha com a bandeira M em cores neutras (escura ou clara, conforme o tema do aparelho),
//    sem cor de tema nem de temporada. A cena de Natal/Ano Novo só entra DEPOIS do passo 2, e só se o tema final for
//    o da temporada (mtSazAberturaDecide, parte 990). Sem conta (tela de entrar), fica neutra.
// =====================================================================

// ---------- 1. tema MetaTreino retirado ----------
const MT_TEMA_SAIU = { esmeralda:'zepp' };
function mtTemaMigra(){
  let mudou = false;
  try{
    ['metatreino_theme', 'metatreino_tema_fora_natal', 'mt_tema_conf'].forEach(k=>{ const v = localStorage.getItem(k); if(v && MT_TEMA_SAIU[v]) localStorage.setItem(k, MT_TEMA_SAIU[v]); });
    const P = state && state.prefs;
    if(P) ['tema', 'temaForaNatal', 'temaPremium'].forEach(k=>{ if(P[k] && MT_TEMA_SAIU[P[k]]){ P[k] = MT_TEMA_SAIU[P[k]]; mudou = true; } });
    if(document.documentElement.getAttribute('data-theme') === 'esmeralda') applyTheme('zepp');
  }catch(e){}
  if(mudou && state && state.user) try{ saveData(); }catch(e){}
  return mudou;
}
try{ delete THEMES.esmeralda; [typeof TEMAS_GRATIS !== 'undefined' && TEMAS_GRATIS, typeof TEMAS_NOTURNOS !== 'undefined' && TEMAS_NOTURNOS, typeof TEMA_ORDEM_CAD !== 'undefined' && TEMA_ORDEM_CAD].forEach(L=>{ if(Array.isArray(L)){ const i = L.indexOf('esmeralda'); if(i >= 0) L.splice(i, 1); } }); }catch(e){}
mtTemaMigra();

// ---------- 2. tema resolvido com a conta ----------
// RC 26: a escolha feita NESTE aparelho também tem data (mt_tema_escolha). Se for mais nova que a da conta (a nuvem
// ainda não recebeu — app fechado logo depois de escolher, ou sem internet), vale a do aparelho e ela sobe para a conta.
function _mtEscolhaLocal(){ try{ const e = JSON.parse(localStorage.getItem('mt_tema_escolha') || 'null'); const u = typeof uidDados === 'function' ? uidDados() : null; return e && e.t && THEMES[e.t] && (!u || !e.uid || e.uid === u) ? e : null; }catch(e){ return null; } }
if(typeof window.setTheme === 'function'){
  const _stRC26 = window.setTheme;
  window.setTheme = function(t){
    try{
      const gesto = (typeof mtGestoRecente === 'function' && mtGestoRecente()) || (navigator.userActivation && navigator.userActivation.isActive);
      if(gesto && THEMES[normalizaTema(t)]){ const em = Date.now(); localStorage.setItem('mt_tema_escolha', JSON.stringify({ t:normalizaTema(t), em, uid:(typeof uidDados === 'function' ? uidDados() : null) })); if(state && state.prefs) state.prefs.temaEm = em; }
    }catch(e){}
    return _stRC26.apply(this, arguments);
  };
}
function mtTemaEsperado(){
  try{
    const se = temporadaAtual(), cfg = _ttCfg();
    // a regra da temporada (parte 990), lida da CONTA: entra sozinha no dia previsto, a não ser que a pessoa recuse
    if(se && cfg && !cfg.recusa && _ttAutoAgora(se) && !(se === 'anonovo' && cfg.semAno) && (cfg.ativo || !cfg.aplicado[se])) return se;
    let t = mtTemaManual();
    const L = _mtEscolhaLocal();
    if(L && (+L.em || 0) > (+((state.prefs || {}).temaEm) || 0) && L.t !== t){ t = L.t; try{ state.prefs.tema = L.t; state.prefs.temaEm = L.em; saveData(); }catch(e){} }
    if(t && MT_TEMA_SAIU[t]) t = MT_TEMA_SAIU[t];
    if(t && temaSazonal(t) && !temaVisivel(t)) t = temaForaNatal();
    if(t && typeof temaLiberado === 'function' && !temaLiberado(t)) t = temaGratisDe(t);
    if(t && THEMES[t]) return t;
    const p = temaPadraoApp();
    if(temaSazonal(p) && cfg && cfg.recusa){ const f = temaForaNatal(); return THEMES[f] && !temaSazonal(f) ? f : 'zepp'; }
    return THEMES[p] ? p : 'zepp';
  }catch(e){ return null; }
}
let _mtTemaResolvido = false;
function mtTemaResolve(){
  try{
    if(!state || !state.user) return null;
    mtTemaMigra();
    const alvo = mtTemaEsperado(); if(!alvo) return null;
    if(document.documentElement.getAttribute('data-theme') !== alvo) applyTheme(alvo);
    try{ localStorage.setItem('mt_tema_conf', alvo); }catch(e){}
    _mtTemaResolvido = true;
    window.__mtSazAbertura = (typeof mtSazAberturaDecide === 'function') ? mtSazAberturaDecide() : '';
    return alvo;
  }catch(e){ console.log('tema (conta):', e); return null; }
}
mtGancho('bootAfterAuth', { depois(){ mtTemaResolve(); } });
// o login pode terminar antes de esta parte carregar (os ganchos de bootAfterAuth não rodam): confere agora e logo depois
try{ if(window.__mtOk && state && state.user) mtTemaResolve(); }catch(e){}
setTimeout(()=>{ try{ if(!_mtTemaResolvido && state && state.user) mtTemaResolve(); }catch(e){} }, 1200);
// sair da conta: a confirmação era desta conta
mtGancho('doLogout', { antes(){ try{ localStorage.removeItem('mt_tema_conf'); localStorage.removeItem('mt_tema_escolha'); }catch(e){} } });

// ---------- 3. abertura neutra ----------
(function(){
  try{
    const ab = document.getElementById('mt-abertura'); if(!ab) return;
    ab.classList.add(document.documentElement.classList.contains('tema-claro') ? 'ab-neutra-clara' : 'ab-neutra');
  }catch(e){}
})();

(function(){ if(document.getElementById('rc251-css')) return; const s = document.createElement('style'); s.id = 'rc251-css';
s.textContent = `
/* abertura neutra: as mesmas formas, sem cor de tema */
#mt-abertura{transition:opacity .6s ease,background-color .5s ease}
#mt-abertura.ab-neutra{--bg:#0e1116;--text:#eceef2;--text-strong:#fff;--text-dim:#9aa0aa;--primary:#eceef2;--primary-2:#fff;background:#0e1116}
#mt-abertura.ab-neutra-clara{--bg:#f4f5f8;--text:#1a1d23;--text-strong:#0b0d10;--text-dim:#5b616b;--primary:#1a1d23;--primary-2:#000;background:#f4f5f8}
`; document.head.appendChild(s); })();

// ---------- 4. aniversário ----------
// Cartão mais sóbrio, nas cores do tema: vela fina com chama, três brilhos e a mensagem (mesmas frases da parte 97).
// A apresentação animada acontece UMA vez no dia do aniversário (na conta: state.prefs.bday = {ano, visto, fechado});
// depois o cartão fica parado e pode ser fechado no ✕ (some até o fim do dia). No desenho do Início, os balões
// viraram brilhos em volta do cume (RC 26).
// RC 26: no lugar da bandeirinha (parecia festa junina e uma ponta ficava solta no ar), brilhos discretos em volta
// do cume e da bandeira — a comemoração fica no ponto mais alto do desenho, sem objeto pendurado.
try{ if(typeof CENA === 'object') CENA.baloes = `<g class="c-acf bd-cume" style="opacity:.9"><path d="M321 5.4L322.01 7.99L324.6 9L322.01 10.01L321 12.6L319.99 10.01L317.4 9L319.99 7.99Z"/><path d="M361 22.2L361.78 24.22L363.8 25L361.78 25.78L361 27.8L360.22 25.78L358.2 25L360.22 24.22Z"/><path d="M309 22.8L309.62 24.38L311.2 25L309.62 25.62L309 27.2L308.38 25.62L306.8 25L308.38 24.38Z"/><path d="M368 5L368.56 6.44L370 7L368.56 7.56L368 9L367.44 7.56L366 7L367.44 6.44Z"/><path d="M344 31.4L344.45 32.55L345.6 33L344.45 33.45L344 34.6L343.55 33.45L342.4 33L343.55 32.55Z"/></g>`; }catch(e){}
const BDAY3_ARTE = `<svg viewBox="0 0 48 48" class="bd3-arte" aria-hidden="true" fill="none" stroke-linecap="round" stroke-linejoin="round">
  <circle cx="24" cy="24" r="22" class="bd3-anel"/>
  <rect x="20.5" y="21" width="7" height="16" rx="1.6" class="bd3-vela"/>
  <path d="M20.5 26.5l7-2.6M20.5 32l7-2.6" class="bd3-faixa"/>
  <path d="M24 21v-3" class="bd3-pavio"/>
  <path d="M24 17.6c-2-1.6-2-3.8 0-6.4 2 2.6 2 4.8 0 6.4z" class="bd3-chama"/>
  <path d="M12 14l.9 2 2 .9-2 .9-.9 2-.9-2-2-.9 2-.9z" class="bd3-b b1"/><path d="M36.5 11l.7 1.5 1.5.7-1.5.7-.7 1.5-.7-1.5-1.5-.7 1.5-.7z" class="bd3-b b2"/><path d="M37 31l.6 1.3 1.3.6-1.3.6-.6 1.3-.6-1.3-1.3-.6 1.3-.6z" class="bd3-b b3"/>
</svg>`;
function _bdCfg(){ const a = new Date().getFullYear(); const c = (state.prefs && state.prefs.bday) || {}; return c.ano === a ? c : { ano:a }; }
function _bdSalva(c){ try{ state.prefs = state.prefs || {}; state.prefs.bday = c; saveData(); }catch(e){} }
function mtAniversarioFechar(){ const c = _bdCfg(); c.fechado = true; c.visto = true; _bdSalva(c); const k = $('card-birthday'); if(k) k.classList.add('bd3-fechado'); }
window.mtAniversarioDesenha = function(){
  try{
    const card = $('card-birthday'); if(!card) return;
    if(card.classList.contains('hidden')){ card.classList.remove('bd3-fechado'); return; }
    const c = _bdCfg();
    if(c.fechado){ card.classList.add('bd3-fechado'); return; }
    card.classList.remove('bd3-fechado');
    const prof = state.user && state.user.profile;
    const nome = String((prof && prof.nickname) || (state.user && state.user.name) || '').trim().split(/\s+/)[0] || 'atleta';
    const total = mtHist().length, i = new Date().getFullYear() % 5;
    const n = `${total} ${total === 1 ? 'treino registrado' : 'treinos registrados'}`;
    const msg = total > 0 ? BDAY2_COM[i](n) : BDAY2_SEM[i]();
    const txt = msg.charAt(0).toUpperCase() + msg.slice(1), chave = nome + '|' + txt;
    if(card.dataset.bd3 === chave && $('bday-title')){ const m = $('bday-msg'); if(m && m.textContent !== txt) m.textContent = txt; return; }
    const anima = !c.visto;
    card.dataset.bd3 = chave; card.className = 'card bd3-card' + (anima ? ' bd3-anim' : ''); card.removeAttribute('style'); delete card.dataset.bd2;
    card.innerHTML = `${BDAY3_ARTE}<div class="bd3-tx"><small>Hoje é o seu dia</small><b>Feliz aniversário, <span>${mtEsc(nome)}</span></b><span id="bday-title" hidden></span><p id="bday-msg">${mtEsc(txt)}</p></div>
      <button type="button" class="bd3-x" aria-label="Fechar o cartão de aniversário" onclick="event.stopPropagation();mtAniversarioFechar()">✕</button>`;
    if(anima){ c.visto = true; _bdSalva(c); }
  }catch(e){ console.log('aniversário (RC 25.1):', e); }
};
(function(){ if(document.getElementById('rc251-bday-css')) return; const s = document.createElement('style'); s.id = 'rc251-bday-css';
s.textContent = `
#card-birthday.bd3-card{position:relative;display:flex;align-items:center;gap:14px;padding:16px 44px 16px 16px;border-radius:20px;overflow:hidden;
  background:radial-gradient(120% 140% at 100% 0%,var(--tint-primary,rgba(255,255,255,.06)) 0%,transparent 60%),var(--surface);border:1px solid var(--line-primary,var(--border));box-shadow:none}
#card-birthday.bd3-fechado{display:none!important}
.bd3-arte{flex:0 0 52px;width:52px;height:52px}
.bd3-anel{stroke:var(--line-primary,var(--border));stroke-width:1.2}
.bd3-vela{fill:var(--surface-2,var(--surface));stroke:var(--primary);stroke-width:1.4}
.bd3-faixa{stroke:var(--primary);stroke-width:1.1;opacity:.55}
.bd3-pavio{stroke:var(--text-dim);stroke-width:1.2}
.bd3-chama{fill:var(--primary-2,var(--primary));stroke:none;transform-box:fill-box;transform-origin:50% 100%}
.bd3-b{fill:var(--primary);stroke:none;opacity:.7;transform-box:fill-box;transform-origin:center}
.bd3-tx{flex:1;min-width:0;display:flex;flex-direction:column;gap:3px}
.bd3-tx small{font-size:11.5px;font-weight:800;letter-spacing:.08em;text-transform:uppercase;color:var(--text-mute)}
.bd3-tx b{font:800 19px/1.2 Outfit,system-ui,sans-serif;color:var(--text-strong);letter-spacing:-.01em}
.bd3-tx b span{color:var(--primary)}
.bd3-tx p{margin:2px 0 0;font-size:13.5px;line-height:1.45;color:var(--text-dim)}
.bd3-x{position:absolute;top:8px;right:8px;width:36px;height:36px;border:0;border-radius:50%;background:transparent;color:var(--text-mute);font-size:14px;cursor:pointer}
/* a apresentação (uma vez no dia): entra, a chama acende e os brilhos piscam duas vezes — ~1,6 s */
.bd3-anim{animation:bd3Entra .5s ease-out both}
.bd3-anim .bd3-chama{animation:bd3Chama 1.2s .35s ease-out both}
.bd3-anim .bd3-b{animation:bd3Brilho .7s ease-in-out 2 both} .bd3-anim .b2{animation-delay:.2s} .bd3-anim .b3{animation-delay:.4s}
.bd3-anim .bd3-tx b span{animation:bd3Nome .8s .3s ease-out both}
@keyframes bd3Entra{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}
@keyframes bd3Chama{0%{opacity:0;transform:scale(.4)}60%{opacity:1;transform:scale(1.12)}100%{opacity:1;transform:scale(1)}}
@keyframes bd3Brilho{0%,100%{opacity:.25;transform:scale(.7)}50%{opacity:1;transform:scale(1.15)}}
@keyframes bd3Nome{from{opacity:.2}to{opacity:1}}
@media (prefers-reduced-motion:reduce){.bd3-anim,.bd3-anim *{animation:none!important}}
.bd-cume path{transform-box:fill-box;transform-origin:center;animation:bd3Brilho 1.4s ease-in-out 2 both}
.bd-cume path:nth-child(2){animation-delay:.25s}.bd-cume path:nth-child(3){animation-delay:.5s}.bd-cume path:nth-child(4){animation-delay:.75s}.bd-cume path:nth-child(5){animation-delay:1s}
@media (prefers-reduced-motion:reduce){.bd-cume path{animation:none!important}}
`; document.head.appendChild(s); })();

// ---------- 5. aba Desafios: o número só conta o que está de fato pendente ----------
// Auditoria (RC 25.1). O número da aba = conquistas novas (state.conqPend, da conta) + resumos de desafio mensal
// encerrado não vistos (state.desafiosEncerrados[].visto, da conta) + "desafio do mês novo" (mtEventoNovo).
// Problemas achados: (a) o "desafio novo" era marcado como visto só NO APARELHO (localStorage mt_chal_visto, que
// ainda é apagado ao sair da conta) → voltava em outro aparelho e depois de sair/entrar; (b) a bolinha antiga
// (#tab-dot-chal) ainda era ligada pelo cartão do Início (parte 01) — dois indicadores calculados por regras
// diferentes; (c) conquistas que saíram do app (RC 22) ou sem conquista correspondente podiam ficar na fila sem
// aparecer em lugar nenhum; (d) os itens pendentes não apareciam na própria aba (só dentro de "Conquistas").
// Correções: visto do desafio na CONTA (state.prefs.chalVistos, com o do aparelho como reserva); entrar na aba
// marca o desafio atual como visto; bolinha antiga desligada; fila limpa só do que não existe mais (nada que
// possa ser mostrado é apagado); faixa "Novidades" no topo da aba com cada item pendente (tocar abre e marca).
const CHAL_VISTOS_MAX = 24;
function _chalVistos(){ const v = state && state.prefs && state.prefs.chalVistos; return Array.isArray(v) ? v : []; }
window.mtEventoNovo = function(){
  try{
    const e = eventoPrincipal(); if(!e) return null;
    if(_chalVistos().includes(e.key)) return null;
    if(mtLS('mt_chal_visto') === e.key){ mtChalMarcaVisto(e.key, false); return null; }   // visto antes desta versão (só no aparelho)
    return e;
  }catch(err){ return null; }
};
function mtChalMarcaVisto(key, salvar){
  try{
    if(!key || !state) return false;
    const v = _chalVistos(); if(v.includes(key)) return false;
    state.prefs = state.prefs || {}; state.prefs.chalVistos = v.concat(key).slice(-CHAL_VISTOS_MAX);
    try{ mtLS('mt_chal_visto', key); }catch(e){}
    if(salvar !== false && state.user) saveData();
    return true;
  }catch(e){ return false; }
}
function mtConqPendLimpa(){
  try{
    if(!state || !Array.isArray(state.conqPend)) return 0;
    const sairam = (typeof MT_CONQ_SAIRAM !== 'undefined' && MT_CONQ_SAIRAM) ? MT_CONQ_SAIRAM : [];
    const saiu = id=>(Array.isArray(sairam) ? sairam.includes(id) : !!sairam[id]);
    const antes = state.conqPend.length;
    state.conqPend = state.conqPend.filter(p=>p && p.k && !(p.tid && (!TROPHIES.some(t=>t.id === p.tid) || saiu(p.tid))) && !(p.kind === 'trofeu' && !p.tid));
    return antes - state.conqPend.length;
  }catch(e){ return 0; }
}
function mtDesafiosNovidades(){
  try{
    const root = $('chal-root'); if(!root) return;
    let box = $('chal-novidades');
    const P = cqPendentes(), itens = P.itens.slice().reverse(), meses = P.meses;
    if(!itens.length && !meses.length){ if(box) box.remove(); return; }
    if(!box){ box = document.createElement('section'); box.id = 'chal-novidades'; box.className = 'card chal-nov'; root.prepend(box); }
    const n = itens.length + meses.length;
    const nome = p=>{ const t = p.tid ? TROPHIES.find(x=>x.id === p.tid) : null; return (t && t.name) || p.nome || 'Conquista'; };
    const tipo = p=>({ trofeu:'Conquista', secreto:'Segredo revelado', medalha:'Medalha do mês', marco:'Marco', evento:'Desafio concluído' }[p.kind] || 'Novidade');
    box.innerHTML = `<div class="chal-nov-t"><b>Novidades</b><span>${n}</span></div>
      ${meses.map(d=>`<button type="button" class="chal-nov-l" onclick="openTrophies()"><span class="chal-nov-k">Desafio do mês encerrado</span><span class="chal-nov-n">${mtEsc((d.tema && d.tema.nome) || 'Resumo do mês')}</span><i aria-hidden="true">›</i></button>`).join('')}
      ${itens.slice(0, 5).map(p=>`<button type="button" class="chal-nov-l" onclick="cqVerNova('${mtEsc(p.k).replace(/'/g, "\\'")}')"><span class="chal-nov-k">${tipo(p)}</span><span class="chal-nov-n">${mtEsc(nome(p))}</span><i aria-hidden="true">›</i></button>`).join('')}
      ${itens.length > 5 ? `<button type="button" class="chal-nov-l mais" onclick="openTrophies()"><span class="chal-nov-n">Ver todas as ${itens.length} conquistas novas</span><i aria-hidden="true">›</i></button>` : ''}`;
  }catch(e){ console.log('desafios (novidades):', e); }
}
function mtDesafiosEntrou(){
  try{ const e = eventoPrincipal(); if(e) mtChalMarcaVisto(e.key); }catch(e){}
  try{ if(mtConqPendLimpa()) saveData(); }catch(e){}
  try{ mtDesafiosNovidades(); cqIndicadores(); }catch(e){}
}
mtGancho('goTab', { depois(t){ if(t === 'challenges') setTimeout(mtDesafiosEntrou, 0); } });
mtGancho('renderChallenges', { depois(){ try{ if(document.getElementById('scr-challenges') && document.getElementById('scr-challenges').classList.contains('active')) mtDesafiosEntrou(); else mtDesafiosNovidades(); }catch(e){} } });
mtGancho('bootAfterAuth', { depois(){ try{ if(mtConqPendLimpa()) saveData(); cqIndicadores(); }catch(e){} } });
mtGancho('cqMarcaVista', { depois(){ try{ mtDesafiosNovidades(); }catch(e){} } });
(function(){ if(document.getElementById('rc251-chal-css')) return; const s = document.createElement('style'); s.id = 'rc251-chal-css';
s.textContent = `#tab-dot-chal{display:none!important}
.chal-nov{padding:12px 12px 6px;border:1px solid var(--line-primary,var(--border));margin-bottom:14px}
.chal-nov-t{display:flex;align-items:center;gap:8px;margin:0 4px 6px}
.chal-nov-t b{font-size:15px;color:var(--text-strong)}
.chal-nov-t span{min-width:22px;height:22px;padding:0 7px;border-radius:999px;display:inline-grid;place-items:center;background:var(--danger,#e5484d);color:#fff;font-size:12px;font-weight:800}
.chal-nov-l{display:grid;grid-template-columns:1fr auto;grid-template-areas:"k v" "n v";align-items:center;width:100%;min-height:48px;padding:8px 6px;border:0;border-top:1px solid var(--border);background:transparent;color:var(--text);font:inherit;text-align:left;cursor:pointer}
.chal-nov-l:first-of-type{border-top:0}
.chal-nov-k{grid-area:k;font-size:11.5px;font-weight:800;letter-spacing:.05em;text-transform:uppercase;color:var(--primary)}
.chal-nov-n{grid-area:n;font-size:14.5px;font-weight:700;color:var(--text-strong)}
.chal-nov-l.mais .chal-nov-n{grid-row:1 / span 2;color:var(--primary)}
.chal-nov-l i{grid-area:v;font-style:normal;color:var(--text-mute);font-size:18px}`;
document.head.appendChild(s); })();

// ---------- 6. acabamento visual (revisão geral) ----------
// • Números: a fonte de código (JetBrains Mono) nos valores dos cartões destoava do resto do app (Outfit) e
//   fazia "26 h 00 min" quebrar linha; agora a mesma fonte do app, com algarismos de largura fixa (alinham igual).
// • Evolução (Progresso): as 6 opções de gráfico ocupavam 4 linhas; agora uma linha que rola para o lado.
// • Desafios: o subtítulo "Missões" no mesmo estilo dos outros títulos de seção.
// • Fim das telas: (RC33) a reserva de 56px para o botão do assistente foi REMOVIDA —
//   ela somava com o padding do body e criava um vazio enorme no fim da rolagem
//   (relato do Marcelo; ele aceita o botão flutuante sobre o cartão).
(function(){ if(document.getElementById('rc251-vis-css')) return; const s = document.createElement('style'); s.id = 'rc251-vis-css';
s.textContent = `
.mono,.chip.mono,.stat-val,.stat-mini-val,.rec-val,.qs-v,.ev-mv,.ex-meta{font-family:Outfit,system-ui,-apple-system,sans-serif!important;font-variant-numeric:tabular-nums;letter-spacing:0}
.stat-val{font-weight:800}
#perf-resumo .stat-val,#perf-resumo .stat-mini-val{white-space:nowrap;font-size:clamp(14px,4.2vw,22px)}
#perf-evo .evo-chips{flex-wrap:nowrap!important;overflow-x:auto;scrollbar-width:none;-webkit-overflow-scrolling:touch;padding-bottom:2px;mask-image:linear-gradient(90deg,#000 88%,transparent);-webkit-mask-image:linear-gradient(90deg,#000 88%,transparent)}
#perf-evo .evo-chips::-webkit-scrollbar{display:none}
#perf-evo .evo-chips .nxchip{flex:0 0 auto;white-space:nowrap}
#scr-challenges .chal-sub{font-size:12px;font-weight:800;letter-spacing:.06em;text-transform:uppercase;color:var(--text-mute);margin:14px 2px 8px}
`; document.head.appendChild(s); })();

Object.assign(window, { mtTemaMigra, mtChalMarcaVisto, mtConqPendLimpa, mtDesafiosNovidades, mtAniversarioFechar, mtTemaEsperado, mtTemaResolve, MT_TEMA_SAIU });
