// =====================================================================
// 89. RC 13 — Perfil sem ilustração, animações de clima (Premium; Natal para todos) e Natal como tema padrão
// ---------------------------------------------------------------------
// 1) PERFIL: o desenho decorativo de pessoa do fundo do Perfil sai (todos os temas). Avatar/foto, dados e o
//    fio de luzes do Natal continuam. As outras telas mantêm os desenhos.
// 2) ANIMAÇÕES DE CLIMA na cena do Início (que já mostra o clima real: sol, nuvens, chuva, tempestade, neve,
//    névoa, lua e estrelas, amanhecer e fim de tarde — nada é inventado, só anima o que já está desenhado):
//    • Premium: em todos os temas. Básico: só no tema Natal (exceção de temporada). Natal: pisca-pisca, estrela
//      de Belém e luzes da árvore animam no Básico e no Premium.
//    • Leve: só CSS com opacity/transform em poucos elementos já existentes (nenhum elemento novo, nenhuma
//      biblioteca, nada calculado por quadro). Pausa com o app em segundo plano e quando a cena sai da tela
//      (IntersectionObserver). "Reduzir movimento" no aparelho → versão parada.
//    • As animações funcionais (transições, toques, cartões) não dependem disto e não mudam.
// 3) NATAL COMO TEMA PADRÃO NA TEMPORADA
//    • A "escolha manual" já existe: state.prefs.tema (gravado só quando a pessoa toca num tema, salvo na conta e
//      sincronizado). Sem escolha manual → o tema padrão do app é o Natal na temporada (1º/11 a 1º/1) e Brasa
//      fora dela. Nenhum campo novo na conta e nada gravado no aparelho: o index.html já abre no padrão da data.
//    • Escolheu outro tema (ou o próprio Natal) → vale a escolha, em qualquer aparelho, depois de sair/entrar e de
//      atualizar o app. Fora da temporada, quem escolheu Natal volta ao tema que usava antes (regra do RC 12).
//    • Contas antigas que escolheram um tema só no aparelho (antes de o tema ir para a conta): um tema diferente
//      do padrão (Brasa) no aparelho, marcado como dessa conta, conta como escolha manual e é respeitado.
// =====================================================================

// ---------------- 1) Perfil sem a ilustração de fundo ----------------
const _decoChaveRC13 = decoChaveDaTela;
decoChaveDaTela = function(id){ return id === 'scr-profile' ? null : _decoChaveRC13.apply(this, arguments); };

// ---------------- 2) animações ----------------
const _mqMenosMov = (()=>{ try{ return matchMedia('(prefers-reduced-motion: reduce)'); }catch(e){ return null; } })();
function _menosMovimento(){ return !!(_mqMenosMov && _mqMenosMov.matches); }
function _temaEmUso(){ return document.documentElement.getAttribute('data-theme') || 'zepp'; }
function mtAnimacoesConfere(){
  const h = document.documentElement;
  let deco = true; try{ deco = decoEnabled(); }catch(e){}
  const natal = _temaEmUso() === 'natal' && typeof natalTemporada === 'function' && natalTemporada();
  const anoNovo = _temaEmUso() === 'anonovo' && typeof anoNovoTemporada === 'function' && anoNovoTemporada();   // RC 16
  let premium = false; try{ premium = !!mtPremium(); }catch(e){}
  const pode = deco && !_menosMovimento();
  h.classList.toggle('mt-anim-natal', pode && natal);
  h.classList.toggle('mt-anim-anonovo', pode && anoNovo);
  h.classList.toggle('mt-anim-clima', pode && (premium || natal || anoNovo));
  _animPausa();
}
// pausa: app em segundo plano ou cena fora da tela
let _decoVisivel = true;
function _animPausa(){ document.documentElement.classList.toggle('mt-anim-pausa', document.hidden || !_decoVisivel); }
document.addEventListener('visibilitychange', _animPausa);
try{
  const el = document.getElementById('app-deco');
  if(el && 'IntersectionObserver' in window){
    new IntersectionObserver(es=>{ es.forEach(e=>{ _decoVisivel = e.isIntersecting || !document.querySelector('#scr-home.active'); }); _animPausa(); }).observe(el);
  }
}catch(e){}
try{ _mqMenosMov && _mqMenosMov.addEventListener && _mqMenosMov.addEventListener('change', mtAnimacoesConfere); }catch(e){}
['applyTheme','goTab','updateDeco','toggleDeco','mtPlanoVerifica'].forEach(f=>{ try{ if(typeof window[f] === 'function') mtGancho(f, { depois(){ try{ mtAnimacoesConfere(); }catch(e){} } }); }catch(e){} });

// ---------------- 3) Natal como tema padrão ----------------
function temaPadraoApp(){ return (typeof temporadaAtual === 'function' && temporadaAtual()) || 'zepp'; }   // RC 16: Natal ou Ano Novo na temporada
function mtTemaManual(){
  try{
    const t = state && state.prefs && state.prefs.tema;
    if(t && THEMES[t]) return t;                                   // escolha salva na conta
    const ls = localStorage.getItem(THEME_KEY), dono = localStorage.getItem('metatreino_theme_uid'), u = uidDados();
    if(ls && THEMES[ls] && ls !== 'zepp' && !temaSazonal(ls) && u && dono === u) return ls;   // escolha antiga, só no aparelho
  }catch(e){}
  return null;
}
let _natalAuto = false;   // nesta sessão o tema foi posto pelo padrão (não pela pessoa)
let _temaPadraoVisto = false;
function mtTemaPadraoConfere(){
  try{
    if(!state || !state.user) return;
    _temaPadraoVisto = true;
    const manual = mtTemaManual();
    if(manual){
      // a escolha chegou de outro aparelho depois que o padrão foi aplicado aqui → passa a valer já
      if(_natalAuto){ _natalAuto = false; if(currentTheme() !== normalizaTema(manual)) applyTheme(manual); }
      return;
    }
    const alvo = temaPadraoApp();
    if(alvo !== 'zepp'){
      _natalAuto = true;
      if(_temaEmUso() !== alvo) applyTheme(alvo, true);      // não grava nada: nem na conta nem no aparelho (é o padrão)
    }
  }catch(e){ console.log('tema padrão:', e); }
}
mtGancho('bootAfterAuth', { depois(){ mtTemaPadraoConfere(); try{ mtAnimacoesConfere(); }catch(e){} } });
mtGancho('goTab', { depois(){ if(!_temaPadraoVisto || (_natalAuto && mtTemaManual())) mtTemaPadraoConfere(); } });   // só na 1ª vez ou quando chega uma escolha de outro aparelho (nunca reaplica o Natal à força)
mtGancho('renderHome', { depois(){ if(!_temaPadraoVisto) mtTemaPadraoConfere(); } });
// o app.js aplica o tema antes de conhecer o Natal (que entra nesta parte do app-plus) e cairia em Brasa:
// aparelho sem tema guardado volta ao padrão do app (o mesmo que o index.html já tinha posto)
try{ if(!localStorage.getItem(THEME_KEY)) applyTheme(temaPadraoApp(), true); }catch(e){}
// sair da conta: o aparelho volta ao tema padrão do app (Natal na temporada) e esquece o tema "de antes do Natal"
if(typeof _mtTemaPadraoAparelho === 'function'){
  _mtTemaPadraoAparelho = function(){
    try{ localStorage.removeItem(THEME_KEY); localStorage.removeItem('metatreino_theme_uid'); localStorage.removeItem('metatreino_tema_fora_natal'); }catch(e){}
    try{ applyTheme(temaPadraoApp(), true); }catch(e){}
  };
}

(function(){ if(document.getElementById('anim-css')) return; const s = document.createElement('style'); s.id = 'anim-css';
  s.textContent = `
/* ---- Natal (Básico e Premium) ---- */
@keyframes natPisca{0%,40%{opacity:1}55%,80%{opacity:.12}100%{opacity:1}}   /* RC 15: apaga e acende de verdade (antes só esmaecia) */
@keyframes natBrilho{0%,100%{opacity:.65;transform:scale(.92)}50%{opacity:1;transform:scale(1.08)}}
@keyframes natLuz{0%,100%{opacity:.75}50%{opacity:1}}
html.mt-anim-natal #natal-orn .nl{animation:natPisca 2.4s ease-in-out infinite}
html.mt-anim-natal #app-deco .nat-estrela{transform-box:fill-box;transform-origin:center;animation:natBrilho 4s ease-in-out infinite}
html.mt-anim-natal #app-deco .c-luzes circle{animation:natPisca 2.2s ease-in-out infinite}
html.mt-anim-natal #app-deco .c-luzes circle:nth-child(2n){animation-delay:-.9s}
html.mt-anim-natal #app-deco .c-luzes circle:nth-child(3n){animation-delay:-1.7s}
html.mt-anim-natal #app-deco .nat-luz{animation:natLuz 5s ease-in-out infinite}
/* ---- clima (Premium em todos os temas; no Básico só no tema Natal) ---- */
@keyframes clGira{to{transform:rotate(360deg)}}
@keyframes clRespira{0%,100%{opacity:.85;transform:scale(.96)}50%{opacity:1;transform:scale(1.04)}}
@keyframes clNuvem{0%,100%{transform:translateX(0)}50%{transform:translateX(7px)}}
@keyframes clNuvem2{0%,100%{transform:translateX(0)}50%{transform:translateX(-5px)}}
@keyframes clChuva{0%{transform:translateY(-2px);opacity:0}25%{opacity:1}100%{transform:translateY(5px);opacity:0}}
@keyframes clFloco{0%{transform:translateY(-2px);opacity:0}30%{opacity:1}100%{transform:translateY(6px);opacity:0}}
@keyframes clRaio{0%,86%,100%{opacity:.35}88%{opacity:1}90%{opacity:.45}92%{opacity:.95}}
@keyframes clEstrela{0%,100%{opacity:.45}50%{opacity:1}}
@keyframes clNevoa{0%,100%{transform:translateX(0)}50%{transform:translateX(9px)}}
html.mt-anim-clima #app-deco .c-gira{transform-box:fill-box;transform-origin:center;animation:clGira 60s linear infinite}
html.mt-anim-clima #app-deco .c-halo{transform-box:fill-box;transform-origin:center;animation:clRespira 7s ease-in-out infinite}
html.mt-anim-clima #app-deco .c-nuvem{animation:clNuvem 11s ease-in-out infinite}
html.mt-anim-clima #app-deco .c-chuva{animation:clChuva 1.2s linear infinite}
html.mt-anim-clima #app-deco .c-chuva2{animation-delay:-.6s}
html.mt-anim-clima #app-deco .c-floco{animation:clFloco 3.2s linear infinite}
html.mt-anim-clima #app-deco .c-relampago{animation:clRaio 6s linear infinite}
html.mt-anim-clima #app-deco .c-estrela{animation:clEstrela 3.4s ease-in-out infinite}
html.mt-anim-clima #app-deco .c-estrela:nth-of-type(2n){animation-delay:-1.2s}
html.mt-anim-clima #app-deco .c-estrela:nth-of-type(3n){animation-delay:-2.3s}
html.mt-anim-clima #app-deco .c-nevoa{animation:clNevoa 12s ease-in-out infinite}
/* temas claros: brilho mais contido (a cena já é mais visível no fundo claro) */
html.tema-claro.mt-anim-clima #app-deco .c-halo{animation-name:clRespiraClaro}
@keyframes clRespiraClaro{0%,100%{opacity:.9}50%{opacity:1}}
/* pausa (segundo plano / cena fora da tela) e acessibilidade */
html.mt-anim-pausa #app-deco *, html.mt-anim-pausa #natal-orn *{animation-play-state:paused!important}
@media (prefers-reduced-motion:reduce){#app-deco *,#natal-orn *{animation:none!important}}
`;
  document.head.appendChild(s); })();
try{ mtAnimacoesConfere(); }catch(e){}
Object.assign(window, { mtAnimacoesConfere, temaPadraoApp, mtTemaManual, mtTemaPadraoConfere });
