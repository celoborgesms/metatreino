// =====================================================================
// RC 36.34 — AJUSTES PEDIDOS PELO MARCELO (25/12)
//  • Próxima conquista no Início: selo redondo cinza, com cadeado e anel de progresso. A arte só ganha cor quando é conquistada.
//  • ✕ da carta: volta para onde a pessoa estava (lista no mesmo ponto, Notificações ou a tela), e não fecha tudo.
//  • Início, com mais de uma atividade no dia: o cartão mostra o tempo daquela atividade e, à parte, o total. Antes a bike aparecia com o tempo da corrida somado.
//  • Contador da carta: o número da carta na coleção, o mesmo do verso.
// =====================================================================
(function(){
  'use strict';
  const C = window.MT_CARTAS || {}, $ = i => document.getElementById(i);

  window.mtSeloProx = (t, atual, alvo) => window.mtSelo(t, { ok:false, pct:100*atual/alvo, mudo:1 });   // RC 36.61: o desenho deste círculo virou o de todas as conquistas

  // ---------- de onde a carta foi aberta ----------
  let origem = '', ponto = 0, daNotif = 0, carta = '', altura = null, saiu = '', tocou = 0, voltarEm = 0;
  const naCarta = () => !!document.querySelector('#modal-inner .ct-cena, #modal-inner .cqd');
  const cartao = id => { const b = $('modal-inner'); return b && [...b.querySelectorAll('[onclick*="openTrophyDetail"]')].filter(q => q.offsetHeight && (q.getAttribute('onclick') || '').includes("'" + id + "'")).pop(); };
  const abr0 = window.mt36Abrir;
  if(typeof abr0 === 'function') window.mt36Abrir = function(chave){ daNotif = /^cq:/.test(String(chave)) && !/^cq:mes:/.test(String(chave)) ? Date.now() : 0; return abr0.apply(this, arguments); };
  const det0 = window.openTrophyDetail;
  window.openTrophyDetail = function(id){
    const mb = $('modal-back'), box = $('modal-inner'), aberta = mb && mb.classList.contains('on');
    if(!(aberta && naCarta())){   // de uma carta para a outra, a origem continua a mesma
      if(daNotif && Date.now() - daNotif < 1500) origem = 'notif';
      else if(aberta && $('cq-filtros')){ origem = 'lista'; saiu = id; ponto = box.scrollTop || 0; const e = cartao(id); altura = e ? e.getBoundingClientRect().top : null; }
      else { origem = 'tela'; altura = null; }
      daNotif = 0; }
    carta = id;
    const r = det0.apply(this, arguments);
    try{ const c = [...document.querySelectorAll('#modal-inner .ct-nav>div')].find(e => /^\d+ de \d+$/.test(e.textContent.trim())); if(c && C[id]) c.textContent = `Carta ${C[id][1]} de ${Object.keys(C).length}`; }catch(e){}
    return r;
  };
  function volta(){
    const o = origem, y = ponto; origem = '';
    if(o === 'notif'){ window.mtSeguraFundo && mtSeguraFundo(); closeModal(); return; }   // RC 36.61: quem volta para Notificações é a parte rc3661-b, para o ✕, o Fechar e o Voltar do Android
    lista(o === 'lista' ? y : 0);   // RC 36.64: de qualquer lugar (Início, Desafios, lista), fechar a carta leva às conquistas, na mesma carta
  }
  // a lista na posição de antes; se a carta não estiver à vista (veio de outra tela ou passou pelas setas), rola até ela
  function lista(y){
    const id = carta, id0 = saiu, alt = altura; altura = null; window._trophyScroll = y; openTrophiesKeepScroll(); tocou = Date.now();
    const b = $('modal-inner'), poe = () => { if(!b || !$('cq-filtros')) return; b.scrollTop = y; const e = cartao(id); if(!e) return;
      const k = e.getBoundingClientRect(), m = b.getBoundingClientRect(); if(alt != null && id === id0){ b.scrollTop += k.top - alt; return; }   // a mesma carta, no mesmo ponto da tela (a altura da lista muda conforme ela desenha)
      if(k.top < m.top + 60 || k.bottom > m.bottom - 80) b.scrollTop += k.top - m.top - Math.max(70, (m.height - k.height)/2); };
    // as imagens de cima podem mudar a altura logo depois: confere mais duas vezes, se a pessoa ainda não rolou
    let mexeu = false; const mx = () => { mexeu = true; }, de = () => { if(!mexeu) poe(); }; ['touchmove', 'wheel', 'keydown'].forEach(t => addEventListener(t, mx, { once:true, passive:true, capture:true }));
    poe(); requestAnimationFrame(() => { de(); setTimeout(de, 60); setTimeout(de, 280); });
  }
  window.mtCartaVolta = volta;
  // Voltar do Android dentro da carta: a janela já fechou quando chega aqui; abre a lista no lugar
  if(typeof mtGancho === 'function') mtGancho('closeModal', { antes(){ const e = window.event; voltarEm = e && e.type === 'popstate' ? Date.now() : 0; } });
  { const mb = $('modal-back'); let era = false; if(mb && window.MutationObserver) new MutationObserver(() => { const on = mb.classList.contains('on'); if(on === era) return; era = on; if(on || !origem || origem === 'notif' || !naCarta() || Date.now() - voltarEm > 700) return;   // quem fechou foi o app, não o Voltar
    const o = origem, c = carta, y = o === 'lista' ? ponto : 0, s = (document.querySelector('.screen.active') || {}).id;
    setTimeout(() => { if(origem !== o || carta !== c || mb.classList.contains('on') || ((document.querySelector('.screen.active') || {}).id) !== s) return; origem = ''; lista(y); }, 90); }).observe(mb, { attributes:true, attributeFilter:['class'] }); }
  // segundo toque seguido no ✕: a lista acabou de abrir no mesmo lugar e fecharia junto
  document.addEventListener('click', e => { if(Date.now() - tocou < 450 && $('cq-filtros') && e.target.closest && e.target.closest('#modal-inner .jan-x')){ e.preventDefault(); e.stopImmediatePropagation(); } }, true);
  document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('#modal-inner .jan-x, #modal-inner .cq-x, #modal-inner button[onclick*="openTrophiesKeepScroll"]'); if(!b || !origem || !naCarta()) return; e.preventDefault(); e.stopImmediatePropagation(); volta(); }, true);

  // ---------- treino concluído no Início ----------
  const hm = m => { m = Math.round(m); const h = Math.floor(m/60); return h ? `${h} h${m%60 ? ` ${String(m%60).padStart(2, '0')} min` : ''}` : `${m} min`; };
  function concluido(){
    try{
      const e = document.querySelector('#today-slot .today'); if(!e || e.dataset.a34 || !/conclu/i.test((e.querySelector('.today-label') || {}).textContent || '')) return;
      const M = state.modules[state.active], ini = new Date().setHours(0, 0, 0, 0), L = ((M && M.history) || []).filter(x => x && x.at >= ini).sort((a, b) => b.at - a.at), tit = e.querySelector('.today-title'); if(!L.length || !tit) return;
      const liso = v => String(v || '').replace(/[\s\u00a0]+/g, '').replace(/\./g, ','), x = L.find(y => y.name && liso(tit.textContent).includes(liso(y.name))) || null;
      const br = n => { if(n.nodeType === 3) n.nodeValue = n.nodeValue.replace(/(\d+)\.(\d{1,2})\s?km\b/g, '$1,$2 km').replace(/(\d)km\b/g, '$1 km'); else n.childNodes.forEach(br); }; br(tit); e.querySelectorAll('.today-meta .chip').forEach(br);
      if(L.length < 2 || !x || !(x.duration > 0)) return;
      const c = [...e.querySelectorAll('.today-meta .chip')].find(q => q.querySelector('[data-i="clock"]')); if(!c) return;
      const t = [...c.childNodes].filter(n => n.nodeType === 3 && n.nodeValue.trim()).pop(); if(!t) return; e.dataset.a34 = 1; t.nodeValue = ' ' + hm(x.duration);   // marca só depois de acertar: o cartão é montado em etapas
      c.parentElement.insertAdjacentHTML('afterend', `<div class="a34-tot">Hoje no total: ${L.length} atividades · ${hm(L.reduce((s, y) => s + (+y.duration || 0), 0))}</div>`);
    }catch(err){ console.log('cartão concluído:', String(err)); }
  }
  const vaga = $('today-slot'); if(vaga) new MutationObserver(() => { concluido(); setTimeout(concluido, 250); }).observe(vaga, { childList:true, subtree:true }); concluido();

  const s = document.createElement('style'); s.id = 'rc3634-ajustes';
  s.textContent = `
.a34-tot{font-size:13px;color:var(--text-dim);margin-top:8px}
#home-evo .mt3618-prox .px-f{display:block;text-transform:none;letter-spacing:0;font-weight:500;margin-top:2px}`;
  document.head.appendChild(s);
})();
