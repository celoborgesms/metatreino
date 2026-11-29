// =====================================================================
// 90. RC 16 — tema e decoração de Ano Novo (temporada 27/12 a 2/1)
// ---------------------------------------------------------------------
// • Temporadas (parte 87): Natal de 1º/11 a 26/12 e Ano Novo de 27/12 a 2/1, pela data de Brasília.
//   Os dois são gratuitos e formam uma "família": quem escolheu o Natal passa sozinho ao Ano Novo em 27/12;
//   quem nunca escolheu tema recebe o da temporada (parte 89); fora delas, volta o tema de antes.
// • Cores no index.html ([data-theme="anonovo"]): noite azul-marinho, champanhe e prata.
// • Início no tema Ano Novo (a temporada inteira): fogos de artifício no céu e, ao fundo da cena, à direita,
//   "Feliz Ano Novo" e o número do ano (27 a 31/12 → o ano que vai começar; 1º e 2/1 → o ano que começou).
//   Em 31/12 e 1º/1, a cena especial que todos os temas já tinham (fogos) ganha a mesma mensagem.
// • Outras abas no tema Ano Novo: uma faixa fina de brilhos dourados e prateados no alto (no lugar do fio de luzes).
// • Animação: os fogos estouram e somem em sequência, e os brilhos cintilam — no Básico e no Premium dentro do
//   tema Ano Novo (exceção de temporada, como o Natal); nos outros temas, os fogos de 31/12 e 1º/1 animam no
//   Premium. Só CSS (opacity/transform), com a mesma pausa e o mesmo "reduzir movimento" da parte 89.
// =====================================================================
function anoDaVirada(d){ const { a, m } = _dataBR(d); return m === 12 ? a + 1 : a; }
function _anoNovoAtivo(){ try{ return document.documentElement.getAttribute('data-theme') === 'anonovo' && anoNovoTemporada() && (typeof decoEnabled !== 'function' || decoEnabled()); }catch(e){ return false; } }

// fogos: mesmo desenho de antes (8 raios), agora num grupo que pode estourar; cor alternada pelo tema
let _fogoN = 0;
const _fogosOrig = CENA.fogos;
CENA.fogos = function(x, y, r){
  const cls = ['c-fogo-a','c-fogo-b','c-fogo-c'][_fogoN % 3], atraso = (_fogoN * 1100) % 3300; _fogoN++;
  const raios = [0,45,90,135,180,225,270,315].map(g=>{ const a = g*Math.PI/180;
    return `M${(x+Math.cos(a)*r*0.45).toFixed(1)} ${(y+Math.sin(a)*r*0.45).toFixed(1)}L${(x+Math.cos(a)*r).toFixed(1)} ${(y+Math.sin(a)*r).toFixed(1)}`; }).join('');
  const pontas = [22.5,67.5,112.5,157.5,202.5,247.5,292.5,337.5].map(g=>{ const a = g*Math.PI/180;
    return `<circle cx="${(x+Math.cos(a)*r*0.8).toFixed(1)}" cy="${(y+Math.sin(a)*r*0.8).toFixed(1)}" r="${(r/13).toFixed(2)}"/>`; }).join('');
  return `<g class="c-fogo ${cls}" style="animation-delay:-${atraso}ms"><path stroke-width="2" stroke-linecap="round" d="${raios}"/><g class="c-fogo-p">${pontas}</g></g>`;
};
function _anoNovoMsg(){
  return `<g class="an-msg" aria-hidden="true"><text class="an-feliz" x="388" y="62" text-anchor="end">FELIZ ANO NOVO</text>`
    + `<text class="an-ano" x="388" y="90" text-anchor="end">${anoDaVirada()}</text></g>`;
}
// cena própria (tema Ano Novo na temporada e, em todos os temas, 31/12 e 1º/1): céu com fogos e a mensagem,
// serra baixa ao fundo — sem a montanha/bandeira, para os fogos e o ano terem espaço sem encostar no texto
function _anoNovoCena(){
  _fogoN = 0;
  let noite = false; try{ noite = _cenaHora() === 'noite'; }catch(e){}
  const estrelas = noite ? CENA.estrela(300, 44, 2) + CENA.estrela(338, 30, 2.2) + CENA.estrela(384, 8, 2) : '';
  const fogos = CENA.fogos(318, 18, 14) + CENA.fogos(362, 10, 9.5) + CENA.fogos(381, 35, 8.5);
  return estrelas + fogos + CENA.serraFundo + CENA.frente + _anoNovoMsg();
}
const _cenaInicioRC16 = cenaInicio;
cenaInicio = function(){
  const r = _cenaInicioRC16.apply(this, arguments);
  try{
    if(!r) return r;
    if(r.k === 'data-anonovo' || _anoNovoAtivo()) return Object.assign({}, r, { k: (r.k === 'data-anonovo' ? 'data-anonovo-' : 'anonovo-') + anoDaVirada(), svg: _anoNovoCena() });
    return r;
  }catch(e){ return r; }
};

// outras abas: faixa de brilhos no alto
function _anoNovoBrilhosSvg(w){
  w = Math.max(240, Math.round(w || 360));
  const n = Math.max(5, Math.round(w / 56)); let g = '';
  for(let i = 0; i < n; i++){
    const x = (i + 0.5) * w / n, y = 4 + (i % 3) * 3.2, s = i % 2 ? 3.2 : 4.4, c = i % 2 ? '--prep' : '--primary';
    g += `<path class="an-b" style="animation-delay:-${(i * 640) % 2600}ms" fill="var(${c})" d="M${x.toFixed(1)} ${(y - s).toFixed(1)}l${(s*0.28).toFixed(2)} ${(s*0.72).toFixed(2)} ${(s*0.72).toFixed(2)} ${(s*0.28).toFixed(2)}-${(s*0.72).toFixed(2)} ${(s*0.28).toFixed(2)}-${(s*0.28).toFixed(2)} ${(s*0.72).toFixed(2)}-${(s*0.28).toFixed(2)}-${(s*0.72).toFixed(2)}-${(s*0.72).toFixed(2)}-${(s*0.28).toFixed(2)} ${(s*0.72).toFixed(2)}-${(s*0.28).toFixed(2)}z"/>`;
  }
  return `<svg width="${w}" height="16" viewBox="0 0 ${w} 16" aria-hidden="true" focusable="false">${g}</svg>`;
}
function mtAnoNovoEnfeites(){
  let el = document.getElementById('anonovo-orn');
  if(!_anoNovoAtivo()){ if(el) el.remove(); return; }
  if(!el){ el = document.createElement('div'); el.id = 'anonovo-orn'; el.setAttribute('aria-hidden', 'true'); document.body.appendChild(el); }
  const w = Math.min(innerWidth || 360, 600);
  if(el.dataset.w !== String(w)){ el.dataset.w = String(w); el.innerHTML = _anoNovoBrilhosSvg(w); }
  el.classList.toggle('na-home', ((state && state.ui && state.ui.tab) || 'home') === 'home');
}
let _anFioT = 0; window.addEventListener('resize', ()=>{ clearTimeout(_anFioT); _anFioT = setTimeout(()=>{ try{ mtAnoNovoEnfeites(); }catch(e){} }, 250); }, { passive:true });
['goTab','renderHome','applyTheme','updateDeco'].forEach(f=>{ try{ mtGancho(f, { depois(){ try{ mtAnoNovoEnfeites(); }catch(e){} } }); }catch(e){} });

(function(){ if(document.getElementById('anonovo-css')) return; const s = document.createElement('style'); s.id = 'anonovo-css';
  s.textContent = `
#anonovo-orn{position:fixed;top:env(safe-area-inset-top,0px);left:0;right:0;max-width:600px;margin:0 auto;height:16px;z-index:0;pointer-events:none;overflow:hidden;opacity:.85}
#anonovo-orn svg{display:block;margin:0 auto}
#anonovo-orn.na-home, html.mt-desk #anonovo-orn, body.no-deco #anonovo-orn{display:none}
#app-deco .c-fogo path{fill:none;stroke-opacity:.9}
#app-deco .c-fogo-a path{stroke:var(--primary)} #app-deco .c-fogo-a .c-fogo-p{fill:var(--primary)}
#app-deco .c-fogo-b path{stroke:var(--prep,var(--accent))} #app-deco .c-fogo-b .c-fogo-p{fill:var(--prep,var(--accent))}
#app-deco .c-fogo-c path{stroke:var(--pink,var(--primary))} #app-deco .c-fogo-c .c-fogo-p{fill:var(--pink,var(--primary))}
#app-deco .an-msg text{font-family:inherit;stroke:none}
#app-deco .an-feliz{font-size:8.6px;font-weight:700;letter-spacing:1.6px;fill:var(--text);fill-opacity:.72}
#app-deco .an-ano{font-size:29px;font-weight:800;letter-spacing:.5px;fill:var(--primary);fill-opacity:.9}
@keyframes anFogo{0%{transform:scale(.25);opacity:0}12%{opacity:1}55%{transform:scale(1);opacity:.95}85%,100%{transform:scale(1.08);opacity:0}}
@keyframes anBrilho{0%,100%{opacity:1;transform:scale(1)}50%{opacity:.25;transform:scale(.7)}}
html.mt-anim-anonovo #app-deco .c-fogo, html.mt-anim-clima #app-deco .c-fogo{transform-box:fill-box;transform-origin:center;animation:anFogo 3.3s ease-out infinite}
html.mt-anim-anonovo #anonovo-orn .an-b{transform-box:fill-box;transform-origin:center;animation:anBrilho 2.6s ease-in-out infinite}
html.mt-anim-pausa #anonovo-orn *{animation-play-state:paused!important}
@media (prefers-reduced-motion:reduce){#anonovo-orn *{animation:none!important}}
`;
  document.head.appendChild(s); })();
try{ mtAnoNovoEnfeites(); }catch(e){}
Object.assign(window, { anoDaVirada, mtAnoNovoEnfeites, temporadaAtual, anoNovoTemporada, temaSazonal });
