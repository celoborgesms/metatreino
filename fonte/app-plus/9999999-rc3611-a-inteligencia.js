// =====================================================================
// RC 36.11 — INTELIGÊNCIA CENTRAL DO META ASSISTENTE (núcleo puro, roda no Node e no app)
//
// Um único lugar calcula o que o app sabe do aluno em TODAS as modalidades, só com o que foi
// registrado. Usado por:
//  • Meta Assistente local (sem chave e sem internet): resumo semanal, pontos de atenção;
//  • IA externa (com a chave do aluno): o resumo enviado é feito daqui, por assunto autorizado.
//
// Regras:
//  • cada modalidade com os próprios critérios: musculação (carga estimada, séries por grupo),
//    corrida e caminhada (ritmo em min/km), ciclismo (velocidade em km/h). Nunca mistura;
//  • tendência só com dados suficientes (senão "poucos-dados"), comparando janelas iguais;
//  • ausência de registro é "sem dados", nunca zero nem ruim;
//  • nada é inventado: cada número vem de um registro ou de uma conta sobre registros.
// Entrada: MTIntel.analisar(d, agora) com
//   d = { lift:{ history, plan, setup }, progress:{exId:[{date, sets:[{peso,reps}], sid}]},
//         run:{ history, plan, setup }, checkins:{'AAAA-MM-DD':{sono,...}}, recup: resultado MT36R (opcional),
//         metasCardio:{ caminhada:{min, vezes}, ... }, iaHistorico:[...] }
// Teste: testes/rc3611-inteligencia.test.js
// =====================================================================
const MTIntel = (function(){
  const DIA = 86400000;
  const r1 = v => Math.round(v * 10) / 10, r2 = v => Math.round(v * 100) / 100;
  const dia0 = t => { const d = new Date(t); d.setHours(0, 0, 0, 0); return d.getTime(); };
  const dataBR = t => { const d = new Date(t); return String(d.getDate()).padStart(2, '0') + '/' + String(d.getMonth() + 1).padStart(2, '0'); };
  const chaveDia = t => { const d = new Date(t); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  const fmtMin = m => { m = Math.round(m || 0); const h = Math.floor(m / 60), mm = m % 60; return h ? h + ' h' + (mm ? ' ' + mm + ' min' : '') : mm + ' min'; };
  const fmtRitmo = minKm => { if(!(minKm > 0)) return ''; let mm = Math.floor(minKm), ss = Math.round((minKm - mm) * 60); if(ss === 60){ mm++; ss = 0; } return mm + ':' + String(ss).padStart(2, '0') + '/km'; };
  const media = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : null;
  const br = v => String(v).replace('.', ',');
  const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

  // ---------------- musculação ----------------
  function e1rm(sets){
    let best = 0, bestReps = 0, txt = '';
    (sets || []).forEach(s => {
      const p = +s.peso || +s.kg || 0, r = +s.reps || 0;
      if(r <= 0) return;
      if(p > 0){ const v = p * (1 + Math.min(r, 15) / 30); if(v > best){ best = v; txt = p + 'kg×' + r; } }
      else if(r > bestReps){ bestReps = r; if(!best) txt = r + ' reps'; }
    });
    return best > 0 ? { v: best, txt, tipo:'carga' } : bestReps > 0 ? { v: bestReps, txt, tipo:'reps' } : null;
  }
  function nomesDoHistorico(H){
    const m = {};
    (H || []).forEach(h => (h.exercisesDone || []).forEach(x => { if(x && x.id) m[x.id] = { nome: x.name || x.id, grupo: x.part || '' }; }));
    return m;
  }
  function musculacao(d, agora){
    const H = ((d.lift || {}).history || []).filter(h => h && +h.at <= agora);
    const plan = (d.lift || {}).plan || null;
    if(!H.length) return { temDados:false, motivo:'Nenhum treino de musculação registrado.' };
    const nomes = nomesDoHistorico(H);
    const ini4 = agora - 28 * DIA, ini7 = agora - 7 * DIA;
    const rec4 = H.filter(h => +h.at >= ini4);
    // evolução por exercício (últimas 8 semanas)
    const evolucao = [];
    Object.entries(d.progress || {}).forEach(([id, L]) => {
      const S = (L || []).map(p => ({ at: +(p.date || p.at) || 0, r: e1rm(p.sets) })).filter(x => x.at && x.at >= agora - 56 * DIA && x.at <= agora && x.r).sort((a, b) => a.at - b.at);
      if(!S.length) return;
      const nm = nomes[id] || { nome: id, grupo:'' };
      const o = { nome: nm.nome, grupo: nm.grupo, sessoes: S.length, ultima: S[S.length - 1].r.txt, ultimaEm: dataBR(S[S.length - 1].at) };
      const dias = (S[S.length - 1].at - S[0].at) / DIA;
      if(S.length >= 3 && dias >= 14 && S[0].r.tipo === S[S.length - 1].r.tipo){
        // compara o melhor das 2 primeiras com o melhor das 2 últimas (menos sensível a um dia ruim)
        const a = Math.max(S[0].r.v, S[1].r.v), b = Math.max(S[S.length - 1].r.v, S[S.length - 2].r.v);
        const pct = (b - a) / a * 100;
        o.variacaoPct = r1(pct); o.semanas = Math.round(dias / 7);
        o.tendencia = pct >= 2.5 ? 'subindo' : pct <= -5 ? 'caindo' : 'estavel';
        o.inicio = S[0].r.txt;
      } else o.tendencia = 'poucos-dados';
      evolucao.push(o);
    });
    evolucao.sort((a, b) => b.sessoes - a.sessoes);
    const estagnados = evolucao.filter(e => e.tendencia === 'estavel' && e.sessoes >= 4 && e.semanas >= 3).map(e => e.nome);
    const subindo = evolucao.filter(e => e.tendencia === 'subindo').map(e => e.nome + ' (+' + br(e.variacaoPct) + '%)');
    const caindo = evolucao.filter(e => e.tendencia === 'caindo').map(e => e.nome + ' (' + br(e.variacaoPct) + '%)');
    // séries por grupo muscular (7 dias e média semanal das 4 semanas), frequência por grupo
    const series7 = {}, series28 = {}, diasGrupo = {};
    H.filter(h => +h.at >= ini4).forEach(h => (h.exercisesDone || []).forEach(x => {
      const g = x.part || (nomes[x.id] || {}).grupo; const n = +x.sets || 0; if(!g || !n) return;
      series28[g] = (series28[g] || 0) + n; if(+h.at >= ini7) series7[g] = (series7[g] || 0) + n;
      (diasGrupo[g] = diasGrupo[g] || new Set()).add(dia0(+h.at));
    }));
    const semanasCobertas = Math.max(1, Math.min(4, Math.ceil((agora - Math.max(ini4, Math.min(...H.map(h => +h.at)))) / (7 * DIA))));
    const mediaSem = {}; Object.keys(series28).forEach(g => { mediaSem[g] = r1(series28[g] / semanasCobertas); });
    const frequenciaPorGrupo = {}; Object.keys(diasGrupo).forEach(g => { frequenciaPorGrupo[g] = r1(diasGrupo[g].size / semanasCobertas); });
    const alertasVolume = [];
    Object.keys(series7).forEach(g => {
      const v = series7[g], m = mediaSem[g] || 0;
      if(v > 22) alertasVolume.push({ grupo: g, series7d: v, mediaSemanal: m, motivo:'mais de 22 séries na semana' });
      else if(semanasCobertas >= 3 && m >= 6 && v > 1.5 * m && v >= 14) alertasVolume.push({ grupo: g, series7d: v, mediaSemanal: m, motivo:'50% acima da sua média semanal' });
    });
    // plano: grupos sem estímulo em 14 dias, descansos e exercícios parecidos no mesmo treino
    const ini14 = agora - 14 * DIA, feitos14 = new Set();
    H.filter(h => +h.at >= ini14).forEach(h => (h.exercisesDone || []).forEach(x => { if(x.part) feitos14.add(x.part); }));
    const gruposPlano = new Set(), descansos = [], parecidos = [];
    ((plan && plan.workouts) || []).forEach(w => {
      const ex = w.exercises || [];
      ex.forEach(e => { if(e.part) gruposPlano.add(e.part); if(e.rest) descansos.push({ treino: w.k, exercicio: e.name, descanso: String(e.rest) }); });
      for(let i = 0; i < ex.length; i++) for(let j = i + 1; j < ex.length; j++){
        const a = ex[i], b = ex[j]; if(!a || !b || a.part !== b.part) continue;
        const raizA = norm(a.name).split(' ')[0], raizB = norm(b.name).split(' ')[0];
        const mesmoSub = a.sub && b.sub && norm(a.sub) === norm(b.sub);
        if(mesmoSub && raizA === raizB) parecidos.push({ treino: w.k, exercicios: [a.name, b.name], motivo:'mesmo movimento e mesmo músculo-alvo (' + a.sub + ')' });
      }
    });
    const semEstimulo = [...gruposPlano].filter(g => !feitos14.has(g));
    const rpes = rec4.filter(h => +h.rpe > 0).map(h => +h.rpe);
    const ult = H.slice().sort((a, b) => b.at - a.at)[0];
    return {
      temDados:true,
      ultimas4Semanas: { sessoes: rec4.length, diasPorSemana: r1(new Set(rec4.map(h => dia0(h.at))).size / semanasCobertas), esforcoMedio: rpes.length ? r1(media(rpes)) : null, sessoesComEsforco: rpes.length },
      ultimaSessao: ult ? { data: dataBR(ult.at), treino: ult.name || ult.id, duracao: fmtMin(+ult.duration || 0), diasAtras: Math.floor((dia0(agora) - dia0(ult.at)) / DIA) } : null,
      evolucao: evolucao.slice(0, 14), subindo, estagnados, caindo,
      seriesPorGrupo7dias: series7, seriesPorGrupoMediaSemanal: mediaSem, frequenciaPorGrupoSemanal: frequenciaPorGrupo,
      alertasVolume, gruposSemEstimulo14dias: semEstimulo, descansosNoPlano: descansos.slice(0, 24), exerciciosParecidos: parecidos.slice(0, 6),
      ficha: plan ? { tipo: plan.ficha ? 'Minha ficha (montada)' : 'Plano automático do app', treinos: (plan.workouts || []).length } : null
    };
  }

  // ---------------- corrida / caminhada / ciclismo (cada uma com o seu critério) ----------------
  const TIPOS = { corrida:['corrida'], caminhada:['caminhada'], ciclismo:['bike', 'ciclismo'] };
  const NOME_MOD = { corrida:'corrida', caminhada:'caminhada', ciclismo:'ciclismo' };
  function cardio(d, agora, mod){
    const H = ((d.run || {}).history || []).filter(h => h && +h.at <= agora && TIPOS[mod].includes(h.activity || 'corrida'))
      .map(h => ({ at: +h.at, km: +h.distance || 0, min: +h.duration || 0, rpe: +h.rpe || null, nome: h.name || '' })).filter(h => h.min > 0 || h.km > 0).sort((a, b) => a.at - b.at);
    if(!H.length) return { temDados:false, motivo:'Nenhuma atividade de ' + NOME_MOD[mod] + ' registrada.' };
    const usaVel = mod === 'ciclismo';
    const ritmo = h => h.km > 0.3 && h.min > 0 ? h.min / h.km : null;            // min/km (corrida, caminhada)
    const vel = h => h.km > 0.3 && h.min > 0 ? h.km / (h.min / 60) : null;       // km/h (ciclismo)
    const ind = usaVel ? vel : ritmo;
    const janela = (a, b) => H.filter(h => h.at >= a && h.at < b);
    const at4 = janela(agora - 28 * DIA, agora + 1), ant4 = janela(agora - 56 * DIA, agora - 28 * DIA);
    const m = L => { const v = L.map(ind).filter(x => x); return v.length ? media(v) : null; };
    let tendencia = 'poucos-dados', variacao = null;
    const vA = at4.map(ind).filter(x => x), vB = ant4.map(ind).filter(x => x);
    if(vA.length >= 3 && vB.length >= 3){
      const a = media(vA), b = media(vB);
      const pct = (a - b) / b * 100;                                          // ritmo: menor é melhor; velocidade: maior é melhor
      const melhor = usaVel ? pct : -pct;
      variacao = r1(melhor);
      tendencia = melhor >= 2 ? 'melhorando' : melhor <= -3 ? 'piorando' : 'estavel';
    }
    const semana = (a, b) => { const L = janela(a, b); return { atividades: L.length, km: r1(L.reduce((s, h) => s + h.km, 0)), minutos: Math.round(L.reduce((s, h) => s + h.min, 0)) }; };
    const s0 = semana(agora - 7 * DIA, agora + 1);
    const ant3 = [1, 2, 3].map(i => semana(agora - (i + 1) * 7 * DIA, agora - i * 7 * DIA));
    const mediaAnt = { km: r1(media(ant3.map(x => x.km))), minutos: Math.round(media(ant3.map(x => x.minutos))) };
    let aumentoBrusco = null;
    const temHist3 = H.some(h => h.at < agora - 21 * DIA);
    const base = mod === 'ciclismo' ? 'minutos' : 'km';
    const minimo = mod === 'corrida' ? 6 : mod === 'caminhada' ? 10 : 60;
    if(temHist3 && mediaAnt[base] > 0 && s0[base] >= minimo && s0[base] > 1.3 * mediaAnt[base])
      aumentoBrusco = { semana: s0[base], mediaAnterior: mediaAnt[base], unidade: base === 'km' ? 'km' : 'min', pct: Math.round((s0[base] / mediaAnt[base] - 1) * 100) };
    const porSemana = [];
    for(let i = 7; i >= 0; i--){ const a = agora - (i + 1) * 7 * DIA, b = agora - i * 7 * DIA; if(b < H[0].at) continue; porSemana.push(Object.assign({ ate: dataBR(b) }, semana(a, b + (i === 0 ? 1 : 0)))); }
    const diasAtivos4 = new Set(at4.map(h => dia0(h.at))).size;
    const fmt = v => usaVel ? (v ? r1(v) + ' km/h' : '') : fmtRitmo(v);
    const out = {
      temDados:true, modalidade: mod, criterio: usaVel ? 'velocidade média (km/h): maior é melhor' : 'ritmo médio (min/km): menor é melhor',
      ultimas4Semanas: { atividades: at4.length, diasPorSemana: r1(diasAtivos4 / 4), km: r1(at4.reduce((s, h) => s + h.km, 0)), tempo: fmtMin(at4.reduce((s, h) => s + h.min, 0)), media: fmt(m(at4)) },
      quatroSemanasAntes: ant4.length ? { atividades: ant4.length, media: fmt(m(ant4)) } : null,
      tendencia, variacaoPct: variacao,
      estaSemana: s0, mediaDas3SemanasAnteriores: mediaAnt, aumentoBrusco,
      porSemana, recentes: H.slice(-6).reverse().map(h => ({ data: dataBR(h.at), km: h.km ? r2(h.km) : null, tempo: fmtMin(h.min), [usaVel ? 'velocidade' : 'ritmo']: fmt(ind(h)), esforco: h.rpe ? h.rpe + '/10' : null, treino: h.nome || undefined }))
    };
    if(!usaVel){ const best = H.filter(h => h.at >= agora - 56 * DIA && h.km >= (mod === 'corrida' ? 3 : 2)).map(h => ({ h, v: ritmo(h) })).filter(x => x.v).sort((a, b) => a.v - b.v)[0];
      if(best) out.melhorRitmo8Semanas = { ritmo: fmtRitmo(best.v), data: dataBR(best.h.at), km: r2(best.h.km) }; }
    return out;
  }

  // ---------------- sono ----------------
  function sono(d, agora){
    const ck = d.checkins || {};
    const noites = []; let comHorario = 0, despertares = [];
    for(let i = 0; i < 28; i++){
      const k = chaveDia(agora - i * DIA), v = ck[k], s = v && v.sono;
      if(s && +s.h > 0){ noites.push({ i, h: +s.h }); if(s.deitou) comHorario++; if(s.desp != null) despertares.push(+s.desp); }
    }
    if(!noites.length) return { temDados:false, motivo:'Nenhum registro de sono nas últimas 4 semanas. A recuperação usa os treinos e o que mais foi informado.' };
    const ult7 = noites.filter(n => n.i < 7), ant = noites.filter(n => n.i >= 7);
    const R = d.recup || {};
    return {
      temDados:true,
      registros: { ultimos7dias: ult7.length, ultimos28dias: noites.length, comHorario },
      mediaUltimos7dias: ult7.length ? fmtMin(media(ult7.map(n => n.h)) * 60) : null,
      mediaSemanasAnteriores: ant.length >= 3 ? fmtMin(media(ant.map(n => n.h)) * 60) : null,
      ultimaNoite: noites[0].i === 0 ? fmtMin(noites[0].h * 60) : null,
      despertaresMedio: despertares.length >= 3 ? r1(media(despertares)) : null,
      regularidadeHorarios: R.sono && R.sono.variacaoMin != null ? { variacaoMin: R.sono.variacaoMin, irregular: R.sono.irregular } : 'poucos registros com horário (precisa de 4+ noites)',
      cobertura: ult7.length >= 5 ? 'boa' : ult7.length >= 2 ? 'parcial' : 'poucos registros nesta semana'
    };
  }

  // ---------------- recuperação (vem do motor MT36R) ----------------
  function recuperacao(d){
    const R = d.recup;
    if(!R) return { temDados:false };
    if(!R.temDados) return { temDados:false, motivo: 'Ainda sem estimativa (poucos treinos).', confiabilidade: R.cobertura ? R.cobertura.rotulo : null };
    return { temDados:true, nota: R.soMusculos ? 'sem nota geral: só há treinos, sem sono nem disposição informados' : R.nota + '/100', indicadores: R.ind ? { musculos: R.ind.mus.rot, sono: R.ind.sono.rot + (R.ind.sono.v == null ? '' : ' (' + R.ind.sono.v + '/100' + (R.ind.sono.origem === 'anteriores' ? ', pelas noites anteriores' : '') + ')'), disposicao: R.ind.disp.rot } : undefined, faixa: R.faixa && R.faixa.rotulo, confiabilidade: R.cobertura ? R.cobertura.rotulo : R.confianca,
      baseDaAvaliacao: R.cobertura ? R.cobertura.texto : '', faltaParaCompletar: R.cobertura ? R.cobertura.falta : [],
      fatores: (R.fatores || []).filter(f => f.tipo !== 'info').slice(0, 6).map(f => f.t + (f.pts ? ' (' + f.pts + ')' : '')),
      recomendacaoDoApp: R.recomendacao ? R.recomendacao.titulo : '' };
  }

  // ---------------- metas semanais de cardio (criadas pelo aluno ou aceitas da IA) ----------------
  function metas(d, agora){
    const M = d.metasCardio || {}, out = [];
    Object.entries(M).forEach(([mod, m]) => {
      if(!m || mod !== 'corrida') return;
      const L = ((d.run || {}).history || []).filter(h => h && TIPOS[mod].includes(h.activity || 'corrida') && +h.at >= agora - 7 * DIA && +h.at <= agora);
      out.push({ modalidade: mod, alvoMinutos: m.min || null, alvoVezes: m.vezes || null, feitoMinutos: Math.round(L.reduce((s, h) => s + (+h.duration || 0), 0)), feitoVezes: L.length });
    });
    return out;
  }

  // ---------------- o que a IA já sugeriu, se foi aplicado e o que aconteceu depois ----------------
  function historicoIA(d, agora, musc){
    const L = (d.iaHistorico || []).slice(-10);
    return L.map(r => {
      const o = { em: dataBR(r.em), tipo: r.tipo, mudanca: r.resumo, situacao: r.desfeitaEm ? 'desfeita em ' + dataBR(r.desfeitaEm) : 'aplicada' };
      if(!r.desfeitaEm && r.exercicio && musc && musc.evolucao){
        const e = musc.evolucao.find(x => norm(x.nome) === norm(r.exercicio));
        const depois = ((d.lift || {}).history || []).filter(h => +h.at > r.em && (h.exercisesDone || []).some(x => norm(x.name) === norm(r.exercicio))).length;
        o.depois = depois ? depois + ' sessão(ões) com ' + r.exercicio + (e && e.ultima ? '; última: ' + e.ultima : '') : 'ainda não treinou ' + r.exercicio + ' depois da mudança';
      } else if(!r.desfeitaEm && r.tipo === 'ficha'){
        const n = ((d.lift || {}).history || []).filter(h => +h.at > r.em).length;
        o.depois = n ? n + ' treino(s) feitos com a ficha nova' : 'nenhum treino feito com a ficha nova ainda';
      } else if(!r.desfeitaEm && /corrida|meta_semanal/.test(r.tipo)){
        const n = ((d.run || {}).history || []).filter(h => +h.at > r.em).length;
        o.depois = n + ' atividade(s) de corrida, caminhada ou ciclismo depois';
      }
      o.diasDesde = Math.floor((agora - r.em) / DIA);
      return o;
    });
  }

  // ---------------- semana (últimos 7 dias × 7 anteriores) e pontos locais ----------------
  function semana(d, agora, A){
    const conta = (a, b) => {
      const L = ((d.lift || {}).history || []).filter(h => +h.at >= a && +h.at < b).length;
      const C = {}; Object.keys(TIPOS).forEach(mod => { C[mod] = ((d.run || {}).history || []).filter(h => h && +h.at >= a && +h.at < b && TIPOS[mod].includes(h.activity || 'corrida')).length; });
      return Object.assign({ musculacao: L }, C);
    };
    const atual = conta(agora - 7 * DIA, agora + 1), anterior = conta(agora - 14 * DIA, agora - 7 * DIA);
    const total = Object.values(atual).reduce((a, b) => a + b, 0), totalAnt = Object.values(anterior).reduce((a, b) => a + b, 0);
    const pos = [], aten = [];
    const M = A.musculacao, plano = (((d.lift || {}).plan || {}).workouts || []).length;
    if(M.temDados && plano && atual.musculacao >= plano) pos.push(plano === 1 ? 'Fez o treino de musculação do plano.' : 'Fez os ' + plano + ' treinos de musculação do plano.');
    if(M.temDados && atual.musculacao && M.subindo.length) pos.push('Força estimada subindo nas últimas 8 semanas: ' + M.subindo.slice(0, 3).join(', ') + '.');
    ['corrida', 'caminhada', 'ciclismo'].forEach(mod => {
      const c = A[mod]; if(!c.temDados) return;
      if(c.tendencia === 'melhorando') pos.push((mod === 'ciclismo' ? 'Velocidade no ciclismo' : 'Ritmo na ' + mod) + ' melhorou ' + br(c.variacaoPct) + '% em relação às 4 semanas anteriores.');
      if(c.aumentoBrusco) aten.push('Volume de ' + mod + ' ' + c.aumentoBrusco.pct + '% acima da média das 3 semanas anteriores (' + br(c.aumentoBrusco.semana) + ' ' + c.aumentoBrusco.unidade + ').');
      if(c.tendencia === 'piorando') aten.push((mod === 'ciclismo' ? 'Velocidade no ciclismo' : 'Ritmo na ' + mod) + ' caiu ' + br(Math.abs(c.variacaoPct)) + '% em relação às 4 semanas anteriores.');
    });
    if(A.caminhada.temDados && atual.caminhada >= 3) pos.push('Caminhou em ' + atual.caminhada + ' dias da semana.');
    if(M.temDados) M.alertasVolume.forEach(v => aten.push(v.grupo + ': ' + v.series7d + ' séries em 7 dias (' + v.motivo + ').'));
    if(M.temDados && M.estagnados.length) aten.push('Sem evolução há 3+ semanas: ' + M.estagnados.slice(0, 3).join(', ') + '.');
    const S = A.sono;
    if(S.temDados && S.registros.ultimos7dias >= 3){
      const h = media(Object.entries(d.checkins || {}).filter(([k]) => k >= chaveDia(agora - 6 * DIA)).map(([, v]) => v && v.sono && +v.sono.h).filter(x => x > 0));
      if(h && h < 6.5) aten.push('Média de sono de ' + fmtMin(h * 60) + ' nos dias registrados.');
      else if(h && h >= 7) pos.push('Média de sono de ' + fmtMin(h * 60) + ' nos dias registrados.');
      if(S.regularidadeHorarios && S.regularidadeHorarios.irregular) aten.push('Horários de dormir variando bastante.');
    }
    if(!total && !d.ferias) aten.push('Nenhuma atividade registrada nos últimos 7 dias.');
    // uma recomendação prática, pela ordem de prioridade
    let rec;
    const brusco = ['corrida', 'caminhada', 'ciclismo'].map(m => [m, A[m]]).find(([, c]) => c.temDados && c.aumentoBrusco);
    const V = typeof MT32A !== 'undefined' ? MT32A : typeof require === 'function' ? require('./9999999-rc3632-f-assistente-nucleo.js') : null, temL = M.temDados && atual.musculacao > 0;
    if(d.ferias) rec = 'Aproveite as férias. O plano volta quando elas acabarem.';
    else if(brusco) rec = V.alvoTxt(brusco[0], brusco[1].aumentoBrusco);
    else if(M.temDados && M.alertasVolume.length) rec = 'Reduza algumas séries de ' + M.alertasVolume[0].grupo.toLowerCase() + ' na próxima semana.';
    else if(!total && !((d.lift || {}).history || []).length && !((d.run || {}).history || []).length) rec = 'Comece com uma sessão leve e curta e registre: é a partir daí que o app acompanha a sua evolução.';
    else if(!total) rec = 'Recomece com uma sessão leve e curta; o importante é voltar à rotina.';
    else if(S.temDados && aten.some(a => /Média de sono/.test(a))) rec = 'Priorize dormir mais cedo antes de aumentar a intensidade.';
    else if(M.temDados && M.estagnados.length) rec = 'Varie o estímulo de ' + M.estagnados[0] + ': mude a faixa de repetições ou troque por uma variação.';
    else if(M.temDados && plano && atual.musculacao < plano) rec = plano === 1 ? 'Tente encaixar o treino de musculação do plano.' : 'Tente encaixar os ' + plano + ' treinos de musculação do plano.';
    else rec = temL ? 'Mantenha a rotina e busque subir carga ou repetições onde a última série ficou fácil.' : 'Mantenha a rotina, com a maior parte das atividades em ritmo leve.';
    return { periodo: 'últimos 7 dias', atividades: atual, totalAtividades: total, semanaAnterior: anterior, totalSemanaAnterior: totalAnt, pontosPositivos: pos.slice(0, 4), pontosDeAtencao: aten.slice(0, 4), recomendacao: rec };
  }

  // ---------------- RC 36.12: evolução em 30, 60 e 90 dias ----------------
  // Cada janela é comparada com a janela ANTERIOR de mesmo tamanho, e só quando as duas têm registros
  // suficientes (senão: "dados insuficientes", com quantos registros há em cada uma). Números por semana,
  // para períodos com quantidades diferentes de dias não parecerem melhores ou piores à toa.
  function periodos(d, agora){
    agora = agora || Date.now();
    const L = ((d.lift || {}).history || []).filter(h => h && +h.at <= agora);
    const C = ((d.run || {}).history || []).filter(h => h && +h.at <= agora);
    const primeiro = Math.min(...L.map(h => +h.at), ...C.map(h => +h.at), agora);
    const out = {};
    [30, 60, 90].forEach(N => {
      const a = agora - N * DIA, b = agora - 2 * N * DIA;
      const sem = N / 7;
      const cobreAtual = Math.min(N, Math.max(0, (agora - primeiro) / DIA)), cobreAnt = Math.max(0, Math.min(N, (a - primeiro) / DIA));
      const o = { dias: N, comparadoCom: N + ' dias anteriores', dadosDe: Math.round(cobreAtual) + (Math.round(cobreAtual) === 1 ? ' dia' : ' dias') + ' com histórico nesta janela' };
      // musculação: sessões por semana e carga estimada (melhor do início × melhor do fim da janela)
      const la = L.filter(h => +h.at >= a), lb = L.filter(h => +h.at >= b && +h.at < a);
      const m = { sessoes: la.length, porSemana: r1(la.length / sem) };
      if(lb.length >= 3 && la.length >= 3 && cobreAnt >= N * 0.6) m.porSemanaAntes = r1(lb.length / sem);
      const evo = [];
      Object.entries(d.progress || {}).forEach(([id, P]) => {
        const S = (P || []).map(p => ({ at: +(p.date || p.at) || 0, r: e1rm(p.sets) })).filter(x => x.at >= a && x.at <= agora && x.r && x.r.tipo === 'carga').sort((x, y) => x.at - y.at);
        if(S.length >= 3 && (S[S.length - 1].at - S[0].at) >= 14 * DIA) evo.push((S[S.length - 1].r.v - S[0].r.v) / S[0].r.v * 100);
      });
      if(evo.length) m.cargaEstimada = { exerciciosComparados: evo.length, subindo: evo.filter(x => x >= 2.5).length, estaveis: evo.filter(x => x > -5 && x < 2.5).length, caindo: evo.filter(x => x <= -5).length, mediaPct: r1(media(evo)) };
      else m.cargaEstimada = 'dados insuficientes (precisa de 3+ sessões do mesmo exercício em 2+ semanas)';
      o.musculacao = la.length || lb.length ? m : 'sem registros';
      // cardio, cada um com o seu critério
      Object.entries(TIPOS).forEach(([mod, tipos]) => {
        const A = C.filter(h => tipos.includes(h.activity || 'corrida') && +h.at >= a), B = C.filter(h => tipos.includes(h.activity || 'corrida') && +h.at >= b && +h.at < a);
        if(!A.length && !B.length){ o[mod] = 'sem registros'; return; }
        const usaVel = mod === 'ciclismo';
        const ind = h => (+h.distance > 0.3 && +h.duration > 0) ? (usaVel ? +h.distance / (+h.duration / 60) : +h.duration / +h.distance) : null;
        const ma = media(A.map(ind).filter(x => x)), mb = media(B.map(ind).filter(x => x));
        const x = { atividades: A.length, porSemana: r1(A.length / sem), kmPorSemana: r1(A.reduce((s, h) => s + (+h.distance || 0), 0) / sem), minutosPorSemana: Math.round(A.reduce((s, h) => s + (+h.duration || 0), 0) / sem) };
        if(ma) x[usaVel ? 'velocidadeMedia' : 'ritmoMedio'] = usaVel ? r1(ma) + ' km/h' : fmtRitmo(ma);
        const ok = A.filter(ind).length >= 3 && B.filter(ind).length >= 3 && cobreAnt >= N * 0.6;
        if(ok){ const pct = (ma - mb) / mb * 100, melhor = usaVel ? pct : -pct; x.antes = { porSemana: r1(B.length / sem), [usaVel ? 'velocidadeMedia' : 'ritmoMedio']: usaVel ? r1(mb) + ' km/h' : fmtRitmo(mb) };
          x.mudanca = (melhor >= 2 ? 'melhorou ' : melhor <= -3 ? 'piorou ' : 'estável, ') + br(r1(Math.abs(melhor))) + '%'; }
        else x.mudanca = 'dados insuficientes para comparar: ' + (A.filter(ind).length < 3 ? 'poucos registros com distância neste período' : 'os ' + N + ' dias anteriores têm poucos registros');
        o[mod] = x;
      });
      // sono: registros e média (cobertura real)
      const S = Object.entries(d.checkins || {}).filter(([k, v]) => v && v.sono && +v.sono.h > 0 && new Date(k + 'T12:00').getTime() >= a);
      o.sono = S.length ? { registros: S.length, deNoites: N, media: fmtMin(media(S.map(([, v]) => +v.sono.h)) * 60), cobertura: S.length >= N * 0.6 ? 'boa' : S.length >= N * 0.25 ? 'parcial' : 'poucos registros' } : 'sem registros';
      out['ultimos' + N + 'dias'] = o;
    });
    return out;
  }

  function analisar(d, agora){
    agora = agora || Date.now(); d = d || {};
    const A = { geradoEm: new Date(agora).toISOString().slice(0, 10) };
    A.musculacao = musculacao(d, agora);
    A.corrida = cardio(d, agora, 'corrida');
    A.caminhada = cardio(d, agora, 'caminhada');
    A.ciclismo = cardio(d, agora, 'ciclismo');
    A.sono = sono(d, agora);
    A.recuperacao = recuperacao(d);
    A.metasSemanais = metas(d, agora);
    A.historicoIA = historicoIA(d, agora, A.musculacao);
    A.semana = semana(d, agora, A);
    return A;
  }
  return { analisar, periodos, e1rm, fmtRitmo, fmtMin, TIPOS };
})();
if(typeof module !== 'undefined' && module.exports) module.exports = MTIntel;
if(typeof window !== 'undefined'){
  window.MTIntel = MTIntel;
  // ---------- ligação com o app: monta a entrada a partir do estado (cache de 5 min) ----------
  (function(){
    let cache = { k:'', v:null };
    window.mtIntel = function(forcar){
      try{
        if(typeof state === 'undefined' || !state) return null;
        const L = ((state.modules || {}).lift || {}), Rn = ((state.modules || {}).run || {});
        const k = [typeof vacationActive === 'function' && !!vacationActive(), Math.floor(Date.now() / 300000), (L.history || []).length, (Rn.history || []).length, JSON.stringify((state.recup || {}).c || {}).length,
          JSON.stringify(state.metasCardio || {}), (state.iaHistorico || []).length, L.plan ? JSON.stringify(L.plan).length : 0].join('|');
        if(!forcar && cache.k === k && cache.v) return cache.v;
        let recup = null; try{ recup = window.mt36Recuperacao ? window.mt36Recuperacao() : null; }catch(e){}
        let ferias = false; try{ ferias = typeof vacationActive === 'function' && !!vacationActive(); }catch(e){}
        const v = MTIntel.analisar({ ferias, lift: L, progress: state.progress || {}, run: Rn, checkins: (state.recup || {}).c || {}, recup,
          metasCardio: state.metasCardio || {}, iaHistorico: state.iaHistorico || [] }, Date.now());
        cache = { k, v, d: { lift: L, progress: state.progress || {}, run: Rn, checkins: (state.recup || {}).c || {} } };
        return v;
      }catch(e){ try{ console.log('inteligência:', e && e.message); }catch(x){} return null; }
    };
    window.mtIntelPeriodos = function(){
      try{ window.mtIntel(); const d = cache.d || { lift: state.modules.lift, progress: state.progress, run: state.modules.run, checkins: (state.recup || {}).c };
        return MTIntel.periodos(d, Date.now()); }catch(e){ return null; }
    };
  })();
}
