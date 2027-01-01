// =====================================================================
// RC 35.7 (item 5) — Premium "plano que se ajusta".
// Núcleo útil, regras locais, sem IA paga. O que já era do Básico
// continua do Básico: treino, registro, vídeo do treino, prontidão,
// avisos de cansaço/tempo/dor, fechamento/resumo da semana, mapa,
// comunidade, metas e provas. O Premium daqui é a camada combinada:
// ajuste semanal com uma mudança principal, Plano B do dia,
// diagnóstico de equilíbrio/estagnação, modo meta/prova e relatório
// mensal. Nada muda plano, carga ou treino sem aceite; toda aplicação
// tem Desfazer. Gates: MT_RECURSOS + mtTem() (planoAtual().premium,
// que já cobre Premium, teste, cupom e admin).
// =====================================================================
const MT357D = (function(){
  const DIA = 86400000;
  const num = v => { const n = +v; return isFinite(n) ? n : 0; };
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const fmt = (v, dec) => {
    const n = Math.round(num(v) * Math.pow(10, dec == null ? 1 : dec)) / Math.pow(10, dec == null ? 1 : dec);
    return String(n).replace('.', ',');
  };
  const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  const slug = s => norm(s).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

  // ---------- recursos Premium novos (gate existente: mtTem) ----------
  const RECURSOS = {
    ajusteSemanal: { nome:'Plano que se ajusta — ajuste semanal',
      txt:'Uma mudança principal por semana, juntando fechamento, aderência, esforço (RPE), falhas, dor, corrida + musculação, equipamentos e tempo — com motivo, antes/depois, aceite e desfazer. O fechamento e o resumo da semana continuam no Básico.' },
    planoB: { nome:'Plano B do dia',
      txt:'Academia fechada, viagem sem equipamento, 20/30 min, dor leve ou dupla indisponível: o treino de hoje adaptado com o equipamento que você realmente tem, sem destruir o plano principal. Os avisos de cansaço, tempo e dor continuam no Básico.' },
    diagnosticoPremium: { nome:'Diagnóstico de equilíbrio e estagnação',
      txt:'Volume por músculo comparado com os seus próprios grupos, empurrar × puxar, quadríceps × posteriores, deltoide anterior/lateral/posterior, corrida × pernas e exercícios parados — com o próximo ajuste sugerido, sem régua universal.' },
    metaProva: { nome:'Modo meta/prova',
      txt:'Marcos, semana leve e reta final para a sua meta ou prova, com o ritmo necessário calculado dos seus registros — sem promessa de resultado. Criar metas e provas continua no Básico.' },
    relatorioMensal: { nome:'Relatório mensal compartilhável',
      txt:'O mês em uma página: sessões, km, volume, esforço, recordes, falhas e decisões — para compartilhar ou baixar. Seu histórico e gráficos continuam no app no Básico.' }
  };
  // o que nunca entra atrás de paywall nesta camada
  const LIVRES_BASICO = ['treino', 'registro', 'video-do-treino', 'prontidao',
    'aviso-cansaco', 'aviso-tempo', 'aviso-dor', 'seguranca-dor',
    'fechamento-semana', 'resumo-semana', 'mapa-muscular', 'comunidade',
    'metas', 'provas', 'historico', 'troca-de-exercicio', 'equipamentos-de-casa'];
  function podeUsar(premium, recurso){
    if(LIVRES_BASICO.includes(recurso)) return true;
    if(RECURSOS[recurso]) return !!premium;
    return true; // recurso desconhecido não é bloqueado por esta camada
  }

  // ---------- tabela Básico × Premium (honesta, sem rebaixar nada) ----------
  function planosLinhas(){
    return [
      ['Musculação, corrida e modalidades (planos, execução e registro)', true, true],
      ['Prontidão do dia e avisos guiados (cansaço, pouco tempo e dor)', true, true],
      ['Fechamento e resumo da semana', true, true],
      ['Vídeos dos exercícios durante o treino', true, true],
      ['Troca de exercícios, favoritos e equipamentos reais de casa', true, true],
      ['Mapa muscular, histórico de treinos e evolução', true, true],
      ['Comunidade, desafios, conquistas, metas e provas', true, true],
      ['Ajuste semanal inteligente (uma mudança, com antes/depois e desfazer)', false, true],
      ['Plano B do dia (academia fechada, viagem, 20/30 min, dor leve, sem dupla)', false, true],
      ['Diagnóstico de equilíbrio e estagnação', false, true],
      ['Modo meta/prova (marcos, semana leve e reta final)', false, true],
      ['Relatório mensal compartilhável', false, true],
      ['Ficha assistida (propostas de troca e recuperação com aceite)', false, true],
      ['Sua evolução completa (força por exercício e equilíbrio muscular)', false, true],
      ['Previsão das metas (quando você deve chegar lá)', false, true],
      ['Biblioteca completa de exercícios', false, true],
      ['PDF dos treinos e relatório detalhado de evolução', false, true],
      ['Personalização do Início e do Progresso', 'básica', 'completa'],
      ['Paisagem do Início em movimento (Natal e Ano Novo: para todos)', 'parada', 'animada'],
      ['Clima de verdade na paisagem: chuva, nuvens e neblina', false, true]
    ];
  }

  // ---------- ajuste semanal inteligente (uma mudança principal) ----------
  // Entrada: sinais reais já calculados pela tela (fechamento 35.5,
  // falhas 28 dias, prontidão, plano). Saída: decisão + no máximo UMA
  // proposta, com motivo e antes/depois. Nada é aplicado aqui.
  function volumeAntesDepois(grupos, delta, volumeGrupos, ajusteAtual){
    const vg = volumeGrupos || {}, aj = ajusteAtual || {};
    const antes = [], depois = [];
    (grupos || []).forEach(g => {
      const info = vg[g] || {};
      const series = num(info.series), exs = Math.max(1, num(info.exercicios) || 1);
      const atual = clamp(Math.round(num(aj[g])), -2, 2);
      const novo = clamp(atual + delta, -2, 2);
      if(series > 0){
        antes.push(g + ': ' + fmt(series, 0) + ' séries/semana');
        depois.push(g + ': ' + fmt(Math.max(exs, series + (novo - atual) * exs), 0) + ' séries/semana');
      } else {
        antes.push(g + ': ajuste ' + (atual > 0 ? '+' : '') + atual + ' série/exercício');
        depois.push(g + ': ajuste ' + (novo > 0 ? '+' : '') + novo + ' série/exercício');
      }
    });
    return { antes:antes.join(' · '), depois:depois.join(' · ') };
  }
  function ajusteSemanal(o){
    o = o || {};
    const lift = o.lift || null, run = o.run || null;
    const falhas = o.falhas || {};
    const dor = Math.max(num(o.dorRepetida), num(falhas.dor));
    const sinais = {
      cumprimentoLift: lift ? lift.cumprimento : null,
      cumprimentoRun: run ? run.cumprimento : null,
      rpeLift: lift ? lift.rpeMedio : null, rpeRun: run ? run.rpeMedio : null,
      exaustos: (lift ? num(lift.exaustos) : 0) + (run ? num(run.exaustos) : 0),
      dor, falhasTempo: num(falhas.tempo) + num(falhas['sem-tempo']),
      falhasEquipamento: num(falhas.equipamento), falhasDupla: num(falhas.dupla),
      kmFeito: run ? num(run.kmFeito) : 0, kmPlanejado: run ? num(run.kmPlanejado) : 0
    };
    const manter = texto => ({ decisao:'manter', proposta:null, texto, sinais });
    if(!lift && !run)
      return { decisao:'sem-dados', proposta:null, sinais,
        texto:'Ainda não há plano nem registros para ajustar a semana. Nada foi inventado.' };
    const totalSeries = num(o.totalSeriesSemana), totalEx = num(o.totalExerciciosSemana);
    const leveAntesDepois = () => ({
      antes: totalSeries ? 'Semana atual: ' + fmt(totalSeries, 0) + ' séries de musculação' : 'Séries atuais do plano',
      depois: totalSeries && totalEx
        ? 'Semana leve (7 dias): cerca de ' + fmt(Math.max(totalEx * 2, totalSeries - totalEx), 0) + ' séries (−1 por exercício, mínimo 2)'
        : 'Semana leve (7 dias): −1 série por exercício, mínimo 2'
    });
    // 1) dor repetida vence qualquer avanço (segurança; o fluxo de dor do Básico continua livre)
    if(dor >= 2){
      if(o.temMusculacao === false) return { decisao:'proteger-dor', sinais,
        texto:'Dor apareceu ' + dor + ' vez(es) nos registros recentes: a mudança da semana é proteger, não avançar.',
        proposta:{ tipo:'proteger-dor', titulo:'Segurar a corrida nesta semana',
          motivo:'Dor repetida nos últimos 28 dias. Reduzir a próxima corrida (distância ou ritmo) e usar o aviso “Estou com dor” (grátis, no Básico). Se persistir, procure um profissional de saúde.',
          antes:'Corrida como planejada', depois:'Próxima corrida mais curta/leve, sem recorde',
          acao:{ kind:'orientacao' } } };
      const ad = leveAntesDepois();
      return { decisao:'proteger-dor', sinais,
        texto:'Dor apareceu ' + dor + ' vez(es) nos registros recentes: a mudança da semana é proteger, não avançar.',
        proposta:{ tipo:'proteger-dor', titulo:'Semana leve para proteger a região com dor',
          motivo:'Dor repetida nos últimos 28 dias. Aliviar o volume por 7 dias e usar o aviso “Estou com dor” (grátis, no Básico) para adaptar o dia. Se persistir, procure um profissional de saúde.',
          antes:ad.antes, depois:ad.depois, acao:{ kind:'deload' } } };
    }
    // 2) deload em curso: não propor avanço por cima
    if(o.deload) return manter('Semana de recuperação em curso: manter leve, sem propor avanço. O ajuste volta a olhar na próxima semana.');
    // 3) esforço/carga altos (musculação, corrida ou os dois)
    const kmPico = sinais.kmPlanejado > 0 && sinais.kmFeito >= sinais.kmPlanejado * 1.3;
    const rpeAlto = [lift, run].some(x => x && x.rpeMedio != null && x.rpeMedio >= 8.5);
    if(rpeAlto || sinais.exaustos >= 2 || kmPico){
      if(o.temMusculacao === false) return { decisao:'recuar', sinais,
        texto:'Esforço/carga altos nesta semana: a mudança é aliviar a corrida.',
        proposta:{ tipo:'semana-leve-corrida', titulo:'Semana leve de corrida',
          motivo:'A carga da semana passou do que a recuperação acompanhou. Cortar cerca de 20–30% da próxima corrida longa e manter os leves leves consolida o ganho.',
          antes: sinais.kmPlanejado ? 'Planejado: ' + fmt(sinais.kmPlanejado) + ' km na semana' : 'Corrida como planejada',
          depois:'Cerca de 20–30% a menos na próxima longa, sem recorde',
          acao:{ kind:'orientacao' } } };
      const ad = leveAntesDepois();
      const partes = [];
      if(sinais.rpeLift != null) partes.push('RPE musculação ' + fmt(sinais.rpeLift));
      if(sinais.rpeRun != null) partes.push('RPE corrida ' + fmt(sinais.rpeRun));
      if(sinais.exaustos) partes.push(sinais.exaustos + ' treino(s) exausto(s)');
      if(kmPico) partes.push('corrida ' + fmt(sinais.kmFeito) + ' km de ' + fmt(sinais.kmPlanejado) + ' km planejados');
      return { decisao:'recuar', sinais,
        texto:'Esforço/carga altos nesta semana (' + partes.join(' · ') + '): a mudança é aliviar.',
        proposta:{ tipo:'semana-leve', titulo:'Semana leve (deload de 7 dias)',
          motivo:'Juntando musculação e corrida, a carga da semana passou do que a recuperação acompanhou. Uma semana leve consolida o ganho em vez de empilhar cansaço.',
          antes:ad.antes, depois:ad.depois, acao:{ kind:'deload' } } };
    }
    // 4) corrida × pernas: km acima do plano + pernas pesadas na musculação
    const cp = o.corridaPernas || {};
    if(sinais.kmPlanejado > 0 && sinais.kmFeito >= sinais.kmPlanejado * 1.15 &&
       num(cp.sessoesPernas) >= 2 && (num(cp.rpePernas) >= 8 || num(cp.falhasPernas) >= 1)){
      const grupos = ['Pernas', 'Glúteos'].filter(g =>
        clamp(Math.round(num((o.ajusteAtual || {})[g])), -2, 2) > -2);
      if(grupos.length){
        const ad = volumeAntesDepois(grupos, -1, o.volumeGrupos, o.ajusteAtual);
        return { decisao:'proteger-pernas', sinais,
          texto:'Corrida acima do planejado e pernas pesadas na musculação: proteger as pernas nesta semana.',
          proposta:{ tipo:'proteger-pernas', titulo:'−1 série em ' + grupos.join(' e ') + ' nesta fase',
            motivo:'Você correu ' + fmt(sinais.kmFeito) + ' km (planejado: ' + fmt(sinais.kmPlanejado) +
              ' km) e treinou pernas ' + num(cp.sessoesPernas) + ' vez(es) com esforço alto. Tirar 1 série por exercício de pernas/glúteos equilibra corrida e musculação sem cortar nenhum dos dois.',
            antes:ad.antes, depois:ad.depois, acao:{ kind:'volume', grupos, delta:-1 } } };
      }
    }
    // 5) tempo: falhas por tempo ou tempo declarado curto com cumprimento baixo
    const cump = lift && lift.cumprimento != null ? lift.cumprimento
      : run && run.cumprimento != null ? run.cumprimento : null;
    const tempoCurto = o.tempoMin != null && num(o.tempoMin) > 0 && num(o.tempoMin) <= 30;
    if(sinais.falhasTempo >= 2 || (tempoCurto && cump != null && cump < 0.75)){
      const prio = o.prioridades || [];
      const candidatos = (o.gruposSemana || ['Peito', 'Costas', 'Pernas', 'Ombro'])
        .filter(g => !prio.includes(g))
        .filter(g => clamp(Math.round(num((o.ajusteAtual || {})[g])), -2, 2) > -2)
        .slice(0, 2);
      const grupos = candidatos.length ? candidatos
        : (o.gruposSemana || []).filter(g =>
            clamp(Math.round(num((o.ajusteAtual || {})[g])), -2, 2) > -2).slice(0, 2);
      if(grupos.length){
        const ad = volumeAntesDepois(grupos, -1, o.volumeGrupos, o.ajusteAtual);
        return { decisao:'caber-no-tempo', sinais,
          texto:'O plano não está cabendo no tempo real: encurtar onde dói menos.',
          proposta:{ tipo:'versao-curta-semana', titulo:'−1 série em ' + grupos.join(' e ') + ' (grupos não prioritários)',
            motivo:(sinais.falhasTempo >= 2
              ? 'Exercícios pulados por falta de tempo ' + sinais.falhasTempo + ' vez(es) em 28 dias. '
              : 'Tempo declarado de ' + num(o.tempoMin) + ' min com cumprimento de ' + Math.round(cump * 100) + '%. ') +
              'Encurtar os grupos que não são sua prioridade mantém os principais inteiros. Nos dias corridos, o Plano B de 20/30 min cobre o resto.',
            antes:ad.antes, depois:ad.depois, acao:{ kind:'volume', grupos, delta:-1 } } };
      }
    }
    // 6) aderência baixa repetida: plano menor que cabe na rotina
    const aderenciaBaixa = (cump != null && cump < 0.5 && num(o.semanasBaixas) >= 1) ||
      (o.aderencia4 != null && num(o.aderencia4) < 0.5 && cump != null && cump < 0.75);
    if(aderenciaBaixa){
      const grupos = (o.gruposSemana || ['Peito', 'Costas', 'Pernas'])
        .filter(g => clamp(Math.round(num((o.ajusteAtual || {})[g])), -2, 2) > -2).slice(0, 3);
      if(grupos.length){
        const ad = volumeAntesDepois(grupos, -1, o.volumeGrupos, o.ajusteAtual);
        return { decisao:'recuar', sinais,
          texto:'Aderência baixa repetida: um plano um pouco menor, cumprido, rende mais que um grande pela metade.',
          proposta:{ tipo:'volume-menos', titulo:'−1 série em ' + grupos.join(', '),
            motivo:'Cumprimento recente abaixo da metade do planejado mais de uma vez. O que faltou não se empilha: o plano encolhe um degrau para caber na rotina, e volta a subir quando a aderência firmar.',
            antes:ad.antes, depois:ad.depois, acao:{ kind:'volume', grupos, delta:-1 } } };
      }
    }
    if(cump != null && cump < 0.5)
      return manter('Semana abaixo do planejado, mas é a primeira: repetir o plano como está, sem compensar nem encolher ainda.');
    // 7) equipamento/dupla repetidos: a mudança é ter Plano B pronto, não mexer no plano
    if(sinais.falhasEquipamento >= 2 || sinais.falhasDupla >= 2){
      const cenario = sinais.falhasDupla > sinais.falhasEquipamento ? 'dupla-indisponivel' : 'academia-fechada';
      return { decisao:'plano-b', sinais,
        texto:'O que está atrapalhando é equipamento/dupla, não o plano: a mudança é deixar o Plano B pronto.',
        proposta:{ tipo:'plano-b', titulo: cenario === 'dupla-indisponivel'
            ? 'Deixar o Plano B “sem dupla” pronto para hoje'
            : 'Deixar o Plano B “academia fechada” pronto para hoje',
          motivo:'Falhas por ' + (cenario === 'dupla-indisponivel' ? 'dupla indisponível' : 'sem equipamento') +
            ' repetidas nos registros. O plano principal fica intacto; só o treino de hoje ganha versão adaptada, com desfazer.',
          antes:'Treino de hoje como está no plano principal',
          depois:'Treino de hoje adaptado (só hoje); plano principal sem mudança',
          acao:{ kind:'plano-b', cenario } } };
    }
    // 8) equilíbrio fora da faixa: diagnóstico aponta; a troca concreta já existe no Básico
    const eq = o.equilibrio || {};
    if((num(eq.razaoEmpurrarPuxar) >= 1.4 || num(eq.razaoQuadPost) >= 1.7) && (cump == null || cump >= 0.5)){
      return { decisao:'equilibrar', sinais,
        texto:'O equilíbrio do plano está bem fora do seu próprio padrão: uma troca concreta resolve.',
        proposta:{ tipo:'equilibrio', titulo:'Ver a troca de equilíbrio proposta em Treinos',
          motivo:'Empurrar:puxar em ' + fmt(eq.razaoEmpurrarPuxar, 2) + '× e quadríceps:posteriores em ' +
            fmt(eq.razaoQuadPost, 2) + '× no seu plano. A troca de um exercício repetido já é proposta gratuita em Treinos — o diagnóstico Premium só juntou os sinais; aceitar continua sendo sua decisão lá.',
          antes:'Plano atual, com o desequilíbrio acima',
          depois:'Um exercício repetido trocado pelo lado fraco, mesmas séries e descanso',
          acao:{ kind:'equilibrio' } } };
    }
    // 9) avanço: semana cumprida, esforço controlado, sem dor, prontidão ok
    const rpeOk = [lift, run].every(x => !x || x.rpeMedio == null || x.rpeMedio <= 7.5);
    if(cump != null && cump >= 0.75 && rpeOk && o.prontidaoNivel !== 'leve' && !kmPico){
      const prio = (o.prioridades || []).filter(g => (o.gruposSemana || []).includes(g));
      const alvo = (prio.length ? prio : (o.gruposSemana || []))
        .filter(g => clamp(Math.round(num((o.ajusteAtual || {})[g])), -2, 2) < 2).slice(0, 1);
      if(alvo.length){
        const ad = volumeAntesDepois(alvo, 1, o.volumeGrupos, o.ajusteAtual);
        return { decisao:'avancar', sinais,
          texto:'Semana cumprida com esforço controlado: cabe um degrau a mais, em um grupo só.',
          proposta:{ tipo:'volume-mais', titulo:'+1 série em ' + alvo[0],
            motivo:'Cumprimento de ' + Math.round(cump * 100) + '% com RPE controlado' +
              (num(o.estagnados) ? ' e ' + num(o.estagnados) + ' exercício(s) parados pedindo estímulo novo' : '') +
              '. Um grupo por vez: dá para saber o que funcionou.',
            antes:ad.antes, depois:ad.depois, acao:{ kind:'volume', grupos:alvo, delta:1 } } };
      }
      return manter('Você está respondendo bem, mas o volume já está no teto do ajuste (+2). Daqui, a progressão é carga, técnica e variação.');
    }
    return manter('Semana dentro do esperado: manter o plano e seguir registrando. O ajuste reavalia com os próximos registros.');
  }

  // ---------- Plano B do dia (só hoje; plano principal intacto) ----------
  // Equipamento real: casa = { barra, banco, paralelas, halteres }.
  // Sem marcação, nada é pressuposto (nem barra fixa, nem banco).
  function requisitoCasa(ex){
    const n = norm(ex && (ex.name || ex.nome || ex.id));
    const req = { barra:false, banco:false, paralelas:false, qualquer:[] };
    if(/^(barra fixa|chin up)\b/.test(n)) req.barra = true;
    if(/^mergulho nas paralelas\b/.test(n)) req.paralelas = true;
    if(/^remada invertida\b/.test(n)) req.qualquer = ['banco', 'barra'];
    if(/^(mergulho no banco|step up no banco|agachamento bulgaro|flexao inclinada|flexao pike elevada)\b/.test(n)) req.banco = true;
    if(/^(supino reto com halteres|supino inclinado com halteres|crucifixo com halteres|pullover com halter|rosca spider|elevacao pelvica)\b/.test(n)) req.banco = true;
    return req;
  }
  function casaOk(ex, casa){
    casa = casa || {};
    const req = requisitoCasa(ex);
    if(req.qualquer.length && !req.qualquer.some(k => !!casa[k])) return false;
    return (!req.barra || !!casa.barra) && (!req.banco || !!casa.banco) &&
      (!req.paralelas || !!casa.paralelas);
  }
  const AVANCADO = /arqueiro|nordic|jump|salto|pike elevada|pistol|muscle|\(avancado\)/;
  const DOR_MAPA = {
    'Ombro': { parts:['Ombro'], nomes:/supino|desenvolvimento|mergulho|flexao|elevacao frontal|elevacao lateral/,
      seguros:['Pernas', 'Core', 'Glúteos'] },
    'Lombar': { parts:[], nomes:/terra|stiff|agachamento|remada curvada|cavalinho|hip thrust|elevacao pelvica|superman|good morning/,
      seguros:['Peito', 'Core', 'Panturrilha'] },
    'Joelho': { parts:['Pernas', 'Glúteos'], nomes:/agach|afundo|bulgaro|leg press|extensora|hack|step|jump|salto/,
      seguros:['Peito', 'Costas', 'Core'] },
    'Punho/Cotovelo': { parts:['Bíceps', 'Tríceps'], nomes:/rosca|triceps|mergulho|flexao|supino/,
      seguros:['Pernas', 'Core', 'Glúteos'] },
    'Tornozelo': { parts:['Panturrilha'], nomes:/panturrilha|jump|salto|corrida/,
      seguros:['Peito', 'Costas', 'Core'] },
    'Pescoço': { parts:['Trapézio'], nomes:/encolhimento|desenvolvimento/,
      seguros:['Pernas', 'Core', 'Glúteos'] }
  };
  function dorAfeta(ex, regiao){
    const m = DOR_MAPA[regiao]; if(!m || !ex) return false;
    return m.parts.includes(ex.part) || m.nomes.test(norm(ex.name));
  }
  function candidato(o, atual, usados, filtroExtra){
    const banco = o.banco || [];
    const papelDe = o.papelDe || null;
    const papelAtual = papelDe ? (papelDe(atual) || {}).id : null;
    const tags = o.tags || ['casa'];
    let melhor = null;
    banco.forEach(cat => {
      (cat.items || []).forEach(it => {
        const cand = Object.assign({ part:cat.name }, it);
        const id = slug(it.name);
        if(id === atual.id || usados.has(id)) return;
        if(filtroExtra && !filtroExtra(cand, cat)) return;
        if(!(it.equip || []).some(e => tags.includes(e))) return;
        if(!casaOk(cand, o.casa)) return;
        if(o.nivel === 'iniciante' && AVANCADO.test(norm(it.name))) return;
        let pontos = 0;
        if(cat.name === atual.part) pontos += 10;
        if(papelAtual && papelDe && (papelDe(cand) || {}).id === papelAtual) pontos += 8;
        if(norm(it.sub) === norm(atual.sub)) pontos += 3;
        if(!it.improv) pontos += 2;
        if(!!it.iso === (atual.unit === 'tempo')) pontos += 2;
        if(!melhor || pontos > melhor.pontos) melhor = { cand, id, pontos };
      });
    });
    return melhor;
  }
  function itemDe(de, para, sets, motivo){
    return { deId:de.id, deNome:de.name, paraId:para ? slug(para.name) : de.id,
      paraNome:para ? para.name : de.name, paraSub:para ? (para.sub || '') : (de.sub || ''),
      paraPart:para ? para.part : de.part, paraEquip:para ? (para.equip || []) : (de.equip || []),
      sets:Math.max(1, Math.round(sets)), reps:de.reps || '', rest:de.rest || '',
      trocou:!!para && slug(para.name) !== de.id, motivo:motivo || '' };
  }
  const CENARIOS = {
    'academia-fechada':'Academia fechada — versão em casa',
    'viagem':'Viagem / sem equipamento',
    'tempo20':'Só 20 minutos',
    'tempo30':'Só 30 minutos',
    'dor-leve':'Dor leve hoje',
    'dupla-indisponivel':'Dupla indisponível — treino solo seguro'
  };
  function planoB(o){
    o = o || {};
    const cenario = CENARIOS[o.cenario] ? o.cenario : 'academia-fechada';
    const exs = (o.exercicios || []).filter(Boolean);
    const casa = o.casa || {};
    const base = { cenario, titulo:CENARIOS[cenario], itens:[], omitir:[],
      esforcoMax:null, estimadoMin:0, avisos:[], seguranca:false,
      nota:'Vale só para hoje. O plano principal não muda e dá para desfazer.' };
    if(!exs.length){ base.avisos.push('Não há treino de musculação hoje para adaptar. Nada foi inventado.'); return base; }
    // segurança antes de qualquer adaptação (e antes do gate, na tela)
    if(cenario === 'dor-leve' && (o.regiaoDor === 'Peito' || o.intensidadeDor === 'forte')){
      base.seguranca = true;
      base.avisos.push('Dor no peito ou dor forte não é ajuste de treino. Pare a atividade e procure atendimento médico. Em emergência, ligue 192 (SAMU).');
      return base;
    }
    const usados = new Set();
    const estima = itens => Math.round(itens.reduce((s, i) => s + i.sets, 0) * 2.4 + itens.length);
    if(cenario === 'tempo20' || cenario === 'tempo30'){
      const alvo = cenario === 'tempo20' ? 20 : 30;
      const maxEx = cenario === 'tempo20' ? 4 : 5;
      const maxSeries = cenario === 'tempo20' ? 7 : 11;
      // principais primeiro: primeiro exercício de cada grupo, na ordem do plano
      const vistosPart = new Set();
      const ordenados = exs.map((e, i) => ({ e, i,
        principal: !vistosPart.has(e.part) && (vistosPart.add(e.part), true) }))
        .sort((a, b) => (b.principal - a.principal) || (a.i - b.i));
      let series = 0;
      ordenados.forEach(({ e, principal }) => {
        if(base.itens.length >= maxEx || series >= maxSeries){
          base.omitir.push({ nome:e.name, motivo:'fica para o próximo treino (tempo de hoje)' }); return;
        }
        const sets = Math.min(num(e.sets) || 3, principal ? 3 : 2, maxSeries - series);
        if(sets < 1){ base.omitir.push({ nome:e.name, motivo:'fica para o próximo treino (tempo de hoje)' }); return; }
        series += sets;
        base.itens.push(itemDe(e, null, sets, principal ? 'principal do dia, mantido' : 'acessório reduzido para caber'));
      });
      base.itens.sort((a, b) => exs.findIndex(e => e.id === a.deId) - exs.findIndex(e => e.id === b.deId));
      base.esforcoMax = 8;
      base.avisos.push('Descanso curto entre séries (cerca de 60–90s) e sem tentar recorde: o objetivo é manter o estímulo em ' + alvo + ' min.');
    } else if(cenario === 'dor-leve'){
      const regiao = DOR_MAPA[o.regiaoDor] ? o.regiaoDor : null;
      if(!regiao){ base.avisos.push('Escolha a região da dor para montar a versão protegida.'); return base; }
      base.esforcoMax = 6;
      const seguros = DOR_MAPA[regiao].seguros;
      exs.forEach(e => {
        if(!dorAfeta(e, regiao)){
          usados.add(e.id);
          base.itens.push(itemDe(e, null, num(e.sets) || 3, 'não sobrecarrega ' + regiao.toLowerCase()));
          return;
        }
        const achado = candidato({ banco:o.banco, casa:{ barra:true, banco:true, paralelas:true, halteres:true },
            tags:['academia', 'halteres', 'casa'], nivel:o.nivel, papelDe:o.papelDe },
          e, usados, cand => seguros.includes(cand.part) && !dorAfeta(cand, regiao));
        if(achado){
          usados.add(achado.id);
          base.itens.push(itemDe(e, achado.cand, Math.max(1, (num(e.sets) || 3) - 1),
            'protege ' + regiao.toLowerCase() + ' hoje, com 1 série a menos'));
        } else {
          base.omitir.push({ nome:e.name, motivo:'sobrecarrega ' + regiao.toLowerCase() + ' e não há substituto seguro hoje' });
        }
      });
      base.avisos.push('Esforço até 6/10, sem forçar a região. Se a dor piorar, for forte ou persistir, pare e procure um profissional de saúde. Isto não é avaliação médica.');
    } else if(cenario === 'dupla-indisponivel'){
      base.esforcoMax = 8;
      const riscoSolo = e => /com barra|barra livre/.test(norm(e.name)) &&
        ['Peito', 'Pernas', 'Ombro'].includes(e.part);
      exs.forEach(e => {
        if(!riscoSolo(e)){
          usados.add(e.id);
          base.itens.push(itemDe(e, null, num(e.sets) || 3, 'seguro para treinar sozinho(a)'));
          return;
        }
        const achado = candidato({ banco:o.banco, casa:{ barra:true, banco:true, paralelas:true, halteres:true },
            tags:['academia', 'halteres', 'casa'], nivel:o.nivel, papelDe:o.papelDe },
          e, usados, cand => cand.part === e.part && !riscoSolo(cand) &&
            /maquina|hammer|cabo|polia|halter|smith|voador|leg press|flexao|guiado/.test(norm(cand.name)));
        if(achado){
          usados.add(achado.id);
          base.itens.push(itemDe(e, achado.cand, num(e.sets) || 3,
            'sem dupla para ajudar: versão guiada/com halteres, mesmo grupo'));
        } else {
          usados.add(e.id);
          base.itens.push(itemDe(e, null, num(e.sets) || 3,
            'mantido sem dupla: carga conservadora, pare 2–3 repetições antes da falha'));
        }
      });
      base.avisos.push('Sem dupla: nada de série até a falha nos exercícios pesados. Esforço até 8/10 e travas de segurança no lugar, se usar barra.');
    } else { // academia-fechada / viagem: equipamento real de casa
      const tags = casa.halteres ? ['casa', 'halteres'] : ['casa'];
      base.esforcoMax = 8;
      exs.forEach(e => {
        const jaDa = (e.equip || []).some(t => tags.includes(t)) && casaOk(e, casa) &&
          !(cenario === 'viagem' && e.improv && !casa.improvOk);
        if(jaDa){
          usados.add(e.id);
          base.itens.push(itemDe(e, null, num(e.sets) || 3, 'já dá para fazer com o que você tem'));
          return;
        }
        const achado = candidato({ banco:o.banco, casa, tags, nivel:o.nivel, papelDe:o.papelDe },
          e, usados, cand => cand.part === e.part);
        if(achado){
          usados.add(achado.id);
          base.itens.push(itemDe(e, achado.cand, num(e.sets) || 3,
            'mesmo grupo, com o equipamento que você marcou'));
        } else {
          base.omitir.push({ nome:e.name,
            motivo:'sem substituto do mesmo grupo com o equipamento marcado — não inventamos aparelho' });
        }
      });
      const tem = [casa.barra && 'barra fixa', casa.banco && 'banco/mesa firme',
        casa.paralelas && 'paralelas', casa.halteres && 'halteres'].filter(Boolean);
      base.avisos.push(tem.length
        ? 'Montado só com o que você marcou: ' + tem.join(', ') + ' (além do peso do corpo).'
        : 'Montado só com peso do corpo, sem pressupor barra fixa, banco ou paralelas.');
      if(cenario === 'viagem')
        base.avisos.push('Em viagem, manter o estímulo vale mais que igualar a carga da academia. Registre as séries normalmente.');
    }
    base.estimadoMin = estima(base.itens);
    return base;
  }

  // ---------- diagnóstico de equilíbrio e estagnação ----------
  // Sem régua universal: cada leitura compara a pessoa com ela mesma
  // (seus grupos, seu plano, seu histórico). Limiares só marcam
  // desequilíbrio bem visível, nunca um "ideal" único.
  function melhorSerie(sets){
    let melhor = 0;
    (sets || []).forEach(s => {
      const peso = num(s && s.peso), reps = num(s && s.reps);
      if(reps <= 0) return;
      const v = peso > 0 ? peso * (1 + Math.min(reps, 12) / 30) : reps;
      if(v > melhor) melhor = v;
    });
    return melhor;
  }
  function estagnacao(progress, nomes, agora){
    agora = agora || Date.now();
    const out = [];
    Object.entries(progress || {}).forEach(([id, lista]) => {
      const sessoes = (lista || []).filter(p => p && p.date && (p.sets || []).length)
        .map(p => ({ t:num(p.date), v:melhorSerie(p.sets) })).filter(p => p.v > 0)
        .sort((a, b) => a.t - b.t);
      if(sessoes.length < 4) return;
      const span = sessoes[sessoes.length - 1].t - sessoes[0].t;
      if(span < 21 * DIA) return;
      if(agora - sessoes[sessoes.length - 1].t > 45 * DIA) return; // parado de treinar ≠ estagnado
      const melhor = Math.max.apply(null, sessoes.map(s => s.v));
      const idxMelhor = sessoes.findIndex(s => s.v >= melhor * 0.99);
      const desdeMelhor = sessoes.length - 1 - idxMelhor;
      if(desdeMelhor >= 3){
        out.push({ id, nome:(nomes && nomes[id]) || id, sessoes:sessoes.length,
          semanas:Math.round(span / (7 * DIA)), melhor:Math.round(melhor * 10) / 10,
          sessoesDesdeMelhor:desdeMelhor });
      }
    });
    return out.sort((a, b) => b.sessoesDesdeMelhor - a.sessoesDesdeMelhor);
  }
  const MUSCULO_NOME = { peito:'Peito', deltoide:'Deltoide', trapezio:'Trapézio',
    costas:'Meio das costas', dorsal:'Dorsal', lombar:'Lombar', biceps:'Bíceps',
    triceps:'Tríceps', antebraco:'Antebraço', abdomen:'Abdômen', obliquos:'Oblíquos',
    serratil:'Serrátil', gluteos:'Glúteos', quadriceps:'Quadríceps', adutores:'Adutores',
    posteriores:'Posteriores de coxa', panturrilha:'Panturrilha', tibial:'Tibial' };
  function diagnostico(o){
    o = o || {};
    const volume = o.volume || {};
    const entradas = Object.entries(volume).filter(([, v]) => num(v) > 0)
      .map(([k, v]) => [k, Math.round(num(v) * 10) / 10])
      .sort((a, b) => b[1] - a[1]);
    const achados = [];
    const add = (prioridade, titulo, texto, proximo) =>
      achados.push({ prioridade, titulo, texto, proximo });
    if(!entradas.length && !(o.estagnados || []).length)
      return { volume:entradas, achados:[], proximoAjuste:null,
        texto:'Ainda não há plano/registros suficientes para diagnosticar. Nada foi inventado.' };
    // volume relativo aos próprios grupos (mediana da pessoa)
    if(entradas.length >= 4){
      const vals = entradas.map(e => e[1]).slice().sort((a, b) => a - b);
      const mediana = vals.length % 2 ? vals[(vals.length - 1) / 2]
        : (vals[vals.length / 2 - 1] + vals[vals.length / 2]) / 2;
      const baixos = entradas.filter(([, v]) => v < mediana * 0.5);
      const altos = entradas.filter(([, v]) => v > mediana * 1.8);
      if(baixos.length) add(40, 'Grupos bem abaixo dos seus outros',
        baixos.map(([k, v]) => (MUSCULO_NOME[k] || k) + ' ' + fmt(v) + ' séries/semana').join(' · ') +
        ' — menos da metade da mediana dos seus grupos (' + fmt(mediana) + '). Não existe número ideal único: objetivo, nível, dor e recuperação mudam a leitura.',
        'Se não for escolha sua (prioridade/dor), o próximo ajuste é dar 1 série ou 1 exercício a ' +
        (MUSCULO_NOME[baixos[0][0]] || baixos[0][0]) + ' tirando de um grupo alto.');
      if(altos.length) add(30, 'Grupos bem acima dos seus outros',
        altos.map(([k, v]) => (MUSCULO_NOME[k] || k) + ' ' + fmt(v) + ' séries/semana').join(' · ') +
        '. Pode ser prioridade declarada — aí está certo. Sem prioridade, é de onde sai volume para equilibrar.',
        'Confira se esse volume alto é prioridade sua; se não for, ele financia o equilíbrio sem aumentar o treino.');
    }
    const ep = num(o.razaoEmpurrarPuxar), qp = num(o.razaoQuadPost);
    if(ep >= 1.4) add(70, 'Empurra bem mais do que puxa',
      'Empurrar:puxar em ' + fmt(ep, 2) + '× no plano (empurrar ' + fmt(o.empurrar, 0) +
      ' × puxar ' + fmt(o.puxar, 0) + ' séries). Postura e ombro agradecem puxar mais.',
      'Trocar um exercício repetido de empurrar por um de puxar (a troca concreta já é proposta em Treinos).');
    else if(ep > 0 && ep <= 0.7) add(50, 'Puxa bem mais do que empurra',
      'Empurrar:puxar em ' + fmt(ep, 2) + '× no plano. Se não for prioridade de costas, empurrar ficou para trás.',
      'Dar 1 exercício/série a peito ou ombro tirando de um grupo de puxar repetido.');
    if(qp >= 1.7) add(65, 'Quadríceps bem acima dos posteriores',
      'Quadríceps:posteriores em ' + fmt(qp, 2) + '× (' + fmt(o.quadriceps, 0) + ' × ' +
      fmt(o.posteriores, 0) + ' séries). Posterior forte protege joelho e lombar e ajuda na corrida.',
      'Trocar um exercício repetido de quadríceps por posterior (flexora, stiff ou similar do seu equipamento).');
    else if(qp > 0 && qp <= 0.6) add(45, 'Posteriores bem acima dos quadríceps',
      'Quadríceps:posteriores em ' + fmt(qp, 2) + '×. Se não for ênfase declarada, quadríceps ficou para trás.',
      'Dar 1 exercício/série a quadríceps no dia de pernas.');
    const delt = o.deltoide || {};
    if(num(delt.anterior) >= 4 && num(delt.posterior) < num(delt.anterior) * 0.4)
      add(60, 'Deltoide posterior para trás',
        'Anterior/lateral/posterior: ' + fmt(delt.anterior) + '/' + fmt(delt.lateral) + '/' +
        fmt(delt.posterior) + ' séries. A frente do ombro já recebe muito dos supinos; a parte de trás quase nada.',
        'Face pull ou elevação posterior no lugar de um exercício repetido de empurrar.');
    else if(num(delt.anterior) + num(delt.lateral) + num(delt.posterior) > 0 &&
            num(delt.lateral) === 0)
      add(35, 'Deltoide lateral sem estímulo direto',
        'Anterior/lateral/posterior: ' + fmt(delt.anterior) + '/0/' + fmt(delt.posterior) +
        ' séries. A largura do ombro vem da parte lateral.',
        'Elevação lateral (halteres, polia ou garrafas, conforme seu equipamento) 2–3 séries/semana.');
    (o.zerados || []).slice(0, 2).forEach(k => add(25,
      (MUSCULO_NOME[k] || k) + ' fora do plano',
      'Nenhuma série semanal chega a ' + (MUSCULO_NOME[k] || k).toLowerCase() + ' no plano atual.',
      'Rodízio: trocar o segundo exercício do grupo vizinho por um que cubra ' + (MUSCULO_NOME[k] || k).toLowerCase() + ', sem aumentar o treino.'));
    (o.estagnados || []).slice(0, 3).forEach(e => add(55,
      'Parado há semanas: ' + e.nome,
      e.sessoes + ' sessões em ' + e.semanas + ' semanas e a melhor série não passa do recorde de ' +
      e.sessoesDesdeMelhor + ' sessões atrás. Parar de subir por um tempo é normal; insistir igual por meses, não.',
      'Um degrau de cada vez: fechar a faixa de repetições com técnica, reduzir ~10% e reconstruir, ou trocar a variação — o ajuste semanal decide com o resto dos sinais.'));
    const cor = o.corrida || {};
    if(num(cor.kmPlanejado) > 0 && num(cor.kmFeito) >= num(cor.kmPlanejado) * 1.15 &&
       num(cor.sessoesPernas) >= 2)
      add(58, 'Corrida × pernas disputando recuperação',
        'Corrida em ' + fmt(cor.kmFeito) + ' km (planejado: ' + fmt(cor.kmPlanejado) +
        ' km) com ' + num(cor.sessoesPernas) + ' treino(s) de pernas na mesma semana' +
        (num(cor.rpePernas) ? ', RPE de pernas ' + fmt(cor.rpePernas) : '') + '.',
        'Proteger pernas na musculação (−1 série) ou segurar a próxima corrida longa — não os dois ao mesmo tempo.');
    achados.sort((a, b) => b.prioridade - a.prioridade);
    return { volume:entradas, achados,
      proximoAjuste: achados.length ? achados[0].proximo : null,
      texto: achados.length
        ? 'Leitura dos seus registros e do seu plano, comparando você com você — sem régua universal.'
        : 'Nenhum desequilíbrio bem visível nos registros atuais. Manter e seguir registrando.' };
  }

  // ---------- modo meta/prova (marcos e reta final, sem promessa) ----------
  function metaModo(o){
    o = o || {};
    const agora = o.agora || Date.now();
    const atual = o.atual == null ? null : num(o.atual);
    const alvo = num(o.alvo), inicio = o.inicio == null ? atual : num(o.inicio);
    const unidade = o.unidade || '';
    if(atual == null || !alvo || inicio == null || inicio === alvo)
      return { ok:false, texto:'Faltam registros para montar os marcos desta meta. Nada foi inventado.' };
    const direcao = alvo > inicio ? 1 : -1;
    const total = (alvo - inicio) * direcao;
    const feito = clamp((atual - inicio) * direcao, 0, total);
    const pct = Math.round(feito / total * 100);
    const marcos = [25, 50, 75, 100].map(p => {
      const valor = inicio + (alvo - inicio) * p / 100;
      return { pct:p, valor:Math.round(valor * 10) / 10,
        atingido: (atual - valor) * direcao >= 0 };
    });
    const prazo = o.prazo ? num(o.prazo) : null;
    const semanas = prazo ? Math.max(0, (prazo - agora) / (7 * DIA)) : null;
    const restante = Math.max(0, total - feito);
    const necessario = semanas && semanas > 0 ? restante / semanas : null;
    const ritmo = o.ritmoSemanal == null ? null : num(o.ritmoSemanal); // positivo = rumo ao alvo
    let leitura;
    if(restante <= 0) leitura = 'Meta alcançada nos registros. Comemore e escolha o próximo alvo com calma.';
    else if(!prazo) leitura = 'Sem prazo definido: os marcos servem de referência, sem pressa inventada.';
    else if(semanas <= 0) leitura = 'O prazo passou. Rever o alvo ou o prazo é parte do processo — sem cobrança e sem promessa retroativa.';
    else if(ritmo == null || ritmo <= 0)
      leitura = 'Faltam ' + fmt(restante) + unidade + ' em ' + fmt(semanas) +
        ' semana(s): seriam ' + fmt(necessario) + unidade + '/semana. Ainda não há ritmo recente registrado para comparar.';
    else if(ritmo >= necessario)
      leitura = 'No ritmo recente (' + fmt(ritmo) + unidade + '/semana), a conta fecha dentro do prazo (' +
        fmt(necessario) + unidade + '/semana necessárias). É uma projeção dos registros, não uma promessa: semanas ruins acontecem.';
    else
      leitura = 'No ritmo recente (' + fmt(ritmo) + unidade + '/semana), faltaria para o prazo (' +
        fmt(necessario) + unidade + '/semana necessárias). Opções honestas: estender o prazo, dividir a meta ou aceitar chegar depois — sem heroísmo.';
    const fases = [];
    if(prazo && semanas > 6)
      fases.push({ nome:'Semana leve de meio de caminho',
        texto:'Por volta de ' + new Date(agora + (prazo - agora) / 2).toLocaleDateString('pt-BR') +
          ', uma semana leve ajuda a chegar inteiro(a) à reta final.' });
    if(prazo && semanas > 0 && semanas <= 2)
      fases.push({ nome:'Reta final',
        texto:'Últimas 2 semanas: nada de recorde nem exercício novo. Manter o estímulo, dormir bem e chegar descansado(a) vale mais que um treino heroico.' });
    else if(prazo && semanas > 2)
      fases.push({ nome:'Reta final (últimos 10 dias)',
        texto:'A partir de ' + new Date(prazo - 10 * DIA).toLocaleDateString('pt-BR') +
          ': reduzir volume, manter intensidade moderada e não testar limite.' });
    return { ok:true, pct, marcos, semanasRestantes:semanas == null ? null : Math.round(semanas * 10) / 10,
      restante:Math.round(restante * 10) / 10,
      necessarioPorSemana:necessario == null ? null : Math.round(necessario * 100) / 100,
      leitura, fases };
  }
  function provaModo(o){
    o = o || {};
    const agora = o.agora || Date.now();
    const data = o.data ? num(o.data) : 0;
    if(!data) return { ok:false, texto:'Nenhuma prova cadastrada. Cadastrar a data continua grátis, no plano de corrida.' };
    const dias = Math.ceil((data - agora) / DIA);
    const km = num(o.km), maior = num(o.maiorLonga);
    const fases = [];
    const dataFmt = t => new Date(t).toLocaleDateString('pt-BR', { day:'2-digit', month:'2-digit' });
    if(dias < 0) return { ok:true, dias, fases:[],
      leitura:'A prova cadastrada já passou. Registre como foi e, se houver outra, atualize a data no plano de corrida.' };
    if(dias > 28) fases.push({ nome:'Base', ate:dataFmt(data - 28 * DIA),
      texto:'Construir km com calma: a corrida longa cresce pouco por semana, sem pular degrau.' });
    if(dias > 14) fases.push({ nome:'Construção + semana leve',
      ate:dataFmt(data - 14 * DIA),
      texto:'Semanas de carga com uma semana leve no meio (volume menor, mesmo ritmo). É nela que o corpo consolida.' });
    if(dias > 10) fases.push({ nome:'Último treino longo',
      ate:dataFmt(data - 10 * DIA),
      texto:'O longo mais puxado fica até aqui. Depois disso, só manter.' });
    fases.push({ nome:'Reta final (taper)', ate:dataFmt(data),
      texto:'Últimos 10 dias: volume cai, trotes leves e sono. Nada de treino heroico — a energia poupada aparece na prova.' });
    let leitura;
    if(dias === 0) leitura = 'É hoje. Confie no treino feito, comece conservador(a) e aproveite.';
    else if(km > 0 && maior > 0 && maior < km * 0.6 && dias <= 14)
      leitura = 'Sua maior corrida registrada foi ' + fmt(maior) + ' km e a prova tem ' + fmt(km) +
        ' km, com ' + dias + ' dia(s) pela frente. Intercalar corrida e caminhada na prova é estratégia inteligente, não fracasso — defina os blocos antes e cruze a linha bem.';
    else if(km > 0 && maior >= km)
      leitura = 'Você já cobriu ' + fmt(maior) + ' km em treino: a distância da prova está no bolso. O jogo agora é chegar descansado(a).';
    else
      leitura = 'Faltam ' + dias + ' dia(s).' + (maior > 0
        ? ' Maior corrida registrada: ' + fmt(maior) + ' km' + (km ? ' para uma prova de ' + fmt(km) + ' km.' : '.')
        : ' Registre as corridas para a leitura ficar concreta.');
    let ritmo = null;
    if(num(o.ritmoRecente) > 0){
      const r = num(o.ritmoRecente);
      const pace = v => { const m = Math.floor(v); let s = Math.round((v - m) * 60);
        return (s === 60 ? m + 1 : m) + ':' + String(s === 60 ? 0 : s).padStart(2, '0') + '/km'; };
      ritmo = 'Referência dos seus treinos recentes: cerca de ' + pace(r) +
        '. Começar a prova um pouco mais devagar que isso (' + pace(r * 1.03) +
        ') costuma pagar no fim. Referência, não promessa de tempo.';
    }
    return { ok:true, dias, fases, leitura, ritmo };
  }

  // ---------- relatório mensal (dados reais, mesmo trecho) ----------
  function janelaMes(ano, mes, agora){
    const ini = new Date(ano, mes, 1).getTime();
    const fimMes = new Date(ano, mes + 1, 1).getTime();
    const fim = Math.min(fimMes, agora || Date.now());
    const iniAnt = new Date(ano, mes - 1, 1).getTime();
    const fimAnt = iniAnt + Math.max(0, fim - ini);
    return { ini, fim, fimMes, iniAnt, fimAnt:Math.min(fimAnt, ini), parcial:fim < fimMes };
  }
  function relatorioMensal(o){
    o = o || {};
    const agora = o.agora || Date.now();
    const d = new Date(agora);
    const ano = o.ano == null ? d.getFullYear() : o.ano;
    const mes = o.mes == null ? d.getMonth() : o.mes;
    const jan = janelaMes(ano, mes, agora);
    const noTrecho = (lista, a, b) => (lista || []).filter(x => x && num(x.at) >= a && num(x.at) < b);
    const lift = noTrecho(o.liftHist, jan.ini, jan.fim);
    const liftAnt = noTrecho(o.liftHist, jan.iniAnt, jan.fimAnt);
    const run = noTrecho(o.runHist, jan.ini, jan.fim)
      .filter(x => !x.activity || x.activity === 'corrida');
    const runAnt = noTrecho(o.runHist, jan.iniAnt, jan.fimAnt)
      .filter(x => !x.activity || x.activity === 'corrida');
    const km = lista => Math.round(lista.reduce((s, x) => s + num(x.distance), 0) * 10) / 10;
    const rpe = lista => {
      const v = lista.map(x => num(x.rpe)).filter(x => x > 0);
      return v.length ? Math.round(v.reduce((s, x) => s + x, 0) / v.length * 10) / 10 : null;
    };
    let volumeKg = 0, series = 0;
    const recordes = [];
    Object.entries(o.progress || {}).forEach(([id, lista]) => {
      let melhorMes = 0, melhorPeso = 0;
      (lista || []).forEach(p => {
        if(!p || num(p.date) < jan.ini || num(p.date) >= jan.fim) return;
        (p.sets || []).forEach(s => {
          series++;
          volumeKg += num(s && s.peso) * num(s && s.reps);
          if(num(s && s.peso) > melhorPeso) melhorPeso = num(s.peso);
        });
        const m = melhorSerie(p.sets);
        if(m > melhorMes) melhorMes = m;
      });
      if(melhorMes > 0) recordes.push({ id, nome:(o.nomes && o.nomes[id]) || id,
        melhor:Math.round(melhorMes * 10) / 10, peso:melhorPeso });
    });
    recordes.sort((a, b) => b.melhor - a.melhor);
    const falhas = {};
    (o.falhas || []).filter(f => f && num(f.at) >= jan.ini && num(f.at) < jan.fim)
      .forEach(f => { const m = f.motivo === 'sem-tempo' ? 'tempo' : (f.motivo || 'outro');
        falhas[m] = (falhas[m] || 0) + 1; });
    const pesos = (o.weights || []).filter(w => w && num(w.weight) > 0)
      .slice().sort((a, b) => num(a.date) - num(b.date));
    const pesoMes = pesos.filter(w => num(w.date) >= jan.ini && num(w.date) < jan.fim);
    const peso = pesoMes.length ? {
      inicio:num(pesoMes[0].weight), fim:num(pesoMes[pesoMes.length - 1].weight),
      delta:Math.round((num(pesoMes[pesoMes.length - 1].weight) - num(pesoMes[0].weight)) * 10) / 10
    } : null;
    const diasDecorridos = Math.max(1, Math.round((jan.fim - jan.ini) / DIA));
    const planejadoLift = num(o.diasPlanoLift) > 0
      ? Math.round(num(o.diasPlanoLift) * diasDecorridos / 7) : null;
    const decisoes = (o.decisoes || [])
      .filter(x => x && num(x.em) >= jan.ini && num(x.em) < jan.fim);
    const nomeMes = new Date(ano, mes, 1).toLocaleDateString('pt-BR',
      { month:'long', year:'numeric' });
    return { ano, mes, nomeMes, parcial:jan.parcial, janela:jan,
      lift:{ sessoes:lift.length, sessoesAnt:liftAnt.length, rpeMedio:rpe(lift),
        planejadoEstimado:planejadoLift,
        aderenciaEstimada: planejadoLift ? Math.min(1, lift.length / planejadoLift) : null },
      run:{ sessoes:run.length, sessoesAnt:runAnt.length, km:km(run), kmAnt:km(runAnt),
        rpeMedio:rpe(run) },
      volumeKg:Math.round(volumeKg), series,
      recordes:recordes.slice(0, 5), falhas, peso,
      decisoes:decisoes.map(x => ({ tipo:x.tipo, acao:x.acao, em:x.em })),
      temDados: !!(lift.length || run.length || series) };
  }
  function relatorioTexto(r, nome){
    r = r || {};
    const L = [];
    L.push('MetaTreino — relatório mensal' + (nome ? ' de ' + nome : ''));
    L.push((r.nomeMes || '') + (r.parcial ? ' (mês em curso; comparação com o mesmo trecho do mês anterior)' : ''));
    if(!r.temDados){
      L.push('Sem treinos registrados neste período. Nada foi inventado.');
      return L.join('\n');
    }
    if(r.lift && (r.lift.sessoes || r.lift.planejadoEstimado))
      L.push('Musculação: ' + r.lift.sessoes + ' sessão(ões)' +
        (r.lift.planejadoEstimado ? ' de cerca de ' + r.lift.planejadoEstimado + ' planejadas (estimativa pelos dias do plano)' : '') +
        ' · mesmo trecho do mês anterior: ' + r.lift.sessoesAnt +
        (r.lift.rpeMedio != null ? ' · RPE médio ' + fmt(r.lift.rpeMedio) : ''));
    if(r.series) L.push('Séries registradas: ' + r.series +
      (r.volumeKg ? ' · volume ' + r.volumeKg.toLocaleString('pt-BR') + ' kg (carga × repetições)' : ''));
    if(r.run && (r.run.sessoes || r.run.km))
      L.push('Corrida: ' + r.run.sessoes + ' sessão(ões), ' + fmt(r.run.km) + ' km' +
        ' · mesmo trecho anterior: ' + fmt(r.run.kmAnt) + ' km' +
        (r.run.rpeMedio != null ? ' · RPE médio ' + fmt(r.run.rpeMedio) : ''));
    if(r.recordes && r.recordes.length)
      L.push('Melhores séries do mês: ' + r.recordes.map(x =>
        x.nome + ' (' + (x.peso ? fmt(x.peso) + ' kg' : 'peso do corpo') + ')').join(' · '));
    const falhas = Object.entries(r.falhas || {});
    if(falhas.length) L.push('Exercícios pulados/incompletos por motivo: ' +
      falhas.map(([m, n]) => m + ' ' + n).join(' · '));
    if(r.peso) L.push('Peso registrado: ' + fmt(r.peso.inicio) + ' kg → ' + fmt(r.peso.fim) +
      ' kg (' + (r.peso.delta > 0 ? '+' : '') + fmt(r.peso.delta) + ' kg no mês)');
    if(r.decisoes && r.decisoes.length)
      L.push('Ajustes decididos no mês: ' + r.decisoes.map(x => x.tipo + ' (' + x.acao + ')').join(' · '));
    L.push('Gerado pelo MetaTreino a partir dos registros do aluno. Sem promessa de resultado.');
    return L.join('\n');
  }

  return { RECURSOS, LIVRES_BASICO, podeUsar, planosLinhas, ajusteSemanal,
    planoB, CENARIOS, requisitoCasa, casaOk, dorAfeta, diagnostico, estagnacao,
    melhorSerie, metaModo, provaModo, relatorioMensal, relatorioTexto, janelaMes,
    slug, norm, fmt, MUSCULO_NOME };
})();
if(typeof module !== 'undefined' && module.exports) module.exports = MT357D;

// ---------- ligação com a tela ----------
(function(){
  if(typeof window === 'undefined' || typeof document === 'undefined') return;
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g,
    c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c]));
  const fmt = MT357D.fmt;
  const DIA = 86400000;

  // gates: registra os recursos novos no mecanismo existente (mtTem)
  try{
    if(typeof MT_RECURSOS !== 'undefined')
      Object.entries(MT357D.RECURSOS).forEach(([k, v]) => {
        if(!MT_RECURSOS[k]) MT_RECURSOS[k] = { nome:v.nome, txt:v.txt, desc:v.txt };
      });
  }catch(e){}
  function premium(){
    try{ return typeof mtPremium === 'function' ? mtPremium() : !!planoAtual().premium; }
    catch(e){ return false; }
  }
  function exigir(rec, extra){
    try{
      if(typeof _planoConhecido === 'function' && !_planoConhecido()){
        if(typeof toast === 'function') toast('Confirmando seu plano… tente de novo em instantes.');
        return false;
      }
      if(typeof mtTem === 'function' && mtTem(rec)) return true;
      if(typeof mtPremiumAviso === 'function') mtPremiumAviso(rec, extra || '');
    }catch(e){}
    return false;
  }

  // CSS idempotente, só variáveis do tema (claro/escuro/AMOLED/sazonal)
  if(!document.getElementById('mt357d-css')){
    const st = document.createElement('style'); st.id = 'mt357d-css';
    st.textContent = `
.mt357d-card{border:1px solid var(--border);background:var(--surface);border-radius:16px;padding:14px;margin:12px 0}
.mt357d-card h3{margin:0 0 4px;font-size:16px}
.mt357d-card p{margin:0 0 8px;font-size:13px;line-height:1.55;color:var(--text-dim,var(--text))}
.mt357d-selo{display:inline-block;font-size:12px;font-weight:800;letter-spacing:.6px;text-transform:uppercase;color:var(--primary-2,var(--primary));border:1px solid var(--border);border-radius:99px;padding:2px 8px;margin-bottom:6px}
.mt357d-acoes{display:flex;gap:8px;flex-wrap:wrap;margin-top:10px}
.mt357d-acoes .btn{flex:1 1 140px;min-height:44px}
.mt357d-bloco{border:1px solid var(--border);border-radius:12px;padding:10px 12px;margin:8px 0;background:var(--surface-2,var(--surface))}
.mt357d-bloco b{display:block;font-size:13px;margin-bottom:2px}
.mt357d-bloco span,.mt357d-bloco p{font-size:12px;line-height:1.55;color:var(--text-dim,var(--text));margin:0}
.mt357d-ad{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:8px 0}
@media (max-width:380px){.mt357d-ad{grid-template-columns:1fr}}
.mt357d-ad div{border:1px dashed var(--border);border-radius:12px;padding:10px}
.mt357d-ad small{display:block;font-size:12px;font-weight:800;letter-spacing:.6px;text-transform:uppercase;color:var(--text-mute,var(--text-dim));margin-bottom:3px}
.mt357d-ad span{font-size:12px;line-height:1.5}
.mt357d-chips{display:flex;gap:8px;flex-wrap:wrap;margin:8px 0}
.mt357d-chips button{min-height:40px;padding:8px 12px;border-radius:99px;border:1px solid var(--border);background:var(--surface);color:var(--text);font-size:12px;font-weight:700;cursor:pointer}
.mt357d-chips button.on{border-color:var(--primary);color:var(--primary-2,var(--primary))}
.mt357d-check{display:flex;gap:8px;align-items:center;font-size:13px;padding:7px 0;min-height:40px}
.mt357d-bar{height:8px;border-radius:99px;background:var(--surface-2,var(--border));overflow:hidden;margin:4px 0 8px}
.mt357d-bar i{display:block;height:100%;background:var(--cheio,var(--primary));border-radius:99px}
.mt357d-linha{display:flex;justify-content:space-between;gap:10px;font-size:12px;padding:3px 0}
.mt357d-nota{font-size:12px;line-height:1.55;color:var(--text-mute,var(--text-dim))}`;
    document.head.appendChild(st);
  }

  function folha(titulo, html, kicker){
    const mi = document.getElementById('modal-inner'), mb = document.getElementById('modal-back');
    if(!mi || !mb) return;
    mi.innerHTML = '<div class="mt357d-folha"><span class="mt357d-selo">' +
      esc(kicker || 'Plano que se ajusta · Premium') + '</span><h3>' + esc(titulo) + '</h3>' +
      html + '<button type="button" class="btn btn-ghost btn-block" style="margin-top:14px" onclick="closeModal()">Fechar</button></div>';
    mb.classList.add('on');
  }
  const botoes = lista => '<div class="mt357d-acoes">' + (lista || []).map(b =>
    '<button type="button" class="btn ' + (b.primario ? 'btn-primary' : 'btn-ghost') +
    '" onclick="' + b.onclick + '">' + esc(b.rotulo) + '</button>').join('') + '</div>';
  const bloco = (titulo, texto) =>
    '<div class="mt357d-bloco"><b>' + esc(titulo) + '</b><span>' + esc(texto) + '</span></div>';

  function estado(){
    if(typeof state === 'undefined') return { decisoes:[] };
    state.rc357Premium = state.rc357Premium || { decisoes:[] };
    if(!Array.isArray(state.rc357Premium.decisoes)) state.rc357Premium.decisoes = [];
    return state.rc357Premium;
  }
  function salvar(){ try{ if(typeof saveData === 'function') saveData(); }catch(e){} }
  function mod(k){ return (typeof state !== 'undefined' && state.modules && state.modules[k]) || null; }
  function semanaId(){
    try{ if(typeof MT355 !== 'undefined') return MT355.janelaSemana(Date.now(), 0).id; }catch(e){}
    const d = new Date(); d.setHours(0, 0, 0, 0);
    const wd = d.getDay() === 0 ? 7 : d.getDay();
    d.setDate(d.getDate() - (wd - 1));
    return d.toISOString().slice(0, 10);
  }
  function treinoHoje(){
    try{ if(typeof _maTreinoHoje === 'function'){ const th = _maTreinoHoje(); if(th && th.w) return th; } }catch(e){}
    const lift = mod('lift'); if(!lift || !lift.plan) return null;
    const di = typeof getDayIdx === 'function' ? getDayIdx() : null;
    const w = (lift.plan.workouts || []).find(x => x.dayIdx === di);
    return w ? { mod:'lift', w } : null;
  }
  function nomesExercicios(){
    const nomes = {};
    try{ (EX_BANK || []).forEach(c => (c.items || []).forEach(it =>
      { nomes[MT357D.slug(it.name)] = it.name; })); }catch(e){}
    const lift = mod('lift');
    ((lift && lift.plan && lift.plan.workouts) || []).forEach(w =>
      (w.exercises || []).forEach(e => { nomes[e.id] = e.name; }));
    return nomes;
  }
  function falhas28(){
    const corte = Date.now() - 28 * DIA, out = {};
    ((typeof state !== 'undefined' && state.exFalhas) || [])
      .filter(f => f && +f.at >= corte)
      .forEach(f => { const m = f.motivo === 'sem-tempo' ? 'tempo' : (f.motivo || 'outro');
        out[m] = (out[m] || 0) + 1; });
    return out;
  }
  function dadosAjuste(){
    const lift = mod('lift');
    let fech = null;
    try{ if(typeof window.mt355Fechamento === 'function') fech = window.mt355Fechamento(); }catch(e){}
    const workouts = (lift && lift.plan && lift.plan.workouts) || [];
    const volumeGrupos = {}; let totalSeries = 0, totalEx = 0;
    const gruposSemana = [];
    workouts.forEach(w => (w.exercises || []).forEach(e => {
      const g = e.part || 'Outros';
      volumeGrupos[g] = volumeGrupos[g] || { series:0, exercicios:0 };
      volumeGrupos[g].series += +e.sets || 0;
      volumeGrupos[g].exercicios++;
      totalSeries += +e.sets || 0; totalEx++;
      if(!gruposSemana.includes(g)) gruposSemana.push(g);
    }));
    const setup = (lift && lift.setup) || {};
    const prioridades = [].concat(setup.enfaseInferiores ? ['Pernas', 'Glúteos'] : [],
      setup.prioridades || []);
    // corrida × pernas na semana
    const janIni = (() => { const d = new Date(); d.setHours(0,0,0,0);
      const wd = d.getDay() === 0 ? 7 : d.getDay(); d.setDate(d.getDate() - (wd - 1));
      return d.getTime(); })();
    const histLiftSemana = ((lift && lift.history) || []).filter(h => +h.at >= janIni);
    const pernas = histLiftSemana.filter(h =>
      (h.parts || []).some(p => p === 'Pernas' || p === 'Glúteos'));
    const rpePernas = pernas.map(h => +h.rpe).filter(v => v > 0);
    let diag = null, prontidaoNivel = null, semanasBaixas = 0;
    try{ if(typeof mt34DiagnosticoPlano === 'function') diag = mt34DiagnosticoPlano(); }catch(e){}
    try{ if(typeof mtProntidao === 'function') prontidaoNivel = mtProntidao().nivel; }catch(e){}
    try{
      if(typeof MT355 !== 'undefined' && lift){
        for(let d = -1; d >= -2; d--){
          const f = MT355.fecharModalidade({ tipo:'lift', workouts,
            history:lift.history || [], diasPlano:setup.days,
            janela:MT355.janelaSemana(Date.now(), d) });
          if(f && f.cumprimento != null && f.cumprimento < 0.5) semanasBaixas++; else break;
        }
      }
    }catch(e){}
    const diasPlano = +setup.days || workouts.length || 0;
    const hist28 = ((lift && lift.history) || []).filter(h => +h.at >= Date.now() - 28 * DIA);
    return {
      lift: fech ? fech.lift : null, run: fech ? fech.run : null,
      deload: fech ? !!fech.deload : false,
      falhas: falhas28(), semanasBaixas,
      aderencia4: diasPlano ? Math.min(1, hist28.length / (diasPlano * 4)) : null,
      tempoMin: estado().tempoMin || null, prontidaoNivel,
      volumeGrupos, totalSeriesSemana:totalSeries, totalExerciciosSemana:totalEx,
      gruposSemana, prioridades, ajusteAtual: setup.volumeAjuste || {},
      equilibrio: diag ? { razaoEmpurrarPuxar:diag.razaoEmpurrarPuxar,
        razaoQuadPost:diag.razaoQuadPost } : {},
      corridaPernas: { sessoesPernas:pernas.length,
        rpePernas: rpePernas.length ? rpePernas.reduce((s, v) => s + v, 0) / rpePernas.length : null,
        falhasPernas: ((typeof state !== 'undefined' && state.exFalhas) || [])
          .filter(f => +f.at >= Date.now() - 28 * DIA &&
            (f.part === 'Pernas' || f.part === 'Glúteos')).length },
      temMusculacao: !!lift,
      estagnados: MT357D.estagnacao(
        (typeof state !== 'undefined' && state.progress) || {}, nomesExercicios()).length
    };
  }
  function decisaoDaSemana(tipo){
    return estado().decisoes.find(d => d.semanaId === semanaId() && d.tipo === tipo);
  }
  function registrarDecisao(tipo, acao, snapshot){
    const st = estado();
    const item = { semanaId:semanaId(), tipo, acao, em:Date.now() };
    if(snapshot) item.snapshot = snapshot;
    st.decisoes = st.decisoes.concat([item]).slice(-30);
    salvar();
    return item;
  }
  function snapshotSetup(){
    const lift = mod('lift'), setup = (lift && lift.setup) || {};
    return { volumeAjuste: setup.volumeAjuste ? JSON.parse(JSON.stringify(setup.volumeAjuste)) : null,
      deloadAte: setup.deloadAte || null, retomadaAte: setup.retomadaAte || null };
  }
  function restaurarSetup(snap){
    const lift = mod('lift'); if(!lift || !snap) return;
    lift.setup = lift.setup || {};
    if(snap.volumeAjuste) lift.setup.volumeAjuste = snap.volumeAjuste;
    else delete lift.setup.volumeAjuste;
    if(snap.deloadAte) lift.setup.deloadAte = snap.deloadAte; else delete lift.setup.deloadAte;
    if(snap.retomadaAte) lift.setup.retomadaAte = snap.retomadaAte; else delete lift.setup.retomadaAte;
    try{ if(typeof regenLiftExercises === 'function') regenLiftExercises(); }catch(e){}
    salvar();
    try{ if(typeof renderSessions === 'function') renderSessions(); }catch(e){}
    try{ if(typeof renderHome === 'function') renderHome(); }catch(e){}
  }

  // ---------- hub ----------
  window.mt357dHub = function(){
    const prem = premium();
    const st = estado();
    const planoBAtivo = st.planoB && st.planoB.dia === new Date().setHours(0,0,0,0);
    folha('Plano que se ajusta',
      '<p class="mt357d-nota">Regras locais com os seus registros, sem IA paga. ' +
      'O Básico continua completo para treinar: prontidão, avisos de cansaço/tempo/dor, ' +
      'fechamento da semana, mapa e comunidade. O Premium junta os sinais e propõe a adaptação — ' +
      'nada muda sem o seu aceite, e tudo tem desfazer.</p>' +
      (planoBAtivo ? bloco('Plano B de hoje aplicado', st.planoB.titulo +
        ' · estimado ' + st.planoB.estimadoMin + ' min. O plano principal está intacto.') +
        botoes([{ rotulo:'Desfazer Plano B', onclick:'mt357dDesfazerPlanoB()' },
                { rotulo:'Abrir treino', primario:true, onclick:"closeModal();goTab('sessions')" }]) : '') +
      botoes([
        { rotulo:'Ajuste da semana', primario:true, onclick:'mt357dAjuste()' },
        { rotulo:'Plano B de hoje', onclick:'mt357dPlanoBTela()' }]) +
      botoes([
        { rotulo:'Diagnóstico', onclick:'mt357dDiagnostico()' },
        { rotulo:'Meta / prova', onclick:'mt357dMetaProva()' }]) +
      botoes([
        { rotulo:'Relatório mensal', onclick:'mt357dRelatorio()' },
        { rotulo: prem ? 'Comparar planos' : 'Conhecer o Premium', onclick:'openPlanos()' }]) +
      botoes([{ rotulo:'Fechamento da semana (grátis)', onclick:'mt353ResumoSemana()' }]),
      prem ? 'Plano que se ajusta · Premium' : 'Plano que se ajusta');
  };

  // ---------- ajuste semanal ----------
  window.mt357dAjuste = function(){
    if(!exigir('ajusteSemanal',
      'O fechamento e o resumo da semana continuam grátis no Básico — o Premium é a proposta combinada, com antes/depois e desfazer.')) return;
    const dados = dadosAjuste();
    const r = MT357D.ajusteSemanal(dados);
    const s = r.sinais;
    const sinaisTxt = [
      s.cumprimentoLift != null ? 'musculação ' + Math.round(s.cumprimentoLift * 100) + '%' : null,
      s.cumprimentoRun != null ? 'corrida ' + Math.round(s.cumprimentoRun * 100) + '%' : null,
      s.rpeLift != null ? 'RPE musculação ' + fmt(s.rpeLift) : null,
      s.rpeRun != null ? 'RPE corrida ' + fmt(s.rpeRun) : null,
      s.dor ? 'dor ' + s.dor + '×' : null,
      s.falhasTempo ? 'sem tempo ' + s.falhasTempo + '×' : null,
      s.falhasEquipamento ? 'sem equipamento ' + s.falhasEquipamento + '×' : null
    ].filter(Boolean).join(' · ');
    const tempoChips = [20, 30, 45, 60].map(m =>
      '<button type="button" class="' + (estado().tempoMin === m ? 'on' : '') +
      '" onclick="mt357dTempo(' + m + ')">' + m + ' min</button>').join('') +
      '<button type="button" class="' + (!estado().tempoMin ? 'on' : '') +
      '" onclick="mt357dTempo(0)">Sem limite</button>';
    let html = '<p class="mt357d-nota">Uma mudança principal por semana, juntando fechamento, ' +
      'aderência, RPE, falhas, dor, corrida + musculação, equipamentos e tempo.</p>' +
      (sinaisTxt ? bloco('Sinais desta semana', sinaisTxt) : '') +
      '<div class="mt357d-bloco"><b>Tempo real por treino (você declara)</b>' +
      '<div class="mt357d-chips">' + tempoChips + '</div></div>' +
      bloco('Leitura', r.texto);
    const p = r.proposta;
    if(p){
      const ja = decisaoDaSemana(p.tipo);
      html += '<div class="mt357d-bloco"><b>' + esc(p.titulo) + '</b><p>' + esc(p.motivo) + '</p>' +
        '<div class="mt357d-ad"><div><small>Antes</small><span>' + esc(p.antes) + '</span></div>' +
        '<div><small>Depois</small><span>' + esc(p.depois) + '</span></div></div></div>';
      if(ja && ja.acao === 'aceitou')
        html += bloco('Você já aceitou nesta semana', 'Dá para desfazer e voltar ao plano anterior.') +
          botoes([{ rotulo:'Desfazer ajuste', onclick:'mt357dDesfazerAjuste()' },
                  { rotulo:'Abrir treino', primario:true, onclick:"closeModal();goTab('sessions')" }]);
      else if(ja && ja.acao === 'recusou')
        html += bloco('Você recusou nesta semana', 'Não proponho de novo nesta semana. O plano segue como está.');
      else
        html += botoes([
          { rotulo:'Aceitar', primario:true, onclick:'mt357dAceitarAjuste()' },
          { rotulo:'Agora não', onclick:'mt357dRecusarAjuste()' }]);
      window.__mt357dProposta = p;
    } else {
      const ultima = estado().decisoes.slice().reverse()
        .find(d => d.acao === 'aceitou' && d.snapshot);
      if(ultima) html += botoes([{ rotulo:'Desfazer último ajuste', onclick:'mt357dDesfazerAjuste()' }]);
    }
    folha('Ajuste da semana', html);
  };
  window.mt357dTempo = function(m){
    estado().tempoMin = m > 0 ? m : null;
    salvar();
    window.mt357dAjuste();
  };
  window.mt357dAceitarAjuste = function(){
    if(!exigir('ajusteSemanal')) return;
    const p = window.__mt357dProposta; if(!p) return;
    const lift = mod('lift');
    const snap = snapshotSetup();
    try{
      if(p.acao.kind === 'deload' && lift){
        lift.setup = lift.setup || {};
        lift.setup.deloadAte = Date.now() + 7 * DIA;
        if(typeof regenLiftExercises === 'function') regenLiftExercises();
      } else if(p.acao.kind === 'volume' && lift){
        lift.setup = lift.setup || {};
        lift.setup.volumeAjuste = Object.assign({}, lift.setup.volumeAjuste || {});
        (p.acao.grupos || []).forEach(g => {
          const novo = Math.max(-2, Math.min(2,
            Math.round(+lift.setup.volumeAjuste[g] || 0) + p.acao.delta));
          if(novo) lift.setup.volumeAjuste[g] = novo;
          else delete lift.setup.volumeAjuste[g];
        });
        lift.setup.volumeDecisaoEm = Date.now();
        if(typeof regenLiftExercises === 'function') regenLiftExercises();
      }
    }catch(e){ console.log('ajuste 35.7:', e); }
    registrarDecisao(p.tipo, 'aceitou',
      (p.acao.kind === 'deload' || p.acao.kind === 'volume') ? snap : null);
    salvar();
    try{ if(typeof renderSessions === 'function') renderSessions(); }catch(e){}
    try{ if(typeof renderHome === 'function') renderHome(); }catch(e){}
    if(p.acao.kind === 'orientacao'){
      folha('Combinado', bloco(p.titulo, 'Depois: ' + p.depois +
        '. O plano de corrida recalibra pelos registros; esta decisão fica registrada para o relatório do mês.') +
        botoes([{ rotulo:'Abrir treino', primario:true, onclick:"closeModal();goTab('sessions')" }]));
      return;
    }
    if(p.acao.kind === 'plano-b'){ window.mt357dPlanoBTela(p.acao.cenario); return; }
    if(p.acao.kind === 'equilibrio'){
      folha('Troca de equilíbrio', bloco('Onde aceitar',
        'A troca concreta está no topo de Treinos, com aceitar/recusar. Nada foi mudado ainda.') +
        botoes([{ rotulo:'Abrir Treinos', primario:true, onclick:"closeModal();goTab('sessions')" }]));
      return;
    }
    folha('Ajuste aplicado', bloco(p.titulo, 'Depois: ' + p.depois +
      '. Se não fizer sentido no corpo, desfaça — o plano anterior volta.') +
      botoes([{ rotulo:'Desfazer', onclick:'mt357dDesfazerAjuste()' },
              { rotulo:'Abrir treino', primario:true, onclick:"closeModal();goTab('sessions')" }]));
  };
  window.mt357dRecusarAjuste = function(){
    const p = window.__mt357dProposta; if(!p) return;
    registrarDecisao(p.tipo, 'recusou');
    folha('Tudo bem', bloco('Nada foi alterado',
      'Não proponho este ajuste de novo nesta semana. O fechamento da semana continua grátis.') +
      botoes([{ rotulo:'Fechamento da semana', onclick:'mt353ResumoSemana()' }]));
  };
  window.mt357dDesfazerAjuste = function(){
    const st = estado();
    const item = st.decisoes.slice().reverse()
      .find(d => d.acao === 'aceitou' && d.snapshot);
    if(!item){ if(typeof toast === 'function') toast('Nada para desfazer.'); return; }
    restaurarSetup(item.snapshot);
    item.acao = 'desfez';
    salvar();
    folha('Ajuste desfeito', bloco('Plano anterior restaurado',
      'Volume e semana leve voltaram ao estado de antes do aceite. Histórico e registros não mudam.') +
      botoes([{ rotulo:'Abrir treino', primario:true, onclick:"closeModal();goTab('sessions')" }]));
  };

  // ---------- Plano B do dia ----------
  let cenarioAtual = 'academia-fechada', regiaoDorAtual = null, pendentePlanoB = null;
  function casaPadrao(){
    const lift = mod('lift'), setup = (lift && lift.setup) || {};
    const ce = setup.casaEquip || {};
    return { barra:!!ce.barra, banco:!!ce.banco, paralelas:!!ce.paralelas,
      halteres: setup.equip === 'halteres' || setup.equip === 'basico' ||
        (setup.equip === 'custom' && (setup.equipList || []).includes('halteres')) };
  }
  window.mt357dPlanoBTela = function(cenario){
    if(cenario && MT357D.CENARIOS[cenario]) cenarioAtual = cenario;
    const th = treinoHoje();
    const casa = casaPadrao();
    const chips = Object.entries(MT357D.CENARIOS).map(([k, rot]) =>
      '<button type="button" class="' + (k === cenarioAtual ? 'on' : '') +
      '" onclick="mt357dPlanoBCenario(\'' + k + '\')">' + esc(rot.split(' — ')[0]) + '</button>').join('');
    let html = '<p class="mt357d-nota">Adapta só o treino de hoje, com o equipamento que você ' +
      'realmente tem. O plano principal fica intacto e dá para desfazer. ' +
      'Os avisos grátis de cansaço, tempo e dor continuam no Básico.</p>' +
      '<div class="mt357d-chips">' + chips + '</div>';
    if(!th || th.mod !== 'lift' || !(th.w.exercises || []).length){
      html += bloco('Sem treino de musculação hoje',
        'O Plano B adapta o treino de musculação do dia. Hoje não há um no plano — nada foi inventado.') +
        botoes([{ rotulo:'Abrir Treinos', primario:true, onclick:"closeModal();goTab('sessions')" }]);
      folha('Plano B de hoje', html);
      return;
    }
    html += bloco('Treino de hoje', (th.w.name || 'Musculação') + ' · ' +
      (th.w.exercises || []).length + ' exercícios no plano principal.');
    if(cenarioAtual === 'academia-fechada' || cenarioAtual === 'viagem'){
      const item = (k, rot) => '<label class="mt357d-check"><input type="checkbox" ' +
        'class="mt357d-casa" data-k="' + k + '"' + (casa[k] ? ' checked' : '') + '> ' + rot + '</label>';
      html += '<div class="mt357d-bloco"><b>O que você realmente tem aí?</b>' +
        item('barra', 'Barra fixa') + item('banco', 'Banco, mesa ou cadeira firme') +
        item('paralelas', 'Paralelas') + item('halteres', 'Halteres') +
        '<span>Sem marcar, o Plano B não pressupõe o aparelho.</span></div>';
    }
    if(cenarioAtual === 'dor-leve'){
      const regioes = ['Ombro', 'Lombar', 'Joelho', 'Punho/Cotovelo', 'Tornozelo', 'Pescoço', 'Peito'];
      html += '<div class="mt357d-bloco"><b>Onde dói? (dor leve)</b><div class="mt357d-chips">' +
        regioes.map(r => '<button type="button" class="' + (r === regiaoDorAtual ? 'on' : '') +
          '" onclick="mt357dPlanoBDor(\'' + r + '\')">' + r + '</button>').join('') +
        '</div><span>Dor forte ou no peito segue orientação de segurança, sem Plano B — e isso é grátis, sempre.</span></div>';
    }
    html += botoes([{ rotulo:'Montar Plano B', primario:true, onclick:'mt357dPlanoBGerar()' },
                    { rotulo:'Agora não', onclick:'closeModal()' }]);
    folha('Plano B de hoje', html);
  };
  window.mt357dPlanoBCenario = function(k){ cenarioAtual = k; window.mt357dPlanoBTela(); };
  window.mt357dPlanoBDor = function(r){
    regiaoDorAtual = r;
    if(r === 'Peito'){
      // segurança nunca atrás de paywall
      folha('Pare e procure ajuda',
        bloco('Segurança', 'Dor no peito não é ajuste de treino. Pare a atividade e procure ' +
          'atendimento médico. Em emergência, ligue 192 (SAMU).'), 'Segurança');
      return;
    }
    window.mt357dPlanoBTela();
  };
  window.mt357dPlanoBGerar = function(){
    const th = treinoHoje(); if(!th || !th.w) return;
    const casa = casaPadrao();
    document.querySelectorAll('.mt357d-casa').forEach(i => { casa[i.dataset.k] = !!i.checked; });
    const lift = mod('lift');
    const r = MT357D.planoB({ cenario:cenarioAtual, exercicios:th.w.exercises || [],
      banco: typeof EX_BANK !== 'undefined' ? EX_BANK : [], casa,
      nivel: lift && lift.setup ? lift.setup.level : null,
      regiaoDor: regiaoDorAtual, intensidadeDor:'leve',
      papelDe: typeof exPapel === 'function' ? (e => exPapel(e, e.part)) : null });
    if(r.seguranca){
      folha('Pare e procure ajuda', r.avisos.map(a => bloco('Segurança', a)).join(''), 'Segurança');
      return;
    }
    pendentePlanoB = { resultado:r, treinoK:th.w.k };
    let html = bloco(r.titulo, 'Estimado ' + r.estimadoMin + ' min' +
      (r.esforcoMax ? ' · esforço até ' + r.esforcoMax + '/10' : '') + '. ' + r.nota);
    html += r.itens.map(i => '<div class="mt357d-bloco"><b>' +
      (i.trocou ? esc(i.deNome) + ' → ' + esc(i.paraNome) : esc(i.paraNome)) +
      ' · ' + i.sets + ' série(s)' + (i.reps ? ' × ' + esc(i.reps) : '') + '</b><span>' +
      esc(i.motivo) + '</span></div>').join('');
    if(r.omitir.length) html += bloco('Fica de fora hoje',
      r.omitir.map(x => x.nome + ' (' + x.motivo + ')').join(' · '));
    html += r.avisos.map(a => '<p class="mt357d-nota">' + esc(a) + '</p>').join('');
    html += botoes([
      { rotulo:'Aceitar Plano B de hoje', primario:true, onclick:'mt357dPlanoBAceitar()' },
      { rotulo:'Agora não', onclick:'closeModal()' }]);
    folha('Plano B de hoje', html);
  };
  window.mt357dPlanoBAceitar = function(){
    if(!exigir('planoB',
      'Os avisos grátis de cansaço, pouco tempo e dor continuam no Básico, no cartão de prontidão.')) return;
    if(!pendentePlanoB) return;
    const r = pendentePlanoB.resultado;
    const th = treinoHoje();
    const omitirIds = r.omitir.map(x => {
      const e = ((th && th.w && th.w.exercises) || []).find(y => y.name === x.nome);
      return e ? e.id : null;
    }).filter(Boolean);
    estado().planoB = { dia:new Date().setHours(0,0,0,0), cenario:r.cenario,
      titulo:r.titulo, itens:r.itens, omitirIds, esforcoMax:r.esforcoMax,
      estimadoMin:r.estimadoMin, em:Date.now() };
    registrarDecisao('plano-b-' + r.cenario, 'aceitou');
    salvar();
    try{ if(typeof renderSessions === 'function') renderSessions(); }catch(e){}
    folha('Plano B aplicado', bloco(r.titulo,
      'Vale só para hoje. O plano principal continua igual e o registro vai para os exercícios feitos.') +
      botoes([{ rotulo:'Desfazer Plano B', onclick:'mt357dDesfazerPlanoB()' },
              { rotulo:'Abrir treino', primario:true, onclick:"closeModal();goTab('sessions')" }]));
  };
  window.mt357dDesfazerPlanoB = function(){
    delete estado().planoB;
    salvar();
    try{ if(typeof renderSessions === 'function') renderSessions(); }catch(e){}
    folha('Plano B desfeito', bloco('Treino de hoje voltou ao plano principal',
      'Nenhum registro foi apagado.') +
      botoes([{ rotulo:'Abrir treino', primario:true, onclick:"closeModal();goTab('sessions')" }]));
  };
  function planoBHoje(){
    const p = estado().planoB;
    return p && p.dia === new Date().setHours(0,0,0,0) ? p : null;
  }
  // overlay de hoje: compõe com o ajuste do Básico (rc353), sem tocar no plano
  if(typeof window.renderExerciseCard === 'function'){
    const _rex = window.renderExerciseCard;
    window.renderExerciseCard = function(ex){
      const p = planoBHoje();
      if(p && ex){
        if((p.omitirIds || []).includes(ex.id)) return '';
        const item = (p.itens || []).find(i => i.deId === ex.id);
        if(item){
          const args = Array.prototype.slice.call(arguments);
          args[0] = Object.assign({}, ex, { id:item.paraId, name:item.paraNome,
            sub:item.paraSub, part:item.paraPart, equip:item.paraEquip, sets:item.sets });
          return _rex.apply(this, args);
        }
      }
      return _rex.apply(this, arguments);
    };
    try{ renderExerciseCard = window.renderExerciseCard; }catch(e){}
  }
  if(typeof window.seriesPlanejadas === 'function'){
    const _sp = window.seriesPlanejadas;
    window.seriesPlanejadas = function(exId){
      const p = planoBHoje();
      if(p){
        if((p.omitirIds || []).includes(exId)) return 0;
        const item = (p.itens || []).find(i => i.paraId === exId || i.deId === exId);
        if(item) return item.sets;
      }
      return _sp.apply(this, arguments);
    };
    try{ seriesPlanejadas = window.seriesPlanejadas; }catch(e){}
  }
  if(typeof window.smartProgressionHint === 'function'){
    const _hint = window.smartProgressionHint;
    window.smartProgressionHint = function(exId){
      const h = _hint.apply(this, arguments);
      const p = planoBHoje();
      if(p && p.esforcoMax && h && h.cls === 'card-ok')
        return { cls:'card-info', ajuste:true,
          txt:'Plano B de hoje: mantenha a carga e trabalhe até ' + p.esforcoMax +
            '/10. A dica de subir volta no próximo treino do plano principal.' };
      return h;
    };
    try{ smartProgressionHint = window.smartProgressionHint; }catch(e){}
  }

  // ---------- diagnóstico ----------
  window.mt357dDiagnostico = function(){
    if(!exigir('diagnosticoPremium',
      'O mapa muscular e o resumo da semana continuam grátis no Básico.')) return;
    const lift = mod('lift');
    let diag = null, delt = null, fech = null;
    try{ if(typeof mt34DiagnosticoPlano === 'function') diag = mt34DiagnosticoPlano(); }catch(e){}
    try{
      if(lift && lift.plan && typeof mt352DeltoideVolume === 'function')
        delt = mt352DeltoideVolume(lift.plan.workouts);
    }catch(e){}
    try{ if(typeof window.mt355Fechamento === 'function') fech = window.mt355Fechamento(); }catch(e){}
    const dados = dadosAjuste();
    const r = MT357D.diagnostico({
      volume: diag ? diag.volume : {}, deltoide:delt || {},
      empurrar: diag ? diag.empurrar : 0, puxar: diag ? diag.puxar : 0,
      razaoEmpurrarPuxar: diag ? diag.razaoEmpurrarPuxar : null,
      quadriceps: diag ? diag.quadriceps : 0, posteriores: diag ? diag.posteriores : 0,
      razaoQuadPost: diag ? diag.razaoQuadPost : null,
      zerados: diag ? diag.zerados : [],
      temMusculacao: !!lift,
      estagnados: MT357D.estagnacao(
        (typeof state !== 'undefined' && state.progress) || {}, nomesExercicios()),
      corrida: { kmFeito: fech && fech.run ? fech.run.kmFeito : 0,
        kmPlanejado: fech && fech.run ? fech.run.kmPlanejado : 0,
        sessoesPernas: dados.corridaPernas.sessoesPernas,
        rpePernas: dados.corridaPernas.rpePernas }
    });
    let html = '<p class="mt357d-nota">' + esc(r.texto) + '</p>';
    if(r.volume.length){
      const max = Math.max.apply(null, r.volume.map(v => v[1]).concat([1]));
      html += '<div class="mt357d-bloco"><b>Volume do plano (séries/semana, principal ×1 + secundário ×0,5)</b>' +
        r.volume.slice(0, 10).map(([k, v]) =>
          '<div class="mt357d-linha"><span>' + esc(MT357D.MUSCULO_NOME[k] || k) + '</span><b>' + fmt(v) + '</b></div>' +
          '<div class="mt357d-bar"><i style="width:' + Math.round(v / max * 100) + '%"></i></div>').join('') +
        '<span>Comparação entre os seus grupos — não há um número ideal único.</span></div>';
    }
    if(delt) html += bloco('Deltoide anterior / lateral / posterior',
      fmt(delt.anterior) + ' / ' + fmt(delt.lateral) + ' / ' + fmt(delt.posterior) + ' séries/semana.');
    html += r.achados.map(a => '<div class="mt357d-bloco"><b>' + esc(a.titulo) +
      '</b><p>' + esc(a.texto) + '</p><p><b>Próximo ajuste:</b> ' + esc(a.proximo) + '</p></div>').join('');
    if(r.proximoAjuste) html += botoes([
      { rotulo:'Ver ajuste da semana', primario:true, onclick:'mt357dAjuste()' }]);
    folha('Diagnóstico de equilíbrio e estagnação', html);
  };

  // ---------- modo meta/prova ----------
  window.mt357dMetaProva = function(){
    if(!exigir('metaProva',
      'Criar metas e provas e acompanhar o progresso continua grátis no Básico.')) return;
    let html = '<p class="mt357d-nota">Marcos, semana leve e reta final a partir dos seus ' +
      'registros. Projeção não é promessa de resultado.</p>';
    let algum = false;
    try{
      const metas = ((typeof state !== 'undefined' && state.metasDesempenho) || [])
        .filter(m => m && !m.concluidaEm);
      metas.forEach(m => {
        let atual = null;
        try{ if(typeof mdAtual === 'function') atual = mdAtual(m); }catch(e){}
        const inicio = m.ini ? m.ini.v : null;
        const semanasDesde = m.criadaEm
          ? Math.max(1, (Date.now() - m.criadaEm) / (7 * DIA)) : null;
        const ritmo = (atual != null && inicio != null && semanasDesde)
          ? Math.abs(atual - inicio) / semanasDesde : null;
        const r = MT357D.metaModo({ atual, alvo:m.alvo, inicio, prazo:m.prazo || null,
          ritmoSemanal:ritmo, unidade: m.tipo === 'forca' ? ' kg' : ' min' });
        algum = true;
        html += '<div class="mt357d-bloco"><b>' +
          esc(m.tipo === 'forca' ? (m.nome || 'Meta de força') : 'Meta de corrida') +
          (r.ok ? ' · ' + r.pct + '% do caminho' : '') + '</b>' +
          (r.ok
            ? '<p>Marcos: ' + r.marcos.map(x =>
                x.pct + '% (' + fmt(x.valor) + (x.atingido ? ', atingido' : '') + ')').join(' · ') +
              '</p><p>' + esc(r.leitura) + '</p>' +
              r.fases.map(f => '<p><b>' + esc(f.nome) + ':</b> ' + esc(f.texto) + '</p>').join('')
            : '<p>' + esc(r.texto) + '</p>') + '</div>';
      });
    }catch(e){}
    try{
      const S = typeof mtMetaPesoStatus === 'function' ? mtMetaPesoStatus() : null;
      if(S && S.m){
        algum = true;
        const r = MT357D.metaModo({ atual:S.atual, alvo:S.m.kg, inicio:S.m.iniKg,
          prazo:S.m.ate, unidade:' kg' });
        html += '<div class="mt357d-bloco"><b>Meta de peso' +
          (r.ok ? ' · ' + r.pct + '% do caminho' : '') + '</b>' +
          (r.ok ? '<p>' + esc(r.leitura) + '</p>' +
            r.fases.map(f => '<p><b>' + esc(f.nome) + ':</b> ' + esc(f.texto) + '</p>').join('')
            : '<p>' + esc(r.texto) + '</p>') + '</div>';
      }
    }catch(e){}
    try{
      const run = mod('run'), setup = (run && run.setup) || {};
      if(setup.raceDate){
        algum = true;
        const hist = ((run && run.history) || [])
          .filter(h => !h.activity || h.activity === 'corrida');
        const maior = hist.reduce((m, h) => Math.max(m, +h.distance || 0), 0);
        const recentes = hist.filter(h => +h.distance >= 3 && +h.duration > 0).slice(-5)
          .map(h => +h.duration / +h.distance).sort((a, b) => a - b);
        const ritmo = recentes.length ? recentes[Math.floor(recentes.length / 2)] : null;
        const r = MT357D.provaModo({
          data:new Date(setup.raceDate + 'T12:00:00').getTime(),
          km: parseFloat(String(setup.goal || '').replace(/[^0-9.]/g, '')) || 0,
          maiorLonga:maior, ritmoRecente:ritmo });
        html += '<div class="mt357d-bloco"><b>Prova em ' +
          esc(new Date(setup.raceDate + 'T12:00:00').toLocaleDateString('pt-BR')) +
          (r.ok && r.dias >= 0 ? ' · faltam ' + r.dias + ' dia(s)' : '') + '</b>' +
          '<p>' + esc(r.leitura) + '</p>' +
          (r.ritmo ? '<p>' + esc(r.ritmo) + '</p>' : '') +
          (r.fases || []).map(f => '<p><b>' + esc(f.nome) +
            (f.ate ? ' (até ' + esc(f.ate) + ')' : '') + ':</b> ' + esc(f.texto) + '</p>').join('') +
          '</div>';
      }
    }catch(e){}
    if(!algum) html += bloco('Nenhuma meta ou prova ativa',
      'Crie uma meta em Progresso ou cadastre a data da prova no plano de corrida — ' +
      'isso é grátis. Depois os marcos e a reta final aparecem aqui.');
    folha('Modo meta/prova', html);
  };

  // ---------- relatório mensal ----------
  function dadosRelatorio(){
    const lift = mod('lift'), run = mod('run');
    return MT357D.relatorioMensal({
      liftHist:(lift && lift.history) || [], runHist:(run && run.history) || [],
      progress:(typeof state !== 'undefined' && state.progress) || {},
      weights:(typeof state !== 'undefined' && state.weights) || [],
      falhas:(typeof state !== 'undefined' && state.exFalhas) || [],
      decisoes:estado().decisoes, nomes:nomesExercicios(),
      diasPlanoLift: lift && lift.setup ? +lift.setup.days : null
    });
  }
  window.mt357dRelatorio = function(){
    if(!exigir('relatorioMensal',
      'Seu histórico e seus gráficos continuam completos no app — só o relatório mensal compartilhável é Premium.')) return;
    const r = dadosRelatorio();
    const nome = (typeof state !== 'undefined' && state.user &&
      (state.user.name || state.user.displayName)) || '';
    const texto = MT357D.relatorioTexto(r, nome);
    window.__mt357dRelatorio = { r, texto };
    folha('Relatório mensal',
      '<div class="mt357d-bloco"><span style="white-space:pre-line">' + esc(texto) + '</span></div>' +
      botoes([
        { rotulo:'Compartilhar', primario:true, onclick:'mt357dRelatorioCompartilhar()' },
        { rotulo:'Baixar texto', onclick:'mt357dRelatorioBaixar()' }]) +
      botoes([
        { rotulo:'PDF do mês', onclick:'mt357dRelatorioPDF()' },
        { rotulo:'PDF completo existente', onclick:'arqRelatorio()' }]));
  };
  window.mt357dRelatorioCompartilhar = async function(){
    const texto = (window.__mt357dRelatorio || {}).texto || '';
    try{
      if(navigator.share){ await navigator.share({ title:'Relatório mensal MetaTreino', text:texto }); return; }
      throw new Error('sem share');
    }catch(e){
      try{ await navigator.clipboard.writeText(texto);
        if(typeof toast === 'function') toast('Relatório copiado.'); }
      catch(e2){ if(typeof toast === 'function') toast('Não deu para compartilhar aqui; use Baixar texto.'); }
    }
  };
  window.mt357dRelatorioBaixar = function(){
    const texto = (window.__mt357dRelatorio || {}).texto || '';
    const blob = new Blob([texto], { type:'text/plain;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'metatreino-relatorio-mensal.txt';
    document.body.appendChild(a); a.click();
    setTimeout(() => { try{ URL.revokeObjectURL(a.href); a.remove(); }catch(e){} }, 4000);
  };
  window.mt357dRelatorioPDF = async function(){
    if(!exigir('relatorioMensal')) return;
    const texto = (window.__mt357dRelatorio || {}).texto || '';
    try{
      if(typeof _carregaJsPDF !== 'function') throw new Error('sem gerador');
      const jsPDF = await _carregaJsPDF();
      const doc = new jsPDF({ unit:'mm', format:'a4', compress:true });
      const limpo = texto.replace(/[—–]/g, '-').replace(/[^\x00-\xFF]/g, '');
      doc.setFontSize(13);
      const linhas = doc.splitTextToSize(limpo, 182);
      let y = 16;
      linhas.forEach(l => {
        if(y > 282){ doc.addPage(); y = 16; }
        doc.text(l, 14, y); y += 6;
      });
      const blob = doc.output('blob');
      if(typeof _pdfMostrar === 'function') _pdfMostrar(blob, 'metatreino-relatorio-mensal.pdf');
      else {
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = 'metatreino-relatorio-mensal.pdf';
        document.body.appendChild(a); a.click();
        setTimeout(() => { try{ URL.revokeObjectURL(a.href); a.remove(); }catch(e){} }, 4000);
      }
    }catch(e){
      if(typeof toast === 'function')
        toast('Não foi possível gerar o PDF agora; o texto continua disponível para baixar/compartilhar.');
    }
  };

  // ---------- cartão de entrada (Treinos e Progresso) ----------
  function cartaoHtml(){
    const prem = premium();
    const p = planoBHoje();
    return '<span class="mt357d-selo">Plano que se ajusta' + (prem ? ' · Premium' : '') + '</span>' +
      '<h3>' + (p ? 'Plano B de hoje aplicado' : 'Ajuste da semana, Plano B e diagnóstico') + '</h3>' +
      '<p>' + (p ? esc(p.titulo) + ' · estimado ' + p.estimadoMin +
          ' min. Plano principal intacto, com desfazer.'
        : prem
          ? 'Uma mudança principal por semana, Plano B para o dia que sai do roteiro, diagnóstico, meta/prova e relatório mensal — sempre com aceite e desfazer.'
          : 'No Premium: ajuste semanal combinado, Plano B do dia, diagnóstico, modo meta/prova e relatório mensal. Prontidão, avisos e fechamento da semana continuam grátis.') +
      '</p><div class="mt357d-acoes">' +
      '<button type="button" class="btn btn-primary" onclick="mt357dHub()">Abrir</button>' +
      '<button type="button" class="btn btn-ghost" onclick="mt353ResumoSemana()">Fechamento da semana</button></div>';
  }
  function porCartao(){
    try{
      [['#scr-sessions .wrap', 'session-detail-slot'],
       ['#scr-perf .wrap', null]].forEach(([sel, antesDe]) => {
        const wrap = document.querySelector(sel); if(!wrap) return;
        let card = wrap.querySelector(':scope > .mt357d-card');
        if(!card){
          card = document.createElement('section');
          card.className = 'card mt357d-card';
          const ref = antesDe ? document.getElementById(antesDe) : null;
          if(ref && ref.parentNode === wrap) wrap.insertBefore(card, ref);
          else wrap.appendChild(card);
        }
        const html = cartaoHtml();
        if(card.innerHTML !== html) card.innerHTML = html;
      });
    }catch(e){ console.log('cartão 35.7 premium:', e); }
  }
  if(typeof mtGancho === 'function'){
    mtGancho('renderSessions', { depois(){ mtLogo(porCartao, 0); } });
    mtGancho('renderPerf', { depois(){ mtLogo(porCartao, 0); } });
    mtGancho('goTab', { depois(){ mtLogo(porCartao, 60); } });
  }

  // ---------- tabela de planos honesta (sobre a da 35.4, sem remover cupom) ----------
  if(typeof window.openPlanos === 'function'){
    const _planos = window.openPlanos;
    window.openPlanos = function(){
      const r = _planos.apply(this, arguments);
      try{
        const mi = document.getElementById('modal-inner'); if(!mi) return r;
        const intro = mi.querySelector('.mt354-planos-intro');
        if(intro) intro.textContent =
          'O Básico treina completo: plano, registro, vídeo do treino, prontidão, avisos de cansaço/tempo/dor, fechamento da semana, mapa e comunidade. ' +
          'O Premium é o plano que se ajusta: ajuste semanal com antes/depois, Plano B do dia, diagnóstico, modo meta/prova, relatório mensal, ficha assistida, evolução completa, previsão de metas, biblioteca, PDFs e personalização completa.';
        const tbody = mi.querySelector('.pl-tabela tbody');
        if(tbody){
          const L = (t, g, pr) => '<tr><td>' + esc(t) + '</td><td class="' +
            (g === true ? 'sim' : g === false ? 'nao' : '') + '">' +
            (g === true ? '✓' : g === false ? '—' : esc(g)) + '</td><td class="sim">' +
            (pr === true ? '✓' : esc(pr)) + '</td></tr>';
          tbody.innerHTML = MT357D.planosLinhas().map(l => L(l[0], l[1], l[2])).join('');
        }
      }catch(e){ console.log('planos 35.7:', e); }
      return r;
    };
    try{ openPlanos = window.openPlanos; }catch(e){}
  }

  Object.assign(window, { MT357D, mt357dDadosAjuste:dadosAjuste,
    mt357dPlanoBHoje:planoBHoje });
})();
