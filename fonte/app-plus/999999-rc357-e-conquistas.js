// =====================================================================
// RC 35.7 (E) — conquistas / campo (Desafios) / medalhas mensais / eventos.
//
// Auditoria da RC 35.6 (o que já existia e foi MANTIDO):
//  • Catálogo de 51 conquistas (30 da RC22 + 21 que voltaram na RC29), com
//    secretas, XP por raridade (40/80/120), detalhe com data/critério/XP e
//    compartilhar pela central de cards. NENHUMA conquista nova, nenhum XP novo.
//  • Metas do mês bronze/prata/ouro (17 bases) + selo com 6 níveis; desafios
//    temáticos mensais + Carnaval/Páscoa/Halloween, meta por dias ativos
//    calculada da rotina, missões, medalha exclusiva (+120 XP já existente),
//    resgate em 7 dias e histórico de medalhas por mês.
//
// O que estava morto / injusto e esta camada corrige (só aqui, sem editar
// index.html/app-plus.js/versão; CSS injetado de forma idempotente):
//  1) "Próximas" não existia como lista alcançável: várias conquistas não
//     tinham progresso (primeiro PR, 5K/10K, calistenia, híbrido, dupla…),
//     a sequência mostrava só a atual (zerava) e o filtro era só por estado.
//     Agora: progresso real de todas as não-secretas, seção "Próximas
//     alcançáveis" (relevância pela modalidade, 1 por família, quanto falta)
//     e filtros Musculação/Corrida e cardio/Constância/Comunidade/Secretas.
//  2) Metas do mês: TODAS as 17 bases apareciam todo mês (o tema só mudava a
//     ordem) e os alvos escalavam só pelo nível — ouro de musculação pedia
//     18 treinos de quem treina 3x/semana, "semanas fortes" pedia 3+ dias de
//     quem tem plano de 2, sequência ouro pedia 7 dias seguidos (punindo o
//     descanso) e o fator proporcional do 1º mês era descartado pela
//     sobrescrita de mkDesafio. Agora: rotação de 4 bases/mês sem repetir
//     base em meses vizinhos, alvos com teto pelo plano real da pessoa,
//     sequência no máximo 4, fator do 1º mês restaurado e XP de cada degrau
//     à vista. Degrau já ganho continua ganho (nada é retirado).
//  3) Medalha mensal de CONSTÂNCIA relativa ao plano (nova, 1 por mês):
//     bronze/prata/ouro pelos dias ativos contra os dias planejados do mês
//     (descanso planejado não entra, férias/aniversário saem da conta, dia
//     pulado sai até 1/3, treino adaptado por dor conta igual, treino extra
//     compensa um dia trocado mas não passa de 100% — exagero não premia).
//     Sem XP extra de propósito: o XP continua vindo dos treinos e das metas
//     (não infla). Histórico por mês em Medalhas, guardado em
//     state.rc357Constancia (aditivo; só sobe de nível, nunca apaga/desce).
//  4) Eventos: meta nova nunca passa dos dias planejados no período (+1)
//     menos férias (participação já aberta mantém a meta congelada);
//     missões temáticas deixam de repetir a mesma em meses vizinhos e ficam
//     marcadas como opcionais; período/progresso/recompensa (+XP existente)
//     e o próximo evento (período, meta prevista, recompensa) à vista.
//  5) Anti-farm: treino vazio (sem duração/séries), duplicado (mesmo
//     conteúdo em até 30 min) e ritmo impossível não contam para progresso,
//     metas do mês, constância nem para destravar conquista de contagem
//     (a evidência usa o histórico válido; o contador vitalício é ajustado
//     só pelos registros inválidos ainda visíveis, para não punir quem tem
//     histórico antigo já limpo). XP já era calculado assim (RC29.1/30).
//  6) Reconstrução pelo histórico só ACRESCENTA: sequência histórica,
//     marcos e constância de meses passados entram com a data real da
//     evidência (ou marcados como aproximados), sem apagar conquista,
//     medalha ou data existente e sem ressuscitar revogadas.
// =====================================================================
const MT357E = (function(){
  const DIA = 86400000;
  const num = v => { const n = +v; return isFinite(n) ? n : 0; };
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  function dia0(t){ const d = new Date(t); d.setHours(0, 0, 0, 0); return d.getTime(); }
  function diaIdx(t){ const d = new Date(t).getDay(); return d === 0 ? 7 : d; }
  function semanaIni(t){ const d = new Date(dia0(t)); d.setDate(d.getDate() - (diaIdx(t) - 1)); return d.getTime(); }
  function mesIniDe(t){ const d = new Date(t); return new Date(d.getFullYear(), d.getMonth(), 1).getTime(); }
  function mesFimDe(t){ const d = new Date(t); return new Date(d.getFullYear(), d.getMonth() + 1, 1).getTime(); }
  function chaveMes(t){ const d = new Date(t); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0'); }

  // ---------- sessão válida / anti-farm ----------
  function tipoDe(x){
    if(!x) return '';
    if(x._t) return x._t;
    if(x.module === 'lift') return 'musculacao';
    return x.activity || 'corrida';
  }
  function seriesDe(x){
    if(!x) return 0;
    if(Array.isArray(x.exercisesDone))
      return x.exercisesDone.reduce((s, e) => s + (Array.isArray(e && e.sets) ? e.sets.length : Math.max(0, num(e && e.sets))), 0);
    return Math.max(0, num(x.series));
  }
  function exerciciosDe(x){ return x && Array.isArray(x.exercisesDone) ? x.exercisesDone.length : 0; }
  // Válida = registro que um treino de verdade deixa. Curto conta (turbo é
  // conquista secreta); vazio, futuro e ritmo impossível, não.
  function sessaoValida(x, agora){
    if(!x || !num(x.at)) return false;
    const now = agora || Date.now();
    if(num(x.at) > now + DIA) return false;
    const dur = num(x.duration), tipo = tipoDe(x);
    if(dur < 0 || dur > 600) return false;
    if(tipo === 'musculacao'){
      const s = seriesDe(x), ex = exerciciosDe(x);
      return dur >= 8 || s >= 4 || (ex >= 2 && s >= 2) || (dur >= 3 && s >= 1);
    }
    if(!['corrida', 'caminhada', 'bike'].includes(tipo)) return false;
    if(dur < 5) return false;
    const km = num(x.distance);
    if(km > 0){
      const pace = dur / km; // min/km, faixas generosas (só barra o impossível)
      const faixa = { corrida:[2.2, 25], caminhada:[4, 40], bike:[0.8, 12] }[tipo];
      if(pace < faixa[0] || pace > faixa[1]) return false;
      if(km > (tipo === 'bike' ? 300 : 120)) return false;
    }
    return true;
  }
  function assinatura(x){
    const tipo = tipoDe(x);
    if(tipo === 'musculacao')
      return ['L', String(x.name || ''), (x.exercisesDone || []).map(e => e && e.id).join(','), seriesDe(x)].join('|');
    return ['C', tipo, num(x.distance).toFixed(2), Math.round(num(x.duration))].join('|');
  }
  // Dedup: mesmo conteúdo em até 30 min = o mesmo treino salvo/importado duas
  // vezes (fica o registro mais rico). Teto de 2 sessões por modalidade/dia
  // para CONTAGEM (dia ativo continua 1); treino de verdade manhã+noite conta.
  function sessoesValidas(hist, agora){
    const now = agora || Date.now();
    const ordenadas = (hist || []).filter(x => sessaoValida(x, now)).slice().sort((a, b) => num(a.at) - num(b.at));
    const vistas = [], porSig = new Map();   // RC 36.32: procura só entre os de mesmo conteúdo (antes comparava cada treino com todos)
    ordenadas.forEach(x => {
      const sig = assinatura(x);
      const iguais = porSig.get(sig) || []; if(!iguais.length) porSig.set(sig, iguais);
      const i = iguais.find(n => Math.abs(num(vistas[n].at) - num(x.at)) <= 30 * 60000);
      if(i !== undefined){ const dup = vistas[i];
        if(seriesDe(x) > seriesDe(dup) || num(x.duration) > num(dup.duration)){
          vistas[i] = Object.assign({}, x, { _sig: sig });
        }
        return;
      }
      iguais.push(vistas.length); vistas.push(Object.assign({}, x, { _sig: sig }));
    });
    const porDiaTipo = {}, out = [];
    vistas.forEach(x => {
      const k = dia0(x.at) + '|' + tipoDe(x);
      porDiaTipo[k] = (porDiaTipo[k] || 0) + 1;
      if(porDiaTipo[k] <= 2) out.push(x);
    });
    return out;
  }
  function diasAtivosDe(sess, ini, fim){
    const s = new Set();
    (sess || []).forEach(x => { if(num(x.at) >= (ini || 0) && num(x.at) < (fim || Infinity)) s.add(dia0(x.at)); });
    return s;
  }
  function melhorSequencia(dias){
    const ds = [...new Set(dias || [])].sort((a, b) => a - b);
    let best = 0, cur = 0, prev = null, bestFim = null;
    ds.forEach(d => {
      cur = (prev !== null && Math.round((d - prev) / DIA) === 1) ? cur + 1 : 1;
      if(cur > best){ best = cur; bestFim = d; }
      prev = d;
    });
    return { dias: best, fimEm: bestFim };
  }
  function contagens(hist, agora){
    const sess = sessoesValidas(hist, agora);
    const por = t => sess.filter(x => tipoDe(x) === t);
    const km = (arr, teto) => arr.reduce((s, x) => s + clamp(num(x.distance), 0, teto), 0);
    const best = arr => arr.reduce((m, x) => Math.max(m, num(x.distance)), 0);
    const dias = diasAtivosDe(sess);
    const lift = por('musculacao'), run = por('corrida'), walk = por('caminhada'), bike = por('bike');
    const diasLift = diasAtivosDe(lift), diasRun = diasAtivosDe(run);
    const seg = melhorSequencia([...dias]);
    const segundas = new Set([...dias].filter(d => diaIdx(d) === 1));
    const modalidades = ['musculacao', 'corrida', 'caminhada', 'bike'].filter(t => por(t).length).length;
    // recorde de distância: uma corrida maior que todas as anteriores
    let maxKm = null, prDistEm = null;
    run.slice().sort((a, b) => num(a.at) - num(b.at)).forEach(x => {
      const k = num(x.distance);
      if(maxKm !== null && k > maxKm + 0.001 && !prDistEm) prDistEm = num(x.at);
      if(maxKm === null || k > maxKm) maxKm = k;
    });
    return {
      sess, total: sess.length, dias: dias.size,
      lift: lift.length, run: run.length, walk: walk.length, bike: bike.length,
      kmRun: km(run, 100), kmWalk: km(walk, 60), kmBike: km(bike, 250),
      bestRun: best(run), bestWalk: best(walk), bestBike: best(bike),
      melhorSeq: seg.dias, melhorSeqFim: seg.fimEm,
      segundas: segundas.size, modalidades,
      diasDuplos: [...diasLift].filter(d => diasRun.has(d)).length,
      prDistEm
    };
  }

  // ---------- progresso real por conquista ----------
  // ctx: { c:contagens, pr, caliDias, caliPrancha, caliSkill, caliMestre,
  //        hibSemanas, duplaDias, junSessoes, junSemanas, semana:[a,alvo],
  //        ajustado:{lift,run,walk,bike,kmRun,kmWalk,kmBike,total} }
  // "ajustado" = contador vitalício menos inválidos visíveis (histórico antigo
  // já limpo continua contando). Sem ajustado, vale a contagem visível.
  function progressoConquista(id, ctx){
    ctx = ctx || {}; const c = ctx.c || {}; const aj = ctx.ajustado || {};
    const v = (k, vis) => Math.max(num(vis), num(aj[k]));
    const mapa = {
      first_workout: [v('total', c.total), 1, 'treino'],
      week_goal: ctx.semana ? [num(ctx.semana[0]), Math.max(1, num(ctx.semana[1])), 'treinos na semana'] : null,
      consistent: [v('total', c.total), 12, 'treinos'],
      century: [v('total', c.total), 100, 'treinos'],
      streak_7: [num(c.melhorSeq), 7, 'dias seguidos'],
      streak_30: [num(c.melhorSeq), 30, 'dias seguidos'],
      lift_10: [v('lift', c.lift), 10, 'treinos de musculação'],
      lift_50: [v('lift', c.lift), 50, 'treinos de musculação'],
      lift_100: [v('lift', c.lift), 100, 'treinos de musculação'],
      first_pr: [num(ctx.pr) > 0 ? 1 : 0, 1, 'recorde pessoal'],
      pr_20: [num(ctx.pr), 20, 'recordes pessoais'],
      run_10: [v('run', c.run), 10, 'corridas'],
      run_50: [v('run', c.run), 50, 'corridas'],
      run_km_100: [v('kmRun', c.kmRun), 100, 'km corridos'],
      run_km_500: [v('kmRun', c.kmRun), 500, 'km corridos'],
      run_5k_run: [num(c.bestRun), 5, 'km numa corrida'],
      run_10k_run: [num(c.bestRun), 10, 'km numa corrida'],
      run_21k_run: [num(c.bestRun), 21, 'km numa corrida'],
      run_42k_run: [num(c.bestRun), 42, 'km numa corrida'],
      run_pr_distance: [c.prDistEm ? 1 : 0, 1, 'recorde de distância'],
      run_pr_pace: [ctx.prPace ? 1 : 0, 1, 'recorde de ritmo'],
      walk_10: [v('walk', c.walk), 10, 'caminhadas'],
      walk_5k: [num(c.bestWalk), 5, 'km numa caminhada'],
      bike_10: [v('bike', c.bike), 10, 'pedais'],
      bike_50k: [num(c.bestBike), 50, 'km num pedal'],
      bike_km_500: [v('kmBike', c.kmBike), 500, 'km pedalados'],
      cali_1: [num(ctx.caliDias) > 0 ? 1 : 0, 1, 'treino de calistenia'],
      cali_prancha: [ctx.caliPrancha ? 1 : 0, 1, 'série de 60 s'],
      cali_skill: [ctx.caliSkill ? 1 : 0, 1, 'habilidade registrada'],
      cali_mestre: [ctx.caliMestre ? 1 : 0, 1, 'exercício especialista'],
      hib_semana: [num(ctx.hibSemanas) > 0 ? 1 : 0, 1, 'semana híbrida'],
      hib_4sem: [num(ctx.hibSeguidas), 4, 'semanas híbridas seguidas'],
      hib_12: [num(ctx.hibSemanas), 12, 'semanas híbridas'],
      dupla_1: [num(ctx.duplaDias) > 0 ? 1 : 0, 1, 'treino junto'],
      dupla_5: [num(ctx.duplaDias), 5, 'dias treinando junto'],
      dupla_20: [num(ctx.duplaDias), 20, 'dias treinando junto'],
      jun_10: [num(ctx.junSessoes), 10, 'sessões no desafio juntos'],
      jun_4sem: [num(ctx.junSemanas), 4, 'semanas juntos seguidas'],
      monday: [num(c.segundas), 4, 'segundas-feiras'],
      double: [num(c.diasDuplos) > 0 ? 1 : 0, 1, 'dia com musculação e corrida'],
      versatile: [num(c.modalidades), 3, 'modalidades']
    };
    const nova = ctx.regras && ctx.regras[id]; if(nova && mapa[id]) return { atual: nova.n, alvo: nova.alvo, unidade: { consistent:'treinos', streak_7:'dias no plano', streak_30:'dias no plano', monday:'segundas seguidas' }[id] || mapa[id][2] };   // RC 36.61
    const n63 = ctx.novas63 && ctx.novas63[id]; if(n63) return { atual:n63.n, alvo:n63.alvo, unidade:{ ano_12meses:'meses no ritmo', lift_mil_ton:'toneladas', hib_100:'treinos e corridas', walk_km_200:'km caminhados', meio_ano:'semanas no ritmo', corpo_inteiro:'semanas completas', bike_20k:'km num pedal' }[id] || '' };   // RC 36.63
    const p = mapa[id];
    return p ? { atual: p[0], alvo: p[1], unidade: p[2] } : null;
  }
  function familiaDe(id){ return String(id || '').replace(/_(bronze|prata|ouro)$/, '').replace(/_\d+k?(_run)?$/, '').replace(/_\d+$/, ''); }
  function filtroDe(t){
    if(!t) return 'constancia';
    if(t.secret) return 'secretas';
    if(['lift', 'cali'].includes(t.cat)) return 'musculacao';
    if(['run', 'walk', 'bike', 'hibrido'].includes(t.cat)) return 'corrida';
    if(t.cat === 'dupla') return 'comunidade';
    return 'constancia'; // streak + geral (sem drama, clube dos 100, meta da semana…)
  }
  const FILTROS = [
    ['todas', 'Todos os tipos'], ['musculacao', 'Musculação'], ['corrida', 'Corrida e cardio'],
    ['constancia', 'Constância'], ['comunidade', 'Comunidade'], ['secretas', 'Secretas']
  ];
  const PRIMEIROS_PASSOS = ['first_workout', 'week_goal', 'lift_10', 'run_10', 'cali_1', 'hib_semana', 'dupla_1'];
  // Próximas alcançáveis: sem secreta bloqueada, sem modalidade que a pessoa
  // não pratica nem tem no plano, 1 por família, perto antes de longe.
  function proximas(catalogo, ganhas, progressos, relevante, limite){
    const tem = new Set(ganhas || []);
    const cand = [];
    (catalogo || []).forEach(t => {
      if(!t || t.secret || tem.has(t.id)) return;
      if(relevante && relevante(t) === false) return;
      const p = progressos && progressos[t.id];
      if(!p || !num(p.alvo)) return;
      const atual = Math.min(num(p.atual), num(p.alvo));
      const pct = atual / num(p.alvo);
      const falta = Math.max(0, num(p.alvo) - atual);
      const primeiro = PRIMEIROS_PASSOS.includes(t.id);
      if(pct < 0.2 && !primeiro) return;            // longe demais: lista morta
      if(pct === 0 && !primeiro) return;
      cand.push({ id: t.id, nome: t.name, desc: t.desc, cat: t.cat, atual, alvo: num(p.alvo),
        unidade: p.unidade || '', falta, pct, familia: familiaDe(t.id), primeiro });
    });
    cand.sort((a, b) => (b.pct - a.pct) || (a.falta - b.falta) || String(a.nome).localeCompare(String(b.nome)));
    const out = [], fams = new Set();
    cand.forEach(x => {
      if(out.length >= (limite || 3) || fams.has(x.familia)) return;
      fams.add(x.familia); out.push(x);
    });
    return out;
  }

  // ---------- constância mensal relativa ao plano ----------
  function tiersConstancia(planejados){
    const P = Math.max(0, Math.round(num(planejados)));
    if(P < 4) return null; // plano curto demais no mês: sem medalha, sem cobrança
    const bronze = Math.max(2, Math.round(P * 0.6));
    const prata = Math.max(bronze + (P >= 8 ? 1 : 0), Math.round(P * 0.8));
    const ouro = Math.max(prata, P >= 8 ? P - 1 : P); // ouro tolera ~1 falta; exagero não passa
    return { bronze, prata: Math.min(prata, ouro), ouro };
  }
  // planejados/ativos/ferias/pulados: arrays de timestamps (dia). Férias e
  // aniversário saem inteiros; pulado (descanso/dor escolhido) sai até 1/3.
  function constancia(o){
    o = o || {};
    const hoje = dia0(o.hoje || Date.now());
    const planejados = [...new Set((o.planejados || []).map(dia0))].sort((a, b) => a - b);
    const ferias = new Set((o.ferias || []).map(dia0));
    const pulados = new Set((o.pulados || []).map(dia0));
    const semFerias = planejados.filter(d => !ferias.has(d));
    const tetoPulo = Math.floor(semFerias.length / 3);
    let pulosUsados = 0;
    const efetivos = semFerias.filter(d => {
      if(pulados.has(d) && pulosUsados < tetoPulo){ pulosUsados++; return false; }
      return true;
    });
    const tiers = tiersConstancia(efetivos.length);
    const ativos = new Set((o.ativos || []).map(dia0));
    const feitos = [...ativos].filter(d => d >= num(o.mesIni) && d < num(o.mesFim)).length;
    const ateHoje = efetivos.filter(d => d < hoje || (d === hoje && ativos.has(d))).length;
    const restantes = efetivos.filter(d => d > hoje || (d === hoje && !ativos.has(d))).length;
    let nivel = null;
    if(tiers) ['ouro', 'prata', 'bronze'].forEach(n => { if(!nivel && feitos >= tiers[n]) nivel = n; });
    let proximo = null;
    if(tiers){
      const prox = ['bronze', 'prata', 'ouro'].find(n => feitos < tiers[n]);
      if(prox) proximo = { nivel: prox, falta: tiers[prox] - feitos, possivel: feitos + restantes >= tiers[prox] };
    }
    return {
      planejados: efetivos.length, planejadosBrutos: planejados.length,
      feriasFora: planejados.length - semFerias.length, pulosFora: pulosUsados,
      ateHoje, restantes, feitos, tiers, nivel, proximo,
      pct: efetivos.length ? Math.min(100, Math.round(feitos / efetivos.length * 100)) : 0
    };
  }
  const ORDEM_NIVEL = { bronze: 1, prata: 2, ouro: 3 };
  // Só acrescenta/sobe: nível nunca desce, data do nível nunca muda para depois,
  // mês guardado nunca some (mesmo se o histórico for limpo/editado).
  function mesclaConstancia(anterior, mk, novo, agora){
    const out = Object.assign({}, anterior || {});
    if(!mk || !novo || !novo.nivel) return { mapa: out, mudou: false };
    const velho = out[mk];
    if(velho && ORDEM_NIVEL[velho.nivel] > ORDEM_NIVEL[novo.nivel]) return { mapa: out, mudou: false };
    if(velho && velho.nivel === novo.nivel && num(velho.feitos) >= num(novo.feitos)) return { mapa: out, mudou: false };
    out[mk] = {
      nivel: novo.nivel,
      feitos: Math.max(num(velho && velho.feitos), num(novo.feitos)),
      planejados: num(novo.planejados) || num(velho && velho.planejados),
      em: velho && velho.nivel === novo.nivel && velho.em ? velho.em : (agora || Date.now())
    };
    return { mapa: out, mudou: true };
  }

  // ---------- metas do mês: rotação + teto pelo plano ----------
  const ROTACAO = {
    1: ['semanas', 'grupos', 'cardio', 'lift'],
    2: ['series', 'minutos', 'km', 'pernas'],
    3: ['mix', 'variedade', 'longao', 'bike'],
    4: ['semanas', 'pernas', 'caminhada', 'series'],
    5: ['prs', 'km', 'variedade', 'minutos'],
    6: ['mix', 'grupos', 'cardio', 'dias'],
    7: ['semanas', 'series', 'longao', 'early'],
    8: ['prs', 'pernas', 'km', 'variedade'],
    9: ['dias', 'mix', 'grupos', 'cardio'],
    10: ['variedade', 'caminhada', 'minutos', 'series'],
    11: ['semanas', 'lift', 'mix', 'longao'],
    12: ['dias', 'minutos', 'variedade', 'pernas']
  };
  const CAT_BASE = { dias:'geral', seq:'geral', semanas:'geral', minutos:'geral', early:'geral',
    mix:'ambos', lift:'lift', series:'lift', variedade:'lift', grupos:'lift', prs:'lift', pernas:'lift',
    km:'run', cardio:'run', longao:'run', caminhada:'run', bike:'run' };
  function rotacaoMes(mes, temLift, temRun){
    const m = ((Math.round(num(mes)) - 1) % 12 + 12) % 12 + 1;
    const serve = b => { const c = CAT_BASE[b]; return c === 'geral' || (c === 'lift' && temLift) || (c === 'run' && temRun) || (c === 'ambos' && temLift && temRun); };
    const out = (ROTACAO[m] || []).filter(serve);
    const reserva = ['dias', 'semanas', 'minutos', 'lift', 'cardio', 'grupos', 'series', 'km'];
    reserva.forEach(b => { if(out.length < 4 && serve(b) && !out.includes(b)) out.push(b); });
    return out.slice(0, 4);
  }
  // Alvos bronze/prata/ouro com teto pelo plano. ctx: {escala, fator (1º mês
  // proporcional), planejadosMes, liftMes, runMes, kmPlanoMes}
  function tiersMeta(base, tiers, ctx){
    ctx = ctx || {};
    const escala = num(ctx.escala) || 1;
    const fixo = ['prs', 'longao', 'grupos'].includes(base);
    const fator = fixo ? 1 : clamp(num(ctx.fator) || 1, 0.25, 1);
    let alvos = (tiers || []).map(t => Math.max(1, Math.round(num(t) * escala * fator)));
    const P = num(ctx.planejadosMes), L = num(ctx.liftMes), R = num(ctx.runMes);
    const teto = (i, max) => { if(max > 0) alvos[i] = Math.min(alvos[i], Math.max(1, Math.round(max))); };
    if(base === 'seq') alvos = [Math.min(alvos[0], 2), Math.min(alvos[1], 3), Math.min(alvos[2], 4)]; // descanso não é falha
    if(base === 'early') alvos = [Math.min(alvos[0], 1), Math.min(alvos[1], 2), Math.min(alvos[2], 3)];
    if(base === 'prs') alvos = [1, Math.min(alvos[1], 2), Math.min(alvos[2], 3)]; // recorde não se farma
    if(base === 'dias' && P){ teto(0, Math.max(3, P - 4)); teto(1, P); teto(2, P + 2); }
    if(base === 'lift' && L){ teto(0, Math.ceil(L * 0.55)); teto(1, Math.ceil(L * 0.8)); teto(2, L); }
    if(base === 'cardio' && (R || P)){ teto(0, Math.ceil((R || P) * 0.6)); teto(1, R || P); teto(2, (R || P) + 2); }
    if(base === 'mix' && L && R){ const m = Math.min(L, R + 2); teto(0, Math.ceil(m * 0.5)); teto(1, Math.ceil(m * 0.75)); teto(2, m); }
    if(base === 'pernas' && L){ teto(0, 2); teto(1, Math.ceil(L / 4) + 1); teto(2, Math.ceil(L / 2) + 1); }
    if(base === 'series' && L){ teto(0, L * 10); teto(1, L * 15); teto(2, L * 20); }
    if(base === 'variedade' && L){ teto(2, L * 6); }
    if(base === 'minutos' && P){ teto(0, P * 35); teto(1, P * 55); teto(2, P * 75); }
    if(base === 'km' && num(ctx.kmPlanoMes) > 0){
      const K = num(ctx.kmPlanoMes);
      teto(0, Math.max(5, K * 0.5)); teto(1, Math.max(8, K * 0.85)); teto(2, Math.max(12, K * 1.15));
    }
    // monotonicidade sem inventar degrau impossível
    alvos[1] = Math.max(alvos[1], alvos[0]);
    alvos[2] = Math.max(alvos[2], alvos[1]);
    return alvos;
  }
  // Meta de evento novo: nunca acima do planejado no período (+1) menos férias.
  function metaEventoCap(alvoBase, o){
    o = o || {};
    let alvo = Math.max(2, Math.round(num(alvoBase)) || 2);
    if(num(o.diasPeriodo) > 0) alvo = Math.min(alvo, Math.max(2, Math.round(num(o.diasPeriodo))));
    if(num(o.planejadosPeriodo) > 0){
      const cap = Math.max(2, Math.round(num(o.planejadosPeriodo) - num(o.feriasPlanejados)) + 1);
      alvo = Math.min(alvo, cap);
    }
    return alvo;
  }
  // Reconstrução: só acrescenta, data mais antiga vence, revogada não volta.
  function mesclaConquistas(atual, evidencias){
    const trophies = (atual && atual.trophies || []).slice();
    const dates = Object.assign({}, atual && atual.trophyDates || {});
    const rev = (atual && atual.conqRevogadas) || {};
    const novas = [];
    (evidencias || []).forEach(ev => {
      if(!ev || !ev.id || rev[ev.id]) return;
      if(!trophies.includes(ev.id)){ trophies.push(ev.id); novas.push(ev.id); }
      if(ev.data && (!dates[ev.id] || ev.data < dates[ev.id])) dates[ev.id] = ev.data;
    });
    return { trophies, trophyDates: dates, novas };
  }

  return { DIA, dia0, diaIdx, semanaIni, mesIniDe, mesFimDe, chaveMes, tipoDe, seriesDe,
    sessaoValida, assinatura, sessoesValidas, diasAtivosDe, melhorSequencia, contagens,
    progressoConquista, familiaDe, filtroDe, FILTROS, proximas, tiersConstancia, constancia,
    mesclaConstancia, ROTACAO, CAT_BASE, rotacaoMes, tiersMeta, metaEventoCap, mesclaConquistas };
})();
if(typeof module !== 'undefined' && module.exports) module.exports = MT357E;

// =====================================================================
// Integração no navegador (não roda em Node/testes de lógica)
// =====================================================================
(function(){
  if(typeof window === 'undefined' || typeof document === 'undefined') return;
  const E = MT357E;
  const esc = s => (typeof mtEsc === 'function' ? mtEsc(s) : String(s == null ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'));
  const temState = () => typeof state !== 'undefined' && state && state.modules;
  const XP_META = { bronze: 40, prata: 60, ouro: 90 }; // já existentes (EVO_XP.mes)
  const XP_SELO = 150, XP_EVENTO = 120;                 // já existentes (EVO_XP)

  function histBruto(){ try{ return mtHist(); }catch(e){ return []; } }
  function sessValidas(){ return E.sessoesValidas(histBruto()); }
  function ajustado(){
    // contador vitalício menos os registros inválidos/duplicados ainda visíveis
    const bruto = histBruto(), validas = E.sessoesValidas(bruto);
    const conta = (arr, t) => arr.filter(x => E.tipoDe(x) === t).length;
    const km = (arr, t) => arr.filter(x => E.tipoDe(x) === t).reduce((s, x) => s + Math.max(0, +x.distance || 0), 0);
    const st = (temState() && state.stats) || {};
    const aj = (total, t) => Math.max(0, (+total || 0) - Math.max(0, conta(bruto, t) - conta(validas, t)));
    const ajKm = (total, t) => Math.max(0, (+total || 0) - Math.max(0, km(bruto, t) - km(validas, t)));
    const lift = aj(st.liftTotal, 'musculacao'), run = aj(st.runTotal, 'corrida');
    const walk = aj(st.walkTotal, 'caminhada'), bike = aj(st.bikeTotal, 'bike');
    return { lift, run, walk, bike, total: lift + run + walk + bike,
      kmRun: ajKm(st.runKmTotal, 'corrida'), kmWalk: ajKm(st.walkKmTotal, 'caminhada'), kmBike: ajKm(st.bikeKmTotal, 'bike') };
  }
  function ctxProgresso(){
    const c = E.contagens(histBruto());
    const ctx = { c, ajustado: ajustado(), pr: 0 };
    try{ ctx.regras = window.mt3661Regra ? window.mt3661Regra.todas() : null; }catch(e){}
    try{ ctx.novas63 = window.mt3663Regra ? window.mt3663Regra.todas() : null; }catch(e){}
    try{ ctx.pr = typeof mtPrTotal === 'function' ? mtPrTotal() : 0; }catch(e){}
    try{
      const regs = typeof _mtCaliRegistros === 'function' ? _mtCaliRegistros() : [];
      ctx.caliDias = new Set(regs.map(r => E.dia0(r.date))).size;
      regs.forEach(r => {
        const ex = (typeof CALI_EX !== 'undefined' && CALI_EX[r.id]) || null;
        if(!ex) return;
        if(ex.unit === 't' && /core|prancha/i.test((ex.grupo || '') + (ex.cadeia || '')) &&
           (r.sets || []).some(s => (+s.reps || 0) >= 60)) ctx.caliPrancha = true;
        if(ex.skill) ctx.caliSkill = true;
        if(ex.nivel >= 4) ctx.caliMestre = true;
      });
    }catch(e){}
    try{ // híbrido pelas sessões válidas (musculação + corrida/bike na semana)
      const sem = {};
      c.sess.forEach(x => {
        const w = E.semanaIni(x.at), t = E.tipoDe(x);
        sem[w] = sem[w] || { l: 0, r: 0 };
        if(t === 'musculacao' && !x.cali) sem[w].l++;
        if(t === 'corrida' || t === 'bike') sem[w].r++;
      });
      const hib = Object.keys(sem).filter(w => sem[w].l && sem[w].r).map(Number);
      ctx.hibSemanas = hib.length;
      let best = 0, cur = 0, prev = null;
      hib.sort((a, b) => a - b).forEach(w => {
        cur = (prev !== null && Math.round((w - prev) / (7 * E.DIA)) === 1) ? cur + 1 : 1;
        best = Math.max(best, cur); prev = w;
      });
      ctx.hibSeguidas = best;
    }catch(e){}
    try{ const D = typeof _mtDupla === 'function' ? _mtDupla() : null; ctx.duplaDias = D ? D.dias : 0; }catch(e){}
    try{
      ctx.junSessoes = typeof djMinhasSessoes === 'function' ? djMinhasSessoes() : 0;
      ctx.junSemanas = typeof djSemanas === 'function' ? djSemanas().seguidas : 0;
    }catch(e){}
    try{ // meta da semana: sessões válidas da semana contra o plano da semana
      const ini = E.semanaIni(Date.now());
      const feitos = c.sess.filter(x => x.at >= ini).length;
      let plano = 0;
      ['lift', 'run'].forEach(m => {
        const mod = state.modules[m];
        if(mod && mod.plan) plano += (mod.plan.workouts || []).length;
      });
      if(plano > 0) ctx.semana = [Math.min(feitos, plano), plano];
    }catch(e){}
    return ctx;
  }
  const novoRelevante = () => { let c0 = null;   // RC 36.32: a contagem do histórico é feita uma vez por lista, e não uma vez por medalha
    return t => relevante(t, () => c0 || (c0 = E.contagens(histBruto()))); };
  function relevante(t, conta){
    try{
      const lift = !!(state.modules.lift && (state.modules.lift.plan || (state.modules.lift.history || []).length));
      const run = !!(state.modules.run && (state.modules.run.plan || (state.modules.run.history || []).length));
      const c = conta();
      if(t.cat === 'lift' || t.cat === 'cali') return lift || c.lift > 0;
      if(t.cat === 'run') return run || c.run > 0;
      if(t.cat === 'walk') return run || c.walk > 0 || c.run > 0;
      if(t.cat === 'bike') return c.bike > 0;
      if(t.cat === 'hibrido') return lift && run;
      if(t.cat === 'dupla') return true; // comunidade/dupla: caminho aberto, progresso real mostra
      return true;
    }catch(e){ return true; }
  }

  // ---------- progresso real nas telas existentes ----------
  if(typeof window.trophyProgress === 'function'){
    const _prog = window.trophyProgress;
    window.trophyProgress = function(id){
      try{
        const p = E.progressoConquista(id, ctxProgresso());
        if(p) return [Math.min(p.atual, p.alvo), p.alvo];
      }catch(e){}
      return _prog.apply(this, arguments);
    };
    try{ trophyProgress = window.trophyProgress; }catch(e){}
  }

  // ---------- anti-farm no destrave + revogadas não voltam ----------
  if(typeof window.unlockTrophy === 'function'){
    const _unlock = window.unlockTrophy;
    window.unlockTrophy = function(id){
      try{
        if(temState() && state.conqRevogadas && state.conqRevogadas[id]) return false;
        if(temState() && !(state.trophies || []).includes(id)){
          const p = E.progressoConquista(id, ctxProgresso());
          // só barra quando temos evidência mensurável e ela não cumpre:
          // registro vazio/duplicado não destrava; o resto segue como antes
          // dupla/juntos/cali/híbrido já exigem evidência própria (parceiro,
          // séries) e o dado do parceiro pode chegar depois: não barrar aqui
          const semBarra = ['week_goal', 'run_pr_pace', 'dupla_1', 'dupla_5', 'dupla_20',
            'jun_10', 'jun_4sem', 'cali_1', 'cali_prancha', 'cali_skill', 'cali_mestre',
            'hib_semana', 'hib_4sem', 'hib_12'];
          if(p && p.atual < p.alvo && !semBarra.includes(id)) return false;
        }
      }catch(e){}
      return _unlock.apply(this, arguments);
    };
  }

  // ---------- plano do mês (para tetos e constância) ----------
  function diasPlanejados(ini, fim){
    try{ const z = window.mtMarcoZero ? mtMarcoZero() : 0; if(z > ini) ini = E.dia0(z); }catch(e){}   // RC 36.32: mês do recomeço conta a partir dele
    // datas em que algum plano prevê treino (união), a partir do início de cada plano
    const out = [];
    if(!temState()) return out;
    const mods = ['lift', 'run'].map(m => {
      const mod = state.modules[m];
      if(!mod) return null;
      let dias = ((mod.plan && mod.plan.workouts) || []).map(w => +w.dayIdx).filter(Boolean);
      if(!dias.length && mod.setup && Array.isArray(mod.setup.selectedDays)) dias = mod.setup.selectedDays.map(Number);
      if(!dias.length) return null;
      let start = 0;
      try{ start = typeof planStartTs === 'function' ? planStartTs(mod) : 0; }catch(e){}
      return { dias: new Set(dias), start: start ? E.dia0(start) : 0 };
    }).filter(Boolean);
    if(!mods.length) return out;
    for(let d = E.dia0(ini); d < fim; d += E.DIA){
      const dia = E.dia0(d + 3 * 3600000); // atravessa troca de horário
      if(mods.some(m => m.dias.has(E.diaIdx(dia)) && dia >= m.start)) out.push(dia);
    }
    return out;
  }
  function sessoesPlanejadasMes(m, ini, fim){
    const mod = temState() && state.modules[m];
    if(!mod || !mod.plan) return 0;
    const dias = new Set((mod.plan.workouts || []).map(w => +w.dayIdx).filter(Boolean));
    let start = 0;
    try{ start = typeof planStartTs === 'function' ? planStartTs(mod) : 0; }catch(e){}
    let n = 0;
    for(let d = E.dia0(ini); d < fim; d += E.DIA){
      const dia = E.dia0(d + 3 * 3600000);
      if(dias.has(E.diaIdx(dia)) && (!start || dia >= E.dia0(start))) n++;
    }
    return n;
  }
  function ctxMes(){
    const ini = E.mesIniDe(Date.now()), fim = E.mesFimDe(Date.now());
    let kmPlano = 0;
    try{
      const mod = state.modules.run;
      const porSemana = ((mod && mod.plan && mod.plan.workouts) || [])
        .reduce((s, w) => s + Math.max(0, +w.distance || +w.targetKm || 0), 0);
      kmPlano = porSemana * ((fim - ini) / (7 * E.DIA));
    }catch(e){}
    return {
      planejadosMes: diasPlanejados(ini, fim).length,
      liftMes: sessoesPlanejadasMes('lift', ini, fim),
      runMes: sessoesPlanejadasMes('run', ini, fim),
      kmPlanoMes: kmPlano
    };
  }

  // ---------- metas do mês: valores válidos, rotação e tetos ----------
  try{
    if(typeof DESAFIO_BASES !== 'undefined'){
      const noMes = x => x.at >= E.mesIniDe(Date.now()) && x.at < E.mesFimDe(Date.now());
      const val = {
        dias: () => E.diasAtivosDe(sessValidas().filter(noMes)).size,
        seq: () => E.melhorSequencia([...E.diasAtivosDe(sessValidas().filter(noMes))]).dias,
        semanas: () => {
          const planDias = new Set();
          ['lift', 'run'].forEach(m => {
            const mod = state.modules[m];
            ((mod && mod.plan && mod.plan.workouts) || []).forEach(w => planDias.add(+w.dayIdx));
          });
          const precisa = Math.min(3, planDias.size || 3); // plano de 2x: semana forte = 2 dias
          const porSem = {};
          E.diasAtivosDe(sessValidas().filter(noMes)).forEach(d => {
            const w = E.semanaIni(d); porSem[w] = (porSem[w] || 0) + 1;
          });
          return Object.values(porSem).filter(n => n >= precisa).length;
        },
        minutos: () => {
          const porDia = {};
          sessValidas().filter(noMes).forEach(x => {
            const d = E.dia0(x.at);
            porDia[d] = Math.min(240, (porDia[d] || 0) + Math.min(180, +x.duration || 0));
          });
          return Math.round(Object.values(porDia).reduce((s, n) => s + n, 0));
        },
        early: () => E.diasAtivosDe(sessValidas().filter(x => noMes(x) && new Date(x.at).getHours() < 7)).size,
        mix: () => {
          const s = sessValidas().filter(noMes);
          const l = s.filter(x => E.tipoDe(x) === 'musculacao').length;
          const r = s.filter(x => E.tipoDe(x) !== 'musculacao').length;
          return Math.min(l, r);
        },
        lift: () => sessValidas().filter(x => noMes(x) && E.tipoDe(x) === 'musculacao').length,
        series: () => {
          const ini = E.mesIniDe(Date.now());
          const porDiaEx = {}, porDia = {};
          Object.entries((temState() && state.progress) || {}).forEach(([exId, arr]) => {
            (arr || []).forEach(p => {
              if(!p || +p.date < ini) return;
              const validas = (p.sets || []).filter(s => (+s.reps || 0) > 0 || (+s.seg || 0) > 0).length;
              if(!validas) return;
              const k = E.dia0(p.date) + '|' + exId;
              porDiaEx[k] = Math.max(porDiaEx[k] || 0, validas); // salvar de novo não soma
            });
          });
          Object.entries(porDiaEx).forEach(([k, n]) => {
            const d = k.split('|')[0];
            porDia[d] = Math.min(40, (porDia[d] || 0) + n);
          });
          return Object.values(porDia).reduce((s, n) => s + n, 0);
        },
        variedade: () => {
          const ini = E.mesIniDe(Date.now());
          return Object.values((temState() && state.progress) || {})
            .filter(arr => (arr || []).some(p => p && +p.date >= ini &&
              (p.sets || []).some(s => (+s.reps || 0) > 0 || (+s.seg || 0) > 0))).length;
        },
        grupos: () => {
          const set = new Set();
          sessValidas().filter(x => noMes(x) && E.tipoDe(x) === 'musculacao')
            .forEach(x => (x.parts || []).forEach(p => set.add(p)));
          return set.size;
        },
        pernas: () => sessValidas().filter(x => noMes(x) && E.tipoDe(x) === 'musculacao' &&
          (x.parts || []).some(p => ['Pernas', 'Glúteos', 'Panturrilha'].includes(p))).length,
        km: () => +sessValidas().filter(x => noMes(x) && E.tipoDe(x) === 'corrida')
          .reduce((s, x) => s + Math.min(100, +x.distance || 0), 0).toFixed(1),
        cardio: () => sessValidas().filter(x => noMes(x) && E.tipoDe(x) !== 'musculacao').length,
        longao: () => sessValidas().filter(x => noMes(x) && E.tipoDe(x) === 'corrida')
          .reduce((m, x) => Math.max(m, +x.distance || 0), 0),
        caminhada: () => +sessValidas().filter(x => noMes(x) && E.tipoDe(x) === 'caminhada')
          .reduce((s, x) => s + Math.min(60, +x.distance || 0), 0).toFixed(1),
        bike: () => +sessValidas().filter(x => noMes(x) && E.tipoDe(x) === 'bike')
          .reduce((s, x) => s + Math.min(250, +x.distance || 0), 0).toFixed(1)
      };
      Object.keys(val).forEach(k => { if(DESAFIO_BASES[k]) DESAFIO_BASES[k].val = val[k]; });
    }
  }catch(e){ console.log('conquistas 35.7 (metas válidas):', e); }

  if(typeof window.mkDesafio === 'function' && typeof DESAFIO_BASES !== 'undefined'){
    const _mkOriginal = window.mkDesafio;
    window.mkDesafio = function(baseId, nivel, fator){
      const b = DESAFIO_BASES[baseId];
      if(!b) return _mkOriginal.apply(this, arguments);
      const idx = NIVEIS_DESAFIO.findIndex(n => n.id === nivel);
      let escala = 1;
      try{ escala = typeof cqEscalaBase === 'function' ? cqEscalaBase(baseId) : 1; }catch(e){}
      const alvos = E.tiersMeta(baseId, b.tiers, Object.assign({ escala, fator: fator || 1 }, ctxMes()));
      const alvo = alvos[idx];
      return { id: baseId + '_' + nivel, base: baseId, nivel, emo: b.emo, cat: b.cat,
        nome: b.nome + ' ' + NIVEIS_DESAFIO[idx].emo, desc: b.desc(alvo), alvo,
        prog: () => [b.val(), alvo] };
    };
    try{ mkDesafio = window.mkDesafio; }catch(e){}
  }
  if(typeof window.desafiosDoMes === 'function' && typeof DESAFIO_BASES !== 'undefined'){
    window.desafiosDoMes = function(){
      const temLift = !!(temState() && state.modules.lift);
      const temRun = !!(temState() && state.modules.run);
      const bases = E.rotacaoMes(new Date().getMonth() + 1, temLift, temRun)
        .filter(id => DESAFIO_BASES[id]);
      let fator = 1;
      try{ fator = typeof _fatorInicioMes === 'function' ? _fatorInicioMes() : 1; }catch(e){}
      return bases.map(id => ({
        base: id, destaque: true, info: DESAFIO_BASES[id],
        niveis: NIVEIS_DESAFIO.map(n => window.mkDesafio(id, n.id, fator)),
        proporcional: fator < 1 && !['prs', 'longao', 'grupos'].includes(id)
      }));
    };
    try{ desafiosDoMes = window.desafiosDoMes; }catch(e){}
  }

  // ---------- eventos: meta com teto do plano + missões sem repetir ----------
  try{
    if(typeof EV_MESES !== 'undefined'){
      const extras = [['cedo'], ['semanaCheia'], ['modalidades'], ['longa'], ['recorde'],
        ['modalidades'], ['cedo'], ['recorde'], ['semanaCheia'], ['modalidades'], ['sequencia'], ['longa']];
      EV_MESES.forEach((m, i) => { if(extras[i]) m.extra = extras[i].slice(); });
    }
  }catch(e){}
  if(typeof window.metaDoEvento === 'function'){
    const _meta = window.metaDoEvento;
    window.metaDoEvento = function(e){
      const base = _meta.apply(this, arguments);
      try{
        const reg = temState() && (state.eventos || {})[e.key];
        if(reg && reg.alvo) return reg.alvo; // participação aberta: meta congelada, nunca muda
        const planejados = diasPlanejados(e.ini, e.fim);
        const ferias = planejados.filter(d => {
          try{ return typeof isVacationDay === 'function' && isVacationDay(new Date(d + 12 * 3600000)); }
          catch(err){ return false; }
        }).length;
        return E.metaEventoCap(base, {
          diasPeriodo: Math.round((e.fim - e.ini) / E.DIA),
          planejadosPeriodo: planejados.length, feriasPlanejados: ferias
        });
      }catch(err){ return base; }
    };
    try{ metaDoEvento = window.metaDoEvento; }catch(e){}
  }

  // ---------- constância: cálculo, guarda (só sobe) e histórico ----------
  function constanciaDoMes(ref){
    const ini = E.mesIniDe(ref), fim = E.mesFimDe(ref);
    const planejados = diasPlanejados(ini, fim);
    const ferias = planejados.filter(d => {
      try{
        return (typeof isVacationDay === 'function' && isVacationDay(new Date(d + 12 * 3600000))) ||
               (typeof isBirthday === 'function' && isBirthday(new Date(d + 12 * 3600000)));
      }catch(e){ return false; }
    });
    const pulados = ((temState() && state.skips) || []).map(s => s && s.at).filter(Boolean);
    const ativos = [...E.diasAtivosDe(sessValidas(), ini, fim)];
    return E.constancia({ planejados, ferias, pulados, ativos, mesIni: ini, mesFim: fim,
      hoje: Math.min(Date.now(), fim - 1) });
  }
  function guardarConstancia(){
    if(!temState() || !state.user) return false;
    let mudou = false;
    [Date.now(), E.mesIniDe(Date.now()) - 1].forEach(ref => { // mês atual + anterior (fecha o que faltou)
      const c = constanciaDoMes(ref);
      if(!c.nivel) return;
      const r = E.mesclaConstancia(state.rc357Constancia, E.chaveMes(ref), c);
      if(r.mudou){ state.rc357Constancia = r.mapa; mudou = true; }
    });
    if(mudou && typeof saveData === 'function') saveData();
    return mudou;
  }
  const NOME_NIVEL = { bronze: 'Bronze', prata: 'Prata', ouro: 'Ouro' };
  function constanciaHTML(ref){
    const c = constanciaDoMes(ref || Date.now());
    const guardada = temState() && state.rc357Constancia && state.rc357Constancia[E.chaveMes(ref || Date.now())];
    const nivel = guardada && (!c.nivel || ({ bronze:1, prata:2, ouro:3 })[guardada.nivel] > ({ bronze:1, prata:2, ouro:3 })[c.nivel])
      ? guardada.nivel : c.nivel;
    if(!c.tiers)
      return `<div class="mt357e-const"><b>Medalha de constância</b>
        <small>Com um plano de pelo menos 4 dias no mês, ela mede seus dias ativos contra o seu plano — descanso não conta contra.</small></div>`;
    const degraus = ['bronze', 'prata', 'ouro'].map(n =>
      `<span class="mt357e-deg ${nivel && ({ bronze:1, prata:2, ouro:3 })[nivel] >= ({ bronze:1, prata:2, ouro:3 })[n] ? 'on nv-' + n : ''}"><img src="./medalhas/3/mes-${n}.webp" alt="" width="64" height="64" loading="lazy"><b>${NOME_NIVEL[n]}</b> <small>${c.tiers[n]} dias</small></span>`).join('');
    const falta = c.proximo
      ? (c.proximo.possivel
          ? `Faltam <b>${c.proximo.falta}</b> ${c.proximo.falta === 1 ? 'dia ativo' : 'dias ativos'} para o ${NOME_NIVEL[c.proximo.nivel].toLowerCase()} (${c.restantes} ${c.restantes === 1 ? 'dia planejado restante' : 'dias planejados restantes'}).`
          : `O ${NOME_NIVEL[c.proximo.nivel].toLowerCase()} não cabe mais neste mês — e tudo bem: o que você fez fica guardado e o próximo mês recomeça.`)
      : 'Ouro garantido neste mês. Treino extra continua valendo pelo treino, não pela medalha.';
    return `<div class="mt357e-const">
      <div class="mt357e-const-t"><b>Medalha de constância do mês</b>
      ${nivel ? `<span class="mt357e-nivel nv-${nivel}">${NOME_NIVEL[nivel]}</span>` : '<span class="mt357e-nivel">em curso</span>'}</div>
      <small><b>${c.feitos}</b> de <b>${c.planejados}</b> dias planejados ativos (${c.pct}%)${c.feriasFora ? ` · ${c.feriasFora} ${c.feriasFora === 1 ? 'dia de férias fora' : 'dias de férias fora'} da conta` : ''}${c.pulosFora ? ` · ${c.pulosFora} ${c.pulosFora === 1 ? 'descanso escolhido fora' : 'descansos escolhidos fora'}` : ''}.</small>
      <div class="mt357e-barra" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${c.pct}"><i style="width:${c.pct}%"></i></div>
      <div class="mt357e-degraus">${degraus}</div>
      <small>${falta}</small>
      <details class="mt3618-como"><summary>Como funciona</summary><p>Descanso do plano não entra, treino adaptado por dor conta igual e passar do plano não passa de 100%. Sem XP extra: o XP vem dos treinos e das metas do mês.</p></details>
    </div>`;
  }
  window.mt357eCompartilharConstancia = function(){
    try{
      guardarConstancia();
      const mk = E.chaveMes(Date.now());
      const g = temState() && state.rc357Constancia && state.rc357Constancia[mk];
      const c = constanciaDoMes(Date.now());
      const nivel = (g && g.nivel) || c.nivel;
      if(!nivel){ if(typeof toast === 'function') toast('A medalha de constância deste mês ainda está em curso.'); return; }
      const mes = typeof monthName === 'function' ? monthName(mk) : mk;
      if(typeof mtsAbrir === 'function'){
        mtsAbrir({ tipo: 'desafio', kick: 'Medalha de constância', titulo: NOME_NIVEL[nivel] + ' · ' + mes,
          desc: 'Dias ativos contra o meu plano, sem punir descanso.',
          data: (g && g.em) || Date.now(),
          medalha: typeof medalSvg === 'function' ? { svg: medalSvg('medal', '', '', nivel === 'ouro' ? 'especial' : nivel === 'prata' ? 'rara' : 'comum'), cor: '#f5c451' } : undefined,
          hero: { v: String(c.feitos), u: c.feitos === 1 ? 'dia ativo' : 'dias ativos' },
          nums: [{ l: 'Plano do mês', v: String(c.planejados), u: 'dias' }, { l: 'Constância', v: String(c.pct), u: '%' }],
          texto: `Medalha de constância ${NOME_NIVEL[nivel].toLowerCase()} em ${mes} no MetaTreino` });
      } else if(typeof shareTrophiesImage === 'function') shareTrophiesImage();
    }catch(e){ console.log('conquistas 35.7 (compartilhar constância):', e); }
  };

  // ---------- reconstrução que só acrescenta ----------
  function reconstruir(){
    if(!temState() || !state.user) return [];
    const ctx = ctxProgresso(), c = ctx.c;
    const ev = [];
    const add = (id, data) => { if(id) ev.push({ id, data: data || null }); };
    if(ctx.ajustado.total >= 100) add('century', null);
    if(c.diasDuplos > 0) add('double', null);
    // sequências, segundas e Faz-Tudo: regras novas em 999999-rc3661-d-regras.js
    if(c.prDistEm) add('run_pr_distance', c.prDistEm);
    const antes = { trophies: (state.trophies || []).slice(), trophyDates: Object.assign({}, state.trophyDates || {}) };
    const r = E.mesclaConquistas(
      { trophies: state.trophies || [], trophyDates: state.trophyDates || {}, conqRevogadas: state.conqRevogadas || {} }, ev);
    const recentes = r.novas.filter(id => {
      const d = r.trophyDates[id];
      return d && Date.now() - d <= 7 * E.DIA && !(antes.trophies || []).includes(id);
    });
    // recentes celebram pelo caminho normal; antigas entram com a data real, sem fila de comemorações
    state.trophies = r.trophies.filter(id => !recentes.includes(id));
    state.trophyDates = r.trophyDates;
    const datasRecentes = {};
    recentes.forEach(id => { if(r.trophyDates[id]) datasRecentes[id] = r.trophyDates[id]; });
    const antigas = r.novas.filter(id => !recentes.includes(id));
    if(antigas.length){
      state.trophyReconst = state.trophyReconst || {};
      antigas.forEach(id => {
        if(!state.trophyDates[id]) state.trophyDates[id] = Date.now();
        state.trophyReconst[id] = { em: Date.now(), aprox: !ev.find(x => x.id === id && x.data), rc357: true };
      });
      if(typeof saveData === 'function') saveData();
    }
    recentes.forEach(id => {
      try{ window.unlockTrophy(id); }catch(e){}
      // a data que vale é a da evidência, não a de hoje
      if(datasRecentes[id] && (!state.trophyDates[id] || datasRecentes[id] < state.trophyDates[id])){
        state.trophyDates[id] = datasRecentes[id];
        if(typeof saveData === 'function') saveData();
      }
    });
    guardarConstancia();
    return r.novas;
  }

  // RC 36.18: a conquista mais próxima, para o cartão "Seu progresso" do Início
  window.mt357eProxima = function(){
    try{ const ctx = ctxProgresso(), p = {}; TROPHIES.forEach(t => { const q = E.progressoConquista(t.id, ctx); if(q) p[t.id] = q; });
      const l = E.proximas(TROPHIES, state.trophies || [], p, novoRelevante(), 12).filter(x => x.atual < x.alvo); return l[0] || null; }catch(e){ return null; }
  };
  // ---------- telas ----------
  function proximasHTML(){
    if(typeof TROPHIES === 'undefined') return '';
    const ctx = ctxProgresso();
    const progressos = {};
    TROPHIES.forEach(t => { const p = E.progressoConquista(t.id, ctx); if(p) progressos[t.id] = p; });
    const lista = E.proximas(TROPHIES, state.trophies || [], progressos, novoRelevante(), 3);
    if(!lista.length) return '';
    const fmt = n => (Math.round(n * 10) / 10).toLocaleString('pt-BR');
    return `<section class="mt357e-prox" aria-label="Próximas conquistas alcançáveis">
      <div class="cq-sec-t">Próximas alcançáveis</div>
      ${lista.map(x => {
        const t = TROPHIES.find(y => y.id === x.id) || {};
        let xp = '';
        try{ xp = typeof cqXpDe === 'function' ? ` · +${cqXpDe(t)} XP` : ''; }catch(e){}
        const falta = x.falta <= 0 ? 'libera no próximo registro'
          : `${x.falta <= 1 ? 'falta' : 'faltam'} ${fmt(Math.ceil(x.falta * 10) / 10)}`;
        return `<button type="button" class="mt357e-prox-l" onclick="openTrophyDetail('${x.id}')">
          <span class="mt357e-prox-ico" aria-hidden="true">${typeof trophyIco === 'function' ? mtConqIco(t, true, x.pct * 100) : ''}</span>
          <span class="mt357e-prox-tx"><b>${esc(x.nome)}</b><small>${fmt(x.atual)} de ${fmt(x.alvo)} ${esc(x.unidade)} · ${falta}${xp}</small>
          <span class="mt357e-barra"><i style="width:${Math.round(Math.min(1, x.pct) * 100)}%"></i></span></span>
          <span aria-hidden="true">›</span></button>`;
      }).join('')}
    </section>`;
  }
  let filtroCat = 'todas';
  const GRUPOS_FILTRO = {
    musculacao: ['Musculação', 'Calistenia'],
    corrida: ['Corrida', 'Caminhada', 'Bike', 'Híbrido'],
    constancia: ['Consistência', 'Gerais', 'Corpo'],
    comunidade: ['Treinando juntos'],
    secretas: ['Secretas']
  };
  function aplicarFiltroCat(){
    document.querySelectorAll('#cq-grade-box .cq-grupo').forEach(g => {
      const titulo = ((g.querySelector('.cq-grupo-t') || {}).textContent || '').replace(/\d+\/\d+.*$/, '').trim();
      const mostra = filtroCat === 'todas' || (GRUPOS_FILTRO[filtroCat] || []).includes(titulo);
      // RC 36.45: grupo sem carta e sem recado (só o título) também não conta
      g.style.display = mostra && g.querySelector('.cq-tile, .cq-segredo') ? '' : 'none';
    });
    filtroVazio();
    document.querySelectorAll('#mt357e-filtros button').forEach(b => {
      const on = b.dataset.f === filtroCat;
      b.classList.toggle('on', on); b.setAttribute('aria-pressed', on);
    });
  }
  // RC 36.45: a combinação de filtros pode não ter nada; antes a tela ficava em branco
  function filtroVazio(){
    const g = document.getElementById('cq-grade-box'); if(!g) return;
    g.querySelectorAll('.cq-vazio').forEach(e => e.remove());
    if([...g.querySelectorAll('.cq-grupo')].some(e => e.style.display !== 'none')) return;
    const st = typeof _cqFiltro === 'string' ? _cqFiltro : 'todas';
    const txt = filtroCat === 'secretas' && st !== 'todas' ? (st === 'ok' ? 'Nenhuma secreta descoberta ainda.' : 'As secretas não mostram progresso: elas aparecem sozinhas quando você as merece.')
      : st === 'ok' ? 'Nenhuma conquista desbloqueada aqui ainda.' : st === 'and' ? 'Nenhuma conquista em curso aqui agora.' : st === 'blq' ? 'Nenhuma conquista bloqueada aqui.' : 'Nenhuma conquista aqui.';
    g.insertAdjacentHTML('beforeend', `<div class="cq-vazio" role="status"><p>${txt}</p><button type="button" class="btn btn-ghost" onclick="mt3645VerTodas()">Ver todas</button></div>`);
  }
  window.mt3645VerTodas = function(){ filtroCat = 'todas'; cqFiltrar('todas'); };
  window.mt357eFiltrar = function(f){ filtroCat = f; aplicarFiltroCat(); };
  if(typeof window.cqFiltrar === 'function'){
    const _filtrar = window.cqFiltrar;
    window.cqFiltrar = function(){ const r = _filtrar.apply(this, arguments); aplicarFiltroCat(); return r; };
    try{ cqFiltrar = window.cqFiltrar; }catch(e){}
  }

  function injetarConquistas(){
    const mi = document.getElementById('modal-inner');
    if(!mi || !mi.querySelector('.cq-filtros')) return;
    if(!mi.querySelector('.mt357e-prox')){
      const html = proximasHTML();
      const filtros = mi.querySelector('.cq-filtros');
      if(html && filtros) filtros.insertAdjacentHTML('beforebegin', html);
    }
    if(!mi.querySelector('#mt357e-filtros')){
      const filtros = mi.querySelector('.cq-filtros');
      if(filtros) filtros.insertAdjacentHTML('afterend',
        `<div class="cq-filtros mt357e-filtros" id="mt357e-filtros" role="group" aria-label="Filtrar por área">${
          E.FILTROS.map(([f, l]) => `<button type="button" data-f="${f}" class="filter-chip ${filtroCat === f ? 'on' : ''}" aria-pressed="${filtroCat === f}" onclick="mt357eFiltrar('${f}')">${l}</button>`).join('')
        }</div>`);
    }
    aplicarFiltroCat();
  }
  function injetarMensal(){
    const mi = document.getElementById('modal-inner');
    if(!mi || mi.querySelector('.mt357e-mensal')) return;
    // só na tela das metas do mês (tem o selo/degraus), não em qualquer modal
    if(!/degraus|bronze, prata e ouro/i.test(mi.textContent || '')) return;
    guardarConstancia();
    let proxTxt = '';
    try{
      const proxMes = new Date(); proxMes.setMonth(proxMes.getMonth() + 1);
      const tema = typeof mesTema === 'function' ? mesTema(E.chaveMes(proxMes.getTime())) : null;
      const bases = E.rotacaoMes(proxMes.getMonth() + 1, !!(state.modules.lift), !!(state.modules.run));
      const nomes = bases.map(b => (DESAFIO_BASES[b] || {}).nome).filter(Boolean);
      if(tema) proxTxt = `<small>Próximo mês: <b>${esc(tema.nome)}</b> — ${esc(nomes.join(' · '))}. A rotação muda as tarefas, não só o nome.</small>`;
    }catch(e){}
    const bloco = `<div class="mt357e-mensal">${constanciaHTML()}
      <small>Degraus deste mês: bronze +${XP_META.bronze} XP · prata +${XP_META.prata} XP · ouro +${XP_META.ouro} XP · selo (6 degraus) +${XP_SELO} XP. Alvos com teto pelo seu plano; o que já foi ganho fica ganho.</small>
      ${proxTxt}</div>`;
    const rolagem = mi.querySelector('[style*="overflow-y"]') || mi.firstElementChild;
    if(rolagem) rolagem.insertAdjacentHTML('beforebegin', bloco);
  }
  function injetarMedalhas(){
    const mi = document.getElementById('modal-inner');
    if(!mi || mi.querySelector('.mt357e-hist') || !/Medalhas e metas/.test(mi.textContent || '')) return;
    guardarConstancia();
    const mapa = (temState() && state.rc357Constancia) || {};
    const meses = Object.keys(mapa).sort().reverse();
    const linhas = meses.map(mk => {
      const g = mapa[mk];
      const nome = typeof monthName === 'function' ? monthName(mk) : mk;
      const data = g.em ? new Date(g.em).toLocaleDateString('pt-BR') : '';
      return `<div class="mt357e-hist-l"><span class="mt357e-nivel nv-${esc(g.nivel)}">${esc(NOME_NIVEL[g.nivel] || g.nivel)}</span>
        <span class="mt357e-hist-tx"><b>${esc(nome)}</b><small>${g.feitos} de ${g.planejados} dias planejados ativos${data ? ' · nível alcançado em ' + data : ''}</small></span></div>`;
    }).join('');
    const bloco = `<div class="mt357e-hist">
      <div class="mt-sec" style="margin-top:4px">Constância mensal</div>
      <p class="md-p">Uma medalha por mês, pelos dias ativos contra o seu plano. Sem XP extra e sem punir descanso, dor ou férias.</p>
      ${linhas || '<div class="card md-vazio">Nenhuma medalha de constância ainda — a deste mês está em <b>Desafios</b>.</div>'}
      ${constanciaHTML()}
      <button type="button" class="btn btn-ghost btn-block" style="margin-top:8px" onclick="mt357eCompartilharConstancia()">Compartilhar medalha de constância</button>
    </div>`;
    const rolagem = mi.querySelector('[style*="overflow-y"]');
    if(rolagem) rolagem.insertAdjacentHTML('afterbegin', bloco);
  }
  function injetarDesafios(){
    const root = document.getElementById('chal-root');
    if(!root) return;
    guardarConstancia();
    if(!root.querySelector('.mt357e-const')){
      const metas = [...root.querySelectorAll('.chal-linha')].find(b => /Metas do mês/.test(b.textContent || ''));
      if(metas) metas.insertAdjacentHTML('beforebegin', constanciaHTML());
    }
    // recompensa do evento com o XP que já existia + missões opcionais
    const recomp = root.querySelector('.chal-recomp, .ev-medal');
    if(recomp && !recomp.querySelector('.mt357e-xp')){
      const alvo = recomp.querySelector('.mt-muted') || recomp;
      alvo.insertAdjacentHTML('beforeend',
        ` <span class="mt357e-xp">+${XP_EVENTO} XP ao concluir.</span>`);
    }
    root.querySelectorAll('.ev-mission').forEach(m => {
      const small = m.querySelector('.ev-mt small');
      if(small && !/opcional/i.test(small.textContent) && !m.classList.contains('ok'))
        small.insertAdjacentHTML('beforeend', ' <span class="mt357e-opc">(missão opcional — a medalha é pelos dias ativos)</span>');
    });
    // próximo evento: período, meta prevista e recompensa
    try{
      const prox = typeof proximoEvento === 'function' ? proximoEvento() : null;
      const minis = [...root.querySelectorAll('.ev-mini')];
      const mini = prox && minis.find(x => (x.textContent || '').includes(prox.nome));
      if(prox && mini && !mini.querySelector('.mt357e-prox-ev')){
        const periodo = typeof mtPeriodo === 'function' ? mtPeriodo(prox) : '';
        let meta = '';
        try{ meta = window.metaDoEvento(prox); }catch(e){}
        const tx = mini.querySelector('.mt-muted') || mini;
        tx.insertAdjacentHTML('beforeend',
          `<span class="mt357e-prox-ev"> · ${esc(periodo)}${meta ? ` · meta prevista de ${meta} dias ativos (pelo seu plano)` : ''} · medalha exclusiva +${XP_EVENTO} XP</span>`);
      }
    }catch(e){}
  }

  if(typeof mtGancho === 'function'){
    try{ mtGancho('openTrophies', { depois(){ injetarConquistas(); } }); }catch(e){}
    try{ mtGancho('openMonthly', { depois(){ injetarMensal(); } }); }catch(e){}
    try{ mtGancho('openMedals', { depois(){ injetarMedalhas(); } }); }catch(e){}
    try{ mtGancho('renderChallenges', { depois(){ mtLogo(injetarDesafios, 0); } }); }catch(e){}
    try{ mtGancho('checkTrophies', { depois(){ reconstruir(); } }); }catch(e){}
    try{ mtGancho('checkMonthly', { depois(){ guardarConstancia(); } }); }catch(e){}
  }
  window.MT357E = E;
  window.mt357eConstancia = constanciaDoMes;
  window.mt357eReconstruir = reconstruir;
  window.mt357eProximas = proximasHTML;

  if(!document.getElementById('mt357e-css')){
    const s = document.createElement('style');
    s.id = 'mt357e-css';
    s.textContent = `
.mt357e-prox{margin:12px 0 4px}
.mt357e-prox-l{display:flex;align-items:center;gap:10px;width:100%;min-height:56px;padding:10px 12px;margin-top:8px;border-radius:16px;border:1px solid var(--border);background:var(--surface);color:var(--text);font:inherit;text-align:left;cursor:pointer}
.mt357e-prox-ico{display:flex;flex:none}.mt357e-prox-ico .tbadge{width:36px;height:36px}
.mt357e-prox-tx{flex:1;min-width:0;display:flex;flex-direction:column;gap:2px}
.mt357e-prox-tx b{font-size:14px}.mt357e-prox-tx small{font-size:12px;color:var(--text-dim);line-height:1.4}
.mt357e-barra{display:block;height:6px;border-radius:99px;background:var(--surface-2);overflow:hidden;margin-top:4px}
.mt357e-barra i{display:block;height:100%;background:var(--cheio,var(--primary));border-radius:99px}
.mt357e-filtros{flex-wrap:wrap;margin-top:8px}
.mt357e-filtros .filter-chip{min-height:40px}
.mt357e-const{margin:10px 0;padding:12px 14px;border-radius:var(--radius-card,16px);border:1px solid var(--border);background:var(--surface)}
.mt357e-const b{font-size:14px}
.mt357e-const small{display:block;margin-top:4px;font-size:12px;line-height:1.5;color:var(--text-dim)}
.mt357e-const-t{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap}
.mt357e-nivel{display:inline-flex;align-items:center;min-height:24px;padding:2px 10px;border-radius:99px;border:1px solid var(--border-strong,var(--border));font-size:12px;font-weight:800;letter-spacing:.04em;text-transform:uppercase;color:var(--text-dim)}
.mt357e-nivel.nv-bronze{background:#c98a52;border-color:#c98a52;color:#1a1208}
.mt357e-nivel.nv-prata{background:#c9ced6;border-color:#c9ced6;color:#1a1208}
.mt357e-nivel.nv-ouro{background:#f2c14e;border-color:#f2c14e;color:#1a1208}
.mt357e-degraus{display:flex;gap:6px;flex-wrap:wrap;margin-top:8px}
.mt357e-deg{font-size:12px;font-weight:700;padding:3px 9px;border-radius:99px;border:1px solid var(--border);color:var(--text-mute)}
.mt357e-deg.on.nv-bronze{background:#c98a52;border-color:#c98a52;color:#1a1208}
.mt357e-deg.on.nv-prata{background:#c9ced6;border-color:#c9ced6;color:#1a1208}
.mt357e-deg.on.nv-ouro{background:#f2c14e;border-color:#f2c14e;color:#1a1208}
.mt357e-mensal{margin:12px 0 4px}
.mt357e-mensal>small{display:block;margin-top:6px;font-size:12px;line-height:1.5;color:var(--text-dim)}
.mt357e-hist{margin-bottom:12px}
.mt357e-hist-l{display:flex;align-items:center;gap:10px;padding:9px 2px;border-top:1px dashed var(--border)}
.mt357e-hist-tx{flex:1;min-width:0;display:flex;flex-direction:column;gap:1px}
.mt357e-hist-tx b{font-size:13px}.mt357e-hist-tx small{font-size:12px;color:var(--text-mute);line-height:1.4}
.mt357e-xp{font-weight:700;color:var(--primary-2,var(--primary))}
.mt357e-opc{color:var(--text-mute)}
@media (max-width:360px){.mt357e-prox-l{padding:10px}.mt357e-const{padding:11px 12px}}`;
    document.head.appendChild(s);
  }
})();
