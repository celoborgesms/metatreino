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
const MT_ABERTURA_ANIM = 2300, MT_ABERTURA_MAX = 9000;
function _mtAppPronto(){ try{ return !!window.__mtOk && !document.documentElement.classList.contains('restaurando'); }catch(e){ return true; } }
// RC 36.20: a cena nasce no index.html (primeiro quadro). Aqui ficam só o tempo e a saída. Se ela não existir, é porque
// não era para aparecer (mesma sessão, "reduzir movimento" ou descanso em andamento).
function mtAbertura(){
  const ov = document.getElementById('mt-abertura'); if(!ov) return null;
  if(document.getElementById('mt-diag')){ ov.remove(); return null; }
  const ja = Math.max(0, performance.now() - (+ov.dataset.ini || performance.now())), t0 = Date.now() - ja; let terminou = false;
  const sai = ()=>{ if(!ov.isConnected || ov.classList.contains('ab-sai')) return; ov.classList.add('ab-sai'); setTimeout(()=>ov.remove(), 650); };
  ov.addEventListener('pointerdown', ()=>{ if(terminou) sai(); });       // durante a animação, o toque não corta
  const confere = ()=>{
    if(!ov.isConnected || ov.classList.contains('ab-sai')) return;
    if(_mtAppPronto() || Date.now() - t0 >= MT_ABERTURA_MAX) return sai();
    ov.classList.add('ab-espera'); setTimeout(confere, 150);              // ainda carregando: espera o carregamento real
  };
  setTimeout(()=>{ terminou = true; confere(); }, Math.max(0, MT_ABERTURA_ANIM - ja));
  setTimeout(()=>{ if(ov.isConnected) ov.remove(); }, MT_ABERTURA_MAX + 1500);   // nunca fica na frente
  return ov;
}
// a bandeira do Início ganha o mesmo "M"
try{ if(typeof CENA === 'object' && CENA.bandeira && !/c-bandm/.test(CENA.bandeira)) CENA.bandeira += '<path class="c-bandm" d="M339.2 17.6v-5.2l2.9 3.4 2.9-3.4v5.2" stroke-width="1.3"/>'; }catch(e){}
mtAbertura();

// ---------- 2. carregamentos por etapas ----------
// RC 36.21: a montanha do tema (fundo em CSS) com a trilha até o cume; a bandeira aparece no fim
const MT_ETAPAS_CENA = `<svg viewBox="0 0 440 270" class="et-svg" aria-hidden="true" fill="none" stroke-linecap="round" stroke-linejoin="round">
  <path class="et-trilha" d="M90 223 165 217 126 192 210 180 230 149 268 126 250 88 258 37"/><path class="et-trilha-feita" pathLength="100" d="M90 223 165 217 126 192 210 180 230 149 268 126 250 88 258 37"/>
  <g class="et-band"><path d="M258 37V-8" stroke="#fff" stroke-width="3"/><path d="M259 -8h38l-9 12 9 12h-38z" fill="var(--primary)"/></g>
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
//  • RC 36.22: quando o traço fecha, o objeto ganha volume, luz e material (metamorfose/*.webp, geradas por fonte/arte/metamorfose.py).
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
  halter: ()=>[[6,22],[16,22],[16,30],[23,30],[23,40],[27,40],[27,45.5],[73,45.5],[73,40],[77,40],[77,30],[84,30],[84,22],[94,22],[94,78],[84,78],[84,70],[77,70],[77,60],[73,60],[73,54.5],[27,54.5],[27,60],[23,60],[23,70],[16,70],[16,78],[6,78]],
  barra: ()=>[[2,47],[10,47],[10,40],[14,40],[14,24],[22,24],[22,30],[27,30],[27,40],[31,40],[31,47.5],[69,47.5],[69,40],[73,40],[73,30],[78,30],[78,24],[86,24],[86,40],[90,40],[90,47],[98,47],[98,53],[90,53],[90,60],[86,60],[86,76],[78,76],[78,70],[73,70],[73,60],[69,60],[69,52.5],[31,52.5],[31,60],[27,60],[27,70],[22,70],[22,76],[14,76],[14,60],[10,60],[10,53],[2,53]],
  kettlebell: ()=>[..._mfArco(50,62,27,-60,240,36), [35,30], ..._mfArco(50,30,15,180,360,16), [63.5,38.6]],
  ficha: ()=>[[40,16],[40,11],[60,11],[60,16], ..._mfRet(22,16,78,90,7).slice(0)],
  pino: ()=>[..._mfArco(50,38,26,150,390,40), [50,92]],
  tenis: ()=>[[10,74],[8,66],[8,56],[9,46],[12,37],[17,36],[24,39],[32,40],[39,36],[44,30],[49,27],[54,30],[58,38],[63,46],[72,51],[84,56],[93,60],[96,66],[94,71],[88,74]],
  pista: ()=>[..._mfArco(30,50,22,90,270,22), ..._mfArco(70,50,22,-90,90,22)],
  cronometro: ()=>[..._mfArco(50,56,30,-80,260,44), [44.8,22],[43,22],[43,15],[57,15],[57,22],[55.2,22]],
  // RC 36.22: termina na marca do app (os dois picos), no lugar da letra M
  m: ()=>[[36.6,48.4],[45.7,61.3],[47.4,62.8],[49.5,63.4],[51.7,63.2],[53.6,62.1],[54.8,60.3],[63.9,38.5],[81,76.9],[82.2,78.5],[83.9,79.6],[85.9,80],[87.9,79.5],[89.5,78.3],[90.6,76.6],[91,74.6],[90.5,72.6],[68.5,23.1],[67.4,21.5],[65.7,20.4],[63.7,20],[61.7,20.4],[60,21.6],[58.9,23.2],[48.8,47.6],[40.5,36],[39,34.6],[37.1,33.8],[35.1,33.9],[33.2,34.8],[31.8,36.3],[9.8,72],[9.1,73.9],[9.2,76],[10,77.8],[11.5,79.2],[13.4,79.9],[15.5,79.8],[17.3,79],[18.7,77.5]]
};
// RC 19: depois que o traço chega na forma, os detalhes internos do objeto se desenham (linhas finas, preenchimentos
// sutis, mostrador com ponteiros) — o objeto fica reconhecível, não uma sombra. Classes: .d = traço que se desenha,
// .fino = traço secundário, .f = preenchimento sutil, .fu = "furo" na cor do fundo, .mf-tx = texto pequeno.
const _mfCk = (x,y)=>`<rect class="f forte" x="${x}" y="${y}" width="3" height="3"/>`;
const _mfPista = r=>`M${30} ${50-r}H70A${r} ${r} 0 0 1 70 ${50+r}H30A${r} ${r} 0 0 1 30 ${50-r}Z`;
const MT_DETALHES = {
  anilha: `<circle class="f" cx="50" cy="50" r="36"/><circle class="d" cx="50" cy="50" r="29"/><circle class="d fino" cx="50" cy="50" r="16.5"/>
    ${[0,120,240].map(a=>`<rect class="d" x="44" y="22.5" width="12" height="5" rx="2.5" transform="rotate(${a} 50 50)"/>`).join('')}
    <text class="mf-tx" x="50" y="75.5" text-anchor="middle">20 KG</text>`,
  halter: `<rect class="f" x="6" y="22" width="10" height="56" rx="1.5"/><rect class="f" x="84" y="22" width="10" height="56" rx="1.5"/>
    <path class="d fino" d="M9.5 26V74M90.5 26V74M19.5 33V67M80.5 33V67"/>
    <path class="d" d="M27 45.5V54.5M73 45.5V54.5"/>
    <path class="d fino" d="M35 47.5v5M39 47.5v5M43 47.5v5M47 47.5v5M53 47.5v5M57 47.5v5M61 47.5v5M65 47.5v5"/>`,
  barra: `<rect class="f" x="14" y="24" width="8" height="52" rx="1.2"/><rect class="f" x="78" y="24" width="8" height="52" rx="1.2"/>
    <path class="d fino" d="M17.5 28V72M82.5 28V72M24.5 33V67M75.5 33V67"/>
    <path class="d" d="M31 47.5V52.5M69 47.5V52.5M6 47V53M94 47V53"/>
    <path class="d fino" d="M38 48.5v3M42 48.5v3M46 48.5v3M54 48.5v3M58 48.5v3M62 48.5v3"/>`,
  kettlebell: `<circle class="f" cx="50" cy="62" r="27"/><path class="fu" d="M41 39V31.5A9 9 0 0 1 59 31.5V39Z"/><path class="d" d="M41 39V31.5A9 9 0 0 1 59 31.5V39"/>
    <path class="d fino" d="M32 60A18 18 0 0 1 41 46"/><path class="d" d="M38 88.5H62"/>
    <text class="mf-tx" x="50" y="70" text-anchor="middle">16 KG</text>`,
  ficha: `<rect class="f" x="22" y="16" width="56" height="74" rx="7"/><rect class="d" x="38" y="7.5" width="24" height="10" rx="3"/><circle class="fu" cx="50" cy="11" r="1.6"/>
    <path class="d" d="M30 26.5H70"/>
    ${[0,1,2,3].map(i=>{ const y = 38 + i*13; return `<rect class="d" x="30" y="${y-4}" width="8" height="8" rx="1.6"/>${i<2?`<path class="d" d="M31.6 ${y} l2 2.2 3.4-4.2"/>`:''}<path class="d fino" d="M43 ${y-1.5}h${i%2?20:26}M43 ${y+2}h${i%2?12:16}"/>`; }).join('')}`,
  pino: `<circle class="f" cx="50" cy="38" r="26"/><circle class="fu" cx="50" cy="38" r="15"/><circle class="d fino" cx="50" cy="38" r="15"/>
    <path class="d" d="M44 49V27"/><rect class="d" x="44" y="27" width="12" height="9"/>${_mfCk(44,27)}${_mfCk(50,27)}${_mfCk(47,30)}${_mfCk(53,30)}${_mfCk(44,33)}${_mfCk(50,33)}
    <path class="d fino" d="M40 92h20"/>`,
  tenis: `<path class="f" d="M10 74 8 66 8 56 9 46 12 37 17 36 24 39 32 40 39 36 44 30 49 27 54 30 58 38 63 46 72 51 84 56 93 60 96 66 94 71 88 74Z"/>
    <path class="d" d="M8.5 66C40 67.5 70 67.5 95.5 65.5"/><path class="d fino" d="M16 74v-3.5M24 74v-3.5M32 74v-3.5M40 74v-3.5M48 74v-3.5M56 74v-3.5M64 74v-3.5M72 74v-3.5M80 74v-3.5"/>
    <path class="d" d="M47 33l7 3.5M49 38.5l7 3M52 44l7 2.5M54 33.5l-6 6M56 38l-6 6"/>
    <circle class="d fino" cx="47" cy="33" r="1"/><circle class="d fino" cx="49" cy="38.5" r="1"/><circle class="d fino" cx="52" cy="44" r="1"/>
    <path class="d" d="M12 37l-1.5-6 5 1 1.5 4"/><path class="d fino" d="M14 56C26 55 36 51 44 46M16 61C30 60 42 56 50 50"/><path class="d fino" d="M84 57c-2 3-2 6 0 9"/>`,
  pista: `<path class="f" d="${_mfPista(22)}"/><path class="fu" d="${_mfPista(10)}"/><path class="d fino" d="${_mfPista(16)}"/><path class="d" d="${_mfPista(10)}"/>
    <rect class="f forte" x="47" y="28" width="3" height="3"/><rect class="f forte" x="50" y="31" width="3" height="3"/><rect class="f forte" x="47" y="34" width="3" height="3"/><rect class="f forte" x="50" y="37" width="3" height="3"/>
    <path class="d fino" d="M47 28V40M53 28V40"/>`,
  cronometro: `<circle class="f" cx="50" cy="56" r="30"/><circle class="fu" cx="50" cy="56" r="24"/><circle class="d fino" cx="50" cy="56" r="24"/>
    <path class="d" d="${Array.from({length:12},(_,i)=>{ const a = i*30*Math.PI/180, r1 = i%3 ? 21 : 18.5, r2 = 23; return `M${(50+r1*Math.sin(a)).toFixed(2)} ${(56-r1*Math.cos(a)).toFixed(2)}L${(50+r2*Math.sin(a)).toFixed(2)} ${(56-r2*Math.cos(a)).toFixed(2)}`; }).join('')}"/>
    <path class="d" d="M72 33l4-4"/>
    <line class="mf-pont mf-pont-m" x1="50" y1="56" x2="50" y2="42"/><line class="mf-pont mf-pont-s" x1="50" y1="60" x2="50" y2="36"/><circle class="mf-centro" cx="50" cy="56" r="1.8"/>`,
  m: ''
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
const MT_MF_RUN = { '🎯':'pino', '🏃':'tenis', '🛣️':'pista', '📅':'cronometro', '🏁':'pino', '🧩':'cronometro' };
const MT_MF_RESERVA = { lift:['anilha','halter','barra','kettlebell','ficha'], run:['pino','tenis','pista','cronometro'] };   // RC 19: sem o coração
function _mtFormasDasEtapas(mod, vis){
  const T = mod === 'run' ? MT_MF_RUN : MT_MF_LIFT; const usadas = []; let ant = null;
  return vis.map(s=>{
    const e = _mtSemVS(s && s.emo); if(e === _mtSemVS('✅')) return 'm';
    let k = (Object.keys(T).find(x=>_mtSemVS(x) === e) && T[Object.keys(T).find(x=>_mtSemVS(x) === e)]) || null;
    // RC 20: nunca volta ao primeiro objeto (parecia que a animação recomeçava). Sem objeto próprio ou repetido:
    // um que ainda não apareceu; se todos já apareceram, o mais recente que não seja o atual.
    if(!k || k === ant || usadas.includes(k)) k = MT_MF_RESERVA[mod].find(f=>f !== ant && !usadas.includes(f)) || usadas.slice().reverse().find(f=>f !== ant) || MT_MF_RESERVA[mod].find(f=>f !== ant);
    usadas.push(k); ant = k; return k;
  });
}
const MT_MONTA_PASSO = 2050, MT_MONTA_FINAL = 2600, MT_MONTA_LIMITE = 25000;
// a parte visual, sozinha: usada pela montagem do plano e pela confirmação no Meta Assistente (RC 36.22)
function mtMetamorfose(mod, vis, aoFim){
  document.querySelectorAll('#mt-monta-ov').forEach(e=>e.remove());
  const ov = document.createElement('div'); ov.id = 'mt-monta-ov'; ov.className = 'mf mf-' + mod; ov.setAttribute('role', 'status'); ov.setAttribute('aria-live', 'polite');
  const formas = _mtFormasDasEtapas(mod, vis).map((k, i)=>(vis[i] && vis[i].forma) || k);
  // RC 36.22: o objeto real de cada etapa já vem carregado; se algum não abrir, fica o desenho em linhas de antes
  const fotos = {}; formas.forEach(k=>{ if(k === 'm' || fotos[k]) return; const im = fotos[k] = new Image(); im.src = './metamorfose/' + k + '.webp'; });
  ov.innerHTML = `<i class="mf-monte"></i><div class="mf-box">
    <div class="mf-cab"><span class="mf-marca">METATREINO</span><span class="mf-tag">${mod === 'run' ? 'Plano de corrida' : 'Plano de musculação'}</span></div>
    <div class="mf-palco"><div class="mf-halo"></div><svg viewBox="-8 -8 116 116" class="mf-svg" aria-hidden="true"><circle class="mf-orbita" cx="50" cy="50" r="56"/><path class="mf-forma" d=""/><g class="mf-det"></g></svg></div>
    <div class="mf-txt"><div class="mf-fase"></div><div class="mf-real"></div></div>
    <div class="mf-pontos">${vis.map(()=>'<i></i>').join('')}</div>
    <div class="mf-fim"><div class="mf-fim-nome">METATREINO</div><div class="mf-fim-t">${mod === 'run' ? 'Seu plano de corrida está pronto' : 'Sua ficha está pronta'}</div><div class="mf-fim-r">${mtEsc(_mtResumoPlano(mod))}</div></div>
  </div>`;
  document.body.appendChild(ov); requestAnimationFrame(()=>ov.classList.add('on'));
  const morfo = _mtMorfo(ov.querySelector('.mf-forma'));
  const det = ov.querySelector('.mf-det'); let detT = 0;
  const detalhes = (k, atraso)=>{   // apaga os detalhes do objeto anterior e desenha os do novo quando o traço chega
    clearTimeout(detT); det.classList.remove('on'); ov.classList.remove('mf-obj-on');
    detT = setTimeout(()=>{ const im = fotos[k], real = !!(im && im.complete && im.naturalWidth), maos = k === 'cronometro' ? MT_DETALHES[k].slice(MT_DETALHES[k].indexOf('<line')) : '';
      det.innerHTML = real ? `<image class="mf-obj" href="./metamorfose/${k}.webp" x="-8" y="-8" width="116" height="116"/>` + maos : MT_DETALHES[k] || ''; det.classList.toggle('real', real); det.querySelectorAll('.d').forEach((el,j)=>{ el.setAttribute('pathLength', '1'); el.style.transitionDelay = (j*45) + 'ms'; });
      void det.getBoundingClientRect(); requestAnimationFrame(()=>{ det.classList.add('on'); if(real) ov.classList.add('mf-obj-on'); }); }, atraso);
  };
  const fase = ov.querySelector('.mf-fase'), real = ov.querySelector('.mf-real'), pontos = [...ov.querySelectorAll('.mf-pontos i')];
  const troca = (el, html)=>{ el.classList.remove('mf-entra'); void el.offsetWidth; el.innerHTML = html; el.classList.add('mf-entra'); };
  const mostra = i=>{
    const s = vis[i] || {}; const ultimo = i === vis.length - 1;
    if(i && ov.classList.contains('mf-obj-on')) det.classList.remove('on');
    morfo.para(formas[i] || 'm', i === 0 ? 0 : 900); detalhes(formas[i] || 'm', i === 0 ? 700 : 880);
    troca(fase, mtEsc(s.fase || _mtFaseDe(mod, s))); troca(real, String(s.txt || ''));   // texto real da etapa (vem do app)
    pontos.forEach((p,j)=>{ p.classList.toggle('ok', j < i); p.classList.toggle('now', j === i); });
    if(ultimo){
      // RC 20: o fim é sempre o M — também quando a última etapa não é a de "pronto" (recriar, dor, equipamento)
      if((formas[i] || 'm') !== 'm') setTimeout(()=>{ morfo.para('m', 950); detalhes('m', 0); }, 1050);
      setTimeout(()=>{ ov.classList.add('mf-pronto'); pontos.forEach(p=>{ p.classList.add('ok'); p.classList.remove('now'); }); }, (formas[i] || 'm') !== 'm' ? 2000 : 1050);
      setTimeout(()=>{ try{ aoFim(); }catch(e){} }, MT_MONTA_FINAL + ((formas[i] || 'm') !== 'm' ? 2000 : 1050));
    } else setTimeout(()=>mostra(i + 1), MT_MONTA_PASSO);
  };
  mostra(0); return ov;
}
window.mtMetamorfose = mtMetamorfose;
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
      if(vis.length) ov = mtMetamorfose(mod, vis, ()=>{ meuFim = true; entrega(); }); else meuFim = true;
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
    const chave = nome + '|' + msg, txt = msg.charAt(0).toUpperCase() + msg.slice(1);
    // RC 19: o renderHome antigo (app.js) escreve em #bday-title e #bday-msg a cada visita ao Início; os dois
    // continuam existindo (o título fica oculto) e a mensagem nova é reposta — antes, no dia do aniversário,
    // a segunda visita ao Início dava erro por falta do #bday-title.
    if(card.dataset.bd2 === chave && $('bday-title')){ const m = $('bday-msg'); if(m && m.textContent !== txt) m.textContent = txt; return; }
    card.dataset.bd2 = chave; card.className = 'card bd2-card'; card.removeAttribute('style');
    card.innerHTML = `${BDAY2_ARTE}<div class="bd2-tx"><small>Hoje é o seu dia</small><b>Feliz aniversário, <span>${mtEsc(nome)}</span></b><span id="bday-title" hidden></span><p id="bday-msg">${mtEsc(txt)}</p></div>`;
  }catch(e){ console.log('aniversário (RC 18):', e); }
};

// ---------- 5. frase do dia mais alta (padrão) ----------
try{ if(Array.isArray(INICIO_ORDEM_PADRAO) && INICIO_ORDEM_PADRAO[0] !== 'frase'){ const i = INICIO_ORDEM_PADRAO.indexOf('frase'); if(i > 0){ INICIO_ORDEM_PADRAO.splice(i, 1); INICIO_ORDEM_PADRAO.unshift('frase'); } } }catch(e){}

// ---------- CSS ----------
(function(){ if(document.getElementById('rc18-e3-css')) return; const s = document.createElement('style'); s.id = 'rc18-e3-css';
s.textContent = `
/* abertura */
.ab-serra{fill:color-mix(in srgb,var(--text,#fff) 6%,var(--bg,#0b0e12));stroke:none}
.ab-mont{fill:color-mix(in srgb,var(--text,#fff) 11%,var(--bg,#0b0e12));stroke:color-mix(in srgb,var(--text,#fff) 40%,transparent);stroke-width:1.4}
.ab-neve{fill:color-mix(in srgb,var(--text,#fff) 30%,transparent);stroke:none}
.ab-frente{fill:color-mix(in srgb,var(--text,#fff) 8%,var(--bg,#0b0e12));stroke:none}
.ab-mastro{stroke:var(--primary,#ff6a2b);stroke-width:1.6}
.ab-pano{fill:var(--primary,#ff6a2b);stroke:none}
.ab-m{stroke:var(--bg,#0b0e12);stroke-width:1.3}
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
.mf-palco{position:relative;width:min(62vw,250px);aspect-ratio:1;display:grid;place-items:center}
.mf-halo{position:absolute;inset:12%;border-radius:50%;background:radial-gradient(circle,rgba(var(--primary-rgb,255,106,43),.18),transparent 68%);animation:mfRespira 3.4s ease-in-out infinite}
.mf-svg{position:relative;width:100%;height:100%;overflow:visible}
.mf-orbita{fill:none;stroke:color-mix(in srgb,var(--text,#fff) 12%,transparent);stroke-width:.6;stroke-dasharray:1.2 5.2;transform-origin:50px 50px;animation:mfGira 24s linear infinite}
.mf-forma{fill:rgba(var(--primary-rgb,255,106,43),.07);stroke:var(--primary,#ff6a2b);stroke-width:2.4;stroke-linejoin:round;stroke-linecap:round;filter:drop-shadow(0 0 6px rgba(var(--primary-rgb,255,106,43),.35));transition:fill .8s ease}
.mf-pronto .mf-forma{fill:var(--primary,#ff6a2b)}
/* RC 19: detalhes internos dos objetos */
.mf-det .d{fill:none;stroke:var(--primary,#ff6a2b);stroke-width:1.5;stroke-linecap:round;stroke-linejoin:round;stroke-dasharray:1;stroke-dashoffset:1;transition:stroke-dashoffset .6s ease}
.mf-det .d.fino{stroke-width:.9;stroke-opacity:.75}
.mf-det .f{fill:rgba(var(--primary-rgb,255,106,43),.10);stroke:none;opacity:0;transition:opacity .6s ease}
.mf-det .f.forte{fill:var(--primary,#ff6a2b);fill-opacity:.85}
.mf-det .fu{fill:var(--bg,#0b0e12);stroke:none;opacity:0;transition:opacity .4s ease}
.mf-det .mf-tx{fill:var(--primary-2,var(--primary,#ff6a2b));font:800 6.2px/1 Outfit,system-ui,sans-serif;letter-spacing:.06em;opacity:0;transition:opacity .6s ease .35s}
.mf-det .mf-pont{stroke:var(--text-strong,#fff);stroke-linecap:round;opacity:0;transition:opacity .4s ease .3s;transform-box:fill-box;transform-origin:50% 100%}
.mf-det .mf-pont-s{transform-origin:50% 83.33%}
.mf-det .mf-pont-m{stroke-width:1.8}.mf-det .mf-pont-s{stroke-width:.9;stroke:var(--primary-2,var(--primary,#ff6a2b))}
.mf-det .mf-centro{fill:var(--text-strong,#fff);opacity:0;transition:opacity .4s ease .3s}
.mf-det.on .d{stroke-dashoffset:0}
.mf-det.on .f,.mf-det.on .fu,.mf-det.on .mf-tx,.mf-det.on .mf-pont,.mf-det.on .mf-centro{opacity:1}
.mf-det.on .mf-pont-s{animation:mfGira 2.4s linear infinite}
.mf-det.on .mf-pont-m{animation:mfGira 28s linear infinite}
.mf-obj{opacity:0;transform:scale(.965);transform-origin:50px 50px;transition:opacity .38s ease,transform .7s cubic-bezier(.2,.8,.2,1);filter:drop-shadow(0 2px 3px rgba(0,0,0,.38))}
.mf-det.on .mf-obj{opacity:1;transform:none}
.mf-forma{transition:fill .8s ease,opacity .3s ease}
.mf-obj-on .mf-forma{opacity:0;transition:fill .8s ease,opacity .4s ease .12s}
.mf-det.real .mf-pont{stroke:#fff}.mf-det.real .mf-pont-s{stroke:#ff4b3a}.mf-det.real .mf-centro{fill:#ff4b3a}
/* no fim, a montanha do tema sobe por trás da marca */
.mf-monte{position:absolute;left:50%;bottom:0;width:max(118vw,min(100%,760px));aspect-ratio:936/560;transform:translate(-56%,40%);opacity:0;background:url(./cena/monte-noite.webp) 50% 0/100% auto no-repeat;-webkit-mask-image:linear-gradient(180deg,#000 40%,transparent 96%);mask-image:linear-gradient(180deg,#000 40%,transparent 96%);transition:opacity .9s ease,transform 1.5s cubic-bezier(.16,.8,.24,1);pointer-events:none}
html[data-theme="ardosia"] .mf-monte{background-image:url(./cena/monte-cume.webp)}html[data-theme="areia"] .mf-monte{background-image:url(./cena/monte-dia.webp)}html[data-theme="natal"] .mf-monte{background-image:url(./cena/monte-neve.webp)}
.mf-pronto .mf-monte{opacity:1;transform:translate(-56%,24%)}
#mt-monta-ov{overflow:hidden}#mt-monta-ov.mf-toque{cursor:pointer}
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
@media (max-height:640px){.mf-palco{width:min(44vw,170px)}.mf-box{gap:12px}.mf-fase{font-size:20px}}
@media (prefers-reduced-motion:reduce){.mf-obj,.mf-monte{transition:none}.mf-det .d,.mf-det .f,.mf-det .fu,.mf-det .mf-tx{transition:none}.mf-det.on .mf-pont-s,.mf-det.on .mf-pont-m{animation:none}.mf-entra,.mf-halo,.mf-orbita,#mt-abertura.ab-espera .ab-marca{animation:none}.mf-fim-nome{transition:none}}
/* bandeira do Início com M */
#app-deco .c-bandm,.c-bandm{stroke:var(--bg,#0b0e12);fill:none}
/* carregamento por etapas */
.mt-etapas .mb-list li{display:none}
.mt-etapas .mb-list li.now{display:flex;animation:etEntra .35s ease-out both}
.mt-etapas .mb-list{min-height:46px;margin:10px 0 0}
.mt-etapas .mb-list li.now{opacity:1!important;color:var(--text-strong,#fff)!important;justify-content:center;text-align:center}
.mt-etapas .mb-list li.now .mb-tx{font-size:16px;line-height:1.35;color:var(--text-strong,#fff);opacity:1}
.mt-etapas .mb-list li.now .mb-ck{display:none}
.mt-etapas .mb-anel,.mt-etapas .mb-spin{display:none}
.mt-etapas .mb-s{display:none}
.mt-etapas .et-cena{width:min(72vw,290px);margin:0 auto 14px;background:url(./cena/monte-noite.webp) 0 0/100% auto no-repeat;-webkit-mask-image:linear-gradient(180deg,#000 72%,transparent 98%);mask-image:linear-gradient(180deg,#000 72%,transparent 98%);padding-top:0;overflow:visible}
html[data-theme="ardosia"] .mt-etapas .et-cena{background-image:url(./cena/monte-cume.webp)}html[data-theme="areia"] .mt-etapas .et-cena{background-image:url(./cena/monte-dia.webp)}html[data-theme="natal"] .mt-etapas .et-cena{background-image:url(./cena/monte-neve.webp)}
.mt-etapas .et-svg{width:100%;height:auto;overflow:visible}
.et-trilha{stroke:rgba(255,255,255,.75);stroke-width:3;stroke-dasharray:1 9}
.et-trilha-feita{stroke:var(--primary,#ff6a2b);stroke-width:5;stroke-dasharray:100;stroke-dashoffset:calc(100 - var(--et-p,0));transition:stroke-dashoffset .6s ease}
.mt-etapas .et-band{transform-box:fill-box;transform-origin:0 50%;transform:scaleX(0);opacity:0;transition:transform .4s cubic-bezier(.2,.8,.3,1.2),opacity .3s}
.mt-etapas.et-cume .et-band,.mt-etapas.mb-pronto .et-band{transform:none;opacity:1}
#mt-etapas-ov{position:fixed;inset:0;z-index:9500;display:grid;place-items:center;background:var(--bg,#0b0e12);opacity:0;transition:opacity .25s}
#mt-etapas-ov.on{opacity:1}
#mt-etapas-ov .mb-box{width:min(88vw,360px);text-align:center;padding:22px 18px}
#mt-etapas-ov .mb-marca{font:800 11px/1 Outfit,system-ui,sans-serif;letter-spacing:.3em;color:var(--text-mute);margin:6px 0 10px}
#mt-etapas-ov .mb-t{font-weight:800;font-size:18px;color:var(--text-strong)}
.et-linha{min-height:44px;margin-top:10px;color:var(--text-dim);font-size:16px;line-height:1.35}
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
.bd2-tx small{display:block;font-size:12px;font-weight:700;letter-spacing:.12em;text-transform:uppercase;color:var(--text-mute)}
.bd2-tx b{display:block;font-size:16px;line-height:1.25;color:var(--text-strong);margin-top:2px}
.bd2-tx b span{color:var(--primary-2,var(--primary))}
.bd2-tx p{margin:3px 0 0;font-size:13px;line-height:1.4;color:var(--text-dim)}
@keyframes bdBrilho{0%,100%{opacity:.25;transform:scale(.75)}50%{opacity:1;transform:scale(1)}}
/* frase do dia: mais alta e compacta (quem organizou o Início mantém a própria ordem: regra com !important da parte 28) */
#scr-home .wrap > .quote{order:10;padding:10px 14px;margin-bottom:10px}
#scr-home .quote .quote-txt{font-size:14px;line-height:1.4;margin-top:3px}
#scr-home .quote .quote-label{font-size:12px}
.pf-toggle-row{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:12px 14px;border-radius:16px;background:var(--surface);border:1px solid var(--border);margin:8px 0}
.pf-toggle-row small{display:block;color:var(--text-mute);font-size:12px;line-height:1.35;margin-top:2px}
.pf-toggle-row input{flex:0 0 auto;width:20px;height:20px}
@media (prefers-reduced-motion:reduce){.mt-etapas .mb-list li.now,.et-tx.et-entra,.bd2-brilho{animation:none}.et-trilha-feita,.mt-etapas .et-band{transition:none}}
`; document.head.appendChild(s); })();
Object.assign(window, { mtAbertura, mtEtapasAbrir, mtModalidadeDoDia, mtModalidadeAbertura, mtModAutoLigar });
