// =====================================================================
// RC 36 (parte A) — NÚCLEO PURO da Etapa 2 (sem DOM, sem Firebase).
// Testável em Node: testes/rc36-nucleo.test.js.
//  1. PAUSA: uma regra só (antes eram 3: Início com 4 dias e 70%, análise com
//     7 dias e "siga normal", botão que abria o resumo). Considera o intervalo
//     normal da pessoa, a base antes da pausa, nível e tamanho da pausa.
//  2. PLANO DE RETOMADA: exercícios, séries, repetições, carga e progressão.
//  3. CORTE DE FALTAS: treino planejado dentro da pausa não vira dívida.
//  4. NOTIFICAÇÕES: registro de acontecimentos com histórico, lida/não lida,
//     chave única por fato (não repete), poda por idade e tamanho.
// =====================================================================
const MT36 = (function(){
  const DIA = 86400000;
  const DN = ['', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado', 'domingo'];
  function dia0(t){ const d = new Date(t == null ? Date.now() : t); d.setHours(0, 0, 0, 0); return d.getTime(); }
  function diasEntre(a, b){ return Math.round((dia0(b) - dia0(a)) / DIA); }
  function diaIdx(t){ const d = new Date(t).getDay(); return d === 0 ? 7 : d; }
  function inicioSemana(t){ const d = dia0(t); return d - (diaIdx(d) - 1) * DIA; }
  function clamp(v, a, b){ return Math.max(a, Math.min(b, v)); }

  // ---------------- 1. PAUSA ----------------
  const PAUSA = { CURTA: 4, INTER: 7, LONGA: 21, BASE_DIAS: 42, BASE_MIN: 2, JANELA: 14 };
  // Maior intervalo normal entre treinos pelos dias do plano (seg/qua/sex → 3).
  function intervaloEsperado(diasPlano){
    const d = [...new Set((diasPlano || []).map(Number).filter(x => x >= 1 && x <= 7))].sort((a, b) => a - b);
    if(!d.length) return 3;
    if(d.length === 1) return 7;
    let max = 0;
    for(let i = 0; i < d.length; i++){
      const prox = i + 1 < d.length ? d[i + 1] : d[0] + 7;
      max = Math.max(max, prox - d[i]);
    }
    return max;
  }
  // Quando um intervalo passa a ser pausa: pelo menos 4 dias e acima do normal da pessoa.
  function limiarPausa(esperado){ return Math.max(PAUSA.CURTA, (+esperado || 3) + 2); }
  function faixaDe(dias, limiar){
    if(dias < limiar) return 'nenhuma';
    if(dias < PAUSA.INTER) return 'curta';
    if(dias < PAUSA.LONGA) return 'intermediaria';
    return 'prolongada';
  }
  // o = { datas:[ts], agora, diasPlano:[1..7], nivel:'iniciante'|'intermediario'|'avancado' }
  function pausaInfo(o){
    o = o || {};
    const hoje = dia0(o.agora);
    const dias = [...new Set((o.datas || []).filter(x => +x > 0).map(dia0))].filter(d => d <= hoje).sort((a, b) => a - b);
    const esperado = intervaloEsperado(o.diasPlano);
    const limiar = limiarPausa(esperado);
    const out = { faixa: 'sem-historico', dias: 0, emPausa: false, voltou: false, inicioPausa: null,
      retornoEm: null, base: 0, temBase: false, esperado, limiar, pct: 100, semana: 0, menosSeries: false };
    if(!dias.length) return out;
    const ult = dias[dias.length - 1];
    let gap = 0, ini = null, ret = null;
    const desde = diasEntre(ult, hoje);
    if(desde >= limiar){ gap = desde; ini = ult; }
    else {
      for(let i = dias.length - 1; i > 0; i--){
        if(hoje - dias[i] >= PAUSA.JANELA * DIA) break;
        const g = diasEntre(dias[i - 1], dias[i]);
        if(g >= limiar){ gap = g; ini = dias[i - 1]; ret = dias[i]; break; }
      }
    }
    if(!gap){ out.faixa = 'nenhuma'; out.dias = desde; return out; }
    const base = new Set(dias.filter(d => d <= ini && d > ini - PAUSA.BASE_DIAS * DIA)).size;
    Object.assign(out, { dias: gap, inicioPausa: ini, retornoEm: ret, emPausa: !ret, voltou: !!ret,
      base, temBase: base >= PAUSA.BASE_MIN, faixa: faixaDe(gap, limiar) });
    if(!out.temBase){ out.faixa = 'sem-base'; return out; }
    // semana da retomada (1 ou 2) contada a partir do dia da volta
    const semanaVolta = ret ? (hoje - ret < 7 * DIA ? 1 : 2) : 1;
    const nivel = o.nivel || 'intermediario';
    let pct = 100, semanas = 0;
    if(out.faixa === 'curta'){ pct = 100; semanas = 0; }
    else if(out.faixa === 'intermediaria'){
      // números da RC 29.1 (aprovada): 7–13 dias ~90% e séries normais, 1 semana;
      // 14–20 dias ~80% com uma série a menos na 1ª semana e ~90% na 2ª.
      pct = gap < 14 ? 90 : 80;
      if(nivel === 'iniciante') pct -= 5;
      semanas = gap < 14 ? 1 : 2;
    } else if(out.faixa === 'prolongada'){
      pct = 70;
      if(base >= 10) pct += 5;
      if(nivel === 'avancado') pct += 5;
      if(nivel === 'iniciante') pct -= 5;
      if(gap >= 42) pct -= 5;
      if(gap >= 90) pct -= 5;
      pct = clamp(pct, 55, 80); semanas = 2;
    }
    out.pctBase = pct;
    out.semanas = semanas;
    // a retomada acaba depois das semanas previstas (curta: depois da 1ª sessão)
    const sessoesDepois = ret ? dias.filter(d => d >= ret).length : 0;
    if(out.faixa === 'curta' && sessoesDepois >= 1){ out.encerrada = true; }
    else if(ret && semanas && (hoje - ret) >= semanas * 7 * DIA){ out.encerrada = true; }
    out.semana = semanas ? Math.min(semanas, semanaVolta) : 0;
    out.passo2 = out.faixa === 'prolongada' ? 15 : 10;   // quanto sobe na 2ª semana
    out.pct = out.semana === 2 ? Math.min(95, pct + out.passo2) : pct;
    out.menosSeries = out.semana === 1 && (out.faixa === 'prolongada' || (out.faixa === 'intermediaria' && gap >= 14));
    return out;
  }
  // RC 36.43: o que TODA tela diz sobre a volta sai daqui (Início, Treinos, Meta Assistente, notificações, IA e recuperação).
  // seriesAMenos segue a regra de pausaInfo: só na 1ª semana e só em pausas de 14 dias ou mais. noPlano = a redução já foi
  // aplicada na ficha (semana de retomada ativa): o texto avisa, para a pessoa não tirar duas séries.
  const ROTULO_PAUSA = { curta:'Pausa curta', intermediaria:'Retomada', prolongada:'Retomada' };
  function regraDaPausa(info, noPlano){
    const i = info || {}, retoma = (i.faixa === 'intermediaria' || i.faixa === 'prolongada') && !i.encerrada;
    const menos = retoma && !!i.menosSeries, pct = retoma ? i.pct : 100;
    return { retoma, dias: i.dias || 0, pct, seriesAMenos: menos ? 1 : 0, semanas: retoma ? i.semanas : 0, semana: i.semana || 0,
      rotulo: ROTULO_PAUSA[i.faixa] || '',
      frase: !retoma ? 'as mesmas cargas de antes, sem subir carga'
        : 'cerca de ' + pct + '% das cargas de antes' + (menos ? ' e uma série a menos por exercício na primeira semana' + (noPlano ? ' (já está na ficha)' : '') : ', com o número normal de séries' + (noPlano ? ' (a ficha segue com uma a menos até acabar a semana de retomada que você aplicou)' : '')) };
  }
  // Antes deste dia, treino planejado não conta como falta (sem "dívida" de treino).
  function cortePausa(info, agora){
    if(!info) return 0;
    if(info.faixa === 'nenhuma' || info.faixa === 'sem-historico') return 0;
    if(info.emPausa) return dia0(agora) + DIA;
    if(info.voltou && info.retornoEm && info.retornoEm >= inicioSemana(agora)) return info.retornoEm;
    return 0;
  }

  // ---------------- 2. PLANO DE RETOMADA ----------------
  // mesmo degrau do cargaRetomada antigo (pela carga de antes): 0,5 / 1 / 2,5 kg
  function passoCarga(kgAntes){ return kgAntes < 20 ? 0.5 : kgAntes < 60 ? 1 : 2.5; }
  function arredonda(kg, kgAntes){ const p = passoCarga(kgAntes == null ? kg : kgAntes); return Math.max(p, Math.round(kg / p) * p); }
  // treinos = [{ nome, dia, exs:[{ nome, series, reps, tipo:'carga'|'reps'|'tempo', ultimo:{ kg, reps, series } }] }]
  function planoRetomada(info, treinos){
    const f = info && info.faixa;
    const P = { faixa: f, titulo: '', resumo: '', etapas: [], regras: [], treinos: [] };
    if(!info || f === 'nenhuma' || f === 'sem-historico'){
      P.titulo = 'Sem pausa para retomar';
      P.resumo = 'Seus treinos estão em dia. Siga o plano normal.';
      return P;
    }
    if(f === 'sem-base'){
      P.titulo = 'Começo, não retomada';
      P.resumo = 'Antes desse intervalo ainda não havia uma rotina registrada, então não há cargas de antes para reduzir. Comece leve, com boa técnica, e suba a carga quando as repetições ficarem fáceis.';
      P.regras = ['Pare cada série com 2 a 3 repetições de folga.', 'Primeiras sessões: foco em aprender o movimento.'];
    } else if(f === 'curta'){
      P.titulo = info.dias + ' dias sem treinar: pausa curta';
      P.resumo = 'Não é preciso reduzir cargas. Na próxima sessão, use as mesmas cargas de antes, faça uma série de aquecimento a mais e não tente subir carga. Depois dela, a progressão volta ao normal.';
      P.etapas = [{ rotulo: 'Próxima sessão', texto: 'Mesmas cargas, séries normais, sem subir carga.' },
                  { rotulo: 'Depois', texto: 'Progressão normal pelas suas séries.' }];
      P.regras = ['Uma série de aquecimento extra no primeiro exercício de cada grupo.', 'Pare com 1 a 2 repetições de folga.'];
    } else {
      const pct = info.pctBase;
      P.titulo = (info.voltou ? 'De volta depois de ' : '') + info.dias + ' dias' + (info.voltou ? '' : ' sem treinar') +
        (info.semanas === 2 ? ': retomada em 2 semanas' : ': retomada em 1 semana');
      P.resumo = 'A referência é cerca de ' + pct + '% das cargas de antes, ajustada ao seu nível, à sua regularidade e ao tamanho da pausa. Você não precisa repor os treinos perdidos: o plano recomeça a partir da volta.';
      const menos1 = f === 'prolongada' || info.dias >= 14;
      P.etapas.push({ rotulo: 'Semana 1', texto: '~' + pct + '% das cargas' + (menos1 ? ', uma série a menos por exercício' + (info.noPlano ? ' (já está na ficha)' : '') : ', séries normais') + ', 2 a 3 repetições de folga.', atual: info.semana === 1 });
      if(info.semanas === 2) P.etapas.push({ rotulo: 'Semana 2', texto: '~' + Math.min(95, pct + (info.passo2 || 15)) + '% das cargas, séries normais.', atual: info.semana === 2 });
      P.etapas.push({ rotulo: 'Depois', texto: 'A progressão volta, a partir do que você fizer nesta retomada.' });
      P.regras = ['Mesmo que fique fácil, não suba a carga durante a retomada.', 'Dor articular ou cansaço fora do normal: pare o exercício e use a adaptação por dor.'];
    }
    const pctAgora = f === 'curta' || f === 'sem-base' ? 100 : info.pct;
    const menos = !!info.menosSeries && !info.noPlano;   // RC 36.43: com a semana de retomada aplicada, a ficha já vem com uma série a menos
    P.treinos = (treinos || []).slice(0, 3).map(t => ({
      nome: t.nome, dia: t.dia,
      exs: (t.exs || []).map(e => {
        const seriesPlano = Math.max(1, +e.series || 3);
        const series = menos ? Math.max(2, seriesPlano - 1) : seriesPlano;
        const reps = e.reps || '';
        let carga = '', nota = '';
        if(e.tipo === 'tempo'){ carga = f === 'curta' || f === 'sem-base' ? 'tempo de antes' : '~' + pctAgora + '% do tempo de antes'; }
        else if(e.tipo === 'reps'){ nota = 'mantenha a variação; 2 a 3 repetições de folga'; }
        else if(e.ultimo && +e.ultimo.kg > 0){
          if(f === 'sem-base') carga = 'leve';
          else { const kg = pctAgora >= 100 ? +e.ultimo.kg : arredonda(e.ultimo.kg * pctAgora / 100, +e.ultimo.kg); carga = kg + ' kg'; if(pctAgora < 100) nota = 'antes ' + e.ultimo.kg + ' kg'; }
        } else carga = 'leve, pela técnica';
        return { nome: e.nome, series, reps, carga, nota };
      })
    }));
    return P;
  }

  // ---------------- 4. NOTIFICAÇÕES ----------------
  const NOTIF = { MAX: 60, IDADE_DIAS: 45 };
  function nomeDia(t){ return DN[diaIdx(t)]; }
  // dados = { agora, faltas:[{mod,k,nome,dia}], pausas:[{mod,info}], semanas:[{mod,ini,feitos,planejados}],
  //           conquistas:[{k,nome,em}], comunidade:{novas,total}, propostas:[{id,titulo,texto}], remarcado:bool }
  function fatosDe(dados){
    const d = dados || {}, agora = d.agora || Date.now(), out = [];
    const nomeMod = m => m === 'run' ? 'corrida' : 'musculação';
    (d.faltas || []).forEach(f => {
      if(!f || !f.dia) return;
      out.push({ c: 'falta:' + f.mod + ':' + dia0(f.dia) + ':' + f.k, tp: 'treino', ti: 'Treino não registrado',
        tx: (f.nome || 'O treino') + ' estava planejado para ' + nomeDia(f.dia) + ' e não foi registrado.',
        d: 'paravoce', rot: 'Ver o que fazer', em: dia0(f.dia) + DIA - 1, m: { mod: f.mod, k: f.k, dia: dia0(f.dia), card: 'faltas:' + f.mod } });
    });
    (d.pausas || []).forEach(p => {
      const i = p && p.info; if(!i || !i.emPausa || !['curta', 'intermediaria', 'prolongada'].includes(i.faixa)) return;
      // RC 36.6: a notificação é só um aviso curto; a recomendação completa mora em "Para você"
      const faixa = { curta:'Pausa curta', intermediaria:'Pausa intermediária', prolongada:'Pausa prolongada' }[i.faixa];
      out.push({ c: 'pausa:' + p.mod + ':' + i.inicioPausa + ':' + i.faixa, tp: 'treino',
        ti: i.dias + ' dias sem ' + (p.mod === 'run' ? 'correr' : 'treinar ' + nomeMod(p.mod)),
        tx: faixa + '. A recomendação de retomada está em Para você.',
        d: 'paravoce', rot: 'Ver recomendação', em: agora, m: { mod: p.mod, card: 'pausa:' + p.mod + ':' + i.inicioPausa } });
    });
    (d.semanas || []).forEach(s => {
      if(!s || !(s.planejados >= 2)) return;
      if(s.feitos >= s.planejados){
        if(s.passada) return;   // semana completa só se avisa na própria semana
        out.push({ c: 'semana-ok:' + s.mod + ':' + s.ini, tp: 'conquista', ti: 'Semana completa',
          tx: 'Todos os ' + s.planejados + ' treinos de ' + nomeMod(s.mod) + ' da semana foram feitos.',
          d: 'progresso', rot: 'Ver progresso', em: agora });
      } else if(s.passada && s.feitos / s.planejados <= 0.5){
        out.push({ c: 'freq:' + s.mod + ':' + s.ini, tp: 'treino', ti: 'Frequência baixa na semana passada',
          tx: s.feitos + ' de ' + s.planejados + ' treinos de ' + nomeMod(s.mod) + '. Se a rotina mudou, o plano pode ter menos dias.',
          d: 'paravoce', rot: 'Ver em Para você', em: s.ini + 7 * DIA });
      }
    });
    (d.conquistas || []).forEach(q => {
      if(!q || !q.k) return;
      out.push({ c: 'cq:' + q.k, tp: 'conquista', ti: q.mes ? 'Desafio do mês' : 'Conquista nova', tx: q.nome || 'Você ganhou uma conquista.',
        d: 'conquistas', rot: 'Ver conquista', em: +q.em || agora, m: { k: q.k } });
    });
    const com = d.comunidade;
    if(com && com.novas > 0) out.push({ c: 'com:' + com.total, tp: 'comunidade', ti: 'Comunidade',
      tx: com.novas === 1 ? '1 interação nova nas suas publicações.' : com.novas + ' interações novas nas suas publicações.',
      d: 'comunidade', rot: 'Abrir comunidade', em: agora });
    (d.propostas || []).forEach(p => {
      if(!p || !p.id) return;
      out.push({ c: 'prop:' + p.id, tp: 'assistente', ti: 'Ajuste sugerido para hoje',
        tx: 'O Meta Assistente preparou uma proposta. Nada muda sem o seu aceite.', d: 'paravoce', rot: 'Ver proposta', em: agora,
        m: { card: 'prop:' + p.id } });
    });
    if(d.remarcado) out.push({ c: 'remarcado:' + dia0(agora), tp: 'treino', ti: 'Treino remarcado',
      tx: 'O treino remarcado para hoje continua no plano.', d: 'treino', rot: 'Abrir treino', em: agora });
    return out;
  }
  // Junta os fatos novos no registro. Fato já registrado (mesma chave) nunca volta como novo.
  // resolvidos: chaves que deixaram de valer (treino registrado depois, conquista vista) → lidas.
  function mesclar(reg, fatos, agora, resolvidos){
    agora = agora || Date.now();
    const r = { v: 1, itens: ((reg && reg.itens) || []).filter(x => x && x.c).map(x => Object.assign({}, x)) };
    const tem = new Set(r.itens.map(x => x.c));
    const novos = [];
    (fatos || []).forEach(f => {
      if(!f || !f.c || tem.has(f.c)) return;
      tem.add(f.c);
      const it = { c: f.c, tp: f.tp, ti: f.ti, tx: f.tx, d: f.d, rot: f.rot, em: Math.min(+f.em || agora, agora), lida: false };
      if(f.m) it.m = f.m;
      r.itens.push(it); novos.push(it);
    });
    const res = new Set(resolvidos || []);
    r.itens.forEach(x => { if(!x.lida && res.has(x.c)){ x.lida = true; x.res = 1; } });
    const corte = agora - NOTIF.IDADE_DIAS * DIA;
    r.itens = r.itens.filter(x => x.em >= corte).sort((a, b) => b.em - a.em).slice(0, NOTIF.MAX);
    return { reg: r, novos };
  }
  function naoLidas(reg){ return ((reg && reg.itens) || []).filter(x => !x.lida).length; }
  function marcarLida(reg, chave){
    const r = { v: 1, itens: ((reg && reg.itens) || []).map(x => Object.assign({}, x)) };
    r.itens.forEach(x => { if(chave == null || x.c === chave) x.lida = true; });
    return r;
  }
  // a falta deixa de valer se o treino daquela semana foi registrado depois (mesma letra ou mesmo dia)
  function faltaResolvida(item, historico){
    const m = item && item.m; if(!m || !m.dia) return false;
    const ini = inicioSemana(m.dia), fim = ini + 7 * DIA;
    return (historico || []).some(h => h && +h.at >= ini && +h.at < fim &&
      (String(h.id) === String(m.k) || dia0(h.at) === m.dia));
  }
  function agrupar(reg, agora){
    const hoje = dia0(agora), sem = hoje - 6 * DIA;
    const it = (reg && reg.itens) || [];
    return { naoLidas: it.filter(x => !x.lida), hoje: it.filter(x => x.lida && x.em >= hoje),
      semana: it.filter(x => x.lida && x.em < hoje && x.em >= sem), antes: it.filter(x => x.lida && x.em < sem) };
  }

  return { DIA, dia0, diasEntre, diaIdx, inicioSemana, PAUSA, intervaloEsperado, limiarPausa, faixaDe,
    regraDaPausa, pausaInfo, cortePausa, arredonda, planoRetomada, NOTIF, fatosDe, mesclar, naoLidas, marcarLida,
    faltaResolvida, agrupar };
})();
if(typeof module !== 'undefined' && module.exports) module.exports = MT36;
if(typeof window !== 'undefined') window.MT36 = MT36;
