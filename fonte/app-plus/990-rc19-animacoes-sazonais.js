// =====================================================================
// 990. RC 19 — Natal e Ano Novo DENTRO da abertura do MetaTreino
// ---------------------------------------------------------------------
// A abertura de sempre (parte 97: a montanha se desenha, a bandeira sobe, o M aparece) continua igual e com o
// mesmo tempo. Na temporada, a PRÓPRIA cena da abertura ganha camadas a mais, no mesmo desenho e nas cores do tema:
//  • Natal (tema cristão): estrela de Belém no céu, raio de luz descendo até o menino Jesus na manjedoura ao pé da
//    montanha e árvore de Natal com luzes delicadas. Sem Papai Noel, trenó ou personagens comerciais.
//  • Ano Novo: fogos no céu acima da montanha, brilho suave e o ano em destaque.
//  • Abaixo do "METATREINO", a mensagem do dia.
// Na temporada o desenho fica maior (céu acima da montanha) e a abertura segura até ~3,8 s no total para dar tempo
// de ler — só quando o app já estaria pronto antes disso; o limite de 9 s da parte 97 continua. Fora da temporada,
// nada muda.
// QUANDO (data local do aparelho):
//  • 1º a 24/12 → Natal, mensagem de preparação (nunca "Feliz Natal" antes do dia 25);
//  • 25/12      → "Feliz Natal!" + mensagem do nascimento de Jesus;
//  • 26 a 31/12 → Ano Novo, expectativa (nunca "Feliz Ano Novo" antes da virada), com o ano que vai começar;
//  • 1º a 5/1   → "Feliz Ano Novo!" com o ano que começou;   6/1 em diante → abertura normal.
// QUANTAS VEZES: sempre que a abertura aparece (o app aberto do zero), como a própria abertura.
// VIRADA com o app aberto: à meia-noite de 25/12 e de 1º/1, com o Início livre, a mesma cena passa uma vez com a
// mensagem nova (#mt-saz-ov, sem tocar na abertura).
// "Reduzir movimento": a abertura animada não aparece (parte 97); na temporada entra a mesma cena PARADA, ~2,5 s.
// Preferência: Perfil › "Animações de datas especiais" (ligado por padrão). Como a abertura roda antes do login, a
// escolha também fica no aparelho (localStorage mt_saz_off).
// =====================================================================
const MT_SAZ_MSG = {
  natalPreparo: { tit:'Tempo de Natal', msg:'Que a esperança e a união preparem nossos corações para o Natal.' },
  natal:        { tit:'Feliz Natal!',   msg:'Que o nascimento de Jesus renove a esperança, a fé e o amor em nossos corações.' },
  anoAntes:     { tit:'Um novo ciclo se aproxima', msg:'Que a renovação traga novos começos e novas conquistas.' },
  anoNovo:      { tit:'Feliz Ano Novo!', msg:'Que seja um ano de novas conquistas!' }
};
const MT_SAZ_SEGURA = 3800;     // tempo mínimo da abertura na temporada (a animação base leva 2,5 s)
function mtSazonalAtual(d){
  d = d || new Date();
  const m = d.getMonth(), dia = d.getDate(), a = d.getFullYear();
  if(m === 11 && dia <= 24) return { id:'natal', fase:'preparo', ano:a };
  if(m === 11 && dia === 25) return { id:'natal', fase:'dia', ano:a };
  if(m === 11) return { id:'anonovo', fase:'antes', ano:a + 1 };
  if(m === 0 && dia <= 5) return { id:'anonovo', fase:'dia', ano:a };
  return null;
}
const _mtSazFaseKey = o => o ? `${o.id}-${o.fase}-${o.ano}` : '';
function _mtSazLigado(){
  try{ if(localStorage.getItem('mt_saz_off') === '1') return false; }catch(e){}
  const p = (typeof state !== 'undefined' && state && state.prefs) || {}; return p.sazAnim !== false;
}
function _mtSazTextos(o){ return o.id === 'natal' ? (o.fase === 'dia' ? MT_SAZ_MSG.natal : MT_SAZ_MSG.natalPreparo) : (o.fase === 'dia' ? MT_SAZ_MSG.anoNovo : MT_SAZ_MSG.anoAntes); }

// ---------- camadas da temporada, no sistema de coordenadas da abertura (viewBox 150 0 240 108) ----------
const MT_SAZ_VIEWBOX = '150 -58 240 166';   // mesma montanha, com céu acima para a estrela/fogos
function _sazE8(cx, cy, R, r){ let p = ''; for(let i=0;i<16;i++){ const a = i*Math.PI/8 - Math.PI/2, rr = i%2 ? r : (i%4 ? R*0.6 : R); p += `${i?'L':'M'}${(cx+Math.cos(a)*rr).toFixed(2)} ${(cy+Math.sin(a)*rr).toFixed(2)}`; } return p + 'Z'; }
function _sazCeuPontos(seed){ let s = seed; const r = ()=>(s = s*16807 % 2147483647)/2147483647; let o = ''; for(let i=0;i<22;i++) o += `<circle cx="${(152 + r()*236).toFixed(1)}" cy="${(-56 + r()*70).toFixed(1)}" r="${(0.25 + r()*0.45).toFixed(2)}" style="animation-delay:${(r()*2).toFixed(2)}s"/>`; return o; }
function _sazCamadaNatal(){
  return `<g class="szt szt-natal">
    <defs><radialGradient id="sztLuz" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#fff2c9" stop-opacity=".9"/><stop offset="1" stop-color="#fff2c9" stop-opacity="0"/></radialGradient>
      <linearGradient id="sztRaio" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe7a8" stop-opacity=".55"/><stop offset="1" stop-color="#ffe7a8" stop-opacity="0"/></linearGradient></defs>
    <g class="szt-ceu">${_sazCeuPontos(11)}</g>
    <path class="szt-raio" d="M190.6 -26L193.4 -26L213 99H169Z" fill="url(#sztRaio)"/>
    <g class="szt-estrela"><circle class="szt-pulsa" cx="192" cy="-30" r="17" fill="url(#sztLuz)"/>
      <path d="M192 -50L193.4 -31.5L207 -30L193.4 -28.5L192 -6L190.6 -28.5L177 -30L190.6 -31.5Z" fill="#ffe7a8" stroke="color-mix(in srgb,#b8862a 55%,transparent)" stroke-width=".35"/><path d="${_sazE8(192,-30,4.6,1.3)}" fill="#fff" stroke="color-mix(in srgb,#b8862a 45%,transparent)" stroke-width=".25"/></g>
    <g class="szt-presepio" transform="translate(191 100) scale(1.55) translate(-191 -100)">
      <circle class="szt-pulsa" cx="191" cy="92" r="15" fill="url(#sztLuz)" opacity=".55"/>
      <path class="szt-linha" d="M174 85L191 72.5L208 85M177.5 82.5V100M204.5 82.5V100"/>
      <path class="szt-linha" d="M183 92.5H199L197 96.5H185Z" fill="color-mix(in srgb,#c9a24a 25%,transparent)"/>
      <path class="szt-linha" d="M185.5 96.5L184 100M196.5 96.5L198 100"/>
      <path d="M184 92.3Q187 89.6 190 91.4Q193 89 196 91.4Q198 90 199 92.3" fill="#c9a24a" opacity=".7"/>
      <ellipse cx="190.5" cy="90.6" rx="4.6" ry="1.9" fill="#f6efe0" stroke="#d9cdb4" stroke-width=".3"/>
      <circle cx="195.2" cy="89.9" r="1.4" fill="#f1d3b4"/><circle class="szt-pulsa" cx="195.2" cy="89.9" r="2.6" fill="none" stroke="#ffe7a8" stroke-width=".35"/>
    </g>
    <g class="szt-arvore" transform="translate(234 100) scale(1.45) translate(-224 -100)">
      <path d="M224 70L217.5 79H220.5L214.5 87.5H218L211.5 96H236.5L230 87.5H233.5L227.5 79H230.5Z" fill="#1e5a40" stroke="#3f9a6c" stroke-width=".45" stroke-linejoin="round"/>
      <rect x="222.6" y="96" width="2.8" height="4" fill="#6b4a2e"/>
      <path class="szt-pulsa" d="${_sazE8(224,68.6,2.6,.8)}" fill="#ffe7a8"/>
      ${[[221.5,80.5],[226.4,83],[219,89],[228.8,90.6],[224,92.5],[216,94.4],[232,94.6],[223,86.4]].map(([x,y],i)=>`<circle class="szt-luz" cx="${x}" cy="${y}" r=".75" fill="${['#ffd36b','#fff3cf','#ff9e8a','#9fe6c2'][i%4]}" style="animation-delay:${(i%4)*0.3}s"/>`).join('')}
    </g>
  </g>`;
}
function _sazCamadaAnoNovo(){
  const fogo = (cx, cy, r, cor, atraso)=>`<g class="szt-fogo" transform="translate(${cx} ${cy})">${Array.from({length:16},(_,i)=>{ const a = i*22.5*Math.PI/180; return `<line x1="${(Math.cos(a)*r*0.25).toFixed(2)}" y1="${(Math.sin(a)*r*0.25).toFixed(2)}" x2="${(Math.cos(a)*r).toFixed(2)}" y2="${(Math.sin(a)*r).toFixed(2)}" stroke="${cor}" style="animation-delay:${atraso}s"/>`; }).join('')}<circle r=".9" fill="${cor}" style="animation-delay:${atraso}s"/></g>`;
  return `<g class="szt szt-anonovo">
    <g class="szt-ceu">${_sazCeuPontos(23)}</g>
    <g stroke-width=".7" stroke-linecap="round">${fogo(180,-28,19,'#f5d27a',0.5)}${fogo(250,-38,23,'var(--primary,#ff6a2b)',0.9)}${fogo(304,-12,15,'#c9b6ff',1.3)}${fogo(364,-34,19,'#e0b04a',1.7)}${fogo(214,-2,11,'#9fb4e8',2.1)}${fogo(330,-50,11,'#e0b04a',2.5)}</g>
    <path class="szt-clarao" d="M236 100l46-36 14 10 40-44 54 56v14z" fill="#f5d27a"/>
  </g>`;
}
function _sazTextoHTML(o){
  const T = _mtSazTextos(o);
  return `<div class="ab-saz">${o.id === 'anonovo' ? `<div class="ab-saz-ano">${o.ano}</div>` : ''}<div class="ab-saz-tit">${mtEsc(T.tit)}</div><div class="ab-saz-msg">${mtEsc(T.msg)}</div></div>`;
}
// aplica a temporada numa cena de abertura (.ab-cena com o svg da parte 97)
function _mtSazDecora(raiz, o){
  const svg = raiz.querySelector('.ab-svg'); if(!svg || raiz.querySelector('.szt')) return false;
  svg.setAttribute('viewBox', MT_SAZ_VIEWBOX);
  svg.insertAdjacentHTML('beforeend', o.id === 'natal' ? _sazCamadaNatal() : _sazCamadaAnoNovo());
  const marca = raiz.querySelector('.ab-marca'); if(marca) marca.insertAdjacentHTML('afterend', _sazTextoHTML(o));
  raiz.classList.add('saz-temp', 'saz-' + o.id, 'saz-' + o.fase);
  const T = _mtSazTextos(o); raiz.setAttribute('aria-label', `${T.tit} ${T.msg}`); raiz.setAttribute('role', 'img');
  return true;
}
// ---------- 1) na abertura (a parte 97 acabou de colocar #mt-abertura na tela) ----------
(function(){
  try{
    const o = mtSazonalAtual(); if(!o || !_mtSazLigado()) return;
    const ab = document.getElementById('mt-abertura');
    if(ab && !ab.classList.contains('ab-sai')){
      if(!_mtSazDecora(ab, o)) return;
      try{ sessionStorage.setItem('mt_saz_fase', _mtSazFaseKey(o)); }catch(e){}
      // segura a abertura até MT_SAZ_SEGURA desde o início (só se o app ficaria pronto antes); o limite de 9 s continua
      const ini = Date.now() - Math.max(0, performance.now() - (+ab.dataset.ini || performance.now()));
      window.__mtSazAte = ini + MT_SAZ_SEGURA;
      if(typeof _mtAppPronto === 'function' && !_mtAppPronto.__saz){
        const orig = _mtAppPronto;
        window._mtAppPronto = function(){ if(window.__mtSazAte && Date.now() < window.__mtSazAte) return false; return orig.apply(this, arguments); };
        window._mtAppPronto.__saz = true;
      }
      return;
    }
    // "reduzir movimento": a abertura animada não aparece; mostra a mesma cena parada, uma vez por sessão
    const reduz = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    let ja = false; try{ ja = sessionStorage.getItem('mt_abertura') === '1'; }catch(e){}
    let descanso = null; try{ descanso = JSON.parse(localStorage.getItem('mt_descanso') || 'null'); }catch(e){}
    if(reduz && !ja && !ab && !(descanso && descanso.fim && descanso.fim > Date.now())){
      try{ sessionStorage.setItem('mt_abertura', '1'); sessionStorage.setItem('mt_saz_fase', _mtSazFaseKey(o)); }catch(e){}
      mtSazonalMostra(o, { estatico:true, duracao:2500 });
    }
  }catch(e){ console.log('datas especiais (abertura):', e); }
})();

// ---------- 2) a mesma cena fora da abertura: prévia do Perfil e virada com o app aberto ----------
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
function mtSazonalPrevia(){ mtSazonalMostra(mtSazonalAtual() || { id:'natal', fase:'preparo', ano:new Date().getFullYear() }); }
// pode mostrar AGORA sem atrapalhar nada? (virada com o app aberto)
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
    const o = mtSazonalAtual(); if(!o || o.fase !== 'dia' || !_mtSazLigado()) return false;
    let vista = ''; try{ vista = sessionStorage.getItem('mt_saz_fase') || ''; }catch(e){}
    if(vista === _mtSazFaseKey(o) || !_mtSazLivre()) return false;
    try{ sessionStorage.setItem('mt_saz_fase', _mtSazFaseKey(o)); }catch(e){}
    mtSazonalMostra(o); return true;
  }catch(e){ return false; }
}
if(!window.__mtSazIntervalo) window.__mtSazIntervalo = setInterval(()=>{
  try{ const d = new Date(); if((d.getMonth() === 11 && d.getDate() === 25) || (d.getMonth() === 0 && d.getDate() === 1)){ let v = ''; try{ v = sessionStorage.getItem('mt_saz_fase') || ''; }catch(e){} if(v && v !== _mtSazFaseKey(mtSazonalAtual())) mtSazonalVirada(); } }catch(e){}
}, 30000);
// ---------- Perfil: liga/desliga (ligado por padrão) ----------
function mtSazPref(v){ state.prefs = state.prefs || {}; state.prefs.sazAnim = !!v; try{ if(v) localStorage.removeItem('mt_saz_off'); else localStorage.setItem('mt_saz_off', '1'); }catch(e){} saveData(); toast(v ? 'Animações de datas especiais ligadas' : 'Animações de datas especiais desligadas'); }
mtGancho('renderProfile', { depois(){
  try{
    // a escolha feita em outro aparelho (na conta) vale também para a abertura deste
    try{ if(state.prefs && state.prefs.sazAnim === false) localStorage.setItem('mt_saz_off', '1'); else if(state.prefs && state.prefs.sazAnim === true) localStorage.removeItem('mt_saz_off'); }catch(e){}
    if(document.getElementById('pf-saz-row')) return;
    const d = new Date(), m = d.getMonth(), dia = d.getDate();
    if(!(m === 11 || (m === 0 && dia <= 5) || (m === 10 && dia >= 20)) && !(typeof mtAdmin === 'function' && mtAdmin())) return;
    const ref = document.getElementById('pf-modauto-row') || document.getElementById('pf-cargaextra-row') || document.querySelector('#scr-profile .list-row'); if(!ref) return;
    const el = document.createElement('label'); el.id = 'pf-saz-row'; el.className = 'pf-toggle-row pf-saz';
    el.innerHTML = `<span style="flex:1;min-width:0"><b>Animações de datas especiais</b><small>Natal (1º a 25/12) e Ano Novo (26/12 a 5/1) na abertura do app. <a href="#" onclick="event.preventDefault();event.stopPropagation();mtSazonalPrevia()">Ver agora</a></small></span>
      <input type="checkbox" ${_mtSazLigado() ? 'checked' : ''} onchange="mtSazPref(this.checked)">`;
    ref.after(el);
  }catch(e){}
}});
// a preferência da conta chega depois do login: espelha no aparelho para a próxima abertura
mtGancho('bootAfterAuth', { depois(){ try{ if(state.prefs && state.prefs.sazAnim === false) localStorage.setItem('mt_saz_off', '1'); }catch(e){} } });

(function(){ if(document.getElementById('rc19-saz-css')) return; const s = document.createElement('style'); s.id = 'rc19-saz-css';
s.textContent = `
#mt-abertura.saz-temp .ab-cena,#mt-saz-ov .ab-cena{width:min(92vw,420px);gap:10px}
#mt-abertura.saz-temp .ab-svg,#mt-saz-ov .ab-svg{width:100%;height:auto;overflow:visible}
.ab-saz{display:grid;justify-items:center;gap:6px;text-align:center;padding:0 18px;max-width:380px;margin-top:4px}
.ab-saz-ano{font:800 clamp(44px,15vw,68px)/1 Outfit,system-ui,sans-serif;letter-spacing:.02em;background:linear-gradient(100deg,#b8913c 0%,#f3dc9c 45%,#d9b25a 60%,#b8913c 100%);background-size:220% 100%;-webkit-background-clip:text;background-clip:text;color:transparent;animation:abSobe .7s 1.1s ease-out both,sztBrilha 2.6s 1.6s ease-in-out both}
.saz-antes .ab-saz-ano{font-size:clamp(36px,12vw,54px);opacity:.92}
.ab-saz-tit{font:800 clamp(22px,6.6vw,28px)/1.15 Outfit,system-ui,sans-serif;color:var(--text-strong,var(--text,#fff));animation:abSobe .7s 1.35s ease-out both}
.ab-saz-msg{font:500 14.5px/1.45 Outfit,system-ui,sans-serif;color:var(--text-dim,#aab);max-width:32ch;animation:abSobe .7s 1.6s ease-out both}
.szt-ceu circle{fill:color-mix(in srgb,var(--text,#fff) 70%,transparent);opacity:.35;animation:sztPisca 2.2s ease-in-out infinite alternate}
.szt-linha{fill:none;stroke:color-mix(in srgb,#c9a24a 70%,var(--text,#fff));stroke-width:.55;stroke-linecap:round;stroke-linejoin:round}
.szt-estrela{animation:sztAparece 1s .35s ease-out both}
.szt-raio{transform-box:fill-box;transform-origin:50% 0;opacity:.5;animation:sztRaio 1.2s .9s ease-out both}
.szt-presepio{animation:sztAparece 1s 1.1s ease-out both}
.szt-arvore{animation:sztAparece 1s 1.25s ease-out both}
.szt-pulsa{transform-box:fill-box;transform-origin:center;animation:sztPulsa 2.8s ease-in-out infinite}
.szt-luz{animation:sztPisca 1.2s ease-in-out infinite alternate}
.szt-fogo line{stroke-dasharray:30;stroke-dashoffset:30;opacity:0;animation:sztFogo 2.4s ease-out infinite}
.szt-fogo circle{opacity:0;animation:sztFagulha 2.4s ease-out infinite}
.szt-clarao{opacity:0;animation:sztClarao 2.4s 1s ease-in-out infinite}
@keyframes sztAparece{from{opacity:0}to{opacity:1}}
@keyframes sztPisca{from{opacity:.25}to{opacity:1}}
@keyframes sztPulsa{0%,100%{transform:scale(.9);opacity:.75}50%{transform:scale(1.06);opacity:1}}
@keyframes sztRaio{from{opacity:0;transform:scaleY(.15)}to{opacity:.5;transform:none}}
@keyframes sztFogo{0%{opacity:0;stroke-dashoffset:30}12%{opacity:1}45%{opacity:1;stroke-dashoffset:0}75%,100%{opacity:0;stroke-dashoffset:-15}}
@keyframes sztFagulha{0%{opacity:1}30%,100%{opacity:0}}
@keyframes sztClarao{0%,100%{opacity:0}25%{opacity:.08}}
@keyframes sztBrilha{from{background-position:120% 0}to{background-position:-20% 0}}
/* a mesma cena fora da abertura (prévia e virada): mesmas animações da parte 97 */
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
/* parada ("reduzir movimento"): tudo já desenhado, sem movimento */
#mt-saz-ov.ab-estatico *{animation:none!important}
#mt-saz-ov.ab-estatico .ab-mont{stroke-dashoffset:0;fill-opacity:1}
#mt-saz-ov.ab-estatico .ab-mastro,#mt-saz-ov.ab-estatico .ab-m{stroke-dashoffset:0}
#mt-saz-ov.ab-estatico .szt-fogo line{stroke-dashoffset:0;opacity:.8}
#mt-saz-ov.ab-estatico .szt-fogo circle{opacity:1}
.pf-saz small a{color:var(--primary,#ff6a2b);font-weight:700;margin-left:4px}
@media (prefers-reduced-motion:reduce){#mt-saz-ov *,#mt-abertura .szt *{animation:none!important}}
`; document.head.appendChild(s); })();
try{ if(!MT_LOCAL_PESSOAL_PREFIXOS.includes('mt_saz_')) MT_LOCAL_PESSOAL_PREFIXOS.push('mt_saz_'); }catch(e){}
Object.assign(window, { mtSazonalAtual, mtSazonalMostra, mtSazonalPrevia, mtSazonalVirada, mtSazPref, MT_SAZ_MSG });
