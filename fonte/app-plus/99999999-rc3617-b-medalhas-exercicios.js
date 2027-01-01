// RC 36.17 — medalhas novas (metal, esmalte e relevo) e imagens dos exercícios.
// As imagens ficam em medalhas/ e exercicios/ e são geradas por fonte/arte/. Nada muda nos critérios das conquistas.
(function(){
  if(window.mt3617) return;
  const esc = t => (typeof mtEsc === 'function' ? mtEsc(t) : String(t == null ? '' : t));
  // ---------- medalhas ----------
  const IDS = new Set(["comeback", "consistent", "century", "bday_active", "first_workout", "week_goal", "streak_7", "streak_30", "lift_10", "lift_50", "lift_100", "first_pr", "pr_20", "run_10", "run_50", "run_km_100", "run_5k_run", "run_10k_run", "run_21k_run", "run_42k_run", "run_pr_pace", "walk_10", "walk_5k", "bike_10", "bike_50k", "cali_1", "cali_barra5", "hib_semana", "hib_12", "dupla_1", "monday", "early_bird", "night_owl", "humble", "marathon_time", "newyear", "double", "friday13", "christmas", "versatile", "run_pr_distance", "run_km_500", "bike_km_500", "cali_prancha", "cali_skill", "cali_mestre", "hib_4sem", "dupla_5", "dupla_20", "sec_dupla4sem", "jun_4sem"]), CHAVE = {"uturn||especial": "comeback", "calcheck|12|rara": "consistent", "hundred||especial": "century", "cake||especial": "bday_active", "star|1º|comum": "first_workout", "target||rara": "week_goal", "flame|7|comum": "streak_7", "flame|30|rara": "streak_30", "dumbbell|10|comum": "lift_10", "dumbbell|50|comum": "lift_50", "dumbbell|100|rara": "lift_100", "prup|PR|comum": "first_pr", "prup|20|rara": "pr_20", "shoe|10|comum": "run_10", "shoe|50|comum": "run_50", "road|100km|comum": "run_km_100", "flag|5K|comum": "run_5k_run", "flag|10K|comum": "run_10k_run", "flag|21K|rara": "run_21k_run", "flag|42K|especial": "run_42k_run", "stopwatch||rara": "run_pr_pace", "feet|10|comum": "walk_10", "bike|10|comum": "bike_10", "flag|50K|comum": "bike_50k", "rings|1º|comum": "cali_1", "pullbar|5|rara": "cali_barra5", "hybrid|1|comum": "hib_semana", "hybrid|12|especial": "hib_12", "pair|1º|comum": "dupla_1", "calseg||especial": "monday", "sunrise||especial": "early_bird", "owl||especial": "night_owl", "shieldheart||especial": "humble", "hourglass||especial": "marathon_time", "fireworks||especial": "newyear", "double||especial": "double", "clover||especial": "friday13", "tree||especial": "christmas", "juggle||especial": "versatile", "ruler||rara": "run_pr_distance", "road|500km|especial": "run_km_500", "bike|500km|especial": "bike_km_500", "stopwatch|60s|comum": "cali_prancha", "star||especial": "cali_skill", "crown||especial": "cali_mestre", "hybrid|4|rara": "hib_4sem", "pair|5|rara": "dupla_5", "pair|20|especial": "dupla_20", "pair||especial": "sec_dupla4sem", "calcheck|4|rara": "jun_4sem"}, SOLTAS = new Set(['medal','star','crown','calendar','lock']), EVENTOS = new Set(["ev_anonovo", "ev_natal", "ev_halloween", "ev_carnaval", "ev_consistencia", "ev_pascoa", "ev_equilibrio", "ev_evolucao", "ev_arraia", "ev_inverno", "ev_superacao", "ev_independencia", "ev_primavera", "ev_retafinal"]);
  if(typeof MT3663_IDS !== 'undefined') MT3663_IDS.forEach(i => IDS.add(i));   // RC 36.63: as dez novas
  // RC 36.18 (autorizado): marcos maiores sobem de nível. O XP da conquista acompanha o nível.
  const NIVEL = {"streak_30": "rara", "lift_100": "rara", "run_21k_run": "rara", "run_42k_run": "especial"}, nivelAntes = window.medalNivel;
  window.medalNivel = function(t){ return (t && NIVEL[t.id]) || nivelAntes.apply(this, arguments); };
  // RC 36.60: medalhas em 3D, em pasta nova (as imagens ficam guardadas no aparelho e o nome precisa mudar). 'pedido' não faz parte.
  const cam = a => (IDS.has(a) ? './cartas/c/' : './medalhas/3/') + a + '.webp';   // RC 36.61: as 51 usam o selo redondo, com a arte do próprio card
  const svgMed = (arq, dentro) => `<svg viewBox="0 0 48 48" class="tb-med" data-med="${arq}" aria-hidden="true"><image href="${cam(arq)}" width="48" height="48"/>${dentro || ''}</svg>`;
  window.medalSvg = function(simbolo, rotulo, extra, nivel){
    const nv = nivel || 'comum', r = rotulo == null ? '' : String(rotulo);
    const porChave = CHAVE[simbolo + '|' + r + '|' + nv]; if(porChave) return svgMed(porChave);
    if(EVENTOS.has(simbolo)) return svgMed(simbolo.replace('_', '-'), r ? `<g class="tb-ano"><rect x="14.5" y="37.6" width="19" height="8.6" rx="4.3"/><text x="24" y="44">${esc(r)}</text></g>` : '');
    if(!r && SOLTAS.has(simbolo)) return svgMed('s-' + simbolo);
    // símbolo sem arte própria: base do mesmo metal com o símbolo por cima
    const g = TROPHY_GLYPH[simbolo] || TROPHY_GLYPH.medal, e = r ? .84 : 1.02;
    return svgMed('base-' + ({ comum:'comum', rara:'rara' }[nv] || (nv === 'incomum' ? 'comum' : 'especial')), `<g class="tb-sobre" transform="translate(${(24-12*e).toFixed(2)} ${(r ? 9 : 24-12*e).toFixed(2)}) scale(${e})">${g}</g>${r ? `<g class="tb-ano"><rect x="13.5" y="31" width="21" height="10" rx="4"/><text x="24" y="38.4">${esc(r)}</text></g>` : ''}`);
  };
  const icoAntes = window.trophyIco;
  window.trophyIco = function(t, dim){
    if(!t || !IDS.has(t.id)) return icoAntes.apply(this, arguments);
    if(window.mtSelo) return mtSelo(t, { ok:!dim });
    return `<span class="tbadge ${t.secret ? 'secret' : (t.cat || 'geral')} nv-${medalNivel(t)}${dim ? ' dim' : ''}" role="img" aria-label="${esc(t.name || '')}">${svgMed(t.id)}</span>`;
  };
  const deConq = window.mtsDeConquista;
  if(typeof deConq === 'function') window.mtsDeConquista = function(id){ const d = deConq.apply(this, arguments); if(d && d.medalha && IDS.has(id)) d.medalha.svg = svgMed(id); return d; };
  // cartões de compartilhar: a medalha entra como imagem de verdade (um SVG solto não carrega arquivos de fora)
  const imgAntes = window._mtsMedalhaImg;
  if(typeof imgAntes === 'function') window._mtsMedalhaImg = function(html){
    const m = /data-med="([\w-]+)"/.exec(String(html)); if(!m) return imgAntes.apply(this, arguments);
    const sobra = /class="tb-(ano|sobre)"/.test(html);
    return new Promise(res => { const im = new Image(); im.onerror = () => res(null);
      im.onload = () => { if(!sobra) return res(im);
        try{ // junta a base com o símbolo ou o ano
          const c = document.createElement('canvas'); c.width = c.height = 480; const g = c.getContext('2d'); g.drawImage(im, 0, 0, 480, 480);
          const corpo = String(html).replace(/^<svg[^>]*>/, '').replace(/<image[^>]*\/?>(<\/image>)?/, '').replace(/<\/svg>\s*$/, '');
          const s2 = new Image(); s2.onerror = () => res(im); s2.onload = () => { g.drawImage(s2, 0, 0, 480, 480); const f = new Image(); f.onload = () => res(f); f.onerror = () => res(im); f.src = c.toDataURL('image/png'); };
          s2.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" width="480" height="480"><style>${CSS_MED}</style>${corpo}</svg>`);
        }catch(e){ res(im); } };
      im.src = cam(m[1]); });
  };
  const CSS_MED = '.tb-ano rect{fill:#0c1a2b;stroke:#f0c869;stroke-width:.8}.tb-ano text{fill:#fff;font-size:6.6px;font-weight:800;text-anchor:middle;font-family:Archivo,Arial,sans-serif}'
    + '.tb-sobre{fill:none;stroke:#fff;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round}.tb-sobre .tg-t{fill:#fff;stroke:none}';

  // ---------- exercícios ----------
  const EXI = window.MT_EXI || {}, pasta = './exercicios/';
  const chave = n => String(n || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const achar = (nome, id) => { const x = EXI[chave(nome)] || (id && EXI[id]); return x ? { fotos:x[0], nota:x[1] || '' } : null; };
  const some = 'onerror="mt3628Faltou(this)"';
  // faltou uma das duas posições: mostra a que existe; só some quando não há nenhuma
  window.mt3628Faltou = function(im){
    const f = im.closest('.exi,.exi-mini'); if(!f) return; im.dataset.falta = '1';
    if(![...f.querySelectorAll('img')].some(x => !x.dataset.falta)){ f.classList.add('exi-falhou'); return; }
    if(f.classList.contains('exm')){ f.dataset.m = im.classList.contains('i1') ? '2' : '1'; const t = f.querySelector('.exm-t'); if(t) t.style.display = 'none'; const b = f.querySelector('.exm-b'); if(b) b.style.display = 'none'; }
    else if(im.parentElement !== f){ im.parentElement.style.display = 'none'; const p = f.querySelector('.exi-par'); if(p) p.className = 'exi-par n1'; }
  };
  function painel(nome, id){
    const x = achar(nome, id); if(!x) return '';
    const n = x.fotos.length;
    if(n === 2 && typeof window.mt3624Movimento === 'function'){ const mv = window.mt3624Movimento(nome, x, pasta); if(mv) return mv; }   // RC 36.24
    return `<figure class="exi"><div class="exi-par n${n}">${x.fotos.map((f, i) => `<div><img src="${pasta}${f}.webp" width="400" height="400" decoding="async" alt="${esc(nome)}${n > 1 ? ', posição ' + (i + 1) : ''}" ${some}>${n > 1 ? `<span aria-hidden="true">${i + 1}</span>` : ''}</div>`).join('')}</div>
${x.nota ? `<figcaption>${esc(x.nota)}</figcaption>` : ''}</figure>`;
  }
  const mini = (nome, id, acao) => { const x = achar(nome, id); if(!x) return ''; const img = `<img src="${pasta}${x.fotos[x.fotos.length - 1]}.webp" width="64" height="64" loading="lazy" decoding="async" alt="" ${some}>`;
    return acao ? `<button type="button" class="exi-mini" aria-label="Ver como fazer: ${esc(nome)}" onclick="${acao}">${img}</button>` : `<span class="exi-mini" aria-hidden="true">${img}</span>`; };
  // ficha e "Como fazer": as posições no lugar do aviso de "sem vídeo"; com vídeo, logo abaixo dele
  function credito(mi){ if(mi.querySelector('.exi-cred')) return; const onde = mi.querySelector('.ex-scroll') || mi; const s = [...onde.querySelectorAll('.ex-sec')].pop();
    const h = '<p class="exi-cred">Ilustrações: <a href="https://repdb.co" target="_blank" rel="noopener" aria-label="Exercise data by RepDB (repdb.co)">RepDB</a></p>'; if(s) s.insertAdjacentHTML('afterend', h); else onde.insertAdjacentHTML('beforeend', h); }
  function naJanela(nome, id){
    const mi = document.getElementById('modal-inner'); if(!mi || mi.querySelector('.exi')) return; const h = painel(nome, id); if(!h) return;
    const sem = mi.querySelector('.ex-noVideo');
if(sem){ const a = sem.querySelector('a'); sem.insertAdjacentHTML('beforebegin', h); let tools = mi.querySelector('.ex-tools'); if(!tools){ const c = mi.querySelector('.ex-head'); if(c){ tools = document.createElement('div'); tools.className = 'ex-tools'; c.after(tools); } }
      if(a && tools){ a.className = 'btn btn-ghost exi-yt'; a.innerHTML = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><rect x="2.5" y="5" width="19" height="14" rx="4"/><path d="M10 9.2v5.6l4.8-2.8z" fill="currentColor"/></svg> Ver em vídeo'; a.setAttribute('aria-label', 'Ver em vídeo: abre uma busca no YouTube'); tools.appendChild(a); }
      sem.remove(); credito(mi); return; }
    const sv = mi.querySelector('.mt358-sem-video'); if(sv){ sv.insertAdjacentHTML('beforebegin', h); sv.remove(); credito(mi); return; }
    const pal = mi.querySelector('.mt358-video-acoes') || mi.querySelector('.mt358-palco') || mi.querySelector('.ex-video,.ex-vid'); if(pal){ pal.insertAdjacentHTML('afterend', h); credito(mi); return; }
    const cab = mi.querySelector('.ex-head,.jan-topo,h3'); if(cab) cab.insertAdjacentHTML('afterend', h); credito(mi);
  }
  ['openExerciseSheet', 'playExercise'].forEach(f => { const antes = window[f]; if(typeof antes !== 'function') return;
    window[f] = function(nome, id){ const r = antes.apply(this, arguments); naJanela(nome, id); return r; }; });
  // cartão do treino: miniatura com o número
  const cartaoAntes = window.renderExerciseCard;
  if(typeof cartaoAntes === 'function') window.renderExerciseCard = function(ex){
    const h = cartaoAntes.apply(this, arguments); if(!ex || typeof h !== 'string') return h;
    const js = t => (typeof mtJsStr === 'function' ? mtJsStr(t) : String(t).replace(/['\\]/g, ''));
    const m = mini(ex.name, ex.id, `playExercise('${js(ex.name)}','${js(ex.id)}')`); if(!m) return h;
    return h.replace(/<div class="ex-num[^>]*>[\s\S]*?<\/div>/, n => `<div class="exi-lado">${m}${n}</div>`);
  };
  // trocar exercício: miniatura em cada opção
  const trocaAntes = window.mtTrocaAbrir;
  if(typeof trocaAntes === 'function') window.mtTrocaAbrir = function(){
    const r = trocaAntes.apply(this, arguments); const mi = document.getElementById('modal-inner');
    if(mi) mi.querySelectorAll('.tx-item').forEach(el => { if(el.querySelector('.exi-mini')) return; const n = el.querySelector('.tx-nome'), h = n && mini(n.textContent); if(h) el.insertAdjacentHTML('afterbegin', h); });
    return r;
  };
  // RC 36.28: guarda para usar sem internet TODOS os desenhos (cerca de 2,5 MB, uma vez só). Antes eram só os do plano: na Biblioteca, sem
  // internet, o exercício abria sem o desenho. Ordem: plano do aluno, medalhas que ele tem, o resto dos exercícios e, fora dos dados móveis,
  // as outras medalhas. Continua de onde parou. Com a economia de dados do aparelho ligada, sozinho baixa só o plano e as medalhas dele.
  function essenciais(){
      const u = new Set(['m-frente','m-costas','f-frente','f-costas'].flatMap(k => ['./cena/corpo-' + k + '.webp','./cena/tinta-' + k + '.webp'])); ((((state.modules || {}).lift || {}).plan || {}).workouts || []).forEach(w => (w.exercises || []).forEach(e => { const x = achar(e.name, e.id); if(x) x.fotos.forEach(f => u.add(pasta + f + '.webp')); }));
      (Array.isArray(state.trophies) ? state.trophies : Object.keys(state.trophies || {})).forEach(k => { if(IDS.has(k)) { u.add(cam(k)); u.add('./cartas/m/' + k + '.webp'); u.add('./cartas/' + k + '.webp'); } });
      ['comum','incomum','rara','epica','lendaria','secreta'].forEach(r => { u.add('./cartas/f-' + r + '.svg'); u.add('./cartas/v-' + r + '.svg'); });
      return u;
  }
  function lista(){ const u = essenciais(); Object.keys(EXI).forEach(k => EXI[k][0].forEach(f => u.add(pasta + f + '.webp'))); return [...u]; }
  const rede = () => navigator.connection || {};
  async function guardadas(){ const o = new Set(); for(const n of await caches.keys()) if(n.startsWith('mtimg-')) (await (await caches.open(n)).keys()).forEach(r => o.add(new URL(r.url).pathname)); return o; }
  let baixando = null;
  // pediu = o aluno tocou em "Guardar agora"; anda(feitas, total) = progresso na tela
  function guardar(pediu, anda){
    if(baixando) return baixando;
    return baixando = (async () => {
      let n = 0;
      try{
        if(!navigator.onLine || !navigator.serviceWorker || !navigator.serviceWorker.controller || !window.caches) return 0;
        const l = pediu !== true && rede().saveData ? [...essenciais()] : lista();
        if(pediu === true || (!rede().saveData && rede().type !== 'cellular')) [k => './cartas/c/b/' + k + '.webp', cam, k => './cartas/m/' + k + '.webp'].forEach(f => IDS.forEach(k => { const m = f(k); if(!l.includes(m)) l.push(m); }));   // medalhas e, depois, as cartas pequenas; a carta grande só das que ele tem
        const tem = await guardadas(), falta = l.filter(a => !tem.has(new URL(a, document.baseURI).pathname)); let i = 0, erros = 0;
        if(!falta.length) return 0;
        try{ if(navigator.storage && navigator.storage.persist) navigator.storage.persist(); }catch(e){}   // pede ao navegador para não apagar por falta de espaço
        const um = async () => { while(i < falta.length && erros < 4 && navigator.onLine){ const a = falta[i++]; try{ const r = await fetch(a); if(r.ok){ await r.arrayBuffer(); n++; } }catch(e){ erros++; } if(anda) try{ anda(n, falta.length); }catch(e){} if(pediu !== true) await new Promise(o => setTimeout(o, 60)); } };
        await Promise.all(pediu === true ? [um(), um(), um(), um()] : [um(), um()]);
        if(n) await new Promise(o => setTimeout(o, 500));   // o service worker termina de gravar
      }catch(e){}
      return n;
    })().finally(() => { baixando = null; });
  }
  setTimeout(() => guardar(), 9000); const salvaPlano = () => { clearTimeout(salvaPlano.t); salvaPlano.t = setTimeout(() => guardar(), 5000); };
  window.addEventListener('online', salvaPlano); document.addEventListener('visibilitychange', () => { if(!document.hidden) salvaPlano(); });

  const s = document.createElement('style'); s.textContent = CSS_MED + `
.tbadge svg.tb-med{filter:drop-shadow(0 1px 2px rgba(0,0,0,.28));overflow:visible}
.tbadge.nv-especial,.tbadge.nv-rara{filter:none}
.tbadge.dim{filter:grayscale(.72) brightness(1.12);opacity:.62}
html.tema-claro .tbadge.dim{filter:grayscale(.72);opacity:.55}
.exi{margin:0;background:var(--surface-2)}
.exi-par{display:grid;grid-template-columns:1fr 1fr;gap:2px;background:#cfe6f3}
.exi-par.n1{grid-template-columns:minmax(0,300px);justify-content:center;background:#d8f0fb}
.exi-par>div{position:relative;aspect-ratio:1;background:#d8f0fb;overflow:hidden}
.exi-par img{display:block;width:100%;height:100%;object-fit:cover}
.exi-par span{position:absolute;left:8px;top:8px;width:24px;height:24px;border-radius:50%;display:grid;place-items:center;background:#0f2a3d;color:#fff;font-size:13px;font-weight:800;line-height:1}
.exi figcaption{padding:9px 20px;font-size:13px;line-height:1.4;color:var(--text)}
.exi-cred{margin:14px 0 4px;font-size:12px;color:var(--text-dim)}.exi-cred a{color:inherit;text-decoration:underline;text-underline-offset:2px;padding:6px 2px}
.exi-yt{display:inline-flex;align-items:center;gap:8px}
.exi.exi-falhou,.exi-mini.exi-falhou{display:none}
.modal .exi:not(:first-child){border-radius:16px;overflow:hidden;margin:4px 0 14px}
.exi-lado{position:relative;flex:none;width:68px;align-self:flex-start}
.exi-mini{display:block;flex:none;width:68px;height:68px;padding:0;border:0;border-radius:16px;overflow:hidden;background:#d8f0fb;cursor:pointer}
.exi-mini img{display:block;width:100%;height:100%;object-fit:cover}
.exi-lado .ex-num{position:absolute;left:-6px;top:-6px;width:24px!important;height:24px!important;min-width:0;border-radius:50%;font-size:12px!important;box-shadow:0 0 0 2px var(--surface);display:grid;place-items:center;margin:0;background:var(--cheio,var(--primary));color:var(--on-primary);border:0}
.exi-lado:has(.exi-falhou){width:auto}.exi-lado:has(.exi-falhou) .ex-num{position:static}
.ex:has(.exi-lado){gap:12px}
.ex:has(.exi-lado) .btn-ghost{padding-left:8px!important;padding-right:8px!important}
.ex:has(.exi-lado) .mt359-como .ico{display:none}
.ev-art{right:4px;top:6px;width:128px;height:128px;opacity:1}
@media(min-width:700px){.ev-art{width:112px;height:112px}.ev-hero .ev-desc{min-height:2.9em}}
.ev-art .tb-med{filter:drop-shadow(0 6px 14px rgba(0,0,0,.35))}
.jan-topo.sem-titulo ~ * button[onclick*="openTrophiesKeepScroll"][aria-label="Fechar"]{visibility:hidden}
html.tema-claro .mt36r-fat li b{color:#a8480f}html.tema-claro .mt36r-fat li.pos b,html.tema-claro .mt36r-fat li.pos span::before{color:#1f7049}
.cq-rar + .cq-med{margin-top:14px}
.mt357e-hist .md-p{text-align:left;font-weight:500}
.tx-item .exi-mini{width:60px;height:60px;border-radius:14px;margin-right:12px}
html:not(.tema-claro) .exi-par,html:not(.tema-claro) .exi-mini img{filter:brightness(.93)}
`; document.head.appendChild(s);
  window.mt3617 = { achar, painel, mini, guardar, lista, total:Object.keys(EXI).length };
})();
