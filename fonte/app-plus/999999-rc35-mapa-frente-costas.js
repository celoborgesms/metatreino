// ============================================================================================
// RC 35 · Correção do mapa muscular — Frente/Costas, sem rotação
//
// Marcelo testou a RC34 no aparelho e rejeitou o corpo giratório e a vista lateral.
// Esta camada substitui a antiga camada do mapa da RC34 (removida do projeto para não
// empilhar hooks/listeners de arrastar sobre uma correção posterior). O desenho volta a
// ser somente o atlas original mmCorpoSVG('frente'|'costas'), uma vista por vez, sem
// compressão, sobreposição de camadas ou placas novas.
//
// Preservado da RC34:
//  • em "Treino de hoje" e "Últimos 7 dias", músculo não treinado fica bloqueado;
//  • músculo com exercício pulado/incompleto ganha destaque "deixou de treinar",
//    continua tocável e a ficha lista o que ficou de fora.
//
// Removido também o overlay invisível de subzonas do deltoide: as coordenadas eram
// polígonos aproximados sobre o desenho original e podiam roubar o toque de músculos
// vizinhos nas bordas. O desenho original já marca as cabeças do deltoide e a ficha
// continua explicando anterior, lateral e posterior.
// Núcleo puro (MT35A) testável em Node: testes/rc35-mapa.test.js.
// ============================================================================================

// ---------- núcleo puro ----------
function mt35VistaValida(v){ return v === 'costas' ? 'costas' : 'frente'; }
// quem pode ser tocado: fora de hoje/semana, todos; nesses modos, treinados + "deixou de treinar"
function mt35Permitido(modo, k, papeis, deixou){
  if(modo !== 'hoje' && modo !== 'semana') return true;
  if(papeis && papeis[k]) return true;
  if(deixou && deixou[k] && deixou[k].length) return true;
  return false;
}
// agrega falhas (state.exFalhas) por músculo principal, dentro do período
function mt35DeixouPorMusculo(falhas, desde){
  const out = {};
  (falhas || []).forEach(f=>{
    if(!f || !f.at || f.at < desde) return;
    (f.musculos || []).forEach(k=>{ (out[k] = out[k] || []).push(f); });
  });
  return out;
}
const MT35A = { vistaValida: mt35VistaValida, permitido: mt35Permitido,
  deixouPorMusculo: mt35DeixouPorMusculo };
if(typeof module !== 'undefined' && module.exports) module.exports = MT35A;

// ---------- ligação com a tela ----------
(function(){
  if(typeof window === 'undefined' || typeof document === 'undefined') return;
  let reparando = false;

  const falhas = ()=> (typeof state !== 'undefined' && state && state.exFalhas) || [];
  function deixouAtual(){
    if(typeof _mm === 'undefined') return {};
    const desde = _mm.modo === 'hoje' ? mtDia0() : Date.now() - 7 * 86400000;
    return mt35DeixouPorMusculo(falhas(), desde);
  }
  function papeis(){ try{ return _mmPapeis() || {}; }catch(e){ return {}; } }

  // Controles claros e somente as duas vistas originais. O mmAbrir já cria estes
  // botões; a reparação aqui é defensiva e idempotente.
  function controlesFrenteCostas(){
    const jan = document.getElementById('mm-jan'); if(!jan) return;
    const vistas = jan.querySelector('.mm-vistas'); if(!vistas) return;
    const botoes = [...vistas.querySelectorAll('button[data-v]')];
    const ok = botoes.length === 2 &&
      botoes.some(b=>b.dataset.v === 'frente' && b.textContent.trim() === 'Frente') &&
      botoes.some(b=>b.dataset.v === 'costas' && b.textContent.trim() === 'Costas') &&
      !vistas.querySelector('.mm34-giro,.mm34-seta,.mm34-rotulo,.mm34-dica');
    if(!ok){
      vistas.innerHTML =
        '<button type="button" data-v="frente" onclick="mmVista(\'frente\')">Frente</button>' +
        '<button type="button" data-v="costas" onclick="mmVista(\'costas\')">Costas</button>';
    }
    const atual = typeof _mm !== 'undefined' ? mt35VistaValida(_mm.vista) : 'frente';
    vistas.querySelectorAll('button[data-v]').forEach(b=>{
      const on = b.dataset.v === atual;
      b.classList.toggle('on', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
  }

  function aplicarBloqueioEDeixou(){
    const palco = document.getElementById('mm-palco'); if(!palco) return;

    // Se algum DOM antigo trouxer camadas sobrepostas, redesenha uma única vez
    // pelo caminho original. Na RC35 normal isto não acontece.
    if(!reparando && palco.querySelector('.mm34-camada,.mm34-palco,[data-camada]')){
      reparando = true;
      try{ if(typeof _mm !== 'undefined') _mm.vista = mt35VistaValida(_mm.vista); mmPintar(true); }
      finally{ reparando = false; }
      return;
    }

    palco.removeAttribute('data-mm34');
    palco.style.touchAction = '';
    controlesFrenteCostas();

    const modo = typeof _mm !== 'undefined' ? _mm.modo : 'livre';
    const P = papeis(), deixou = deixouAtual();
    const periodo = modo === 'hoje' || modo === 'semana';

    palco.querySelectorAll('.mm-m').forEach(el=>{
      const k = el.dataset.m;
      const permitido = mt35Permitido(modo, k, P, deixou);
      const temDeixou = !!(periodo && deixou[k] && deixou[k].length);
      el.classList.toggle('mm35-bloq', !permitido);
      el.classList.toggle('mm35-deixou', temDeixou);
      el.style.pointerEvents = permitido ? '' : 'none';
      el.setAttribute('aria-disabled', permitido ? 'false' : 'true');
      if(temDeixou && !(typeof _mm !== 'undefined' && _mm.sel === k)){
        el.style.stroke = '#f5a623';
        el.style.strokeWidth = '2.2';
        el.style.strokeDasharray = '5 3';
      }
    });

    const leg = document.getElementById('mm-leg');
    if(leg && periodo){
      if(!leg.querySelector('.mm35-leg-bloq'))
        leg.insertAdjacentHTML('beforeend',
          '<span class="mm35-leg-bloq"><i class="lg mm35-lg-bloq"></i>não treinado (bloqueado)</span>');
      const temDeixou = Object.keys(deixou).length > 0;
      const legD = leg.querySelector('.mm35-leg-deixou');
      if(temDeixou && !legD)
        leg.insertAdjacentHTML('beforeend',
          '<span class="mm35-leg-deixou"><i class="lg mm35-lg-deixou"></i>deixou de treinar</span>');
      if(!temDeixou && legD) legD.remove();
    }

    const chips = document.getElementById('mm-chips');
    if(chips && periodo){
      Object.keys(deixou).forEach(k=>{
        if(typeof MM_INFO === 'undefined' || !MM_INFO[k]) return;
        if(chips.querySelector(`[data-mm35-chip="${k}"]`)) return;
        const existente = chips.querySelector(`button[onclick="mmSel('${k}')"]`);
        if(existente){
          existente.classList.add('mm35-chip-deixou');
          existente.dataset.mm35Chip = k;
          if(!existente.querySelector('.mm35-chip-txt'))
            existente.insertAdjacentHTML('beforeend', ' <small class="mm35-chip-txt">deixou de treinar</small>');
          return;
        }
        const nome = (typeof _mmCurto === 'function' ? _mmCurto(k) : k).replace(/^./, c=>c.toUpperCase());
        chips.insertAdjacentHTML('beforeend',
          `<button type="button" class="mm-chip mm35-chip-deixou" data-mm35-chip="${k}" onclick="mmSel('${k}')">⚠ ${mtEsc(nome)} <small>deixou de treinar</small></button>`);
      });
    }
  }

  if(typeof mtGancho === 'function'){
    mtGancho('mmAbrir', { depois(){ controlesFrenteCostas(); } });
    mtGancho('mmPintar', { depois(){ aplicarBloqueioEDeixou(); } });
    mtGancho('mmFicha', { depois(){
      try{
        const box = document.getElementById('mm-ficha');
        if(!box || box.hidden || typeof _mm === 'undefined' || !_mm.sel) return;
        if(_mm.modo !== 'hoje' && _mm.modo !== 'semana') return;
        const lista = deixouAtual()[_mm.sel] || [];
        if(!lista.length || box.querySelector('.mm35-deixou-sec')) return;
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
          `<div class="mm-f-sec mm35-deixou-sec"><h5>⚠ Deixou de treinar</h5><ul class="mm35-deixou-lista">${itens}</ul></div>`);
      }catch(e){ console.log('mapa rc35 (ficha):', e); }
    }});
  }

  // Trava lógica além do pointer-events: chip, chamada direta e toque por
  // proximidade também respeitam o bloqueio; "deixou de treinar" é a exceção.
  if(typeof window.mmSel === 'function'){
    const _sel = window.mmSel;
    window.mmSel = function(k){
      try{
        if(k && typeof _mm !== 'undefined' && !mt35Permitido(_mm.modo, k, papeis(), deixouAtual())) return;
      }catch(e){}
      return _sel.apply(this, arguments);
    };
  }
  if(typeof window.mmToque === 'function'){
    const _toque = window.mmToque;
    window.mmToque = function(ev){
      const el = ev.target && ev.target.closest && ev.target.closest('.mm-m');
      if(el && el.classList.contains('mm35-bloq')) return;
      return _toque.apply(this, arguments);
    };
  }
  // Compatibilidade sem abrir uma terceira vista: qualquer valor diferente de
  // "costas" cai para a frente original.
  if(typeof window.mmVista === 'function'){
    const _vista = window.mmVista;
    window.mmVista = function(v){ return _vista.call(this, mt35VistaValida(v)); };
  }
})();

