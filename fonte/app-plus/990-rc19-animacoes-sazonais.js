// =====================================================================
// 990. RC 19 — Animações de datas especiais (Natal e Ano Novo) no universo visual do MetaTreino
// ---------------------------------------------------------------------
// Não é a abertura do app (que continua igual, montanha + bandeira) nem a Metamorfose: é um momento à parte que
// entra logo DEPOIS da abertura, na entrada do app, quando o aluno chega ao Início sem nada em andamento (treino com
// séries abertas, descanso, montagem de plano, janela aberta). ~4,6 s; sai sozinha; toque ou "Fechar" sai na hora.
//
// CENÁRIO: a mesma montanha e a mesma bandeira com o M da abertura (MT_ABERTURA_SVG, parte 97), redesenhadas aqui
// como parte do céu noturno (sem tocar na abertura).
//  • Natal (tema cristão, único): estrela de Belém com o raio de luz, menino Jesus na manjedoura, árvore de Natal
//    com luzes delicadas, montanha com a bandeira M. Sem Papai Noel/trenó/personagens comerciais.
//  • Ano Novo: céu noturno, fogos distribuídos, brilho refletindo na montanha, bandeira M e o ano em destaque.
// QUANDO (data e hora LOCAIS do aparelho) e QUAL MENSAGEM:
//  • 1º a 24/12  → Natal, mensagem de preparação (nunca "Feliz Natal" antes do dia 25);
//  • 25/12       → "Feliz Natal!" + mensagem do nascimento de Jesus;
//  • 26 a 31/12  → Ano Novo, mensagem de expectativa (nunca "Feliz Ano Novo" antes da virada), ano que vai começar;
//  • 1º a 5/1    → "Feliz Ano Novo!" com o ano que começou;  6/1 em diante → só a abertura normal.
// QUANTAS VEZES: no máximo uma por dia, na primeira entrada do dia (marca mt_saz_<uid>_<AAAA-MM-DD>, no aparelho).
// Com o Início aberto, o app confere a data a cada 30 s só nos dias em que a mensagem muda (25/12 e 1º/1): quem
// estiver com o app aberto na meia-noite vê o "Feliz Natal!" / "Feliz Ano Novo!".
// PREFERÊNCIA: Perfil › "Animações de datas especiais" (liga/desliga; ligado por padrão; state.prefs.sazAnim).
// Tudo em SVG/CSS desenhado aqui (sem imagem, sem internet, sem biblioteca). "Reduzir movimento": cena parada.
// =====================================================================
const MT_SAZ_MSG = {
  natalPreparo: { tit:'Tempo de Natal', msg:'Que a esperança e a união preparem nossos corações para o Natal.' },
  natal:        { tit:'Feliz Natal!',   msg:'Que o nascimento de Jesus renove a esperança, a fé e o amor em nossos corações.' },
  anoAntes:     { tit:'Um novo ciclo se aproxima', msg:'Que a renovação traga novos começos e novas conquistas.' },
  anoNovo:      { tit:'Feliz Ano Novo!', msg:'Que seja um ano de novas conquistas!' }
};
function mtSazonalAtual(d){
  d = d || new Date();
  const m = d.getMonth(), dia = d.getDate(), a = d.getFullYear();
  if(m === 11 && dia <= 24) return { id:'natal', fase:'preparo', ano:a };
  if(m === 11 && dia === 25) return { id:'natal', fase:'dia', ano:a };
  if(m === 11) return { id:'anonovo', fase:'antes', ano:a + 1 };
  if(m === 0 && dia <= 5) return { id:'anonovo', fase:'dia', ano:a };
  return null;
}
function _mtSazLigado(){ const p = (state && state.prefs) || {}; return p.sazAnim !== false; }
function _mtSazDia(d){ d = d || new Date(); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`; }
function _mtSazChave(d){ const uid = (typeof fbUser !== 'undefined' && fbUser && fbUser.uid) || (state && state.user && state.user.uid) || 'local'; return `mt_saz_${uid}_${_mtSazDia(d)}`; }
// pode mostrar AGORA sem atrapalhar nada?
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
// tenta uma vez; devolve 'mostrou' | 'esperar' (ainda há algo na frente) | 'nao' (não é para mostrar)
function mtSazonalTenta(){
  try{
    const agora = new Date(), o = mtSazonalAtual(agora); if(!o || !_mtSazLigado()) return 'nao';
    if(mtLS(_mtSazChave(agora)) === '1') return 'nao';
    if(!_mtSazLivre()) return 'esperar';
    mtLS(_mtSazChave(agora), '1');   // marcada ao começar: fechar antes do fim não faz aparecer de novo
    mtSazonalMostra(o);
    return 'mostrou';
  }catch(e){ console.log('datas especiais:', e); return 'nao'; }
}
// na entrada: espera a abertura terminar (até ~15 s) e entra logo em seguida, sem salto
function _mtSazEntrada(){
  clearTimeout(window.__mtSazT); let n = 0;
  const vai = ()=>{ const r = mtSazonalTenta(); if(r === 'esperar' && ++n < 50 && (document.getElementById('mt-abertura') || n < 6)) window.__mtSazT = setTimeout(vai, 300); };
  window.__mtSazT = setTimeout(vai, 450);
}

// ---------- cenário: montanha e bandeira do MetaTreino (mesmo desenho da abertura) ----------
// coordenadas da abertura (viewBox 150 0 240 108) levadas para a cena 360×640: escala 2,1, pico à direita.
const _SAZ_MT = 'translate(-450.6 413) scale(2.1)';
function _sazMontanha(tom){
  // tom: cores da noite de cada cena; a bandeira usa a cor do tema (var(--primary))
  return `<g class="sz-mont" transform="${_SAZ_MT}" stroke-linejoin="round" stroke-linecap="round">
    <path d="M150 100V86c26-6 48-4 72-12s40-16 64-14 36 10 56 6 32-10 48-8v42z" fill="${tom.serra}"/>
    <path class="sz-mont-luz" d="M236 100l46-36 14 10 40-44 54 56v14z" fill="${tom.mont}" stroke="${tom.borda}" stroke-width=".7"/>
    <path d="M326 41l10-11 10 11-5-2-5 4-5-4z" fill="${tom.neve}"/>
    <path d="M196 100c22-8 44-9 66-6s46 3 70-4 40-7 58-3v13z" fill="${tom.frente}"/>
    <path d="M336 30V10" stroke="${tom.mastro}" stroke-width=".9" fill="none"/>
    <g class="sz-band"><path d="M336 10h17l-5 5 5 5h-17z" fill="var(--primary,#ff6a2b)"/><path d="M339.2 17.6v-5.2l2.9 3.4 2.9-3.4v5.2" stroke="${tom.m}" stroke-width="1.1" fill="none"/></g>
  </g>`;
}
function _sazEstrelas(n, seed, yMax){ let s = seed; const r = ()=>(s = s*16807 % 2147483647)/2147483647; let o = ''; for(let i=0;i<n;i++){ const x = (r()*360).toFixed(1), y = (r()*yMax).toFixed(1), rr = (0.5 + r()*1.1).toFixed(2); o += `<circle class="sz-pisca" cx="${x}" cy="${y}" r="${rr}" style="animation-delay:${(r()*2).toFixed(2)}s"/>`; } return o; }
function _sazEstrela8(cx, cy, R, r){ let p = ''; for(let i=0;i<16;i++){ const a = i*Math.PI/8 - Math.PI/2, rr = i%2 ? r : (i%4 ? R*0.62 : R); p += `${i?'L':'M'}${(cx+Math.cos(a)*rr).toFixed(1)} ${(cy+Math.sin(a)*rr).toFixed(1)}`; } return p + 'Z'; }
function _sazCenaNatal(){
  const tom = { serra:'#141a3d', mont:'#1d2452', borda:'rgba(243,220,156,.35)', neve:'#e9e6f5', frente:'#0c1030', mastro:'#f3dc9c', m:'#0b0e1c' };
  // árvore de Natal (camadas) com luzes delicadas
  const arv = (x, y)=>`<g class="sz-arvore" transform="translate(${x} ${y})">
    <path d="M0 -62L-14 -40H-7L-22 -18H-12L-30 6H30L12 -18H22L7 -40H14Z" fill="#123b2c" stroke="#2f7a55" stroke-width="1"/>
    <rect x="-4" y="6" width="8" height="10" fill="#4a3220"/>
    <path d="${_sazEstrela8(0,-66,7,2.2)}" fill="#ffe7a8" class="sz-pulsa"/>
    ${[[-6,-46],[5,-38],[-12,-26],[9,-22],[-3,-14],[-18,-2],[16,0],[3,-2],[-8,2]].map(([a,b],i)=>`<circle cx="${a}" cy="${b}" r="1.6" fill="${['#ffd36b','#fff3cf','#ff9e8a','#9fe6c2'][i%4]}" class="sz-luz" style="animation-delay:${(i%4)*0.3}s"/>`).join('')}
  </g>`;
  return `<svg viewBox="0 0 360 640" preserveAspectRatio="xMidYMid slice" class="sz-svg" aria-hidden="true">
    <defs><linearGradient id="szCeuC" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0a0f2c"/><stop offset=".72" stop-color="#1a1f4a"/><stop offset="1" stop-color="#2a2550"/></linearGradient>
      <radialGradient id="szLuzC" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#fff2c9" stop-opacity=".95"/><stop offset="1" stop-color="#fff2c9" stop-opacity="0"/></radialGradient>
      <linearGradient id="szRaio" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff2c9" stop-opacity=".5"/><stop offset="1" stop-color="#fff2c9" stop-opacity="0"/></linearGradient></defs>
    <rect width="360" height="640" fill="url(#szCeuC)"/>
    <g fill="#fff" opacity=".7">${_sazEstrelas(42, 11, 430)}</g>
    <path class="sz-raio" d="M106 112L114 112L150 590L40 590Z" fill="url(#szRaio)" opacity=".42"/>
    <g class="sz-belem"><circle cx="110" cy="104" r="58" fill="url(#szLuzC)" class="sz-pulsa"/>
      <path d="M110 50L114 100L158 104L114 108L110 182L106 108L62 104L106 100Z" fill="#fff2c9"/><path d="${_sazEstrela8(110,104,15,4)}" fill="#fff"/></g>
    ${_sazMontanha(tom)}
    <g class="sz-presepio" stroke-linecap="round" stroke-linejoin="round">
      <circle cx="96" cy="588" r="52" fill="url(#szLuzC)" opacity=".38" class="sz-pulsa"/>
      <g fill="none" stroke="#f3dc9c" stroke-width="1.4"><path d="M44 566L96 528L148 566"/><path d="M54 560V618M138 560V618"/></g>
      <path d="M70 596H122L115 610H77Z" fill="rgba(243,220,156,.16)" stroke="#f3dc9c" stroke-width="1.3"/>
      <path d="M78 610L73 624M114 610L119 624M84 610L88 624M108 610L104 624" stroke="#f3dc9c" stroke-width="1.2"/>
      <path d="M72 595Q80 586 88 592Q96 583 104 592Q112 586 120 595" fill="#c9a24a" opacity=".55"/>
      <ellipse cx="96" cy="590" rx="15" ry="6.5" fill="#f6efe0"/><path d="M84 590Q96 584 108 590" stroke="#d9cdb4" stroke-width=".8" fill="none"/>
      <circle cx="109" cy="586.5" r="4.4" fill="#f1d3b4"/><circle cx="109" cy="586.5" r="8" fill="none" stroke="#fff2c9" stroke-width=".9" opacity=".8" class="sz-pulsa"/>
    </g>
    ${arv(196, 598)}
  </svg>`;
}
function _sazCenaAnoNovo(){
  const tom = { serra:'#0f1230', mont:'#181d45', borda:'rgba(245,210,122,.32)', neve:'#e6e8f6', frente:'#080a1f', mastro:'#f5d27a', m:'#090b1a' };
  const fogo = (cx, cy, r, cor, atraso)=>`<g class="sz-fogo" style="animation-delay:${atraso}s" transform="translate(${cx} ${cy})">${Array.from({length:18},(_,i)=>{ const a = i*20*Math.PI/180; return `<line x1="${(Math.cos(a)*r*0.25).toFixed(1)}" y1="${(Math.sin(a)*r*0.25).toFixed(1)}" x2="${(Math.cos(a)*r).toFixed(1)}" y2="${(Math.sin(a)*r).toFixed(1)}" stroke="${cor}" style="animation-delay:${atraso}s"/>`; }).join('')}<circle r="2.4" fill="${cor}"/></g>`;
  return `<svg viewBox="0 0 360 640" preserveAspectRatio="xMidYMid slice" class="sz-svg" aria-hidden="true">
    <defs><linearGradient id="szCeuA" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#05060f"/><stop offset=".62" stop-color="#0d1233"/><stop offset="1" stop-color="#1a1440"/></linearGradient></defs>
    <rect width="360" height="640" fill="url(#szCeuA)"/>
    <g fill="#fff" opacity=".6">${_sazEstrelas(36, 23, 470)}</g>
    <g stroke-width="1.6" stroke-linecap="round">${fogo(74,112,48,'#f5d27a',0.2)}${fogo(286,96,56,'#e9ecf8',0.7)}${fogo(178,58,32,'var(--primary,#ff6a2b)',1.2)}${fogo(52,392,34,'#f5d27a',1.7)}${fogo(318,372,36,'#c9b6ff',2.1)}${fogo(140,150,26,'#e9ecf8',2.6)}</g>
    ${_sazMontanha(tom)}
    <rect class="sz-clarao" x="0" y="440" width="360" height="200" fill="#f5d27a" opacity="0"/>
  </svg>`;
}
function mtSazonalMostra(o, op){
  op = op || {}; o = o || mtSazonalAtual() || { id:'natal', fase:'dia', ano:new Date().getFullYear() };
  document.querySelectorAll('#mt-saz-ov').forEach(e=>e.remove());
  const reduz = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const natal = o.id === 'natal';
  const T = natal ? (o.fase === 'dia' ? MT_SAZ_MSG.natal : MT_SAZ_MSG.natalPreparo) : (o.fase === 'dia' ? MT_SAZ_MSG.anoNovo : MT_SAZ_MSG.anoAntes);
  const ov = document.createElement('div'); ov.id = 'mt-saz-ov';
  ov.className = `saz saz-${natal ? 'natal' : 'anonovo'} saz-${o.fase}` + (reduz ? ' saz-parado' : '');
  ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'false');
  ov.setAttribute('aria-label', `${T.tit} ${T.msg}`);
  ov.innerHTML = `${natal ? _sazCenaNatal() : _sazCenaAnoNovo()}<div class="saz-txt">${natal ? '' : `<div class="saz-ano">${o.ano}</div>`}<div class="saz-tit">${mtEsc(T.tit)}</div><div class="saz-msg">${mtEsc(T.msg)}</div><div class="saz-marca">METATREINO</div></div>
    <button type="button" class="saz-fechar" aria-label="Fechar">Fechar</button>`;
  const sai = ()=>{ if(!ov.isConnected || ov.classList.contains('saz-sai')) return; ov.classList.add('saz-sai'); clearTimeout(t1); setTimeout(()=>ov.remove(), 600); };
  ov.addEventListener('click', sai);
  document.body.appendChild(ov); requestAnimationFrame(()=>ov.classList.add('on'));
  const t1 = setTimeout(sai, op.duracao || (reduz ? 5500 : 4600));
  return ov;
}
// prévia (Perfil) — mostra a cena de hoje (ou a de Natal fora da temporada) e não marca como vista
function mtSazonalPrevia(){ mtSazonalMostra(mtSazonalAtual() || { id:'natal', fase:'preparo', ano:new Date().getFullYear() }); }
// ---------- gatilhos ----------
mtGancho('renderHome', { depois(){ if(mtSazonalAtual()) _mtSazEntrada(); } });
if(!window.__mtSazIntervalo) window.__mtSazIntervalo = setInterval(()=>{
  try{ const d = new Date(); if((d.getMonth() === 11 && d.getDate() === 25) || (d.getMonth() === 0 && d.getDate() === 1)) mtSazonalTenta(); }catch(e){}
}, 30000);
// ---------- Perfil: só liga/desliga (ligado por padrão) ----------
function mtSazPref(v){ state.prefs = state.prefs || {}; state.prefs.sazAnim = !!v; saveData(); toast(v ? 'Animações de datas especiais ligadas' : 'Animações de datas especiais desligadas'); }
mtGancho('renderProfile', { depois(){
  try{
    if(document.getElementById('pf-saz-row')) return;
    const d = new Date(), m = d.getMonth(), dia = d.getDate();
    if(!(m === 11 || (m === 0 && dia <= 5) || (m === 10 && dia >= 20)) && !(typeof mtAdmin === 'function' && mtAdmin())) return;
    const ref = document.getElementById('pf-modauto-row') || document.getElementById('pf-cargaextra-row') || document.querySelector('#scr-profile .list-row'); if(!ref) return;
    const el = document.createElement('label'); el.id = 'pf-saz-row'; el.className = 'pf-toggle-row pf-saz';
    el.innerHTML = `<span style="flex:1;min-width:0"><b>Animações de datas especiais</b><small>Natal (1º a 25/12) e Ano Novo (26/12 a 5/1), uma vez por dia na entrada. <a href="#" onclick="event.preventDefault();event.stopPropagation();mtSazonalPrevia()">Ver agora</a></small></span>
      <input type="checkbox" ${_mtSazLigado() ? 'checked' : ''} onchange="mtSazPref(this.checked)">`;
    ref.after(el);
  }catch(e){}
}});
try{ if(!MT_LOCAL_PESSOAL_PREFIXOS.includes('mt_saz_')) MT_LOCAL_PESSOAL_PREFIXOS.push('mt_saz_'); }catch(e){}

(function(){ if(document.getElementById('rc19-saz-css')) return; const s = document.createElement('style'); s.id = 'rc19-saz-css';
s.textContent = `
#mt-saz-ov{position:fixed;inset:0;z-index:99000;display:grid;place-items:center;overflow:hidden;background:#05060f;opacity:0;transition:opacity .6s ease;cursor:pointer}
#mt-saz-ov.on{opacity:1}
#mt-saz-ov.saz-sai{opacity:0}
.sz-svg{position:absolute;inset:0;width:100%;height:100%}
.saz-txt{position:relative;z-index:1;text-align:center;padding:0 28px;max-width:420px;margin-bottom:16vh;display:grid;gap:10px;justify-items:center}
.saz-natal .saz-txt{margin-bottom:6vh}
.saz-tit{font:800 clamp(28px,8.6vw,38px)/1.12 Outfit,system-ui,sans-serif;color:#fff8e6;letter-spacing:-.01em;text-shadow:0 2px 18px rgba(0,0,0,.5);animation:szSobe .9s .5s cubic-bezier(.2,.7,.2,1) both}
.saz-msg{font:500 16px/1.5 Outfit,system-ui,sans-serif;color:rgba(255,248,230,.88);max-width:30ch;text-shadow:0 1px 10px rgba(0,0,0,.5);animation:szSobe .9s .9s cubic-bezier(.2,.7,.2,1) both}
.saz-marca{margin-top:12px;font:800 11px/1 Outfit,system-ui,sans-serif;letter-spacing:.36em;padding-left:.36em;color:rgba(255,248,230,.6);animation:szSobe .9s 1.3s ease both}
.saz-ano{font:800 clamp(60px,20vw,96px)/1 Outfit,system-ui,sans-serif;letter-spacing:.02em;background:linear-gradient(100deg,#c9a24a 0%,#fff3c4 40%,#f5d27a 55%,#c9a24a 100%);background-size:220% 100%;-webkit-background-clip:text;background-clip:text;color:transparent;animation:szAno 1.1s .15s cubic-bezier(.2,.7,.2,1) both,szBrilha 2.6s 1.1s ease-in-out both}
.saz-antes .saz-ano{font-size:clamp(44px,15vw,72px);opacity:.92}
.saz-fechar{position:absolute;z-index:2;right:16px;top:calc(14px + env(safe-area-inset-top,0px));min-height:40px;padding:8px 16px;border-radius:999px;border:1px solid rgba(255,255,255,.28);background:rgba(0,0,0,.25);color:#fff;font:700 13px/1 Outfit,system-ui,sans-serif;cursor:pointer}
.sz-pisca{animation:szPisca 2.2s ease-in-out infinite alternate}
.sz-pulsa{transform-box:fill-box;transform-origin:center;animation:szPulsa 2.8s ease-in-out infinite}
.sz-luz{animation:szPisca 1.2s ease-in-out infinite alternate}
.sz-mont{animation:szAparece 1s ease both}
.sz-band{transform-box:fill-box;transform-origin:0 50%;animation:szBand 2.4s ease-in-out infinite}
.sz-belem{animation:szAparece 1.4s .1s ease both}
.sz-raio{transform-box:fill-box;transform-origin:50% 0;animation:szRaio 2.2s .5s ease both}
.sz-presepio{animation:szAparece 1.4s .9s ease both}
.sz-arvore{animation:szAparece 1.2s .6s ease both}
.sz-fogo line{stroke-dasharray:60;stroke-dashoffset:60;opacity:0;animation:szFogo 1.6s ease-out both}
.sz-fogo circle{opacity:0;animation:szFagulha 1.6s ease-out both;animation-delay:inherit}
.sz-clarao{animation:szClarao 2.4s .3s ease-in-out 2}
@keyframes szSobe{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:none}}
@keyframes szPisca{from{opacity:.25}to{opacity:1}}
@keyframes szPulsa{0%,100%{transform:scale(.92);opacity:.75}50%{transform:scale(1.06);opacity:1}}
@keyframes szAparece{from{opacity:0}to{opacity:1}}
@keyframes szBand{0%,100%{transform:skewY(0)}50%{transform:skewY(-4deg)}}
@keyframes szRaio{from{opacity:0;transform:scaleY(.2)}to{opacity:.42;transform:none}}
@keyframes szFogo{0%{opacity:0;stroke-dashoffset:60}15%{opacity:1}60%{opacity:1;stroke-dashoffset:0}100%{opacity:0;stroke-dashoffset:-30}}
@keyframes szFagulha{0%{opacity:1}40%{opacity:0}100%{opacity:0}}
@keyframes szClarao{0%,100%{opacity:0}30%{opacity:.07}}
@keyframes szAno{from{opacity:0;letter-spacing:.4em;filter:blur(6px)}to{opacity:1;letter-spacing:.02em;filter:none}}
@keyframes szBrilha{from{background-position:120% 0}to{background-position:-20% 0}}
.saz-parado *,.saz-parado .sz-svg *{animation:none!important}
.saz-parado .sz-fogo line{stroke-dashoffset:0;opacity:.8}
.pf-saz small a{color:var(--primary,#ff6a2b);font-weight:700;margin-left:4px}
@media (prefers-reduced-motion:reduce){#mt-saz-ov *{animation:none!important}}
`; document.head.appendChild(s); })();
Object.assign(window, { mtSazonalAtual, mtSazonalTenta, mtSazonalMostra, mtSazonalPrevia, mtSazPref, MT_SAZ_MSG });
