// ============================================================================================
// RC 34 · Item 1 — MAPA MUSCULAR 360°
//  a) Rotação contínua: arrastar gira frente → lado → costas → lado → frente, com botões
//     ◀ ▶ e inércia suave. O toque no músculo funciona em qualquer ângulo (a camada visível
//     recebe o toque; vista lateral tem placas próprias com data-m).
//  b) Visual: placas separadas com gradiente e sombreamento; deltoide dividido em anterior,
//     lateral e posterior (subzonas tocáveis, a ficha diz qual cabeça foi tocada). Os demais
//     grupos pedidos já eram placas próprias (peitoral, bíceps, tríceps, antebraço, abdômen,
//     oblíquos, serrátil, trapézio, dorsal, lombar, glúteo, quadríceps, posterior, adutores,
//     panturrilha) — ganham gradiente/volume aqui.
//  c) "Treino de hoje" e "Últimos 7 dias": músculo NÃO treinado fica bloqueado (cinza, opaco,
//     sem clique — pointer-events:none + trava no mmSel/mmToque). Na RC33 isso NÃO existia:
//     os chips só listavam treinados, mas o corpo inteiro respondia ao toque.
//  d) Músculo com exercício pulado/incompleto (state.exFalhas, item 2) ganha contorno de
//     alerta + legenda "deixou de treinar"; ao tocar, a ficha lista o que ficou de fora.
//     Esse músculo continua tocável mesmo se não foi treinado (é a exceção do bloqueio).
// Núcleo puro (MT34A) testável em Node: testes/rc34-mapa.test.js.
// ============================================================================================

// ---------- núcleo puro ----------
function mt34NormAngulo(a){ a = (+a || 0) % 360; return a < 0 ? a + 360 : a; }
function mt34Setor(a){
  const x = mt34NormAngulo(a);
  if(x < 45 || x >= 315) return 'frente';
  if(x < 135) return 'lado-direito';
  if(x < 225) return 'costas';
  return 'lado-esquerdo';
}
const MT34_SETOR_ROT = { 'frente':'Frente', 'lado-direito':'Lado', 'costas':'Costas', 'lado-esquerdo':'Lado' };
// pesos das 3 camadas (frente/lado/costas) + largura aparente em cada ângulo.
// Em 0° só frente; 90° só lado; 180° só costas; 270° lado de novo. Frente/costas
// estreitam ao girar; a vista lateral já é um perfil estreito no desenho, então
// ela alarga um pouco no ângulo cheio (senão vira um palito — conferido no render).
function mt34Camadas(a){
  const rad = mt34NormAngulo(a) * Math.PI / 180;
  const c = Math.cos(rad), s = Math.abs(Math.sin(rad));
  const cl = v => { const x = Math.max(0, Math.min(1, v)); return x < 0.001 ? 0 : x; };
  return {
    frente: cl(c * 1.6), costas: cl(-c * 1.6), lado: cl(s * 1.6),
    escalaX: 0.5 + 0.5 * Math.abs(c),
    escalaLado: 0.8 + 0.55 * s,
    vista: (mt34NormAngulo(a) > 90 && mt34NormAngulo(a) < 270) ? 'costas' : 'frente',
    setor: mt34Setor(a)
  };
}
// inércia: um passo da animação (vel em graus/frame); para quando fica imperceptível
function mt34Inercia(angulo, vel){
  const v = vel * 0.94;
  return { angulo: mt34NormAngulo(angulo + v), vel: Math.abs(v) < 0.05 ? 0 : v };
}
// quem pode ser tocado: fora de hoje/semana, todos; nesses modos, treinados + "deixou de treinar"
function mt34Permitido(modo, k, papeis, deixou){
  if(modo !== 'hoje' && modo !== 'semana') return true;
  if(papeis && papeis[k]) return true;
  if(deixou && deixou[k] && deixou[k].length) return true;
  return false;
}
// agrega falhas (state.exFalhas) por músculo principal, dentro do período
function mt34DeixouPorMusculo(falhas, desde){
  const out = {};
  (falhas || []).forEach(f=>{
    if(!f || !f.at || f.at < desde) return;
    (f.musculos || []).forEach(k=>{ (out[k] = out[k] || []).push(f); });
  });
  return out;
}
const MT34A = { normAngulo: mt34NormAngulo, setor: mt34Setor, camadas: mt34Camadas,
  inercia: mt34Inercia, permitido: mt34Permitido, deixouPorMusculo: mt34DeixouPorMusculo,
  SETOR_ROT: MT34_SETOR_ROT };
if(typeof module !== 'undefined' && module.exports) module.exports = MT34A;

// ---------- vista lateral (placas próprias, mesmo viewBox do atlas) ----------
const MT34_LADO_PLACAS = [
  ['trapezio',   'M78 78 L96 72 L100 92 L82 100 Z'],
  ['dorsal',     'M74 100 L92 96 L95 150 L80 160 L73 128 Z'],
  ['lombar',     'M80 160 L96 157 L97 188 L83 191 Z'],
  ['gluteos',    'M72 190 L96 187 L99 222 L80 233 L71 212 Z'],
  ['posteriores','M77 232 L94 229 L95 300 L84 313 L75 270 Z'],
  ['panturrilha','M79 317 L96 315 L94 372 L86 399 L77 365 Z'],
  ['peito',      'M104 84 L121 90 L120 117 L105 124 L100 103 Z'],
  ['serratil',   'M99 110 L111 115 L107 133 L98 128 Z'],
  ['abdomen',    'M103 126 L118 128 L116 169 L103 171 Z'],
  ['obliquos',   'M92 127 L103 126 L103 171 L92 167 Z'],
  ['adutores',   'M93 231 L102 235 L100 287 L93 301 Z'],
  ['quadriceps', 'M97 195 L117 199 L115 262 L101 311 L91 262 L91 219 Z'],
  ['tibial',     'M97 319 L108 323 L104 387 L96 391 Z'],
  ['triceps',    'M81 110 L94 108 L94 149 L83 151 L79 129 Z'],
  ['biceps',     'M95 110 L108 112 L106 147 L95 151 L91 129 Z'],
  ['antebraco',  'M87 152 L100 151 L98 197 L87 199 L84 174 Z'],
  ['deltoide',   'M90 80 L108 77 L113 96 L101 113 L89 101 Z']
];
function mt34LadoSVG(){
  const placas = MT34_LADO_PLACAS.map(([k, d])=>`<path class="mm-m" data-m="${k}" d="${d}"/>`).join('');
  return `<svg class="mm-svg mm34-lado" viewBox="12 2 176 434" role="img" aria-label="Corpo de lado">` +
    `<ellipse class="mm-sil" cx="101" cy="30" rx="16" ry="19"/>` +
    `<path class="mm-sil" d="M92 48 L110 48 L116 84 L119 128 L114 190 L116 262 L108 400 L96 400 L90 300 L84 400 L72 400 L76 262 L72 190 L76 110 L84 70 Z"/>` +
    placas + `</svg>`;
}
// subzonas do deltoide (anterior/lateral na frente; posterior/lateral nas costas; lateral no lado)
function mt34DeltoideSub(vista){
  const esp = d => d.replace(/(\d+(?:\.\d+)?) (\d+(?:\.\d+)?)/g, (_, x, y)=> (200 - (+x)) + ' ' + y);
  let zonas;
  if(vista === 'frente') zonas = [
    ['anterior', 'M53 86 L64 82 L66 99 L57 113 L50 103 Z'],
    ['lateral',  'M45 94 L53 86 L57 113 L50 123 L44 111 Z']];
  else if(vista === 'costas') zonas = [
    ['posterior','M53 86 L64 82 L66 99 L57 113 L50 103 Z'],
    ['lateral',  'M45 94 L53 86 L57 113 L50 123 L44 111 Z']];
  else zonas = [['lateral', 'M90 80 L108 77 L113 96 L101 113 L89 101 Z']];
  return zonas.flatMap(([sub, d])=> vista === 'lado'
    ? [`<path class="mm-m mm34-sub" data-m="deltoide" data-sub="${sub}" d="${d}"/>`]
    : [`<path class="mm-m mm34-sub" data-m="deltoide" data-sub="${sub}" d="${d}"/>`,
       `<path class="mm-m mm34-sub" data-m="deltoide" data-sub="${sub}" d="${esp(d)}"/>`]).join('');
}
const MT34_SUB_TXT = {
  anterior: 'Parte anterior do deltoide: eleva o braço à frente e ajuda nos supinos e desenvolvimentos.',
  lateral: 'Parte lateral do deltoide: eleva o braço ao lado do corpo (elevação lateral) e dá largura ao ombro.',
  posterior: 'Parte posterior do deltoide: leva o braço para trás e equilibra o ombro (face pull, elevação posterior).'
};

// ---------- ligação com a tela ----------
(function(){
  if(typeof window === 'undefined' || typeof document === 'undefined') return;
  let angulo = 0, vel = 0, raf = null, arrastou = false, subTocada = null;

  const falhas = ()=> (typeof state !== 'undefined' && state && state.exFalhas) || [];
  function deixouAtual(){
    if(typeof _mm === 'undefined') return {};
    const desde = _mm.modo === 'hoje' ? mtDia0() : Date.now() - 7 * 86400000;
    return mt34DeixouPorMusculo(falhas(), desde);
  }
  function papeis(){ try{ return _mmPapeis() || {}; }catch(e){ return {}; } }

  function gradientes(id){
    const g = (nome, c1, c2)=>`<linearGradient id="${id}-${nome}" x1="0" y1="0" x2="0.7" y2="1">` +
      `<stop offset="0" stop-color="${c1}"/><stop offset="0.55" stop-color="${c2}"/><stop offset="1" stop-color="${c2}" stop-opacity="0.82"/></linearGradient>`;
    return '<defs>' + g('prim', '#ff9a5c', '#d63d1e') + g('sec', '#f2b183', '#c96a3f') +
      g('s1', '#e8a58f', '#b5513f') + g('s2', '#f08a6b', '#c9452c') + g('s3', '#ff7a52', '#a82e18') +
      g('base', '#6a6a76', '#4a4a54') + '</defs>';
  }
  function camadaHTML(nome, svg){
    const id = 'mm34g-' + nome;
    let s = svg.replace(/^(<svg[^>]*>)/, '$1' + gradientes(id));
    const sub = mt34DeltoideSub(nome === 'lado' ? 'lado' : nome);
    s = s.replace(/<\/svg>\s*$/, sub + '</svg>');
    return `<div class="mm34-camada" data-camada="${nome}" data-grad="${id}">${s}</div>`;
  }

  function aplicarAngulo(){
    const palco = document.getElementById('mm-palco'); if(!palco) return;
    const C = mt34Camadas(angulo);
    palco.querySelectorAll('.mm34-camada').forEach(el=>{
      const nome = el.dataset.camada;
      const op = nome === 'frente' ? C.frente : nome === 'costas' ? C.costas : C.lado;
      el.style.opacity = op;
      el.style.transform = `scaleX(${(nome === 'lado' ? C.escalaLado : C.escalaX).toFixed(3)})`;
      el.style.pointerEvents = op > 0.55 ? 'auto' : 'none';
      el.style.zIndex = op > 0.55 ? 3 : op > 0.1 ? 2 : 1;
      el.setAttribute('aria-hidden', op > 0.55 ? 'false' : 'true');
    });
    const rot = document.getElementById('mm34-rotulo');
    if(rot) rot.textContent = MT34_SETOR_ROT[C.setor] + ' · ' + Math.round(mt34NormAngulo(angulo)) + '°';
    if(typeof _mm !== 'undefined' && _mm.vista !== C.vista) _mm.vista = C.vista;
  }
  function girarPara(alvo){
    cancelAnimationFrame(raf);
    const passo = ()=>{
      let d = mt34NormAngulo(alvo) - mt34NormAngulo(angulo);
      if(d > 180) d -= 360; if(d < -180) d += 360;
      if(Math.abs(d) < 0.6){ angulo = mt34NormAngulo(alvo); aplicarAngulo(); return; }
      angulo = mt34NormAngulo(angulo + d * 0.16); aplicarAngulo();
      raf = requestAnimationFrame(passo);
    };
    passo();
  }
  function inercia(){
    cancelAnimationFrame(raf);
    const passo = ()=>{
      const r = mt34Inercia(angulo, vel); angulo = r.angulo; vel = r.vel;
      aplicarAngulo();
      if(vel) raf = requestAnimationFrame(passo);
    };
    if(vel) passo();
  }
  window.mm34Girar = delta => girarPara(angulo + delta);

  function pintarCamadas(){
    const palco = document.getElementById('mm-palco'); if(!palco) return;
    const sexo = (typeof _mmSexo === 'function') ? _mmSexo() : null;
    palco.innerHTML = '<div class="mm34-palco">' +
      camadaHTML('frente', mmCorpoSVG('frente', sexo)) +
      camadaHTML('lado', mt34LadoSVG()) +
      camadaHTML('costas', mmCorpoSVG('costas', sexo)) + '</div>';
    const P = papeis(), deixou = deixouAtual();
    const modo = (typeof _mm !== 'undefined') ? _mm.modo : 'livre';
    const S = modo === 'semana' && typeof mmSeriesSemana === 'function' ? mmSeriesSemana() : null;
    const R = modo === 'recup' && typeof rc29MmRecuperacao === 'function' ? rc29MmRecuperacao() : null;
    palco.querySelectorAll('.mm34-camada').forEach(camada=>{
      const grad = camada.dataset.grad;
      camada.querySelectorAll('.mm-m').forEach(el=>{
        const k = el.dataset.m;
        const papel = P[k];
        const permitido = mt34Permitido(modo, k, P, deixou);
        el.classList.toggle('mm34-bloq', !permitido);
        el.classList.toggle('mm34-deixou', !!(deixou[k] && deixou[k].length && (modo === 'hoje' || modo === 'semana')));
        el.classList.toggle('sel', typeof _mm !== 'undefined' && _mm.sel === k && !el.dataset.sub);
        el.style.pointerEvents = permitido ? '' : 'none';
        el.style.strokeDasharray = '';
        if(el.dataset.sub){ el.style.fill = 'transparent'; el.style.fillOpacity = ''; return; }
        if(!permitido){ el.style.fill = `url(#${grad}-base)`; el.style.fillOpacity = '0.4'; el.style.stroke = ''; return; }
        if(R){ const x = R[k] || { st:'sem' };
          el.style.fill = x.st === 'sem' ? `url(#${grad}-base)` : (typeof RC29_MM_REC !== 'undefined' ? RC29_MM_REC[x.st] : '');
          el.style.fillOpacity = x.st === 'sem' ? '0.45' : '1'; return; }
        if(modo === 'livre'){
          el.style.fill = (typeof _mm !== 'undefined' && _mm.sel === k) ? `url(#${grad}-prim)` : `url(#${grad}-base)`;
          el.style.fillOpacity = (typeof _mm !== 'undefined' && _mm.sel === k) ? '1' : '0.75'; return;
        }
        if(papel === 'prim'){ el.style.fill = `url(#${grad}-${S ? ((S[k]||0) >= 12 ? 's3' : (S[k]||0) >= 6 ? 's2' : 's1') : 'prim'})`; el.style.fillOpacity = '1'; }
        else if(papel === 'sec'){ el.style.fill = `url(#${grad}-${S ? ((S[k]||0) >= 12 ? 's3' : (S[k]||0) >= 6 ? 's2' : 's1') : 'sec'})`; el.style.fillOpacity = S ? '1' : '0.85'; }
        else if(papel === 'est'){ el.style.fill = `url(#${grad}-base)`; el.style.fillOpacity = '0.55'; el.style.stroke = '#e8684c'; el.style.strokeDasharray = '3 2'; }
        else { el.style.fill = `url(#${grad}-base)`; el.style.fillOpacity = '0.75'; }
        if(deixou[k] && deixou[k].length && (modo === 'hoje' || modo === 'semana')){
          el.style.stroke = '#f5a623'; el.style.strokeWidth = '2.4'; el.style.strokeDasharray = '5 2.5';
        } else if(papel !== 'est'){ el.style.stroke = ''; el.style.strokeWidth = ''; }
      });
    });
    // legenda: bloqueio + deixou de treinar
    const leg = document.getElementById('mm-leg');
    if(leg && (modo === 'hoje' || modo === 'semana')){
      if(!leg.querySelector('.mm34-leg-bloq'))
        leg.insertAdjacentHTML('beforeend',
          '<span class="mm34-leg-bloq"><i class="lg mm34-lg-bloq"></i>não treinado (bloqueado)</span>');
      const temDeixou = Object.keys(deixou).length > 0;
      const legD = leg.querySelector('.mm34-leg-deixou');
      if(temDeixou && !legD)
        leg.insertAdjacentHTML('beforeend',
          '<span class="mm34-leg-deixou"><i class="lg mm34-lg-deixou"></i>deixou de treinar</span>');
      if(!temDeixou && legD) legD.remove();
    }
    // chips dos músculos deixados de treinar que ainda não estão na lista
    const chips = document.getElementById('mm-chips');
    if(chips && (modo === 'hoje' || modo === 'semana')){
      Object.keys(deixou).forEach(k=>{
        if(!MM_INFO[k] || chips.querySelector(`[data-mm34-chip="${k}"]`)) return;
        if(chips.querySelector(`button[onclick="mmSel('${k}')"]`)) return;
        const nome = (typeof _mmCurto === 'function' ? _mmCurto(k) : k).replace(/^./, c=>c.toUpperCase());
        chips.insertAdjacentHTML('beforeend',
          `<button type="button" class="mm-chip mm34-chip-deixou" data-mm34-chip="${k}" onclick="mmSel('${k}')">⚠ ${mtEsc(nome)} <small>deixou de treinar</small></button>`);
      });
    }
    aplicarAngulo();
  }

  // controles de rotação no lugar dos botões Frente/Costas (mmVista continua funcionando)
  function controles(){
    const jan = document.getElementById('mm-jan'); if(!jan) return;
    const vistas = jan.querySelector('.mm-vistas');
    if(vistas && !jan.querySelector('.mm34-giro')){
      vistas.innerHTML =
        '<div class="mm34-giro" role="group" aria-label="Girar o corpo">' +
        '<button type="button" class="mm34-seta" onclick="mm34Girar(-45)" aria-label="Girar para a esquerda">‹</button>' +
        '<span class="mm34-rotulo" id="mm34-rotulo">Frente · 0°</span>' +
        '<button type="button" class="mm34-seta" onclick="mm34Girar(45)" aria-label="Girar para a direita">›</button>' +
        '<span class="mm34-dica">arraste para girar 360°</span></div>';
    }
    const palco = document.getElementById('mm-palco');
    if(palco && !palco.dataset.mm34){
      palco.dataset.mm34 = '1';
      palco.style.touchAction = 'pan-y';
      let x0 = null, a0 = 0, ultimoX = null, ultimoT = 0;
      palco.addEventListener('pointerdown', ev=>{
        x0 = ev.clientX; a0 = angulo; ultimoX = ev.clientX; ultimoT = performance.now();
        vel = 0; arrastou = false; cancelAnimationFrame(raf);
      });
      palco.addEventListener('pointermove', ev=>{
        if(x0 == null) return;
        const dx = ev.clientX - x0;
        if(Math.abs(dx) > 6) arrastou = true;
        if(arrastou){
          angulo = mt34NormAngulo(a0 + dx * 0.55);
          const agora = performance.now();
          if(agora > ultimoT) vel = (ev.clientX - ultimoX) * 0.55 * (16 / Math.max(1, agora - ultimoT));
          ultimoX = ev.clientX; ultimoT = agora;
          aplicarAngulo();
        }
      });
      const solta = ()=>{ if(x0 != null && arrastou) inercia(); x0 = null; };
      palco.addEventListener('pointerup', solta);
      palco.addEventListener('pointercancel', solta);
      palco.addEventListener('click', ev=>{
        if(arrastou){ ev.stopPropagation(); ev.preventDefault(); arrastou = false; }
      }, true);
    }
  }

  if(typeof mtGancho === 'function'){
    mtGancho('mmAbrir', { depois(){
      angulo = (typeof _mm !== 'undefined' && _mm.vista === 'costas') ? 180 : 0;
      vel = 0; controles();
    }});
    mtGancho('mmPintar', { depois(){ controles(); pintarCamadas(); } });
    mtGancho('mmFicha', { depois(){
      try{
        const box = document.getElementById('mm-ficha');
        if(!box || box.hidden || typeof _mm === 'undefined' || !_mm.sel) return;
        if(_mm.sel === 'deltoide' && subTocada && MT34_SUB_TXT[subTocada] && !box.querySelector('.mm34-sub-txt'))
          box.insertAdjacentHTML('beforeend', `<div class="mm-f-sec mm34-sub-txt"><h5>Parte tocada</h5><p>${MT34_SUB_TXT[subTocada]}</p></div>`);
        if(_mm.modo !== 'hoje' && _mm.modo !== 'semana') return;
        const lista = deixouAtual()[_mm.sel] || [];
        if(!lista.length || box.querySelector('.mm34-deixou-sec')) return;
        const rot = { dor:'dor', equipamento:'sem equipamento', dificil:'difícil demais',
          tempo:'sem tempo', gosto:'não gosto', outro:'outro motivo' };
        const itens = lista.map(f=>{
          const quando = _mm.modo === 'semana'
            ? ' · ' + new Date(f.at).toLocaleDateString('pt-BR', { weekday:'short', day:'2-digit', month:'2-digit' }) : '';
          const det = f.tipo === 'incompleto'
            ? `incompleto (${f.seriesFeitas || 0} de ${f.seriesPlanejadas || '?'} séries)`
            : 'pulado' + (f.motivo ? ' — ' + (rot[f.motivo] || f.motivo) : '');
          return `<li><b>${mtEsc(f.nome || f.exId)}</b> — ${det}${quando}</li>`;
        }).join('');
        box.insertAdjacentHTML('beforeend',
          `<div class="mm-f-sec mm34-deixou-sec"><h5>⚠ Deixou de treinar</h5><ul class="mm34-deixou-lista">${itens}</ul></div>`);
      }catch(e){ console.log('mapa rc34 (ficha):', e); }
    }});
  }
  // trava de seleção/toque nos bloqueados + compatibilidade mmVista
  if(typeof window.mmSel === 'function'){
    const _sel = window.mmSel;
    window.mmSel = function(k){
      try{
        if(k && typeof _mm !== 'undefined' && !mt34Permitido(_mm.modo, k, papeis(), deixouAtual())) return;
      }catch(e){}
      const r = _sel.apply(this, arguments);
      try{ // chip de músculo das costas com o corpo de frente (ou o contrário): gira até ele
        if(k && typeof MM_INFO !== 'undefined' && MM_INFO[k]){
          const setor = mt34Setor(angulo);
          if(MM_INFO[k].vista === 'costas' && setor === 'frente') girarPara(180);
          else if(MM_INFO[k].vista === 'frente' && setor === 'costas') girarPara(0);
        }
      }catch(e){}
      return r;
    };
  }
  if(typeof window.mmToque === 'function'){
    const _toque = window.mmToque;
    window.mmToque = function(ev){
      const el = ev.target && ev.target.closest && ev.target.closest('.mm-m');
      subTocada = el && el.dataset ? (el.dataset.sub || null) : null;
      if(el && el.classList.contains('mm34-bloq')) return;
      return _toque.apply(this, arguments);
    };
  }
  window.mmVista = function(v){ girarPara(v === 'costas' ? 180 : 0); };
  Object.assign(window, { mt34MapaAngulo: ()=>angulo, mt34MapaGirarPara: girarPara });
})();
