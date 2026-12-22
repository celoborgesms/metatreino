// =====================================================================
// RC 36.1 (Etapa 3, parte E) — RECUPERAÇÃO INTELIGENTE: núcleo puro (Node).
// Teste: testes/rc36-recuperacao.test.js.
//
// Ideia: cada sessão deixa uma "carga" em cada músculo (principal 1, secundário
// 0,5, estabilizador 0,2 por série, ajustada pelo esforço). Corrida, pedal e
// caminhada carregam as pernas por minutos × intensidade. A carga se dissipa com
// o tempo, mais devagar em músculos grandes. A referência é a da própria pessoa
// (carga típica dela por músculo nas últimas 6 semanas), não uma tabela fixa.
//
// Nota geral (0–100) = 100 − penalidades com motivo: fadiga acumulada, carga da
// semana acima do habitual, dias seguidos, esforço alto recente e, se houver
// check-in, sono (comparado ao habitual da pessoa e à dívida de 3 noites),
// estresse, cansaço e dor muscular. Sem dados suficientes, não há nota.
//
// RC 36.11 — dados que faltam não viram nota ruim nem nota boa:
//  • sem registro de sono (ou de cansaço, estresse, dor), esse item simplesmente NÃO entra
//    (antes, sem check-in a nota travava em 90 — quem nunca registra sono era penalizado);
//  • a CONFIABILIDADE fica separada da nota (boa / parcial / poucos dados), com o motivo
//    (ex.: "baseada nos treinos recentes e em 3 registros de sono nesta semana");
//  • só com POUCOS dados a nota fica conservadora (no máximo 85, "Boa"), porque o app sabe pouco;
//  • sono por horários (dormiu/acordou, atravessando a meia-noite) vira tempo na cama e tempo
//    dormindo = cama − tempo acordado; registros antigos (só a duração) continuam valendo como estão.
// Não é medição fisiológica nem avaliação médica: é estimativa pelos registros.
// =====================================================================
const MT36R = (function(){
  const H = 3600000, DIA = 86400000;
  // horas até ~95% de recuperação de uma sessão típica (τ = T/3)
  const T95 = { quadriceps:72, posteriores:72, gluteos:72, dorsal:60, costas:60, peito:60, lombar:60,
    adutores:54, deltoide:48, trapezio:48, triceps:48, biceps:42, panturrilha:42, antebraco:36,
    abdomen:36, obliquos:36, serratil:36, tibial:36 };
  const MUSCULOS = Object.keys(T95);
  const GRANDE = { quadriceps:1, posteriores:1, gluteos:1, dorsal:1, costas:1, peito:1, lombar:1, adutores:1 };
  const NOME = { quadriceps:'Quadríceps', posteriores:'Posteriores de coxa', gluteos:'Glúteos', dorsal:'Dorsal',
    costas:'Meio das costas', peito:'Peitoral', lombar:'Lombar', adutores:'Adutores', deltoide:'Ombros',
    trapezio:'Trapézio', triceps:'Tríceps', biceps:'Bíceps', panturrilha:'Panturrilhas', antebraco:'Antebraços',
    abdomen:'Abdômen', obliquos:'Oblíquos', serratil:'Serrátil', tibial:'Canelas (tibial)' };
  const PAPEL = { prim:1, sec:0.5, est:0.2 };
  const CARDIO = {
    corrida:   { int:1.0,  rpe:6, m:{ quadriceps:1, panturrilha:1, posteriores:0.7, gluteos:0.6, tibial:0.5, adutores:0.3 } },
    bike:      { int:0.65, rpe:5, m:{ quadriceps:1, gluteos:0.7, posteriores:0.4, panturrilha:0.4 } },
    caminhada: { int:0.25, rpe:3, m:{ panturrilha:1, quadriceps:0.6, gluteos:0.5, tibial:0.5, posteriores:0.4 } }
  };
  const REGIAO = { pernas:['quadriceps', 'posteriores', 'gluteos', 'panturrilha', 'adutores', 'tibial'],
    costas:['dorsal', 'costas', 'lombar', 'trapezio'], peito:['peito', 'serratil'], ombros:['deltoide'],
    bracos:['biceps', 'triceps', 'antebraco'], core:['abdomen', 'obliquos'] };
  const FAIXAS = [[90, 'muito-boa', 'Muito boa'], [75, 'boa', 'Boa'], [60, 'moderada', 'Moderada'], [40, 'baixa', 'Baixa'], [0, 'muito-baixa', 'Muito baixa']];

  function dia0(t){ const d = new Date(t); d.setHours(0, 0, 0, 0); return d.getTime(); }
  function chaveDia(t){ const d = new Date(t); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  function clamp(v, a, b){ return Math.max(a, Math.min(b, v)); }
  function mediana(a){ const s = a.slice().sort((x, y) => x - y); if(!s.length) return 0; const m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; }
  function percentil(a, p){ const s = a.slice().sort((x, y) => x - y); if(!s.length) return 0; const i = (s.length - 1) * p, b = Math.floor(i); return s[b] + (s[Math.min(b + 1, s.length - 1)] - s[b]) * (i - b); }
  function esforco(rpe){
    if(!(+rpe > 0)) return null;
    const r = Math.round(+rpe);
    return r <= 4 ? 0.55 : r === 5 ? 0.7 : r === 6 ? 0.85 : r === 7 ? 1 : r === 8 ? 1.15 : r === 9 ? 1.3 : 1.45;
  }
  function faixaDe(n){ for(const [min, k, r] of FAIXAS) if(n >= min) return { k, rotulo:r }; return { k:'muito-baixa', rotulo:'Muito baixa' }; }

  // corrida/pedal/caminhada importados E registrados à mão no mesmo horário contam uma vez
  function semDuplicatas(sessoes){
    const out = [];
    (sessoes || []).slice().sort((a, b) => (b.imp ? 1 : 0) - (a.imp ? 1 : 0)).forEach(s => {
      if(s.tipo !== 'lift' && out.some(o => o.tipo === s.tipo && Math.abs(o.at - s.at) <= 40 * 60000 &&
        Math.abs((o.min || 0) - (s.min || 0)) <= Math.max(5, 0.25 * Math.max(o.min || 0, s.min || 0)))) return;
      out.push(s);
    });
    return out.sort((a, b) => a.at - b.at);
  }
  // carga de uma sessão por músculo { m: dose } e se o esforço foi estimado
  function doseSessao(s){
    const d = {}; let estimado = false;
    const add = (m, v) => { if(T95[m] && v > 0) d[m] = (d[m] || 0) + v; };
    if(s.tipo === 'lift'){
      let f = esforco(s.rpe); if(f == null){ f = 1; estimado = true; }
      if(s.feel === 'exausto') f *= 1.1;
      (s.exs || []).forEach(e => {
        const n = Math.max(0, +e.series || 0); if(!n) return;
        ['prim', 'sec', 'est'].forEach(p => ((e.musc || {})[p] || []).forEach(m => add(m, n * PAPEL[p] * f)));
      });
      if(s.estimado) estimado = true;
    } else {
      const C = CARDIO[s.tipo]; if(!C) return { d, estimado };
      const min = Math.max(0, +s.min || 0); if(!min) return { d, estimado };
      let int = C.int;
      if(s.tipo === 'caminhada' && s.km && min && s.km / (min / 60) > 6.5) int = 0.35;   // caminhada rápida
      let f = esforco(s.rpe); if(f == null){ f = esforco(C.rpe); estimado = true; }
      let base = (min / 8) * int * f;
      if(s.tipo === 'corrida' && min > 75) base *= 1.2;   // longão: mais tempo de impacto
      Object.entries(C.m).forEach(([m, p]) => add(m, base * p));
    }
    return { d, estimado };
  }
  // referência individual: carga típica por músculo nas sessões das últimas 6 semanas
  function referencia(sessoes, agora){
    const ini = agora - 42 * DIA, por = {};
    sessoes.filter(s => s.at >= ini && s.at < agora).forEach(s => {
      const { d } = doseSessao(s); Object.entries(d).forEach(([m, v]) => { if(v >= 0.5) (por[m] = por[m] || []).push(v); });
    });
    const ref = {};
    MUSCULOS.forEach(m => {
      const padrao = GRANDE[m] ? 6 : 4;
      // referência = a sessão FORTE típica daquele músculo: mediana das sessões com pelo menos metade da
      // maior carga recente. Corridas e treinos que mal tocam o músculo não diluem a referência (com a
      // mediana simples, um treino de pernas normal parecia 3 vezes maior que o habitual).
      const L = por[m] || [];
      const mx = L.length ? Math.max(...L) : 0;
      const fortes = L.filter(v => v >= 0.5 * mx);
      const t = L.length >= 2 ? mediana(fortes) : 0;
      ref[m] = { tipica: Math.max(padrao, t), n: (por[m] || []).length };
    });
    return ref;
  }

  // ---------------- cálculo ----------------
  // o = { agora, sessoes:[...], checkins:{'AAAA-MM-DD':{sono:{h,q,qAuto,desp,acordado,acordou(antigo)},est,can,dor:{n,reg}}},
  //       relatosCansaco:[ts], treinoHoje:{ tipo:'lift'|'run'|null, nome, musculos:[...], feito } }
  function calcular(o){
    o = o || {};
    const agora = o.agora || Date.now();
    const sessoes = semDuplicatas((o.sessoes || []).filter(s => s && s.at && s.at <= agora));
    const ck = o.checkins || {};
    const hojeK = chaveDia(agora);
    const checkHoje = ck[hojeK] && Object.keys(ck[hojeK]).length ? ck[hojeK] : null;
    const n28 = new Set(sessoes.filter(s => s.at >= agora - 28 * DIA).map(s => dia0(s.at))).size;
    const R = { agora, temDados:false, nota:null, faixa:null, confianca:null, limitada:false, fatores:[], musculos:{}, recomendacao:null, checkinHoje:!!checkHoje, sessoes28:n28 };

    // ---- músculos ----
    const ref = referencia(sessoes, agora);
    const resid = {}, carga48 = {}, ultima = {};
    let estimado = false;
    MUSCULOS.forEach(m => { resid[m] = 0; carga48[m] = 0; });
    sessoes.filter(s => s.at >= agora - 10 * DIA).forEach(s => {
      const { d, estimado: e } = doseSessao(s); if(e && s.at >= agora - 3 * DIA) estimado = true;
      const h = (agora - s.at) / H;
      Object.entries(d).forEach(([m, v]) => {
        const tip = ref[m].tipica;
        const tau = (T95[m] / 3) * clamp(1 + 0.25 * Math.max(0, v / tip - 1), 1, 1.5);
        resid[m] += v * Math.exp(-h / tau);
        if(h <= 48) carga48[m] += v;
        ultima[m] = Math.max(ultima[m] || 0, s.at);
      });
    });
    const dorReg = checkHoje && checkHoje.dor && +checkHoje.dor.n > 0 ? (checkHoje.dor.reg || []) : [];
    const tetoDor = checkHoje && checkHoje.dor ? ({ 1:80, 2:65, 3:45 })[+checkHoje.dor.n] : null;
    MUSCULOS.forEach(m => {
      const cap = ref[m].tipica * 1.6;
      let rec = 100 - Math.min(100, 100 * resid[m] / cap);
      const comDor = tetoDor && dorReg.some(r => (REGIAO[r] || []).includes(m));
      if(comDor) rec = Math.min(rec, tetoDor);
      rec = Math.round(rec / 5) * 5;
      R.musculos[m] = { rec, fadiga: resid[m] / cap, carga48: carga48[m] >= 1, ultima: ultima[m] || null, dor: !!comDor,
        estado: rec >= 85 ? 'ok' : rec >= 60 ? 'rec' : 'baixa', nome: NOME[m] };
    });

    // ---- há dados para nota? ----
    if(n28 < 3 && !checkHoje){ R.semDados = n28 ? 'poucos-treinos' : 'sem-treinos'; R.cobertura = cobertura(sessoes, ck, null, agora, n28); R.sono = Object.assign({ hoje:null }, R.cobertura.sono, regularidade(ck, agora)); return comRecomendacao(R, o); }
    R.temDados = true;
    const F = R.fatores;
    const pen = (pts, t, tipo) => { if(pts) F.push({ t, pts: -Math.round(pts), tipo: tipo || 'neg' }); return pts; };
    // RC 36.11: parte de 100 sempre; o que não foi registrado não entra (nem como bom, nem como ruim)
    let nota = 100;
    const cob = cobertura(sessoes, ck, checkHoje, agora, n28);
    R.cobertura = cob;
    R.limitada = cob.nivel === 'poucos';

    // fadiga acumulada (todos os músculos, peso maior para os grandes) + o mais cansado
    const peso = m => GRANDE[m] ? 2 : 1;
    let sf = 0, sw = 0, maxF = 0, maxM = null;
    MUSCULOS.forEach(m => { const f = Math.min(1, R.musculos[m].fadiga); sf += f * peso(m); sw += peso(m); if(GRANDE[m] && f > maxF){ maxF = f; maxM = m; } });
    const sistem = 100 * sf / sw;
    const pc = Math.min(35, 0.6 * sistem + 15 * maxF);
    if(pc >= 1) nota -= pen(pc, 'Carga recente ainda sendo recuperada' + (maxM && maxF > 0.25 ? ' (mais em ' + NOME[maxM].toLowerCase() + ')' : ''));

    // carga da semana × habitual (só com 3+ semanas de histórico)
    const total = (a, b) => sessoes.filter(s => s.at >= a && s.at < b).reduce((t, s) => t + Object.values(doseSessao(s).d).reduce((x, y) => x + y, 0), 0);
    const primeira = sessoes.length ? sessoes[0].at : agora;
    if(agora - primeira >= 21 * DIA){
      const aguda = total(agora - 7 * DIA, agora), cronica = total(agora - 28 * DIA, agora) / 4;
      if(cronica > 0){
        const razao = aguda / cronica;
        if(razao > 1.3) nota -= pen(Math.min(15, (razao - 1.3) * 40), 'Semana ' + Math.round((razao - 1) * 100) + '% acima da sua média das últimas 4 semanas');
      }
    }
    // dias seguidos com atividade (qualquer modalidade)
    let seq = 0; for(let d = dia0(agora); ; d -= DIA){ if(sessoes.some(s => dia0(s.at) === d)) seq++; else if(d === dia0(agora)) continue; else break; if(seq > 30) break; }
    if(seq >= 4) nota -= pen(Math.min(12, (seq - 3) * 4), seq + ' dias seguidos com atividade');
    // esforço alto nas 2 últimas sessões (4 dias)
    const ult2 = sessoes.filter(s => s.at >= agora - 4 * DIA && +s.rpe).slice(-2);
    if(ult2.length === 2 && ult2.every(s => +s.rpe >= 9)) nota -= pen(8, 'Esforço 9–10 nas duas últimas sessões');

    // check-in
    if(checkHoje){
      const c = checkHoje;
      if(c.sono && +c.sono.h > 0){
        const noites = Object.entries(ck).filter(([k, v]) => k !== hojeK && v && v.sono && +v.sono.h > 0 &&
          new Date(k + 'T12:00').getTime() >= agora - 21 * DIA).map(([, v]) => +v.sono.h);
        const habitual = noites.length >= 5 ? mediana(noites) : 7.5;
        const alvo = Math.max(7, habitual);
        const def = Math.max(0, alvo - c.sono.h);
        if(def >= 0.5) nota -= pen(Math.min(20, def * 6), 'Dormiu ' + fmtH(c.sono.h) + ', ' + fmtH(def) + ' abaixo do ' + (noites.length >= 5 ? 'seu habitual (' + fmtH(habitual) + ')' : 'recomendado (7 h ou mais)'));
        else if(c.sono.h >= alvo + 0.5) F.push({ t:'Sono acima do habitual (' + fmtH(c.sono.h) + ')', pts:0, tipo:'pos' });
        // qualidade só conta à parte quando foi a pessoa que escolheu: a estimada já vem das horas e dos despertares
        const q = c.sono.qAuto ? 0 : +c.sono.q;
        if(q) { const p = { 1:10, 2:6, 3:2, 4:0, 5:-2 }[q] || 0; if(p > 0) nota -= pen(p, 'Qualidade do sono ' + ['', 'muito ruim', 'ruim', 'regular'][q]); else if(p < 0){ nota += 2; F.push({ t:'Sono de boa qualidade', pts:2, tipo:'pos' }); } }
        // RC 36.6: despertares e tempo acordado no meio da noite (o tempo acordado NÃO entra nas horas de sono)
        const rt = interrupcoes(c.sono);
        if(rt.pts) nota -= pen(rt.pts, rt.t);
        // dívida de sono: 3 noites anteriores somadas
        const ant = [1, 2, 3].map(i => ck[chaveDia(agora - i * DIA)]).filter(v => v && v.sono && +v.sono.h > 0).map(v => Math.max(0, alvo - v.sono.h));
        const divida = ant.reduce((a, b) => a + b, 0);
        if(ant.length >= 2 && divida >= 3) nota -= pen(5, 'Sono abaixo do habitual nas últimas noites (' + fmtH(divida) + ' acumuladas)');
      }
      const est = +c.est; if(est){ const p = { 1:0, 2:0, 3:4, 4:9, 5:14 }[est]; if(p) nota -= pen(p, 'Estresse ' + ['', '', '', 'moderado', 'alto', 'muito alto'][est]); }
      const can = +c.can; if(can){ const p = { 1:-2, 2:0, 3:5, 4:11, 5:18 }[can]; if(p > 0) nota -= pen(p, 'Cansaço ' + ['', '', '', 'moderado', 'alto', 'muito alto'][can]); else if(p < 0){ nota += 2; F.push({ t:'Você se sente descansado', pts:2, tipo:'pos' }); } }
      const dor = c.dor && +c.dor.n; if(dor){ const p = { 1:3, 2:7, 3:12 }[dor]; nota -= pen(p, 'Dor muscular ' + ['', 'leve', 'moderada', 'forte'][dor] + (dorReg.length ? ' (' + dorReg.join(', ') + ')' : '')); }
    } else {
      const rel = (o.relatosCansaco || []).filter(t => t >= agora - 2 * DIA).length;
      if(rel) nota -= pen(8, 'Você contou que estava cansado nos últimos 2 dias');
    }
    nota = clamp(Math.round(nota), 0, cob.nivel === 'poucos' ? 85 : 100);
    if(!(checkHoje && checkHoje.sono && +checkHoje.sono.h > 0)) F.push({ t:'Sem registro de sono desta noite: a nota usa os treinos' + (checkHoje ? ' e o que você informou' : '') + ' (não conta como sono ruim)', pts:0, tipo:'info' });
    if(cob.nivel === 'poucos') F.push({ t:'Poucos dados: avaliação conservadora (no máximo 85)', pts:0, tipo:'info' });
    const reg = regularidade(ck, agora);
    R.sono = Object.assign({ hoje: checkHoje && checkHoje.sono && +checkHoje.sono.h > 0 ? +checkHoje.sono.h : null }, cob.sono, reg);
    if(reg.irregular) F.push({ t:'Horários de dormir variando bastante nas últimas noites (' + reg.variacaoMin + ' min)', pts:0, tipo:'info' });
    if(estimado) F.push({ t:'Esforço de algumas sessões estimado (sem nota de esforço registrada)', pts:0, tipo:'info' });
    if(!F.some(f => f.tipo === 'neg')) F.unshift({ t:'Nenhum sinal de carga acima do que você costuma recuperar', pts:0, tipo:'pos' });

    R.confianca = { boa:'alta', parcial:'media', poucos:'baixa' }[cob.nivel];   // nome antigo, mantido para quem já usa
    R.nota = nota; R.faixa = faixaDe(nota);
    return comRecomendacao(R, o);
  }
  // ---------------- RC 36.11: confiabilidade (separada da nota) ----------------
  // pontos: treinos registrados (até 2), sono desta noite (2), sono em 4+ das últimas 7 noites (1),
  // esforço anotado na maioria das sessões (1), cansaço/estresse informados hoje (1).
  function cobertura(sessoes, ck, checkHoje, agora, n28){
    const s14 = sessoes.filter(s => s.at >= agora - 14 * DIA);
    const comRpe = s14.length ? s14.filter(s => +s.rpe > 0).length / s14.length : 0;
    const sonoHoje = !!(checkHoje && checkHoje.sono && +checkHoje.sono.h > 0);
    const noites = [];
    for(let i = 0; i < 7; i++){ const v = ck[chaveDia(agora - i * DIA)]; if(v && v.sono && +v.sono.h > 0) noites.push(+v.sono.h); }
    const subj = !!(checkHoje && (checkHoje.est || checkHoje.can));
    const pts = (n28 >= 8 ? 2 : n28 >= 3 ? 1 : 0) + (sonoHoje ? 2 : 0) + (noites.length >= 4 ? 1 : 0) + (comRpe >= 0.6 ? 1 : 0) + (subj ? 1 : 0);
    const nivel = pts >= 5 ? 'boa' : pts >= 3 ? 'parcial' : 'poucos';
    const base = [];
    base.push(n28 ? 'nos treinos das últimas 4 semanas (' + n28 + ' dia' + (n28 > 1 ? 's' : '') + ')' : 'em poucos treinos');
    if(noites.length) base.push(noites.length === 1 ? 'em 1 registro de sono nesta semana' : 'em ' + noites.length + ' registros de sono nesta semana');
    if(subj) base.push('no cansaço e estresse de hoje');
    const falta = [];
    if(!sonoHoje) falta.push('sono desta noite');
    if(comRpe < 0.6 && s14.length) falta.push('esforço das sessões');
    if(!subj) falta.push('cansaço de hoje');
    return { nivel, rotulo: { boa:'Boa', parcial:'Parcial', poucos:'Poucos dados' }[nivel], pts,
      texto: 'Avaliação baseada ' + (base.length > 1 ? base.slice(0, -1).join(', ') + ' e ' + base[base.length - 1] : base[0]) + '.',
      falta, sono: { noites7: noites.length, media7: noites.length ? +(noites.reduce((a, b) => a + b, 0) / noites.length).toFixed(2) : null } };
  }
  // regularidade dos horários de dormir (só com 4+ noites com horário nas últimas 14)
  function minutoDoDia(hhmm){ const m = /^(\d{1,2}):(\d{2})$/.exec(String(hhmm || '')); if(!m) return null; const h = +m[1], mi = +m[2]; return h > 23 || mi > 59 ? null : h * 60 + mi; }
  function regularidade(ck, agora){
    const L = [];
    for(let i = 0; i < 14; i++){ const v = ck[chaveDia(agora - i * DIA)]; const d = v && v.sono && minutoDoDia(v.sono.deitou); if(d != null) L.push(d < 12 * 60 ? d + 1440 : d); }   // 00:30 vira 24:30
    if(L.length < 4) return { noitesComHorario: L.length, variacaoMin: null, irregular: null };
    const med = L.reduce((a, b) => a + b, 0) / L.length;
    const dp = Math.sqrt(L.reduce((a, b) => a + (b - med) * (b - med), 0) / L.length);
    return { noitesComHorario: L.length, variacaoMin: Math.round(dp), irregular: dp > 75, deitouMedio: Math.round(med) % 1440 };
  }
  // dormiu às X, acordou às Y (atravessa a meia-noite) e ficou Z min acordado no meio → tempo na cama e dormindo
  function sonoDeHorarios(deitou, levantou, acordadoMin){
    const a = minutoDoDia(deitou), b = minutoDoDia(levantou);
    if(a == null || b == null) return { ok:false, erro:'horario' };
    let cama = (b - a + 1440) % 1440;
    if(cama === 0) return { ok:false, erro:'iguais' };
    if(cama < 60) return { ok:false, erro:'curto', cama };
    if(cama > 16 * 60) return { ok:false, erro:'longo', cama };
    const acc = Math.max(0, +acordadoMin || 0);
    if(acc >= cama) return { ok:false, erro:'acordado', cama };
    return { ok:true, cama, dormindo: cama - acc };
  }

  // RC 36.6: horas com minutos ("7 h 20 min"), arredondando o total para o minuto (antes: só meia em meia hora)
  function fmtH(h){
    const t = Math.max(0, Math.round((+h || 0) * 60)), hh = Math.floor(t / 60), mm = t % 60;
    return !hh ? mm + ' min' : !mm ? hh + ' h' : hh + ' h ' + mm + ' min';
  }
  // despertares (vezes) e minutos acordado no meio da noite → penalidade e motivo
  function interrupcoes(sono){
    const s = sono || {};
    const desp = s.desp == null ? null : +s.desp, acc = s.acordado == null ? null : +s.acordado;
    let pts = 0, t = '';
    if(acc != null && acc >= 60){ pts = 6; t = 'Ficou ' + fmtH(acc / 60) + ' acordado durante a noite'; }
    else if(acc != null && acc >= 30){ pts = 4; t = 'Ficou ' + fmtH(acc / 60) + ' acordado durante a noite'; }
    if(desp != null && desp >= 3 && pts < 3){ pts = 3; t = 'Acordou ' + desp + ' vezes durante a noite'; }
    if(!pts && s.acordou && desp == null && acc == null){ pts = 3; t = 'Acordou várias vezes à noite'; }   // registro antigo (RC 36.1–36.5)
    return { pts, t };
  }
  // qualidade estimada a partir do que foi informado (1 muito ruim … 5 ótima); null se não há o que estimar
  function qualidadeEstimada(sono, habitual){
    const s = sono || {};
    const h = +s.h > 0 ? +s.h : null, desp = s.desp == null ? null : +s.desp, acc = s.acordado == null ? null : +s.acordado;
    if(h == null && desp == null && acc == null) return null;
    let q = 4;
    if(h != null){
      const alvo = Math.max(7, +habitual || 7.5), def = alvo - h;
      if(def >= 2) q -= 2; else if(def >= 1) q -= 1;
      else if(h >= alvo && !(desp >= 2) && !(acc >= 20)) q += 1;
      if(h < 5) q -= 1;
    }
    if(acc != null){ if(acc >= 60) q -= 2; else if(acc >= 30) q -= 1; }
    if(desp != null && desp >= 3 && !(acc >= 30)) q -= 1;
    if(desp != null && desp >= 5) q -= 1;
    return Math.max(1, Math.min(5, q));
  }

  // ---------------- recomendação do dia: nota geral × músculos do treino planejado ----------------
  function comRecomendacao(R, o){
    const th = o.treinoHoje || {};
    const alvo = (th.tipo === 'run' ? ['quadriceps', 'panturrilha', 'posteriores', 'gluteos'] : (th.musculos || [])).filter(m => R.musculos[m]);
    const baixos = alvo.filter(m => R.musculos[m].rec < 60);
    const medios = alvo.filter(m => R.musculos[m].rec >= 60 && R.musculos[m].rec < 75);
    const lista = ms => { const n = ms.map(m => NOME[m].toLowerCase()); return n.length <= 1 ? n.join('') : n.slice(0, -1).join(', ') + ' e ' + n[n.length - 1]; };
    let r;
    if(th.feito){
      const rec = Object.keys(R.musculos).filter(m => R.musculos[m].carga48 && R.musculos[m].rec < 85);
      r = { nivel:'feito', titulo:'Treino de hoje feito', texto: rec.length ? 'Recuperação em andamento: ' + lista(rec.slice(0, 3)) + '.' : 'Agora é recuperação.' };
    } else if(!R.temDados){
      r = { nivel:'sem-dados', titulo: th.tipo ? 'Siga o treino planejado' : 'Dia sem treino no plano',
        texto:'A estimativa de recuperação começa depois de alguns treinos registrados. Se quiser, faça o check-in de hoje.' };
    } else if(!th.tipo){
      r = { nivel:'descanso-plano', titulo:'Hoje é dia de descanso no plano',
        texto: R.nota < 60 ? 'Sua recuperação está ' + R.faixa.rotulo.toLowerCase() + ': aproveite para descansar de verdade.' : 'Se quiser se mexer, uma caminhada leve não atrapalha.' };
    } else if(R.nota < 40){
      r = { nivel:'descanso', titulo:'Hoje vale priorizar o descanso', texto:'A recuperação está muito baixa. Descansar ou fazer só uma caminhada leve rende mais do que forçar o treino.' };
    } else if(R.nota < 60){
      r = { nivel:'leve', titulo:'Faça a versão leve do treino', texto:'Uma série a menos por exercício e esforço moderado, parando com 2 a 3 repetições de folga.' };
    } else if(baixos.length){
      r = { nivel:'ajustar', titulo: (th.tipo === 'run' ? 'Pernas ainda cansadas para a corrida' : lista(baixos).replace(/^./, c => c.toUpperCase()) + ' ainda em recuperação'),
        texto: th.tipo === 'run' ? 'A recuperação geral está ' + R.faixa.rotulo.toLowerCase() + ', mas as pernas receberam carga recente. Corra em ritmo leve e deixe tiros ou longão para outro dia.'
          : 'A recuperação geral está ' + R.faixa.rotulo.toLowerCase() + ', mas o treino de hoje usa músculos que ainda estão se recuperando. Faça o treino segurando a carga nesses exercícios, ou troque a ordem com outro treino da semana.' };
    } else if(R.nota < 75 || medios.length){
      r = th.tipo === 'run'
        ? { nivel:'manter', titulo:'Corra o planejado, sem forçar além', texto:'Mantenha o ritmo previsto para o treino' + (medios.length ? '; ' + lista(medios) + ' ainda não estão 100%.' : '.') }
        : { nivel:'manter', titulo:'Treine normalmente, sem buscar recorde', texto:'Mantenha as cargas da última vez' + (medios.length ? '; ' + lista(medios) + ' ainda não estão 100%.' : '.') };
    } else {
      r = { nivel:'boa', titulo:'Pode seguir o treino planejado', texto: alvo.length ? 'Recuperação ' + R.faixa.rotulo.toLowerCase() + ' e os músculos do treino de hoje estão prontos.' : 'Recuperação ' + R.faixa.rotulo.toLowerCase() + '.' };
    }
    r.alvo = alvo; r.baixos = baixos; r.medios = medios;
    r.prontidao = { boa:'boa', 'descanso-plano':'boa', feito:'boa', 'sem-dados':'boa', manter:'manter', ajustar:'manter', leve:'leve', descanso:'leve' }[r.nivel];
    R.recomendacao = r;
    return R;
  }

  // nota de cada um dos últimos n dias (às 8h), para o histórico em Progresso
  function historico(o, n){
    const out = [], hoje = dia0(o.agora || Date.now());
    for(let i = (n || 14) - 1; i >= 0; i--){
      const t = hoje - i * DIA + 8 * H;
      const r = calcular(Object.assign({}, o, { agora: Math.min(t, o.agora || Date.now()), treinoHoje:null }));
      out.push({ dia: hoje - i * DIA, nota: r.temDados ? r.nota : null, confianca: r.confianca });
    }
    return out;
  }
  // dicas a partir dos fatores negativos (o que fazer para melhorar)
  function dicas(R){
    const d = [];
    const tem = re => R.fatores.some(f => f.tipo === 'neg' && re.test(f.t));
    if(tem(/^Dormiu|Qualidade do sono|Acordou|acordado durante|Sono abaixo/)) d.push('Dormir mais cedo hoje ajuda mais do que qualquer ajuste no treino.');
    if(tem(/Carga recente|acima da sua média/)) d.push('Alterne grupos musculares e intensidade: um dia leve entre dois fortes acelera a recuperação.');
    if(tem(/dias seguidos/)) d.push('Um dia de descanso completo na semana mantém a evolução.');
    if(tem(/Esforço 9–10/)) d.push('Deixe 1 a 2 repetições de folga nas próximas sessões.');
    if(tem(/Estresse|Cansaço/)) d.push('Em dias de estresse alto, uma sessão mais curta e leve costuma render mais.');
    if(tem(/Dor muscular/)) d.push('Dor muscular costuma passar em 2 a 3 dias; movimento leve ajuda. Dor articular ou forte é outra coisa: use "Senti dor".');
    if(R.cobertura && R.cobertura.falta && R.cobertura.falta.includes('sono desta noite')) d.push('Registrar o sono (mesmo só a duração) deixa a avaliação mais confiável.');
    else if(!R.checkinHoje) d.push('O check-in de 10 segundos deixa a estimativa mais confiável.');
    return d.slice(0, 3);
  }

  return { T95, MUSCULOS, NOME, REGIAO, CARDIO, FAIXAS, chaveDia, esforco, faixaDe, semDuplicatas, doseSessao,
    referencia, calcular, historico, dicas, fmtH, interrupcoes, qualidadeEstimada, cobertura, regularidade, sonoDeHorarios, minutoDoDia };
})();
if(typeof module !== 'undefined' && module.exports) module.exports = MT36R;
if(typeof window !== 'undefined') window.MT36R = MT36R;
