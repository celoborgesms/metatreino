// ============================================================================================
// RC 27 (complemento) — Aniversário redesenhado
// --------------------------------------------------------------------------------------------
// Sai: qualquer bandeirinha, balão ou brilho pendurado no desenho do topo (CENA.baloes fica vazio: no dia do
// aniversário o topo mostra a paisagem normal do horário, com a bandeira do M de sempre).
// Entra: um destaque próprio logo acima do cartão — fundo atmosférico (luz suave, brilho discreto e pequenos
// pontos de luz), um bolo desenhado em traço fino com uma vela, o símbolo do MetaTreino discreto no bolo,
// o nome do aluno e a mensagem pedida. A animação é curta e acontece UMA vez no dia (a mesma regra da conta:
// state.prefs.bday = {ano, visto, fechado}); nas outras visitas o destaque aparece parado.
// O cartão continua abaixo (mensagem com os treinos do ano e o ✕, que fecha os dois até o fim do dia).
// Cores só do tema (funciona nos temas claros e escuros). A Metamorfose normal não é tocada.
// ============================================================================================
try{ if(typeof CENA === 'object') CENA.baloes = ''; }catch(e){}
const BD4_MSG = 'Que seu novo ciclo seja cheio de saúde, conquistas e evolução. Continue construindo sua melhor versão, um dia de cada vez.';
// bolo em traço contínuo (prato, dois andares, cobertura ondulada), vela com chama e o "M" do MetaTreino na frente
const BD4_ARTE = `<svg class="bd4-arte" viewBox="0 0 120 100" aria-hidden="true" fill="none" stroke-linecap="round" stroke-linejoin="round">
  <ellipse class="bd4-luz" cx="60" cy="34" rx="20" ry="20"/>
  <path class="bd4-tr" pathLength="1" d="M18 90h84"/>
  <path class="bd4-tr" pathLength="1" d="M28 89V66q0-4 4-4h56q4 0 4 4v23"/>
  <path class="bd4-tr bd4-fino" pathLength="1" d="M28 71q5 4 10 0t10 0 10 0 10 0 10 0 10 0 4 0"/>
  <path class="bd4-tr" pathLength="1" d="M38 62V50q0-3 3-3h38q3 0 3 3v12"/>
  <path class="bd4-tr bd4-fino" pathLength="1" d="M38 53q5.5 3.5 11 0t11 0 11 0 11 0"/>
  <path class="bd4-m" d="M52.4 84v-8.4l7.6 6 7.6-6V84"/>
  <rect class="bd4-vela" x="57.6" y="31" width="4.8" height="16" rx="1.4"/>
  <path class="bd4-pavio" d="M60 31v-3"/>
  <path class="bd4-chama" d="M60 27.4c-2.6-2.1-2.6-5 0-8.4 2.6 3.4 2.6 6.3 0 8.4z"/>
</svg>`;
// pontos de luz (posição em %, tamanho em px, atraso do brilho)
const BD4_PONTOS = [[8,22,3,0],[18,70,2,.5],[30,14,2.4,.9],[72,12,2,.3],[84,30,3,.7],[92,66,2.2,.2],[64,78,1.8,1.1],[40,84,2,.6],[12,46,1.6,1.3],[88,48,1.6,1]];
function _bd4Nome(){
  const prof = state.user && state.user.profile;
  return String((prof && prof.nickname) || (state.user && state.user.name) || '').trim().split(/\s+/)[0] || 'atleta';
}
function _bd4Hero(card, anima){
  // o destaque fica DENTRO do cartão, no topo (o Início reorganiza os blocos movendo o cartão inteiro)
  let h = card.querySelector(':scope > .bd4-hero');
  const nome = _bd4Nome(), chave = nome + '|' + (anima ? 1 : 0);
  if(h && h.dataset.k === chave && card.firstElementChild === h) return h;
  if(!h){ h = document.createElement('div'); h.id = 'bd4-hero'; }
  h.dataset.k = chave;
  h.className = 'bd4-hero' + (anima ? ' bd4-anim' : '');
  h.innerHTML = `<div class="bd4-ceu" aria-hidden="true">${BD4_PONTOS.map(([x,y,s,d])=>`<i style="left:${x}%;top:${y}%;width:${s}px;height:${s}px;--d:${d}s"></i>`).join('')}</div>
    ${BD4_ARTE}
    <div class="bd4-tx">
      <small class="bd4-eyebrow">Feliz aniversário</small>
      <h2 class="bd4-nome">${mtEsc(nome)}</h2>
      <b class="bd4-dia">Hoje o dia é seu!</b>
      <p class="bd4-msg">${BD4_MSG}</p>
    </div>`;
  card.insertBefore(h, card.firstChild);
  return h;
}
function _bd4Some(){ const h = $('bd4-hero'); if(h) h.remove(); const c = $('card-birthday'); if(c) c.classList.remove('bd4-card'); }
const _bdDesenhaRC251 = window.mtAniversarioDesenha;
window.mtAniversarioDesenha = function(){
  // o desenho anterior decide visibilidade, "visto" e "fechado"; a animação vale para a 1ª vez do dia
  const card = $('card-birthday');
  const antes = (()=>{ try{ return _bdCfg(); }catch(e){ return {}; } })();
  const primeira = !!card && !card.classList.contains('hidden') && !antes.fechado && !antes.visto;
  const r = _bdDesenhaRC251.apply(this, arguments);
  try{
    if(!card || card.classList.contains('hidden') || card.classList.contains('bd3-fechado')){ _bd4Some(); return r; }
    // cartão abaixo: sem a vela (o bolo está no destaque) e sem repetir "Hoje é o seu dia"
    card.classList.add('bd4-card');
    const arte = card.querySelector(':scope > .bd3-arte'); if(arte) arte.remove();
    const sm = card.querySelector('.bd3-tx small'); if(sm && sm.textContent !== 'Sua jornada até aqui') sm.textContent = 'Sua jornada até aqui';
    // a animação vale só para a 1ª apresentação do dia; renders seguidos durante ela (o Início redesenha ao
    // carregar) não a reiniciam, e depois dela o destaque fica parado
    if(primeira) window.__bd4AnimAte = Date.now() + 3600;
    const anima = Date.now() < (window.__bd4AnimAte || 0);
    _bd4Hero(card, anima);
  }catch(e){ console.log('aniversário (RC 27):', e); }
  return r;
};
const _bdFecharRC251 = window.mtAniversarioFechar;
window.mtAniversarioFechar = function(){ const r = _bdFecharRC251.apply(this, arguments); _bd4Some(); return r; };
(function(){ if(document.getElementById('rc27-bday-css')) return; const s = document.createElement('style'); s.id = 'rc27-bday-css';
s.textContent = `
#card-birthday.bd4-card{display:block;padding:0;overflow:hidden;isolation:isolate}
#bd4-hero{position:relative;overflow:hidden;isolation:isolate;padding:20px 44px 18px 134px;min-height:136px;
  display:flex;align-items:center;border-bottom:1px solid var(--line-primary,var(--border));
  background:
    radial-gradient(70% 95% at 18% 50%,rgba(var(--primary-rgb,255,106,43),.22),transparent 70%),
    radial-gradient(60% 80% at 100% 0%,rgba(var(--primary-rgb,255,106,43),.09),transparent 70%)}
#bd4-hero .bd4-ceu{position:absolute;inset:0;z-index:-1;pointer-events:none}
#bd4-hero .bd4-ceu i{position:absolute;border-radius:50%;background:var(--primary-2,var(--primary));opacity:.38;
  box-shadow:0 0 6px 1px rgba(var(--primary-rgb,255,106,43),.45)}
#bd4-hero .bd4-arte{position:absolute;left:10px;top:50%;width:118px;height:98px;transform:translateY(-50%)}
#bd4-hero .bd4-luz{fill:rgba(var(--primary-rgb,255,106,43),.16);stroke:none;filter:blur(6px)}
#bd4-hero .bd4-tr{stroke:var(--primary);stroke-width:2;stroke-dasharray:1;stroke-dashoffset:0}
#bd4-hero .bd4-fino{stroke-width:1.3;opacity:.7}
#bd4-hero .bd4-m{stroke:var(--text-mute);stroke-width:1.4;opacity:.7}
#bd4-hero .bd4-vela{fill:var(--surface-2,var(--surface));stroke:var(--primary);stroke-width:1.4}
#bd4-hero .bd4-pavio{stroke:var(--text-dim);stroke-width:1.2}
#bd4-hero .bd4-chama{fill:var(--primary-2,var(--primary));stroke:none;transform-box:fill-box;transform-origin:50% 100%;
  filter:drop-shadow(0 0 3px rgba(var(--primary-rgb,255,106,43),.7))}
#bd4-hero .bd4-tx{display:flex;flex-direction:column;gap:2px;min-width:0}
#bd4-hero .bd4-eyebrow{font-size:11px;font-weight:800;letter-spacing:.1em;text-transform:uppercase;color:var(--text-mute)}
#bd4-hero .bd4-nome{margin:0;font:800 24px/1.1 Outfit,system-ui,sans-serif;letter-spacing:-.01em;color:var(--primary);overflow-wrap:anywhere}
#bd4-hero .bd4-dia{font:700 15.5px/1.3 Outfit,system-ui,sans-serif;color:var(--text-strong,var(--text))}
#bd4-hero .bd4-msg{margin:4px 0 0;font-size:13px;line-height:1.5;color:var(--text-dim)}
@media (max-width:360px){#bd4-hero{padding-left:112px}#bd4-hero .bd4-arte{width:100px;height:84px;left:6px}}
/* 1ª vez no dia: o traço desenha o bolo, a vela acende, os pontos de luz piscam e o texto sobe (≈ 2,6 s) */
#bd4-hero.bd4-anim .bd4-tr{stroke-dashoffset:1;animation:bd4Traco 1.1s .2s ease-out forwards}
#bd4-hero.bd4-anim .bd4-fino{animation-delay:.6s}
#bd4-hero.bd4-anim .bd4-m{opacity:0;animation:bd4Aparece .5s 1.2s ease-out forwards}
#bd4-hero.bd4-anim .bd4-vela,#bd4-hero.bd4-anim .bd4-pavio{opacity:0;animation:bd4Aparece .35s 1.15s ease-out forwards}
#bd4-hero.bd4-anim .bd4-chama{opacity:0;animation:bd4Chama .9s 1.45s ease-out forwards}
#bd4-hero.bd4-anim .bd4-luz{opacity:0;animation:bd4Aparece .9s 1.5s ease-out forwards}
#bd4-hero.bd4-anim .bd4-ceu i{animation:bd4Ponto 1s calc(.9s + var(--d) * .8) ease-in-out 1}
#bd4-hero.bd4-anim .bd4-tx>*{opacity:0;animation:bd4Sobe .55s ease-out forwards}
#bd4-hero.bd4-anim .bd4-eyebrow{animation-delay:.35s}#bd4-hero.bd4-anim .bd4-nome{animation-delay:.5s}
#bd4-hero.bd4-anim .bd4-dia{animation-delay:.9s}#bd4-hero.bd4-anim .bd4-msg{animation-delay:1.25s}
@keyframes bd4Entra{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}
@keyframes bd4Traco{to{stroke-dashoffset:0}}
@keyframes bd4Aparece{to{opacity:1}}
@keyframes bd4Chama{0%{opacity:0;transform:scale(.3)}60%{opacity:1;transform:scale(1.15)}100%{opacity:1;transform:scale(1)}}
@keyframes bd4Ponto{0%,100%{opacity:.38;transform:scale(1)}50%{opacity:1;transform:scale(1.8)}}
@keyframes bd4Sobe{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}
@media (prefers-reduced-motion:reduce){#bd4-hero.bd4-anim,#bd4-hero.bd4-anim *{animation:none!important;opacity:1!important;stroke-dashoffset:0!important}}
/* cartão abaixo: o mesmo cartão, mais enxuto (sem a vela, que agora está no bolo) */
#card-birthday.bd4-card .bd3-tx{padding:12px 16px 14px}
#card-birthday.bd4-card .bd3-tx b{display:none}   /* o nome e o parabéns já estão no destaque */
#card-birthday.bd4-card .bd3-tx p{margin:3px 0 0;color:var(--text)}
#card-birthday.bd4-card .bd3-x{top:8px;right:8px;z-index:2}`;
document.head.appendChild(s); })();
// no dia do aniversário o desenho do topo é o do horário (sol, lua, clima) — a comemoração fica no destaque
const _cenaDataRC27 = window._cenaData;
if(typeof _cenaDataRC27 === 'function') window._cenaData = function(){ const r = _cenaDataRC27.apply(this, arguments); return r === 'aniversario' ? null : r; };
