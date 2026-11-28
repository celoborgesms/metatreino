// =====================================================================
// 85. RC 10 — Atualização 2: editar os cards na própria tela (toque longo), Início e Progresso
// ---------------------------------------------------------------------
// • Segurar um bloco por ~0,55 s (sem arrastar o dedo) entra no modo de edição. Rolagem normal não ativa:
//   qualquer movimento de 10 px, rolagem da página ou soltar antes cancela. O toque que ativou NÃO abre o card.
// • No modo de edição: os blocos balançam de leve, cada um que pode sair ganha um ✕, e dá para segurar e
//   arrastar para mudar a ordem. Barra no rodapé: Desfazer · Padrão · Mais opções · Concluir.
// • NÃO é um sistema novo de personalização: usa exatamente os mesmos dados e funções de antes —
//   Início: state.inicioOcultos / state.inicioOrdem + aplicaInicio (partes 16 e 28);
//   Progresso: _pfCfg().ocultos / .ordem por modalidade + perfAplica (parte 54, bloco a bloco é Premium).
//   Por isso fica salvo na conta e sincroniza como sempre. O botão "Personalizar" continua igual e ganhou
//   "Editar na própria tela"; as duas formas mexem na mesma configuração.
// • Proteções: o treino de hoje e os avisos não entram (não são blocos personalizáveis); pelo menos um bloco
//   fica visível; "Padrão" pede confirmação. No computador (colunas) dá para remover, mas não arrastar.
// • Não muda o conteúdo nem o funcionamento interno de nenhum card.
// =====================================================================
const ED_TEMPO = 550, ED_TOL = 10, ED_SEGURA_ARRASTE = 180;
const ED = { on:false, tela:null, desfazer:null, arrasto:null };

function _edVisivel(el){ return !!(el && el.isConnected && el.getClientRects().length && getComputedStyle(el).display !== 'none'); }

// ---------- adaptadores: onde está cada bloco e onde a escolha é salva ----------
const ED_TELAS = {
  'scr-home': {
    nome:'Início',
    pode(){ return true; },
    itens(){
      const wrap = document.querySelector('#scr-home .wrap'); if(!wrap) return [];
      return inicioOrdem().filter(k=>k !== 'evento').map(k=>{
        const els = INICIO_MOVEIS[k].map(s=>wrap.querySelector(':scope > ' + s)).filter(_edVisivel);
        const b = INICIO_BLOCOS.find(x=>x.k === k);
        return els.length ? { k, els, removivel: !!b, nome: b ? b.nome : 'Indicadores' } : null;
      }).filter(Boolean);
    },
    // indicadores: cada um pode sair sozinho (mesma lista da janela Personalizar)
    subitens(){
      return INICIO_BLOCOS.filter(b=>b.grupo === 'ind').map(b=>{ const el = document.querySelector(b.sel[0]); return _edVisivel(el) ? { k:b.k, el, nome:b.nome } : null; }).filter(Boolean);
    },
    ocultos(){ return inicioOcultos(); },
    ocultar(k){ state.inicioOcultos = [...new Set([...inicioOcultos(), k])]; },
    mostrar(k){ state.inicioOcultos = inicioOcultos().filter(x=>x !== k); },
    ordem(){ return inicioOrdem(); },
    gravaOrdem(o){ state.inicioOrdem = o; },
    aplica(){ aplicaInicio(); },
    padrao(){ state.inicioOrdem = null; state.inicioOrdemInd = null; state.inicioOcultos = []; },
    foto(){ return JSON.stringify({ o:state.inicioOrdem || null, oi:state.inicioOrdemInd || null, h:state.inicioOcultos || [] }); },
    volta(f){ const v = JSON.parse(f); state.inicioOrdem = v.o; state.inicioOrdemInd = v.oi; state.inicioOcultos = v.h; },
    maisOpcoes(){ openPersonalizarInicio(); }
  },
  'scr-perf': {
    nome:'Progresso',
    pode(){ return _pfPremium(); },
    itens(){
      const wrap = document.querySelector('#scr-perf .wrap'); if(!wrap) return [];
      const mod = _pfBlocosMod();
      return perfOrdem().filter(k=>mod.includes(k)).map(k=>{
        const b = PERF_BLOCOS.find(x=>x.k === k);
        const els = b.sel.map(s=>wrap.querySelector(':scope > ' + s)).filter(_edVisivel);
        return els.length ? { k, els, removivel:true, nome:b.nome } : null;
      }).filter(Boolean);
    },
    subitens(){ return []; },
    ocultos(){ return perfOcultos(); },
    ocultar(k){ _pfCfg().ocultos = [...new Set([...perfOcultos(), k])]; },
    mostrar(k){ _pfCfg().ocultos = perfOcultos().filter(x=>x !== k); },
    ordem(){ return perfOrdem(); },
    gravaOrdem(o){ _pfCfg().ordem = o; },
    aplica(){ perfAplica(); },
    padrao(){ _pfCfg().ordem = null; _pfCfg().ocultos = []; },
    foto(){ const c = _pfCfg(); return JSON.stringify({ o:c.ordem || null, h:c.ocultos || [] }); },
    volta(f){ const v = JSON.parse(f); _pfCfg().ordem = v.o; _pfCfg().ocultos = v.h; },
    maisOpcoes(){ openPersonalizarProgresso(); }
  }
};
function _edA(){ return ED_TELAS[ED.tela]; }
function _edItemDe(alvo){
  const tela = alvo.closest && alvo.closest('#scr-home, #scr-perf'); if(!tela) return null;
  const A = ED_TELAS[tela.id]; if(!A) return null;
  const it = A.itens().find(i=>i.els.some(e=>e.contains(alvo)));
  return it ? { tela:tela.id, it } : null;
}

// ---------- 1. toque longo ----------
let _edLp = null;
function _edLpCancela(){ if(_edLp){ clearTimeout(_edLp.t); _edLp = null; } document.documentElement.classList.remove('mt-lp'); }
document.addEventListener('pointerdown', e=>{
  if(ED.on || e.button > 0 || !e.isPrimary) return;
  if($('modal-back') && $('modal-back').classList.contains('on')) return;
  if(e.target.closest && e.target.closest('input, textarea, select, [contenteditable], .nr-campo')) return;
  const m = _edItemDe(e.target); if(!m) return;
  _edLpCancela();
  document.documentElement.classList.add('mt-lp');   // sem seleção de texto/menu do Android durante o toque
  _edLp = { x:e.clientX, y:e.clientY, sy:scrollY, tela:m.tela, k:m.it.k,
    t:setTimeout(()=>{ const lp = _edLp; _edLp = null; if(!lp) return;
      ED._engole = Date.now();            // o "click" que vem ao soltar não abre o card
      try{ navigator.vibrate && navigator.vibrate(12); }catch(e){}
      mtEdicaoEntra(lp.tela, lp.k); }, ED_TEMPO) };
}, true);
document.addEventListener('pointermove', e=>{ if(_edLp && (Math.abs(e.clientX - _edLp.x) > ED_TOL || Math.abs(e.clientY - _edLp.y) > ED_TOL)) _edLpCancela(); }, true);
['pointerup','pointercancel','dragstart'].forEach(ev=>document.addEventListener(ev, ()=>{ if(_edLp) _edLpCancela(); else document.documentElement.classList.remove('mt-lp'); }, true));
window.addEventListener('scroll', ()=>{ if(_edLp && Math.abs(scrollY - _edLp.sy) > 4) _edLpCancela(); }, { passive:true, capture:true });
document.addEventListener('contextmenu', e=>{ if(_edLp || ED.on || (ED._engole && Date.now() - ED._engole < 1200)) { if(e.target.closest && e.target.closest('#scr-home, #scr-perf')) e.preventDefault(); } }, true);
// cliques: o que ativou a edição não conta; durante a edição, tocar num card não abre nada
document.addEventListener('click', e=>{
  if(e.target.closest && e.target.closest('#ed-barra, .ed-x')) return;   // controles da edição sempre respondem
  // RC 12: só engole o clique que cai na própria tela editada (antes podia engolir o 1º toque numa janela, ex.: confirmar "Padrão")
  if(ED._engole && Date.now() - ED._engole < 900 && e.target.closest && e.target.closest('#scr-home, #scr-perf')){ ED._engole = 0; e.preventDefault(); e.stopPropagation(); return; }
  if(!ED.on) return;
  if(e.target.closest && e.target.closest('#' + ED.tela)){ e.preventDefault(); e.stopPropagation(); }
}, true);

// ---------- 2. entrar / sair / desenhar ----------
function mtEdicaoEntra(tela, k){
  tela = tela || (state.ui && state.ui.tab === 'perf' ? 'scr-perf' : 'scr-home');
  const A = ED_TELAS[tela]; if(!A) return;
  if(!A.pode()){   // Progresso no plano Gratuito: a escolha bloco a bloco é Premium (igual à janela)
    toast('Editar bloco por bloco faz parte do Premium. Abrindo as opções do Progresso.');
    try{ A.maisOpcoes(); }catch(e){} return;
  }
  if(ED.on && ED.tela === tela) return;
  if(ED.on) mtEdicaoSai();
  try{ closeModal(); }catch(e){}
  ED.on = true; ED.tela = tela; ED.desfazer = null;
  document.documentElement.classList.add('mt-editando');
  $(tela).classList.add('ed-on');
  _edDesenha();
  if(k){ const it = A.itens().find(i=>i.k === k); if(it) it.els[0].classList.add('ed-foco'); setTimeout(()=>{ try{ it.els[0].classList.remove('ed-foco'); }catch(e){} }, 600); }
}
function mtEdicaoSai(){
  if(!ED.on) return;
  _edArrastoFim(null, true);
  const tela = $(ED.tela); if(tela) tela.classList.remove('ed-on');
  document.querySelectorAll('.ed-item, .ed-sub').forEach(e=>{ e.classList.remove('ed-item','ed-sub','ed-par','ed-foco'); e.style.animationDelay = ''; });
  document.querySelectorAll('.ed-x').forEach(x=>x.remove());
  const b = $('ed-barra'); if(b) b.remove();
  document.documentElement.classList.remove('mt-editando'); document.documentElement.style.removeProperty('--ed-h');
  ED.on = false; ED.tela = null; ED.desfazer = null;
}
function _edDesenha(){
  if(!ED.on) return; const A = _edA();
  document.querySelectorAll('.ed-x').forEach(x=>x.remove());
  document.querySelectorAll('.ed-item, .ed-sub').forEach(e=>e.classList.remove('ed-item','ed-sub','ed-par'));
  const itens = A.itens(); let n = 0;
  itens.forEach(it=>{
    it.els.forEach((el, j)=>{ el.classList.add('ed-item'); if(n % 2) el.classList.add('ed-par'); el.style.animationDelay = `${(n % 5) * -0.07}s`; el.dataset.edK = it.k; });
    if(it.removivel) it.els[0].insertAdjacentHTML('beforeend', `<button type="button" class="ed-x" data-k="${it.k}" aria-label="Esconder ${mtEsc(it.nome)}" onclick="mtEdicaoRemove('${it.k}')">✕</button>`);
    n++;
  });
  A.subitens().forEach(s=>{ s.el.classList.add('ed-sub'); s.el.insertAdjacentHTML('beforeend', `<button type="button" class="ed-x ed-x-sub" data-k="${s.k}" aria-label="Esconder ${mtEsc(s.nome)}" onclick="mtEdicaoRemove('${s.k}')">✕</button>`); });
  let b = $('ed-barra');
  if(!b){ b = document.createElement('div'); b.id = 'ed-barra'; b.setAttribute('role', 'toolbar'); b.setAttribute('aria-label', 'Editar ' + A.nome); document.body.appendChild(b); }
  const desk = document.documentElement.classList.contains('mt-desk');
  // RC 12: barra sólida encaixada no rodapé (a barra de abas sai enquanto edita); instruções em linhas próprias
  b.innerHTML = `<div class="ed-dica">${desk ? '' : '<span class="ed-dl"><span class="ed-ico" aria-hidden="true">⇅</span>Segure e arraste para mudar a ordem</span>'}
      <span class="ed-dl"><span class="ed-ico ed-ico-x" aria-hidden="true">✕</span>Toque no ✕ para esconder um bloco</span></div>
    <div class="ed-bts">
      ${ED.desfazer ? `<button type="button" class="ed-b" onclick="mtEdicaoDesfaz()">Desfazer</button>` : ''}
      <button type="button" class="ed-b" onclick="mtEdicaoPadrao()">Padrão</button>
      <button type="button" class="ed-b" onclick="mtEdicaoMais()">Mais opções</button></div>
    <button type="button" class="ed-b ed-ok" onclick="mtEdicaoSai()">Concluir</button>`;
  // espaço no fim da tela do tamanho real da barra: o último bloco sempre pode subir acima dela
  requestAnimationFrame(()=>{ try{ document.documentElement.style.setProperty('--ed-h', Math.ceil(b.getBoundingClientRect().height) + 'px'); }catch(e){} });
}
function _edRegistra(A){ A = A || _edA(); if(A) ED.desfazer = A.foto(); }
function _edSalva(A){ A = A || _edA(); saveData(); if(A) A.aplica(); requestAnimationFrame(_edDesenha); }

// ---------- 3. remover, desfazer, padrão ----------
function mtEdicaoRemove(k){
  if(!ED.on) return; const A = _edA();
  const sub = A.subitens().some(s=>s.k === k);
  if(!sub){   // pelo menos um bloco precisa ficar (o treino de hoje e os avisos não contam: são fixos)
    const vis = A.itens().filter(i=>i.removivel && i.k !== k);
    if(!vis.length){ toast('Pelo menos um bloco precisa ficar na tela.'); return; }
  }
  _edRegistra(); A.ocultar(k);
  const nome = (sub ? A.subitens().find(s=>s.k === k) : A.itens().find(i=>i.k === k) || {}).nome || 'Bloco';
  _edSalva(); toast(`${nome} escondido. Volta em "Mais opções".`);
}
function mtEdicaoDesfaz(){ if(!ED.on || !ED.desfazer) return; const A = _edA(); A.volta(ED.desfazer); ED.desfazer = null; _edSalva(); toast('Desfeito.'); }
function mtEdicaoPadrao(){
  if(!ED.on) return; const A = _edA();
  appConfirm(`${A.nome} volta para a ordem original, com todos os blocos visíveis.`, ()=>{ _edRegistra(A); A.padrao(); _edSalva(A); toast(`${A.nome} no padrão.`); },
    { title:'Voltar ao padrão?', okLabel:'Voltar ao padrão' });
}
function mtEdicaoMais(){ if(!ED.on) return; const A = _edA(); mtEdicaoSai(); A.maisOpcoes(); }

// ---------- 4. arrastar para mudar a ordem (segurar ~0,2 s no modo de edição) ----------
function _edCentro(els){ const r0 = els[0].getBoundingClientRect(), r1 = els[els.length-1].getBoundingClientRect(); return (r0.top + r1.bottom)/2; }
function _edTopo(els){ return els[0].getBoundingClientRect().top; }
document.addEventListener('pointerdown', e=>{
  if(!ED.on || !e.isPrimary || e.button > 0) return;
  if(document.documentElement.classList.contains('mt-desk')) return;
  if(e.target.closest && e.target.closest('.ed-x, #ed-barra')) return;
  const tela = e.target.closest && e.target.closest('#' + ED.tela); if(!tela) return;
  const it = _edA().itens().find(i=>i.els.some(el=>el.contains(e.target))); if(!it) return;
  _edArrastoFim(null, true);
  _edTrava(true);   // precisa estar pronto antes do primeiro movimento do dedo; sai no fim do toque
  const d = { k:it.k, pid:e.pointerId, x:e.clientX, y0:e.clientY, y:e.clientY, sy0:scrollY, base:0, ativo:false, mexeu:false, raf:0 };
  d.t = setTimeout(()=>{ if(ED.arrasto !== d) return; d.ativo = true; d.antes = _edA().foto();
    _edEls(d).forEach(el=>el.classList.add('ed-arrastando')); try{ navigator.vibrate && navigator.vibrate(8); }catch(er){} }, ED_SEGURA_ARRASTE);
  ED.arrasto = d;
}, true);
function _edEls(d){ const it = _edA().itens().find(i=>i.k === d.k); return it ? it.els : []; }
function _edDesenhaArrasto(d){ d.raf = 0; const dy = d.y - d.y0 + (scrollY - d.sy0) - d.base; _edEls(d).forEach(el=>{ el.style.transform = `translateY(${dy}px) scale(1.015)`; }); }
function _edTroca(d, dir){
  const A = _edA(); const vis = A.itens(); const i = vis.findIndex(x=>x.k === d.k); const viz = vis[i + dir]; if(!viz) return false;
  const els = _edEls(d); const antes = _edTopo(els) - (parseFloat(((els[0].style.transform||'').match(/translateY\((-?[\d.]+)px/)||[0,0])[1])||0);
  const o = A.ordem().slice(); const a = o.indexOf(d.k), b = o.indexOf(viz.k); if(a < 0 || b < 0) return false;
  o[a] = viz.k; o[b] = d.k; A.gravaOrdem(o); A.aplica();
  const depois = _edTopo(_edEls(d)) - (parseFloat(((els[0].style.transform||'').match(/translateY\((-?[\d.]+)px/)||[0,0])[1])||0);
  d.base += depois - antes; d.mexeu = true;
  // o vizinho desliza para o novo lugar (sem pular)
  viz.els.forEach(el=>{ el.style.transition = 'none'; el.style.transform = `translateY(${-dir * (els.reduce((t,x)=>t + x.offsetHeight, 0) + 12)}px)`; requestAnimationFrame(()=>{ el.style.transition = 'transform .18s ease'; el.style.transform = ''; setTimeout(()=>{ el.style.transition = ''; }, 200); }); });
  try{ navigator.vibrate && navigator.vibrate(6); }catch(er){}
  return true;
}
document.addEventListener('pointermove', e=>{
  const d = ED.arrasto; if(!d || e.pointerId !== d.pid) return;
  if(!d.ativo){ if(Math.abs(e.clientY - d.y0) > ED_TOL || Math.abs(e.clientX - d.x) > ED_TOL){ clearTimeout(d.t); ED.arrasto = null; _edTrava(false); } return; }   // mexeu antes: é rolagem
  e.preventDefault(); d.y = e.clientY;
  if(e.clientY < 70) scrollBy(0, -10); else if(e.clientY > innerHeight - 150) scrollBy(0, 10);
  if(!d.raf) d.raf = requestAnimationFrame(()=>_edDesenhaArrasto(d));
  const vis = _edA().itens(); const i = vis.findIndex(x=>x.k === d.k); const meio = _edCentro(_edEls(d));
  const prev = vis[i-1], next = vis[i+1];
  if(prev && meio < _edCentro(prev.els)){ _edTroca(d, -1); _edDesenhaArrasto(d); }
  else if(next && meio > _edCentro(next.els)){ _edTroca(d, 1); _edDesenhaArrasto(d); }
}, { capture:true, passive:false });
// com o arrasto ativo, o dedo não rola a página. O ouvinte não passivo só existe DURANTE o arrasto
// (fora dele a rolagem continua livre e sem custo — a regra de acabamento das versões anteriores).
function _edTravaToque(e){ if(ED.arrasto && ED.arrasto.ativo) e.preventDefault(); }
function _edTrava(on){ if(on) document.addEventListener('touchmove', _edTravaToque, { capture:true, passive:false }); else document.removeEventListener('touchmove', _edTravaToque, { capture:true }); }
function _edArrastoFim(e, silencioso){
  const d = ED.arrasto; if(!d) return; if(e && e.pointerId !== d.pid) return;
  _edTrava(false); clearTimeout(d.t); if(d.raf) cancelAnimationFrame(d.raf); ED.arrasto = null;
  _edEls(d).forEach(el=>{ el.classList.remove('ed-arrastando'); el.style.transition = 'transform .16s ease'; el.style.transform = ''; setTimeout(()=>{ el.style.transition = ''; }, 170); });
  if(d.ativo && d.mexeu && !silencioso){ ED.desfazer = d.antes; ED._engole = Date.now(); _edSalva(); }
  else if(d.ativo) ED._engole = Date.now();
}
['pointerup','pointercancel'].forEach(ev=>document.addEventListener(ev, e=>_edArrastoFim(e), true));

// ---------- 5. integração ----------
// redesenhos da tela (dados novos, sincronização) tiram os ✕: desenha de novo enquanto edita
mtGancho('renderHome', { depois(){ if(ED.on && ED.tela === 'scr-home') requestAnimationFrame(_edDesenha); } });
mtGancho('perfAplica', { depois(){ if(ED.on && ED.tela === 'scr-perf' && !ED.arrasto && !document.querySelector('.ed-x')) requestAnimationFrame(_edDesenha); } });
mtGancho('goTab', { antes(){ if(ED.on) mtEdicaoSai(); } });
mtGancho('openPersonalizarInicio', { depois(){ _edBotaoJanela('scr-home'); } });
mtGancho('openPersonalizarProgresso', { depois(){ if(_pfPremium()) _edBotaoJanela('scr-perf'); } });
function _edBotaoJanela(tela){
  const mi = $('modal-inner'); if(!mi || mi.querySelector('#ed-na-tela')) return;
  const h = mi.querySelector('h3'); if(!h) return;
  h.insertAdjacentHTML('afterend', `<button type="button" id="ed-na-tela" class="btn btn-ghost btn-block" style="margin:0 0 10px" onclick="mtEdicaoEntra('${tela}')">Editar na própria tela</button><p class="mt-muted" style="font-size:11.5px;margin:-4px 2px 10px">Dica: segurar qualquer bloco ${tela === 'scr-home' ? 'do Início' : 'do Progresso'} também abre a edição.</p>`);
}
// rodapé: uma dica curta de que segurar também edita (o link de sempre continua)
function _edDicaRodape(id){ const a = $(id); if(a && !a.querySelector('.ed-dica-rod')) a.insertAdjacentHTML('beforeend', '<span class="ed-dica-rod"> · ou segure um bloco</span>'); }
mtGancho('aplicaInicio', { depois(){ _edDicaRodape('home-personalizar'); } });
mtGancho('perfAplica', { depois(){ if(_pfPremium()) _edDicaRodape('perf-personalizar'); } });
document.addEventListener('keydown', e=>{ if(e.key === 'Escape' && ED.on) mtEdicaoSai(); });

(function(){ if(document.getElementById('ed-css')) return; const s = document.createElement('style'); s.id = 'ed-css';
  s.textContent = `
html.mt-lp #scr-home, html.mt-lp #scr-perf{-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}
#scr-home .wrap > *, #scr-perf .wrap > *{-webkit-touch-callout:none}
.ed-on .ed-item{position:relative;animation:edBalanca 1.15s ease-in-out infinite;transform-origin:50% 50%;-webkit-user-select:none;user-select:none;touch-action:manipulation}
.ed-on .ed-item.ed-par{animation-direction:alternate-reverse}
.ed-on .ed-item.ed-arrastando{animation:none;z-index:30;box-shadow:0 14px 34px rgba(0,0,0,.38);transition:box-shadow .15s}
.ed-on .ed-item.ed-foco{outline:2px solid var(--primary);outline-offset:3px}
.ed-on .ed-sub{position:relative}
@keyframes edBalanca{0%,100%{transform:rotate(-.32deg)}50%{transform:rotate(.32deg)}}
@media (prefers-reduced-motion:reduce){.ed-on .ed-item{animation:none;outline:1px dashed var(--border);outline-offset:3px}}
.ed-x{position:absolute;top:-9px;right:-7px;z-index:31;width:30px;height:30px;border-radius:50%;border:2.5px solid var(--bg,#0b0e12);background:var(--text-strong,#fff);color:var(--bg,#0b0e12);
  font-size:13px;font-weight:900;line-height:1;display:grid;place-items:center;box-shadow:0 0 0 1px var(--border-strong,rgba(255,255,255,.2)),0 3px 10px rgba(0,0,0,.40);cursor:pointer;padding:0}
.ed-x::after{content:'';position:absolute;inset:-8px;border-radius:50%}
html.tema-claro .ed-x{background:#1b2230;color:#fff;border-color:#fff}
.ed-x-sub{top:-6px;right:-4px;width:26px;height:26px;font-size:11px}
.ed-x:focus-visible{outline:2px solid var(--primary);outline-offset:2px}
/* RC 12: fundo SÓLIDO (antes era a cor do cartão, que é semitransparente e deixava o texto dos blocos aparecer por trás) */
#ed-barra{position:fixed;left:0;right:0;bottom:0;z-index:900;max-width:600px;margin:0 auto;
  background:linear-gradient(var(--surface-2,#1b2027),var(--surface-2,#1b2027)),var(--bg,#0b0e12);
  border:1px solid var(--border-strong,rgba(255,255,255,.18));border-bottom:0;border-radius:20px 20px 0 0;
  padding:12px 14px calc(env(safe-area-inset-bottom,0px) + 12px);box-shadow:0 -10px 30px rgba(0,0,0,.38);animation:edSobe .22s ease-out both}
@keyframes edSobe{from{transform:translateY(24px);opacity:0}to{transform:none;opacity:1}}
.ed-dica{display:flex;flex-direction:column;gap:5px;margin:0 2px 10px;font-size:13px;line-height:1.3;color:var(--text,#eef1f4);font-weight:600}
.ed-dl{display:flex;align-items:center;gap:8px;min-width:0}
.ed-ico{flex:0 0 auto;width:20px;height:20px;border-radius:50%;display:grid;place-items:center;font-size:11px;font-weight:900;background:var(--tint-primary,rgba(255,255,255,.1));color:var(--primary)}
.ed-ico-x{background:var(--text-strong,#fff);color:var(--bg,#0b0e12);font-size:10px}
html.tema-claro .ed-ico-x{background:#1b2230;color:#fff}
.ed-bts{display:flex;gap:8px;margin-bottom:8px}
.ed-b{flex:1;min-width:0;height:42px;border-radius:12px;border:1px solid var(--border-strong,rgba(255,255,255,.18));background:var(--bg,#0b0e12);color:var(--text-strong,var(--text));font:inherit;font-size:13px;font-weight:700;cursor:pointer;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;padding:0 6px}
.ed-b.ed-ok{display:block;width:100%;height:46px;font-size:15px;background:var(--primary);border-color:var(--primary);color:var(--on-primary,#fff)}
.ed-b:active{transform:scale(.98)}
html.mt-editando:not(.mt-desk) #tabbar, html.mt-editando:not(.mt-desk) #ma-fab{transform:translateY(130%);opacity:0;pointer-events:none;transition:transform .2s ease,opacity .2s ease}
html.mt-desk #ed-barra{left:auto;right:24px;bottom:24px;width:420px;border-radius:18px;border-bottom:1px solid var(--border-strong,rgba(255,255,255,.18));padding-bottom:12px}
html.mt-editando #scr-home .wrap, html.mt-editando #scr-perf .wrap{padding-bottom:calc(var(--ed-h,190px) + 20px)}
@media (max-width:340px){.ed-b{font-size:12px}.ed-dica{font-size:12px}}
@media (prefers-reduced-motion:reduce){#ed-barra{animation:none}}
`;
  document.head.appendChild(s); })();
Object.assign(window, { mtEdicaoEntra, mtEdicaoSai, mtEdicaoRemove, mtEdicaoDesfaz, mtEdicaoPadrao, mtEdicaoMais, ED });
