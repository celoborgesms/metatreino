// =====================================================================
// RC 36.62 — A HISTÓRIA DA CONQUISTA ESPECIAL GANHA CENAS. Teste: testes/ia/rc3662_historia.py
//  Antes, as frases apareciam numa tela preta. Agora cada assunto tem um cenário em 3D (fonte/arte/historia), com movimento de câmera lento e um efeito leve.
//  • O texto continua só no painel ADM (config/specialAward). Aqui não há nenhuma frase pessoal: o app escolhe a cena por palavras comuns.
//  • Sem palavra conhecida, a cena anterior continua. Sem internet ou sem a imagem, fica o fundo escuro de sempre.
//  • Pausar, velocidade, pular e reviver continuam iguais. As imagens só são baixadas quando a história é aberta.
// =====================================================================
(function(){
  if(typeof window === 'undefined' || typeof document === 'undefined' || typeof mtGancho !== 'function') return;
  const R = [   // a primeira que combinar vale
    ['final', /n[oó]s dois|maior conquista|aplicativo/],
    ['caixa', /\ban[eé]is\b|\banel\b|alian[cç]a|t[eê]nis\b|dentro da caixa/],
    ['apagada', /dormindo|dormia|voltei para casa|luz apagada/],
    ['manha', /dia seguinte|manh[aã] seguinte|entregar o presente\.?$/],
    ['nascer', /algum tempo depois|\b\d{1,2} de [a-zç]+ de \d{4}/],
    ['serra', /\bserra\b|santa catarina|montanha|subi\b/],
    ['cesta', /cesta|chocolate|buqu[eê]|flores/],
    ['praca', /sorvete|pra[cç]a/],
    ['estrada', /viagem|estrada|mato grosso|\bsa[ií] de\b|cheguei|mudei de/],
    ['casa', /at[eé] em casa|sua casa|port[aã]o|na sua porta|rua/],
    ['tempestade', /\bmedo\b|dificuldade|dif[ií]ce?i?s?\b|tempestade|chor|desafio|perdid/],
    ['canecas', /trabalho|responsabilidade|cansa[cç]o|rotina|correria|hoje a vida/],
    ['nascer', /\bamo\b|apaixon|obrigad|caminhar ao meu lado|para sempre\b.*você|casar|pergunta/],
    ['estrelas', /primeiro beijo|primeiro amor|cora[cç][aã]o|sonho|noite|c[eé]u|momento/]
  ];
  const ARQ = { final:'estrelas' };
  function cenas(frases){ let a = ''; return (frases || []).map(f => { const t = String(f || '').toLowerCase(), r = R.find(x => x[1].test(t)); return a = r ? r[0] : (a || 'estrelas'); }); }
  const url = c => `./historia/${ARQ[c] || c}.webp`, mem = {};
  const pega = c => mem[c] || (mem[c] = new Promise(ok => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => { delete mem[c]; ok(null); }; i.src = url(c); }));

  // ---------- efeitos leves, num canvas só ----------
  // n quantos; c cor; v velocidade (x, y) em telas por segundo; r tamanho; p pisca
  const EF = {
    estrada:{ n:26, c:'255,214,150', v:[.012, -.012], r:[1, 2.6], p:1 }, tempestade:{ chuva:1, n:90, c:'205,220,240' }, serra:{ n:16, c:'225,232,255', v:[.004, 0], r:[.8, 1.5], p:1, alto:.4, nevoa:1 },
    casa:{ n:14, c:'255,206,130', v:[.01, -.008], r:[1, 2.2], p:1 }, apagada:{ n:18, c:'225,235,255', v:[0, 0], r:[.8, 1.6], p:1, alto:.32 }, cesta:{ n:24, c:'255,196,120', v:[.004, -.014], r:[1.2, 3.4], p:1 },
    manha:{ n:34, c:'255,240,205', v:[.007, .006], r:[.8, 2], p:1 }, canecas:{ n:10, c:'255,220,180', v:[.004, -.006], r:[.8, 1.6], p:1, vapor:[[.335, .47], [.68, .485]] }, caixa:{ n:20, c:'255,226,160', v:[.002, -.008], r:[.8, 2.2], p:1, brilho:[[.40, .455], [.52, .375]] },
    estrelas:{ n:30, c:'232,238,255', v:[0, 0], r:[.8, 1.9], p:1, alto:.5, cadente:1 }, nascer:{ n:20, c:'255,190,40', v:[-.022, .045], r:[2.2, 4], folha:1 }, praca:{ n:26, c:'220,230,255', v:[.006, .012], r:[.8, 1.8], p:1 }, final:{ n:40, c:'255,226,170', v:[0, -.018], r:[1, 2.6], p:1, duas:1 }
  };
  const figs = {}, fig = cor => { if(figs[cor]) return figs[cor]; const c = document.createElement('canvas'); c.width = c.height = 96; const x = c.getContext('2d'), s = x.createRadialGradient(48, 48, 0, 48, 48, 48); s.addColorStop(0, `rgba(${cor},1)`); s.addColorStop(.4, `rgba(${cor},.34)`); s.addColorStop(1, `rgba(${cor},0)`); x.fillStyle = s; x.fillRect(0, 0, 96, 96); return figs[cor] = c; };   // uma figura pronta por cor: antes era um degradê novo por luz, a cada quadro
  function pinta(g, W, H, t, c, tc){ const e = EF[c] || EF.estrelas, f = (i, k) => { const x = Math.sin(i*127.1 + k*311.7)*43758.5453; return x - Math.floor(x); }, q = W/390, m = (a, b) => ((a % b) + b) % b;
    g.clearRect(0, 0, W, H); const luz = (x, y, r, a, cor) => { if(a <= .01) return; g.globalAlpha = Math.min(1, a); g.drawImage(fig(cor), x - r, y - r, r*2, r*2); g.globalAlpha = 1; };
    if(e.chuva){ g.strokeStyle = `rgba(${e.c},.26)`; g.lineWidth = q; g.beginPath(); for(let i = 0; i < e.n; i++){ const v = .9 + f(i, 1)*.5, y = m(f(i, 2) + t*v, 1.1)*H - H*.05, x = m(f(i, 3) - t*v*.09, 1)*W, l = (12 + f(i, 4)*14)*q; g.moveTo(x, y); g.lineTo(x - l*.1, y + l); } g.stroke(); return; }
    for(let i = 0; i < e.n; i++){ const x = m(f(i, 1) + t*e.v[0]*(.5 + f(i, 5)) + .012*Math.sin(t*.5 + i), 1)*W, y = m(f(i, 2) + t*e.v[1]*(.5 + f(i, 6)), 1)*H*(e.alto || 1), r = (e.r[0] + (e.r[1] - e.r[0])*f(i, 3))*q, a = (e.p ? .2 + .6*Math.abs(Math.sin(t*(.5 + f(i, 4)) + i*2)) : .8)*Math.min(1, tc/1.2);
      if(e.folha){ g.save(); g.translate(x, y); g.rotate(t*(.6 + f(i, 7)) + i); g.scale(1, .3 + .7*Math.abs(Math.sin(t*1.2 + i))); g.fillStyle = `rgba(${e.c},${.75*Math.min(1, tc)})`; g.beginPath(); g.ellipse(0, 0, r*1.5, r*.9, 0, 0, 7); g.fill(); g.restore(); } else luz(x, y, r*3.4, a, e.c); }
    if(e.nevoa) for(let i = 0; i < 3; i++){ g.save(); g.translate(m(.2 + i*.4 + t*.012, 1.6)*W - W*.3, H*(.40 + i*.10)); g.scale(1, .17); luz(0, 0, W*.55, .15, '205,212,245'); g.restore(); }
    if(e.vapor) e.vapor.forEach(([x, y], j) => { for(let i = 0; i < 5; i++){ const k = m(t*.16 + i/5 + j*.37, 1); luz((x + .018*Math.sin(k*6 + i + j))*W, (y - k*.13)*H, (7 + k*20)*q, .13*Math.sin(k*Math.PI), '240,240,250'); } });
    if(e.brilho) e.brilho.forEach(([x, y], j) => { const k = Math.pow(Math.max(0, Math.sin(t*1.1 + j*2.1)), 10); if(k < .03) return; const X = x*W, Y = y*H, L = 24*q*k; luz(X, Y, 20*q, .7*k, '255,240,200'); g.strokeStyle = `rgba(255,248,224,${.9*k})`; g.lineWidth = 1.3*q; g.beginPath(); g.moveTo(X - L, Y); g.lineTo(X + L, Y); g.moveTo(X, Y - L); g.lineTo(X, Y + L); g.stroke(); });
    if(e.cadente){ const k = m(t, 9)/.9; if(k < 1){ const n = Math.floor(t/9), x = (.15 + .5*f(n, 1) + .38*k)*W, y = (.06 + .16*f(n, 2) + .11*k)*H, s = g.createLinearGradient(x - 80*q, y - 40*q, x, y); s.addColorStop(0, 'rgba(255,255,255,0)'); s.addColorStop(1, `rgba(255,255,255,${.9*Math.sin(k*Math.PI)})`); g.strokeStyle = s; g.lineWidth = 1.6*q; g.beginPath(); g.moveTo(x - 80*q, y - 40*q); g.lineTo(x, y); g.stroke(); } }
    if(e.duas){ const k = Math.min(1, tc/9), z = 1 - Math.pow(1 - k, 2.2), Y = H*(.60 - .30*z), D = W*.24*(1 - z) + W*.022, a = Math.min(1, tc/1.5), w = tc*.9; [-1, 1].forEach(s => { const x = W*.36 + Math.cos(w)*D*s, y = Y + Math.sin(w)*D*.45*s; luz(x, y, 40*q, .55*a, s < 0 ? '255,196,110' : '206,150,255'); luz(x, y, 9*q, a, '255,250,235'); }); luz(W*.36, Y, 90*q*z, .3*z*a, '255,214,150'); } }

  const st = document.createElement('style'); st.id = 'rc3662-historia'; const S = '.sa-intro.mt62-h'; st.textContent = `
${S}{padding:0;overflow:hidden;background:#05060b}${S} .mt62-c{position:absolute;inset:0;opacity:0;transition:opacity 1.8s ease;overflow:hidden}${S} .mt62-c.on{opacity:1}
${S} .mt62-c img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:50% 40%;animation:mt62-cam 22s ease-in-out infinite alternate;will-change:transform}${S} .mt62-c:nth-child(even) img{animation-name:mt62-cam2}
${S} .mt62-c[data-c=praca]{top:-21%;bottom:21%;-webkit-mask:linear-gradient(#000 82%,transparent);mask:linear-gradient(#000 82%,transparent)}${S} .sa-frase svg{fill:#ff4d6d!important;stroke:#ff4d6d!important;color:#ff4d6d}${S} .sa-frase svg *{fill:#ff4d6d!important;stroke:#ff4d6d!important}
@keyframes mt62-cam{from{transform:scale(1.03)}to{transform:scale(1.13) translate(-1.2%,1.2%)}}@keyframes mt62-cam2{from{transform:scale(1.13) translate(1.2%,.8%)}to{transform:scale(1.03)}}
${S}.pausado .mt62-c img{animation-play-state:paused}${S} canvas.mt62-f{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}
${S} .mt62-v{position:absolute;inset:0;pointer-events:none;background:linear-gradient(180deg,rgba(5,6,14,.42),transparent 17%,transparent 44%,rgba(5,6,14,.50) 61%,rgba(5,6,14,.86) 80%,rgba(5,6,14,.95))}
${S} .sa-frase{position:absolute;left:24px;right:24px;bottom:calc(118px + env(safe-area-inset-bottom));max-width:440px;margin:0 auto;min-height:5.4em;display:flex;align-items:center;justify-content:center;font-size:clamp(20px,5.7vw,26px);font-weight:600;line-height:1.38;color:#fff;text-wrap:balance;text-shadow:0 1px 2px rgba(0,0,0,.7),0 2px 22px rgba(0,0,0,.75);transform:none}
${S} .sa-frase.curta{font-size:clamp(26px,7.6vw,34px);font-weight:750;line-height:1.24}${S} .sa-frase>span{display:block}${S} .sa-frase i{font-style:normal;display:inline-block;opacity:0;transform:translateY(.45em);transition:opacity .55s ease,transform .7s cubic-bezier(.2,.7,.2,1);transition-delay:var(--k)}${S} .sa-frase.on i{opacity:1;transform:none}${S} .sa-frase:not(.on) i{transition-delay:0s}
${S} .sa-ctrl{opacity:.8;z-index:2}${S} .sa-x{z-index:3}${S} .sa-prog{width:min(100%,360px);gap:2px}${S} .sa-prog i{flex:1 1 0;width:auto;min-width:1px;background:rgba(255,255,255,.28)}${S} .sa-ctrl-row{flex-wrap:nowrap}
@media(max-height:620px){${S} .sa-frase{bottom:calc(98px + env(safe-area-inset-bottom));min-height:4.2em}}
@media(orientation:landscape) and (min-width:700px){${S} .mt62-c img{object-fit:contain;animation:none}}
@media(prefers-reduced-motion:reduce){${S} .mt62-c img{animation:none}${S} .mt62-c,${S} .sa-frase i{transition:none}}`;
  document.head.appendChild(st);

  function veste(){
    const ov = document.querySelector('.sa-intro'); if(!ov || ov.classList.contains('mt62-h')) return; const H = typeof _saHist !== 'undefined' ? _saHist : null, ph = ov.querySelector('.sa-frase'); if(!H || !ph) return;
    const frases = H.frases || [], C = cenas(frases); ov.classList.add('mt62-h'); ov.insertAdjacentHTML('afterbegin', '<div class="mt62-cs"></div><canvas class="mt62-f" aria-hidden="true"></canvas><div class="mt62-v"></div>');
    const cs = ov.firstElementChild,  cv = ov.querySelector('.mt62-f'), g = cv.getContext('2d'), reduz = _saReduz(); let cena = '', tc = 0, t = 0, u = 0, timer = 0;
    const vai = async i => { const c = C[i] || C[C.length - 1]; if(!c) return; C.slice(i + 1).filter((x, k, a) => x !== c && a.indexOf(x) === k).slice(0, 2).forEach(pega); if(c === cena) return; cena = c; if(som.amb) som.amb.cena(ARQ[c] || c); const im = await pega(c); if(cena !== c || !ov.isConnected || !im) return; tc = 0;
      const d = document.createElement('div'); d.className = 'mt62-c'; d.dataset.c = c; d.appendChild(im.cloneNode()); d.firstChild.alt = ''; try{ await d.firstChild.decode(); }catch(e){} cs.appendChild(d); requestAnimationFrame(() => requestAnimationFrame(() => d.classList.add('on'))); const velhas = [...cs.children].slice(0, -1); setTimeout(() => velhas.forEach(x => x.remove()), 2000); };
    // piano baixo e o som do lugar. Sem toque antes (a conquista pode abrir sozinha), o navegador segura o som até o primeiro toque
    const som = { amb:null, toc:null }; som.liga = async () => { if(!window.mt62Som || !mt62Som.quer() || som.toc) return; mt62Som.liga(); try{ const b = await mt62Som.hist(); if(!ov.isConnected || som.toc) return; som.toc = mt62Som.tocador(b, { volta:1, entra:2.5, v:.9 }); som.toc.toca(.5); som.amb = mt62Som.ambiente(); som.amb.cena(ARQ[cena] || cena); }catch(e){} }; som.fim = () => { if(som.toc) som.toc.para(1.2); if(som.amb) som.amb.fim(); som.toc = som.amb = null; };
    if(window.mt62Som){ mt62Som.botao(ov, l => { if(l) som.liga(); else som.fim(); }); som.liga(); ov.addEventListener('pointerdown', () => { if(mt62Som.quer()) mt62Som.liga(); }); new MutationObserver(() => mt62Som.suspende(ov.classList.contains('pausado'))).observe(ov, { attributes:true, attributeFilter:['class'] }); const sai = new MutationObserver(() => { if(!ov.isConnected){ sai.disconnect(); mt62Som.suspende(false); som.fim(); } }); sai.observe(document.body, { childList:true }); }
    vai(0);
    const palavras = () => { if(ph.querySelector('span')) return; const x = ph.textContent; if(!x) return; const P = x.split(/\s+/), k = Math.min(.09, 1.6/P.length), s = document.createElement('span'); P.forEach((p, i) => { const e = document.createElement('i'); e.textContent = p; e.style.setProperty('--k', (i*k).toFixed(2) + 's'); s.append(e, i < P.length - 1 ? ' ' : ''); }); ph.classList.toggle('curta', x.length <= 26); ph.replaceChildren(s); vai(H.i); };
    const ob = new MutationObserver(palavras); ob.observe(ph, { childList:true });
    const laco = n => { if(!ov.isConnected){ ob.disconnect(); return; } if(!document.hidden && !ov.classList.contains('pausado')){ const W = Math.round(ov.clientWidth*1.5), A = Math.round(ov.clientHeight*1.5); if(cv.width !== W || cv.height !== A){ cv.width = W; cv.height = A; } const d = u ? Math.min(.1, (n - u)/1000) : 0; t += d; tc += d; if(cs.children.length) pinta(g, W, A, t, cena, tc); } u = n; if(reduz) return; timer = setTimeout(() => requestAnimationFrame(laco), 24); };
    requestAnimationFrame(laco);
  }
  // ---------- botão voltar do Android: fecha a história, a apresentação ou a retrospectiva, e não a tela que está atrás ----------
  let naPilha = false, ignora = false, ob2 = null; const cheia = () => document.querySelector('.sa-intro,.sa-stage');
  let marca = 0; window.mt62Voltar = function(){ try{ mt3615Cena.atualiza(); }catch(e){} clearTimeout(marca); marca = setTimeout(empilha, 450); mantem(); };   // a janela que abriu isto pode estar fechando, e o fechamento dela também anda no histórico: espera ela terminar
  const empilha = () => { if(naPilha || !cheia()) return; try{ history.pushState(Object.assign({}, history.state, { mt62:1 }), ''); }catch(e){ return; } naPilha = true; try{ mt3615Cena.atualiza(); }catch(e){}
    ob2 = ob2 || new MutationObserver(() => { if(naPilha) setTimeout(() => { if(naPilha && !cheia()){ naPilha = false; try{ mt3615Cena.atualiza(); }catch(e){} if(history.state && history.state.mt62){ ignora = true; history.back(); } } }, 60); }); ob2.observe(document.body, { childList:true }); };
  // ---------- a tela do celular não apaga durante o filme ----------
  // Pede de novo a cada 4 s: o aparelho pode negar ou soltar o pedido. Na retrospectiva parada no resumo, larga depois de 1 minuto.
  let vigia = 0, parou = 0; const acesa = () => { let quer = !!cheia(); const r = quer && window.MT3662R && MT3662R.eu(); if(r && r.R && !r.rec){ if(r.t < r.R.total) parou = 0; else { parou = parou || Date.now(); quer = Date.now() - parou < 6e4; } } try{ quer ? telaLigadaPedir('filme') : telaLigadaSoltar('filme'); }catch(e){} if(!cheia()){ clearInterval(vigia); vigia = parou = 0; } };
  const mantem = () => { acesa(); if(!vigia) vigia = setInterval(acesa, 4000); }; document.addEventListener('pointerdown', () => { if(vigia) acesa(); }, true);
  window.addEventListener('popstate', e => { if(ignora){ ignora = false; e.stopImmediatePropagation(); return; } if(!naPilha) return; naPilha = false; e.stopImmediatePropagation(); saHistoriaFechar(); setTimeout(() => { try{ mt3615Cena.atualiza(); }catch(x){} }, 600); }, true);
  // a parte original monta a tela; aqui ela é vestida logo em seguida
  const rev = showSpecialReveal; showSpecialReveal = function(sa, o){ const r = rev.apply(this, arguments); try{ veste(); mt62Voltar(); }catch(e){ console.log('história:', e); } return r; }; window.showSpecialReveal = showSpecialReveal;

  // ---------- quadro final: o mesmo céu, bem escurecido, atrás do anel (também no vídeo) ----------
  let ceu = null; window.mt62Fundo = function(g, W, H, t, sa){ if(!(window.mt3618Anel && window.mt3618Anel(sa.emo))) return; if(!ceu){ ceu = {}; pega('estrelas').then(i => { ceu.i = i; }); } const i = ceu.i; if(!i) return; const e = Math.max(W/i.width, H/i.height)*(1.04 + .05*Math.min(1, t/9)), k = Math.min(1, t/1.6);
    g.save(); g.globalAlpha = k; g.drawImage(i, (W - i.width*e)/2, (H - i.height*e)*.3, i.width*e, i.height*e); g.globalAlpha = 1; const s = g.createLinearGradient(0, 0, 0, H); [[0, .55], [.3, .72], [.5, .86], [1, .93]].forEach(p => s.addColorStop(p[0], `rgba(5,6,14,${p[1]})`)); g.fillStyle = s; g.fillRect(0, 0, W, H); g.restore(); };

  window.mt62PreparaFim = async d => { if(window.mt3618Anel && window.mt3618Anel(d.emo)){ const i = await pega('estrelas'); ceu = ceu || {}; ceu.i = i; } };   // vídeo: o céu já pronto no primeiro quadro
  if(typeof saPalco === 'function'){ const p0 = saPalco; saPalco = window.saPalco = function(){ const ov = p0.apply(this, arguments); try{ if(ov && window.mt62Som && !_saReduz()){ const t0 = performance.now(); let q = null, fora = 0; const toca = () => mt62Som.final().then(b => { if(!ov.isConnected || fora) return; const t = (performance.now() - t0)/1000; if(t > 7) return; q = q || mt62Som.tocador(b); q.toca(t); }).catch(() => {}); mt62Som.botao(ov, l => { if(l) toca(); else if(q) q.para(); }); if(mt62Som.quer()) toca(); const o = new MutationObserver(() => { if(!ov.classList.contains('on') && performance.now() - t0 > 600 || !ov.isConnected){ fora = 1; o.disconnect(); if(q) q.para(.4); } }); o.observe(ov, { attributes:true, attributeFilter:['class'] }); } if(window.mt62Voltar) mt62Voltar(); }catch(e){} return ov; }; }

  // ---------- painel: ver a história inteira antes de ela ser vista ----------
  window.mt62Previa = function(){ if(!ehDonoDoApp()) return; const s = Object.assign({}, specialAward || {}), c = $('sa-frases'), v = n => { const e = $(n); return e ? e.value : undefined; }; if(c) s.frases = c.value.split('\n').map(x => x.trim()).filter(Boolean); if(v('sa-titulo')) s.titulo = v('sa-titulo'); if(v('sa-nome')) s.nome = v('sa-nome'); closeModal(); showSpecialReveal(s, { previa:true }); };
  mtGancho('openSpecialAwardAdmin', { depois(){ try{ if(!ehDonoDoApp()) return; const c = $('sa-frases'); if(!c || document.getElementById('mt62-previa')) return; c.rows = 8; const f = c.closest('.field') || c; f.insertAdjacentHTML('afterend', `<div id="mt62-previa" style="margin:-2px 0 12px"><button type="button" class="btn btn-ghost btn-block" onclick="mt62Previa()">Ver a história com as cenas</button><p class="mt-muted" style="font-size:12px;margin:6px 0 0">Uma frase por linha. O app escolhe o cenário pelo assunto (viagem, serra, casa, cesta, anéis, praça, trabalho…). A prévia não salva nem envia nada.</p></div>`); }catch(e){} } });
  window.MT3662H = { cenas, pega, nomes:[...new Set(R.map(r => ARQ[r[0]] || r[0]))] };
})();
