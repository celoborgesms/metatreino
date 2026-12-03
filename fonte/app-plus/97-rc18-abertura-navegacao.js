// =====================================================================
// 97. RC 18 — Etapa 3: abertura, carregamentos, modalidade do dia, aniversário e frase do dia
// ---------------------------------------------------------------------
// 1) Abertura: a montanha do Início é desenhada, a bandeirinha sobe até o cume e o "M" aparece nela;
//    a cena some e o app aparece. Ajuste RC 18: animação completa de ~2,5 s, sem corte; depois, transição de
//    0,6 s se o app já está pronto, ou a cena final parada até o carregamento real terminar (máx. 9 s).
//    Só na abertura do app (não volta ao trocar de aba nem ao recarregar na mesma sessão). Não roda com
//    "reduzir movimento", com descanso do cronômetro em andamento ou com o diagnóstico de abertura na tela.
//    A bandeira do Início ganhou o mesmo "M" (CENA.bandeira, parte 28).
// 2) Carregamentos por etapas: uma etapa de cada vez (a anterior some, a próxima entra), avançando a cada etapa
//    REAL concluída (sem porcentagem inventada). A montanha ficou só na abertura e no relatório em PDF.
//    • montagem do plano (runBuildingScreen): "Metamorfose" — um traço contínuo que vira os objetos de cada
//      modalidade e termina no M do MetaTreino (detalhes no bloco abaixo); mesmas etapas reais de buildingSteps;
//    • relatório em PDF (arqGerarPDF): as etapas são as mensagens reais do gerador (arquivo anual, gráficos);
//      erro vira mensagem com "Fechar"; nunca fica preso (prazo de 40 s).
//    • mtEtapasAbrir(titulo) → { passo(txt), fim(txt), erro(txt) } para outras operações demoradas.
//    O cardápio é montado em milissegundos: não ganhou tela de espera (seria espera inventada).
// 3) Modalidade do dia na abertura: só musculação hoje → musculação; só corrida → corrida; as duas → musculação;
//    nenhuma → a última escolha do aluno. Uma vez por dia por aparelho; não mexe se houver treino em
//    andamento/descanso, nem depois de o aluno trocar à mão no dia. A troca manual vira a preferência
//    (state.prefs.modManual) usada nos dias sem treino. Dá para desligar: Perfil › "Abrir na modalidade do dia".
// 4) Aniversário: cartão compacto, nome em destaque, desenho fino nas cores do tema, brilho discreto.
// 5) Frase do dia mais alta no Início por padrão (logo abaixo da saudação, antes dos cartões), mais compacta. Quem já organizou o
//    Início continua com a própria ordem.
// =====================================================================

// ---------- 1. abertura ----------
const MT_ABERTURA_SVG = `<svg viewBox="150 0 240 108" class="ab-svg" aria-hidden="true" fill="none" stroke-linecap="round" stroke-linejoin="round">
  <path class="ab-serra" d="M150 100V86c26-6 48-4 72-12s40-16 64-14 36 10 56 6 32-10 48-8v42z"/>
  <path class="ab-mont" pathLength="100" d="M236 100l46-36 14 10 40-44 54 56v14z"/>
  <path class="ab-neve" d="M326 41l10-11 10 11-5-2-5 4-5-4z"/>
  <path class="ab-frente" d="M196 100c22-8 44-9 66-6s46 3 70-4 40-7 58-3v13z"/>
  <path class="ab-mastro" pathLength="100" d="M336 30V10"/>
  <g class="ab-band"><path class="ab-pano" d="M336 10h17l-5 5 5 5h-17z"/><path class="ab-m" pathLength="100" d="M339.2 17.6v-5.2l2.9 3.4 2.9-3.4v5.2"/></g>
</svg>`;
function mtAberturaPode(){
  try{
    if(sessionStorage.getItem('mt_abertura') === '1') return false;
    if(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return false;
    const r = JSON.parse(localStorage.getItem('mt_descanso') || 'null'); if(r && r.fim && r.fim > Date.now()) return false;
    if(document.getElementById('mt-diag')) return false;
    return true;
  }catch(e){ return false; }
}
// RC 18 (ajuste): a animação inteira leva ~2,5 s e não é interrompida. Depois dela:
//  • app pronto (login resolvido: window.__mtOk e sem "restaurando") → transição suave de 0,6 s para o app;
//  • app ainda carregando → a cena final fica parada (a bandeira com o M) até o carregamento real terminar,
//    com limite de 9 s (o diagnóstico de abertura do index.html só entra aos 16 s). Um toque só sai depois que a
//    animação terminou. Nenhuma espera é acrescentada quando o app já está pronto.
const MT_ABERTURA_ANIM = 2500, MT_ABERTURA_MAX = 9000;
function _mtAppPronto(){ try{ return !!window.__mtOk && !document.documentElement.classList.contains('restaurando'); }catch(e){ return true; } }
function mtAbertura(){
  if(!mtAberturaPode()) return null;
  try{ sessionStorage.setItem('mt_abertura', '1'); }catch(e){}
  const ov = document.createElement('div'); ov.id = 'mt-abertura'; ov.setAttribute('role', 'presentation');
  ov.innerHTML = `<div class="ab-cena">${MT_ABERTURA_SVG}<div class="ab-marca">METATREINO</div></div>`;
  const t0 = Date.now(); let terminou = false; ov.dataset.ini = String(Math.round(performance.now()));
  const sai = ()=>{ if(!ov.isConnected || ov.classList.contains('ab-sai')) return; ov.classList.add('ab-sai'); setTimeout(()=>ov.remove(), 650); };
  ov.addEventListener('pointerdown', ()=>{ if(terminou) sai(); });       // durante a animação, o toque não corta
  document.body.appendChild(ov);
  const confere = ()=>{
    if(!ov.isConnected || ov.classList.contains('ab-sai')) return;
    if(_mtAppPronto() || Date.now() - t0 >= MT_ABERTURA_MAX) return sai();
    ov.classList.add('ab-espera'); setTimeout(confere, 150);              // ainda carregando: espera o carregamento real
  };
  setTimeout(()=>{ terminou = true; confere(); }, MT_ABERTURA_ANIM);
  setTimeout(()=>{ if(ov.isConnected) ov.remove(); }, MT_ABERTURA_MAX + 1500);   // nunca fica na frente
  return ov;
}
// a bandeira do Início ganha o mesmo "M"
try{ if(typeof CENA === 'object' && CENA.bandeira && !/c-bandm/.test(CENA.bandeira)) CENA.bandeira += '<path class="c-bandm" d="M339.2 17.6v-5.2l2.9 3.4 2.9-3.4v5.2" stroke-width="1.3"/>'; }catch(e){}
mtAbertura();

// ---------- 2. carregamentos por etapas ----------
const MT_ETAPAS_CENA = `<svg viewBox="150 0 240 108" class="et-svg" aria-hidden="true" fill="none" stroke-linecap="round" stroke-linejoin="round">
  <path class="ab-serra" d="M150 100V86c26-6 48-4 72-12s40-16 64-14 36 10 56 6 32-10 48-8v42z"/>
  <path class="ab-mont et-mont" d="M236 100l46-36 14 10 40-44 54 56v14z"/>
  <path class="ab-frente" d="M196 100c22-8 44-9 66-6s46 3 70-4 40-7 58-3v13z"/>
  <path class="et-trilha" d="M286 100c10-6 18-12 24-20s12-16 18-24 6-14 8-24"/>
  <path class="et-trilha-feita" pathLength="100" d="M286 100c10-6 18-12 24-20s12-16 18-24 6-14 8-24"/>
  <path class="ab-mastro" d="M336 30V10"/><g class="et-band"><path class="ab-pano" d="M336 10h17l-5 5 5 5h-17z"/><path class="ab-m" d="M339.2 17.6v-5.2l2.9 3.4 2.9-3.4v5.2"/></g>
</svg>`;
// ---------- montagem do plano: "Metamorfose" (RC 18, ajuste 2) ----------
// Um único traço contínuo que se transforma, etapa por etapa, nos objetos do esporte — como a bola que vira
// outra bola. Linha fina, sem boneco e sem cenário: o desenho é ÍCONE, não mascote.
//  • Musculação: anilha → halter → barra → kettlebell → ficha de treino → "M" do MetaTreino.
//  • Corrida: alvo/meta (pino) → tênis → pista → cronômetro → batimento (coração) → "M".
//  • Cada etapa REAL de buildingSteps (mesmo conteúdo e mesmo critério de antes) troca o objeto, o título da fase
//    e o texto real — uma etapa por vez, nada empilhado. Pontos embaixo = etapas reais (sem porcentagem).
//  • A etapa final vira o "M", que se preenche, e a assinatura METATREINO se fecha com o resumo real do plano
//    ("3 treinos · 18 exercícios · 54 séries" / "2 sessões por semana · 12 semanas").
//  • Mais calma que a tela base: ~1,7 s por etapa e ~2,6 s de assinatura (a montagem é rara; o pedido foi dar tempo).
//    O plano já está gerado quando a tela abre: a tela base continua rodando por baixo (mesmos tempos, mesmo fim),
//    e o "fim" só é entregue quando as DUAS terminam. Limite de segurança: o fim nunca passa de 25 s.
// Nada aqui mexe no plano, nas etapas ou no que acontece depois da tela.
const MT_FASE_LIFT = { '🎯':'Definindo o objetivo do treino', '🏋️':'Selecionando os exercícios', '📅':'Organizando a rotina da semana',
  '🧠':'Distribuindo os grupos musculares', '📊':'Organizando séries e repetições', '🧩':'Analisando seu histórico de treinamento', '✅':'Preparando seu treino' };
const MT_FASE_RUN = { '🎯':'Definindo a sua meta', '🏃':'Avaliando seu nível e sua evolução', '🛣️':'Ajustando distâncias e intensidades',
  '📅':'Organizando os treinos da semana', '🏁':'Alinhando o plano com a sua prova', '🧩':'Analisando seu histórico de corrida', '✅':'Preparando seu planejamento' };
const _mtSemVS = s=>String(s||'').replace(/️/g, '');
function _mtEtapasVisiveis(steps){
  if(!Array.isArray(steps)) return [];
  if(steps.length <= 6) return steps;
  return steps.map((x,idx)=>({ x, idx, pri:x.pri||2 })).sort((a,b)=>a.pri-b.pri || a.idx-b.idx).slice(0,6).map(o=>o.idx).sort((a,b)=>a-b).map(i=>steps[i]);
}
function _mtFaseDe(m, s){ const T = m === 'run' ? MT_FASE_RUN : MT_FASE_LIFT; const e = _mtSemVS(s && s.emo); const k = Object.keys(T).find(x=>_mtSemVS(x) === e); return k ? T[k] : (m === 'run' ? 'Estruturando seu plano de corrida' : 'Montando sua ficha'); }
function _mtResumoPlano(mod){
  const P = ((state.modules[mod]||{}).plan||{}); const ws = P.workouts || [];
  if(mod === 'run') return [`${ws.length} ${ws.length === 1 ? 'sessão' : 'sessões'} por semana`, P.totalWeeks ? `${P.totalWeeks} semanas` : ''].filter(Boolean).join(' · ');
  const ex = ws.reduce((s,w)=>s + (w.exercises||[]).length, 0), se = ws.reduce((s,w)=>s + (w.exercises||[]).reduce((t,e)=>t + (+e.sets||0), 0), 0);
  return [`${ws.length} ${ws.length === 1 ? 'treino' : 'treinos'}`, ex ? `${ex} exercícios` : '', se ? `${se} séries` : ''].filter(Boolean).join(' · ');
}
// ---- formas: contornos fechados num quadro 100 × 100, todos reamostrados para o mesmo número de pontos ----
const MT_MF_N = 120;
function _mfArco(cx, cy, r, a0, a1, n){ const p = []; for(let i=0;i<=n;i++){ const a = (a0 + (a1-a0)*i/n)*Math.PI/180; p.push([cx + r*Math.cos(a), cy + r*Math.sin(a)]); } return p; }
function _mfRet(x0, y0, x1, y1, r){ return [..._mfArco(x1-r, y0+r, r, -90, 0, 6), ..._mfArco(x1-r, y1-r, r, 0, 90, 6), ..._mfArco(x0+r, y1-r, r, 90, 180, 6), ..._mfArco(x0+r, y0+r, r, 180, 270, 6)]; }
const MT_FORMAS = {
  anilha: ()=>[..._mfArco(50,50,36,-90,270,48), [50,40], ..._mfArco(50,50,10,-90,-450,20), [50,14]],
  halter: ()=>[[10,30],[24,30],[24,45],[76,45],[76,30],[90,30],[90,70],[76,70],[76,55],[24,55],[24,70],[10,70]],
  barra: ()=>[[4,46],[13,46],[13,24],[23,24],[23,46],[77,46],[77,24],[87,24],[87,46],[96,46],[96,54],[87,54],[87,76],[77,76],[77,54],[23,54],[23,76],[13,76],[13,54],[4,54]],
  kettlebell: ()=>[..._mfArco(50,62,27,-60,240,36), [35,30], ..._mfArco(50,30,15,180,360,16), [63.5,38.6]],
  ficha: ()=>[[40,16],[40,11],[60,11],[60,16], ..._mfRet(22,16,78,90,7).slice(0)],
  pino: ()=>[..._mfArco(50,40,24,150,390,40), [50,90]],
  tenis: ()=>[[10,73],[7,65],[8,55],[13,48],[24,47],[34,50],[41,41],[49,33],[57,35],[61,43],[73,49],[85,54],[93,60],[96,67],[92,73],[70,75],[40,75]],
  pista: ()=>[..._mfArco(30,50,22,90,270,22), ..._mfArco(70,50,22,-90,90,22)],
  cronometro: ()=>[..._mfArco(50,56,30,-80,260,44), [44.8,22],[43,22],[43,15],[57,15],[57,22],[55.2,22]],
  coracao: ()=>{ const p = []; for(let i=0;i<60;i++){ const t = i/60*2*Math.PI; const x = 16*Math.sin(t)**3, y = 13*Math.cos(t) - 5*Math.cos(2*t) - 2*Math.cos(3*t) - Math.cos(4*t); p.push([50 + x*2.4, 47 - y*2.4]); } return p; },
  m: ()=>[[18,82],[18,20],[32,20],[50,48],[68,20],[82,20],[82,82],[69,82],[69,42],[54,66],[46,66],[31,42],[31,82]]
};
// reamostra um contorno fechado em N pontos igualmente espaçados (por comprimento)
function _mfAmostra(pts, n){
  const P = pts.concat([pts[0]]); const seg = []; let tot = 0;
  for(let i=1;i<P.length;i++){ const d = Math.hypot(P[i][0]-P[i-1][0], P[i][1]-P[i-1][1]); seg.push(d); tot += d; }
  const out = []; let k = 0, acc = 0;
  for(let j=0;j<n;j++){ const alvo = tot*j/n; while(k < seg.length-1 && acc + seg[k] < alvo){ acc += seg[k]; k++; } const f = seg[k] ? (alvo - acc)/seg[k] : 0; out.push([P[k][0] + (P[k+1][0]-P[k][0])*f, P[k][1] + (P[k+1][1]-P[k][1])*f]); }
  return out;
}
const _mfCache = {};
function _mfForma(k){ return _mfCache[k] || (_mfCache[k] = _mfAmostra(MT_FORMAS[k](), MT_MF_N)); }
// gira o ponto inicial do destino para o caminho mais curto (a forma "flui" em vez de se embaralhar)
function _mfAlinha(de, para){
  let melhor = 0, md = Infinity;
  for(let o=0;o<MT_MF_N;o+=3){ let d = 0; for(let i=0;i<MT_MF_N;i+=4){ const q = para[(i+o) % MT_MF_N]; d += (de[i][0]-q[0])**2 + (de[i][1]-q[1])**2; } if(d < md){ md = d; melhor = o; } }
  return para.map((_,i)=>para[(i+melhor) % MT_MF_N]);
}
const _mfD = pts=>'M' + pts.map(p=>p[0].toFixed(2) + ' ' + p[1].toFixed(2)).join('L') + 'Z';
function _mtMorfo(path){
  let atual = null, raf = 0;
  const reduz = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  return {
    para(k, dur){
      const alvo0 = _mfForma(k); cancelAnimationFrame(raf);
      if(!atual || reduz){ atual = alvo0.map(p=>p.slice()); path.setAttribute('d', _mfD(atual)); return; }
      const de = atual.map(p=>p.slice()), alvo = _mfAlinha(de, alvo0), t0 = performance.now(), D = dur || 900;
      const passo = (agora)=>{
        const x = Math.min(1, (agora - t0)/D); const e = x < .5 ? 4*x*x*x : 1 - Math.pow(-2*x + 2, 3)/2;   // easeInOutCubic
        atual = de.map((p,i)=>[p[0] + (alvo[i][0]-p[0])*e, p[1] + (alvo[i][1]-p[1])*e]);
        path.setAttribute('d', _mfD(atual)); if(x < 1) raf = requestAnimationFrame(passo);
      };
      raf = requestAnimationFrame(passo);
    },
    parar(){ cancelAnimationFrame(raf); }
  };
}
// objeto de cada etapa, pelo tipo real da etapa; sem repetir o anterior
const MT_MF_LIFT = { '🎯':'anilha', '🏋️':'halter', '📅':'ficha', '🧠':'kettlebell', '📊':'barra', '🧩':'anilha' };
const MT_MF_RUN = { '🎯':'pino', '🏃':'tenis', '🛣️':'pista', '📅':'cronometro', '🏁':'pino', '🧩':'coracao' };
const MT_MF_RESERVA = { lift:['anilha','halter','barra','kettlebell','ficha'], run:['pino','tenis','pista','cronometro','coracao'] };
function _mtFormasDasEtapas(mod, vis){
  const T = mod === 'run' ? MT_MF_RUN : MT_MF_LIFT; const usadas = []; let ant = null;
  return vis.map(s=>{
    const e = _mtSemVS(s && s.emo); if(e === _mtSemVS('✅')) return 'm';
    let k = (Object.keys(T).find(x=>_mtSemVS(x) === e) && T[Object.keys(T).find(x=>_mtSemVS(x) === e)]) || null;
    if(!k || k === ant) k = MT_MF_RESERVA[mod].find(f=>f !== ant && !usadas.includes(f)) || MT_MF_RESERVA[mod].find(f=>f !== ant);
    usadas.push(k); ant = k; return k;
  });
}
const MT_MONTA_PASSO = 1700, MT_MONTA_FINAL = 2600, MT_MONTA_LIMITE = 25000;
if(typeof window.runBuildingScreen === 'function'){
  const _buildRC17 = window.runBuildingScreen;
  window.runBuildingScreen = function(m, steps, done, opts){
    const mod = m === 'run' ? 'run' : 'lift';
    const vis = _mtEtapasVisiveis(steps);
    let baseFim = false, meuFim = false, entregue = false, argsFim = [], ctxFim = null;
    let ov = null;
    const entrega = ()=>{
      if(entregue || !baseFim || !meuFim) return; entregue = true;
      if(ov){ ov.classList.add('mf-sai'); setTimeout(()=>{ try{ ov.remove(); }catch(e){} }, 520); }
      window.__mtPlanoNovo = Date.now();   // a entrada da tela de treinos (parte 43) conta a partir de agora
      try{ if(typeof done === 'function') done.apply(ctxFim, argsFim); }catch(e){ console.log('montagem (fim):', e); if(typeof mtMontagemErro === 'function') mtMontagemErro(m, e); }
    };
    const fimBase = function(){ baseFim = true; ctxFim = this; argsFim = arguments; entrega(); };
    const r = _buildRC17.call(this, m, steps, fimBase, opts);
    try{
      // a tela base segue funcionando (etapas, tempos, fim) mas fica invisível: a Metamorfose fica por cima
      const base = document.getElementById('building-ov'); if(base) base.classList.add('mf-base');
      document.querySelectorAll('#mt-monta-ov').forEach(e=>e.remove());
      ov = document.createElement('div'); ov.id = 'mt-monta-ov'; ov.className = 'mf mf-' + mod; ov.setAttribute('role', 'status'); ov.setAttribute('aria-live', 'polite');
      const formas = _mtFormasDasEtapas(mod, vis);
      ov.innerHTML = `<div class="mf-box">
        <div class="mf-cab"><span class="mf-marca">METATREINO</span><span class="mf-tag">${mod === 'run' ? 'Plano de corrida' : 'Plano de musculação'}</span></div>
        <div class="mf-palco"><div class="mf-halo"></div><svg viewBox="-8 -8 116 116" class="mf-svg" aria-hidden="true"><circle class="mf-orbita" cx="50" cy="50" r="56"/><path class="mf-forma" d=""/></svg></div>
        <div class="mf-txt"><div class="mf-fase"></div><div class="mf-real"></div></div>
        <div class="mf-pontos">${vis.map(()=>'<i></i>').join('')}</div>
        <div class="mf-fim"><div class="mf-fim-nome">METATREINO</div><div class="mf-fim-t">${mod === 'run' ? 'Seu plano de corrida está pronto' : 'Sua ficha está pronta'}</div><div class="mf-fim-r">${mtEsc(_mtResumoPlano(mod))}</div></div>
      </div>`;
      document.body.appendChild(ov); requestAnimationFrame(()=>ov.classList.add('on'));
      const morfo = _mtMorfo(ov.querySelector('.mf-forma'));
      const fase = ov.querySelector('.mf-fase'), real = ov.querySelector('.mf-real'), pontos = [...ov.querySelectorAll('.mf-pontos i')];
      const troca = (el, html)=>{ el.classList.remove('mf-entra'); void el.offsetWidth; el.innerHTML = html; el.classList.add('mf-entra'); };
      const mostra = i=>{
        const s = vis[i] || {}; const ultimo = i === vis.length - 1;
        morfo.para(formas[i] || 'm', i === 0 ? 0 : 950);
        troca(fase, mtEsc(_mtFaseDe(mod, s))); troca(real, String(s.txt || ''));   // texto real da etapa (vem do app)
        pontos.forEach((p,j)=>{ p.classList.toggle('ok', j < i); p.classList.toggle('now', j === i); });
        if(ultimo){
          setTimeout(()=>{ ov.classList.add('mf-pronto'); pontos.forEach(p=>{ p.classList.add('ok'); p.classList.remove('now'); }); }, 1050);
          setTimeout(()=>{ meuFim = true; entrega(); }, MT_MONTA_FINAL + 1050);
        } else setTimeout(()=>mostra(i + 1), MT_MONTA_PASSO);
      };
      if(vis.length) mostra(0); else { meuFim = true; }
      // nunca fica preso: entrega o fim no limite, aconteça o que acontecer
      setTimeout(()=>{ baseFim = true; meuFim = true; entrega(); }, MT_MONTA_LIMITE);
    }catch(e){ console.log('montagem (metamorfose):', e); meuFim = true; entrega(); }
    return r;
  };
}
// operações demoradas em geral: etapas reais informadas por quem chama
function mtEtapasAbrir(titulo, op){
  op = op || {};
  let ov = document.getElementById('mt-etapas-ov'); if(ov) ov.remove();
  ov = document.createElement('div'); ov.id = 'mt-etapas-ov'; ov.className = 'mt-etapas mt-build'; ov.setAttribute('role', 'status'); ov.setAttribute('aria-live', 'polite');
  ov.innerHTML = `<div class="mb-box"><div class="et-cena">${MT_ETAPAS_CENA}</div><div class="mb-marca">METATREINO</div><div class="mb-t">${mtEsc(titulo)}</div>
    <div class="et-linha"><span class="et-tx"></span></div><div class="et-acoes" hidden><button type="button" class="btn btn-outline">Fechar</button></div></div>`;
  document.body.appendChild(ov); requestAnimationFrame(()=>ov.classList.add('on'));
  const tx = ()=>ov.querySelector('.et-tx'); const box = ov.querySelector('.mb-box');
  let n = 0, total = op.total || 0, fechado = false;
  const fecha = (atraso)=>setTimeout(()=>{ if(fechado) return; fechado = true; ov.classList.remove('on'); setTimeout(()=>ov.remove(), 280); }, atraso || 0);
  const troca = (t)=>{ const el = tx(); if(!el) return; el.classList.remove('et-entra'); void el.offsetWidth; el.textContent = t; el.classList.add('et-entra'); };
  const ctl = {
    passo(t){ if(fechado) return; n++; troca(t); const p = total ? Math.min(95, n/(total+1)*100) : Math.min(90, n*25); box.style.setProperty('--et-p', p); },
    fim(t){ if(fechado) return; box.style.setProperty('--et-p', 100); ov.classList.add('et-cume'); if(t) troca(t); fecha(t ? 700 : 150); },
    erro(t){ if(fechado) return; ov.classList.add('et-erro'); troca(t || 'Não foi possível concluir.'); const a = ov.querySelector('.et-acoes'); a.hidden = false; a.querySelector('button').onclick = ()=>fecha(0); clearTimeout(prazo); },
    fechar(){ fecha(0); }
  };
  const prazo = setTimeout(()=>ctl.erro('Isso está demorando mais que o normal. Confira a internet e tente de novo.'), op.prazo || 40000);
  const _fim = ctl.fim, _fechar = ctl.fechar; ctl.fim = t=>{ clearTimeout(prazo); _fim(t); }; ctl.fechar = ()=>{ clearTimeout(prazo); _fechar(); };
  if(op.primeiro) ctl.passo(op.primeiro);
  return ctl;
}
// relatório em PDF: as mesmas mensagens do gerador viram as etapas
if(typeof window.arqGerarPDF === 'function'){
  const _pdfRC17 = window.arqGerarPDF;
  window.arqGerarPDF = async function(){
    const st = document.getElementById('pdf-status');
    const lift = document.getElementById('pdf-lift'), run = document.getElementById('pdf-run');
    if(!(lift && lift.checked) && !(run && run.checked)) return _pdfRC17.apply(this, arguments);   // validação de sempre, sem tela de espera
    const E = mtEtapasAbrir('Preparando seu relatório', { total:3, primeiro:'Reunindo seus treinos do período' });
    let obs = null;
    if(st && window.MutationObserver){ obs = new MutationObserver(()=>{ const t = (st.textContent||'').trim(); if(!t) return; if(/não foi possível/i.test(t)) E.erro(t.replace(/^⚠️\s*/, '')); else E.passo(t.replace(/\.\.\.$/, '')); }); obs.observe(st, { childList:true, characterData:true, subtree:true }); }
    try{ const r = await _pdfRC17.apply(this, arguments); if(!document.querySelector('#mt-etapas-ov.et-erro')) E.fim('Relatório pronto'); return r; }
    catch(e){ E.erro('Não foi possível gerar o PDF.'); }
    finally{ if(obs) obs.disconnect(); }
  };
}

// ---------- 3. modalidade do dia na abertura ----------
function mtModalidadeDoDia(){
  const L = typeof mtHojeModalidade === 'function' ? mtHojeModalidade('lift') : null;
  const R = typeof mtHojeModalidade === 'function' ? mtHojeModalidade('run') : null;
  const tem = o=>!!(o && o.w && (o.st === 'hoje' || o.st === 'feito'));
  const l = tem(L), r = tem(R);
  if(l) return 'lift';            // só musculação, ou as duas: musculação primeiro
  if(r) return 'run';
  return null;                    // dia sem treino de nenhuma: não é "descanso geral" inventado, só não sugere
}
function mtModalidadeAbertura(){
  try{
    if(!state || !state.modules || !(state.modules.lift && state.modules.lift.plan) || !(state.modules.run && state.modules.run.plan)) return;
    state.prefs = state.prefs || {};
    if(state.prefs.modAuto === false) return;
    const hoje = chaveDia(new Date());
    if(mtLS('mt_mod_sugerida') === hoje) return;
    mtLS('mt_mod_sugerida', hoje);
    if(state.prefs.modManualEm === hoje) return;                       // trocou à mão hoje
    if(typeof restTimerInt !== 'undefined' && restTimerInt != null) return;
    if(((state.modules.lift.plan.workouts)||[]).some(w=>(w.exercises||[]).some(ex=>typeof mtTemSeriesAbertasHoje === 'function' && mtTemSeriesAbertasHoje(ex.id)))) return;   // treino em andamento
    const alvo = mtModalidadeDoDia() || (['lift','run'].includes(state.prefs.modManual) ? state.prefs.modManual : null);
    if(alvo && alvo !== state.active && state.modules[alvo] && state.modules[alvo].plan){ state.active = alvo; window.__mtModSugerida = alvo; }
  }catch(e){ console.log('modalidade do dia:', e); }
}
mtGancho('bootAfterAuth', { antes(){ mtModalidadeAbertura(); } });
// o login pode terminar antes do app-plus.js acabar de carregar (RC 9): nesse caso a abertura já passou — aplica agora
try{ if(window.__mtOk && state && state.user && state.user.profile && state.user.profile.quiz_done){ const antes = state.active; mtModalidadeAbertura(); if(state.active !== antes){ const t = (state.ui && state.ui.tab) || 'home'; if(t === 'home' && !document.querySelector('#modal-back.on')) (typeof goTabSemSalvar === 'function' ? goTabSemSalvar('home') : goTab('home')); } } }catch(e){ console.log('modalidade do dia (tardia):', e); }
mtGancho('switchModule', { depois(to){ try{ state.prefs = state.prefs || {}; state.prefs.modManual = to; state.prefs.modManualEm = chaveDia(new Date()); saveData(); }catch(e){} } });
function mtModAutoLigar(on){ state.prefs = state.prefs || {}; state.prefs.modAuto = !!on; saveData(); toast(on ? 'O app abre na modalidade que você tem hoje.' : 'O app abre na última modalidade que você escolheu.'); }
mtGancho('renderProfile', { depois(){
  try{
    if(document.getElementById('pf-modauto-row')) return;
    if(!(state.modules.lift && state.modules.lift.plan && state.modules.run && state.modules.run.plan)) return;
    const ref = document.getElementById('pf-cargaextra-row') || document.querySelector('#scr-profile .list-row'); if(!ref) return;
    const on = !(state.prefs && state.prefs.modAuto === false);
    const el = document.createElement('label'); el.id = 'pf-modauto-row'; el.className = 'pf-toggle-row';
    el.innerHTML = `<span><b>Abrir na modalidade do dia</b><small>Corrida nos dias de corrida; musculação nos dias de musculação (ou quando há as duas).</small></span><input type="checkbox" ${on?'checked':''} onchange="mtModAutoLigar(this.checked)">`;
    ref.after(el);
  }catch(e){}
}});

// ---------- 4. aniversário ----------
const BDAY2_COM = [
  n=>`${n} no MetaTreino. Que o novo ciclo venha com saúde e boas conquistas.`,
  n=>`Um ano novo começa hoje — e você chega nele com ${n}.`,
  n=>`${n} até aqui. Hoje o melhor treino é comemorar.`,
  n=>`Mais um ano, ${n} e muita estrada pela frente.`,
  n=>`Parabéns pelos ${n}. Que este ano seja leve e forte.`
];
const BDAY2_SEM = [
  ()=>'Que o novo ciclo venha com saúde e disposição.',
  ()=>'Um ano novo começa hoje. Bom momento para cuidar de você.',
  ()=>'Hoje o melhor treino é comemorar.',
  ()=>'Que este ano seja leve, saudável e cheio de conquistas.',
  ()=>'Feliz novo ciclo. O seu plano está pronto quando você quiser.'
];
const BDAY2_ARTE = `<svg viewBox="0 0 64 64" class="bd2-arte" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">
  <circle cx="32" cy="32" r="27" class="bd2-anel"/>
  <path d="M20 46h24M22 46V36a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v10"/><path d="M22 40c2 1.5 4 1.5 6.7 0s4.6-1.5 6.6 0 4.6 1.5 6.7 0"/>
  <path d="M32 34v-5"/><path class="bd2-chama" d="M32 26.4c-1.3-1.1-1.3-2.6 0-4.3 1.3 1.7 1.3 3.2 0 4.3z"/>
  <path class="bd2-brilho b1" d="M16 18l1 2.2 2.2 1-2.2 1L16 24.4l-1-2.2-2.2-1 2.2-1z"/><path class="bd2-brilho b2" d="M48 14l.8 1.7 1.7.8-1.7.8-.8 1.7-.8-1.7-1.7-.8 1.7-.8z"/><path class="bd2-brilho b3" d="M50 40l.7 1.4 1.4.7-1.4.7-.7 1.4-.7-1.4-1.4-.7 1.4-.7z"/>
</svg>`;
window.mtAniversarioDesenha = function(){
  try{
    const card = $('card-birthday'); if(!card || card.classList.contains('hidden')) return;
    const prof = state.user && state.user.profile;
    const nome = String((prof && prof.nickname) || (state.user && state.user.name) || '').trim().split(/\s+/)[0] || 'atleta';
    const total = mtHist().length;
    const i = new Date().getFullYear() % 5;
    const n = `${total} ${total === 1 ? 'treino registrado' : 'treinos registrados'}`;
    const msg = total > 0 ? BDAY2_COM[i](n) : BDAY2_SEM[i]();
    const chave = nome + '|' + msg;
    if(card.dataset.bd2 === chave) return;
    card.dataset.bd2 = chave; card.className = 'card bd2-card'; card.removeAttribute('style');
    card.innerHTML = `${BDAY2_ARTE}<div class="bd2-tx"><small>Hoje é o seu dia</small><b>Feliz aniversário, <span>${mtEsc(nome)}</span></b><p id="bday-msg">${mtEsc(msg.charAt(0).toUpperCase() + msg.slice(1))}</p></div>`;
  }catch(e){ console.log('aniversário (RC 18):', e); }
};

// ---------- 5. frase do dia mais alta (padrão) ----------
try{ if(Array.isArray(INICIO_ORDEM_PADRAO) && INICIO_ORDEM_PADRAO[0] !== 'frase'){ const i = INICIO_ORDEM_PADRAO.indexOf('frase'); if(i > 0){ INICIO_ORDEM_PADRAO.splice(i, 1); INICIO_ORDEM_PADRAO.unshift('frase'); } } }catch(e){}

// ---------- CSS ----------
(function(){ if(document.getElementById('rc18-e3-css')) return; const s = document.createElement('style'); s.id = 'rc18-e3-css';
s.textContent = `
/* abertura */
#mt-abertura{position:fixed;inset:0;z-index:100000;display:grid;place-items:center;background:var(--bg,#0b0e12);transition:opacity .6s ease}
#mt-abertura.ab-sai{opacity:0;pointer-events:none}
#mt-abertura.ab-sai .ab-cena{transform:scale(1.03);transition:transform .6s ease}
#mt-abertura.ab-espera .ab-marca{animation:abRespira 1.6s ease-in-out infinite}
#mt-abertura .ab-cena{width:min(78vw,360px);display:grid;justify-items:center;gap:14px;animation:abFundo .5s ease-out both}
#mt-abertura .ab-svg{width:100%;height:auto;overflow:visible}
.ab-serra{fill:color-mix(in srgb,var(--text,#fff) 6%,var(--bg,#0b0e12));stroke:none}
.ab-mont{fill:color-mix(in srgb,var(--text,#fff) 11%,var(--bg,#0b0e12));stroke:color-mix(in srgb,var(--text,#fff) 40%,transparent);stroke-width:1.4}
.ab-neve{fill:color-mix(in srgb,var(--text,#fff) 30%,transparent);stroke:none}
.ab-frente{fill:color-mix(in srgb,var(--text,#fff) 8%,var(--bg,#0b0e12));stroke:none}
.ab-mastro{stroke:var(--primary,#ff6a2b);stroke-width:1.6}
.ab-pano{fill:var(--primary,#ff6a2b);stroke:none}
.ab-m{stroke:var(--bg,#0b0e12);stroke-width:1.3}
#mt-abertura .ab-serra{animation:abSobe .6s .2s ease-out both}
#mt-abertura .ab-mont{stroke-dasharray:100;stroke-dashoffset:100;fill-opacity:0;animation:abDesenha .85s .3s ease-in-out forwards,abEnche .5s .95s ease-out forwards}
#mt-abertura .ab-neve,#mt-abertura .ab-frente{animation:abSobe .5s 1s ease-out both}
#mt-abertura .ab-mastro{stroke-dasharray:100;stroke-dashoffset:100;animation:abDesenha .4s 1.3s ease-out forwards}
#mt-abertura .ab-band{transform-box:fill-box;transform-origin:0 50%;animation:abBandeira .5s 1.65s cubic-bezier(.2,.8,.3,1.2) both}
#mt-abertura .ab-m{stroke-dasharray:100;stroke-dashoffset:100;animation:abDesenha .45s 2.05s ease-out forwards}
#mt-abertura .ab-marca{font:800 12px/1 Outfit,system-ui,sans-serif;letter-spacing:.32em;color:var(--text-dim,#aab);animation:abSobe .6s .9s ease-out both;padding-left:.32em}
@keyframes abFundo{from{opacity:0}to{opacity:1}}
@keyframes abSobe{from{opacity:0;transform:translateY(4px)}to{opacity:1;transform:none}}
@keyframes abDesenha{to{stroke-dashoffset:0}}
@keyframes abEnche{to{fill-opacity:1}}
@keyframes abBandeira{from{transform:scaleX(0);opacity:0}to{transform:none;opacity:1}}
@keyframes abRespira{0%,100%{opacity:1}50%{opacity:.55}}
/* montagem do plano — "Metamorfose" (RC 18, ajuste 2): um traço contínuo que vira cada objeto do esporte */
#building-ov.mf-base{opacity:0!important;pointer-events:none!important}
#mt-monta-ov{position:fixed;inset:0;z-index:9600;display:grid;place-items:center;padding:24px 20px calc(24px + env(safe-area-inset-bottom,0px));
  background-color:var(--bg,#0b0e12);background-image:radial-gradient(90% 55% at 50% 38%,rgba(var(--primary-rgb,255,106,43),.10),transparent 70%);opacity:0;transition:opacity .45s ease}
#mt-monta-ov.on{opacity:1}
#mt-monta-ov.mf-sai{opacity:0;transition:opacity .5s ease}
.mf-box{position:relative;width:min(90vw,380px);display:grid;justify-items:center;text-align:center;gap:18px}
.mf-cab{display:flex;flex-direction:column;align-items:center;gap:6px}
.mf-marca{font:800 11.5px/1 Outfit,system-ui,sans-serif;letter-spacing:.38em;padding-left:.38em;color:var(--text-strong,#fff)}
.mf-tag{font:600 12px/1 Outfit,system-ui,sans-serif;letter-spacing:.04em;color:var(--text-mute,#889)}
.mf-palco{position:relative;width:min(56vw,220px);aspect-ratio:1;display:grid;place-items:center}
.mf-halo{position:absolute;inset:12%;border-radius:50%;background:radial-gradient(circle,rgba(var(--primary-rgb,255,106,43),.18),transparent 68%);animation:mfRespira 3.4s ease-in-out infinite}
.mf-svg{position:relative;width:100%;height:100%;overflow:visible}
.mf-orbita{fill:none;stroke:color-mix(in srgb,var(--text,#fff) 12%,transparent);stroke-width:.6;stroke-dasharray:1.2 5.2;transform-origin:50px 50px;animation:mfGira 24s linear infinite}
.mf-forma{fill:rgba(var(--primary-rgb,255,106,43),.07);stroke:var(--primary,#ff6a2b);stroke-width:2.4;stroke-linejoin:round;stroke-linecap:round;filter:drop-shadow(0 0 6px rgba(var(--primary-rgb,255,106,43),.35));transition:fill .8s ease}
.mf-pronto .mf-forma{fill:var(--primary,#ff6a2b)}
.mf-txt{min-height:92px;display:grid;align-content:start;gap:8px}
.mf-fase{font:800 21px/1.2 Outfit,system-ui,sans-serif;letter-spacing:-.01em;color:var(--text-strong,#fff)}
.mf-real{font-size:14px;line-height:1.45;color:var(--text-dim,#aab);max-width:32ch;margin:0 auto}
.mf-real b{color:var(--text,#eee);font-weight:700}
.mf-entra{animation:mfEntra .55s cubic-bezier(.2,.7,.2,1) both}
.mf-real.mf-entra{animation-delay:.1s}
.mf-pontos{display:flex;gap:8px}
.mf-pontos i{width:7px;height:7px;border-radius:50%;background:color-mix(in srgb,var(--text,#fff) 16%,transparent);transition:all .4s ease}
.mf-pontos i.ok{background:var(--primary,#ff6a2b)}
.mf-pontos i.now{width:22px;border-radius:4px;background:var(--primary,#ff6a2b)}
/* assinatura final: o M se preenche, os textos da etapa saem e o nome se fecha */
.mf-fim{position:absolute;left:0;right:0;bottom:0;display:grid;gap:8px;justify-items:center;opacity:0;transform:translateY(8px);transition:opacity .6s ease .25s,transform .6s ease .25s;pointer-events:none}
.mf-fim-nome{font:800 24px/1 Outfit,system-ui,sans-serif;letter-spacing:.8em;padding-left:.8em;color:var(--text-strong,#fff);transition:letter-spacing 1.1s cubic-bezier(.2,.7,.2,1) .2s,padding-left 1.1s cubic-bezier(.2,.7,.2,1) .2s}
.mf-fim-t{font:700 15px/1.3 Outfit,system-ui,sans-serif;color:var(--primary-2,var(--primary))}
.mf-fim-r{font-size:13px;color:var(--text-dim,#aab)}
.mf-pronto .mf-txt,.mf-pronto .mf-pontos{opacity:0;transform:translateY(-6px);transition:opacity .4s ease,transform .4s ease}
.mf-pronto .mf-fim{opacity:1;transform:none}
.mf-pronto .mf-fim-nome{letter-spacing:.3em;padding-left:.3em}
.mf-pronto .mf-orbita{stroke:rgba(var(--primary-rgb,255,106,43),.35)}
@keyframes mfEntra{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:none}}
@keyframes mfGira{to{transform:rotate(360deg)}}
@keyframes mfRespira{0%,100%{opacity:.7;transform:scale(.96)}50%{opacity:1;transform:scale(1.04)}}
@media (max-height:640px){.mf-palco{width:min(44vw,170px)}.mf-box{gap:12px}.mf-fase{font-size:19px}}
@media (prefers-reduced-motion:reduce){.mf-entra,.mf-halo,.mf-orbita,#mt-abertura.ab-espera .ab-marca{animation:none}.mf-fim-nome{transition:none}}
/* bandeira do Início com M */
#app-deco .c-bandm,.c-bandm{stroke:var(--bg,#0b0e12);fill:none}
/* carregamento por etapas */
.mt-etapas .mb-list li{display:none}
.mt-etapas .mb-list li.now{display:flex;animation:etEntra .35s ease-out both}
.mt-etapas .mb-list{min-height:46px;margin:10px 0 0}
.mt-etapas .mb-list li.now{opacity:1!important;color:var(--text-strong,#fff)!important;justify-content:center;text-align:center}
.mt-etapas .mb-list li.now .mb-tx{font-size:15px;line-height:1.35;color:var(--text-strong,#fff);opacity:1}
.mt-etapas .mb-list li.now .mb-ck{display:none}
.mt-etapas .mb-anel,.mt-etapas .mb-spin{display:none}
.mt-etapas .mb-s{display:none}
.mt-etapas .et-cena{width:min(64vw,260px);margin:0 auto 6px}
.mt-etapas .et-svg{width:100%;height:auto;overflow:visible}
.et-trilha{stroke:color-mix(in srgb,var(--text,#fff) 25%,transparent);stroke-width:1.6;stroke-dasharray:1.5 5}
.et-trilha-feita{stroke:var(--primary,#ff6a2b);stroke-width:2.2;stroke-dasharray:100;stroke-dashoffset:calc(100 - var(--et-p,0));transition:stroke-dashoffset .6s ease}
.mt-etapas .et-band{transform-box:fill-box;transform-origin:0 50%;transform:scaleX(0);opacity:0;transition:transform .4s cubic-bezier(.2,.8,.3,1.2),opacity .3s}
.mt-etapas.et-cume .et-band,.mt-etapas.mb-pronto .et-band{transform:none;opacity:1}
#mt-etapas-ov{position:fixed;inset:0;z-index:9500;display:grid;place-items:center;background:color-mix(in srgb,var(--bg,#0b0e12) 94%,transparent);opacity:0;transition:opacity .25s}
#mt-etapas-ov.on{opacity:1}
#mt-etapas-ov .mb-box{width:min(88vw,360px);text-align:center;padding:22px 18px}
#mt-etapas-ov .mb-marca{font:800 11px/1 Outfit,system-ui,sans-serif;letter-spacing:.3em;color:var(--text-mute);margin:6px 0 10px}
#mt-etapas-ov .mb-t{font-weight:800;font-size:18px;color:var(--text-strong)}
.et-linha{min-height:44px;margin-top:10px;color:var(--text-dim);font-size:15px;line-height:1.35}
.et-tx.et-entra{display:inline-block;animation:etEntra .35s ease-out both}
.et-erro .et-linha{color:var(--danger-soft,#f87171)}
.et-acoes{margin-top:12px}
@keyframes etEntra{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}
/* aniversário */
.bd2-card{display:flex;align-items:center;gap:14px;padding:12px 14px;border:1px solid rgba(var(--primary-rgb),.35);background:linear-gradient(110deg,rgba(var(--primary-rgb),.12),transparent 70%)}
.bd2-arte{flex:0 0 auto;width:52px;height:52px;color:var(--primary-2,var(--primary))}
.bd2-anel{stroke-opacity:.35}
.bd2-chama{fill:currentColor;stroke:none}
.bd2-brilho{fill:currentColor;stroke:none;opacity:.8;transform-box:fill-box;transform-origin:center;animation:bdBrilho 1.6s ease-in-out 3 both}
.bd2-brilho.b2{animation-delay:.4s}.bd2-brilho.b3{animation-delay:.8s}
.bd2-tx{min-width:0}
.bd2-tx small{display:block;font-size:11px;font-weight:700;letter-spacing:.12em;text-transform:uppercase;color:var(--text-mute)}
.bd2-tx b{display:block;font-size:16px;line-height:1.25;color:var(--text-strong);margin-top:2px}
.bd2-tx b span{color:var(--primary-2,var(--primary))}
.bd2-tx p{margin:3px 0 0;font-size:13px;line-height:1.4;color:var(--text-dim)}
@keyframes bdBrilho{0%,100%{opacity:.25;transform:scale(.75)}50%{opacity:1;transform:scale(1)}}
/* frase do dia: mais alta e compacta (quem organizou o Início mantém a própria ordem: regra com !important da parte 28) */
#scr-home .wrap > .quote{order:10;padding:10px 14px;margin-bottom:10px}
#scr-home .quote .quote-txt{font-size:14px;line-height:1.4;margin-top:3px}
#scr-home .quote .quote-label{font-size:10px}
.pf-toggle-row{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:12px 14px;border-radius:14px;background:var(--surface);border:1px solid var(--border);margin:8px 0}
.pf-toggle-row small{display:block;color:var(--text-mute);font-size:12px;line-height:1.35;margin-top:2px}
.pf-toggle-row input{flex:0 0 auto;width:20px;height:20px}
@media (prefers-reduced-motion:reduce){.mt-etapas .mb-list li.now,.et-tx.et-entra,.bd2-brilho{animation:none}.et-trilha-feita,.mt-etapas .et-band{transition:none}}
`; document.head.appendChild(s); })();
Object.assign(window, { mtAbertura, mtEtapasAbrir, mtModalidadeDoDia, mtModalidadeAbertura, mtModAutoLigar });
