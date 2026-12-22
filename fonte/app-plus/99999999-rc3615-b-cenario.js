// =====================================================================
// RC 36.15 (parte B) — CENÁRIO VIVO do MetaTreino.
// Substitui os desenhos de linha (#app-deco), que podiam aparecer atrás de textos e botões.
// É uma camada única (#mt-cena), sempre ATRÁS das telas e sem toque:
//   céu → astros/estrelas/fogos → nuvens → montanha + trilha da semana → névoa → matas → chuva/neve/pétalas → fundo do tema.
// O que decide a cena, nesta ordem:
//   1. tema (Noite, Cume, Dia, Natal, Ano Novo);
//   2. horário (amanhecer, dia, tarde, noite), com _cenaHora();
//   3. TEMPO REAL, com _cenaClima() (o mesmo dado da linha de clima; sem dado, nada é inventado);
//   4. datas (prova, véspera, aniversário) e épocas (festa junina em junho e julho, ipês em setembro).
// Trilha: um ponto por treino previsto na semana (mtSemanaIntegrada); os feitos ficam acesos.
// Bateria: até 30 quadros por segundo, parado com o app em segundo plano, janela aberta, fora do Início
// ou com a cena fora da tela. "Reduzir movimento" = a mesma cena, imóvel. Some com "Fundo decorativo" desligado.
// =====================================================================
(function(){
  if(typeof window === 'undefined' || typeof document === 'undefined' || !document.body) return;
  const $id = i => document.getElementById(i);
  const MUNDO = { zepp:'noite', ardosia:'cume', areia:'dia', natal:'natal', anonovo:'anonovo' };
  const MONTE = { noite:'noite', cume:'cume', dia:'dia', natal:'neve', anonovo:'noite' };
  const TELAS_CALMAS = { 'scr-sessions':[0, 1.1], 'scr-challenges':[-70, 1.35], 'scr-perf':[40, 1.2], 'scr-history':[-30, 1.5], 'scr-plan':[20, 1.35], 'scr-library':[-60, 1.15], 'scr-auth':[0, 1.05] };
  const TR = [[80,198],[146,192],[112,170],[186,160],[204,132],[238,112],[222,78],[229,33]].map(p => [p[0]*1.128, p[1]*1.128]);
  const COMP = TR.slice(1).map((p, i) => Math.hypot(p[0]-TR[i][0], p[1]-TR[i][1]));
  const TOTAL = COMP.reduce((a, b) => a + b, 0);

  // ---------- decisões (testadas em Node) ----------
  function epoca(d){ d = d || new Date(); const m = d.getMonth() + 1, dia = d.getDate();
    if(m === 6 || m === 7) return 'junina';
    if(m === 9 || (m === 10 && dia <= 10)) return 'ipe';
    return null; }
  function decide(o){
    const mundo = MUNDO[o.tema] || 'noite', c = o.clima || null, noite = o.hora === 'noite';
    const agua = c === 'chuva' || c === 'tempestade' || c === 'garoa';
    const fechado = agua || c === 'nublado' || c === 'nevoa' || c === 'neve';
    const temporada = mundo === 'natal' || mundo === 'anonovo';
    const ep = temporada ? mundo : (o.epoca || null);
    const ceuEscuro = mundo !== 'dia' || noite;
    const r = { mundo, hora:o.hora, clima:c, epoca:ep, data:o.data || null,
      estrelas: ceuEscuro && !fechado && !(mundo === 'cume' && !noite),
      aurora: mundo === 'noite' && !fechado,
      sol: (mundo === 'dia' || mundo === 'cume') && !noite && !agua && c !== 'nevoa',
      lua: (mundo === 'dia' || mundo === 'cume') && noite && !agua,
      nuvens: c === 'nublado' || agua ? 2 : c === 'neve' ? 2 : c === 'limpo' ? (mundo === 'dia' ? 1 : 0) : (mundo === 'dia' ? 1 : 0),
      nevoa: c === 'nevoa',
      chuva: c === 'tempestade' ? 3 : c === 'chuva' ? 2 : c === 'garoa' ? 1 : 0,
      raio: c === 'tempestade',
      neve: c === 'neve' || (mundo === 'natal' && !agua),          // Natal com chuva de verdade: chove, não neva
      fogos: (mundo === 'anonovo' || (o.data === 'anonovo' && ceuEscuro)) && !agua   /* 31/12 e 1º/1: em todos os temas */,
      luzes: mundo === 'natal' || (o.data === 'natal' && ceuEscuro)   /* 24 e 25/12: em todos os temas */,
      varal: ep === 'junina', brasas: ep === 'junina' && !agua,
      petalas: ep === 'ipe' && !agua,
      confete: o.data === 'aniversario',
      quadriculada: o.data === 'prova' || o.data === 'vespera' };
    r.k = [r.mundo, r.hora, r.clima, r.epoca, r.data].join('-');
    return r;
  }
  window.MT3615C = { decide, epoca };

  // ---------- estrutura ----------
  const cena = document.createElement('div'); cena.id = 'mt-cena'; cena.setAttribute('aria-hidden', 'true'); cena.hidden = true;
  cena.innerHTML = '<div class="c-ceu"></div><div class="c-astro"></div><div class="c-aurora"><i></i><i></i><i></i></div><canvas class="c-atras"></canvas>'
    + '<div class="c-nuvens n2"></div><div class="c-nuvens n1"></div><div class="c-cinza"></div>'
    + '<div class="c-palco"><img class="c-monte" alt="" decoding="async"><div class="c-ano"></div><div class="c-trilha"></div><canvas class="c-pano"></canvas></div>'
    + '<div class="c-nevoa"></div><div class="c-mata longe"></div><div class="c-brilho"></div><div class="c-mata perto"></div><canvas class="c-frente"></canvas><div class="c-texto"></div><div class="c-fim"></div>';
  const deco = $id('app-deco');
  if(deco && deco.parentNode) deco.parentNode.insertBefore(cena, deco); else document.body.prepend(cena);
  const q = c => cena.querySelector(c);
  const cvA = q('.c-atras'), cvF = q('.c-frente'), monte = q('.c-monte');
  const css = document.createElement('style'); css.id = 'rc3615-cena';
  css.textContent = `
#mt-cena{position:absolute;top:0;left:0;right:0;height:var(--ch,430px);overflow:hidden;z-index:0;pointer-events:none;contain:strict}
#mt-cena[hidden]{display:none}
#mt-cena>*,#mt-cena .c-palco>*{position:absolute}
#mt-cena .c-ceu,#mt-cena .c-cinza,#mt-cena .c-texto{inset:0}
#mt-cena canvas{left:0;top:0;width:100%;height:100%}
#mt-cena .c-palco{left:var(--px,0);top:var(--py,62px);width:440px;height:357px;transform-origin:0 0;transform:scale(var(--e,1))}
#mt-cena .c-monte{inset:0;width:440px;height:357px;max-width:none}
#mt-cena .c-trilha svg{display:block;overflow:visible}
#mt-cena .c-palco .c-pano{left:249px;top:-22px;width:76px;height:66px}
#mt-cena .c-ano{left:0;width:400px;top:148px;text-align:center;font:800 104px/1 Archivo,system-ui,sans-serif;font-stretch:112%;letter-spacing:-4px;color:#ffdc96;text-shadow:0 0 32px rgba(255,190,90,.6);display:none}
#mt-cena[data-epoca="anonovo"][data-modo="home"] .c-ano{display:block}
#mt-cena .c-astro{display:none;border-radius:50%}
#mt-cena .c-aurora{display:none;inset:0 0 auto;height:260px}
#mt-cena .c-aurora i{position:absolute;opacity:.62;filter:blur(9px);-webkit-mask-image:radial-gradient(60% 55% at 50% 62%,#000 0,transparent 100%);mask-image:radial-gradient(60% 55% at 50% 62%,#000 0,transparent 100%);transform:skewY(-10deg)}
#mt-cena .c-aurora i:nth-child(1){left:-15%;top:10px;width:85%;height:230px;background:repeating-linear-gradient(94deg,transparent 0 9px,#2ff0a855 15px,#2ff0a8aa 22px,#2ff0a833 31px,transparent 40px)}
#mt-cena .c-aurora i:nth-child(2){left:31%;top:-10px;width:87%;height:210px;background:repeating-linear-gradient(94deg,transparent 0 11px,#38c8ff44 17px,#38c8ff99 25px,#38c8ff2b 34px,transparent 44px)}
#mt-cena .c-aurora i:nth-child(3){left:5%;top:46px;width:77%;height:190px;background:repeating-linear-gradient(94deg,transparent 0 8px,#8df5c944 14px,#8df5c977 20px,transparent 34px)}
#mt-cena .c-nuvens{left:0;width:calc(100% + 1000px);height:257px;background:url('./cena/nuvens.webp') repeat-x 0 0/1000px 257px;opacity:0;transition:opacity .8s}
#mt-cena .c-nuvens.n1{top:52px}
#mt-cena .c-nuvens.n2{top:-46px;background-size:760px 195px;width:calc(100% + 760px)}
#mt-cena .c-cinza{opacity:0;transition:opacity .8s;background:linear-gradient(180deg,#4e6172,#8496a4)}
#mt-cena .c-nevoa{left:-30%;right:-30%;top:calc(var(--py,62px) + 222px*var(--e,1));height:92px;opacity:.36;background:radial-gradient(50% 50% at 30% 50%,var(--nv,#8ff5dc),transparent),radial-gradient(44% 50% at 74% 56%,var(--nv,#8ff5dc),transparent);filter:blur(7px)}
#mt-cena .c-mata{left:-60px;right:-60px;background:var(--m);-webkit-mask:url('./cena/mata-longe.webp') repeat-x 0 0/560px 168px;mask:url('./cena/mata-longe.webp') repeat-x 0 0/560px 168px}
#mt-cena .c-mata.longe{bottom:0;height:168px;--m:linear-gradient(180deg,var(--m1,#16423f),var(--m1b,#0d2c2e))}
#mt-cena .c-mata.perto{bottom:-46px;height:192px;--m:var(--m2,#081a1e);-webkit-mask-image:url('./cena/mata-perto.webp');mask-image:url('./cena/mata-perto.webp');-webkit-mask-size:640px 192px;mask-size:640px 192px}
#mt-cena .c-brilho{display:none;left:-10%;right:-10%;bottom:20px;height:170px}
#mt-cena .c-texto{background:radial-gradient(120% 60% at 0 34%,var(--ct,rgba(4,18,26,.55)),transparent 62%)}
#mt-cena .c-fim{left:0;right:0;bottom:0;height:120px;background:linear-gradient(180deg,transparent,var(--bg) 92%)}
/* mundos */
#mt-cena[data-mundo="noite"] .c-ceu{background:linear-gradient(180deg,#04111c 0,#0a2f3c 50%,#1b6a66 100%)}
#mt-cena[data-mundo="cume"]{--nv:#ffcf9a;--m1:#3a3a40;--m1b:#22262f;--m2:#141a24;--ct:rgba(13,20,32,.62)}
#mt-cena[data-mundo="cume"] .c-ceu{background:linear-gradient(180deg,#14304a 0,#56646e 40%,#d48f56 74%,#ffc582 100%)}
#mt-cena[data-mundo="cume"][data-hora="noite"] .c-ceu{background:linear-gradient(180deg,#0a1422 0,#1d3148 52%,#7a5c4a 100%)}
#mt-cena[data-mundo="cume"][data-hora="noite"] .c-monte{filter:brightness(.68) saturate(.8)}
#mt-cena[data-mundo="cume"][data-hora="amanhecer"] .c-ceu{background:linear-gradient(180deg,#1d4460 0,#7f97a0 42%,#f0b988 78%,#ffdfae 100%)}
#mt-cena[data-mundo="dia"]{--nv:#ffffff;--m1:#4b8a6b;--m1b:#a9ccb8;--m2:#2c6a50;--ct:rgba(12,62,116,.66)}
#mt-cena[data-mundo="dia"] .c-ceu{background:linear-gradient(180deg,#2f8be0 0,#7cc0f2 52%,#e2f3fb 100%)}
#mt-cena[data-mundo="dia"][data-hora="amanhecer"] .c-ceu{background:linear-gradient(180deg,#3f93d8 0,#a8d0ea 50%,#ffe3bf 100%)}
#mt-cena[data-mundo="dia"][data-hora="tarde"] .c-ceu{background:linear-gradient(180deg,#2f78bd 0,#8fb9d6 48%,#ffcf98 100%)}
#mt-cena[data-mundo="dia"][data-hora="tarde"] .c-monte{filter:sepia(.28) saturate(1.2)}
#mt-cena[data-mundo="dia"][data-hora="noite"]{--m1:#2c5a62;--m1b:#8fb1ab;--m2:#1c4650;--nv:#b9d6ec;--ct:rgba(8,30,58,.55)}
#mt-cena[data-mundo="dia"][data-hora="noite"] .c-ceu{background:linear-gradient(180deg,#0f2d52 0,#2f618f 56%,#8db4cf 100%)}
#mt-cena[data-mundo="dia"][data-hora="noite"] .c-monte{filter:brightness(.62) saturate(.8) hue-rotate(8deg)}
#mt-cena[data-mundo="natal"]{--nv:#dfeaff;--m1:#4b6da2;--m1b:#1f3a68;--m2:#0a1a35;--ct:rgba(6,14,40,.55)}
#mt-cena[data-mundo="natal"] .c-ceu{background:linear-gradient(180deg,#081238 0,#1a3a78 55%,#5880bc 100%)}
#mt-cena[data-mundo="anonovo"]{--nv:#a9c4ff;--m1:#27356e;--m1b:#151c48;--m2:#0b0f2c;--ct:rgba(6,8,34,.55)}
#mt-cena[data-mundo="anonovo"] .c-ceu{background:linear-gradient(180deg,#070a28 0,#18235e 52%,#3d5a9a 100%)}
#mt-cena[data-mundo="anonovo"] .c-monte{filter:hue-rotate(28deg) saturate(.75)}
/* astros */
#mt-cena.sol .c-astro{display:block;right:-22px;top:-26px;width:132px;height:132px;background:radial-gradient(circle,#fffbe8 0 30%,#ffe596 44%,rgba(255,226,140,.34) 58%,transparent 72%)}
#mt-cena.sol[data-hora="tarde"] .c-astro,#mt-cena.sol[data-hora="amanhecer"] .c-astro,#mt-cena.sol[data-mundo="cume"] .c-astro{right:-6px;top:118px;width:170px;height:170px;background:radial-gradient(circle,#fff6dc 0 18%,#ffd98e 30%,rgba(255,190,110,.36) 48%,transparent 70%)}
#mt-cena.lua .c-astro{display:block;right:22px;top:82px;width:46px;height:46px;background:radial-gradient(circle at 36% 34%,#fdfdf6,#dfe6ee 62%,#b8c6d4);box-shadow:0 0 34px 10px rgba(220,234,250,.35)}
#mt-cena.aurora .c-aurora{display:block}
/* tempo */
#mt-cena.nv1 .c-nuvens.n1{opacity:.92}
#mt-cena.nv2 .c-nuvens{opacity:.95}
#mt-cena.nv2 .c-cinza{opacity:.42}
#mt-cena.agua .c-cinza{opacity:.62;background:linear-gradient(180deg,#2b3b4b,#5f7687)}
#mt-cena.agua .c-nuvens{filter:brightness(.52) saturate(.7)}
#mt-cena.agua .c-monte{filter:brightness(.74) saturate(.65)}
#mt-cena.escuro.nv2 .c-nuvens{filter:brightness(.42) saturate(.8)}
#mt-cena.escuro .c-cinza{background:linear-gradient(180deg,#16222e,#33485a)}
#mt-cena.nevoado .c-nevoa{opacity:.95;height:210px;top:120px}
#mt-cena.nevoado .c-cinza{opacity:.4}
#mt-cena.nevoado .c-monte{opacity:.62}
/* épocas */
#mt-cena[data-epoca="junina"] .c-brilho{display:block;background:radial-gradient(38% 62% at 24% 70%,rgba(255,150,50,.75),rgba(255,120,40,.26) 52%,transparent 76%)}
#mt-cena[data-epoca="natal"] .c-brilho{display:block;background:radial-gradient(44% 46% at 22% 78%,rgba(255,196,110,.52),transparent 74%),radial-gradient(36% 40% at 80% 82%,rgba(255,196,110,.36),transparent 74%)}
/* outras telas: só o topo, calmo, sem trilha nem partículas */
#mt-cena[data-modo="calma"]{--ch:216px;opacity:.62}
#mt-cena[data-modo="calma"] .c-mata,#mt-cena[data-modo="calma"] .c-brilho,#mt-cena[data-modo="calma"] .c-trilha,#mt-cena[data-modo="calma"] canvas,#mt-cena[data-modo="calma"] .c-astro,#mt-cena[data-modo="calma"] .c-texto,#mt-cena[data-modo="calma"] .c-nuvens{display:none}
#mt-cena[data-modo="calma"] .c-fim{top:0;height:auto;background:linear-gradient(180deg,color-mix(in srgb,var(--bg) 52%,transparent),var(--bg) 96%)}
html.tema-claro #mt-cena[data-modo="calma"]{opacity:.5}
/* movimento */
#mt-cena.anda .c-aurora i:nth-child(1){animation:cnAur 13s ease-in-out infinite alternate}
#mt-cena.anda .c-aurora i:nth-child(2){animation:cnAur 17s ease-in-out -6s infinite alternate}
#mt-cena.anda .c-aurora i:nth-child(3){animation:cnAur 21s ease-in-out -11s infinite alternate}
#mt-cena.anda .c-nuvens.n1{animation:cnNuv 150s linear infinite}
#mt-cena.anda .c-nuvens.n2{animation:cnNuv2 210s linear infinite}
#mt-cena.anda.agua .c-nuvens.n1{animation-duration:70s}
#mt-cena.anda .c-nevoa{animation:cnNev 19s ease-in-out infinite alternate}
#mt-cena.anda .c-mata.longe{animation:cnMata 26s ease-in-out infinite alternate}
#mt-cena.anda .c-mata.perto{animation:cnMata 16s ease-in-out infinite alternate}
#mt-cena.anda .c-onda{animation:cnOnda 2.6s ease-out infinite}
#mt-cena.anda[data-epoca="junina"] .c-brilho{animation:cnBril 3.4s ease-in-out infinite alternate}
#mt-cena.para *{animation-play-state:paused!important}
@keyframes cnAur{from{transform:translateX(-26px) skewY(-10deg) scaleY(.88)}50%{opacity:.9}to{transform:translateX(38px) skewY(-5deg) scaleY(1.16)}}
@keyframes cnNuv{to{transform:translateX(-1000px)}}
@keyframes cnNuv2{to{transform:translateX(-760px)}}
@keyframes cnNev{from{transform:translateX(-46px)}to{transform:translateX(60px)}}
@keyframes cnMata{from{transform:translateX(-12px)}to{transform:translateX(14px)}}
@keyframes cnOnda{0%{transform:scale(1);opacity:1}100%{transform:scale(2.6);opacity:0}}
@keyframes cnBril{to{opacity:.72}}
@media (prefers-reduced-motion:reduce){#mt-cena *{animation:none!important}}
/* o Início conversa com o cenário */
html.com-cena #scr-home .greet{min-height:var(--mt-greet,252px);align-items:flex-start;margin-bottom:0}
html.com-cena #scr-home .greet>div:not(.avatar){padding-right:0!important}
html.com-cena #scr-home .greet h1{color:#fff;font-size:29px;max-width:60%;text-shadow:0 1px 14px rgba(3,14,26,.55)}
html.com-cena #scr-home .greet-sub{color:#fff;max-width:57%;font-size:14.5px;text-shadow:0 1px 8px rgba(3,14,26,.8),0 0 2px rgba(3,14,26,.5)}
html.com-cena #scr-home .greet-sub *{color:#fff!important}
html.com-cena #home-brand-row .brand-name{color:#fff!important}
html.com-cena #home-brand-row .brand-logo{color:#fff!important}
html:not(.mt-desk) #scr-home .wrap > #home-quick.si-card.rc29-faixa,#scr-home #home-quick.si-card{background:var(--surface)!important;border:1px solid var(--border)!important;border-radius:var(--radius-card)!important;padding:14px 12px 12px!important}
html.mt-desk #mt-cena{left:228px}
html.com-cena.cena-baixa #scr-home .greet{min-height:128px}
html.mt-desk.com-cena #scr-home .greet{min-height:250px}
html.mt-desk.com-cena #scr-home .greet h1{font-size:40px}
html.mt-desk.com-cena #scr-home .greet-sub{max-width:420px}
@media (max-width:1279px){html.mt-desk #mt-cena{left:196px}}
`;
  document.head.appendChild(css);

  // ---------- trilha da semana ----------
  function ponto(t){ t *= TOTAL; for(let i = 0; i < COMP.length; i++){ if(t <= COMP[i]){ const f = t / COMP[i]; return [TR[i][0] + (TR[i+1][0]-TR[i][0])*f, TR[i][1] + (TR[i+1][1]-TR[i][1])*f]; } t -= COMP[i]; } return TR[TR.length-1]; }
  function semana(){ try{ const W = mtSemanaIntegrada(); return { tot:Math.max(0, Math.min(10, W.plan||0)), f:Math.max(0, W.feitos||0) }; }catch(e){ return { tot:0, f:0 }; } }
  function trilhaSvg(E, W){
    const d = 'M' + TR.map(p => p.map(n => n.toFixed(1)).join(' ')).join(' L'), n = W.tot, f = Math.min(W.f, n);
    const pos = i => n > 1 ? .04 + .88 * i / (n - 1) : .5;
    let o = `<path d="${d}" fill="none" stroke="rgba(255,255,255,.85)" stroke-width="2.6" stroke-dasharray="1 7" stroke-linecap="round"/>`;
    if(f) o += `<path d="${d}" fill="none" stroke="var(--primary)" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round" pathLength="100" stroke-dasharray="${f >= n ? 100 : (100*pos(f-1)).toFixed(1)} 200"/>`;
    for(let i = 0; i < n; i++){ const [x, y] = ponto(pos(i)), on = i < f;
      if(i === f) o += `<circle class="c-onda" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="7" fill="none" stroke="#fff" stroke-width="2" style="transform-box:fill-box;transform-origin:center"/>`;
      o += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${on ? 6 : 4.6}" fill="${on ? 'var(--primary)' : 'rgba(10,20,30,.6)'}" stroke="#fff" stroke-width="${on || i === f ? 2 : 1.4}"/>`; }
    return `<svg width="440" height="357" viewBox="0 0 440 357">${o}</svg>`;
  }

  // ---------- bandeira (RC 36.16): tecido simulado ponto a ponto ----------
  // Cada ponto do pano recebe a onda do vento, a inclinação da dobra e a luz; o M é estampado no tecido (não desenhado por cima).
  const PANO = { L:49, A:31, x0:8.4, y0:7, w:76, h:66 };
  const cvP = q('.c-pano'); let tex = null, kTex = '', imgP = null;
  function corTema(){ const c = getComputedStyle(document.documentElement).getPropertyValue('--primary').trim(), m = /^#([\da-f]{2})([\da-f]{2})([\da-f]{2})$/i.exec(c); return m ? [1, 2, 3].map(i => parseInt(m[i], 16)) : [63, 227, 164]; }
  function tecido(completa){
    const k = [corTema().join(), E.mundo, completa, E.quadriculada].join('|'); if(k === kTex && tex) return tex; kTex = k;
    const W2 = 196, H2 = 124, t = new Float32Array(W2*H2*3), M = [[.17,.76],[.35,.34],[.48,.57],[.62,.20],[.83,.76]].map(p => [p[0]*PANO.L, p[1]*PANO.A]);
    // cor de tecido tingido: menos luminosa que a cor da tela
    const c0 = completa ? [214, 160, 58] : E.mundo === 'natal' ? [186, 40, 46] : corTema(), md = (c0[0]+c0[1]+c0[2])/3, f = md > 150 ? .70 : .92, base = c0.map(v => (v*.86 + md*.14)*f), claro = (base[0]*.3+base[1]*.6+base[2]*.1) > 120 ? [24, 34, 38] : [240, 238, 228];
    for(let j = 0; j < H2; j++) for(let i = 0; i < W2; i++){
      const x = i/(W2-1)*PANO.L, y = j/(H2-1)*PANO.A; let c = base, a = 0;
      if(E.quadriculada) c = (Math.floor(x/(PANO.L/6)) + Math.floor(y/(PANO.A/4))) % 2 ? [26, 28, 32] : [238, 236, 230];
      else { let d = 99; for(let s2 = 0; s2 < 4; s2++){ const [ax, ay] = M[s2], [bx, by] = M[s2+1], vx = bx-ax, vy = by-ay, u = Math.max(0, Math.min(1, ((x-ax)*vx + (y-ay)*vy)/(vx*vx+vy*vy))); d = Math.min(d, Math.hypot(x-ax-u*vx, y-ay-u*vy)); } a = Math.max(0, Math.min(1, (1.75 - d)*2.4)); }
      const bainha = Math.min(y, PANO.A-y, PANO.L-x) < 1.1 ? .84 : 1, tralha = x < 2.6 ? 1 : 0;   // costura nas bordas e reforço claro junto ao mastro
      const trama = 1 + (((i & 1) ^ (j & 1)) ? .022 : -.022) + Math.sin(i*12.9 + j*78.2)*.016, o = (j*W2+i)*3;
      for(let q2 = 0; q2 < 3; q2++){ let v = c[q2]*(1-a) + claro[q2]*a; if(tralha) v = v*.25 + 226*.75; t[o+q2] = v*bainha*trama; } }
    return tex = { t, W2, H2 };
  }
  function bandeira(t){
    const S = Math.min(3.2, Math.max(2, (window.devicePixelRatio || 1)*esc*1.05)), w = Math.round(PANO.w*S), h = Math.round(PANO.h*S);
    if(cvP.width !== w || cvP.height !== h){ cvP.width = w; cvP.height = h; imgP = null; }
    const g = cvP.getContext('2d'); if(!imgP) imgP = g.createImageData(w, h);
    const D = imgP.data, T = tecido(E.completa), { L, A, x0, y0 } = PANO; D.fill(0);
    const forte = E.chuva > 1 ? 1.25 : 1, amb = E.chuva ? [.62, .68, .74] : E.mundo === 'dia' && E.hora !== 'noite' ? [1.04, 1.03, 1] : E.mundo === 'cume' && E.hora !== 'noite' ? [1.05, .93, .82] : [.74, .84, .92];
    const Ta = t*forte, rajada = 1 + .22*Math.sin(t*.53) + .12*Math.sin(t*1.31 + 2);
    for(let px = Math.floor(x0*S); px < w; px++){
      const X = px/S - x0, u0 = X/(L*.955); if(u0 > 1.05) break;
      const a = Math.pow(Math.max(0, Math.min(1, u0)), .75)*rajada;
      const cai = 4.6*u0*u0/forte;
      // as três ondas avançam por rotação ao longo da coluna: sem seno nem cosseno por ponto (leve em celular simples)
      const p0 = Math.max(0, Math.floor((y0 - 7)*S)), p1 = Math.min(h, Math.ceil((y0 + A + 13)*S)), dv = 1/(S*A), v00 = (p0/S - y0 - cai)/A;
      const F1 = 7.4*u0 - 4.7*Ta + v00*1.9, F2 = 13.1*u0 - 7.9*Ta - v00*1.9 + 1, F3 = 3.6*u0 - 2.6*Ta + v00*2.7;
      let s1 = Math.sin(F1), c1 = Math.cos(F1), s2 = Math.sin(F2), c2 = Math.cos(F2), s3 = Math.sin(F3), c3 = Math.cos(F3);
      const rs1 = Math.sin(1.9*dv), rc1 = Math.cos(1.9*dv), rs3 = Math.sin(2.7*dv), rc3 = Math.cos(2.7*dv);
      for(let py = p0; py < p1; py++){
        const S1 = s1, C1 = c1, S2 = s2, C2 = c2, S3 = s3, C3 = c3;
        s1 = S1*rc1 + C1*rs1; c1 = C1*rc1 - S1*rs1; s2 = S2*rc1 - C2*rs1; c2 = C2*rc1 + S2*rs1; s3 = S3*rc3 + C3*rs3; c3 = C3*rc3 - S3*rs3;
        const v = (py/S - y0 - cai)/A - a*(2.5*(S1*.6216 + C1*.7833) + .55*S2 + .9*S3)/A;
        const by = (v < .5 ? v : 1-v)*A*S; if(by <= -.5) continue;
        const u = u0/(1.012 - .035*a*(1 + S1)), bx = (u < .5 ? u : 1-u)*L*S, b = (bx < by ? bx : by) + .5; if(b <= 0) continue;
        const dzu = a*(.82*C1 + .34*C2 + .16*C3), dzv = a*(.12*C1 - .06*C2 + .20*C3) - .05;
        let lz = (.78*dzu + .588*dzv + .74)/Math.sqrt(1 + dzu*dzu*1.7 + dzv*dzv); if(lz < 0) lz = 0;
        const oc = -(S1*.9553 + C1*.2955), sh = .34 + .86*lz - (oc > 0 ? .19*oc*a : 0), l2 = lz*lz, l4 = l2*l2, br = l4*l4*l4*l2*.10;
        const i = Math.min(T.W2-1, Math.max(0, (u*(T.W2-1)) | 0)), j = Math.min(T.H2-1, Math.max(0, (v*(T.H2-1)) | 0)), o = (j*T.W2+i)*3, k = (py*w+px)*4;
        D[k] = Math.min(255, (T.t[o]*sh + 255*br)*amb[0]); D[k+1] = Math.min(255, (T.t[o+1]*sh + 255*br)*amb[1]); D[k+2] = Math.min(255, (T.t[o+2]*sh + 255*br)*amb[2]); D[k+3] = Math.min(1, b)*255;
      }
    }
    g.putImageData(imgP, 0, 0); g.save(); g.scale(S, S); g.globalCompositeOperation = 'destination-over';
    // mastro: tubo de alumínio, ponteira e pedras na base
    const G = g.createLinearGradient(x0-1.5, 0, x0+.3, 0), z = amb.map(v => Math.round(v*255)); const tom = v => `rgb(${z.map(c => Math.round(Math.min(255, c*v))).join()})`;
    G.addColorStop(0, tom(.36)); G.addColorStop(.36, tom(.95)); G.addColorStop(.6, tom(.7)); G.addColorStop(1, tom(.26));
    g.fillStyle = G; g.beginPath(); g.moveTo(x0-1.35, 4.4); g.lineTo(x0+.15, 4.4); g.lineTo(x0+.35, 61); g.lineTo(x0-1.55, 61); g.fill();
    g.globalCompositeOperation = 'source-over';
    const P2 = g.createRadialGradient(x0-1, 3, .2, x0-.6, 3.4, 1.9); P2.addColorStop(0, tom(1.1)); P2.addColorStop(1, tom(.42)); g.fillStyle = P2; g.beginPath(); g.arc(x0-.6, 3.5, 1.65, 0, 7); g.fill();
    [y0+1.3, y0+A-1.3].forEach(y => { g.fillStyle = tom(.5); g.fillRect(x0-1.7, y-.5, 3, 1); });
    [[-3.4, 61.6, 3.1, 2.1, .30], [2.6, 61.9, 2.9, 1.9, .24], [-.6, 60.4, 2.7, 2, .40], [-1.2, 63, 3.6, 1.8, .22]].forEach(p => { g.fillStyle = tom(p[4]); g.beginPath(); g.ellipse(x0+p[0], p[1], p[2], p[3], .1, 0, 7); g.fill(); g.fillStyle = tom(p[4]*1.9); g.beginPath(); g.ellipse(x0+p[0]-.4, p[1]-p[3]*.5, p[2]*.6, p[3]*.35, .1, 0, 7); g.fill(); });
    g.restore();
  }

  // ---------- partículas ----------
  let nQ = 0, E = null, W = 0, H = 0, esc = 1, dpr = 1, P = [], F = [], est = [], tQ = 0, tFogo = 0, tRaio = 0, raf = 0, ultimo = 0;
  const R = (a, b) => a + Math.random() * (b - a);
  const semente = n => { let s = n; return () => (s = (s * 16807) % 2147483647) / 2147483647; };
  const luz = (g, x, y, r, c, a) => { const G = g.createRadialGradient(x, y, 0, x, y, r); G.addColorStop(0, `rgba(${c},${a})`); G.addColorStop(.28, `rgba(${c},${a*.46})`); G.addColorStop(1, `rgba(${c},0)`); g.fillStyle = G; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
  function prepara(){
    P = []; F = []; est = []; tFogo = 0;
    const s = semente(77);
    if(E.estrelas) for(let i = 0; i < 46; i++) est.push([s()*W, s()*H*.44, .5 + s()*1.1, s()*6, .7 + s()*1.6]);
    const n = Math.max(.8, W/390);
    if(E.chuva) for(let i = 0; i < [0, 46, 96, 140][E.chuva]*n; i++) P.push({ t:'c', x:R(-20, W+40), y:R(-H, H), v:R(520, 760)*(E.chuva === 1 ? .6 : 1), l:E.chuva === 1 ? R(5, 9) : R(13, 26), a:R(.25, .75) });
    if(E.neve) for(let i = 0; i < 70*n; i++){ const z = Math.random(); P.push({ t:'n', x:R(0, W), y:R(-20, H), z, v:14 + z*34, r:.7 + z*z*3, f:R(0, 6), a:.35 + z*.55 }); }
    if(E.petalas) for(let i = 0; i < 20*n; i++) P.push({ t:'p', x:R(0, W), y:R(-H*.3, H), v:R(18, 40), w:R(4, 8), g:R(0, 6), f:R(0, 6), c:['#ffd21f','#ffc107','#ffe04f'][i%3] });
    if(E.brasas) for(let i = 0; i < 26; i++) P.push({ t:'b', x:0, y:0, i:R(0, 1), d:R(2.6, 5.5), ox:R(-46, 46), f:R(0, 6) });
    if(E.confete) for(let i = 0; i < 34*n; i++) P.push({ t:'k', x:R(0, W), y:R(-H, H), v:R(26, 58), w:R(4, 8), g:R(0, 6), f:R(0, 6), c:['#ffd27a','#5fe0b0','#7cc8ff','#ff9f8f','#fff'][i%5] });
    if(E.luzes){ const l = semente(31); for(let i = 0; i < 46*n; i++){ const x = l()*W; P.push({ t:'l', x, y:H*(.70 + .20*l()), r:3 + l()*l()*9, f:l()*6, v:.6 + l()*1.4, c:l() < .78 ? '255,206,128' : l() < .5 ? '255,150,130' : '170,214,255' }); } }
  }
  function estoura(x, y, k){ const C = [['255,214,140','255,246,220'],['127,227,245','230,250,255'],['255,150,190','255,226,236'],['150,240,190','232,255,240'],['160,186,255','232,238,255']][k%5], n = 64;
    for(let i = 0; i < n; i++){ const a = 6.283*i/n + R(-.04, .04), v = (i%2 ? R(150, 178) : R(70, 124))*esc; F.push({ x, y, vx:Math.cos(a)*v, vy:Math.sin(a)*v, i:0, d:R(1.5, 2.5), c:C[i%5 ? 0 : 1] }); F.push({ x, y, vx:0, vy:0, i:0, d:.5, c:C[1], nucleo:1 }); } }
  function varal(g, t){
    // varal: lâmpadas quentes e bandeirolas de tecido, pequenas
    [[-10, H*.505, W+10, H*.455, 30], [-10, H*.60, W*.62, H*.475, 22]].forEach((v, j) => {
      const [x0, y0, x1, y1, q] = v, cx = (x0+x1)/2, cy = (y0+y1)/2 + q*2, B = u => [(1-u)*(1-u)*x0 + 2*u*(1-u)*cx + u*u*x1, (1-u)*(1-u)*y0 + 2*u*(1-u)*cy + u*u*y1];
      g.strokeStyle = 'rgba(20,14,12,.75)'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo(cx, cy, x1, y1); g.stroke();
      const n = Math.round((x1-x0)/(j ? 19 : 34));
      for(let i = 1; i < n; i++){ const [x, y] = B(i/n);
        if(j){ const a = Math.sin(t*1.7 + i*.9)*.16; g.save(); g.translate(x, y); g.rotate(a); const L = g.createLinearGradient(0, 0, 10, 15), c = [['#b4533c','#8e3d2b'],['#d9a441','#ad7d27'],['#3f7f8c','#2c5e69'],['#e6dcc6','#b9ad92']][i%4]; L.addColorStop(0, c[0]); L.addColorStop(1, c[1]); g.fillStyle = L; g.beginPath(); g.moveTo(-5, 0); g.lineTo(5, 0); g.lineTo(5, 14); g.lineTo(0, 10); g.lineTo(-5, 14); g.closePath(); g.fill(); g.restore(); }
        else { const a = .82 + .18*Math.sin(t*1.3 + i*2.1); luz(g, x, y+5, 17, '255,190,96', .62*a); g.fillStyle = 'rgba(255,240,206,.98)'; g.beginPath(); g.arc(x, y+5, 2.6, 0, 7); g.fill(); } }
    });
  }
  function quadro(dt, t){
    if(((nQ = (nQ + 1) % 2) === 0 || dt < .01)) bandeira(t);   // o pano muda a cada 2 quadros
    const a = cvA.getContext('2d'), g = cvF.getContext('2d');
    a.setTransform(dpr, 0, 0, dpr, 0, 0); g.setTransform(dpr, 0, 0, dpr, 0, 0); a.clearRect(0, 0, W, H); g.clearRect(0, 0, W, H);
    est.forEach(s => { a.globalAlpha = .55 + .4*Math.sin(t*s[4] + s[3]); a.fillStyle = '#fff'; a.beginPath(); a.arc(s[0], s[1], s[2], 0, 7); a.fill(); }); a.globalAlpha = 1;
    if(E.luzes && !E.chuva){ // Natal: uma luz acesa na ponta do mastro (a bandeira continua no cume)
      const c = topo(), px = c[0], py = c[1] - 58*esc, k = 1 + .08*Math.sin(t*1.4); luz(a, px, py, 62*esc*k, '255,226,170', .5); luz(g, px, py, 9*esc*k, '255,250,232', 1);
      g.globalCompositeOperation = 'lighter'; const L = 24*esc*k; [[L, 0], [0, L*1.25]].forEach(v => { const G = g.createLinearGradient(px-v[0], py-v[1], px+v[0], py+v[1]); G.addColorStop(0, 'rgba(255,240,205,0)'); G.addColorStop(.5, 'rgba(255,246,222,.7)'); G.addColorStop(1, 'rgba(255,240,205,0)'); g.strokeStyle = G; g.lineWidth = 1.1; g.beginPath(); g.moveTo(px-v[0], py-v[1]); g.lineTo(px+v[0], py+v[1]); g.stroke(); }); g.globalCompositeOperation = 'source-over'; }
    if(E.fogos){ tFogo -= dt; if(tFogo <= 0){ estoura(R(.08, .95)*W, R(.10, .40)*H, Math.floor(R(0, 5))); tFogo = R(.7, 1.5); }
      a.globalCompositeOperation = 'lighter'; a.lineCap = 'round';
      F = F.filter(p => (p.i += dt) < p.d); F.forEach(p => { const at = Math.pow(.13, dt); p.vx *= at; p.vy = p.vy*at + 16*dt; const ox = p.x, oy = p.y; p.x += p.vx*dt; p.y += p.vy*dt; const o = 1 - p.i/p.d; if(p.nucleo) return luz(a, p.x, p.y, 74*esc, p.c, .8*o); a.strokeStyle = `rgba(${p.c},${Math.min(1, o*1.5).toFixed(3)})`; a.lineWidth = 2.1; a.beginPath(); a.moveTo(ox - p.vx*.12, oy - p.vy*.12); a.lineTo(p.x, p.y); a.stroke(); });
      a.globalCompositeOperation = 'source-over'; }
    if(E.varal) varal(g, t);
    if(E.raio){ tRaio -= dt; if(tRaio <= 0) tRaio = R(7, 13); const u = tRaio; if(u < .5){ a.fillStyle = `rgba(214,230,255,${(.34*Math.sin(u/.5*3.14)).toFixed(3)})`; a.fillRect(0, 0, W, H); } }
    if(E.chuva){ g.lineCap = 'round'; g.lineWidth = 1.3; }
    P.forEach(p => {
      if(p.t === 'c'){ p.y += p.v*dt; p.x -= p.v*.16*dt; if(p.y > H){ p.y = R(-60, 0); p.x = R(-10, W+70); } g.strokeStyle = `rgba(214,232,248,${p.a})`; g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(p.x + p.l*.16, p.y - p.l); g.stroke(); }
      else if(p.t === 'n'){ p.y += p.v*dt; p.x += Math.sin(t*.7 + p.f)*8*dt; if(p.y > H){ p.y = -6; p.x = R(0, W); } g.globalAlpha = p.a*Math.min(1, Math.max(0, (H-40-p.y)/70)); g.fillStyle = '#fff'; g.beginPath(); g.arc(p.x, p.y, p.r, 0, 7); g.fill(); g.globalAlpha = 1; }
      else if(p.t === 'l'){ const o = .42 + .58*Math.pow(.5 + .5*Math.sin(t*p.v + p.f), 1.6); luz(g, p.x, p.y, p.r*2.6, p.c, .72*o); }
      else if(p.t === 'b'){ p.i += dt/p.d; if(p.i > 1){ p.i = 0; p.ox = R(-46, 46); } const x = W*.24 + p.ox + Math.sin(t*1.3 + p.f)*12*p.i, y = H*.86 - p.i*H*.46, o = Math.sin(p.i*3.14); luz(g, x, y, 5, '255,170,80', .9*o); }
      else { p.y += p.v*dt; p.x += Math.sin(t*.9 + p.f)*22*dt; p.g += dt*1.4; if(p.y > H){ p.y = -10; p.x = R(0, W); } g.save(); g.translate(p.x, p.y); g.rotate(p.g); g.scale(1, Math.abs(Math.cos(t*1.6 + p.f))*.8 + .2); g.globalAlpha = .92*Math.min(1, Math.max(0, (H-30-p.y)/60)); g.fillStyle = p.c; g.beginPath(); if(p.t === 'p') g.ellipse(0, 0, p.w*.8, p.w*.5, 0, 0, 7); else g.rect(-p.w/2, -p.w/3, p.w, p.w*.66); g.fill(); g.restore(); }
    });
  }
  function topo(){ const r = q('.c-palco'), cs = getComputedStyle(cena), px = parseFloat(cs.getPropertyValue('--px')) || 0, py = parseFloat(cs.getPropertyValue('--py')) || 0; const f = TR[TR.length-1]; return [px + f[0]*esc, py + (f[1]-6)*esc]; }

  // ---------- ligar, pausar, medir ----------
  let mqm = null; try{ mqm = matchMedia('(prefers-reduced-motion: reduce)'); }catch(e){}
  const parado = () => !!(mqm && mqm.matches);
  let visivel = true;
  function pode(){ const mb = $id('modal-back'); return !cena.hidden && cena.dataset.modo === 'home' && visivel && !document.hidden && !parado() && !(mb && mb.classList.contains('on')); }
  function laco(ts){ raf = 0; if(!pode()) return pausa(); if(ts - ultimo >= 32){ const dt = Math.min(.05, (ts - ultimo)/1000 || .033); ultimo = ts; tQ += dt; try{ quadro(dt, tQ); }catch(e){ console.log('cenário:', e); return; } } raf = requestAnimationFrame(laco); }
  const temQuadro = () => E && (!E.luzes || est.length || P.length || E.fogos || E.varal || E.raio);
  function pausa(){ cena.classList.toggle('para', !pode()); if(raf && !pode()){ cancelAnimationFrame(raf); raf = 0; } if(!raf && pode() && temQuadro()) raf = requestAnimationFrame(laco); }
  function mede(){
    W = cena.clientWidth || innerWidth; const largo = W > 600;
    esc = largo ? 1.3   /* RC 36.21: em tela larga a montanha fica inteira, à direita (antes esticava com a tela e só aparecia o pico) */ : Math.max(.8, W/390);
    const home = cena.dataset.modo === 'home', sr = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--mt-topo')) || 0;
    const baixo = innerHeight < 500; document.documentElement.classList.toggle('cena-baixa', baixo);
    const alt = home ? baixo ? 236 : (largo ? 440 : Math.round(350 + 100*Math.min(1.1, esc))) : 216;
    const v = TELAS_CALMAS[(document.querySelector('.screen.active') || {}).id] || [0, 1];
    const e2 = home ? esc : esc*v[1];
    cena.style.setProperty('--ch', alt + 'px'); cena.style.setProperty('--e', e2.toFixed(3));
    cena.style.setProperty('--px', (largo ? W - 440*e2 - Math.max(16, W*.06) : home ? -10*esc : v[0]*esc - 20).toFixed(1) + 'px');
    cena.style.setProperty('--py', (home ? baixo ? 40 : (largo ? 64 : 92 + sr) : -6).toFixed(1) + 'px');
    H = alt; dpr = Math.min(2, window.devicePixelRatio || 1);
    if(home) [cvA, cvF].forEach(c => { const w = Math.round(W*dpr), h = Math.round(H*dpr); if(c.width !== w || c.height !== h){ c.width = w; c.height = h; } });
  }
  let kVisto = '', kSem = '';
  function desenha(modo){
    const h = document.documentElement;
    cena.dataset.modo = modo; cena.hidden = modo === 'sem'; h.classList.toggle('com-cena', modo === 'home');
    if(modo === 'sem'){ kVisto = ''; pausa(); return; }
    const o = { tema:h.getAttribute('data-theme'), hora:_cenaHora(), clima:_cenaClima(), data:_cenaData(), epoca:epoca() };
    E = decide(o);
    const S = semana(), ks = S.tot + '/' + S.f, tela = (document.querySelector('.screen.active') || {}).id, k = modo + tela + E.k + innerWidth;
    if(k === kVisto && ks === kSem) return pausa();
    const troca = k !== kVisto; kVisto = k; kSem = ks;
    if(troca){
      cena.dataset.mundo = E.mundo; cena.dataset.hora = E.hora; cena.dataset.epoca = E.epoca || '';
      const c = { sol:E.sol, lua:E.lua, aurora:E.aurora, nv1:E.nuvens === 1, nv2:E.nuvens === 2, agua:E.chuva > 0, nevoado:E.nevoa, escuro:E.mundo !== 'dia' || E.hora === 'noite', anda:!parado() };
      Object.keys(c).forEach(n => cena.classList.toggle(n, !!c[n]));
      const src = './cena/monte-' + MONTE[E.mundo] + '.webp'; if(monte.getAttribute('src') !== src) monte.src = src;
      try{ q('.c-ano').textContent = E.epoca === 'anonovo' ? (typeof anoDaVirada === 'function' ? anoDaVirada() : '') : ''; }catch(e){}
      mede();
      if(modo === 'home'){ prepara(); E.completa = S.tot > 0 && S.f >= S.tot; if(!E.luzes) bandeira(tQ || 1.2); if(parado()){ if(E.fogos){ estoura(W*.2, H*.28, 0); estoura(W*.84, H*.2, 1); for(let i = 0; i < 14; i++) quadro(.05, i*.05); tFogo = 9; } quadro(.001, 1.2); } }
    }
    E.completa = S.tot > 0 && S.f >= S.tot; 
    if(modo === 'home') q('.c-trilha').innerHTML = trilhaSvg(E, S);
    pausa();
  }
  function atualiza(){
    try{
      const t = document.querySelector('.screen.active'), id = t && t.id; let liga = true; try{ liga = decoEnabled(); }catch(e){}
      document.body.classList.toggle('no-deco', !liga);
      if(!liga || !id) return desenha('sem');
      if(id === 'scr-home'){ const c = $id('home-hero'); return desenha(c && !c.classList.contains('hidden') ? 'sem' : 'home'); }   // capa do mural: a foto é o topo
      desenha(TELAS_CALMAS[id] ? 'calma' : 'sem');
    }catch(e){ console.log('cenário:', e); }
  }
  window.updateDeco = atualiza; try{ updateDeco = atualiza; }catch(e){}
  window.mt3615Cena = { atualiza, custoBandeira:() => { const a = performance.now(); for(let i = 0; i < 20; i++) bandeira(tQ + i*.03); return Math.round((performance.now() - a)/20*10)/10; }, estado:() => E, quadros:() => !!raf };
  try{ [...document.querySelectorAll('.screen')].forEach(s => new MutationObserver(atualiza).observe(s, { attributes:true, attributeFilter:['class'] })); }catch(e){}
  try{ new MutationObserver(atualiza).observe(document.documentElement, { attributes:true, attributeFilter:['data-theme'] }); }catch(e){}
  try{ const mb = $id('modal-back'); if(mb) new MutationObserver(pausa).observe(mb, { attributes:true, attributeFilter:['class'] }); }catch(e){}
  try{ const hh = $id('home-hero'); if(hh) new MutationObserver(atualiza).observe(hh, { attributes:true, attributeFilter:['class'] }); }catch(e){}
  try{ new IntersectionObserver(es => { visivel = es[es.length-1].isIntersecting; pausa(); }).observe(cena); }catch(e){}
  document.addEventListener('visibilitychange', pausa);
  let tr = 0; window.addEventListener('resize', () => { clearTimeout(tr); tr = setTimeout(atualiza, 160); });
  if(mqm && mqm.addEventListener) mqm.addEventListener('change', () => { kVisto = ''; atualiza(); });
  ['renderHome', 'toggleDeco', 'saveData'].forEach(f => { try{ if(typeof window[f] === 'function') mtGancho(f, { depois(){ if(f !== 'saveData' || cena.dataset.modo === 'home') setTimeout(atualiza, 0); } }); }catch(e){} });
  atualiza();
})();
