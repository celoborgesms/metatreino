// =====================================================================
// RC 36.31 — A PAISAGEM: o vale brasileiro com espaço de treino, pista e descanso (motor na parte rc3615-b).
//  • RC 36.32: a vista segue o treino de hoje: musculação, calistenia, corrida, caminhada, ciclismo ou descanso; a pista mostra a distância do dia.
//  • A hora escolhe a pintura; o tempo de verdade é do Premium (_cenaClima já respeita o plano); Natal e Ano Novo valem para todos.
//  • Céu, serra, árvore e chão são imagens separadas, reaproveitadas entre as vistas. O celular só desliza e gira peças pequenas (transform e opacity).
//  • Nível, pausa, trava de segurança e "Movimento da paisagem" são os do motor da parte rc3615-b.
// =====================================================================
(function(){
  if(typeof document === 'undefined') return;
  const R = document.documentElement, cena = document.getElementById('mt-cena');
  if(!cena) return;
  const $id = i => document.getElementById(i);
  const NV = {"tam":[708,407],"px":[[0,0,325,148],[356,0,352,164],[0,152,261,154],[356,168,170,107],[356,279,165,110],[0,310,157,93]]};
  // RC 36.32: cada vista junta peças que servem a várias (céu, serra com o lago, árvore) com o próprio chão. Medidas em milésimos da largura.
  // f: chão; t: serra; a: árvore [nome, copa e tronco, só a copa, pé]; ag: cachoeira; lago: brilho; ch: altura do chão; pi: pinheiro de Natal; n: cantos do número na pista
  // 36.49 teste 3: a mesma árvore em cinco fases. No Brasil o ipê perde as folhas no inverno seco, floresce sem folha em agosto e setembro e rebrota na primavera
  const FASE = { outono:'outono', junina:'seca', ipe:'flor', primavera:'broto' }, faseDe = E => FASE[E && E.epoca] || 'verde', arvore = (n, E) => n === 'ipe' ? 'arv-' + faseDe(E) : n;
  const ARV = { ipe:{ tam:[431, 672], a1:[0, 0, 431, 447], a2:[0, 449, 418, 223] } };
  const IPE = ['ipe', [-206, 446, 470, 488], [-194, 447, 456, 244], [29, 934]], IPE2 = ['ipe', [664, 400, 462, 480], [676, 401, 448, 240], [895, 880]], CEU = [0, -40, 1000, 800], SERRA = [0, 321, 1000, 669], CHAO = [0, 460, 1000, 740];
  const VS = {
    m:{ f:'academia', un:[0, 468, 1000, 732], a:['ipe', [-154, 409, 501, 520], [-141, 410, 486, 260], [97.2, 930]], ag:[725, 395], lago:[60, 700, 866, 896], ch:1045 },
    d:{ f:'descanso', un:CHAO, a:IPE, ag:[725, 395], lago:[60, 700, 866, 896], ch:1140, pi:[508, 655, .55] },   // 36.50: rede, fogueira de lenha e bancos de tronco
    c:{ f:'parquepista', un:CHAO, a:IPE, ag:[725, 395], lago:[60, 700, 866, 896], ch:1122, pi:[610, 640, .55], n:[[314.1, 1031.4], [542, 991], [673.2, 1045.5], [425.1, 1101.8]], pc:{ n:null, pi:[1330, 495, .65] } },
    cal:{ f:'calistenia', un:CHAO, a:IPE2, ag:[725, 395], lago:[60, 700, 866, 896], ch:1130 },
    cam:{ f:'parquepista', un:CHAO, a:IPE, ag:[725, 395], lago:[60, 700, 866, 896], ch:1122, pi:[610, 640, .55], n:[[314.1, 1031.4], [542, 991], [673.2, 1045.5], [425.1, 1101.8]], pc:{ n:null, pi:[1330, 495, .65] } },
    cic:{ f:'parqueciclo', un:CHAO, a:IPE, ag:[725, 395], lago:[60, 700, 866, 896], ch:1122, pi:[380, 640, .55], n:[[448.2, 999.7], [683.5, 1038.5], [599.9, 1103], [335.1, 1049.1]], pc:{ n:null, pi:[960, 495, .65] } },
    // 2027.2.5: um parque só, feito em 3D (fonte/arte/cena27.py) e visto de três lugares. A pista azul serve para corrida e caminhada; a ciclovia é outra pista,
    // que corre ao lado, com grama no meio. As duas aparecem sempre; muda qual está em primeiro plano. Com musculação e cardio feitos no mesmo dia, a vista é a do
    // galpão com as duas passando na frente. n: cantos do número, sempre na pista usada hoje (no computador o cartão cobre esse pedaço do chão, então não aparece). pc: o que muda no computador
    mc:{ f:'parque', un:CHAO, a:IPE, ag:[725, 395], lago:[60, 700, 866, 896], ch:1126, pi:[300, 697, .42], n:[[525.7, 956.5], [728.2, 958.2], [772.7, 1001.2], [508.9, 998.5]], pc:{ n:null, pi:[1720, 500, .65] } },
    mw:{ f:'parque', un:CHAO, a:IPE, ag:[725, 395], lago:[60, 700, 866, 896], ch:1126, pi:[300, 697, .42], n:[[525.7, 956.5], [728.2, 958.2], [772.7, 1001.2], [508.9, 998.5]], pc:{ n:null, pi:[1720, 500, .65] } },
    mb:{ f:'parque', un:CHAO, a:IPE, ag:[725, 395], lago:[60, 700, 866, 896], ch:1126, pi:[300, 697, .42], n:[[499.6, 1029.5], [755.7, 1034], [803.8, 1094.6], [473.8, 1087.8]], pc:{ n:null, pi:[1720, 500, .65] } } };
  const PCA = ['ipe', [1743, 224, 533, 554], [1757, 226, 518, 277], [2009.6, 778]];   // no computador a grama destes cenários começa um pouco mais embaixo: a árvore desce junto
  const PARQUE = ['c', 'cam', 'cic', 'mc', 'mb', 'mw'], JUNTO = { run:'mc', bike:'mb', walk:'mw' };
  const PC = { un:[0, 377, 2200, 663], t:'serra-p', tu:[0, 151, 2200, 689], ceu:'ceu-p', cu:[0, -40, 2200, 640], a:['ipe', [1743, 166, 533, 554], [1757, 168, 518, 277], [2009.6, 720]], ag:[1585, 235], lago:[930, 1500, 696, 760], ch:905, pi:[1500, 440, .7], n:[[912, 866], [1178.5, 868.7], [1126.6, 913.5], [827.9, 908.7]] };
  const lugar = (v, pc) => pc ? Object.assign({}, PC, { f:(v === 'd' ? 'academia' : (VS[v] || VS.m).f) + '-p' }, PARQUE.includes(v) ? { a:PCA } : null, (VS[v] || {}).pc) : VS[v] || VS.m;
  const COR = { amanhecer:'#b9bec5', dia:'#5c9fc8', tarde:'#9f8a8f', noite:'#182441', chuva:'#97a0a7', neblina:'#c3cacd' };
  // RC 36.47: estas pinturas perderam a chama e as argolas (agora são peças que se movem). Nome novo porque o cache de imagens atravessa versões:
  // com o nome antigo, o aparelho mostraria a fogueira pintada por baixo da viva
  // 36.50: a placa da trilha ganhou nomes e o céu da noite, estrelas de verdade
  const NOVA = { calistenia:'calistenia2', 'academia-p':'academia2-p' }, troca = n => { const k = n.lastIndexOf('-'), a = n.slice(0, k); return NOVA[a] ? NOVA[a] + n.slice(k) : /^(livro-)?descanso-(tarde|amanhecer)$/.test(n) ? n.replace('descanso', 'descanso2') : n === 'ceu-noite' ? 'ceu2-noite' : n === 'ceu-p-noite' ? 'ceu-p2-noite' : n; };
  const u = n => `calc(var(--u)*${(+n).toFixed(2)})`, cx = (x, y, w, h) => `left:${u(x)};top:${u(y)};width:${u(w)};height:${u(h)};`, img = n => `./cena/vale-${troca(n)}.webp`;

  // ---------- movimentos que podem ser desligados um a um (para testar no aparelho) ----------
  const MOV = [['arvore', 'Árvore, capim e rede'], ['nuvens', 'Nuvens'], ['agua', 'Cachoeira'], ['lago', 'Lago'], ['luzes', 'Fogo e luzes'], ['bichos', 'Pássaros e vaga-lumes']];
  const tira = () => { try{ return JSON.parse(localStorage.getItem('mt_vale_sem') || '[]'); }catch(e){ return []; } };
  window.mt3630Mov = d => { const s = tira(), e = document.createElement('div'); e.id = 'mt30-mov';
    e.innerHTML = `<b>O que se move</b><div class="mt26-op" role="group" aria-label="O que se move">${MOV.map(m => `<button type="button" aria-pressed="${!s.includes(m[0])}" onclick="mt3630Troca('${m[0]}')">${m[1]}: ${s.includes(m[0]) ? 'desligado' : 'ligado'}</button>`).join('')}</div>`; d.appendChild(e); };
  window.mt3630Troca = k => { let s = tira(); s = s.includes(k) ? s.filter(x => x !== k) : [...s, k]; try{ localStorage.setItem('mt_vale_sem', JSON.stringify(s)); }catch(e){} chave = ''; const v = $id('mt30-mov'), p = v && v.parentNode; if(v) v.remove(); if(p) window.mt3630Mov(p); window.mt3615Cena.atualiza(); };

  // ---------- o que mostrar ----------
  let hoje = null;   // o item de hoje na semana (o que falta fazer vem primeiro)
  function vista(){
    try{ const W = mtSemanaIntegrada(), h = W.dias.find(x => x.hoje); if(W.ferias){ hoje = null; return 'd'; }
      const it = (h && h.itens) || [], falta = it.filter(i => i.st === 'hoje'), vez = (window.mtHojeVez && window.mtHojeVez()) || '', daAba = L => vez ? L.find(i => (i.m === 'lift' ? 'lift' : 'run') === vez) : null,   // 2027.2.5: o Início não tem mais aba; com dois treinos, a cena é a do próximo a fazer
        i = hoje = daAba(falta) || falta[0] || it.filter(x=>x.st==='feito').pop() || null;
      const ok = it.filter(x=>x.st==='feito'), card = ok.find(x => x.m !== 'lift'); if(!falta.length && card && ok.some(x => x.m === 'lift' && !x.cali)){ hoje = card; return JUNTO[card.m] || 'mc'; }
      if(i) return i.m === 'lift' ? (i.cali ? 'cal' : 'm') : i.m === 'walk' ? 'cam' : i.m === 'bike' ? 'cic' : 'c';
      return W.plan ? 'd' : 'm';
    }catch(e){ return 'm'; }
  }
  function humor(E){ if(R.hasAttribute('data-foco')) return 'noite'; const c = E.clima; if(E.hora === 'noite') return 'noite'; if(E.chuva) return 'chuva'; if(c === 'nevoa') return 'neblina'; return E.hora; }
  // o número pintado na pista é o do treino de hoje: distância; sem distância, os minutos; vale para corrida, caminhada e bicicleta, cada uma na sua pista; só musculação, nada
  function numero(reusar){
    try{ if(!reusar) vista(); if(!hoje || hoje.m === 'lift') return ''; if(hoje.st !== 'feito'){ const f = (mtSemanaIntegrada().dias.find(x => x.hoje) || { itens:[] }).itens.filter(i => i.st === 'feito' && i.m === hoje.m).pop(); if(f) hoje = f; }   // já correu hoje (mesmo sendo o treino de outro dia): vale o que foi feito, não o previsto
      let km = +hoje.km || 0, min = +hoje.min || 0;
      if(hoje.st !== 'feito'){ const w = ((state.modules.run.plan || {}).workouts || []).find(x => x.dayIdx === ((new Date().getDay() + 6) % 7) + 1); km = w && +w.targetKm || 0; min = w && +w.duration || min; }
      return km ? (Math.round(km*100)/100).toLocaleString('pt-BR') + ' KM' : min ? Math.round(min) + ' MIN' : ''; }catch(e){ return ''; }
  }
  // quatro cantos do chão → transformação do texto (fica parado: não pesa na animação)
  function pista(Q, txt, m){ if(!Q || !txt) return ''; const w = 300, a = 96, k = parseFloat(R.style.getPropertyValue('--u')) || .4, P = Q.map(c => [c[0] - Q[0][0], c[1] - Q[0][1]]), [p, q, r, s] = P;
    const d1 = q[0] - r[0], d2 = s[0] - r[0], sx = p[0] - q[0] + r[0] - s[0], e1 = q[1] - r[1], e2 = s[1] - r[1], sy = p[1] - q[1] + r[1] - s[1], D = d1*e2 - d2*e1, g = (sx*e2 - d2*sy)/D, h = (d1*sy - sx*e1)/D;
    const M = [(q[0] + g*q[0])/w*k, (q[1] + g*q[1])/w*k, 0, g/w, (s[0] + h*s[0])/a*k, (s[1] + h*s[1])/a*k, 0, h/a, 0, 0, 1, 0, 0, 0, 0, 1];
    const cor = { noite:'rgba(176,197,226,.74)', tarde:'rgba(255,232,206,.86)' }[m] || 'rgba(244,248,248,.92)';
    return `<div class="vl-num" style="left:${u(Q[0][0])};top:${u(Q[0][1])};transform:matrix3d(${M.map(x => x.toFixed(8)).join()})"><svg viewBox="0 0 ${w} ${a}" width="${w}" height="${a}" aria-hidden="true"><text x="150" y="84" text-anchor="middle" textLength="${Math.min(284, txt.length*56)}" lengthAdjust="spacingAndGlyphs" fill="${cor}">${txt}</text></svg></div>`; }
  window.MT3630 = { vista, humor, numero };

  const peca = (n, m, k) => `background:url('${img(n + '-' + m)}') 0 0/100% 100% no-repeat;` + cx(...k);
  const galho = (A, m, n, E) => { const S = ARV[A[0]], q = S[n], k = n === 'a1' ? A[1] : A[2], f = k[2]/q[2], g = k[3]/q[3]; return `background:url('${img(arvore(A[0], E) + '-' + m)}') ${u(-q[0]*f)} ${u(-q[1]*g)}/${u(S.tam[0]*f)} ${u(S.tam[1]*g)} no-repeat;${cx(...k)}transform-origin:${u(A[3][0] - k[0])} ${u(A[3][1] - k[1])};`; };
  const NUV = [[0, 60, 1.0, 120, .62], [1, 250, .74, 165, .12], [3, 340, .62, 210, .8], [2, 150, .86, 140, .34], [5, 20, .7, 130, .93], [4, 300, .5, 190, .45]];
  // 36.50: o céu segue a cidade do aluno. Vento: velocidade das nuvens. Temperatura: tom do ar, neblina fria, vaga-lumes só com calor
  const tempo = () => { try{ if(window.__mtTeste && window.__temp !== undefined) return { temp:window.__temp, vento:window.__vento, horas:window.__horas }; const w = typeof weatherData !== 'undefined' ? weatherData : null; if(!w || !w.at || Date.now() - w.at > 3*36e5 || (typeof mtTem === 'function' && !mtTem('clima'))) return {}; return { temp:w.temp, vento:w.wind, horas:w.horas && w.hcode ? w.horas.map((h, i) => [h, w.hcode[i]]) : null }; }catch(e){ return {}; } };
  const ar = () => { const x = tempo().temp; return x == null ? '' : x >= 33 ? 'quente' : x <= 16 ? 'frio' : ''; };
  const choveu = () => { try{ const h = tempo().horas; if(!h) return false; const g = Date.now(); return h.some(x => { const d = g - new Date(x[0]).getTime(); return d >= 36e5 && d < 4*36e5 && x[1] >= 51 && x[1] < 100 && !(x[1] >= 71 && x[1] <= 77); }); }catch(e){ return false; } };
  // livro não fica no banco em dia de chuva: choveu hoje até agora, ou chove nas próximas três horas
  const molhado = () => { try{ const h = tempo().horas, g = new Date(); return !!h && h.some(x => { const d = new Date(x[0]); return d.toDateString() === g.toDateString() && d - g < 3*36e5 && x[1] >= 51 && x[1] < 100 && !(x[1] >= 71 && x[1] <= 77); }); }catch(e){ return false; } };
  const pressa = () => { const v = tempo().vento; return v == null ? .72 : .92 - Math.min(40, Math.max(0, v))/40*.44; };
  function nuvem(c, m, w, pc){ c = c.slice(); c[3] *= Math.max(.62,pressa())*.86; const q = NV.px[c[0]], T = NV.tam, e = c[2]*(pc ? 1.15 : 1), l = q[2]*e, a = q[3]*e;
    return `<i class="vl-nu" data-l="${l.toFixed(0)}" style="background:url('${img('nuvens-' + m)}') ${u(-q[0]*e)} ${u(-q[1]*e)}/${u(T[0]*e)} ${u(T[1]*e)} no-repeat;left:${u(w)};top:${u(c[1]*(pc ? .7 : 1))};width:${u(l)};height:${u(a)};--v:${u(-(w + l))};--s:${u(-(w + l)*c[4])};--d:${(c[3]*(pc ? 1.9 : 1)).toFixed(0)}s;animation-delay:${(-c[3]*(pc ? 1.9 : 1)*c[4]).toFixed(0)}s"></i>`; }

  // ---------- 36.49 teste 3: a estação muda a paisagem inteira ----------
  // A cor muda só no que é verde (a conta usa quanto o verde passa do vermelho e do azul): mata, grama e reflexo no lago. Pedra, madeira, pista, céu e
  // aparelhos não mudam. É um filtro em imagem parada, desenhado uma vez. A mata florida é uma imagem própria: flamboyant no verão, quaresmeira e folhas
  // douradas no outono, ipê-rosa no inverno, ipê-amarelo e branco em agosto e setembro, jacarandá e sibipiruna na primavera.
  const TINTA = { verao:[-.28, .08, -.14], outono:[1.2, -.16, -.28], junina:[.95, .14, .2], ipe:[.72, .2, -.28], primavera:[-.06, .4, -.12] };
  const PE = { verao:.8, outono:.42, junina:.62, ipe:.6, primavera:.6 };   // de perto (grama, coqueiro) a cor muda menos: coqueiro não fica dourado
  const LUZ = { verao:'linear-gradient(180deg,rgba(10,104,196,.26),rgba(60,160,220,.1) 55%,transparent 80%)', outono:'linear-gradient(180deg,rgba(255,214,150,.05),rgba(255,206,132,.42) 78%,transparent)', junina:'linear-gradient(180deg,rgba(232,226,214,.3),rgba(240,228,208,.52) 80%,transparent)', ipe:'linear-gradient(180deg,rgba(255,238,196,.08),rgba(255,226,160,.34) 80%,transparent)', primavera:'linear-gradient(180deg,rgba(120,190,240,.12),rgba(255,236,240,.22) 80%,transparent)' };
  const estacao = E => { const e = E.epoca; return e === 'natal' || e === 'anonovo' || e === 'carnaval' ? 'verao' : TINTA[e] ? e : ''; };
  const luzDe = m => m === 'noite' ? 'filter:brightness(.3) saturate(.7) hue-rotate(8deg);' : m === 'tarde' ? 'filter:brightness(.7) sepia(.3) saturate(1.2);' : m === 'chuva' || m === 'neblina' ? 'filter:saturate(.7) brightness(.9);' + (m === 'neblina' ? 'opacity:.45;' : '') : '';
  { const q = document.createElement('div'); q.setAttribute('aria-hidden', 'true'); q.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden';
    q.innerHTML = '<svg width="0" height="0">' + Object.entries(TINTA).flatMap(([k, t]) => [['c', k, t], ['p', k, t.map(v => v*PE[k])]]).map(([a, k, t]) => `<filter id="vl-${a}-${k}" x="0" y="0" width="1" height="1" color-interpolation-filters="sRGB"><feColorMatrix values="${t.map((v, i) => [0, 1, 2].map(j => ((i === j ? 1 : 0) + v*(j === 1 ? 1 : -.5)).toFixed(3)).join(' ') + ' 0 0').join(' ')} 0 0 0 1 0"/></filter>`).join('') + '</svg>'; document.body.appendChild(q); }
  // folhas (outono) e pétalas (florada) que se soltam da copa, poucas e devagar
  function queda(E, A, lv, pc){ const e = E.epoca; if((e !== 'outono' && e !== 'ipe') || !A || pc) return ''; const C = e === 'ipe' ? ['#f6c514', '#ffd84a', '#e9ad08'] : ['#c9791f', '#b5561d', '#d39a2c'], a = A[1]; let o = '';
    for(let i = 0; i < (lv ? 2 : 5); i++) o += `<i class="vl-fl${i % 2 ? ' vl-fl2' : ''}" style="${cx(a[0] + a[2]*(.42 + i*.13), a[1] + a[3]*.36, 11, 8)}background:${C[i % 3]};--q:${u(a[3]*.62)};--l:${u([90, -60, 130, 40, -90][i])};animation-duration:${(10.5 + i*1.7).toFixed(1)}s;animation-delay:${(-i*3.3).toFixed(1)}s"></i>`; return o; }

  // ---------- temporadas (RC 36.32): uma peça no primeiro plano ----------
  // verão: guarda-sol e coco · Carnaval: serpentina e confete · outono: folhas secas · festa junina: bandeirinhas e fogueira
  // agosto e setembro: florada do ipê · primavera: flores do campo. Natal e Ano Novo continuam com as peças deles.
  const QP = { praia:[640, 170, 1118], flor:[[874, 180, 1124]], folha:[560, 300, 1120], lenha:[860, 130, 1120] }, QC = { praia:[150, 170, 1118], flor:[[-96, 168, 1124]], folha:[-60, 300, 1120], lenha:[30, 130, 1125] }, QG = { flor:[[-96, 168, 1130]], folha:[-120, 300, 1130], lenha:[10, 120, 1128] },   // [x, largura, y do pé]: no primeiro plano da pista, da ciclovia e do galpão
    PP = { praia:[1750, 200, 900], flor:[[1700, 380, 905]], folha:[1750, 336, 912], lenha:[1760, 170, 900] }, PC2 = { praia:[430, 200, 900], flor:[[330, 380, 905]], folha:[372, 300, 912], lenha:[480, 170, 900] }, PG = { praia:[250, 200, 900], flor:[[200, 380, 905]], folha:[200, 336, 912], lenha:[330, 170, 900] };
  const CABE = { c:QP, cam:QP, cic:QC, mc:QG, mb:QG, mw:QG, 'c-p':PP, 'cam-p':PP, 'cic-p':PC2, 'mc-p':PG, 'mb-p':PG, 'mw-p':PG };
  function temporada(v, m, E, lv, pc, P){
    const e = E.epoca; if(!e || e === 'natal' || e === 'anonovo' || R.hasAttribute('data-foco')) return '';
    const base = pc ? 893 : P.ch - 26, luz = m === 'noite' ? 'filter:brightness(.42) saturate(.75) hue-rotate(8deg);' : m === 'tarde' ? 'filter:brightness(.82) sepia(.28) saturate(1.15);' : m === 'chuva' || m === 'neblina' ? 'filter:saturate(.8) brightness(.92);' : '';
    const poe = (n, x, w, pr, y, extra) => `<i class="vl-img" style="${cx(x, (y || base) - w*pr, w, w*pr)}background-image:url('${img('ep-' + n)}');${extra === undefined ? luz : extra}"></i>`;
    // RC 36.37: nada da temporada passa por cima do piso. Na academia e na calistenia o piso ocupa a largura toda: só o que está no ar
    const piso = !pc && (v === 'm' || v === 'cal');
    const fogo = m === 'noite' && !tira().includes('luzes');   // "Fogo e luzes: desligado" apaga a fogueira
    const lenha = (X, W, Y) => { const h = fogo ? 'noite' : 'dia', c = X + W/2, y = Y - W*.86;   // 36.50: fogueira de lenha empilhada, com a mesma chama do descanso
      return (!fogo ? '' : `<i class="vl-ca" style="${cx(c - W, y - W*.7, W*2, W*2)}"></i>`) + `<i class="vl-img" style="${cx(X, y, W, W)}background-image:url('${img('lenha-' + h)}');${m === 'tarde' ? 'filter:brightness(.72) sepia(.25);' : m === 'noite' && !fogo ? 'filter:brightness(.3) saturate(.7) hue-rotate(8deg);' : ''}"></i>` + (!fogo ? '' : chamaDe(c - W*.08, y + W*.5, W*.4, W*.5, -.7, 1) + chamaDe(c + W*.1, y + W*.48, W*.36, W*.44, -1.5) + chamaDe(c, y + W*.4, W*.56, W*.72, 0)); };
    let o = ''; const pe = P.a && P.a[0] === 'ipe' ? P.a[3] : null, K = CABE[pc ? v + '-p' : v];
    if(K && e !== 'carnaval'){   // 2027.2.5: nos cenários novos, a peça da temporada só entra onde há grama livre
      if(e === 'verao' && K.praia && !E.chuva && (m === 'dia' || m === 'tarde') && ar() !== 'frio' && !E.detalhe) o = poe('praia', K.praia[0], K.praia[1], 1, K.praia[2]);
      if(e === 'primavera') o = (K.flor || []).map((f, i) => poe('flores', f[0], f[1], .457, f[2], i ? luz + 'transform:scaleX(-1);' : undefined)).join('');
      if((e === 'outono' || e === 'ipe') && K.folha) o = poe(e === 'ipe' ? 'ipes' : 'folhas', K.folha[0], K.folha[1], .413, K.folha[2]);
      if(e === 'junina' && !E.chuva && K.lenha) o = lenha(...K.lenha);
      return o; }
    if(e === 'verao' && !E.chuva && !piso && (pc || v !== 'd') && (m === 'dia' || m === 'tarde') && ar() !== 'frio' && !E.detalhe) o = pc ? poe('praia', 650, 230, 1) : v === 'c' ? poe('praia', -46, 200, 1, 1046) : v === 'cam' ? poe('praia', 806, 216, 1) : poe('praia', 740, 240, 1);
    if(e === 'primavera' && !piso && (pc || v !== 'd')) o = pc ? poe('flores', 470, 420, .457) + poe('flores', 980, 330, .457, base + 6, luz + 'transform:scaleX(-1);') : poe('flores', -96, 168, .457, base + 10) + poe('flores', 874, 180, .457, base + 10, luz + 'transform:scaleX(-1);');   // 36.53: moitas pequenas, só nos cantos: não cobrem a pista, o tapete nem a placa
    if((e === 'outono' || e === 'ipe') && !piso){ const n = e === 'ipe' ? 'ipes' : 'folhas'; o = pc ? poe(n, 372, 336, .413, 912) : v === 'd' ? poe(n, -70, 300, .413, 1176) : pe ? poe(n, pe[0] - 190, 400, .413, pe[1] + 96) : poe(n, v === 'c' || v === 'cic' ? 670 : -92, v === 'c' || v === 'cic' ? 390 : 250, .413, base + 24); }
    if(e === 'junina' && !E.chuva && v !== 'd' && !piso) o = lenha(pc ? 630 : v === 'cam' ? 826 : 796, pc ? 210 : 172, base);
    if(e === 'carnaval') o = `<i class="vl-img" style="${pc ? cx(1240, 405, 960, 168) : v === 'm' ? cx(0, 556, 1000, 175) : cx(0, 536, 1000, 175)}background-image:url('${img('ep-serpentina')}');${luz}"></i>`;
    return o; }

  // ---------- RC 36.47: vida ----------
  // Tudo aqui é peça pequena, movida só por transform e opacity. A chama é um filme de 48 quadros da simulação de fogo das cartas.
  // LZ: cabeça das lâmpadas [x, y, largura], da mais perto para a mais longe
  const LZ = { c:[[48, 924, 21], [482, 883, 18], [821, 847, 15], [784, 930, 22]], cam:[[48, 924, 21], [482, 883, 18], [821, 847, 15], [784, 930, 22]], cic:[[934, 922, 21], [512, 881, 18], [191, 845, 14], [109, 907, 20]], mc:[[246, 905, 20], [795, 911, 20], [66, 841, 14], [338, 843, 14]], mw:[[246, 905, 20], [795, 911, 20], [66, 841, 14], [338, 843, 14]], mb:[[246, 905, 20], [795, 911, 20], [66, 841, 14], [338, 843, 14]], cal:[[857, 835, 14]],
    'c-p':[[698, 856, 21], [1132, 815, 18], [1471, 779, 15], [1434, 862, 22]], 'cam-p':[[698, 856, 21], [1132, 815, 18], [1471, 779, 15], [1434, 862, 22]], 'cic-p':[[1584, 854, 21], [1162, 813, 18], [841, 777, 14], [759, 839, 20]], 'mc-p':[[896, 837, 20], [1445, 843, 20], [716, 773, 14], [988, 775, 14]], 'mw-p':[[896, 837, 20], [1445, 843, 20], [716, 773, 14], [988, 775, 14]], 'mb-p':[[896, 837, 20], [1445, 843, 20], [716, 773, 14], [988, 775, 14]], 'cal-p':[[558, 776, 21], [1545, 724, 14]] };
  const FOGO = [325, 977];   // topo da lenha no descanso
  const chamaDe = (x, y, l, a, at, esp) => `<i class="vl-ch" style="${cx(x - l/2, y - a, l, a)}${esp ? 'transform:scaleX(-1);' : ''}--at:${at}s"><b><u style="background-image:url('${img('chama')}')"></u></b></i>`;
  // ---------- 36.49 teste 3: garças e vaga-lumes ----------
  // Garça: filme de 40 quadros feito em 3D (três batidas de asa e um planeio). Cada uma segue uma curva própria no céu, com subida, descida e
  // inclinação, e some por um tempo entre uma passagem e outra. Vaga-lume: luz amarela quente, apagada a maior parte do tempo, com pulsos curtos
  // fora de ritmo, num caminho sorteado que fecha em si mesmo (não dá salto).
  const sorte = (a, b) => a + Math.random()*(b - a);
  let quadrosVivos = '';
  function curso(nome, P, fim){ const z = parseFloat(R.style.getPropertyValue('--u')) || .4, n = P.length - 1; quadrosVivos += `@keyframes ${nome}{` + P.map((p, i) => `${(i/n*(fim || 100)).toFixed(1)}%{transform:translate3d(${(p[0]*z).toFixed(1)}px,${(p[1]*z).toFixed(1)}px,0)${p[2] === undefined ? '' : ` rotate(${p[2].toFixed(1)}deg) scale(${p[3].toFixed(3)})`}}`).join('') + (fim ? `100%{transform:translate3d(${(P[n][0]*z).toFixed(1)}px,${(P[n][1]*z).toFixed(1)}px,0) scale(${P[n][3].toFixed(3)})}` : '') + '}'; }
  const viva = () => { let s = $id('vl-vivos'); if(!s){ s = document.createElement('style'); s.id = 'vl-vivos'; document.head.appendChild(s); } s.textContent = quadrosVivos; };
  function aves(m, lv, pc, w, on){
    let o = ''; const G = [[0, lv ? 2 : 3]], f = img('ave' + (m === 'tarde' ? '-tarde' : ''));
    G.forEach(([g, n]) => { const volta = Math.random() < .5, espera = sorte(8, 45), y0 = (pc ? 210 : 500) + g*(pc ? 60 : 66), esc = .82*(pc ? 1.15 : 1), fase = sorte(0, 6.28), sobe = sorte(-46, -14), T = 170;   // 36.50: raras. Uma passagem de uns 45 segundos a cada três minutos, de um lado ou do outro, em altura que muda
      for(let i = 0; i < n; i++){ const P = [], N = 14, dx = i*sorte(44, 66)*esc, dy = (i % 2 ? 1 : -1)*Math.ceil(i/2)*sorte(24, 36)*esc, f2 = fase + i*.5;
        for(let k = 0; k <= N; k++){ const t = k/N, x = -120 - dx + (w + 330)*t, y = dy + sobe*t + 26*Math.sin(f2 + t*5.2) + 10*Math.sin(f2*2 + t*11), y2 = sobe*(t + .01) + 26*Math.sin(f2 + (t + .01)*5.2) + 10*Math.sin(f2*2 + (t + .01)*11) + dy, ang = Math.max(-11, Math.min(11, Math.atan2(y2 - y, (w + 330)*.01)*40)); P.push([volta ? w - x : x, y, volta ? -ang : ang, .82 + .3*t]); }
        curso(`vl-v${g}${i}`, P, 27); const c = P[g ? 5 : 8], z = u(84*esc);
        o += `<i class="vl-ave${on('bichos')}" style="left:0;top:${u(y0)};width:${z};height:${z};--n:vl-v${g}${i};--d:${T}s;--e:${(espera - T).toFixed(1)}s;--p:translate3d(${u(c[0])},${u(c[1])},0) scale(${c[3].toFixed(2)})"><em${volta ? ' class="vl-esp"' : ''}><b style="--t:${sorte(2.7, 3.3).toFixed(2)}s;--at:${(-sorte(0, 3)).toFixed(2)}s"><u style="background-image:url('${f}')"></u></b></em></i>`; } });
    return o; }
  // 36.60: poucos, lentos e espalhados. Cada cena tem mais de uma faixa de grama ou de lago [x0, x1, y0, y1] e eles se dividem entre elas, com distância mínima
  const VAGA = { c:[[40, 520, 880, 925], [520, 960, 1060, 1110]], cam:[[40, 520, 880, 925], [520, 960, 1060, 1110]], cic:[[20, 420, 1050, 1110], [560, 960, 880, 930]], mc:[[20, 240, 1060, 1115], [380, 900, 925, 950]], mw:[[20, 240, 1060, 1115], [380, 900, 925, 950]], mb:[[20, 240, 1060, 1115], [380, 900, 925, 950]], m:[[8, 90, 891, 1020], [852, 962, 831, 912]], d:[[20, 389, 815, 909], [408, 936, 877, 946]], cal:[[20, 420, 800, 890], [520, 980, 800, 890]] };
  function vagalumes(v, E, lv, pc, on){
    const e = estacao(E), n = lv ? 2 : v==="m" ? 3 : { junina:3, ipe:4, outono:4 }[e] || 5, A = pc ? [[620, 1180, 700, 860], [1240, 1900, 700, 860]] : VAGA[v] || VAGA.d, W = A.map(a => a[1] - a[0]), T = W[0] + W[1], J = []; let o = '';
    for(let i = 0; i < n; i++){ let t = (i + sorte(.2, .8))/n*T, a = t < W[0] ? A[0] : A[1]; const x = t < W[0] ? a[0] + t : a[0] + t - W[0]; let y = 0; for(let q = 0; q < 12; q++){ y = sorte(a[2], a[3]); if(J.every(p => Math.hypot(p[0] - x, p[1] - y) > 90)) break; } J.push([x, y]);
      const P = [[0, 0]], K = 9, z = sorte(21, 30); let g = sorte(0, 6.28), px = 0, py = 0;
      for(let k = 1; k < K; k++){ g += sorte(-1.4, 1.4); const s = sorte(8, 21); px = Math.max(-32, Math.min(32, px + Math.cos(g)*s)); py = Math.max(-28, Math.min(14, py + Math.sin(g)*s*.62)); P.push([px, py]); } P.push([0, 0]); curso('vl-w' + i, P);
      o += `<i class="vl-vaga${on('bichos')}" style="${cx(x, y, z, z)}--n:vl-w${i};--d:${sorte(15, 26).toFixed(1)}s;--e:${(-sorte(0, 30)).toFixed(1)}s"><b style="--k:vl-pk${i % 3};--t:${sorte(5.4, 9.7).toFixed(2)}s;--at:${(-sorte(0, 12)).toFixed(2)}s"></b></i>`; }
    return o; }

  // ---------- 36.50: aniversário discreto ----------
  // Uma plaquinha de madeira baixa, reta, na grama (na academia, presa à parede de ripas). Só no dia, sem confete, balão, bolo ou faixa.
  // [x, y, largura, só a tábua (sem os pés)]
  const NIVER = { c:[650, 1052, 168], cam:[650, 1052, 168], cic:[20, 1045, 175], mc:[870, 985, 120], mw:[870, 985, 120], mb:[870, 985, 120], 'c-p':[1850, 862, 190], 'cam-p':[1850, 862, 190], 'cic-p':[200, 865, 190], 'mc-p':[340, 840, 190], 'mw-p':[340, 840, 190], 'mb-p':[340, 840, 190], cal:[199, 972, 138, 1], d:[650, 908, 190], m:[532, 800, 170, 1], 'cal-p':[800, 822, 210], 'm-p':[1290, 818, 210], 'd-p':[1290, 818, 210] };
  function nomeFesta(){ let n = ''; try{ const p = state.user && state.user.profile; n = String((p && p.nickname) || (state.user && state.user.name) || '').trim().split(/\s+/)[0].replace(/[^\p{L}\p{N}'.-]/gu, ''); }catch(e){} return n.length > 14 ? '' : n; }
  function comemora(v, m, pc){ const N = NIVER[pc ? v + '-p' : v]; if(!N) return ''; const [x, y, w, so] = N, n = nomeFesta(), t = (n ? 'Parabéns, ' + n : 'Parabéns'), noite = m === 'noite', lar = Math.min(318, t.length*21);
    return `<div class="vl-img vl-letra" style="position:absolute;${cx(x, y, w, w*.419)}${so ? 'clip-path:inset(0 0 30% 0);' : ''}"><svg viewBox="0 0 420 176" width="100%" height="100%" aria-hidden="true"><image href="${img('det-plaquinha')}" width="420" height="176" style="${noite ? 'filter:brightness(.5) saturate(.85)' : m === 'tarde' ? 'filter:brightness(.82) sepia(.2)' : m === 'chuva' || m === 'neblina' ? 'filter:saturate(.75) brightness(.86)' : ''}"/><text x="210" y="71" text-anchor="middle" textLength="${lar}" lengthAdjust="spacingAndGlyphs" fill="${noite ? '#e3c995' : '#2e1c10'}">${t.replace(/[&<>]/g, '')}</text></svg></div>`; }

  // ---------- 36.50: detalhes raros ----------
  // No máximo um por dia, em dias sorteados pela data (o mesmo dia para todos), e só quando combina com a hora, o tempo e a temperatura. Em quase dois terços
  // dos dias não há nenhum. Nada aqui tem texto, aviso, botão ou registro.
  const DIAS = [['livro', 7], ['pomba', 5], ['lirios', 5], ['raios', 6], ['estrela', 5]];
  const dado = (d, sal) => { let h = 2166136261 ^ sal; for(const c of d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate()) h = Math.imul(h ^ c.charCodeAt(0), 16777619); h ^= h >>> 15; h = Math.imul(h, 2246822507); h ^= h >>> 13; return (h >>> 0) % 100; };
  const sorteio = d => { let n = dado(d, 50); for(const [k, p] of DIAS){ if(n < p) return k; n -= p; } return ''; };
  const ONDE = {   // livro: assento do banco (ou tapete); pomba: encosto, mourão, barra; lirios: na grama
    livro:{ d:{ n:'descanso', dia:[633.3, 1026.7, 100.9, 45.4], tarde:[630.6, 1026.7, 105.6, 45.4], amanhecer:[629.6, 1026.7, 108.3, 46.3] } },   // 36.52: recortes renderizados dentro da própria cena (fonte/arte/vale/livro.py), um por horário
    pomba:{ c:[250, 824, 40], cam:[250, 824, 40], cic:[548, 812, 36], d:[950, 648, 46], cal:[334, 640, 44], m:[660, 1010, 46] },
    lirios:{ c:[880, 1030, 84], cam:[880, 1030, 84], cic:[40, 1030, 84], d:[474, 958, 78],  } };
  function detalhe(v, m, E, pc, foco, natal, ano){
    if(foco || natal || ano || E.niver || E.epoca === 'carnaval' || E.data) return ''; const d = new Date(), forcado = window.__mtTeste && window.__fe, k = forcado || sorteio(d), claro = m === 'dia' || m === 'amanhecer' || m === 'tarde', c = E.clima, limpo = !E.chuva && c !== 'nevoa' && c !== 'nublado' && c !== 'neve';
    if(E.chuva || c === 'nevoa') return '';
    if(claro && c !== 'nublado' && (forcado ? forcado === 'arco' : dado(d, 7) < 60) && choveu()) return 'arco';   // depois da chuva de verdade, e nem sempre
    if(k === 'raios') return m === 'amanhecer' && limpo ? k : ''; if(k === 'estrela') return m === 'noite' && limpo ? k : ''; if(!claro) return '';
    if(k === 'livro' && molhado()) return ''; if(k === 'lirios' && (E.epoca === 'primavera' || E.epoca === 'junina')) return '';
    return ONDE[k] && !pc && ONDE[k][v] ? k : ''; }
  const sombraDe = m => m === 'tarde' ? 'filter:brightness(.8) sepia(.25);' : m === 'amanhecer' ? 'filter:brightness(.94) saturate(.9);' : '';
  function poeDetalhe(k, v, m, pc, lv, cor){
    if(k === 'arco') return `<i class="vl-arco" style="${pc ? cx(500, 60, 1300, 1300) : cx(30, 330, 1000, 1000)}"></i>`;
    if(k === 'estrela') return `<i class="vl-guia" style="${pc ? cx(1210, 110, 34, 34) : cx(560, 420, 40, 40)}"></i>`;
    if(k === 'raios') return `<i class="vl-raios" style="${pc ? cx(1300, 60, 900, 800) : cx(-120, 330, 900, 800)}"></i>`;
    if(k === 'livro'){ const L = ONDE.livro[v], q = L[m]; return `<i class="vl-img" style="${cx(...q)}background-image:url('${img('livro-' + L.n + '-' + m)}');${cor || ''}"></i>`; }
    const [x, y, w] = ONDE[k][v];
    if(k === 'pomba'){ const z = parseFloat(R.style.getPropertyValue('--u')) || .4, q = (a, b, e, g) => `transform:translate3d(${(a*z).toFixed(1)}px,${(b*z).toFixed(1)}px,0) rotate(${g}deg) scale(${e})`, l = w*1.9, dir = x > 500 ? -1 : 1, W = dir > 0 ? 1080 - x : x + 140;
      quadrosVivos += `@keyframes vl-pv{0%,2.6%{opacity:0;${q(0, 0, 1, -14*dir)}}2.62%{opacity:1;${q(0, 0, 1, -14*dir)}}3%{${q(W*.2*dir, -70, 1, -16*dir)}}3.5%{${q(W*.52*dir, -150, .92, -9*dir)}}4.1%{opacity:1;${q(W*dir, -214, .8, -5*dir)}}4.12%,100%{opacity:0;${q(W*dir, -214, .8, 0)}}}@keyframes vl-pp{0%,2.6%{opacity:1}2.62%,100%{opacity:0}}`;
      return `<i class="vl-img vl-pp" style="${cx(x - w/2, y - w*.68, w, w*.777)}background-image:url('${img('det-pomba')}');${dir < 0 ? 'transform:scaleX(-1);' : ''}${sombraDe(m)}"></i><i class="vl-ave vl-pv" style="${cx(x - l/2, y - w*.3 - l/2, l, l)}"><em${dir < 0 ? ' class="vl-esp"' : ''}><b style="--t:1.7s;--at:0s"><u style="background-image:url('${img('pomba')}')"></u></b></em></i>`; }
    const f = { lirios:['ep-lirios', .833] }[k]; return `<i class="vl-img" style="${cx(x, y, w, w*f[1])}background-image:url('${img(f[0])}');${sombraDe(m)}"></i>`; }

  // ---------- 36.50: lua com a fase do dia, no lado certo para quem está no Brasil, e só nas horas em que ela está no céu ----------
  function lua(d){ d = d || new Date(); const M = 29.530588853, a = ((d.getTime()/864e5 - 10962.76) % M + M) % M, nasce = (6 + a*24/M) % 24, h = d.getHours() + d.getMinutes()/60, alta = ((h - nasce) % 24 + 24) % 24 < 12; return { idade:a, luz:(1 - Math.cos(2*Math.PI*a/M))/2, crescente:a < M/2, alta }; }
  // RC 36.57: o sol. Só de dia e sem chuva, neblina ou céu fechado. Anda com a hora (de manhã mais à esquerda, à tarde mais à direita) e fica atrás das
  // nuvens e da serra. De perto do horizonte (amanhecer e entardecer) é mais baixo e mais quente.
  function sol(m, c, pc, lv){
    if(m !== 'dia' && m !== 'amanhecer' && m !== 'tarde' || (pc && m !== 'dia')) return '';   // no computador, o céu da manhã e o da tarde já têm o sol pintado
    const d = new Date(), h = window.__mtTeste && window.__hs != null ? window.__hs : d.getHours() + d.getMinutes()/60, t = Math.max(0, Math.min(1, (h - 9)/8)), alto = Math.sin(Math.PI*(.15 + .7*t));
    let x, y, w; if(m === 'dia'){ x = 700 + 190*t; y = 330 - 90*alto; w = 620; } else if(m === 'tarde'){ x = 612; y = 478; w = 700; } else { x = 596; y = 470; w = 700; }
    if(pc){ x = x*1.05 + 620; y -= 50; } return `<div class="vl-sol vl-sol-${m}${c === 'entrenuvens' ? ' vl-sol-n' : ''}" style="${cx(x - w/2, y - w/2, w, w)}"><i class="vl-sr${lv ? ' vl-fixo' : ''}"></i><i class="vl-sh${lv ? ' vl-fixo' : ''}"></i><i class="vl-sd"></i></div>`; }
  function desenhaLua(L, x, y, w){ const q = Math.cos(2*Math.PI*L.idade/29.530588853)*49, giro = L.crescente ? 130 : 50, f = L.luz;   // o lado aceso olha para onde o sol se pôs (ou vai nascer)
    return `<div class="vl-img vl-lua" style="position:absolute;${cx(x, y, w, w)}--h:${(.07 + .2*f).toFixed(2)}"><svg viewBox="-60 -60 120 120" width="100%" height="100%" aria-hidden="true"><g><image href="${img('lua2')}" x="-22" y="-22" width="44" height="44" opacity=".07"/><g clip-path="url(#vl-fase)"><image href="${img('lua2')}" x="-22" y="-22" width="44" height="44"/></g></g><clipPath id="vl-fase"><path transform="rotate(${giro}) scale(.45)" d="M0,-49A49,49 0 0 1 0,49A${Math.abs(q).toFixed(2)},49 0 0 ${q > 0 ? 0 : 1} 0,-49Z"/></clipPath></svg></div>`; }
  // ---------- 36.51: o cartão de compartilhar é montado com as mesmas peças da paisagem, na estação e com a lua do dia ----------
  // Devolve um canvas de 936 pontos de largura, ou null se alguma peça não abrir (sem internet): aí vale a pintura pronta.
  const MIST = (a, b) => [0, 1, 2].map(i => [0, 1, 2].map(j => a[i][0]*b[0][j] + a[i][1]*b[1][j] + a[i][2]*b[2][j])), SAT = q => [0, 1, 2].map(i => [.213, .715, .072].map((l, j) => l*(1 - q) + (i === j ? q : 0))), VEZ = k => [[k, 0, 0], [0, k, 0], [0, 0, k]];
  const verde = (e, k) => TINTA[e].map((t, i) => [0, 1, 2].map(j => (i === j ? 1 : 0) + t*k*(j === 1 ? 1 : -.5))), LUZC = { noite:MIST(VEZ(.3), SAT(.7)), tarde:MIST([[.8, .15, .04], [.06, .72, .03], [.05, .1, .55]], SAT(1.1)) };
  function pinta(i, M, r){ const c = document.createElement('canvas'); c.width = r ? r[2] : i.naturalWidth; c.height = r ? r[3] : i.naturalHeight; const x = c.getContext('2d', { willReadFrequently:true }); x.drawImage(i, r ? -r[0] : 0, r ? -r[1] : 0);
    if(M){ const D = x.getImageData(0, 0, c.width, c.height), d = D.data, [a, b, e] = M; for(let k = 0; k < d.length; k += 4){ if(!d[k + 3]) continue; const p = d[k], q = d[k + 1], z = d[k + 2]; d[k] = a[0]*p + a[1]*q + a[2]*z; d[k + 1] = b[0]*p + b[1]*q + b[2]*z; d[k + 2] = e[0]*p + e[1]*q + e[2]*z; } x.putImageData(D, 0, 0); } return c; }
  async function quadro(v, m, festa){ try{
    const P = VS[v], est = festa ? 'verao' : estacao({ epoca:window.MT3615C.epoca() }) || 'verao', ep = festa || window.MT3615C.epoca(), A = arvore('ipe', { epoca:ep }), K = .936, sobe = v === 'm' ? -205 : v === 'd' ? -130 : -225;
    const N = { ceu:'ceu-' + m, nuv:'nuvens-' + m, serra:'serra-' + m, mata:'mata-' + est, lago:'lagoa', arv:A + '-' + m, chao:P.f + '-' + m }; if(m === 'noite') N.lua = 'lua2'; if(festa === 'natal') Object.assign(N, { estrela:'estrela', fa:'fio-A', fb:'fio-B' }); if(festa === 'anonovo') Object.assign(N, { f1:'fogo1', f2:'fogo2', f3:'fogo3' }); if(v === 'd' && m === 'noite') N.chama = 'chama';
    if(!festa){ if(ep === 'junina') N.varal = 'varal'; if(ep === 'carnaval') N.varal = 'ep-serpentina'; if(v !== 'm'){ if(ep === 'outono') N.solo = 'ep-folhas'; if(ep === 'ipe') N.solo = 'ep-ipes'; if(ep === 'primavera') N.flor = 'ep-flores'; } }
    const I = {}; await Promise.all(Object.entries(N).map(([k, n]) => new Promise((ok, no) => { const i = new Image(); i.onload = () => { I[k] = i; ok(); }; i.onerror = no; i.src = img(n); })));
    const alt = v === 'm' ? 990 : 970, c = document.createElement('canvas'); c.width = 936; c.height = Math.round(alt*K); const x = c.getContext('2d'); x.scale(K, K); x.fillStyle = COR[m]; x.fillRect(0, 0, 1000, alt);
    const poe = (i, q, dy) => x.drawImage(i, q[0], q[1] + (dy === undefined ? sobe : dy), q[2], q[3]);
    poe(I.ceu, [0, -40, 1000, 800], 0);
    if(festa === 'natal') poe(I.estrela, [660, 100, 250, 310], 0);
    else if(I.lua && !festa){ const L = lua(), q = Math.cos(2*Math.PI*L.idade/29.530588853)*49; if(L.luz > .02){ x.save(); x.translate(520, 130); const g = x.createRadialGradient(0, 0, 20, 0, 0, 92); g.addColorStop(0, `rgba(214,224,244,${(.07 + .2*L.luz).toFixed(2)})`); g.addColorStop(1, 'rgba(200,214,240,0)'); x.fillStyle = g; x.fillRect(-92, -92, 184, 184); x.save(); x.rotate((L.crescente ? 130 : 50)*Math.PI/180); x.scale(.72, .72); x.clip(new Path2D(`M0,-49A49,49 0 0 1 0,49A${Math.abs(q).toFixed(2)},49 0 0 ${q > 0 ? 0 : 1} 0,-49Z`)); x.rotate(-(L.crescente ? 130 : 50)*Math.PI/180); x.drawImage(I.lua, -49, -49, 98, 98); x.restore(); x.restore(); } }
    if(festa === 'anonovo') [['f1', 300, 60, 400], ['f2', 10, 150, 270], ['f3', 640, 10, 250]].forEach(f => poe(I[f[0]], [f[1], f[2], f[3], f[3]], 0));
    [[2, 70, 130, .84], [3, 560, 215, .7], [1, 300, 190, .42]].slice(0, festa === 'anonovo' ? 1 : 3).forEach(n => { const q = NV.px[n[0]]; x.drawImage(I.nuv, q[0]*I.nuv.naturalWidth/NV.tam[0], q[1]*I.nuv.naturalHeight/NV.tam[1], q[2]*I.nuv.naturalWidth/NV.tam[0], q[3]*I.nuv.naturalHeight/NV.tam[1], n[1], n[2], q[2]*n[3], q[3]*n[3]); });
    const l = m === 'dia' && { verao:'40,130,205,.14', outono:'255,206,132,.42', junina:'240,228,208,.5', ipe:'255,226,160,.34', primavera:'255,236,240,.2' }[est]; if(l){ const g = x.createLinearGradient(0, 0, 0, 640 + sobe + 100), t = l.split(','); g.addColorStop(0, `rgba(${t.slice(0, 3)},.05)`); g.addColorStop(1, `rgba(${l})`); x.fillStyle = g; x.fillRect(0, 0, 1000, alt); }
    poe(pinta(I.serra, verde(est, 1)), SERRA); poe(pinta(I.mata, LUZC[m]), SERRA); poe(pinta(I.lago, LUZC[m]), [0, 826.6, 1000, 163]);
    const S = ARV.ipe; for(const [n, k] of [['a1', P.a[1]], ['a2', P.a[2]]]){ const e = I.arv.naturalWidth/S.tam[0], q = S[n]; x.drawImage(I.arv, q[0]*e, q[1]*e, q[2]*e, q[3]*e, k[0], k[1] + sobe, k[2], k[3]); }
    poe(pinta(I.chao, verde(est, PE[est] || .8)), P.un);
    if(I.solo) poe(pinta(I.solo, LUZC[m]), [P.a[3][0] - 190, P.a[3][1] - 69, 400, 165]); if(I.flor){ const f = pinta(I.flor, LUZC[m]); if(v !== 'd') poe(f, [-96, 1047, 168, 77]); }
    if(I.varal) poe(ep === 'carnaval' ? pinta(I.varal, LUZC[m]) : I.varal, v === 'm' ? [0, 560, 1000, 151] : [0, 536, 1000, 151]);
    if(festa === 'natal') for(const f of [I.fa, I.fb]) poe(f, [0, 500, 1000, 200]);
    if(I.chama){ const w = I.chama.naturalWidth/8, h = I.chama.naturalHeight/6, [X, Y] = FOGO; [[3, 1, -20, 34, 96, 104], [6, 1, 24, 34, 92, 94], [2, 4, 0, 30, 138, 158]].forEach(f => x.drawImage(I.chama, f[0]*w, f[1]*h, w, h, X + f[2] - f[4]/2, Y + f[3] - f[5] + sobe, f[4], f[5])); }
    return c; }catch(e){ return null; } }
  window.MT3650 = { sol, quadro, sorteio, dado, lua, ar, choveu, pressa, vento:E => forca(E || {}), redeQ:(E, t) => redeQ(forca(E || {}), t) };

  // atrás do chão: sombra de nuvem na serra, pássaros, estrelas
  function vidaFundo(v, m, E, lv, pc, limpo, on, voa){
    let o = ''; const claro = m === 'dia' || m === 'amanhecer' || m === 'tarde', w = pc ? 2200 : 1000;
    if(claro && m !== 'tarde' && !lv && !E.chuva) o += `<i class="vl-so${on('nuvens')}" style="${pc ? cx(-700, 470, 700, 150) : cx(-620, 690, 620, 130)}--v:${u(w + 640)}"></i>`;
    if(claro && !E.chuva && voa) o += aves(m, lv, pc, w, on);
    if(limpo){ for(let i = 0; i < (lv ? 3 : 7); i++) o += `<i class="vl-es${on('bichos')}" style="${cx((pc ? 200 : 60) + i*(pc ? 263 : 137) % (w - 120), 40 + i*97 % 330, 8 + i*7 % 6, 8 + i*7 % 6)}--d:${(3.4 + i*.93 % 3.1).toFixed(2)}s;animation-delay:${(-i*1.7).toFixed(1)}s"></i>`;
      if(!lv) o += `<i class="vl-cd${on('bichos')}" style="${cx(pc ? 1300 : 640, 60, 170, 3)}--v:${u(-420)};--w:${u(190)}"></i>`; }
    return o; }
  // na frente: fogo, lâmpadas, luz que corre, argolas, capim
  function vidaFrente(v, m, E, lv, pc, on){
    let o = ''; const esc = m !== 'dia', k = pc ? v + '-p' : v;
    if(esc && LZ[k] && m !== 'neblina') LZ[k].forEach((l, i) => { const r = l[2]; o += `<i class="vl-lp${on('luzes')}" style="${cx(l[0] - r*6, l[1] - r*3.4, r*12, r*10)}--f:${m === 'noite' ? 1 : .6};animation-delay:${(i*.55 - 6).toFixed(2)}s"></i>`; });
    if(v === 'm' && !pc && (m === 'noite' || m === 'tarde' || m === 'chuva')) [[237, 0], [501, -1.6], [720, -2.9]].forEach(l => { o += `<i class="vl-cone${on('luzes')}" style="${cx(l[0] - 120, 768, 240, 236)}--f:${m === 'noite' ? .34 : .2};animation-delay:${l[1]}s"></i>`; });   // as lâmpadas da academia balançam: a luz passeia pelo piso
    if(v === 'd' && !pc && !E.chuva && m === 'noite' && !tira().includes('luzes')){   // 36.53: fogueira só à noite, e apagada na chuva
      const [X, Y] = FOGO; o += `<i class="vl-ca${on('luzes')}" style="${cx(X - 190, Y - 190, 380, 330)}"></i>` + chamaDe(X - 20, Y + 34, 96, 104, -.7, 1) + chamaDe(X + 24, Y + 34, 92, 94, -1.5) + chamaDe(X, Y + 30, 138, 158, 0);
      if(!lv) for(let i = 0; i < 5; i++) o += `<i class="vl-brasa${on('luzes')}" style="${cx(X - 22 + i*11, Y - 40, 5 + i % 2*2, 5 + i % 2*2)}--x:${[14, -18, 26, -9, 20][i]}px;animation-duration:${(2.6 + i*.43).toFixed(2)}s;animation-delay:${(-i*.77).toFixed(2)}s"></i>`; }
    if(v === 'cal' && !pc) for(const [x, l, d] of [[150, 62, 0], [212, 84, -1.3]]){ const f = 146; o += `<i class="vl-arg${on('arvore')}" style="${cx(x, 638, l, 184)}background:url('${img('argolas-' + m)}') ${u(-(x - 150))} 0/${u(f)} ${u(184)} no-repeat;transform-origin:${u(l*.45)} 0;animation-delay:${d}s"></i>`; }
    if(v !== 'm' && v !== 'cal' && (!E.epoca || E.epoca === 'verao' || E.epoca === 'carnaval' || E.epoca === 'anonovo')){ const T = (PARQUE.includes(v) ? (v === 'c' || v === 'cam' ? [pc ? [1960, 905, 250] : [830, 1150, 236]] : pc ? [[330, 925, 210]] : v === 'cic' ? [] : [[-70, 1150, 240]]) : pc ? [[1960, 905, 250], [600, 925, 210]] : [[-84, 1158, 220], [842, 1158, 230]]).filter(t => E.epoca !== 'verao' || (t[0] > 800 && !PARQUE.includes(v) && !pc));
      const luz = { noite:'filter:brightness(.36) saturate(.7) hue-rotate(10deg);', tarde:'filter:brightness(.72) sepia(.3) saturate(1.2);', chuva:'filter:saturate(.7) brightness(.8);', neblina:'filter:saturate(.45) brightness(1.15);opacity:.8;', amanhecer:'filter:brightness(.92) saturate(.85);' }[m] || '';
      T.forEach((t, i) => { o += `<i class="vl-cp${on('arvore')}" style="${cx(t[0], t[1] - t[2]*.867, t[2], t[2]*.867)}background-image:url('${img('capim')}');${luz}animation-delay:${-i*1.9}s"></i>`; }); }
    return o; }

  // ---------- RC 36.58: o galpão com vento e sol, a água do lago e os sinais de uso ----------
  // Coqueiro e lâmpadas são recortes da própria pintura do galpão (nenhuma imagem a mais): a copa passa para trás do telhado e balança devagar.
  const GP = 1000/860, TELHA = [65.1, 19.1, 22.9], LAMP = [[184, 204, 44, 63, 21], [411, 211, 39, 64, 19.5], [603, 224, 38, 55, 18.5]];   // [x, y, largura, altura, fio] em pontos da pintura (860 × 629)
  const copa = (m, P, cor) => `<i class="vl-coq" style="${peca(P.f, m, P.un)}clip-path:polygon(${TELHA[0]}% 0,100% 0,100% ${TELHA[2] + .3}%,${TELHA[0]}% ${TELHA[1] + .3}%);${cor}"></i>`;
  const lampadas = (m, P, cor, on) => LAMP.map((l, i) => { const c = l[4]/l[2]*100, t = 62; return `<i class="vl-lam${on('luzes')}" style="background:url('${img(P.f + '-' + m)}') ${u(-l[0]*GP)} ${u(-l[1]*GP)}/${u(P.un[2])} ${u(P.un[3])} no-repeat;${cx(l[0]*GP, P.un[1] + l[1]*GP, l[2]*GP, l[3]*GP)}clip-path:polygon(${c - 2}% 0,${c + 2}% 0,${c + 3}% ${t}%,${c + 14}% ${t + 3}%,100% 94%,88% 100%,12% 100%,0 94%,${c - 14}% ${t + 3}%,${c - 3}% ${t}%);transform-origin:${c}% 0;animation-delay:${-i*2.3}s;${cor}"></i>`; }).join('');
  // mancha de sol listrada (o sol passa pelas ripas) que atravessa o piso ao longo do dia
  const horaSol = () => { const d = new Date(), h = window.__mtTeste && window.__hs != null ? window.__hs : d.getHours() + d.getMinutes()/60; return Math.max(0, Math.min(1, (h - 9)/8)); };
  const solPiso = c => `<div class="vl-piso${c === 'entrenuvens' ? ' vl-luz-n' : ''}" style="position:absolute;${cx(0, 958, 1000, 108)}clip-path:polygon(3% 23%,51% 4%,100% 18%,100% 40%,9.8% 99%)"><i style="${cx(-40 + 560*horaSol(), 0, 420, 108)}transform:skewX(${(28 - 56*horaSol()).toFixed(1)}deg)"></i></div>`;
  // toalha e garrafa: só depois que o treino de hoje foi registrado; no dia seguinte está tudo arrumado de novo
  const usou = () => !!(hoje && hoje.st === 'feito');
  const USO = { c:[['banco', 146, 824, 97, 66]], cam:[['banco', 146, 824, 97, 66]], m:[['barra', 276.8, 854, 55.5, 54.3], ['chao', 350, 962.4, 55.3, 39.7]],  };
  const luzUso = (v, m) => m === 'noite' ? (v === 'm' ? 'filter:brightness(.66) sepia(.3);' : 'filter:brightness(.36) saturate(.7) hue-rotate(8deg);') : m === 'tarde' ? 'filter:brightness(.78) sepia(.3);' : m === 'chuva' ? 'filter:saturate(.7) brightness(.72);' : m === 'neblina' ? 'filter:saturate(.6) brightness(1.05);opacity:.86;' : m === 'amanhecer' ? 'filter:brightness(.88) sepia(.12);' : v === 'm' ? 'filter:brightness(.92);' : '';
  const uso = (v, m, E, livro) => !E.usou || !USO[v] || (v !== 'm' && (E.chuva || livro)) ? '' : USO[v].map(q => `<i class="vl-img vl-uso" style="${cx(q[1], q[2], q[3], q[4])}background-image:url('${img('uso-' + q[0])}');${luzUso(v, m)}"></i>`).join('');
  // ---------- RC 36.59: a árvore do tempo de treino (regras em rc3659-a). Só no celular; medidas em milésimos da largura ----------
  // [x do pé, y do pé, alturas das quatro fases] e, depois do primeiro ano, mais uma por ano completo: [x, y, altura]
  const ARVT = { c:[[70, 905, 66, 112, 190, 275], [590, 872, 160], [700, 872, 120]], cam:[[70, 905, 66, 112, 190, 275], [590, 872, 160], [700, 872, 120]], cic:[[395, 872, 60, 100, 165, 230], [300, 872, 120], [690, 874, 130]], mc:[[300, 876, 50, 80, 120, 165]], mw:[[300, 876, 50, 80, 120, 165]], mb:[[300, 876, 50, 80, 120, 165]], m:[[806, 950, 58, 92, 138, 188], [738, 934, 96], [905, 944, 118]], d:[[400, 884, 62, 104, 175, 245], [510, 880, 150], [292, 878, 124]], cal:[[452, 880, 46, 74, 112, 150], [335, 874, 100], [600, 874, 84]],  };
  function arvores(v, m, E, natal){
    const L = ARVT[v], X = window.MTLugar && window.MTLugar.estado(); if(!L || !X || !X.arvore || (natal && v === 'd')) return '';
    const uma = (x, y, h) => { const w = h*431/447; return `<i class="vl-img" style="${cx(x - w*.34, y - h*.045, w*.68, h*.1)}background:radial-gradient(closest-side,rgba(14,24,10,.5),transparent)"></i><i class="vl-img vl-lg" data-k="arvore" style="background:url('${img(arvore('ipe', E) + '-' + m)}') 0 0/${u(w)} ${u(h*672/447)} no-repeat;${cx(x - w*.5, y - h, w, h)}"></i>`; };
    return L.slice(1, 1 + (X.anos > 1 ? X.anos - 1 : 0)).reverse().map(a => uma(...a)).join('') + uma(L[0][0], L[0][1], L[0][1 + X.arvore]); }
  // ---------- RC 36.62: a rede balança ----------
  // 21 quadros feitos em 3D dentro da própria cena (fonte/arte/vale/rede62.py), de um extremo ao outro (14 graus para cada lado), um conjunto por horário e clima.
  // A força e o ritmo seguem o vento da cidade: parado, quase não se mexe; ventania, vai longe e volta mais depressa. Sem clima, brisa leve. Rajadas desiguais.
  // Teste 2: as 21 poses trocadas uma a uma apareciam aos trancos com vento fraco (três trocas por segundo). Agora cada desenho mistura as duas poses
  // vizinhas na proporção exata, com a borda de baixo já no lugar certo: o movimento é contínuo. Um canvas pequeno, no máximo 30 desenhos por segundo.
  const REDE = [610, 282, 410, 208];   // recorte na pintura de 1080 x 799
  const forca = E => { const x = tempo().vento, v = x == null ? (E.chuva ? 16 : 7) : Math.max(0, Math.min(40, +x || 0)); return { v, graus:Math.min(13, 1.8 + v*.29), volta:3.7 - v/40*.9, desvio:v/40*1.4 }; };
  const redeQ = (F, t) => { const am = .8 + .13*Math.sin(t*.61) + .07*Math.sin(t*1.07 + 1.3); return Math.max(0, Math.min(20, 10 + (F.desvio*am + F.graus*am*Math.min(1, t/2.5)*Math.sin(t*2*Math.PI/F.volta))/1.4)); };   // rajadas desiguais; começa devagar
  const redeB = q => { const d = q - 10; return 186 + 1.65*d - .065*d*d; };   // altura da borda de baixo em cada pose
  function redePinta(c, q){ const i = c._i; if(!i || !i.naturalWidth) return; const [, , W, H] = REDE, x = c.getContext('2d'), a = Math.min(19, Math.floor(q)), w = q - a, P = 8;
    const poe = (n, k) => { if(k < .004) return; const e = (redeB(q) - P)/(redeB(n) - P); x.globalAlpha = k; x.drawImage(i, n % 3*W, (n/3 | 0)*H, W, H, 0, P - P*e, W, H*e); };
    x.globalCompositeOperation = 'source-over'; x.clearRect(0, 0, W, H); poe(a, 1 - w); x.globalCompositeOperation = 'lighter'; poe(a + 1, w); c._q = q; }
  let redeR = 0, redeU = 0;
  function redeAnda(){ if(redeR) return; redeR = 1; redeU = 0; const pode = c => c && !c.classList.contains('vl-fixo') && window.mt3615Cena && window.mt3615Cena.anda();
    const f = t => { const c = caixa.querySelector('.vl-rede'); if(!pode(c)){ redeR = 0; return; } const dt = redeU ? Math.min(.1, (t - redeU)/1000) : 0; redeU = t; c._t += dt; const q = redeQ(c._f, c._t); if(Math.abs(q - c._q) > .02) redePinta(c, q);
      setTimeout(() => requestAnimationFrame(f), 22); }; requestAnimationFrame(f); }   // a espera deixa o aparelho dormir entre um desenho e outro, também nas telas de 120 Hz
  function redeLiga(E){ const c = caixa.querySelector('.vl-rede'); if(!c) return; c._f = forca(E); c._t = 0; c._q = 10; const i = c._i = new Image(); i.onload = () => { redePinta(c, 10); redeAnda(); }; i.src = c.dataset.i; }
  try{ new MutationObserver(redeAnda).observe(cena, { attributes:true, attributeFilter:['class'] }); }catch(e){}
  function rede(m, E, fixa, luz){ const k = 1000/1080; return `<canvas class="vl-rede${fixa ? ' vl-fixo' : ''}" width="${REDE[2]}" height="${REDE[3]}" aria-hidden="true" data-i="${img('rede-' + m)}" style="${cx(REDE[0]*k, 460 + REDE[1]*740/799, REDE[2]*k, REDE[3]*740/799)}${luz || ''}"></canvas>`; }
  // 2027.1.5 • Iluminação e chuva em planos. SVG estático, movimento só por CSS.
  function atmosfera11(v,m,F,leve,pc,sem,aberto){
    const camadas=[], noite=m==='noite', quente=m==='amanhecer'||m==='tarde', luz=!sem.includes('luzes'), W=pc?2200:1000;
    const add=(plano,x,y,w,h,arte,mov='',grupo='luzes')=>{
      if(!arte)return;
      camadas.push({plano,x,y,w,h,mov:leve||sem.includes(grupo)?'':mov,svg:'<svg xmlns="http://www.w3.org/2000/svg" width="'+w+'" height="'+h+'" viewBox="0 0 '+w+' '+h+'">'+arte+'</svg>'});
    };
    let id=0;
    function halo(x,y,a,b,cor,o){
      const k='v'+(++id);
      return '<radialGradient id="'+k+'"><stop stop-color="'+cor+'" stop-opacity="'+o+'"/><stop offset=".48" stop-color="'+cor+'" stop-opacity="'+(o*.46)+'"/><stop offset="1" stop-color="'+cor+'" stop-opacity="0"/></radialGradient><ellipse cx="'+x+'" cy="'+y+'" rx="'+a+'" ry="'+b+'" fill="url(#'+k+')"/>';
    }
    if(F){
      const cinza=noite?'#adc5df':'#ecf4fa';
      let nu=halo(495,170,490,159,noite?'#142338':'#495f73',.36+F*.12);
      for(let i=0;i<6;i++)nu+=halo(148+i*136,187+i*71%54,160,64+i%3*16,noite?'#415471':'#52677c',.5);
      // A distância reduz o contraste no vale. Sem traços individuais saindo das nuvens.
      const banco=nu+halo(493,367,485,346,cinza,.055+F*.028);
      add('ceu',pc?1010:50,pc?-80:-12,1000,826,banco,'banco','nuvens');
      if(pc&&!leve)add('ceu',54,-60,1000,826,banco,'banco','nuvens');
      add('vale',0,pc?370:513,W,446,halo(W*.55,204,W*.64,181,cinza,.07+.06*F)+halo(W*.33,341,W*.4,78,cinza,.14),'nevoa','nuvens');
    }else if(aberto&&quente&&!pc){
      const cor=m==='tarde'?'#ffae59':'#ffde96';
      add('vale',80,350,920,555,halo(524,137,369,136,cor,.28)+'<g transform="rotate(36 524 137)">'+halo(530,286,34,249,cor,.135)+halo(458,331,16,282,cor,.11)+halo(601,341,64,301,cor,.11)+'</g>','brilho');
    }
    if(pc)return camadas;
    if(!leve&&!sem.includes('lago')&&v!=='m'&&(quente||noite||F)){
      let r='';
      for(let i=0;i<13;i++)r+=halo(103+Math.sin(i*31)*49,5+i*3,10+i*11%30,1.2,i%3||F?'#c5e0fa':'#ffcf85',F?.3:.62);
      add('vale',281,852,222,51,r,'agua','lago');
    }
    if(v==='d'&&luz&&(noite||quente||F)){
      const ouro='#ffac43';
      const lamp='<path d="M94 16H59V32" fill="none" stroke="#392c21" stroke-width="5"/><path fill="#241d17" d="M42 44L55 30H64L77 44V48H42ZM45 80H74V86H45Z"/><rect x="48" y="48" width="23" height="32" rx="5" fill="#ffd678" stroke="#382613" stroke-width="3"/><path stroke="#694426" stroke-width="2" d="M59 47V80M47 64H72"/>';
      add('frente',472,666,110,98,lamp);
      add('frente',268,526,548,516,halo(263,204,178,167,ouro,noite?.34:.16)+halo(263,204,46,50,'#ffbe59',.67)+halo(263,204,12,22,'#fff9cb',1)+halo(257,424,221,62,ouro,noite?.29:.13),'brilho');
      if(!F&&noite&&!leve){
        const fum=halo(77,131,17,55,'#e6d9ce',.15)+halo(87,76,28,52,'#c7cfde',.125)+halo(65,42,38,38,'#bbc5d6',.09);
        add('frente',248,774,172,190,fum,'fumaca');
      }
    }
    if(v==='m'&&luz&&(noite||F||quente)){
      let s='';
      for(const x of [237,501,720])s+=halo(x,64,65,42,'#ffd996',noite?.48:.26)+halo(x,65,16,6,'#fffadf',.93)+halo(x-14,243,146,29,'#fbb862',noite?.26:.14);
      add('frente',0,704,945,294,s);
    }
    if((v==='c'||v==='cam')&&!pc&&(F||quente||noite)){
      let s=halo(396,200,186,21,'#b6e1ff',F?.22:.07);
      if(luz)for(const [x,y,k] of [[735,165,1],[75,205,.8]]){
        s+=halo(x,y,47*k,69*k,'#ffcd80',F?.34:.16);
        for(let i=0;i<10;i++)s+=halo(x+Math.sin(i*23)*6,y+(i-5)*8*k,7+i*3%13,2,'#ffe6b2',(F?.48:.23)*(1-i/12));
      }
      add('frente',0,847,1000,266,s,F?'agua':'');
    }
    return camadas;
  }
  function monta(v, m, E, lv, pc, txt){
    const P = lugar(v, pc), w = pc ? 2200 : 1000, sem = tira(), on = k => sem.includes(k) ? ' vl-fixo' : '', c = E.clima;
    const foco = R.hasAttribute('data-foco'), noite = m === 'noite', nub = c === 'nublado' || c === 'neve' || (noite && (E.chuva || c === 'nevoa')), seco = !E.chuva && c !== 'nevoa', limpo = noite && !nub && !foco;
    const natal = !foco && (E.mundo === 'natal' || E.data === 'natal'), ano = !foco && (E.mundo === 'anonovo' || E.data === 'anonovo');
    quadrosVivos = ''; const k = E.detalhe = detalhe(v, m, E, pc, foco, natal, ano), L0 = lua(), calor = ar(), molhada = noite && E.chuva;
    let o = `<i style="${peca(P.ceu || 'ceu', m, P.cu || CEU)}"></i>`;
    if(natal && limpo) o += `<i class="vl-img vl-pul" style="${pc ? cx(1010, 20, 190, 235) : cx(660, 130, 290, 359)}background-image:url('${img('estrela')}')"></i>`;
    else if(limpo && L0.alta && L0.luz > .02) o += pc ? desenhaLua(L0, 1040, 40, 200) : desenhaLua(L0, 720, 170, 200);
    if(k === 'estrela' || k === 'arco') o += poeDetalhe(k, v, m, pc, lv);
    const aberto = seco && !nub && !foco; if(aberto && !noite) o += sol(m, c, pc, lv);
    const atmosfera = foco ? [] : atmosfera11(v,m,E.chuva,lv,pc,sem,aberto);
    const plano11 = p => atmosfera.filter(a=>a.plano===p).map(a=>
      '<i aria-hidden="true" class="vl-a11'+(a.mov?' vl-'+a.mov+'11':'')+'" style="'+cx(a.x,a.y,a.w,a.h)+'background-image:url(data:image/svg+xml,'+encodeURIComponent(a.svg).replace(/\(/g,'%28').replace(/\)/g,'%29')+')"></i>').join('');
    if(nub) o += `<i class="vl-veu" style="${cx(0, -40, w, 760)}background:${noite ? 'rgba(20,28,42,.62)' : 'linear-gradient(180deg,rgba(138,154,166,.58),rgba(196,206,212,.46))'}"></i>` + (noite || foco ? '' : `<i class="vl-claridade" style="${pc ? cx(1080, -60, 900, 560) : cx(430, 20, 800, 560)}"></i>`);
    if(!foco) o += '<template class="vr-horizonte" data-reflexo="'+Number(!sem.includes('lago')&&!sem.includes('luzes'))+'"></template>';
    o += plano11('ceu');
    if(E.raio && E.chuva && !lv && !foco && !sem.includes('luzes')) o += '<i class="vl-raio"></i>';
    if(m !== 'neblina' && !foco){ const N = nub || m === 'chuva' ? 4 : c === 'entrenuvens' ? 5 : 3; o += `<div class="vl-g${on('nuvens')}">` + NUV.slice(0, lv ? 2 : N).map(k => nuvem(E.chuva ? [k[0],k[1],k[2]*1.47,k[3],k[4]] : k, noite ? 'noite' : nub || m === 'chuva' ? 'chuva' : m, w, pc)).join('') + (pc && !lv ? NUV.slice(0, 2).map((k, i) => nuvem([k[0], k[1] + 60, k[2]*.8, k[3] + 70, (k[4] + .45) % 1], noite ? 'noite' : nub || m === 'chuva' ? 'chuva' : m, w, pc)).join('') : '') + '</div>'; }

    if(!foco) o += vidaFundo(v, m, E, lv, pc, limpo && !natal, on).replace(/<i class="vl-so.*?<\/i>/g, '');   // estrelas atrás da serra
    const est = foco ? '' : estacao(E), cor = est ? `filter:url(#vl-c-${est});` : '', corPe = est ? `filter:url(#vl-p-${est});` : '';
    if(est && LUZ[est] && seco && (m === 'dia' || m === 'amanhecer')) o += `<i class="vl-veu" style="${cx(0, -40, w, 800)}background:${LUZ[est]}"></i>`;
    o += `<i style="${peca(P.t || 'serra', m, P.tu || SERRA)}${cor}"></i>`;
    if(est) o += `<i class="vl-img vl-mata" style="${cx(...(P.tu || SERRA))}background-image:url('${img('mata-' + est + (P.t || 'serra').slice(5))}');${luzDe(m)}"></i>`;
    o += `<i class="vl-img vl-lagoa" style="${pc ? cx(0, 668.5, 2200, 171.2) : cx(0, 826.6, 1000, 163)}background-image:url('${img(pc ? 'lagoa-p' : 'lagoa')}');${luzDe(m)}"></i>`;
    if(!foco) o += vidaFundo(v, m, E, lv, pc, false, on, k !== 'pomba');   // sombra e pássaros na frente da serra
    const ag = P.ag; o += `<div class="vl-ag${on('agua')}" style="${pc ? cx(ag[0] - 9, ag[1], 18, 148) : cx(ag[0] - 13, ag[1] + 2, 28, 153)}opacity:${noite ? .5 : .75}"><i style="background-image:url('${img('agua')}')"></i></div>`;
    if(seco && !foco){ const L = P.lago, q = lv ? 0 : pc ? 6 : 4; o += `<div class="vl-g${on('lago')}">`; for(let i = 0; i < q; i++) o += `<i class="vl-br" style="${cx(L[0] + (L[1] - L[0])*((i*.381 + .07) % 1), L[2] + (L[3] - L[2])*((i*.618 + .2) % 1), 34 + i*13 % 40, 5)}--d:${(1.7 + i*.37 % 1.6).toFixed(2)}s;animation-delay:${(-i*.83).toFixed(2)}s;${m === 'tarde' ? '--b:255,226,170' : noite ? '--b:170,200,240' : ''}"></i>`; o += '</div>'; }
    if(calor && seco && !foco) o += `<i class="vl-veu" style="${cx(0, -40, w, pc ? 860 : 940)}background:${calor === 'frio' ? `linear-gradient(180deg,rgba(168,196,222,${noite ? .04 : .2}),rgba(190,208,224,${noite ? .1 : .3}) 80%,transparent)` : `linear-gradient(180deg,transparent 30%,rgba(255,206,128,${noite ? .03 : .2}) 85%,transparent)`}"></i>`;
    if(m === 'neblina' || m === 'amanhecer' || m === 'chuva' || c === 'nevoa' || (calor === 'frio' && noite)) o += `<i class="vl-bruma" style="${pc ? cx(0, 330, 4400, 300) : cx(0, 560, 3200, 330)}background-image:url('${img('bruma')}');opacity:${c === 'nevoa' ? (noite ? .35 : .85) : .4}"></i>`;
      const p = (x, y, z, i) => `<i class="vl-pingo" style="${cx(x, y, z, z*.34)}--d:${(1.05 + i*.37 % .7).toFixed(2)}s;animation-delay:${(-i*.43).toFixed(2)}s"></i>`;
    if(E.chuva && !foco && !pc && v!=='m' && !sem.includes('lago')){
      const L=P.lago;
      for(let i=0;i<(lv?2:4);i++) o+=p(L[0]+(L[1]-L[0])*(.24+i*.17),L[2]+(L[3]-L[2])*(.28+i*.13),E.chuva===1?9:13,i+3);
    }
    o += plano11('vale');
    if(P.a) o += `<i class="vl-a1${on('arvore')}${lv && v === 'd' ? ' vl-fixo' : ''}" style="${galho(P.a, m, 'a1', E)}"></i><i class="vl-a2${on('arvore')}${lv ? ' vl-fixo' : ''}" style="${galho(P.a, m, 'a2', E)}"></i>`;
    const gal = v === 'm' && !pc; if(gal) o += copa(m, P, corPe).replace('vl-coq"', 'vl-coq' + on('arvore') + (lv ? ' vl-fixo' : '') + '"');
    const des = v === 'd' && !pc, chao = des ? 'descanso3' : P.f, apagada = des && (molhada || (m === 'noite' && tira().includes('luzes'))), luzN = 'filter:brightness(.56) saturate(.75) hue-rotate(8deg);';   // 36.62: chão sem a rede, que agora é peça
    o += apagada ? `<i class="vl-frente" style="${peca(chao, 'chuva', P.un)}${luzN}"></i>` : `<i class="vl-frente" style="${peca(chao, m, P.un)}${gal ? `clip-path:polygon(0 0,${TELHA[0]}% 0,${TELHA[0]}% ${TELHA[1]}%,100% ${TELHA[2]}%,100% 100%,0 100%);` : ''}${corPe}"></i>`;   // à noite com chuva a fogueira fica apagada
    if(des) o += rede(apagada ? 'chuva' : m, E, !!on('arvore'), apagada ? luzN : '');
    if(gal && !lv) o += lampadas(m, P, corPe, on); if(gal && aberto && m === 'dia') o += solPiso(c); if(!pc && !foco){ o += arvores(v, m, E, natal); o += uso(v, m, E, k === 'livro'); }
    if(!foco) o += pista(PARQUE.includes(v) ? P.n : null, txt, m);
    if(E.varal && !foco) o += `<i class="vl-img" style="${pc ? cx(1240, 405, 960, 145) : v === 'm' ? cx(0, 560, 1000, 151) : cx(0, 536, 1000, 151)}background-image:url('${img('varal')}')"></i>`;
    o += E.niver ? '' : temporada(v, m, E, lv, pc, P);
    if(!foco){ o += queda(E, P.a, lv, pc); if(E.niver) o += comemora(v, m, pc); }
    if(!foco) o += vidaFrente(v, m, E, lv, pc, on) + plano11('frente');
    if(aberto && m === 'dia') o += `<i class="vl-luz${c === 'entrenuvens' ? ' vl-luz-n' : ''}${lv ? ' vl-fixo' : ''}" style="${cx(0, pc ? 420 : 600, w, pc ? 520 : 640)}"></i>`;
    if(k && k !== 'estrela' && k !== 'arco') o += poeDetalhe(k, v, m, pc, lv, corPe);
    if(natal){ const luz = noite || m === 'tarde' || m === 'amanhecer';
      if(v === 'm' && !pc){ if(luz) for(const l of 'AB') o += `<i class="vl-img vl-lz${l}" style="${cx(0, 500, 1000, 200)}background-image:url('${img('fio-' + l)}')"></i>`; }
      if(P.pi){ const [x, y, s] = P.pi, b = cx(x - 158.6*s, y - 20*s, 317*s, 450*s); o += `<i class="vl-img" style="${b}background-image:url('${img('pinheiro-' + (noite ? 'noite' : 'dia'))}')"></i>`; if(luz) for(const l of 'AB') o += `<i class="vl-img vl-lz${l}" style="${b}background-image:url('${img('pinheiro-' + l)}')"></i>`; } }
    if(limpo && calor !== 'frio' && !sem.includes('bichos')) o += vagalumes(v, E, lv, pc, on);
    const festa = E.confete && !foco;
    if(festa) for(let i = 0; i < 9; i++) o += `<i class="vl-pet" style="${pc ? cx((festa ? 300 + i*210 : 1800 + i*110), 280, 12, 9) : cx(festa ? 40 + i*105 : 150 + i*70, festa ? 200 + i*47 % 160 : 520 + i*30, 13, 9)}${festa ? `background:${['#f3a22c', '#62b7ea', '#fff', '#5fae6c'][i % 4]};` : ''}animation-delay:${(-i*3.1 % 9.3).toFixed(1)}s"></i>`;
    if(E.brasas && noite && !tira().includes('luzes') && !foco && !lv) for(let i = 0; i < 4; i++) o += `<i class="vl-brasa" style="${pc ? cx(1500 + i*60, 740, 8, 8) : cx(300 + i*24, 900, 8, 8)}animation-delay:${-i*1.1}s"></i>`;
    if(E.chuva && !foco){   // 36.50: gotas curtas e macias em duas distâncias, véu de água ao longe e pingos abrindo no chão e no lago. Sem riscos
      const F = E.chuva, chao = P.ch;

      // Respingos no solo descoberto e na pista, fora da área coberta.
      if(!gal && v !== 'd' && F>1) for(let i=0;i<(lv?3:8);i++){
        const trilha = (v==='c' || v==='cam') && !pc;
        o+=p(trilha ? 175+i*43 : (pc?200:35)+i*(pc?331:173)%(w-90),trilha ? 1105-i*9 : chao-110+i*61%117,14+i*7%12,i);
      }
      if(lv) for(let i = 0; i < (F===1?5:F===2?10:16); i++) o += `<i class="vl-gota" style="left:${(i*6.3 + 2) % 100}%;--d:${(.78 + i*.13 % .4).toFixed(2)}s;animation-delay:${(-i*.21).toFixed(2)}s"></i>`;
      else o += `<i class="vl-cai" style="--h:${u(747)};background:url('${img('chuva3')}') 0 0/${u(560)} ${u(747)};--d:${F===1?1.14:F===2?.84:.69}s;opacity:${F===1?.16:F===2?.41:.65}"></i>`;

    }
    viva(); return o;
  }

  // Domingo de Páscoa, dias de Carnaval e São João ganham a saudação, como Natal e Ano Novo
  function festaMovel(){ try{ const C = window.MT3615C, d = new Date(), e = C.epoca(d), p = C.pascoa(d.getFullYear()); if(e === 'carnaval') return 'Bom Carnaval!'; if(d.getMonth() === p.getMonth() && d.getDate() === p.getDate()) return 'Feliz Páscoa!'; if(d.getMonth() === 5 && d.getDate() === 24) return 'Viva São João!'; }catch(x){} return ''; }

  // ---------- pôr na tela ----------
  const caixa = document.createElement('div'); caixa.className = 'vl'; caixa.innerHTML = '<div class="vl-q"></div>'; const sombra = document.createElement('div'); sombra.className = 'vl-tx'; const fim = document.createElement('div'); fim.className = 'vl-fim';
  cena.append(caixa, sombra, fim);
  let vAtual = 'm', chave = '', pedido = 0;
  function mede(modo){
    const w = cena.clientWidth || innerWidth, pc = w > 600 || innerHeight < 500, s = R.style, z = (n, x) => s.setProperty(n, x + 'px');
    const k = pc ? Math.max(w/2200, .56) : w/1000; z('--u', k); z('--vx', pc ? w - 2200*k : 0);
    if(modo !== 'home'){ z('--vh', 200); z('--vy', pc ? -150*k*1.1 : -300*k); return pc; }
    const g = $id('home-greet-row'); if(!g) return pc;
    const alvo = Math.round(innerHeight < 500 ? 190 : pc ? Math.min(905*k, innerHeight*.56) : Math.min(1050*k, innerHeight*.53)), t0 = cena.getBoundingClientRect().top;
    const tg = g.getBoundingClientRect().top - t0; if(g.offsetHeight){ s.setProperty('--vg', Math.max(110, alvo - tg - 12) + 'px'); }
    const chao = g.offsetHeight ? Math.round(g.getBoundingClientRect().bottom - t0 + 12) : alvo;
    z('--vh', chao + 60); z('--vy', Math.round(chao - lugar(vAtual, pc).ch*k)); return pc;
  }
  window.mtValeCena = function(modo, E, parado, lv){
    if(modo === 'mede'){ mede('home'); return; }
    if(modo === 'sem'){ ++pedido; chave = ''; caixa.replaceChildren(); return; }
    if(modo === 'home') vAtual = vista(); const pc = mede(modo), m = humor(E), v = modo === 'home' ? vAtual : (chave.split('|')[0] || vista()), txt = PARQUE.includes(v) && modo === 'home' ? numero(true) : '';
    const foco = R.hasAttribute('data-foco'), claro = !foco && (m === 'dia' || m === 'amanhecer' || m === 'neblina') && !(E.clima === 'neve');
    R.classList.toggle('vl-claro', claro); cena.classList.toggle('vl-parado', !!parado); cena.style.setProperty('background', foco ? '#050505' : COR[m]);
    E.usou = modo === 'home' ? usou() : false; const k = [v, m, E.k, lv, pc, foco, E.usou, window.MTLugar && modo === 'home' && !pc ? window.MTLugar.estado().k : '', m === 'dia' ? new Date().getHours() : '', window.__mtTeste ? window.__hs : '', tira().join(), txt, txt || E.niver || !parado ? R.style.getPropertyValue('--u') : '', E.niver ? nomeFesta() : '', ar(), new Date().getDate(), m === 'noite' ? lua().alta : '', window.__mtTeste ? window.__fe : '', choveu(), v === 'd' && !pc ? Math.round(forca(E).v/5) : ''].join('|'); if(k === chave) return; chave = k;
    const n = ++pedido, P = lugar(v, pc), des = v === 'd' && !pc, molha = des && m === 'noite' && (E.chuva || tira().includes('luzes')), L = (des ? (molha ? [] : ['descanso3', 'rede']) : [P.f]).concat(P.t || 'serra', P.ceu || 'ceu', P.a ? arvore(P.a[0], E) : []);
    const poe = () => { if(n !== pedido) return; const q = document.createElement('div'); q.className = 'vl-q'; q.innerHTML = monta(v, m, E, lv, pc, txt); caixa.replaceChildren(q); redeLiga(E); cena.dataset.vista = pc ? 'p' : v; cena.dataset.lugar = P.f; try{ window.mt3615Cena.corda(); }catch(e){} };
    // as peças entram juntas: nunca aparece o chão sem a serra. Se uma faltar (sem internet), fica a cor do céu e tenta de novo na próxima
    const pega = nome => new Promise((ok, no) => {
      const i = new Image();
      i.onerror = no;
      i.onload = () => {
        if(n !== pedido || !i.decode) return ok();
        i.decode().then(ok, () => i.naturalWidth ? ok() : no());
      };
      i.src = img(nome);
    });
    const pecas = L.map(s => s + '-' + m);
    if(molha) pecas.push('descanso3-chuva','rede-chuva');
    Promise.all([...new Set(pecas)].map(pega)).then(poe, () => {
      if(n === pedido){ chave = ''; caixa.replaceChildren(); }
    });
  };
  // cada nuvem que sai da tela volta em outra altura, para o céu não se repetir
  caixa.addEventListener('animationiteration', e => { const t = e.target; if(t.classList && t.classList.contains('vl-nu') && e.animationName === 'vl-nu') t.style.top = u(20 + Math.random()*300); });

  // sem internet: com o app quieto, guarda as outras horas do dia (uma vez; respeita a economia de dados do aparelho)
  let preparando71 = false, ultimo71 = '';
  function podePreparar71(){
    const c = navigator.connection || {};
    return !document.hidden && navigator.onLine !== false && !c.saveData && !/2g/.test(c.effectiveType || '') &&
      !!(navigator.serviceWorker && navigator.serviceWorker.controller && state.user && cena.dataset.modo === 'home' && !cena.hidden);
  }
  async function preparar71(){
    if(preparando71 || !podePreparar71()) return;
    preparando71 = true;
    try{
    const epoca = window.MT3615C.epoca();
    // só os lugares do plano de quem usa (mais o descanso), e não todos
    const pc = cena.dataset.vista === 'p', L = [], H = ['dia', 'noite', 'tarde', 'amanhecer'], usa = new Set(['m', 'd', vista()]); try{ mtSemanaIntegrada().dias.forEach(d => { d.itens.forEach(i => usa.add(i.m === 'lift' ? (i.cali ? 'cal' : 'm') : i.m === 'walk' ? 'cam' : i.m === 'bike' ? 'cic' : 'c')); const o = d.itens.find(i => i.m !== 'lift'); if(o && d.itens.some(i => i.m === 'lift' && !i.cali)) usa.add(JUNTO[o.m] || 'mc'); }); }catch(e){}
    const S = new Set(); usa.forEach(v => { const P = lugar(v, pc); [P.f, P.t || 'serra', P.ceu || 'ceu'].concat(P.a ? arvore(P.a[0], { epoca:window.MT3615C.epoca() }) : []).forEach(n => S.add(n)); }); if(!pc) S.add('descanso3').add('rede'); S.add('nuvens'); S.forEach(n => H.forEach(m => L.push(img(n + '-' + m)))); ['treinos', 'desafios', 'progresso', 'perfil'].forEach(a => ['dia', 'noite'].forEach(h => L.push(img('topo-' + a + '-' + h)))); L.push(img('lua2'), img('agua'), img(pc ? 'lagoa-p' : 'lagoa'), ...(pc ? [] : ['uso-barra', 'uso-chao', 'uso-banco', 'det-plaquinha'].map(img)), ...['descanso'].flatMap(n => ['dia', 'tarde', 'amanhecer'].map(h => img('livro-' + n + '-' + h))), img('det-pomba'), img('pomba'), img('chuva3'), img('chuva4')); try{ const q = { verao:'praia', carnaval:'serpentina', outono:'folhas', junina:'lenha', ipe:'ipes', primavera:'flores' }[window.MT3615C.epoca()]; if(q) L.push(...(q === 'lenha' ? ['dia', 'tarde', 'noite'].map(h => img('lenha-' + h)) : [img('ep-' + q)])); const est = estacao({ epoca:window.MT3615C.epoca() }); new Set([...usa].map(v => (lugar(v, pc).t || 'serra').slice(5))).forEach(x => est && L.push(img('mata-' + est + x))); L.push(img('ave')); }catch(e){}
    const lista = [...new Set(L)];
    const assinatura = [epoca, pc, ...lista].join('|');
    if(ultimo71 === assinatura) return;
    let completo = true;
    for(const l of lista){
      if(!podePreparar71()) return;
      try{
        if(window.caches && await caches.match(l).catch(() => null)) continue;
        if(!podePreparar71()) return;
        const r = await fetch(l, { priority:'low' });
        if(r.ok) await r.blob(); else completo = false;
      }catch(e){ completo = false; }
      await new Promise(f => setTimeout(f, 450));
    }
    if(completo) ultimo71 = assinatura;
    }catch(e){}finally{ preparando71 = false; }
  }
  let espera71;
  function agendar71(){
    clearTimeout(espera71);
    if(!document.hidden) espera71 = setTimeout(preparar71, 15000);
  }
  window.addEventListener('online', () => { if(!chave && window.mt3615Cena) window.mt3615Cena.atualiza(); agendar71(); });
  document.addEventListener('visibilitychange', agendar71);
  try{ new MutationObserver(agendar71).observe(cena,{attributes:true,attributeFilter:['data-epoca','data-modo','data-vista']}); }catch(e){}
  agendar71();

  // ---------- temas: nomes, Automático com entardecer, Foco ----------
  try{
    if(typeof MT354 !== 'undefined') MT354.temasResumo = () => 'Automático, Dia, Entardecer, Noite e Foco, liberados para todos.';
    const L0 = MT354.planosLinhas; MT354.planosLinhas = function(){ const l = L0.apply(this, arguments).filter(x => !/^(Paisagem do Início|Chuva, nuvens|Temas)/.test(x[0]));
      return l.concat([['Paisagem do Início conforme o treino do dia: musculação, calistenia, corrida, caminhada, ciclismo ou descanso', true, true], ['Paisagem do Início, do amanhecer à noite', 'parada', 'em movimento'], ['Clima de verdade na paisagem: chuva, nuvens e neblina', false, true], ['Estações na paisagem: verão, Carnaval, outono, inverno com festa junina, florada dos ipês e primavera', 'paradas', 'em movimento'], ['Natal e Ano Novo', 'em movimento', 'em movimento'], ['Temas Automático, Dia, Entardecer, Noite, Foco e os da temporada', 'todos', 'todos']]); };
  }catch(e){ console.log('temas:', e); }
  const ls = (k, v) => { try{ v === null ? localStorage.removeItem(k) : localStorage.setItem(k, v); }catch(e){} };
  const claroSync = () => { const t = R.getAttribute('data-theme'), c = t === 'areia' || t === 'ardosia'; if(R.classList.contains('tema-claro') !== c) R.classList.toggle('tema-claro', c); };
  new MutationObserver(claroSync).observe(R, { attributes:true, attributeFilter:['data-theme', 'class'] }); claroSync();
  const esc0 = window.mt354EscolherTema;
  window.mt354EscolherTema = function(k){ const f = k === 'foco'; ls('mt_foco', f ? '1' : null); R.toggleAttribute('data-foco', f); chave = ''; const r = esc0.call(this, f ? 'zepp' : k); marca(document); window.mt3615Cena.atualiza(); if(window.mt70AtualizarMov && document.getElementById('mt26-mov')) window.mt70AtualizarMov(); return r; };
  function marca(raiz){ const f = R.hasAttribute('data-foco'); raiz.querySelectorAll('.mt354-temas').forEach(g => { let b = g.querySelector('[data-k="foco"]');
      if(!b){ b = document.createElement('button'); b.type = 'button'; b.className = 'mt354-tema'; b.dataset.k = 'foco'; b.setAttribute('onclick', "mt354EscolherTema('foco')"); b.innerHTML = '<span class="mt354-tema-prev"><i style="background:#f3a22c"></i><i style="background:#0c0c0c"></i><i style="background:#7fb6d6"></i></span><b>Foco</b><small>Fundo preto, paisagem estática e cartas sem animação</small>'; g.append(b); }
      const uso = (x, on) => { x.setAttribute('aria-label','Tema ' + x.querySelector('b').textContent + (x.querySelector('.mt354-tema-prem') ? ' (Premium)' : '') + (on ? ' (em uso)' : '')); x.classList.toggle('on', on); x.setAttribute('aria-pressed', on); const s = x.querySelector('.mt354-tema-uso'); if(on && !s) x.insertAdjacentHTML('beforeend', '<span class="mt354-tema-uso">Em uso</span>'); else if(!on && s) s.remove(); };
      if(f) g.querySelectorAll('.mt354-tema').forEach(x => uso(x, x === b)); else uso(b, false); }); }
  ['mtTemaCarrossel', 'mt354GradeTemas'].forEach(f => { const a = window[f]; if(typeof a !== 'function') return; window[f] = function(h){ const r = a.apply(this, arguments); try{ if(h) marca(h); }catch(e){} return r; }; }); try{ mtTemaCarrossel = window.mtTemaCarrossel; }catch(e){}
  try{
    mtGancho('openAparencia', { depois(){ marca(document); setTimeout(() => marca(document), 80); } });
    mtGancho('renderHome', { depois(){ const g = $id('home-goal'), h = document.querySelector('.vl-festa'); if(h) h.remove(); if(!g) return; const agora=new Date(); if(window.mtViradaTick && ((agora.getMonth()===11 && agora.getDate()===31)||(agora.getMonth()===0 && agora.getDate()===1))){window.mtViradaTick();return} const dt = _cenaData(), x = dt === 'natal' ? 'Feliz Natal!' : dt === 'anonovo' ? 'Feliz ' + (typeof anoDaVirada === 'function' ? anoDaVirada() : '') + '!' : festaMovel(); if(x) g.insertAdjacentHTML('afterbegin', `<b class="vl-festa">${x}</b>`); } });
    mtGancho('renderProfile', { depois(){ if(R.hasAttribute('data-foco')){ const v = $id('theme-row-val'); if(v) v.textContent = 'Foco ›'; } } });
  }catch(e){}

  const s = document.createElement('style'); s.id = 'rc3630-cena'; const V = 'html[data-theme]'; s.textContent = `
${V} #mt-cena{height:var(--vh,460px)!important;opacity:1!important;transition:background .3s}
#mt-cena .vl{inset:0 0 2px;overflow:hidden}#mt-cena .vl-q{position:absolute;left:0;top:0;width:100%;height:100%;transform:translate3d(var(--vx,0),var(--vy,0),0)}
#mt-cena .vl-q i,#mt-cena .vl-g,#mt-cena .vl-ag{position:absolute;display:block}#mt-cena .vl-g{left:0;top:0;width:0;height:0}
#mt-cena .vl-img{background-size:100% 100%;background-repeat:no-repeat}
#mt-cena .vl-nu{transform:translate3d(var(--s),0,0)}
#mt-cena .vl-ag{overflow:hidden;clip-path:polygon(26% 0,74% 0,80% 45%,94% 100%,6% 100%,20% 45%);-webkit-mask:linear-gradient(180deg,transparent,#000 8% 86%,transparent);mask:linear-gradient(180deg,transparent,#000 8% 86%,transparent)}#mt-cena .vl-ag i{left:0;top:-100%;width:100%;height:200%;background-size:100% 50%}
#mt-cena .vl-br{border-radius:50%;background:radial-gradient(closest-side,rgba(var(--b,255,255,255),.95),rgba(var(--b,255,255,255),0));opacity:.35}
#mt-cena .vl-bruma{background-size:50% 100%}
#mt-cena .vl-br2{border-radius:50%;background:radial-gradient(#ffb44a88,#ff8a1c00 66%)}
#mt-cena .vl-fogo,#mt-cena .vl-pet,#mt-cena .vl-brasa,#mt-cena .vl-raio{opacity:0}#mt-cena.vl-parado .vl-fogo{opacity:.85}
#mt-cena .vl-vaga b{display:block;width:100%;height:100%;border-radius:50%;background:radial-gradient(closest-side,#ffffbf 0 5%,#e6f47f 10%,rgba(200,234,94,.44) 23%,rgba(191,210,77,.11) 45%,rgba(185,204,58,0));opacity:.34}
#mt-cena:not(.anda) .vl-vaga:nth-of-type(3n){display:none}
#mt-cena .vl-fl{border-radius:70% 8% 70% 12%;opacity:0}
#mt-cena .vl-ave em,#mt-cena .vl-ave b,#mt-cena .vl-ave u{display:block;position:absolute;left:0;top:0;text-decoration:none}#mt-cena .vl-ave em{width:100%;height:100%;overflow:hidden}#mt-cena .vl-ave .vl-esp{transform:scaleX(-1)}#mt-cena .vl-ave b{width:100%;height:500%}#mt-cena .vl-ave u{width:800%;height:100%;background-size:100% 100%}
#mt-cena .vl-ave{transform:var(--p)}#mt-cena:not(.anda) .vl-ave b{transform:translateY(-80%)}#mt-cena:not(.anda) .vl-ave u{transform:translateX(-25%)}
#mt-cena .vl-letra text{font:750 42px Archivo,sans-serif;font-stretch:96%}
#mt-cena .vl-pet{border-radius:60% 10% 60% 20%;background:#ffc21a}#mt-cena .vl-brasa{border-radius:50%;background:#ffb04a}
#mt-cena .vl-cai{left:0;top:calc(var(--vy)*-1);width:100%;height:calc(100% + var(--h));transform:translate3d(0,calc(var(--h)*-.5),0)}
#mt-cena .vl-gota{top:calc(var(--vy)*-1);width:2px;height:8px;border-radius:2px;background:linear-gradient(transparent,#e8f2f865)}
#mt-cena .vl-a11{background-size:100% 100%;background-repeat:no-repeat;pointer-events:none}
#mt-cena .vl-fumaca11{opacity:0}
@keyframes vl-banco11{to{transform:translate3d(-12%,0,0)}}
@keyframes vl-nevoa11{to{transform:translate3d(-3%,1%,0)}}
@keyframes vl-fumaca11{0%{opacity:0}42%{opacity:.88}100%{opacity:0;transform:translate3d(11%,-26%,0)}}
@keyframes vl-brilho11{from{opacity:.79}to{opacity:1}}
@keyframes vl-agua11{from{opacity:.5}to{opacity:1;transform:translateY(1px)}}
@media(prefers-reduced-motion:no-preference){
#mt-cena.anda .vl-banco11{animation:vl-banco11 29s ease-in-out -14s alternate infinite}
#mt-cena.anda .vl-nevoa11{animation:vl-nevoa11 16s ease-in-out alternate infinite}
#mt-cena.anda .vl-fumaca11{animation:vl-fumaca11 4s linear infinite}
#mt-cena.anda .vl-brilho11{animation:vl-brilho11 3s ease-in-out alternate infinite}
#mt-cena.anda .vl-agua11{animation:vl-agua11 1.8s ease-in-out alternate infinite}
}

#mt-cena .vl-pingo{border-radius:50%;border:1px solid rgba(232,242,248,.75);box-sizing:border-box;opacity:0}#mt-cena:not(.anda) .vl-pingo{opacity:.35;transform:scale(.7)}
#mt-cena .vl-arco{border-radius:50%;opacity:.17;background:radial-gradient(closest-side,transparent 88%,rgba(150,120,220,.8) 89.4%,rgba(90,150,235,.9) 91%,rgba(110,205,150,.9) 92.8%,rgba(250,225,120,.9) 94.6%,rgba(245,165,90,.9) 96%,rgba(235,110,100,.8) 97.4%,transparent 99%);-webkit-mask:linear-gradient(115deg,#000 20%,transparent 62%);mask:linear-gradient(115deg,#000 20%,transparent 62%)}
#mt-cena .vl-guia{border-radius:50%;background:radial-gradient(closest-side,#fffdf4 0 13%,rgba(255,248,224,.5) 22%,rgba(226,234,255,.16) 48%,transparent)}
#mt-cena .vl-raios{opacity:.55;background:repeating-conic-gradient(from 96deg at 12% -6%,rgba(255,236,190,0) 0deg,rgba(255,236,190,.34) 3deg,rgba(255,236,190,.05) 6deg,rgba(255,236,190,.22) 10deg,rgba(255,236,190,0) 15deg);-webkit-mask:radial-gradient(farthest-side at 30% 26%,#000,transparent 92%);mask:radial-gradient(farthest-side at 30% 26%,#000,transparent 92%)}
#mt-cena .vl-coq{transform-origin:85% 18.8%}#mt-cena.anda .vl-coq{animation:vl-coq 11s ease-in-out infinite;will-change:transform}
#mt-cena.anda .vl-lam{animation:vl-lam 7s ease-in-out infinite;will-change:transform}
@keyframes vl-coq{0%,100%{transform:rotate(-.55deg)}22%{transform:rotate(.7deg) skewX(.5deg)}41%{transform:rotate(.1deg)}63%{transform:rotate(1deg) skewX(.9deg)}82%{transform:rotate(-.2deg)}}
@keyframes vl-lam{0%,100%{transform:rotate(-1.5deg)}50%{transform:rotate(1.5deg)}}
#mt-cena .vl-piso{mix-blend-mode:soft-light;overflow:hidden}#mt-cena .vl-piso i{background:repeating-linear-gradient(90deg,rgba(255,240,196,0) 0 5%,rgba(255,240,196,.95) 8% 12%,rgba(255,240,196,0) 15% 17%);-webkit-mask:linear-gradient(90deg,transparent,#000 18% 80%,transparent);mask:linear-gradient(90deg,transparent,#000 18% 80%,transparent)}
#mt-cena .vl-sol{position:absolute}#mt-cena .vl-sol i{position:absolute;inset:0;border-radius:50%;width:auto;height:auto}
#mt-cena .vl-sd{background:radial-gradient(closest-side,#fffef6 0 9%,rgba(255,250,222,.96) 11%,rgba(255,240,186,.62) 16%,rgba(255,232,160,.3) 27%,rgba(255,228,150,.1) 46%,transparent 70%)}
#mt-cena .vl-sh{background:radial-gradient(closest-side,rgba(255,244,206,.62),rgba(255,238,188,.26) 42%,transparent)}
#mt-cena .vl-sr{opacity:.55;background:repeating-conic-gradient(from 4deg,rgba(255,246,212,0) 0deg,rgba(255,246,212,.5) 5deg,rgba(255,246,212,0) 11deg,rgba(255,246,212,.28) 17deg,rgba(255,246,212,0) 24deg,rgba(255,246,212,0) 36deg);-webkit-mask:radial-gradient(closest-side,transparent 12%,#000 20%,transparent 88%);mask:radial-gradient(closest-side,transparent 12%,#000 20%,transparent 88%)}
#mt-cena .vl-sol-n .vl-sh{opacity:.8}#mt-cena .vl-sol-n .vl-sr{opacity:.34}
#mt-cena .vl-sol-tarde .vl-sd,#mt-cena .vl-sol-amanhecer .vl-sd{background:radial-gradient(closest-side,#fff6dc 0 10%,rgba(255,222,160,.94) 12%,rgba(255,190,116,.5) 19%,rgba(255,170,96,.24) 34%,transparent 74%)}
#mt-cena .vl-sol-tarde .vl-sh,#mt-cena .vl-sol-amanhecer .vl-sh{background:radial-gradient(closest-side,rgba(255,204,136,.56),rgba(255,180,110,.22) 45%,transparent)}#mt-cena .vl-sol-tarde .vl-sr,#mt-cena .vl-sol-amanhecer .vl-sr{opacity:.22}
#mt-cena .vl-luz{background:linear-gradient(200deg,rgba(240,250,120,.14),rgba(240,250,120,.057) 45%,transparent 78%);-webkit-mask:linear-gradient(180deg,transparent,#000 34%);mask:linear-gradient(180deg,transparent,#000 34%)}#mt-cena .vl-luz-n{opacity:.7}
#mt-cena .vl-claridade{background:radial-gradient(closest-side,rgba(255,250,236,.55),rgba(255,248,232,.2) 50%,transparent)}
@keyframes vl-gira{to{transform:rotate(36deg)}}@keyframes vl-resp{from{transform:scale(.94);opacity:.72}to{transform:scale(1.05);opacity:1}}@keyframes vl-passa{0%,30%,100%{opacity:1}48%,62%{opacity:.35}}
#mt-cena.anda .vl-sh{animation:vl-resp 7s ease-in-out infinite alternate;will-change:transform,opacity}#mt-cena.anda .vl-luz-n:not(.vl-fixo){animation:vl-passa 34s ease-in-out infinite;will-change:opacity}
#mt-cena .vl-lua{background:radial-gradient(closest-side,rgba(214,224,244,var(--h)) 34%,rgba(200,214,240,calc(var(--h)*.3)) 58%,transparent)}
#mt-cena .vl-pv{opacity:0;transform:none}
#mt-cena .vl-num{position:absolute;width:300px;height:96px;transform-origin:0 0}#mt-cena .vl-num text{font:900 98px Archivo,sans-serif;font-stretch:118%}
#mt-cena .vl-raio{left:16%;top:0;width:84%;height:70%;background:radial-gradient(closest-side,#dcecff,transparent)}
#mt-cena .vl-tx{inset:0;background:linear-gradient(180deg,rgba(8,20,34,.42),rgba(8,20,34,.16) 45%,transparent 62%)}
html.vl-claro #mt-cena .vl-tx{background:linear-gradient(180deg,rgba(255,255,255,.34),rgba(255,255,255,.2) 42%,transparent 60%)}
#mt-cena .vl-fim{left:0;right:0;bottom:-1px;height:96px;background:linear-gradient(180deg,transparent,var(--bg) 78%)}
${V}[data-foco] #mt-cena .vl{filter:grayscale(.88) brightness(.7)}
/* outras telas: só uma faixa do vale no topo, parada */
${V} #mt-cena[data-modo="calma"] .vl-q>:is(.vl-a11,.vl-a1,.vl-a2,.vl-coq,.vl-lam,.vl-piso,.vl-frente,.vl-rede,.vl-ch,.vl-ca,.vl-cone,.vl-lp,.vl-arg,.vl-cp,.vl-ave,.vl-num,.vl-fl,.vl-so,.vl-es,.vl-cd,.vl-g,.vl-ag,.vl-img,.vl-pet,.vl-vaga,.vl-br2,.vl-cai,.vl-gota,.vl-raio,.vl-bruma,.vl-brasa,.vl-letra,.vl-pingo,.vl-cortina,.vl-arco,.vl-guia,.vl-raios){display:none}
${V} #mt-cena[data-modo="calma"] .vl-tx{background:color-mix(in srgb,var(--bg) 46%,transparent)!important}
${V} #mt-cena[data-modo="calma"] .vl-fim{height:100%;background:linear-gradient(180deg,color-mix(in srgb,var(--bg) 20%,transparent),var(--bg) 88%)}
@keyframes vl-nu{from{transform:translate3d(0,0,0)}to{transform:translate3d(var(--v),0,0)}}
@keyframes vl-a1{0%,100%{transform:rotate(-.22deg)}38%{transform:rotate(.3deg)}66%{transform:rotate(.05deg)}}
@keyframes vl-a2{0%,100%{transform:rotate(-.75deg)}30%{transform:rotate(.55deg)}48%{transform:rotate(.25deg)}70%{transform:rotate(.95deg)}}
@keyframes vl-cp{0%,100%{transform:skewX(2deg)}30%{transform:skewX(-2.4deg)}48%{transform:skewX(-1deg)}70%{transform:skewX(-4deg)}}
@keyframes vl-cone{from{opacity:.72}to{opacity:1}}
@keyframes vl-arg{from{transform:rotate(-1.9deg)}to{transform:rotate(2.2deg)}}
@keyframes vl-chx{to{transform:translate3d(-100%,0,0)}}@keyframes vl-chy{to{transform:translate3d(0,-100%,0)}}
@keyframes vl-ca{0%,100%{opacity:.8}14%{opacity:.92}29%{opacity:.76}46%{opacity:1}63%{opacity:.82}80%{opacity:.95}}
@keyframes vl-lp{0%,100%{opacity:.68}40%{opacity:.8}70%{opacity:.72}}
@keyframes vl-ax{to{transform:translate3d(-100%,0,0)}}@keyframes vl-ay{to{transform:translate3d(0,-100%,0)}}
@keyframes vl-fl{0%{opacity:0;transform:translate3d(0,0,0) rotate(0)}6%{opacity:.95}28%{transform:translate3d(calc(var(--l)*.55),calc(var(--q)*.24),0) rotate(70deg)}52%{transform:translate3d(calc(var(--l)*.2),calc(var(--q)*.52),0) rotate(-30deg)}76%{transform:translate3d(calc(var(--l)*.95),calc(var(--q)*.8),0) rotate(60deg)}90%{opacity:.95}100%{opacity:0;transform:translate3d(var(--l),var(--q),0) rotate(10deg)}}
@keyframes vl-so{to{transform:translate3d(var(--v),0,0)}}
@keyframes vl-es{from{opacity:.4;transform:scale(.7)}to{opacity:1;transform:scale(1.1)}}
@keyframes vl-cd{0%,98.9%{opacity:0;transform:translate3d(0,0,0) rotate(-24deg)}99.2%{opacity:.8}99.7%,100%{opacity:0;transform:translate3d(var(--v),var(--w),0) rotate(-24deg)}}
@keyframes vl-ag{to{transform:translate3d(0,50%,0)}}
@keyframes vl-br{from{opacity:0;transform:scaleX(.45)}to{opacity:.95;transform:scaleX(1.1)}}
@keyframes vl-lado{to{transform:translate3d(-50%,0,0)}}
@keyframes vl-pul{from{opacity:.62}to{opacity:1}}
@keyframes vl-fogo{0%{opacity:0;transform:scale(.08)}3%{opacity:1}9%{transform:scale(.72)}18%{opacity:1;transform:scale(.94)}34%,100%{opacity:0;transform:scale(1.03) translateY(4%)}}
@keyframes vl-lz{0%{opacity:1}50%,100%{opacity:.12}}
@keyframes vl-pk0{0%,5%,21%,54%,69%,100%{opacity:0}12%{opacity:.96}59%{opacity:.56}}@keyframes vl-pk1{0%,27%,43%,62%,84%,100%{opacity:0}33%{opacity:.72}70%{opacity:.9}}@keyframes vl-pk2{0%,12%,32%,39%,51%,100%{opacity:0}20%{opacity:.91}43%{opacity:.52}}
@keyframes vl-pet{0%{opacity:0;transform:translate(0,0) rotate(0)}8%{opacity:1}50%{transform:translate(900%,1600%) rotate(200deg)}88%{opacity:1}100%{opacity:0;transform:translate(1300%,3600%) rotate(520deg)}}
@keyframes vl-brasa{0%{opacity:0;transform:translateY(0)}20%{opacity:.9}100%{opacity:0;transform:translate(var(--x,20px),-92px) scale(.4)}}
@keyframes vl-cai{from{transform:translate3d(0,calc(var(--h)*-1),0)}to{transform:translate3d(0,0,0)}}
@keyframes vl-raio{0%,93%,100%{opacity:0}95%{opacity:.48}97%{opacity:.12}}
@keyframes vl-gota{from{transform:translate3d(0,-40px,0)}to{transform:translate3d(-26px,calc(var(--vh,460px) + 24px),0)}}
@keyframes vl-pingo{0%{opacity:0;transform:scale(.1)}12%{opacity:.7}60%,100%{opacity:0;transform:scale(1)}}@keyframes vl-raios{0%,100%{opacity:.12}50%{opacity:.6}}
#mt-cena.anda .vl-nu{animation:vl-nu var(--d) linear infinite;will-change:transform}
#mt-cena.anda .vl-a1{animation:vl-a1 19s ease-in-out infinite;will-change:transform}#mt-cena.anda .vl-a2{animation:vl-a2 19s ease-in-out infinite;will-change:transform}
#mt-cena .vl-cp{background-size:100% 100%;transform-origin:50% 100%}#mt-cena.anda .vl-cp{animation:vl-cp 19s ease-in-out infinite;will-change:transform}
#mt-cena.anda .vl-arg{animation:vl-arg 3.6s ease-in-out infinite alternate;will-change:transform}
#mt-cena .vl-rede{position:absolute;display:block}
#mt-cena .vl-ch{overflow:hidden}#mt-cena .vl-ch b,#mt-cena .vl-ch u{display:block;position:absolute;left:0;top:0;text-decoration:none}#mt-cena .vl-ch b{width:100%;height:600%}#mt-cena .vl-ch u{width:800%;height:100%;background-size:100% 100%}#mt-cena:not(.anda) .vl-ch b{transform:translateY(-16.667%)}#mt-cena:not(.anda) .vl-ch u{transform:translateX(-37.5%)}
#mt-cena.anda .vl-ch b{animation:vl-chy 2.4s steps(6) var(--at) infinite;will-change:transform}#mt-cena.anda .vl-ch u{animation:vl-chx .4s steps(8) var(--at) infinite;will-change:transform}
#mt-cena .vl-ca{background:radial-gradient(closest-side,rgba(255,170,70,.5),rgba(255,152,50,.29) 22%,rgba(255,140,36,.13) 46%,rgba(255,130,28,.045) 70%,rgba(255,120,20,0));opacity:.85}#mt-cena.anda .vl-ca{animation:vl-ca 3.1s ease-in-out infinite;will-change:opacity}
#mt-cena .vl-lp{background:radial-gradient(22% 27% at 50% 34%,rgba(255,240,206,calc(.9*var(--f))),rgba(255,214,140,calc(.34*var(--f))) 45%,transparent),radial-gradient(48% 14% at 50% 84%,rgba(255,214,140,calc(.42*var(--f))),transparent);opacity:.42}#mt-cena.anda .vl-lp{animation:vl-lp 5.6s ease-out infinite;will-change:transform,opacity}
#mt-cena .vl-cone{background:radial-gradient(34% 20% at 50% 90%,rgba(255,224,160,calc(var(--f)*1.1)),transparent),linear-gradient(180deg,rgba(255,226,166,var(--f)),rgba(255,214,140,0) 88%);clip-path:polygon(46% 0,54% 0,100% 100%,0 100%);transform-origin:50% 0}#mt-cena.anda .vl-cone{animation:vl-cone 5.2s ease-in-out infinite alternate;will-change:opacity}
#mt-cena.anda .vl-ave{animation:var(--n) var(--d) linear var(--e) infinite;will-change:transform}#mt-cena.anda .vl-ave b{animation:vl-ay var(--t) steps(5) var(--at) infinite;will-change:transform}#mt-cena.anda .vl-ave u{animation:vl-ax calc(var(--t)/5) steps(8) var(--at) infinite;will-change:transform}
#mt-cena.anda .vl-fl{animation:vl-fl 12s ease-in-out infinite;will-change:transform,opacity}
#mt-cena .vl-so{background:radial-gradient(closest-side,rgba(18,44,40,.34),rgba(18,44,40,.2) 55%,transparent)}#mt-cena.anda .vl-so{animation:vl-so 38s linear -12s infinite;will-change:transform}
#mt-cena .vl-es{background:radial-gradient(closest-side,#fff 12%,rgba(200,222,255,.55) 26%,rgba(190,215,255,0) 70%)}#mt-cena.anda .vl-es{animation:vl-es var(--d) ease-in-out infinite alternate;will-change:transform,opacity}
#mt-cena .vl-cd{background:linear-gradient(90deg,#fff,rgba(190,215,255,0));border-radius:9px;opacity:0}#mt-cena.anda .vl-cd{animation:vl-cd 170s linear -60s infinite}
#mt-cena.anda .vl-ag i{animation:vl-ag 3.4s linear infinite;will-change:transform}
#mt-cena.anda .vl-br{animation:vl-br var(--d) ease-in-out infinite alternate;will-change:transform,opacity}
#mt-cena.anda .vl-bruma{animation:vl-lado 90s linear infinite;will-change:transform}
#mt-cena.anda .vl-pul{animation:vl-pul 1.6s ease-in-out infinite alternate;will-change:opacity}
#mt-cena.anda .vl-fogo{animation:vl-fogo 6.4s linear infinite;will-change:transform,opacity}
#mt-cena.anda .vl-lzA,#mt-cena.anda .vl-lzB{animation:vl-lz 1.5s step-end infinite}#mt-cena.anda .vl-lzB{animation-delay:-.75s}
#mt-cena.anda .vl-vaga{animation:var(--n) var(--d) ease-in-out var(--e) infinite;will-change:transform}#mt-cena.anda .vl-vaga b{opacity:0;animation:var(--k) var(--t) linear var(--at) infinite;will-change:opacity}
#mt-cena.anda .vl-pet{animation:vl-pet 9.3s linear infinite;will-change:transform,opacity}#mt-cena.anda .vl-brasa{animation:vl-brasa 4.4s linear infinite}
#mt-cena.anda .vl-cai{animation:vl-cai var(--d) linear infinite;will-change:transform}#mt-cena.anda .vl-gota{animation:vl-gota var(--d) linear infinite;will-change:transform}
#mt-cena.anda .vl-raio{animation:vl-raio 17s linear infinite}
#mt-cena.anda .vl-pingo{animation:vl-pingo var(--d) ease-out infinite;will-change:transform,opacity}#mt-cena.anda .vl-raios{animation:vl-raios 34s ease-in-out infinite;will-change:opacity}

#mt-cena.anda .vl-pp{animation:vl-pp 600s linear infinite}#mt-cena.anda .vl-pv{animation:vl-pv 600s linear infinite;will-change:transform,opacity}
#mt-cena.leve .vl-bruma,#mt-cena.leve .vl-lzA,#mt-cena.leve .vl-lzB,#mt-cena .vl-fixo,#mt-cena .vl-fixo *{animation:none!important;will-change:auto!important}
/* o topo do Início sobre a paisagem */
${V}.com-cena #scr-home .greet{min-height:var(--vg,330px)!important}
${V}.com-cena #scr-home .greet h1{font-stretch:78%;text-shadow:0 1px 12px rgba(4,14,26,.6)}
${V}.com-cena.vl-claro #scr-home :is(.greet h1,.greet-sub,.greet-sub *,#home-brand-row .brand-name,#home-brand-row .brand-logo,#home-brand-row .brand-tag){color:#0c2630!important;text-shadow:0 0 12px rgba(255,255,255,.65)!important}
${V}.com-cena #scr-home #home-quick.si-card{border-radius:22px!important}
${V} .vl-festa{display:block;font-size:19px;font-weight:800;font-stretch:82%;color:#ffd28c!important}#mt30-mov{margin-top:14px}#mt30-mov b{font-size:14px;display:block}
${V} .avatar:not(:has(img)){background:#f3a22c;color:#1d1303}
`; document.head.appendChild(s);
  window.mt3615Cena.atualiza();
})();
