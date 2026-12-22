// =====================================================================
// 96. RC 18 — Etapa 2: compartilhamento
// ---------------------------------------------------------------------
// Tudo pela Central (parte 26). Nada aqui muda registros, histórico, volume ou evolução: as opções
// trabalham numa CÓPIA dos dados do card, só na hora de desenhar a imagem.
//  • Musculação — "Cargas no card": Mostrar tudo · Sem pesos · Só a divisão (A, B, C… + grupos) ·
//    Exercícios sem carga (nome e número de séries). Preferência no aparelho (mt_share_cargas).
//  • Corrida e caminhada — "Mostrar ritmo (pace)": desligado, saem ritmo e velocidade (um revela o outro) e
//    os outros números sobem para o lugar, sem espaço vazio. Preferência no aparelho (mt_share_pace).
//  • Estilo "Mapa" (corrida, caminhada, bike): mapa estilizado no fundo, meio transparente.
//      com GPS (percurso do arquivo importado, deste aparelho ou da conta): o trajeto VERDADEIRO, enquadrado
//      sozinho, com início e fim marcados (um marcador só quando a volta termina onde começou);
//      sem GPS: ruas abstratas, sem nenhum trajeto, e a legenda "Mapa ilustrativo" (nada é inventado).
//  • Estilos de temporada, escolhidos à mão (nunca trocam o estilo habitual sozinhos):
//      Natal (1º/11 a 26/12): verde-pinheiro, dourado champanhe, poucas estrelas e um fio de luzes fino;
//      Ano Novo (27/12 a 2/1): azul-noite, champanhe e prata, brilho discreto e o ano da virada ao fundo.
//    Com foto, os dois viram uma moldura fina nas bordas (o rosto/a foto continuam livres).
//    Fora da temporada o estilo some da lista; a preferência guardada não é apagada e o card usa o Escuro.
// Proporções e formatos (Stories 9:16, Feed 4:5, Quadrado 1:1) não mudam.
// =====================================================================
const MTS_CARGAS = { tudo:'Mostrar tudo', sem:'Sem pesos', divisao:'Só a divisão', nomes:'Exercícios sem carga' };
const MTS_ESPECIAIS = { mapa:'Mapa', natal:'Natal', anonovo:'Ano Novo' };
function _mtsEhRun(d){ return !!d && ['corrida','caminhada','bike'].includes(d.tipo); }
function mtsEstilosDisponiveis(d){
  const L = [];
  if(_mtsEhRun(d)) L.push('mapa');
  try{ if(typeof natalTemporada === 'function' && natalTemporada()) L.push('natal'); }catch(e){}
  try{ if(typeof anoNovoTemporada === 'function' && anoNovoTemporada()) L.push('anonovo'); }catch(e){}
  return L;
}
// lista de estilos da tela: os de sempre + os que valem para ESTE card agora
mtGancho('mtsAbrir', { antes(d){
  try{
    Object.keys(MTS_ESPECIAIS).forEach(k=>{ delete MTS_ESTILOS[k]; });
    mtsEstilosDisponiveis(d).forEach(k=>{ MTS_ESTILOS[k] = MTS_ESPECIAIS[k]; });
    MTS.cargas = _mtsPref('cargas', 'sem'); if(!MTS_CARGAS[MTS.cargas]) MTS.cargas = 'sem';   // RC 36.3: cargas só aparecem se a pessoa escolher
    MTS.pace = _mtsPref('pace', '1') !== '0';
    MTS.semKm = _mtsPref('semkm', '1') !== '0'; MTS.semTempo = _mtsPref('semtempo', '1') !== '0';   // RC 19: card da semana
  }catch(e){ console.log('central (estilos):', e); }
}});
// estilo guardado que não vale para este card (fora da temporada, ou "Mapa" num treino de musculação): usa o
// padrão SÓ nesta abertura — a preferência fica como estava
if(typeof window._mtsPref === 'function'){
  const _mtsPrefRC17 = window._mtsPref;
  window._mtsPref = function(k, padrao){
    const v = _mtsPrefRC17.apply(this, arguments);
    if(k === 'estilo' && !MTS_ESTILOS[v]) return padrao;
    return v;
  };
}
// opções da tela (privacidade do card)
mtGancho('mtsAbrir', { depois(d){
  try{
    const mi = $('modal-inner'); if(!mi || !d || mi.querySelector('#mts-priv-op')) return;
    const ref = mi.querySelector('.mts-acoes'); if(!ref) return;
    let html = '';
    if(d.tipo === 'musculacao'){
      html = `<div class="mts-sec">Cargas no card</div><div class="mts-chips" role="radiogroup" aria-label="Cargas no card">${Object.entries(MTS_CARGAS).map(([k,v])=>`<button type="button" role="radio" aria-checked="${k===MTS.cargas}" class="${k===MTS.cargas?'on':''}" onclick="mtsCargas('${k}')">${v}</button>`).join('')}</div>
        <div class="mts-nota">Muda só a imagem. Seus registros, o histórico e a evolução continuam com as cargas.</div>`;
      if(MTS.cargas !== 'tudo'){ const vol = [...mi.querySelectorAll('.mts-nome')].find(l=>/volume/i.test(l.textContent)); if(vol){ vol.hidden = true; const n = vol.nextElementSibling; if(n && n.classList.contains('mts-nota')) n.hidden = true; } }
    } else if(d.tipo === 'corrida' || d.tipo === 'caminhada'){
      html = `<label class="mts-nome"><input type="checkbox" ${MTS.pace?'checked':''} onchange="mtsPace(this.checked)"> Mostrar ritmo (pace)</label>
        <div class="mts-nota">Desligado, o card não mostra ritmo nem velocidade. O registro continua completo.</div>`;
    } else if(d.tipo === 'semana'){
      // RC 19: o card da semana mostra contagem, distância e tempo (nunca mostrou cargas nem ritmo)
      html = `<div class="mts-sec">O que mostrar</div>
        <label class="mts-nome"><input type="checkbox" ${MTS.semKm?'checked':''} onchange="mtsSemana('km', this.checked)"> Distâncias (km)</label>
        <label class="mts-nome"><input type="checkbox" ${MTS.semTempo?'checked':''} onchange="mtsSemana('tempo', this.checked)"> Tempos de treino</label>
        <div class="mts-nota">Desligados, o card mostra só quantos treinos e quais foram. Cargas e ritmo nunca aparecem no card da semana. Seus registros continuam completos.</div>`;
    }
    if(MTS.estilo === 'mapa' && !(d.rota && d.rota.length > 1)) html += `<div class="mts-nota">Sem GPS nesta atividade: o fundo é um mapa ilustrativo, sem percurso.</div>`;
    if(!html) return;
    const box = document.createElement('div'); box.id = 'mts-priv-op'; box.innerHTML = html; ref.before(box);
  }catch(e){ console.log('central (opções):', e); }
}});
function mtsCargas(k){ if(!MTS_CARGAS[k]) return; MTS.cargas = k; _mtsSalvaPref('cargas', k); mtsAbrir(MTS.d, MTS.classico); }
function mtsPace(on){ MTS.pace = !!on; _mtsSalvaPref('pace', on ? '1' : '0'); mtsDesenhaPrev(); }
function mtsSemana(k, on){ if(k === 'km'){ MTS.semKm = !!on; _mtsSalvaPref('semkm', on ? '1' : '0'); } else { MTS.semTempo = !!on; _mtsSalvaPref('semtempo', on ? '1' : '0'); } mtsDesenhaPrev(); }

// dados que a privacidade precisa (exercícios e divisão; todos os números da corrida antes do corte em 3)
if(typeof window.mtsDeHistorico === 'function'){
  const _mtsDeHistE2 = window.mtsDeHistorico;
  window.mtsDeHistorico = function(x){
    const d = _mtsDeHistE2.apply(this, arguments);
    try{
      if(!d || !x) return d;
      if(d.tipo === 'musculacao'){
        d._exs = (x.exercisesDone||[]).map(e=>({ nome:_mtsSemEmoji(e.name||''), series:+e.sets||0 })).filter(e=>e.nome);
        const m = String(x.name||'').match(/Treino\s+([A-Z0-9]{1,2})\b/); d._letra = m ? m[1] : (/^[A-Z]$/.test(String(x.id||'')) ? x.id : '');
      } else if(d.tipo === 'corrida' || d.tipo === 'caminhada'){
        const km = +x.distance || 0, dur = +x.duration || 0; const I = x.imp || {}; const t = _mtsDur(dur); const L = [];
        if(km) L.push({ l:'Tempo', v:t.v, u:t.u });
        const p = _mtsPace(dur, km) || (x.pace ? String(x.pace).replace(/\/?km$/,'') : null); if(p) L.push({ l:'Ritmo médio', v:p, u:'/km', _pace:1 });
        if(I.fcMed) L.push({ l:'FC média', v:String(I.fcMed), u:'bpm' });
        if(km && dur) L.push({ l:'Velocidade', v:_mtsN(km/(dur/60),1), u:'km/h', _pace:1 });
        if(x.elev || x.elevacao || I.subida) L.push({ l:'Subida', v:_mtsN(x.elev||x.elevacao||I.subida), u:'m' });
        if(I.kcal) L.push({ l:'Calorias', v:_mtsN(I.kcal), u:'kcal' });
        if(!km && dur) L.unshift({ l:'Tempo', v:t.v, u:t.u });
        d._numsRun = L; d._comKm = !!km;
      }
    }catch(e){ console.log('card (dados extras):', e); }
    return d;
  };
}
// cópia dos dados do card com as escolhas de privacidade aplicadas (o original nunca muda)
function mtsAplicaPrivacidade(d, o){   // RC 19: também o card da semana (distâncias e tempos)
  if(!d) return d;
  const c = Object.assign({}, d);
  if(d.tipo === 'musculacao' && o && o.cargas && o.cargas !== 'tudo'){
    c._volTxt = ''; c._descBase = ''; c.desc = '';
    if(o.cargas === 'divisao'){
      c.hero = d._letra ? { v:d._letra, u:'divisão do treino' } : { v:String((d.extra||[]).length || ''), u:(d.extra||[]).length === 1 ? 'grupo muscular' : 'grupos musculares' };
      if(!c.hero.v) c.hero = null;
      c.nums = []; c.lista = null;
    } else if(o.cargas === 'nomes'){
      const exs = d._exs || [];
      c.lista = exs.map(e=>({ dia: e.series ? `${e.series} ${e.series === 1 ? 'série' : 'séries'}` : '', txt:e.nome }));
      c.nums = (d.nums||[]).filter(n=>!/carga|volume|kg/i.test(n.l + ' ' + n.u));
    } else c.nums = (d.nums||[]).filter(n=>!/carga|volume/i.test(n.l) && n.u !== 'kg' && n.u !== 't');
  }
  if((d.tipo === 'corrida' || d.tipo === 'caminhada') && o && o.pace === false){
    const todos = (d._numsRun || d.nums || []).filter(n=>!n._pace && !/ritmo|pace|velocidade/i.test(n.l));
    c.nums = (d._comKm ? todos : todos.slice(1)).slice(0, 3);
    if(c.hero && /\//.test(String(c.hero.u||''))) c.hero = null;
    c.titulo = String(d.titulo||'').replace(/\s*[@·-]?\s*\d{1,2}:\d{2}\s*(min)?\s*\/\s*km/gi, '').trim() || d.titulo;
  }
  if(d.tipo === 'semana' && o && (o.semKm === false || o.semTempo === false)){   // RC 19
    c.nums = (d.nums||[]).filter(n=>!(o.semKm === false && /dist/i.test(n.l)) && !(o.semTempo === false && /tempo/i.test(n.l)));
    c.lista = (d.lista||[]).map(it=>{ if(!it || it._nome == null) return it;
      const det = [o.semKm === false ? '' : it._km, o.semTempo === false ? '' : it._tempo].filter(Boolean).join(' · ');
      return Object.assign({}, it, { txt: it._nome + (det ? ' · ' + det : '') }); });
  }
  return c;
}

// ---------- desenho ----------
// paleta dos estilos novos: sem foto, o fundo do desenho original fica transparente e o fundo especial entra por baixo
if(typeof window._mtsPaleta === 'function'){
  const _mtsPaletaRC17 = window._mtsPaleta;
  window._mtsPaleta = function(estilo, d, comFoto){
    if(!MTS_ESPECIAIS[estilo]) return _mtsPaletaRC17.apply(this, arguments);
    const P = _mtsPaletaRC17.call(this, 'escuro', d, comFoto);
    if(estilo === 'natal') Object.assign(P, { acc:'#e3c27a', txt:'#fbf7ee', dim:'rgba(251,247,238,.74)', linha:'rgba(227,194,122,.24)', painel:'rgba(6,20,14,.55)', marcaTxt:'#10241a' });
    if(estilo === 'anonovo') Object.assign(P, { acc:'#e9d29a', txt:'#f6f7fb', dim:'rgba(226,231,245,.74)', linha:'rgba(200,210,235,.22)', painel:'rgba(6,10,30,.55)', marcaTxt:'#0c1430' });
    if(estilo === 'mapa') Object.assign(P, { painel:'rgba(8,12,18,.62)' });
    if(!comFoto){ P.bg1 = 'rgba(0,0,0,0)'; P.bg2 = 'rgba(0,0,0,0)'; }
    return P;
  };
}
// o desenho de fundo por modalidade (barras, arcos) não entra por cima do mapa/temporada
if(typeof window._mtsPadrao === 'function'){
  const _mtsPadraoRC17 = window._mtsPadrao;
  window._mtsPadrao = function(x){ if(x && x.__mtsSemPadrao) return; return _mtsPadraoRC17.apply(this, arguments); };
}
function _mtsAleat(seed){ let s = (Math.abs(Math.floor(seed)) % 2147483646) + 1; return ()=>(s = s * 16807 % 2147483647) / 2147483647; }
function _mtsAreaTopo(W, H, fmt){ return { y0: W*0.17, y1: fmt === 'story' ? H*0.55 : fmt === 'feed' ? H*0.47 : H*0.42 }; }
function _mtsFundoMapa(x, W, H, d, P, fmt){
  const cor = P.acc; const rota = (d.rota && d.rota.length > 1) ? d.rota : null;
  const g = x.createLinearGradient(0, 0, W, H); g.addColorStop(0, '#0d1218'); g.addColorStop(1, '#141c26'); x.fillStyle = g; x.fillRect(0, 0, W, H);
  const rnd = _mtsAleat((d.data || 7) / 1000 + (rota ? rota.length : 3));
  // quarteirões e parques (formas suaves) — mapa estilizado, não cartográfico
  x.save(); x.globalAlpha = rota ? 0.55 : 0.45;
  for(let i=0;i<5;i++){ x.fillStyle = i % 2 ? 'rgba(80,160,120,.10)' : 'rgba(255,255,255,.035)'; const bx = rnd()*W, by = rnd()*H, bw = W*(0.12 + rnd()*0.2), bh = W*(0.08 + rnd()*0.18); _mtsRet(x, bx, by, bw, bh, W*0.02); x.fill(); }
  // rio
  x.strokeStyle = 'rgba(90,160,220,.16)'; x.lineWidth = W*0.03; x.lineCap = 'round'; x.beginPath(); const ry = H*(0.25 + rnd()*0.5); x.moveTo(-W*0.1, ry); x.bezierCurveTo(W*0.3, ry - H*0.12, W*0.6, ry + H*0.14, W*1.1, ry - H*0.05); x.stroke();
  // ruas: grade levemente girada; sem GPS ficam tracejadas (visual de ilustração)
  x.translate(W/2, H/2); x.rotate((rnd() - 0.5) * 0.5); x.translate(-W/2, -H/2);
  x.strokeStyle = 'rgba(255,255,255,.09)'; x.lineCap = 'butt';
  if(!rota) x.setLineDash([W*0.018, W*0.012]);
  for(let i=-3;i<14;i++){ x.lineWidth = W*(i % 4 === 0 ? 0.008 : 0.0035); const px = i*W*0.11 + rnd()*W*0.03; x.beginPath(); x.moveTo(px, -H*0.2); x.lineTo(px + W*0.06, H*1.2); x.stroke(); }
  for(let i=-3;i<24;i++){ x.lineWidth = W*(i % 5 === 0 ? 0.008 : 0.0035); const py = i*H*0.07 + rnd()*H*0.02; x.beginPath(); x.moveTo(-W*0.2, py); x.lineTo(W*1.2, py - H*0.03); x.stroke(); }
  x.restore();
  // percurso verdadeiro
  if(rota){
    const A = _mtsAreaTopo(W, H, fmt); const caixaW = W*0.84, caixaH = A.y1 - A.y0;
    const la = rota.map(p=>+p[0]), lo = rota.map(p=>+p[1]); const la0 = Math.min(...la), la1 = Math.max(...la), lo0 = Math.min(...lo), lo1 = Math.max(...lo);
    const k = Math.cos((la0+la1)/2*Math.PI/180); const w = Math.max(1e-6, (lo1-lo0)*k), h = Math.max(1e-6, la1-la0);
    const esc = Math.min(caixaW/w, caixaH/h); const ox = (W - w*esc)/2, oy = A.y0 + (caixaH - h*esc)/2;
    const pt = p=>[ox + (+p[1]-lo0)*k*esc, oy + (la1-(+p[0]))*esc];
    x.save(); x.lineJoin = 'round'; x.lineCap = 'round';
    x.strokeStyle = _mtsRgba(cor, .28); x.lineWidth = W*0.03; x.beginPath(); rota.forEach((p,i)=>{ const [a,b] = pt(p); i ? x.lineTo(a,b) : x.moveTo(a,b); }); x.stroke();
    x.strokeStyle = cor; x.lineWidth = W*0.011; x.shadowColor = _mtsRgba(cor, .6); x.shadowBlur = W*0.02; x.stroke(); x.restore();
    const [ax, ay] = pt(rota[0]), [zx, zy] = pt(rota[rota.length-1]); const perto = Math.hypot(ax-zx, ay-zy) < W*0.035;
    const marca = (px, py, c, txt, lado)=>{ x.save(); x.fillStyle = '#0d1218'; x.beginPath(); x.arc(px, py, W*0.02, 0, Math.PI*2); x.fill(); x.fillStyle = c; x.beginPath(); x.arc(px, py, W*0.013, 0, Math.PI*2); x.fill();
      x.font = `700 ${W*0.024}px Outfit, system-ui, sans-serif`; x.fillStyle = 'rgba(255,255,255,.88)'; x.textAlign = lado < 0 ? 'right' : 'left'; x.textBaseline = 'middle'; x.fillText(txt, px + lado*W*0.032, py); x.restore(); };
    if(perto) marca(ax, ay, '#3ecf8e', 'INÍCIO · FIM', ax > W*0.6 ? -1 : 1);
    else { marca(ax, ay, '#3ecf8e', 'INÍCIO', ax > zx ? 1 : -1); marca(zx, zy, '#ffffff', 'FIM', zx >= ax ? 1 : -1); }
  }
  // véu escuro onde ficam os números (legibilidade), mapa continua aparecendo atrás
  const v = x.createLinearGradient(0, H*0.38, 0, H); v.addColorStop(0, 'rgba(8,11,16,0)'); v.addColorStop(0.45, 'rgba(8,11,16,.72)'); v.addColorStop(1, 'rgba(8,11,16,.9)'); x.fillStyle = v; x.fillRect(0, H*0.38, W, H*0.62);
  const t = x.createLinearGradient(0, 0, 0, W*0.22); t.addColorStop(0, 'rgba(8,11,16,.7)'); t.addColorStop(1, 'rgba(8,11,16,0)'); x.fillStyle = t; x.fillRect(0, 0, W, W*0.22);
}
function _mtsEstrela(x, cx, cy, r, cor, a){ x.save(); x.globalAlpha = a == null ? 1 : a; x.fillStyle = cor; x.beginPath();
  for(let i=0;i<8;i++){ const ang = i*Math.PI/4 - Math.PI/2, rr = i % 2 ? r*0.28 : r; x.lineTo(cx + Math.cos(ang)*rr, cy + Math.sin(ang)*rr); } x.closePath(); x.fill(); x.restore(); }
function _mtsFioLuzes(x, W, y, cores, n, amp){
  x.save(); x.strokeStyle = 'rgba(227,194,122,.35)'; x.lineWidth = W*0.0022; x.beginPath();
  for(let i=0;i<=60;i++){ const px = W*i/60, py = y + Math.sin(i/60*Math.PI*3)*amp; i ? x.lineTo(px, py) : x.moveTo(px, py); } x.stroke();
  for(let i=0;i<n;i++){ const t = (i+0.5)/n, px = W*t, py = y + Math.sin(t*Math.PI*3)*amp + W*0.012; const c = cores[i % cores.length];
    const g = x.createRadialGradient(px, py, 0, px, py, W*0.018); g.addColorStop(0, _mtsRgba(c, .55)); g.addColorStop(1, _mtsRgba(c, 0)); x.fillStyle = g; x.beginPath(); x.arc(px, py, W*0.018, 0, Math.PI*2); x.fill();
    x.fillStyle = c; x.beginPath(); x.arc(px, py, W*0.0055, 0, Math.PI*2); x.fill(); }
  x.restore();
}
function _mtsFundoNatal(x, W, H){
  const g = x.createLinearGradient(0, 0, W*0.4, H); g.addColorStop(0, '#12352a'); g.addColorStop(1, '#06150f'); x.fillStyle = g; x.fillRect(0, 0, W, H);
  const rg = x.createRadialGradient(W*0.82, H*0.14, 0, W*0.82, H*0.14, W*0.7); rg.addColorStop(0, 'rgba(227,194,122,.20)'); rg.addColorStop(1, 'rgba(227,194,122,0)'); x.fillStyle = rg; x.fillRect(0, 0, W, H);
  _mtsFioLuzes(x, W, W*0.035, ['#f3d48a', '#fff4d6', '#e8b65a'], 13, W*0.012);
  // pinheiro geométrico em linha fina, canto superior direito
  x.save(); x.strokeStyle = 'rgba(227,194,122,.30)'; x.lineWidth = W*0.004; x.lineJoin = 'round'; const cx = W*0.84, top = W*0.2;
  [[0, 0.09], [0.07, 0.13], [0.15, 0.17]].forEach(([dy, half])=>{ x.beginPath(); x.moveTo(cx, top + dy*W); x.lineTo(cx - half*W, top + (dy + 0.12)*W); x.lineTo(cx + half*W, top + (dy + 0.12)*W); x.closePath(); x.stroke(); });
  x.beginPath(); x.moveTo(cx, top + 0.27*W); x.lineTo(cx, top + 0.31*W); x.stroke(); x.restore();
  _mtsEstrela(x, W*0.84, W*0.185, W*0.026, '#f3d48a', .95);
  const rnd = _mtsAleat(2512);
  for(let i=0;i<7;i++) _mtsEstrela(x, W*(0.08 + rnd()*0.6), W*(0.09 + rnd()*0.3), W*(0.006 + rnd()*0.008), '#fff4d6', .35 + rnd()*0.35);
  for(let i=0;i<26;i++){ x.fillStyle = `rgba(255,255,255,${.05 + rnd()*.08})`; x.beginPath(); x.arc(rnd()*W, rnd()*H*0.6, W*(0.002 + rnd()*0.003), 0, Math.PI*2); x.fill(); }
}
function _mtsFundoAnoNovo(x, W, H){
  const g = x.createLinearGradient(0, 0, W*0.3, H); g.addColorStop(0, '#111a3e'); g.addColorStop(1, '#050817'); x.fillStyle = g; x.fillRect(0, 0, W, H);
  const rg = x.createRadialGradient(W*0.78, H*0.16, 0, W*0.78, H*0.16, W*0.75); rg.addColorStop(0, 'rgba(233,210,154,.18)'); rg.addColorStop(1, 'rgba(233,210,154,0)'); x.fillStyle = rg; x.fillRect(0, 0, W, H);
  let ano = new Date().getFullYear(); try{ if(typeof anoDaVirada === 'function') ano = anoDaVirada(); }catch(e){}
  x.save(); x.font = `800 ${W*0.36}px Outfit, system-ui, sans-serif`; x.textAlign = 'right'; x.textBaseline = 'alphabetic';
  x.strokeStyle = 'rgba(233,210,154,.10)'; x.lineWidth = W*0.003; x.strokeText(String(ano), W*1.03, W*0.5); x.restore();
  // dois brilhos de fogos em traço fino (sem explosão colorida)
  [[0.8, 0.33, 0.12, '#e9d29a'], [0.6, 0.23, 0.065, '#c9d2ea']].forEach(([fx, fy, r, c])=>{ x.save(); x.strokeStyle = _mtsRgba(c, .55); x.lineWidth = W*0.0028; x.lineCap = 'round';
    for(let i=0;i<16;i++){ const a = i*Math.PI/8; x.beginPath(); x.moveTo(W*fx + Math.cos(a)*W*r*0.35, W*fy + Math.sin(a)*W*r*0.35); x.lineTo(W*fx + Math.cos(a)*W*r, W*fy + Math.sin(a)*W*r); x.stroke(); }
    x.fillStyle = c; x.beginPath(); x.arc(W*fx, W*fy, W*0.006, 0, Math.PI*2); x.fill(); x.restore(); });
  const rnd = _mtsAleat(3112);
  for(let i=0;i<9;i++) _mtsEstrela(x, W*(0.06 + rnd()*0.5), W*(0.07 + rnd()*0.32), W*(0.005 + rnd()*0.008), i % 2 ? '#e9d29a' : '#dfe5f5', .3 + rnd()*0.4);
}
// com foto: só uma moldura fina e brilhos nos cantos (não cobre a foto nem os dados)
function _mtsMolduraSazonal(x, W, H, est){
  const c = est === 'natal' ? '#e3c27a' : '#e9d29a'; const m = W*0.028;
  x.save(); x.strokeStyle = _mtsRgba(c, .75); x.lineWidth = W*0.0035; _mtsRet(x, m, m, W - m*2, H - m*2, W*0.03); x.stroke();
  x.strokeStyle = _mtsRgba(c, .35); x.lineWidth = W*0.0018; _mtsRet(x, m*1.5, m*1.5, W - m*3, H - m*3, W*0.026); x.stroke(); x.restore();
  if(est === 'natal') _mtsFioLuzes(x, W, m*0.55, ['#f3d48a', '#fff4d6'], 11, W*0.006);
  [[m*1.5, m*1.5], [W - m*1.5, m*1.5], [m*1.5, H - m*1.5], [W - m*1.5, H - m*1.5]].forEach(([px, py])=>_mtsEstrela(x, px, py, W*0.016, c, .95));
}
// legenda do mapa ilustrativo (canto de baixo, à esquerda; a assinatura fica à direita)
function _mtsLegendaMapa(x, W, H){ x.save(); x.font = `600 ${W*0.022}px Outfit, system-ui, sans-serif`; x.fillStyle = 'rgba(255,255,255,.55)'; x.textAlign = 'left'; x.fillText('Mapa ilustrativo · atividade sem GPS', W*0.075, H - W*0.075*0.75); x.restore(); }

if(typeof window.mtsDesenhar === 'function'){
  const _mtsDesenharRC17 = window.mtsDesenhar;
  window.mtsDesenhar = async function(cv, d, o){
    o = o || MTS;
    const d2 = mtsAplicaPrivacidade(d, o);
    const est = MTS_ESPECIAIS[o.estilo] && mtsEstilosDisponiveis(d).includes(o.estilo) ? o.estilo : (MTS_ESPECIAIS[o.estilo] ? 'escuro' : o.estilo);
    const o2 = Object.assign({}, o, { estilo: est });
    if(!MTS_ESPECIAIS[est]) return _mtsDesenharRC17.call(this, cv, d2, o2);
    if(o.foto){
      await _mtsDesenharRC17.call(this, cv, Object.assign({}, d2, est === 'mapa' ? {} : {}), o2);
      if(est !== 'mapa') _mtsMolduraSazonal(cv.getContext('2d'), cv.width, cv.height, est);
      return cv;
    }
    // sem foto: o desenho do app (textos, números, marca) numa camada transparente, por cima do fundo especial
    const A = document.createElement('canvas'); const ax = A.getContext('2d'); ax.__mtsSemPadrao = true;
    const d3 = est === 'mapa' ? Object.assign({}, d2, { rota:null }) : d2;
    await _mtsDesenharRC17.call(this, A, d3, o2);
    cv.width = A.width; cv.height = A.height; const x = cv.getContext('2d'); const W = A.width, H = A.height;
    const P = window._mtsPaleta(est, d2, false);
    if(est === 'mapa') _mtsFundoMapa(x, W, H, d2, P, o.fmt); else if(est === 'natal') _mtsFundoNatal(x, W, H); else _mtsFundoAnoNovo(x, W, H);
    x.drawImage(A, 0, 0);
    if(est === 'mapa' && !(d2.rota && d2.rota.length > 1)) _mtsLegendaMapa(x, W, H);
    return cv;
  };
}

(function(){ if(document.getElementById('rc18-e2-css')) return; const s = document.createElement('style'); s.id = 'rc18-e2-css';
s.textContent = `#mts-priv-op{margin-top:2px}
#mts-priv-op .mts-nota,.mts-nota{font-size:12px;line-height:1.4;color:var(--text-mute);margin:6px 2px 0}
#mts-priv-op .mts-chips{margin-top:2px}`;
document.head.appendChild(s); })();
Object.assign(window, { MTS_CARGAS, mtsCargas, mtsPace, mtsSemana, mtsAplicaPrivacidade, mtsEstilosDisponiveis });
