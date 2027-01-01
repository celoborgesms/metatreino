// =====================================================================
// 95. RC 18 — Etapa 1: correções críticas
// ---------------------------------------------------------------------
// 1) FIT/GPX/TCX: "object is not iterable" no detalhe da atividade depois de um dia.
//    CAUSA: o Firestore não aceita array dentro de array. O limpaParaNuvem (app.js) guarda cada linha
//    [km, s, fc] de imp.parciais e [x, vel, fc, alt] de imp.serie como { a:[...] }. Quando a cópia da
//    nuvem passa a valer (outro aparelho, ou o dia seguinte, quando ela é a mais nova), o detalhe faz
//    .map(([km,s,fc])=>…) num objeto e quebra; o gráfico some porque filtra Array.isArray.
//    CORREÇÃO: mtImpNormaliza devolve o formato original (sem apagar nada) em todo caminho de entrada do
//    estado (abertura, nuvem, junção) e antes de abrir o detalhe. Registros que já estavam "quebrados" são
//    recuperados: os números continuam dentro do { a:[...] }. O percurso passa a ir também para a conta,
//    como texto (polilinha codificada, ≤180 pontos, ~1,5 KB): o detalhe e o card do mapa funcionam em
//    outro aparelho e sem o arquivo original.
// 2) Musculação: voltar para a aba no descanso abria o treino de segunda (já concluído) em vez do de quinta.
//    CAUSA: mtSessaoPadrao (parte 82) achava "o treino em andamento" pelo PRIMEIRO treino do plano que tivesse
//    QUALQUER exercício com séries abertas hoje. Exercício repetido entre A e D → voltava no A.
//    CORREÇÃO: a sessão ativa é lembrada (state.ui.sessaoAtiva = treino + dia) quando uma série é registrada;
//    sem marca, vence o treino com mais exercícios abertos, depois o do dia, depois o não concluído.
// 3) "Minha semana de treinos": o compartilhamento da semana caía no desenho antigo quando a semana atual
//    estava vazia (ex.: segunda-feira, vindo de "Sua semana passada") e a semana passada compartilhava os
//    números desta. Agora todos os caminhos usam a Central (mtsAbrir) com o período certo; sem atividade,
//    um aviso. O desenho antigo (buildShareCanvas/buildWeekCanvas) não é mais chamado pela semana.
// 4) Botões do compartilhamento espremidos em telas estreitas / fonte do sistema maior (Redmi Note 10 Pro).
// 5) Conquistas com texto no desenho (11:11, SEG, 1º, 100, S·D): no card (imagem) o texto não tinha cor nem
//    alinhamento (a regra .tg-t é do CSS da página, que não vale dentro da imagem) e saía torto, fora do
//    visor. O 11:11 virou desenho de relógio digital (sem depender de fonte); os outros ganharam alinhamento,
//    largura fixa (textLength) e cor dentro do próprio SVG.
// 6) Meta Assistente: recomendação de carga num dia sem musculação. fatigueInsight agora lê o dia inteiro
//    (mtContextoHoje): musculação, corrida, caminhada/bike, descanso de uma modalidade × descanso geral.
// =====================================================================

// ---------- 1. atividades importadas: formato da nuvem → formato do app ----------
function _mtLinhaDaNuvem(x){ return (x && typeof x === 'object' && !Array.isArray(x) && Array.isArray(x.a) && Object.keys(x).length === 1) ? x.a : x; }
function _mtListaDe(v){
  if(Array.isArray(v)) return v;
  if(v && typeof v === 'object'){ const ks = Object.keys(v).filter(k=>/^\d+$/.test(k)).sort((a,b)=>a-b); return ks.map(k=>v[k]); }
  return [];
}
// devolve true quando mexeu (para salvar só o que mudou)
function mtImpNormaliza(imp){
  if(!imp || typeof imp !== 'object') return false;
  let mudou = false;
  ['parciais', 'serie'].forEach(k=>{
    if(imp[k] == null) return;
    const orig = imp[k];
    const lista = _mtListaDe(orig).map(_mtLinhaDaNuvem).filter(r=>Array.isArray(r));
    if(!Array.isArray(orig) || lista.length !== orig.length || lista.some((r,i)=>r !== orig[i])){ imp[k] = lista; mudou = true; }
  });
  if(imp.melhores != null && (typeof imp.melhores !== 'object' || Array.isArray(imp.melhores))){ delete imp.melhores; mudou = true; }
  if(imp.mantidos != null && !Array.isArray(imp.mantidos)){ imp.mantidos = _mtListaDe(imp.mantidos); mudou = true; }
  return mudou;
}
function mtImpRepara(st){
  st = st || state; let n = 0;
  try{ ['lift','run'].forEach(m=>{ const h = st && st.modules && st.modules[m] && st.modules[m].history; (Array.isArray(h) ? h : []).forEach(x=>{ if(x && x.imp && mtImpNormaliza(x.imp)) n++; }); }); }catch(e){ console.log('reparo das importações:', e); }
  return n;
}
// polilinha codificada (algoritmo do Google, precisão 1e-5): texto puro, cabe no Firestore sem array aninhado
function mtPolyEnc(pts){
  let out = '', pa = 0, pb = 0;
  const enc = v=>{ v = v < 0 ? ~(v << 1) : (v << 1); let s = ''; while(v >= 0x20){ s += String.fromCharCode((0x20 | (v & 0x1f)) + 63); v >>= 5; } return s + String.fromCharCode(v + 63); };
  (pts||[]).forEach(p=>{ if(!Array.isArray(p) || !isFinite(+p[0]) || !isFinite(+p[1])) return; const a = Math.round(+p[0]*1e5), b = Math.round(+p[1]*1e5); out += enc(a - pa) + enc(b - pb); pa = a; pb = b; });
  return out;
}
function mtPolyDec(s){
  const pts = []; if(typeof s !== 'string' || !s) return pts;
  let i = 0, la = 0, lo = 0;
  try{
    while(i < s.length){
      const d = [0,0];
      for(let k=0;k<2;k++){ let r = 0, sh = 0, b; do{ if(i >= s.length) return pts; b = s.charCodeAt(i++) - 63; r |= (b & 0x1f) << sh; sh += 5; }while(b >= 0x20); d[k] = (r & 1) ? ~(r >> 1) : (r >> 1); }
      la += d[0]; lo += d[1]; pts.push([la/1e5, lo/1e5]);
    }
  }catch(e){}
  return pts;
}
function _mtRotaParaNuvem(track){
  const ok = (track||[]).filter(p=>Array.isArray(p) && isFinite(+p[0]) && isFinite(+p[1]) && !(+p[0] === 0 && +p[1] === 0));
  if(ok.length < 2) return '';
  const simp = typeof _atvSimplifica === 'function' ? _atvSimplifica(ok, 180) : ok;
  const lim = simp.length > 220 ? simp.filter((_,i)=>i % Math.ceil(simp.length/200) === 0 || i === simp.length-1) : simp;
  return mtPolyEnc(lim);
}
function _mtImpPorId(id){
  for(const m of ['run','lift']){ const h = ((state.modules[m]||{}).history)||[]; const x = h.find(e=>e && e.imp && e.imp.id === id); if(x) return x.imp; }
  return null;
}
// salvar: grava também o percurso resumido na conta (só quando houver GPS de verdade)
if(typeof window.atvSalvar === 'function'){
  const _atvSalvaRC17 = window.atvSalvar;
  window.atvSalvar = function(A, op){
    const r = _atvSalvaRC17.apply(this, arguments);
    try{
      if(r && r.id && A && A.temGps && A.track && A.track.length > 1){ const imp = _mtImpPorId(r.id); const s = _mtRotaParaNuvem(A.track); if(imp && s) imp.rota = s; }
    }catch(e){ console.log('percurso na conta:', e); }
    return r;
  };
}
// leitura local: sem o percurso neste aparelho, usa o da conta (o detalhe e o mapa funcionam em qualquer aparelho)
if(typeof window.atvLocalLe === 'function'){
  const _atvLocalLeRC17 = window.atvLocalLe;
  window.atvLocalLe = async function(id){
    let r = null; try{ r = await _atvLocalLeRC17.apply(this, arguments); }catch(e){ r = null; }
    if(r && Array.isArray(r.track) && r.track.length > 1) return r;
    const imp = _mtImpPorId(id);
    if(imp && imp.rota){ const tr = mtPolyDec(imp.rota); if(tr.length > 1) return Object.assign({}, r || {}, { track:tr, daConta:true }); }
    return r;
  };
}
// detalhe: normaliza antes de abrir (registro que veio da nuvem nesta sessão, arquivo anual etc.)
if(typeof window.openAtividade === 'function'){
  const _openAtvRC17 = window.openAtividade;
  window.openAtividade = async function(mk, idx){
    try{ const x = (((state.modules[mk]||{}).history)||[])[idx]; if(x && x.imp && mtImpNormaliza(x.imp)) salvarLocal(); }catch(e){}
    return _openAtvRC17.apply(this, arguments);
  };
}
// todo caminho por onde o estado entra: abertura, nuvem mais nova, junção com o outro aparelho
mtGancho('ensureStateShape', { depois(){ try{ if(mtImpRepara()) salvarLocal(); }catch(e){} } });
mtGancho('ensureStats', { depois(){ try{ if(mtImpRepara()) salvarLocal(); }catch(e){} } });
mtGancho('bootAfterAuth', { antes(){ try{ mtImpRepara(); }catch(e){} } });
try{ if(window.__mtOk && mtImpRepara()) salvarLocal(); }catch(e){}   // login que terminou antes do app-plus.js
// percursos importados antes da RC 18 (só neste aparelho): sobem para a conta uma vez, sem pressa
async function mtRotasParaConta(){
  try{
    if(window.__mtRotasFeito) return; window.__mtRotasFeito = true;
    let n = 0;
    for(const m of ['run','lift']){
      for(const x of (((state.modules[m]||{}).history)||[])){
        const I = x && x.imp; if(!I || I.rota || !I.temGps || !I.id) continue;
        let loc = null; try{ loc = await _atvLocalLeRC17Puro(I.id); }catch(e){}
        const s = loc && _mtRotaParaNuvem(loc.track); if(s){ I.rota = s; n++; }
      }
    }
    if(n) saveData();
  }catch(e){ console.log('percursos para a conta:', e); }
}
function _atvLocalLeRC17Puro(id){ return (typeof _atvDB === 'function') ? _atvDB().then(db=>new Promise(ok=>{ const q = db.transaction('itens').objectStore('itens').get(id); q.onsuccess = ()=>ok(q.result || null); q.onerror = ()=>ok(null); })).catch(()=>null) : Promise.resolve(null); }
mtGancho('bootAfterAuth', { depois(){ setTimeout(mtRotasParaConta, 6000); } });
// card da atividade (qualquer caminho): o percurso da conta entra quando o do aparelho não existe
if(typeof window.mtsDeHistorico === 'function'){
  const _mtsDeHistRC17 = window.mtsDeHistorico;
  window.mtsDeHistorico = function(x){
    const d = _mtsDeHistRC17.apply(this, arguments);
    try{ if(d && x && x.imp && x.imp.rota && !(d.rota && d.rota.length > 1)){ const tr = mtPolyDec(x.imp.rota); if(tr.length > 1) d.rota = tr; } }catch(e){}
    return d;
  };
}

// ---------- 2. aba Treinos: volta na sessão que está em andamento ----------
// a marca é gravada quando o aluno abre o registro de um exercício a partir do treino que está vendo
mtGancho('openSetLog', { antes(exId){
  try{
    if(!state.ui || state.active !== 'lift') return;
    const ws = ((state.modules.lift||{}).plan||{}).workouts || [];
    const sel = state.ui.selectedSession;
    let w = ws.find(x=>String(x.k||x.dayIdx) === String(sel));
    if(!w || !(w.exercises||[]).some(e=>e.id === exId)){
      // aberto por fora do treino (cronômetro, atalho): fica a marca que já existia hoje, ou o treino do dia que tem o exercício
      const A = state.ui.sessaoAtiva; if(A && A.dia === mtDia0()) return;
      w = ws.find(x=>x.dayIdx === getDayIdx() && (x.exercises||[]).some(e=>e.id === exId)) || w;
    }
    if(w) state.ui.sessaoAtiva = { k:String(w.k||w.dayIdx), dia:mtDia0() };
  }catch(e){}
}});
function _mtAbertasNoTreino(w){ try{ return (w.exercises||[]).filter(ex=>typeof mtTemSeriesAbertasHoje === 'function' && mtTemSeriesAbertasHoje(ex.id)).length; }catch(e){ return 0; } }
if(typeof window.mtSessaoPadrao === 'function'){
  const _sessPadraoRC17 = window.mtSessaoPadrao;
  window.mtSessaoPadrao = function(mod, m){
    try{
      const ws = (mod && mod.plan && mod.plan.workouts) || [];
      if(m === 'lift' && ws.length){
        const A = state.ui && state.ui.sessaoAtiva;
        const descansando = typeof restTimerInt !== 'undefined' && restTimerInt != null;
        if(A && A.dia === mtDia0()){ const w = ws.find(x=>String(x.k||x.dayIdx) === String(A.k)); if(w && (_mtAbertasNoTreino(w) || descansando)) return w; }
        const cand = ws.map(w=>({ w, n:_mtAbertasNoTreino(w) })).filter(o=>o.n > 0);
        if(cand.length){
          const hj = getDayIdx();
          const naoFeito = w=>{ try{ return entradaConcluidaSemana(w, 'lift') ? 0 : 1; }catch(e){ return 1; } };
          cand.sort((a,b)=>(b.n - a.n) || ((b.w.dayIdx === hj) - (a.w.dayIdx === hj)) || (naoFeito(b.w) - naoFeito(a.w)));
          return cand[0].w;
        }
      }
    }catch(e){ console.log('sessão ativa:', e); }
    return _sessPadraoRC17.apply(this, arguments);
  };
}
// o treino salvo encerra a marca (o próximo "voltar" segue a regra normal)
mtGancho('confirmLiftWorkout', { depois(){ try{ if(state.ui) delete state.ui.sessaoAtiva; }catch(e){} } });

// ---------- 3. semana: um caminho só, sempre a Central de compartilhamento ----------
function mtsDeSemanaPeriodo(ini){
  ini = mtSemanaIni(ini == null ? Date.now() : ini);
  const fim = ini + 7*DIA_MS;
  const H = mtHist().filter(x=>x.at >= ini && x.at < fim).sort((a,b)=>a.at - b.at);
  if(!H.length) return null;
  const conta = t=>H.filter(x=>x._t === t).length;
  const lift = conta('musculacao'), runs = conta('corrida');
  const km = H.reduce((s,x)=>s + (+x.distance > 0 ? +x.distance : 0), 0);
  const min = H.reduce((s,x)=>s + (+x.duration > 0 ? +x.duration : 0), 0);
  const nums = [];
  if(lift) nums.push({ l:'Musculação', v:String(lift), u: lift === 1 ? 'treino' : 'treinos' });
  if(runs) nums.push({ l:'Corridas', v:String(runs), u:'' });
  if(km) nums.push({ l:'Distância total', v:_mtsN(km, 1), u:'km' });
  if(min) nums.push(Object.assign({ l:'Tempo total' }, _mtsDur(min)));
  const fmt = t=>new Date(t).toLocaleDateString('pt-BR', { day:'numeric', month:'short' }).replace('.', '');
  const DN = ['Dom','Seg','Ter','Qua','Qui','Sex','Sáb'];
  const lista = H.map(x=>{ const t = new Date(x.at); const dia = `${DN[t.getDay()]} ${t.getDate()}`;
    const nome = x._t === 'musculacao' ? (String(_mtsSemEmoji(x.name)||'Musculação').replace(/^Treino (\w+) — .*$/, 'Musculação · Treino $1') + (x.adicional ? ' (adicional)' : '')) : ({ corrida:'Corrida', caminhada:'Caminhada', bike:'Bike' }[x._t] || 'Atividade');
    const det = [x.distance ? `${mtFmtKm(x.distance)} km` : '', x.duration ? fmtDur(x.duration, true) : ''].filter(Boolean).join(' · ');
    return { dia, txt: nome + (det ? ' · ' + det : ''), _nome:nome, _km: x.distance ? `${mtFmtKm(x.distance)} km` : '', _tempo: x.duration ? fmtDur(x.duration, true) : '' }; });   // _nome/_km/_tempo: privacidade (RC 19)
  const atual = ini === mtSemanaIni(Date.now());
  return { tipo:'semana', titulo: atual ? 'Esta semana' : 'Semana passada', data:null, periodo:`Semana de ${fmt(ini)} a ${fmt(fim - DIA_MS)}`,
    hero:{ v:String(H.length), u: H.length === 1 ? 'atividade' : 'atividades' }, nums:nums.slice(0,3), lista, texto:'Minha semana no MetaTreino', _semIni:ini };
}
window.mtsDeSemana = function(ini){ return mtsDeSemanaPeriodo(ini); };
function mtsCompartilharSemana(ini){
  const d = mtsDeSemanaPeriodo(ini);
  if(!d){ toast(ini != null && mtSemanaIni(ini) !== mtSemanaIni(Date.now()) ? 'Não há atividades registradas nessa semana.' : 'Ainda não há atividades nesta semana para compartilhar.'); return; }
  try{ closeModal(); }catch(e){}
  setTimeout(()=>mtsAbrir(d), 60);
}
// os três botões antigos (Resumo da semana, Sua semana passada, Compartilhar minha semana) vão para a Central
window.shareWeekImage = function(){ mtsCompartilharSemana(); };
window.shareWeekSummary = function(){ mtsCompartilharSemana(); };
mtGancho('openLastWeekDetail', { depois(){
  try{
    const ini = mtSemanaIni(Date.now()) - 7*DIA_MS;
    document.querySelectorAll('#modal-inner button').forEach(b=>{ if(/shareWeekImage/.test(b.getAttribute('onclick')||'')) b.setAttribute('onclick', `mtsCompartilharSemana(${ini})`); });
  }catch(e){}
}});

// ---------- 5. glifos com texto: independentes do CSS da página e da fonte instalada ----------
(function(){
  if(typeof TROPHY_GLYPH !== 'object' || !TROPHY_GLYPH) return;
  // visor digital "11:11" em segmentos (traço do próprio glifo): centrado no visor em qualquer tamanho
  const um = x=>`<path d="M${(x-1.3).toFixed(1)} 9.9L${x} 8.7V15.3"/>`;
  TROPHY_GLYPH.digital = '<rect x="2.5" y="6" width="19" height="12" rx="2.5"/>' + um(7.1) + um(10.1)
    + '<circle cx="12" cy="10.4" r=".35"/><circle cx="12" cy="13.6" r=".35"/>' + um(15.2) + um(18.2);
  const T = (x, y, tam, larg, txt)=>`<text x="${x}" y="${y}" class="tg-t" font-size="${tam}" text-anchor="middle" font-weight="800" font-family="Outfit, Arial, sans-serif" stroke="none"${larg ? ` textLength="${larg}" lengthAdjust="spacingAndGlyphs"` : ''}>${txt}</text>`;
  const cal = '<rect x="4" y="5.5" width="16" height="14.5" rx="2"/><path d="M4 10h16M8.5 3.5v4M15.5 3.5v4"/>';
  TROPHY_GLYPH.calseg = cal + T(12, 17.6, 6, 10, 'SEG');
  TROPHY_GLYPH.cal1 = cal + T(12, 17.9, 7.2, 0, '1º');
  TROPHY_GLYPH.calfds = cal + T(12, 17.6, 5.6, 9.5, 'S·D');
  TROPHY_GLYPH.hundred = T(12, 15.4, 10, 15, '100') + '<path d="M4 18.5h16"/>';
})();
// medalha virando imagem (cards e coleção): o texto dos glifos precisa de cor e alinhamento dentro do próprio SVG
if(typeof window._mtsMedalhaImg === 'function'){
  const _medImgRC17 = window._mtsMedalhaImg;
  window._mtsMedalhaImg = function(svgHtml, cor, corTxt){
    const extra = `<style>.tg-t{fill:${cor};fill-opacity:1;stroke:none;font-weight:800;text-anchor:middle;font-family:Outfit,Arial,sans-serif}</style>`;
    return _medImgRC17.call(this, String(svgHtml).replace(/^(<svg[^>]*>)/, '$1' + extra), cor, corTxt);
  };
}

// ---------- 6. Meta Assistente: o dia inteiro antes de falar de carga ----------
const MT_GRUPO_PERNA = /perna|gl[uú]teo|panturr|quadr|posterior/i;
function mtContextoHoje(){
  const h0 = mtDia0(), agora = Date.now();
  const L = typeof mtHojeModalidade === 'function' ? mtHojeModalidade('lift') : null;
  const R = typeof mtHojeModalidade === 'function' ? mtHojeModalidade('run') : null;
  const feitas = mtHist().filter(x=>mtDia0(x.at) === h0);
  const extras = feitas.filter(x=>x._t === 'caminhada' || x._t === 'bike');
  const runW = R && R.w ? R.w : null;
  const runForte = !!(runW && typeof MOT_CORRIDA_FORTE !== 'undefined' && MOT_CORRIDA_FORTE.test(String(runW.name||'') + ' ' + String((runW.motor||{}).tipo||'')));
  const ctx = {
    liftHoje: !!(L && L.st === 'hoje'), liftFeito: !!(L && L.st === 'feito'), liftW: L && L.w || null, liftDescanso: !!(L && (L.st === 'desc' || L.st === 'livre')),
    runHoje: !!(R && R.st === 'hoje'), runFeito: !!(R && R.st === 'feito'), runW, runForte, runDescanso: !!(R && (R.st === 'desc' || R.st === 'livre')),
    extrasHoje: extras.map(x=>x._t), feitasHoje: feitas.length,
    ultimo: mtHist().filter(x=>x.at <= agora).pop() || null,
    recuperando: []
  };
  // "descanso geral" = nenhuma modalidade com treino pendente ou feito hoje (descanso de UMA não é descanso geral)
  ctx.descansoGeral = !ctx.liftHoje && !ctx.runHoje && !ctx.liftFeito && !ctx.runFeito && !feitas.length;
  try{ const map = fatigueMap(); ctx.recuperando = Object.keys(map).filter(k=>map[k] >= 70).sort((a,b)=>map[b]-map[a]).map(k=>({ g:k, v:map[k], perna: MT_GRUPO_PERNA.test(k) })); }catch(e){}
  ctx.gruposLiftHoje = ctx.liftW ? (ctx.liftW.parts||[]).map(String) : [];
  return ctx;
}
function _mtGrupoNoTreino(g, partes){
  const n = mtNorm(g);
  return (partes||[]).some(p=>{ const q = mtNorm(p); if(q === n) return true; if(MT_GRUPO_PERNA.test(g) && MT_GRUPO_PERNA.test(p)) return true; return false; });
}
if(typeof window.fatigueInsight === 'function'){
  const _fatigueRC17 = window.fatigueInsight;
  window.fatigueInsight = function(){
    try{
      const cic = (typeof cicloAtual === 'function') ? cicloAtual() : null;
      const C = mtContextoHoje();
      if(!C.recuperando.length || (cic && cic.nome === 'Deload')) return _fatigueRC17.apply(this, arguments);
      // já treinou hoje: a mensagem de depois do treino (RC 3) continua igual
      if(C.feitasHoje) return _fatigueRC17.apply(this, arguments);
      const fmt = r=>{ const g = concordaGrupo(r.g); return `${g.posse} <b>${r.g.toLowerCase()}</b>`; };
      const verbo = r=>concordaGrupo(r.g).verbo;
      if(C.liftHoje){
        // musculação hoje: só fala de carga do grupo que ESTÁ no treino de hoje
        const r = C.recuperando.find(o=>_mtGrupoNoTreino(o.g, C.gruposLiftHoje));
        if(r) return `💪 ${fmt(r)} ainda ${verbo(r)} se recuperando do treino recente e entra no treino de hoje. Se notar queda de força, priorize uma boa execução em vez de aumentar a carga — recuperação também é treino.`;
        if(C.runHoje && C.runForte){ const p = C.recuperando.find(o=>o.perna); if(p) return `🏃 Hoje tem corrida forte e ${fmt(p).replace(/^Seu|^Sua|^Seus|^Suas/, s=>s.toLowerCase())} ainda ${verbo(p)} se recuperando. Comece a corrida leve e só mantenha os trechos fortes se a passada estiver solta.`; }
        return _mtFatigueSemCarga.apply(this, arguments);
      }
      if(C.runHoje){
        // só corrida hoje: recuperação muscular só entra quando afeta a corrida (pernas), e explicando a relação
        const p = C.recuperando.find(o=>o.perna);
        if(p) return `🏃 Hoje é dia de corrida, não de musculação. ${fmt(p)} ainda ${verbo(p)} se recuperando do treino recente, e a corrida usa ${concordaGrupo(p.g).verbo === 'estão' ? 'esses músculos' : 'esse músculo'}: ${C.runForte ? 'comece leve e só faça os trechos fortes se a passada estiver solta' : 'mantenha o ritmo de conversa e não force o final'}.`;
        return _mtFatigueSemCarga.apply(this, arguments);
      }
      if(C.extrasHoje.length) return _mtFatigueSemCarga.apply(this, arguments);
      if(C.descansoGeral){
        const r = C.recuperando[0];
        return `😌 Hoje é descanso no seu plano. ${fmt(r)} ainda ${verbo(r)} se recuperando do treino recente — o descanso de hoje faz parte disso. Sono e boa alimentação ajudam mais que qualquer treino extra.`;
      }
      return _mtFatigueSemCarga.apply(this, arguments);
    }catch(e){ console.log('fatigueInsight (RC 18):', e); return null; }
  };
}
// as outras observações do assistente (grupo esquecido, treinos intensos seguidos), sem a frase de carga
function _mtFatigueSemCarga(){
  try{
    const lifts = (((state.modules.lift||{}).history)||[]);
    if(lifts.length >= 4){
      const ultimo = {};
      lifts.forEach(x=>(x.parts||[]).forEach(p=>{ ultimo[p] = Math.max(ultimo[p]||0, x.at); }));
      const alvo = Object.keys(ultimo).map(p=>({ p, dias:Math.floor((Date.now()-ultimo[p])/86400000) })).sort((a,b)=>b.dias-a.dias)[0];
      if(alvo && alvo.dias >= 6) return `📌 Faz <b>${alvo.dias} dias</b> que você não treina <b>${alvo.p}</b>. Vale encaixar esse grupo nos próximos dias para manter o equilíbrio.`;
    }
    const recentes = lifts.filter(x=>Date.now()-x.at < 4*86400000).slice(-3);
    if(recentes.length === 3 && recentes.every(x=>['cansado','exausto'].includes(x.feel)))
      return `😮‍💨 Foram <b>3 treinos intensos seguidos</b>. Dormir bem hoje vai render mais que qualquer série extra — o corpo cresce na recuperação.`;
  }catch(e){}
  return null;
}

// ---------- CSS ----------
(function(){ if(document.getElementById('rc18-e1-css')) return; const s = document.createElement('style'); s.id = 'rc18-e1-css';
s.textContent = `
/* botões do compartilhamento: nunca espremidos (fonte do sistema maior, telas de 320–400 px, barra de gestos) */
.mts-acoes{grid-template-columns:repeat(auto-fit,minmax(min(100%,136px),1fr));align-items:stretch}
.mts-acoes .btn{min-width:0;min-height:48px;height:auto;padding:12px 10px;white-space:normal;line-height:1.2;overflow-wrap:anywhere}
#modal-inner:has(.mts-acoes){padding-bottom:calc(16px + env(safe-area-inset-bottom,0px))}
.mts-foto .btn{min-width:min(140px,100%);white-space:normal;line-height:1.2}
.mts-chips button{min-width:0;overflow-wrap:anywhere}
.mts-prev{max-width:100%}
.mts-prev canvas{max-width:100%;height:auto}
/* botões do detalhe do histórico (Compartilhar, Editar, Excluir…) no mesmo critério */
#modal-inner .btn-block{white-space:normal;line-height:1.25;min-height:46px;height:auto}
/* texto dos glifos: cor cheia também no estilo "duo" de ícones */
.tg-t{fill:var(--c,currentColor);fill-opacity:1}
`; document.head.appendChild(s); })();

Object.assign(window, { mtImpNormaliza, mtImpRepara, mtPolyEnc, mtPolyDec, mtRotasParaConta, mtsDeSemanaPeriodo, mtsCompartilharSemana, mtContextoHoje });
