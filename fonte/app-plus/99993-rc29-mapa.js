// ============================================================================================
// RC 29 · Etapa D — mapa corporal: representação anatômica e leitura por intensidade.
// Continua o mesmo atlas em SVG (parte 53): mesmas 17 chaves de músculo, mesmo viewBox, mesmo toque, mesma
// ficha, mesmo PDF. O que muda:
//  • Desenho: peitoral em leque até a inserção no úmero, deltoide em capuz com as três cabeças marcadas,
//    bíceps fusiforme, oblíquo externo numa peça só (antes 3 blocos), quadríceps com vasto lateral, reto
//    femoral e vasto medial ("gota") bem separados, sartório cruzando a coxa (estrutura, sem toque).
//    Linhas de fibra finas por cima de cada músculo (trapézio, dorsal, glúteos, panturrilha…) e volume:
//    luz de cima/centro e sombra nas bordas. Silhueta num tom neutro mais claro, menos "manequim".
//  • Cor = intensidade: uma escala só (vermelho-músculo em 3 níveis) no lugar de uma cor por músculo.
//    Últimos 7 dias: 1–5, 6–11 e 12+ séries (secundário conta meia, como antes). Treino de hoje e exercício:
//    principal forte, secundário médio, estabilizador tracejado (como antes).
//  • Modo novo "Recuperação": pela última vez em que cada músculo foi PRINCIPAL nos registros (e a corrida
//    para as pernas, pela mesma regra da parte 58 — MM_PERNAS_CORRIDA). Recente (< 48 h), recuperando
//    (< 72 h, ou < 96 h depois de 10+ séries), descansado. É estimativa, não diagnóstico, e o texto diz isso.
// Nenhum músculo é marcado sem registro: o mapeamento dos exercícios (mmMusculosDe) não muda.
// ============================================================================================
const RC29_MM_INT = ['#7a3a33', '#b5513f', '#e8684c'];                  // escuro: 1–5 · 6–11 · 12+
const RC29_MM_INT_CLARO = ['#f2b8a8', '#e57f63', '#c9452c'];
const RC29_MM_REC = { recente:'#e8684c', recuperando:'#e2a43a', descansado:'#4fae84' };
function _rc29MmEscala(){ return _mmTemaClaro() ? RC29_MM_INT_CLARO : RC29_MM_INT; }

// ---------- 1. desenho ----------
(function(){
  try{
    const troca = (lista, m, novo)=>{ const i = lista.findIndex(p=>p.m === m); if(i >= 0) lista[i] = Object.assign({}, lista[i], novo); };
    // peitoral maior em leque, inserindo sob o deltoide (o desenho feminino "pf" continua o mesmo)
    troca(MM_FRENTE, 'peito', { p:[[98.8,80],[90,78.5],[80,80],[71,84],[64,91.5],[61.5,99],[63.5,107],[67.5,116],[74.5,124.5],[84,129.5],[93,130.5],[98.8,128]] });
    // deltoide: capuz arredondado do ombro
    troca(MM_FRENTE, 'deltoide', { p:[[68.5,80.5],[60,81.5],[53,85.5],[48.5,93],[46,104],[47,115],[50.5,121.5],[55,114],[59,104.5],[63.5,95.5],[69,87.5]] });
    // bíceps: ventre fusiforme
    troca(MM_FRENTE, 'biceps', { p:[[60,113],[55,116],[50,124],[46.5,135],[44.5,147],[44.8,157],[47.5,163.5],[52,160],[56,150.5],[59,138],[61,125]] });
    // oblíquo externo: uma peça das costelas à crista ilíaca
    for(let i = MM_FRENTE.length - 1; i >= 0; i--) if(MM_FRENTE[i].m === 'obliquos') MM_FRENTE.splice(i, 1);
    const iAbd = MM_FRENTE.map(p=>p.m).lastIndexOf('abdomen');
    MM_FRENTE.splice(iAbd + 1, 0, { m:'obliquos', g:'tronco', p:[[87.8,131],[80.5,130],[76,137.5],[72.5,149],[69.5,162],[67,176],[65.5,190],[69.5,199.5],[78.5,206],[88,211],[88.6,193],[88.2,170],[88,150]] });
    // quadríceps: vasto lateral, reto femoral e vasto medial (gota), na ordem em que estavam
    const qs = MM_FRENTE.map((p, i)=>p.m === 'quadriceps' ? i : -1).filter(i=>i >= 0);
    const Q = [
      [[69,211],[64.5,225],[62.5,245],[63,267],[66,288],[70.5,302],[76,309.5],[78,296],[76.5,272],[75.5,248],[76,228],[73.5,214]],
      [[80,206],[77,221],[76.5,243],[78,265],[81,285],[85,297.5],[88.5,288],[89.5,264],[88.5,240],[86,220],[83,208]],
      [[92,262],[89.3,276],[88.2,292],[90,304.5],[95.5,310],[98.2,298],[98.6,282],[96.6,268]]
    ];
    qs.forEach((i, k)=>{ if(Q[k]) MM_FRENTE[i] = Object.assign({}, MM_FRENTE[i], { p:Q[k] }); });
    // sartório: faixa estreita cruzando a coxa (estrutura, sem toque), desenhada antes das peças da coxa
    if(qs.length && !MM_FRENTE.some(p=>p.sart)) MM_FRENTE.splice(qs[0], 0, { m:null, g:'perna', sart:1, p:[[70,203],[77.5,206.5],[85.5,220],[91.5,238],[96,256],[97.5,263],[94,262],[89,246],[83,230],[75.5,214]] });
    // costas: infraespinal/redondo sobre a escápula; grande dorsal em "V"
    troca(MM_COSTAS, 'costas', { p:[[72.5,91],[66.5,98.5],[65,109.5],[69,119],[78.5,120.5],[85.5,112.5],[86.5,100.5],[80.5,92.5]] });
    troca(MM_COSTAS, 'dorsal', { p:[[64.5,121],[64.2,135],[66.5,152],[68.5,168],[72,180.5],[80,189],[93.5,197],[95.2,180],[93,156],[89,134],[83.5,122.5],[73,121.5]] });
    // peças um pouco maiores: encostam umas nas outras e a costura entre elas fica fina (antes sobrava o fundo escuro)
    Object.assign(MM_INFLA, { perna:[1.13,1.04], tronco:[1.09,1.04], braco:[1.14,1.03] });
    Object.keys(_mmCache).forEach(k=>{ delete _mmCache[k]; });
  }catch(e){ console.log('mapa (desenho rc29):', e); }
})();
// proporção atlética: ombros e tórax mais largos, cintura igual, coxas e panturrilhas um pouco mais cheias,
// braços mais encorpados e afastados acompanhando o ombro. Vale para silhueta, peças e fibras (tudo passa por
// _mmWarp), para os três desenhos (masculino, feminino e neutro). Cabeça e pescoço não mudam.
const RC29_PROP = [[0,1],[64,1],[82,1.1],[132,1.1],[165,1],[200,1],[232,1.045],[290,1.045],[318,1],[336,1.06],[372,1.06],[396,1],[440,1]];
function rc29Prop(y){ const P = RC29_PROP; for(let i = 1; i < P.length; i++){ if(y <= P[i][0]){ const [y0, f0] = P[i-1], [y1, f1] = P[i]; const u = (y - y0)/(y1 - y0); const s = u*u*(3 - 2*u); return f0 + (f1 - f0)*s; } } return 1; }
(function(){
  const _w = window._mmWarp; if(typeof _w !== 'function') return;
  window._mmWarp = function(pts, t, g){
    const r = _w.apply(this, arguments);
    if(g === 'braco' || g === 'mao'){
      const dx0 = (100 - 63)*(1 - _mmFator(88, t)), SH = (100 - 63)*(rc29Prop(88) - 1);
      return r.map(([x,y])=>{ const e = 53.5 - (y - 90)*0.17 + dx0; return [e - SH + (x - e)*1.12, y]; });
    }
    return r.map(([x,y])=>[100 + (x - 100)*rc29Prop(y), y]);
  };
})();
// fibras (metade direita; o lado esquerdo é espelhado) e o grupo de deformação de cada uma
const RC29_FIB_FRENTE = [
  ['tronco', [[96.5,86],[71,92.5]]], ['tronco', [[96.5,94],[68.5,97]]], ['tronco', [[96.5,102],[67,101]]], ['tronco', [[96.5,110],[67.5,105]]], ['tronco', [[95,118],[69,109]]], ['tronco', [[91,126],[71,113]]],
  ['braco', [[63.5,86.5],[55,114]]], ['braco', [[57.5,84],[49.5,104]]],
  ['braco', [[58,119],[51.5,138],[47.5,158]]],
  ['braco', [[44,168],[33,216]]],
  ['tronco', [[75,143],[87,153]]], ['tronco', [[71.5,157],[87,167]]], ['tronco', [[69,171],[87,181]]], ['tronco', [[67.5,185],[86,196]]],
  ['perna', [[83,213],[83.5,252],[85.5,292]]], ['perna', [[70,224],[67.5,262],[71.5,298]]], ['perna', [[95.5,222],[93.5,250]]],
  ['perna', [[76,334],[78.5,390]]], ['perna', [[89,334],[90.5,372]]]
];
const RC29_FIB_COSTAS = [
  ['tronco', [[100,72],[77,80]]], ['tronco', [[100,90],[73,86.5]]], ['tronco', [[100,110],[79,96]]], ['tronco', [[100,130],[87,112]]],
  ['tronco', [[70,105],[85,104]]], ['tronco', [[69,114],[83,113]]],
  ['tronco', [[92,190],[68.5,127]]], ['tronco', [[94,172],[67,141]]], ['tronco', [[87,192],[70,160]]],
  ['braco', [[57,121],[51.5,160]]], ['braco', [[53,96],[61,106]]],
  ['perna', [[97,212],[72,236]]], ['perna', [[97.5,229],[78,245]]],
  ['perna', [[72,250],[71,296]]], ['perna', [[90,256],[89,302]]],
  ['perna', [[78,330],[78.5,366]]], ['perna', [[90.5,330],[90.5,368]]]
];
const _rc29MmCache = {}; let _rc29MmN = 0;
(function(){
  const _c = window.mmCorpoSVG; if(typeof _c !== 'function') return;
  window.mmCorpoSVG = function(vista, sexo){
    const k = vista + (sexo || 'n'); if(_rc29MmCache[k]) return _rc29MmCache[k].replace(/rc29mm§/g, 'rc29mm' + (++_rc29MmN) + '_');
    let s = _c.apply(this, arguments);
    try{
      const t = _mmT(sexo), costas = vista === 'costas';
      const linha = pts=>{ const a = pts.map(([x,y])=>`${x.toFixed(1)} ${y.toFixed(1)}`); return 'M' + a.join('L'); };
      let fib = '';
      (costas ? RC29_FIB_COSTAS : RC29_FIB_FRENTE).forEach(([g, pts])=>{ const w = _mmWarp(pts, t, g); fib += linha(w) + linha(_mmEsp(w)); });
      const id = 'rc29mm§' + k;
      const luz = `<defs><linearGradient id="${id}h" x1="0" x2="1" y1="0" y2="0"><stop offset="0" stop-color="#000" stop-opacity=".22"/><stop offset=".3" stop-color="#000" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity=".07"/><stop offset=".7" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".22"/></linearGradient>
        <radialGradient id="${id}r" cx=".42" cy=".34" r=".78"><stop offset="0" stop-color="#fff" stop-opacity=".20"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/><stop offset=".82" stop-color="#000" stop-opacity=".12"/><stop offset="1" stop-color="#000" stop-opacity=".34"/></radialGradient>
        <linearGradient id="${id}v" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".10"/><stop offset=".45" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".16"/></linearGradient></defs>`;
      // volume de cada músculo: o mesmo contorno por cima, com luz no alto e sombra nas bordas (gradiente que se
      // ajusta à caixa de cada peça). Funciona com qualquer cor de preenchimento e não recebe toque.
      let vol = '';
      s.replace(/<path class="mm-(?:m|est|ext)"(?: data-m="\w+")? d="([^"]+)"\/>/g, (_, d)=>{ vol += `<path class="mm-vol" d="${d}" fill="url(#${id}r)"/>`; return _; });
      // RC 36.32: a luz leva o próprio recorte da silhueta. De frente o último grupo do desenho é o rosto, fora do recorte,
      // e a luz aparecia como um retângulo cinza atrás do corpo.
      const rec = (s.match(/clip-path="url\(#[^)]+\)"/) || [''])[0];
      const extra = vol + `<path class="mm-fib" d="${fib}"/>` + (rec ? `<rect class="mm-luz" ${rec} x="12" y="2" width="176" height="434" fill="url(#${id}h)"/><rect class="mm-luz" ${rec} x="12" y="2" width="176" height="434" fill="url(#${id}v)"/>` : '');
      // dentro do grupo recortado pela silhueta, depois das peças (as fibras e a luz não recebem toque)
      const i = s.lastIndexOf('</g>');
      if(i > 0) s = s.slice(0, i) + extra + s.slice(i);
      s = s.replace(/(<svg class="mm-svg"[^>]*>)/, '$1' + luz);
    }catch(e){ console.log('mapa (fibras):', e); }
    _rc29MmCache[k] = s;
    return s.replace(/rc29mm§/g, 'rc29mm' + (++_rc29MmN) + '_');
  };
})();

// ---------- 2. recuperação (só com o que está nos registros) ----------
function rc29MmRecuperacao(){
  const out = {}; const agora = Date.now();
  try{
    const porDia = {};   // k → { dia → séries como principal }
    Object.entries(state.progress || {}).forEach(([id, arr])=>{
      const ex = _mmExDoBanco(id); if(!ex) return; const m = mmMusculosDe(ex);
      (arr || []).forEach(p=>{
        const n = (p.sets || []).length; if(!n || !p.date) return;
        m.prim.forEach(k=>{ const d = mtDia0(p.date); porDia[k] = porDia[k] || {}; const r = porDia[k][d] = porDia[k][d] || { n:0, at:0 }; r.n += n; r.at = Math.max(r.at, p.date); });
      });
    });
    Object.keys(porDia).forEach(k=>{ const ult = Object.values(porDia[k]).reduce((a, x)=>x.at > a.at ? x : a); out[k] = { at:ult.at, series:ult.n, fonte:'musculacao' }; });
    const R = (((state.modules.run || {}).history) || []).filter(x=>x && x.at && (!x.activity || x.activity === 'corrida') && !(typeof mtAtvInvalida === 'function' && mtAtvInvalida(x)));
    if(R.length){
      const ult = R.reduce((a, x)=>x.at > a.at ? x : a);
      Object.keys(MM_PERNAS_CORRIDA).forEach(k=>{ if(!out[k] || ult.at > out[k].at) out[k] = { at:ult.at, series:0, km:+ult.distance || 0, fonte:'corrida' }; });
    }
  }catch(e){}
  Object.keys(MM_INFO).forEach(k=>{
    const x = out[k];
    if(!x){ out[k] = { st:'sem' }; return; }
    const h = (agora - x.at) / 3600000, lim = x.series >= 10 ? 96 : 72;
    x.horas = h; x.st = h < 48 ? 'recente' : h < lim ? 'recuperando' : 'descansado';
  });
  return out;
}
function rc29DiasSemTreinar(){
  try{ const H = mtAllHist(); if(!H.length) return null; const ult = H[H.length - 1].at; return Math.max(0, Math.round((mtDia0() - mtDia0(ult)) / DIA_MS)); }catch(e){ return null; }
}
// o modo "Recuperação" não tem papéis de treino
(function(){ const _p = window._mmPapeis; if(typeof _p === 'function') window._mmPapeis = function(){ if(_mm.modo === 'recup') return {}; return _p.apply(this, arguments); }; })();
mtGancho('mmAbrir', { depois(){
  try{
    const m = document.querySelector('#mm-jan .mm-modos'); if(!m || m.querySelector('[data-modo="recup"]')) return;
    const b = document.createElement('button'); b.type = 'button'; b.setAttribute('role', 'tab'); b.dataset.modo = 'recup'; b.setAttribute('onclick', "mmModo('recup')"); b.textContent = 'Recuperação';
    const livre = m.querySelector('[data-modo="livre"]'); m.insertBefore(b, livre);
  }catch(e){}
}});

// ---------- 3. cor por intensidade e modo Recuperação ----------
const _RC29_REC_TX = { recente:'treinado há menos de 48 h', recuperando:'recuperando', descansado:'descansado', sem:'sem registro' };
mtGancho('mmPintar', { depois(){
  try{
    const jan = $('mm-jan'), palco = $('mm-palco'); if(!jan || !palco) return;
    const E = _rc29MmEscala(), modo = _mm.modo;
    jan.querySelectorAll('.mm-modos button').forEach(b=>{ const on = b.dataset.modo === modo; b.classList.toggle('on', on); b.setAttribute('aria-selected', on); });
    let topo = jan.querySelector('.rc29-mm-topo'); if(topo) topo.remove();
    if(modo === 'recup'){
      const R = rc29MmRecuperacao();
      palco.querySelectorAll('.mm-m').forEach(el=>{ const x = R[el.dataset.m] || { st:'sem' }; el.classList.remove('prim', 'sec', 'est'); el.style.fill = x.st === 'sem' ? '' : RC29_MM_REC[x.st]; el.style.fillOpacity = ''; el.style.stroke = ''; });
      const ks = Object.keys(MM_INFO), desc = ks.filter(k=>R[k].st === 'descansado' || R[k].st === 'sem').length, dias = rc29DiasSemTreinar();
      $('mm-sub').textContent = 'Estimativa pelos seus registros';
      palco.insertAdjacentHTML('beforebegin', `<div class="rc29-mm-topo"><div><b>${dias == null ? '—' : dias}</b><span>${dias === 1 ? 'dia sem treinar' : 'dias sem treinar'}</span></div><div><b>${desc}</b><span>músculos descansados</span></div></div>`);
      $('mm-leg').innerHTML = ['recente', 'recuperando', 'descansado'].map(s=>`<span><i class="lg" style="background:${RC29_MM_REC[s]}"></i>${_RC29_REC_TX[s]}</span>`).join('') + '<span class="mm-mute">Depende também do volume, do sono e da sua experiência.</span>';
      const ord = { recente:0, recuperando:1, descansado:2, sem:3 };
      const lista = ks.filter(k=>R[k].st !== 'sem').sort((a, b)=>ord[R[a].st] - ord[R[b].st] || R[b].at - R[a].at);
      const quando = x=>{ const d = Math.round((mtDia0() - mtDia0(x.at)) / DIA_MS); return d === 0 ? 'hoje' : d === 1 ? 'ontem' : `há ${d} dias`; };
      $('mm-chips').innerHTML = lista.length ? lista.map(k=>`<button type="button" class="mm-chip ${_mm.sel === k ? 'sel' : ''}" onclick="mmSel('${k}')"><i style="--c:${RC29_MM_REC[R[k].st]}"></i>${_mmCurto(k).replace(/^./, c=>c.toUpperCase())} <small>${quando(R[k])}${R[k].fonte === 'corrida' ? ' · corrida' : ''}</small></button>`).join('')
        : '<span class="mm-mute">Ainda não há séries registradas para estimar a recuperação.</span>';
      return;
    }
    const S = modo === 'semana' ? mmSeriesSemana() : null;
    const nivel = v=>v >= 12 ? 2 : v >= 6 ? 1 : 0;
    palco.querySelectorAll('.mm-m').forEach(el=>{
      const k = el.dataset.m;
      if(modo === 'livre'){ if(_mm.sel === k) el.style.fill = E[2]; return; }
      if(el.classList.contains('prim') || el.classList.contains('sec')){
        el.style.fill = S ? E[nivel(S[k] || 0)] : el.classList.contains('prim') ? E[2] : E[1];
        el.style.fillOpacity = 1;
      }
      if(el.classList.contains('est')) el.style.stroke = E[2];
    });
    jan.querySelectorAll('#mm-chips .mm-chip').forEach(c=>{
      const k = (/mmSel\('([^']+)'\)/.exec(c.getAttribute('onclick') || '') || [])[1]; if(!k) return; const i = c.querySelector('i'); if(!i) return;
      i.style.setProperty('--c', modo === 'livre' ? E[2] : S ? E[nivel(S[k] || 0)] : c.classList.contains('sec') ? E[1] : E[2]);
    });
    const leg = $('mm-leg');
    if(S) leg.innerHTML = `<span class="rc29-mm-escala"><i style="background:${E[0]}"></i>1–5<i style="background:${E[1]}"></i>6–11<i style="background:${E[2]}"></i>12+ séries</span><span class="mm-mute">secundário conta meia série</span>`;
    else if(modo !== 'livre') leg.querySelectorAll('.lg').forEach(l=>{ if(l.classList.contains('prim')) l.style.background = E[2]; else if(l.classList.contains('sec')) l.style.background = E[1]; else if(l.classList.contains('est')){ l.style.background = 'none'; l.style.border = `1.5px dashed ${E[2]}`; } });
  }catch(e){ console.log('mapa (cores rc29):', e); }
}});
// ficha do músculo: o ponto de cor segue a escala
mtGancho('mmFicha', { depois(){ try{ const i = document.querySelector('#mm-ficha .mm-f-t i'); if(i) i.style.setProperty('--c', _mm.modo === 'recup' ? (RC29_MM_REC[(rc29MmRecuperacao()[_mm.sel] || {}).st] || 'var(--mm-base)') : _rc29MmEscala()[2]); }catch(e){} } });

(function(){ if(document.getElementById('rc29-mapa-css')) return; const s = document.createElement('style'); s.id = 'rc29-mapa-css';
s.textContent = `
.mm-jan{--mm-corpo:#44444e;--mm-base:#5b5b66;--mm-linha:#1b1b21;--mm-cabelo:#2e2d33;--mm-fib:rgba(0,0,0,.38)}
.mm-jan.mm-claro,.mm-entrada.mm-claro{--mm-corpo:#d3d4da;--mm-base:#e4e5ea;--mm-linha:#8d8f98;--mm-cabelo:#a9a7ad;--mm-fib:rgba(60,40,40,.28)}
.mm-entrada{--mm-corpo:#44444e;--mm-base:#5b5b66;--mm-linha:#1b1b21;--mm-fib:rgba(0,0,0,.38)}
.mm-svg .mm-fib{fill:none;stroke:var(--mm-fib);stroke-width:.55;stroke-linecap:round;pointer-events:none}
.mm-svg .mm-luz,.mm-svg .mm-vol{pointer-events:none}
.mm-svg .mm-m,.mm-svg .mm-est,.mm-svg .mm-ext{stroke-width:.7}
.mm-svg .mm-m{transition:fill .2s,fill-opacity .15s,opacity .15s}
.rc29-mm-topo{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:2px 0 6px}
.rc29-mm-topo>div{padding:6px 10px;border-radius:12px;background:var(--surface);border:1px solid var(--border);text-align:center}
.rc29-mm-topo b{display:block;font-size:20px;font-weight:900;line-height:1.1;color:var(--text-strong,var(--text))}
.rc29-mm-topo span{font-size:12px;color:var(--text-dim);font-weight:600}
.rc29-mm-escala{display:inline-flex;align-items:center;gap:5px}.rc29-mm-escala i{width:12px;height:12px;border-radius:3px;margin-left:6px}
.mm-modos{flex-wrap:wrap}
`; document.head.appendChild(s); })();

Object.assign(window, { rc29MmRecuperacao, rc29DiasSemTreinar });
