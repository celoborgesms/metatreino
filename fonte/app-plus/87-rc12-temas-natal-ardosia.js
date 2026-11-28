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
// • Pisca-pisca nas luzes e brilho na estrela (CSS, só opacidade/escala; desligado com "reduzir movimento").
// • Enfeites (só no tema Natal, na temporada): no Início, um pinheiro pequeno e a estrela de Belém na cena
//   do topo; nas outras abas, um fio de luzes fino no alto, atrás do conteúdo. Nada sobre gráficos ou botões,
//   pisca-pisca suave, e somem com "Fundo decorativo" desligado.
// =====================================================================
const NATAL_TZ = 'America/Sao_Paulo';
function natalTemporada(d){
  d = d || new Date(); let m, dia;
  try{ const p = new Intl.DateTimeFormat('en-CA', { timeZone:NATAL_TZ, month:'numeric', day:'numeric' }).formatToParts(d);
    m = +p.find(x=>x.type === 'month').value; dia = +p.find(x=>x.type === 'day').value; }
  catch(e){ m = d.getMonth() + 1; dia = d.getDate(); }
  return m === 11 || m === 12 || (m === 1 && dia === 1);
}
function temaVisivel(k){ return k !== 'natal' || natalTemporada(); }

Object.assign(THEMES, {
  ardosia: { nome:'Ardósia', sub:'Escuro suave · ardósia, pedra e sálvia', bar:'#1c242d', prev:{ bg:'#1c242d', a:'#86a7c8', b:'#9cc5a5', c:'#2f3a46' } },
  natal:   { nome:'Natal', sub:'Temporada · pinheiro e dourado (1º/11 a 1º/1)', bar:'#0b1712', prev:{ bg:'#0b1712', a:'#d8bd7c', b:'#7fbf98', c:'#1b3527' }, sazonal:true }
});
['ardosia','natal'].forEach(k=>{ if(!TEMAS_GRATIS.includes(k)) TEMAS_GRATIS.push(k); });
if(typeof TEMAS_NOTURNOS !== 'undefined'){ if(!TEMAS_NOTURNOS.includes('ardosia')) TEMAS_NOTURNOS.push('ardosia'); if(natalTemporada() && !TEMAS_NOTURNOS.includes('natal')) TEMAS_NOTURNOS.unshift('natal'); }
if(typeof TEMA_ORDEM_CAD !== 'undefined'){
  if(!TEMA_ORDEM_CAD.includes('ardosia')) TEMA_ORDEM_CAD.splice(Math.max(0, TEMA_ORDEM_CAD.indexOf('zepp') + 1), 0, 'ardosia');
  if(natalTemporada() && !TEMA_ORDEM_CAD.includes('natal')) TEMA_ORDEM_CAD.splice(Math.max(0, TEMA_ORDEM_CAD.indexOf('ardosia') + 1), 0, 'natal');
}
try{ if(MT_RECURSOS && MT_RECURSOS.temas) MT_RECURSOS.temas.txt = 'Os 12 temas do app. No Básico ficam Brasa (escuro), Areia (claro), Ardósia e, de novembro a 1º de janeiro, o tema Natal.'; }catch(e){}

// tema a usar quando o Natal não está na temporada: o de antes (se liberado) ou Brasa
const NATAL_FORA_KEY = 'metatreino_tema_fora_natal';
function temaForaNatal(){
  let t = null;
  try{ t = (state && state.prefs && state.prefs.temaForaNatal) || localStorage.getItem(NATAL_FORA_KEY); }catch(e){}
  t = t && THEMES[t] && t !== 'natal' ? t : 'zepp';
  try{ if(typeof temaLiberado === 'function' && !temaLiberado(t)) t = temaGratisDe(t); }catch(e){}
  return t;
}
// aplicar: Natal fora da temporada vira o tema alternativo, sem gravar por cima da escolha "natal"
const _applyThemeNatal = applyTheme;
applyTheme = function(t, naoGuardar){
  t = normalizaTema(t);
  if(t === 'natal' && !natalTemporada()) return _applyThemeNatal.call(this, temaForaNatal(), true);
  const r = _applyThemeNatal.call(this, t, naoGuardar);
  try{ mtNatalEnfeites(); }catch(e){}
  return r;
};
// tema em uso: fora da temporada, quem guardou "natal" está de fato com o alternativo
const _currentThemeNatal = currentTheme;
currentTheme = function(){ const t = _currentThemeNatal(); return t === 'natal' && !natalTemporada() ? temaForaNatal() : t; };
// escolher: ao entrar no Natal, guarda o tema de antes (para a volta em janeiro)
const _setThemeNatal = setTheme;
setTheme = function(t){
  const novo = normalizaTema(t), antes = currentTheme();
  if(novo === 'natal' && !natalTemporada()){ toast('O tema Natal volta em 1º de novembro.'); return; }
  if(novo === 'natal' && antes !== 'natal'){
    try{ localStorage.setItem(NATAL_FORA_KEY, antes); state.prefs = state.prefs || {}; state.prefs.temaForaNatal = antes; }catch(e){}
  }
  return _setThemeNatal.apply(this, arguments);
};

// ---------- enfeites (só tema Natal, na temporada) ----------
function _natalAtivo(){ try{ return document.documentElement.getAttribute('data-theme') === 'natal' && natalTemporada() && (typeof decoEnabled !== 'function' || decoEnabled()); }catch(e){ return false; } }
// Início: pinheiro pequeno ao pé da montanha + estrela de Belém (estrela de quatro pontas com o raio de baixo
// mais longo). Entra na cena do dia sem tirar clima, hora ou datas especiais.
const NATAL_CENA = {
  estrelaBelem: `<path class="c-acf nat-estrela" d="M372 5l1.4 5.6 5.6 1.4-5.6 1.4-1.4 13-1.4-13-5.6-1.4 5.6-1.4z"/>`,
  pinheiro: `<path class="c-fill" d="M350 99l8-12h-4l7-10h-3l6-9 6 9h-3l7 10h-4l8 12z"/>`
    + `<g class="c-luz"><circle cx="357" cy="91" r="1.3"/><circle cx="364" cy="84" r="1.3"/><circle cx="368" cy="93" r="1.3"/><circle cx="360" cy="78" r="1.1"/></g>`
};
if(typeof cenaInicio === 'function'){
  const _cenaInicioNatal = cenaInicio;
  cenaInicio = function(){
    const r = _cenaInicioNatal.apply(this, arguments);
    try{
      if(!r || !_natalAtivo()) return r;
      const extra = NATAL_CENA.estrelaBelem + (r.k === 'data-natal' ? '' : NATAL_CENA.pinheiro);
      return Object.assign({}, r, { k: r.k + '-natal', svg: extra + r.svg });
    }catch(e){ return r; }
  };
}
// outras abas: fio de luzes no alto (atrás do conteúdo, sem toque)
const NATAL_FIO = `<svg viewBox="0 0 240 60" fill="none" aria-hidden="true" focusable="false">
  <path d="M2 6C56 36 118 36 172 12S228 1 238 4" stroke="var(--primary)" stroke-opacity=".38" stroke-width="1.1"/>
  ${[[24,17,'--primary'],[52,25,'--prep'],[82,29,'--accent'],[112,28,'--primary'],[141,22,'--prep'],[168,14,'--accent'],[198,7,'--primary']].map(([x,y,c])=>
    `<g class="nl" style="animation-delay:-${(x*37)%2600}ms"><circle cx="${x}" cy="${y+5}" r="5.5" fill="var(${c})" fill-opacity=".14"/><circle cx="${x}" cy="${y+5}" r="2.6" fill="var(${c})" fill-opacity=".9"/></g><rect x="${x-1.2}" y="${y}" width="2.4" height="2.4" rx=".6" fill="var(--text-mute)" fill-opacity=".7"/>`).join('')}
  <path class="nat-estrela" d="M229 14l1.2 4.3 4.3 1.2-4.3 1.2-1.2 7-1.2-7-4.3-1.2 4.3-1.2z" fill="var(--primary)" fill-opacity=".8"/></svg>`;
function mtNatalEnfeites(){
  let el = document.getElementById('natal-orn');
  if(!_natalAtivo()){ if(el) el.remove(); return; }
  if(!el){ el = document.createElement('div'); el.id = 'natal-orn'; el.setAttribute('aria-hidden', 'true'); el.innerHTML = NATAL_FIO; document.body.appendChild(el); }
  const aba = (state && state.ui && state.ui.tab) || 'home';
  el.classList.toggle('na-home', aba === 'home');
}
mtGancho('goTab', { depois(){ try{ mtNatalEnfeites(); }catch(e){} } });
mtGancho('renderHome', { depois(){ try{ mtNatalEnfeites(); }catch(e){} } });

// troca de tema pela conta (outro aparelho) e entrada no app: confere a temporada
try{ applyTheme(_currentThemeNatal(), true); }catch(e){}   // "natal" guardado fora da temporada vira o tema alternativo

(function(){ if(document.getElementById('natal-css')) return; const s = document.createElement('style'); s.id = 'natal-css';
  s.textContent = `
#natal-orn{position:fixed;top:calc(env(safe-area-inset-top,0px) + 0px);right:0;width:min(56vw,240px);height:60px;z-index:0;pointer-events:none;opacity:.8}
#natal-orn svg{width:100%;height:100%;display:block}
#natal-orn.na-home, html.mt-desk #natal-orn, body.no-deco #natal-orn{display:none}
#app-deco .c-luz{fill:var(--prep);fill-opacity:.9;stroke:none}
[data-theme="natal"] #app-deco .c-acf{fill:var(--primary)}
/* pisca-pisca e estrela brilhando: só opacidade/escala em poucos elementos pequenos (leve); para com "reduzir movimento"
   e o navegador já pausa animações com o app em segundo plano */
@keyframes natPisca{0%,100%{opacity:1}50%{opacity:.25}}
@keyframes natBrilho{0%,100%{opacity:.6;transform:scale(.9)}50%{opacity:1;transform:scale(1.1)}}
#natal-orn .nl{animation:natPisca 2.6s ease-in-out infinite}
#app-deco .c-luz circle{animation:natPisca 2.2s ease-in-out infinite}
#app-deco .c-luz circle:nth-child(2){animation-delay:-.7s}#app-deco .c-luz circle:nth-child(3){animation-delay:-1.3s}#app-deco .c-luz circle:nth-child(4){animation-delay:-1.8s}
[data-theme="natal"] #app-deco .c-estrela{transform-box:fill-box;transform-origin:center;animation:natBrilho 3s ease-in-out infinite}
[data-theme="natal"] #app-deco .c-estrela:nth-of-type(2n){animation-delay:-1s}[data-theme="natal"] #app-deco .c-estrela:nth-of-type(3n){animation-delay:-2s}
.nat-estrela{transform-box:fill-box;transform-origin:center;animation:natBrilho 3.4s ease-in-out infinite}
@media (prefers-reduced-motion:reduce){[data-theme="natal"] #app-deco .c-estrela,#natal-orn .nl,#app-deco .c-luz circle,.nat-estrela{animation:none}}
`;
  document.head.appendChild(s); })();
Object.assign(window, { natalTemporada, temaVisivel, temaForaNatal, mtNatalEnfeites });
