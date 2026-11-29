// =====================================================================
// 87. RC 12 — Etapa 1: temas Ardósia (permanente) e Natal (temporada)
// ---------------------------------------------------------------------
// • As cores ficam no index.html, como as de todos os temas (blocos [data-theme="ardosia"] / [data-theme="natal"]
//   + os ajustes html[data-theme=...] de cartão, botão, campo, barra e janela). Nenhum tema antigo mudou.
// • Os dois são GRATUITOS (Básico e Premium): entram em TEMAS_GRATIS. As regras do Premium para os outros
//   temas continuam as mesmas (parte 36).
// • Natal: aparece de 1º de novembro a 1º de janeiro (inclusive), pela data de Brasília, todo ano, sem
//   atualizar o app. Fora da temporada:
//     – some da escolha de temas (carrossel, grades, cadastro);
//     – quem estava com ele passa para o tema que usava antes (ou Brasa), SEM apagar a escolha: a conta e o
//       aparelho continuam guardando "natal", e em 1º de novembro ele volta sozinho;
//     – o script do index.html faz a mesma conta antes de desenhar a tela (sem piscar a cor errada).
// • Pisca-pisca nas luzes e brilho na estrela: animações na parte 89 (RC 13), com a mesma pausa das animações de clima.
// • Enfeites (só no tema Natal, na temporada): no Início, presépio (estrela de Belém + lapinha) e um pinheiro pequeno na cena
//   do topo; nas outras abas, um fio de luzes fino no alto, atrás do conteúdo. Nada sobre gráficos ou botões,
//   pisca-pisca suave, e somem com "Fundo decorativo" desligado.
// =====================================================================
const NATAL_TZ = 'America/Sao_Paulo';
// RC 16: duas temporadas seguidas — Natal de 1º/11 a 26/12 e Ano Novo de 27/12 a 2/1 (data de Brasília)
function _dataBR(d){
  d = d || new Date(); let a, m, dia;
  try{ const p = new Intl.DateTimeFormat('en-CA', { timeZone:NATAL_TZ, year:'numeric', month:'numeric', day:'numeric' }).formatToParts(d);
    a = +p.find(x=>x.type === 'year').value; m = +p.find(x=>x.type === 'month').value; dia = +p.find(x=>x.type === 'day').value; }
  catch(e){ a = d.getFullYear(); m = d.getMonth() + 1; dia = d.getDate(); }
  return { a, m, dia };
}
function temporadaAtual(d){
  const { m, dia } = _dataBR(d);
  if(m === 11 || (m === 12 && dia <= 26)) return 'natal';
  if((m === 12 && dia >= 27) || (m === 1 && dia <= 2)) return 'anonovo';
  return null;
}
function natalTemporada(d){ return temporadaAtual(d) === 'natal'; }
function anoNovoTemporada(d){ return temporadaAtual(d) === 'anonovo'; }
const TEMAS_SAZONAIS = ['natal','anonovo'];
function temaSazonal(k){ return TEMAS_SAZONAIS.includes(k); }
function temaVisivel(k){ return !temaSazonal(k) || temporadaAtual() === k; }

Object.assign(THEMES, {
  ardosia: { nome:'Ardósia', sub:'Escuro suave · ardósia, pedra e sálvia', bar:'#1c242d', prev:{ bg:'#1c242d', a:'#86a7c8', b:'#9cc5a5', c:'#2f3a46' } },
  natal:   { nome:'Natal', sub:'Temporada · pinheiro e dourado (1º/11 a 26/12)', bar:'#0b1712', prev:{ bg:'#0b1712', a:'#d8bd7c', b:'#7fbf98', c:'#1b3527' }, sazonal:true },
  anonovo: { nome:'Ano Novo', sub:'Temporada · noite, champanhe e prata (27/12 a 2/1)', bar:'#0a0e1c', prev:{ bg:'#0a0e1c', a:'#e3c77e', b:'#b9c4e4', c:'#1c2446' }, sazonal:true }
});
['ardosia','natal','anonovo'].forEach(k=>{ if(!TEMAS_GRATIS.includes(k)) TEMAS_GRATIS.push(k); });
if(typeof TEMAS_NOTURNOS !== 'undefined'){ if(!TEMAS_NOTURNOS.includes('ardosia')) TEMAS_NOTURNOS.push('ardosia'); const sz = temporadaAtual(); if(sz && !TEMAS_NOTURNOS.includes(sz)) TEMAS_NOTURNOS.unshift(sz); }
if(typeof TEMA_ORDEM_CAD !== 'undefined'){
  if(!TEMA_ORDEM_CAD.includes('ardosia')) TEMA_ORDEM_CAD.splice(Math.max(0, TEMA_ORDEM_CAD.indexOf('zepp') + 1), 0, 'ardosia');
  const sz = temporadaAtual(); if(sz && !TEMA_ORDEM_CAD.includes(sz)) TEMA_ORDEM_CAD.splice(Math.max(0, TEMA_ORDEM_CAD.indexOf('ardosia') + 1), 0, sz);
}
try{ if(MT_RECURSOS && MT_RECURSOS.temas) MT_RECURSOS.temas.txt = 'Os temas do app. No Básico ficam Brasa (escuro), Areia (claro), Ardósia e os de temporada: Natal (1º/11 a 26/12) e Ano Novo (27/12 a 2/1).'; }catch(e){}

// tema a usar quando o Natal não está na temporada: o de antes (se liberado) ou Brasa
const NATAL_FORA_KEY = 'metatreino_tema_fora_natal';
function temaForaNatal(){
  let t = null;
  try{ t = (state && state.prefs && state.prefs.temaForaNatal) || localStorage.getItem(NATAL_FORA_KEY); }catch(e){}
  t = t && THEMES[t] && !temaSazonal(t) ? t : 'zepp';
  try{ if(typeof temaLiberado === 'function' && !temaLiberado(t)) t = temaGratisDe(t); }catch(e){}
  return t;
}
// aplicar: Natal fora da temporada vira o tema alternativo, sem gravar por cima da escolha "natal"
const _applyThemeNatal = applyTheme;
applyTheme = function(t, naoGuardar){
  t = normalizaTema(t);
  // temas de temporada são uma "família": quem está no Natal passa ao Ano Novo em 27/12; fora das temporadas, volta ao de antes
  if(temaSazonal(t)){ const at = temporadaAtual(); if(!at) return _applyThemeNatal.call(this, temaForaNatal(), true); t = at; }
  const r = _applyThemeNatal.call(this, t, naoGuardar);
  try{ mtNatalEnfeites(); }catch(e){}
  return r;
};
// tema em uso: fora da temporada, quem guardou "natal" está de fato com o alternativo
const _currentThemeNatal = currentTheme;
currentTheme = function(){ const t = _currentThemeNatal(); if(!temaSazonal(t)) return t; return temporadaAtual() || temaForaNatal(); };
// escolher: ao entrar no Natal, guarda o tema de antes (para a volta em janeiro)
const _setThemeNatal = setTheme;
setTheme = function(t){
  const novo = normalizaTema(t), antes = currentTheme();
  if(temaSazonal(novo) && temporadaAtual() !== novo){ toast(novo === 'natal' ? 'O tema Natal fica disponível de 1º/11 a 26/12.' : 'O tema Ano Novo fica disponível de 27/12 a 2/1.'); return; }
  if(temaSazonal(novo) && !temaSazonal(antes)){
    try{ localStorage.setItem(NATAL_FORA_KEY, antes); state.prefs = state.prefs || {}; state.prefs.temaForaNatal = antes; }catch(e){}
  }
  return _setThemeNatal.apply(this, arguments);
};

// ---------- enfeites (só tema Natal, na temporada) ----------
function _natalAtivo(){ try{ return document.documentElement.getAttribute('data-theme') === 'natal' && natalTemporada() && (typeof decoEnabled !== 'function' || decoEnabled()); }catch(e){ return false; } }
// Início (RC 13): o centro da decoração de Natal é o presépio — a estrela de Belém no alto, com um feixe de luz
// bem fraco descendo até a lapinha (Maria, José e o Menino na manjedoura, só em silhueta), ao pé da montanha do
// MetaTreino. Ao lado, um pinheiro pequeno com poucas luzes douradas. Tudo no canto direito da cena, longe do
// texto, sem palavras nem versículos (respeita quem não é cristão). Entra na cena do dia sem tirar clima nem hora.
// Na temporada, só no tema Natal; em 24 e 25/12, em todos os temas (RC 15). A estrela de Belém é sempre amarela.
const NATAL_CENA = {
  feixe: `<path class="nat-feixe" d="M364.7 22L351 66h27l-11.3-44z"/>`,
  estrelaBelem: `<path class="c-acf nat-estrela" d="M366 1.5l1.4 5 5 1.4-5 1.4-1.4 13-1.4-13-5-1.4 5-1.4z"/>`,
  arvore: `<g class="c-arvore-g" transform="translate(333 100) scale(.7) translate(-373 -100)">`
    + `<rect class="c-tronco" x="371.2" y="95" width="3.6" height="5" rx="1"/>`
    + `<path class="c-arvore" d="M357.5 96.5c5 2.4 26 2.4 31 0L374.6 72.5h-3.2z"/>`
    + `<path class="c-arvore c-arvore2" d="M360.5 83c4.4 2 20.6 2 25 0L374.3 63.5h-2.6z"/>`
    + `<path class="c-arvore c-arvore3" d="M363.8 70.5c3.6 1.5 15 1.5 18.4 0L374 56h-2z"/>`
    + `<path class="c-fita" d="M361 91c6 2.6 16 2.4 24-1.4M363.5 78.5c5 2 12 1.8 18-1.2"/>`
    + `<g class="c-luzes"><circle cx="365" cy="92.6" r="2.1"/><circle cx="381" cy="91.2" r="2.1"/><circle cx="373" cy="85.6" r="2"/><circle cx="368" cy="79.6" r="2"/><circle cx="378.5" cy="78.2" r="2"/><circle cx="373" cy="66" r="1.8"/></g></g>`,
  presepio: `<g class="nat-presepio">`
    + `<path class="nat-lapa" d="M346 71.2L364 61.8l18 9.4V97h-36z"/>`
    + `<circle class="nat-luz" cx="364" cy="87" r="8"/>`
    + `<path class="nat-viga" d="M347.2 71.6V97M380.8 71.6V97"/>`
    + `<path class="nat-teto" d="M341.5 72.4L364 60.6l22.5 11.8"/>`
    + `<path class="nat-fig" d="M349.2 97c-.2-6.4 1-10.6 3.4-12 2.6.4 4.2 2.8 4.8 5.6l-2 1.4 1.4 5z"/><circle class="nat-fig" cx="352.6" cy="81.6" r="2.3"/>`
    + `<path class="nat-fig" d="M372 97l.9-14.2c.9-1.7 4.8-1.7 5.7 0l.9 14.2z"/><circle class="nat-fig" cx="375.7" cy="78.6" r="2.4"/><path class="nat-cajado" d="M381.4 97V76.2c0-1.4 1.6-1.8 2.2-.6"/>`
    + `<path class="nat-manj" d="M357.4 89.6h13.2l-2.1 5h-9z"/><ellipse class="nat-bebe" cx="364" cy="88.4" rx="3.6" ry="1.8"/>`
    + `</g>`
};
NATAL_CENA.tudo = NATAL_CENA.feixe + NATAL_CENA.estrelaBelem;          // céu: atrás da paisagem
NATAL_CENA.chao = NATAL_CENA.arvore + NATAL_CENA.presepio;              // chão: na frente da montanha
// 24 e 25/12 (RC 15, em TODOS os temas): a cena especial do dia é o presépio com a estrela de Belém.
// No resto da temporada, o presépio, o pinheiro e o fio de luzes ficam só no tema Natal.
try{ if(typeof CENA !== 'undefined') CENA.natal = NATAL_CENA.chao; }catch(e){}
if(typeof cenaInicio === 'function'){
  const _cenaInicioNatal = cenaInicio;
  cenaInicio = function(){
    const r = _cenaInicioNatal.apply(this, arguments);
    try{
      if(!r) return r;
      if(r.k === 'data-natal') return Object.assign({}, r, { svg: NATAL_CENA.tudo + r.svg });   // véspera e Natal: estrela de Belém em todos os temas
      if(!_natalAtivo()) return r;
      return Object.assign({}, r, { k: r.k + '-natal', svg: NATAL_CENA.tudo + r.svg + NATAL_CENA.chao });
    }catch(e){ return r; }
  };
}
// outras abas (RC 13): fio de luzes reto na borda de cima da tela, de ponta a ponta, em pequenos arcos — acima do
// cabeçalho (não passa mais por cima do nome do app nem do desenho da aba). Desenhado na largura real da tela.
function _natalFioSvg(w){
  w = Math.max(240, Math.round(w || 360));
  const n = Math.max(4, Math.round(w / 64)), passo = w / n, cores = ['--primary', '--accent', '--prep'];
  let fio = 'M0 1', luzes = '', k = 0;
  for(let i = 0; i < n; i++){
    const x0 = i * passo, x1 = x0 + passo;
    fio += ` Q${(x0 + passo/2).toFixed(1)} 9 ${x1.toFixed(1)} 1`;
    [0.3, 0.7].forEach(f=>{
      const x = x0 + passo * f, y = 1 + 16 * f * (1 - f) + 1.2;   // ponto da curva (Bézier) + gancho
      const c = cores[k % 3]; const atraso = (k * 730) % 2900; k++;
      luzes += `<rect x="${(x-1).toFixed(1)}" y="${(y-1.6).toFixed(1)}" width="2" height="1.8" rx=".5" fill="var(--text-mute)" fill-opacity=".7"/>`
        + `<g class="nl" style="animation-delay:-${atraso}ms"><circle cx="${x.toFixed(1)}" cy="${(y+3).toFixed(1)}" r="5.6" fill="var(${c})" fill-opacity=".22"/>`
        + `<ellipse cx="${x.toFixed(1)}" cy="${(y+3).toFixed(1)}" rx="2.4" ry="3" fill="var(${c})"/></g>`;   // RC 15: lâmpada e brilho maiores
    });
  }
  return `<svg width="${w}" height="18" viewBox="0 0 ${w} 18" fill="none" aria-hidden="true" focusable="false"><path d="${fio}" stroke="var(--primary)" stroke-opacity=".42" stroke-width="1"/>${luzes}</svg>`;
}
function mtNatalEnfeites(){
  let el = document.getElementById('natal-orn');
  if(!_natalAtivo()){ if(el) el.remove(); return; }
  if(!el){ el = document.createElement('div'); el.id = 'natal-orn'; el.setAttribute('aria-hidden', 'true'); document.body.appendChild(el); }
  const w = Math.min(innerWidth || 360, 600);
  if(el.dataset.w !== String(w)){ el.dataset.w = String(w); el.innerHTML = _natalFioSvg(w); }
  const aba = (state && state.ui && state.ui.tab) || 'home';
  el.classList.toggle('na-home', aba === 'home');
}
let _natalFioT = 0; window.addEventListener('resize', ()=>{ clearTimeout(_natalFioT); _natalFioT = setTimeout(()=>{ try{ mtNatalEnfeites(); }catch(e){} }, 250); }, { passive:true });
mtGancho('goTab', { depois(){ try{ mtNatalEnfeites(); }catch(e){} } });
mtGancho('renderHome', { depois(){ try{ mtNatalEnfeites(); }catch(e){} } });

// troca de tema pela conta (outro aparelho) e entrada no app: confere a temporada
try{ applyTheme(_currentThemeNatal(), true); }catch(e){}   // "natal" guardado fora da temporada vira o tema alternativo

(function(){ if(document.getElementById('natal-css')) return; const s = document.createElement('style'); s.id = 'natal-css';
  s.textContent = `
#natal-orn{position:fixed;top:env(safe-area-inset-top,0px);left:0;right:0;max-width:600px;margin:0 auto;height:18px;z-index:0;pointer-events:none;overflow:hidden;opacity:.9}
#natal-orn svg{display:block;margin:0 auto}
#natal-orn.na-home, html.mt-desk #natal-orn, body.no-deco #natal-orn{display:none}
#app-deco .c-arvore{fill:color-mix(in srgb,#5f9e78 52%,var(--bg));stroke:#7fbf98;stroke-opacity:.5;stroke-width:.8}   /* pinheiro: verde natural em todos os temas, misturado ao fundo do tema */
#app-deco .c-arvore2{fill:color-mix(in srgb,#5f9e78 60%,var(--bg))}
#app-deco .c-arvore3{fill:color-mix(in srgb,#5f9e78 68%,var(--bg))}
#app-deco .c-tronco{fill:color-mix(in srgb,var(--prep) 45%,var(--bg));stroke:none}
#app-deco .c-fita{stroke:var(--primary);stroke-opacity:.55;stroke-width:.9;fill:none}
#app-deco .c-luzes{fill:#e8cf8f;stroke:none}   /* luzes douradas (como a estrela do tema Natal) */
#app-deco .nat-feixe{fill:#f5cd4f;fill-opacity:.08;stroke:none}
html #app-deco .c-acf.nat-estrela{fill:#f5cd4f;fill-opacity:1}   /* estrela de Belém: amarela (RC 14) */
#app-deco .nat-lapa{fill:color-mix(in srgb,var(--text) 7%,var(--bg));stroke:none}
#app-deco .nat-teto{stroke:var(--primary);stroke-width:2;stroke-opacity:.85;fill:none}
#app-deco .nat-viga{stroke:color-mix(in srgb,var(--primary) 55%,var(--bg));stroke-width:1.6;fill:none}
#app-deco .nat-fig{fill:color-mix(in srgb,var(--text) 55%,var(--bg));stroke:none}
#app-deco .nat-cajado{stroke:color-mix(in srgb,var(--text) 55%,var(--bg));stroke-width:1.1;fill:none}
#app-deco .nat-manj{fill:color-mix(in srgb,var(--primary) 50%,var(--bg));stroke:none}
#app-deco .nat-bebe{fill:var(--primary-2,var(--primary));stroke:none}
#app-deco .nat-luz{fill:var(--primary);fill-opacity:.16;stroke:none}
[data-theme="natal"] #app-deco .c-acf{fill:var(--primary)}
/* animações (pisca-pisca, brilho): regras na parte 89, junto das animações de clima (mesma pausa e acessibilidade) */
`;
  document.head.appendChild(s); })();
Object.assign(window, { natalTemporada, temaVisivel, temaForaNatal, mtNatalEnfeites });
