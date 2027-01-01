// =====================================================================
// RC 36 (parte C) — META ASSISTENTE em cartões guiados (sem chat).
// RC 36.6 (prints reais da 36.5): o assistente passa a morar DENTRO da central única
// (botão do sino), na área "Para você". As notificações ficam na outra área.
//  • Um "foco do dia" no topo cruza plano de hoje, pausa, recuperação geral e
//    muscular, check-in e próximo treino em um parágrafo só.
//  • Cartões coerentes entre si: com pausa ou recuperação baixa, "subir a carga" e
//    "exercício parado" não aparecem (no print, a mesma tela dizia "não suba carga"
//    e "3 exercícios prontos para subir a carga").
//  • Quatro decisões, cada uma com regra clara:
//      Aplicar   → faz a mudança (só quando existe mudança real a fazer);
//      Desfazer  → volta ao que era antes da mudança aplicada;
//      Agora não → oculta por um prazo dito na tela e volta sozinha depois, ou antes
//                  se a situação mudar (ex.: a pausa passa de curta para intermediária);
//      Recusar   → "não quero esta recomendação": não volta enquanto a situação for
//                  a mesma (no máximo 90 dias). Volta se a situação mudar de verdade.
//    Tudo que foi ocultado ou recusado fica listado, com a regra, e pode voltar.
//  • Nada muda no plano sem aceite; tudo local, sem API paga; uma voz só.
// Exposto: openAssistant (e maAsk/maAskText/vetorPergunta), mt36Assistente,
// mt36AssistCartoes, mt36ParaVoceHtml, mt36ParaVoceNovos, mt36ParaVoceVisto.
// =====================================================================
(function(){
  if(typeof window === 'undefined') return;
  const D = 86400000;
  const $id = id => document.getElementById(id);
  const esc = s => (typeof mtEsc === 'function' ? mtEsc(String(s == null ? '' : s)) : String(s == null ? '' : s));
  const js = s => String(s == null ? '' : s).replace(/\\/g, '\\\\').replace(/'/g, "\\'");
  const tira = h => String(h || '').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
  const dia0 = t => { const d = new Date(t == null ? Date.now() : t); d.setHours(0, 0, 0, 0); return d.getTime(); };
  const nomeMod = mk => mk === 'run' ? 'corrida' : 'musculação';
  const DSEM = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
  const dataCurta = t => { const d = new Date(t); return ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'][d.getDay()] + ', ' + String(d.getDate()).padStart(2, '0') + '/' + String(d.getMonth() + 1).padStart(2, '0'); };

  // ---------- regras de "Agora não" e "Recusar" por tipo ----------
  // dias: prazo do "Agora não"; volta: quando reaparece antes do prazo; muda: o que faz um "Recusar" perder efeito
  const REGRA = {
    proposta:  { horas:3, volta:'se o motivo continuar', muda:'quando houver uma proposta nova para outro dia' },
    rec:       { dias:1, volta:'antes, se a recuperação piorar', muda:'quando a recuperação mudar de nível' },
    pausa:     { dias:2, volta:'antes, se a pausa mudar de faixa (curta → intermediária → prolongada)', muda:'quando a pausa mudar de faixa ou começar outra pausa' },
    faltas:    { dias:3, volta:'antes, se outro treino planejado ficar sem registro', muda:'quando outro treino ficar para trás' },
    subir:     { dias:7, volta:'antes, se outros exercícios ficarem prontos para subir', muda:'quando a lista de exercícios prontos mudar' },
    paradas:   { dias:7, volta:'antes, se outro exercício parar de evoluir', muda:'quando a lista de exercícios parados mudar' },
    freq:      { dias:7, volta:'antes, se a frequência cair mais', muda:'em outra quinzena com frequência baixa' },
    equilibrio:{ dias:14, volta:'antes, se a diferença aumentar', muda:'quando a diferença entre peito e costas mudar de faixa' },
    evo:       { dias:14, volta:'antes, se outro exercício evoluir mais', muda:'quando outro exercício evoluir' },
    motor:     { dias:1, volta:'antes, se o sinal ficar mais forte', muda:'quando o sinal mudar' },
    checkin:   { dias:1, volta:'amanhã, se houver treino no plano', muda:'nunca mais pede (dá para fazer pelo cartão da recuperação)' },
    nivel:     { dias:7, volta:'', muda:'daqui a algumas semanas, se você continuar evoluindo' },
    comecar:   { dias:3, volta:'', muda:'nunca mais aparece' },
    volume:    { dias:3, volta:'antes, se outra modalidade ou grupo passar do habitual', muda:'quando o volume voltar ao habitual e subir de novo' }
  };

  function memoria(){
    state.assist = state.assist && typeof state.assist === 'object' ? state.assist : {};
    const A = state.assist;
    A.ocultos = A.ocultos || {}; A.recusados = A.recusados || {}; A.vistos = A.vistos || {};
    const agora = Date.now();
    Object.keys(A.ocultos).forEach(k => { const o = A.ocultos[k]; const ate = typeof o === 'object' ? +o.ate : +o; if(!(ate > agora)) delete A.ocultos[k]; });
    Object.keys(A.recusados).forEach(k => { if(!(A.recusados[k] && +A.recusados[k].em > agora - 90 * D)) delete A.recusados[k]; });
    return A;
  }
  function nome(){ try{ return ((state.user && state.user.profile && state.user.profile.nickname) || '').split(' ')[0]; }catch(e){ return ''; } }
  function saudacao(){ const h = new Date().getHours(); return h < 12 ? 'Bom dia' : h < 18 ? 'Boa tarde' : 'Boa noite'; }

  // ---------- leitura do dia (uma vez por montagem) ----------
  function contexto(){
    const C = { ativo: state.active === 'run' ? 'run' : 'lift', pausas:{}, hoje:{}, prox:{}, n:{} };
    try{ C.ferias = typeof vacationActive === 'function' && !!vacationActive(); }catch(e){}
    try{ C.REC = typeof window.mt36Recuperacao === 'function' ? window.mt36Recuperacao() : null; }catch(e){ C.REC = null; }
    const dHoje = getDayIdx(), h0 = dia0(), agenda = _awPlanoSemana();
    ['lift', 'run'].forEach(mk => {
      const mod = state.modules && state.modules[mk]; if(!mod || !mod.plan) return;
      try{ const p = window.mt36Pausa ? window.mt36Pausa(mk) : null; if(p && p.emPausa && !p.encerrada && ['curta', 'intermediaria', 'prolongada'].includes(p.faixa)) C.pausas[mk] = p; }catch(e){}
      C.n[mk] = (mod.history || []).filter(x => x && x.id !== 'ma').length;
      const ws = (mod.plan.workouts || []).slice().sort((a, b) => a.dayIdx - b.dayIdx);
      // A mesma sessão da Semana. Atividade livre e adicional não dão baixa no plano.
      const slot = agenda.find(i=>i.m === mk && i.w.dayIdx === dHoje && i.st !== 'desc');
      const prova = ws.find(x=>x.dayIdx === dHoje && x.motor && x.motor.tipo === 'prova' && (!mod.startAt || h0 >= mtDia0(mod.startAt)));
      const w = slot ? slot.w : prova;
      const registro = slot ? slot.feito : prova && entradaConcluidaSemana(prova,mk);
      C.hoje[mk] = { w, feito:!!registro, antecipado:!!registro && dia0(registro.at) < h0 };
      const n = ws.find(x => x.dayIdx > dHoje) || ws[0];
      if(n) C.prox[mk] = { w:n, dias: n.dayIdx > dHoje ? n.dayIdx - dHoje : 7 - dHoje + n.dayIdx };
    });
    return C;
  }
  // RC 36.11: "Treino A · Superior" — o mesmo nome do lembrete do celular
  const nomeW = (mk, w) => { if(!w) return ''; if(mk !== 'lift') return tira(w.name || 'treino de corrida').split(' — ')[0];
    const b = String(w.nomeBase || w.name || '').replace(/^Treino\s+[A-Z]\s*[—-]\s*/, '').split(' — ')[0].trim(); return 'Treino ' + w.k + (b ? ' · ' + b : ''); };
  const quandoDias = d => d === 1 ? 'amanhã' : 'em ' + d + ' dias';

  // ---------- foco do dia: um parágrafo que cruza tudo ----------
  function focoDoDia(C){
    const partes = [];
    const mk = C.ativo, H = C.hoje[mk] || {}, P = C.pausas[mk], R = C.REC;
    // RC 36.32: a outra modalidade do plano também conta (antes, "hoje é descanso" num dia com corrida marcada)
    const ok2 = mk === 'run' ? 'lift' : 'run', O = C.hoje[ok2] || {}, outro = O.w && !O.feito ? nomeW(ok2, O.w) + (C.pausas[ok2] ? ' (retomada)' : '') : '';
    if(C.ferias) return 'Você está de férias: nada de cobrança por aqui. Se quiser se mexer, faça algo leve; o plano volta quando as férias acabarem.';
    const rec = R && R.temDados && R.recomendacao;
    if(P && outro && !C.pausas[ok2]){
      partes.push('Hoje tem ' + outro + ' no plano. A pausa é na ' + nomeMod(mk) + '.');
    } else if(P && rec && rec.nivel === 'descanso'){
      partes.push('A retomada de ' + nomeMod(mk) + ' pode esperar.');
    } else if(P){
      const prox = C.prox[mk];
      // RC 36.43: corrida fala de duração e ritmo; carga é assunto da musculação. Os números são os da regra única.
      const RC = mk === 'run' && window.mt36RegraCorrida ? window.mt36RegraCorrida(P) : null;
      const carga = mk === 'run' ? (RC && !RC.planoNovo ? 'com cerca de ' + RC.pct[0] + '% do volume de antes, em ritmo de conversa' : 'em ritmo de conversa, sem tiros')
        : 'com ' + MT36.regraDaPausa(P, window.mt36RetomadaNaFicha && window.mt36RetomadaNaFicha()).frase;
      partes.push('Você está há ' + P.dias + ' dias sem ' + (mk === 'run' ? 'correr' : 'treinar musculação') + '. ' +
        (H.w && !H.feito ? 'Hoje tem ' + nomeW(mk, H.w) + ' no plano: volte ' + carga + '.'
          : prox ? 'No próximo treino (' + nomeW(mk, prox.w) + ', ' + quandoDias(prox.dias) + '), volte ' + carga + '.' : 'Ao voltar, ' + carga + '.'));
    } else if(H.feito){
      partes.push((H.antecipado ? 'Você já adiantou o treino de ' + nomeMod(mk) + ' de hoje.' : (mk === 'run' ? 'Corrida' : 'Musculação') + ' de hoje registrada.') + (outro ? ' Ainda há ' + outro + ' no plano de hoje.' : ''));
    } else if(H.w){
      partes.push('Hoje tem ' + nomeW(mk, H.w) + (outro ? ' e ' + outro : '') + ' no plano.');
    } else if(outro){
      partes.push('Hoje não tem ' + nomeMod(mk) + ', mas tem ' + outro + ' no plano.');
    } else {
      const prox = C.prox[mk];
      partes.push(O.feito ? (O.antecipado ? 'Você já adiantou o treino de hoje.' : 'Treino de hoje registrado.') : 'Hoje é dia de descanso no plano' + (prox ? '; o próximo é ' + nomeW(mk, prox.w) + ', ' + quandoDias(prox.dias) + '.' : '.'));
    }
    if(rec && rec.titulo && rec.nivel !== 'feito' && ((H.w && !H.feito) || outro) && (!P || outro || rec.nivel === 'descanso')) partes.push(rec.titulo.replace(/[.!]+$/, '') + '.');
    if(R && R.temDados){
      const baixos = (R.recomendacao && R.recomendacao.baixos || []).map(m => (typeof MT36R !== 'undefined' ? MT36R.NOME[m] : m).toLowerCase());
      if(R.soMusculos) partes.push('Músculos ' + R.ind.mus.rot.toLowerCase() + '; o app ainda não sabe como você dormiu.');
      else partes.push('Recuperação ' + R.nota + '/100 (' + R.faixa.rotulo.toLowerCase() + ')' + (baixos.length ? ', com ' + baixos.join(' e ') + ' ainda se recuperando' : '') + '.');
    }
    if(R && !R.checkinHoje && ((H.w && !H.feito) || outro)) partes.push('Um check-in rápido deixa essa leitura mais precisa.');
    return partes.join(' ');
  }

  // ---------- cartões ----------
  function cartoes(){
    const out = [];
    const C = contexto();
    const add = c => { if(!c || !c.base) return; c.id = c.base + '|' + (c.sig || ''); if(!out.some(x => x.id === c.id)) out.push(c); };
    const notas = [];   // o que foi deixado de fora por coerência (vira "por quê" do cartão principal)

    // 1) proposta de ajuste para hoje (motor de carga combinada): Aplicar / Recusar / Agora não (3 h) / Desfazer
    try{
      if(typeof ccPropostas === 'function') ccPropostas().forEach(p => {
        const est = typeof ccVisivel === 'function' ? ccVisivel(p) : 'proposta';
        if(est === 'proposta') add({ base:'prop:' + p.id, sig:'', regra:'proposta', prio:90, tipo:'proposta',
          titulo:'Ajuste sugerido para hoje', texto:(p.texto ? tira(p.texto) + ' ' : '') + (p.para ? 'Proposta: ' + tira(p.para) + '.' : ''),
          porque:(p.motivos || []).map(tira).concat(p.estimado ? ['parte dos dados é estimada'] : []),
          aplicar:{ rot:'Aplicar só hoje', fn:`mt36AssistDecide('${js(p.id)}','aplicar')` },
          recusar:`mt36AssistDecide('${js(p.id)}','ignorar')`, agora:`mt36AssistDecide('${js(p.id)}','adiar')` });
        else if(est === 'aplicado') add({ base:'feito:' + p.id, prio:40, tipo:'feito', fixo:true,
          titulo:'Ajuste aplicado hoje', texto:p.para ? 'Hoje: ' + tira(p.para) + '.' : 'O treino de hoje foi ajustado.',
          porque:['vale só para hoje; amanhã o plano volta ao normal'], desfazer:{ rot:'Desfazer ajuste', fn:`mt36AssistDecide('${js(p.id)}','desfazer')` } });
      });
    }catch(e){}

    // 2) pausa e retomada (mesma regra do Início e das notificações)
    try{
      Object.keys(C.pausas).forEach(mk => {
        const i = C.pausas[mk];
        const H = window.mt36PausaHome && mk === C.ativo ? window.mt36PausaHome() : null;
        const card = { base:'pausa:' + mk + ':' + i.inicioPausa, sig:i.faixa, regra:'pausa', prio:85, tipo:'retomada',
          titulo: H ? H.titulo : i.dias + ' dias sem ' + (mk === 'run' ? 'correr' : 'treinar'),
          texto: (H ? H.texto : 'Há um plano de retomada pronto para ' + nomeMod(mk) + '.') +
            (mk === C.ativo && C.REC && C.REC.temDados && !C.REC.soMusculos && C.REC.recomendacao && ['leve', 'descanso'].includes(C.REC.recomendacao.nivel) ? ' Hoje a recuperação está em ' + C.REC.nota + '/100: não precisa voltar hoje. Se continuar assim no próximo treino, faça a versão leve.' : ''),
          porque:['último treino há ' + i.dias + ' dias (o seu intervalo normal é de até ' + i.esperado + ')',
                  i.base + ' dias de treino nas 6 semanas antes da pausa'].concat(i.pct < 100 ? ['referência de carga: ' + i.pct + '%'] : []),
          acao:{ rot:'Ver plano de retomada', fn:`closeModal();mt36PlanoRetomada('${mk}')` } };
        // retomada com volume reduzido de verdade (1 série a menos por 7 dias), com desfazer
        if(mk === 'lift' && i.faixa !== 'curta' && typeof MT32T !== 'undefined'){
          const setup = (state.modules.lift || {}).setup || {};
          const leve = MT32T.modoLeve ? MT32T.modoLeve(setup, Date.now()) : null;
          if(leve && leve.tipo === 'retomada'){
            card.texto += ' A semana de retomada está aplicada até ' + dataCurta(leve.ate) + '.';
            card.desfazer = { rot:'Desfazer a semana de retomada', fn:'mt36AssistRetomada(0)' };
          } else if(i.menosSeries) card.aplicar = {   // RC 36.43: só quando a regra da pausa pede uma série a menos
             rot:'Aplicar semana de retomada', fn:'mt36AssistRetomada(1)', sub:'1 série a menos por exercício por 7 dias' };
        }
        add(card);
      });
    }catch(e){}

    // 3) recuperação do dia: só quando pede ajuste no treino de hoje (e não durante a pausa, que já orienta)
    try{
      const R = C.REC, rc = R && R.temDados && R.recomendacao;
      // RC 36.32: só quando ainda há treino para fazer hoje
      const pend = ['lift', 'run'].filter(m => C.hoje[m] && C.hoje[m].w && !C.hoje[m].feito && !C.pausas[m]), soRun = pend.length === 1 && pend[0] === 'run' && rc && rc.nivel !== 'descanso';
      if(rc && ['ajustar', 'leve', 'descanso'].includes(rc.nivel) && pend.length && !C.ferias) add({ base:'rec:' + dia0(), sig:rc.nivel, regra:'rec', prio:80, tipo:'atencao',
        titulo:soRun ? 'Vá mais leve na corrida de hoje' : rc.titulo, texto:(soRun ? 'Corra menos tempo e em ritmo de conversa. Se não der para falar frases inteiras, caminhe.' : rc.texto) + (R.soMusculos ? '' : ' Recuperação ' + R.nota + '/100.'),
        porque:R.fatores.filter(f => f.tipo === 'neg').map(f => f.t).concat((rc.baixos || []).map(m => (typeof MT36R !== 'undefined' ? MT36R.NOME[m] : m) + ': ' + R.musculos[m].rec + '% recuperado')),
        acao:{ rot:'Ver recuperação', fn:'mt36RecDetalhe()' },
        aplicar: typeof window.mt358AjustarHoje === 'function' ? { rot:'Ajustar o treino de hoje', fn:"closeModal();mt358AjustarHoje('home')" } : null });
    }catch(e){}

    // 4) treinos desta semana que ficaram para trás (sem cobrar). Durante a pausa, o cartão da pausa já cobre isso.
    try{
      ['lift', 'run'].forEach(mk => {
        const mod = state.modules[mk]; if(!mod || !mod.plan || typeof missedWorkoutsThisWeek !== 'function' || C.pausas[mk] || C.ferias || !(C.n.lift || C.n.run)) return;
        let f = missedWorkoutsThisWeek(mod);
        try{ const corte = typeof window.mt36CorteFaltas === 'function' ? +window.mt36CorteFaltas(mk) || 0 : 0; const ini = typeof MT36 !== 'undefined' ? MT36.inicioSemana(Date.now()) : dia0(); if(corte) f = f.filter(w => ini + (w.dayIdx - 1) * D >= corte); }catch(e){}
        if(!f.length) return;
        add({ base:'faltas:' + mk + ':' + (typeof MT36 !== 'undefined' ? MT36.inicioSemana(Date.now()) : dia0()), sig:f.map(w => w.k).join(''), regra:'faltas', prio:60, tipo:'faltas',
          titulo: (f.length === 1 ? 'Um treino de ' + nomeMod(mk) + ' ficou para trás' : f.length + ' treinos de ' + nomeMod(mk) + ' ficaram para trás'),
          texto:'Não precisa repor. Se tiver tempo, dá para encaixar um deles hoje; se não, siga o plano a partir daqui.',
          porque: f.map(w => (mk === 'lift' ? 'Treino ' + w.k : tira(w.name).split(' — ')[0]) + ' estava marcado para ' + DSEM[w.dayIdx % 7] + ' e não foi registrado'),
          acao:{ rot:'Registrar ou encaixar hoje', fn:`closeModal();switchModule&&state.active!=='${mk}'&&switchModule('${mk}');setTimeout(()=>listaPendentes(missedWorkoutsThisWeek(state.modules['${mk}'])),150)` } });
      });
    }catch(e){}

    // RC 36.32: subir de nível (musculação ou corrida). O app já tinha a pergunta, mas ela só aparecia no Início e podia passar despercebida
    try{
      if(typeof evoAtualizar === 'function') evoAtualizar();
      const o = typeof evoOfertaPendente === 'function' ? evoOfertaPendente() : null;
      if(o && !C.pausas[o.m]){ const nv = evoNomeNivel(o.m, o.o.para);
        add({ base:'nivel:' + o.m + ':' + o.o.para, sig:'', regra:'nivel', prio:58, tipo:'positivo', titulo:'Pronto para o nível ' + nv + (o.m === 'run' ? ' na corrida' : ' na musculação'),
          texto: o.m === 'run' ? 'O plano muda a partir da próxima semana. Se preferir ficar como está, nada muda.' : 'O plano ganha os exercícios do nível ' + nv + '; nas 2 primeiras semanas as séries continuam as de hoje. Se preferir ficar como está, nada muda.',
          porque:(o.o.motivos || []).map(tira), aplicar:{ rot:'Avançar de nível', fn:`mt36AssistNivel('${o.m}',1)` }, recusar:`mt36AssistNivel('${o.m}',0)` }); }
    }catch(e){}

    const travaCarga = !!C.pausas.lift || !!(C.REC && C.REC.temDados && !C.REC.soMusculos && C.REC.nota < 50) || !!(C.REC && C.REC.temDados && C.REC.recomendacao && ['leve', 'descanso'].includes(C.REC.recomendacao.nivel));

    // 5) sinais do motor de recuperação/progressão
    try{
      if(typeof mtMotor === 'function'){
        const M = mtMotor();
        (M.sinais || []).forEach(s => {
          if(s.id === 'evolucao_cargas'){
            if(travaCarga){ notas.push(tira(s.titulo).toLowerCase().replace(/\.$/, '') + ': fica para depois da volta' + (C.pausas.lift ? ' (só a partir da segunda sessão depois da pausa)' : ' (quando a recuperação melhorar)')); return; }
            add({ base:'subir', sig:tira(s.titulo), regra:'subir', prio:55, tipo:'positivo',
              titulo:tira(s.titulo), texto:tira(s.texto), porque:(s.motivos || []).map(tira),
              acao:{ rot:'Ver progressão das cargas', fn:'closeModal();openProgressaoCargas()' } });
          } else if(s.nivel === 'atencao' && !C.pausas[s.mod || 'lift']) add({ base:'motor:' + s.id + ':' + dia0(), sig:tira(s.titulo), regra:'motor', prio:s.hoje ? 75 : 50, tipo:'atencao',
            titulo:tira(s.titulo), texto:tira(s.texto),
            porque:(s.motivos || []).map(tira).concat(s.estimado ? ['parte dos dados é estimada'] : []),
            acao:{ rot:'Abrir treino de hoje', fn:"closeModal();goTab('sessions')" } });
        });
      }
    }catch(e){}

    // 6) cargas paradas (não durante a pausa: parar por pausa não é platô)
    try{
      if(typeof mtMaCargasParadas === 'function' && !C.pausas.lift){
        const P = mtMaCargasParadas().slice(0, 3);
        if(P.length) add({ base:'paradas', sig:P.map(p => p.id).join(','), regra:'paradas', prio:45, tipo:'paradas',
          titulo: P.length === 1 ? P[0].nome + ' parado há ' + P[0].n + ' treinos' : P.length + ' exercícios sem evoluir',
          texto:'A melhor série se repete há algumas sessões. Vale variar a faixa de repetições, a cadência ou trocar por uma variação.',
          porque: P.map(p => p.nome + ': ' + p.best + ' nas últimas ' + p.n + ' sessões'),
          acao:{ rot:'Ver progressão das cargas', fn:'closeModal();openProgressaoCargas()' } });
      }
    }catch(e){}

    // 7) frequência abaixo do plano nas últimas 2 semanas
    try{
      ['lift', 'run'].forEach(mk => {
        const mod = state.modules[mk]; if(!mod || !mod.plan || C.pausas[mk] || C.ferias || !(C.n.lift || C.n.run)) return;
        const ws = mod.plan.workouts || []; if(ws.length < 2) return;
        const iniPlano = (typeof planStartTs === 'function' ? planStartTs(mod) : 0) || mod.createdAt || 0;
        const ini = (typeof MT36 !== 'undefined' ? MT36.inicioSemana(Date.now()) : dia0()) - 14 * D;
        if(iniPlano > ini) return;
        const dias = new Set((mod.history || []).filter(h => h && +h.at >= ini && +h.at < ini + 14 * D && h.id !== 'ma').map(h => dia0(h.at))).size;
        const plan = ws.length * 2;
        if(dias / plan <= 0.5) add({ base:'freq:' + mk + ':' + ini, sig:String(dias), regra:'freq', prio:50, tipo:'freq',
          titulo:'Sua rotina de ' + nomeMod(mk) + ' está abaixo do plano',
          texto:'Nas últimas 2 semanas, você fez ' + dias + ' de ' + plan + ' treinos. Um plano com menos dias, que caiba na sua semana, costuma render mais do que um plano cheio pela metade.',
          porque:['semana passada e a anterior: ' + dias + (dias === 1 ? ' dia' : ' dias') + ' com treino', 'plano atual: ' + ws.length + ' dias por semana'],
          acao:{ rot:'Rever o plano', fn:"closeModal();goTab('plan')" } });
      });
    }catch(e){}

    // 8) equilíbrio entre grupos (só com volume suficiente)
    try{
      if(typeof mtEquilibrio === 'function' && state.modules.lift && !travaCarga){
        const E = mtEquilibrio() || []; const g = n => (E.find(x => x.grupo === n) || {}).porSemana || 0;
        const peito = g('Peito'), costas = g('Costas');
        if(peito >= 8 && costas > 0 && costas < peito * 0.6) add({ base:'equilibrio:costas', sig:String(Math.round(costas / peito * 10)), regra:'equilibrio', prio:35, tipo:'info',
          titulo:'Costas com menos volume que o peito',
          texto:'Você treina bem mais empurrar do que puxar. Acrescentar 2 a 4 séries de remada ou puxada por semana já aproxima os dois.',
          porque:['peito: ' + MTFmt.num(peito, 1) + ' séries por semana', 'costas: ' + MTFmt.num(costas, 1) + ' séries por semana (últimas 4 semanas)'],
          acao:{ rot:'Abrir a ficha', fn:"closeModal();goTab('plan')" } });
      }
    }catch(e){}

    // 9) evolução (reconhecimento)
    try{
      if(typeof mtEvolucaoExercicios === 'function'){
        const E = mtEvolucaoExercicios().filter(x => x.pct >= 5 && x.conf === 'boa').sort((a, b) => b.pct - a.pct);
        if(E.length) add({ base:'evo:' + E[0].id, sig:String(Math.floor(E[0].pct / 5)), regra:'evo', prio:25, tipo:'positivo',
          titulo:E[0].nome + ': +' + MTFmt.num(E[0].pct) + '% de força estimada',
          texto:'Em ' + E[0].dias + ' dias e ' + E[0].sessoes + ' sessões. A constância está aparecendo nos números.',
          porque:['força estimada pela melhor série (fórmula de Epley), comparando o começo com as últimas sessões'],
          acao:{ rot:'Ver sua evolução', fn:'closeModal();mtEvolucaoAbrir()' } });
      }
    }catch(e){}

    // 10) check-in: só em dia com treino no plano, sem check-in e com leitura de confiança baixa
    try{
      const temT = m => C.hoje[m] && C.hoje[m].w && !C.hoje[m].feito, H = temT(C.ativo) ? C.hoje[C.ativo] : temT('lift') ? C.hoje.lift : temT('run') ? C.hoje.run : {}, R = C.REC;
      if(R && !C.ferias && !R.checkinHoje && H.w && !H.feito && R.confianca === 'baixa' && typeof window.mt36CheckIn === 'function')
        add({ base:'checkin:' + dia0(), sig:'', regra:'checkin', prio:30, tipo:'info', titulo:'Check-in de 10 segundos',
          texto:'Sono, despertares, estresse e cansaço deixam a recuperação de hoje mais precisa. Tudo opcional.',
          porque:['hoje tem treino no plano', 'com poucos dados a avaliação fica conservadora; o check-in completa a confiabilidade'],
          acao:{ rot:'Fazer o check-in', fn:'mt36CheckIn()' } });
    }catch(e){}

    // 11) RC 36.11: volume acima do habitual (inteligência central): corrida/caminhada/ciclismo com aumento
    //     brusco e grupos musculares com séries demais na semana. Um cartão só, com os números.
    try{
      const I = window.mtIntel && window.mtIntel();
      if(I){
        const itens = [];
        ['corrida', 'caminhada', 'ciclismo'].forEach(m => { const c = I[m]; if(c && c.temDados && c.aumentoBrusco) itens.push(m + ': ' + c.aumentoBrusco.semana + ' ' + c.aumentoBrusco.unidade + ' nos últimos 7 dias, ' + c.aumentoBrusco.pct + '% acima da média das 3 semanas anteriores (' + c.aumentoBrusco.mediaAnterior + ' ' + c.aumentoBrusco.unidade + ')'); });
        if(I.musculacao.temDados) I.musculacao.alertasVolume.forEach(v => itens.push(v.grupo.toLowerCase() + ': ' + v.series7d + ' séries em 7 dias (' + v.motivo + ')'));
        if(itens.length) add({ base:'volume', sig: itens.map(x => x.split(':')[0]).join(','), regra:'volume', prio:55, tipo:'info',
          titulo:'Volume acima do habitual nesta semana',
          texto:'Aumentar de uma vez pesa mais na recuperação do que aumentar aos poucos. ' + (['corrida', 'caminhada', 'ciclismo'].map(m => I[m] && I[m].temDados && I[m].aumentoBrusco ? MT32A.alvoTxt(m, I[m].aumentoBrusco) : '').filter(Boolean).join(' ') || 'Na próxima semana, segure perto do que vinha fazendo.'),
          porque: itens.concat(['comparação com as suas próprias semanas anteriores, só com o que foi registrado']),
          acao: typeof window.mt3611ResumoSemana === 'function' ? { rot:'Ver resumo da semana', fn:'mt3611ResumoSemana()' } : null });
      }
    }catch(e){}

    // RC 36.32: a mesma semana puxada virava até 5 cartões. Fica um de volume, com os motivos dos outros
    const acha = b => out.find(x => x.base.startsWith(b)), tiraC = c => { const i = out.indexOf(c); if(i >= 0) out.splice(i, 1); };
    const vol = acha('volume'), pico = acha('motor:carga_pico'), cvol = acha('motor:corrida_volume');
    if(vol){ if(cvol) tiraC(cvol); if(pico){ vol.porque = vol.porque.concat(pico.porque.slice(1).map((x, i) => i ? x : 'carga (minutos × esforço): ' + x)); tiraC(pico); } } else if(pico && cvol){ pico.porque = pico.porque.concat(cvol.porque); tiraC(cvol); }
    const esf = acha('motor:esforco_seguido'), prop = acha('prop:'), rcd = acha('rec:'); if(esf && prop) tiraC(esf);
    // ajuste do dia e recuperação falavam do mesmo treino com conselhos diferentes: fica um conselho principal
    if(prop && rcd && rcd.sig === 'leve'){ prop.porque = prop.porque.concat(rcd.porque.slice(0, 3)); tiraC(rcd); }
    else if(prop && rcd && rcd.sig === 'descanso'){ rcd.prio = 95; prop.titulo = 'Se for treinar mesmo assim'; }
    // rotina abaixo do plano já resume os treinos que ficaram para trás
    ['lift', 'run'].forEach(m => { const f = acha('faltas:' + m); if(f && acha('freq:' + m)) tiraC(f); });
    // ninguém treinou ainda: um convite só, sem cobrança
    if(!C.n.lift && !C.n.run && !C.ferias){ const w = (C.hoje[C.ativo] || {}).w || (C.prox[C.ativo] || {}).w;
      if(w) add({ base:'comecar', sig:'', regra:'comecar', prio:60, tipo:'info', titulo:'Seu primeiro treino', texto:'Comece por ' + nomeW(C.ativo, w) + ', no dia que der. Use cargas confortáveis: o primeiro registro serve de referência para os próximos.', porque:['ainda não há treino registrado'], acao:{ rot:'Abrir Treinos', fn:"closeModal();goTab('sessions')" } }); }

    // coerência: o que ficou de fora entra como "por quê" no cartão principal
    if(notas.length){ const alvo = out.find(c => c.tipo === 'retomada') || out.find(c => c.base.startsWith('rec:')); if(alvo) alvo.porque = (alvo.porque || []).concat(notas); }

    const A = memoria();
    out.forEach(c => {
      const o = A.ocultos[c.id], r = A.recusados[c.base];
      c.oculto = !c.fixo && !!o; c.ocultoAte = o ? (typeof o === 'object' ? +o.ate : +o) : 0;
      c.recusado = !c.fixo && !!(r && r.sig === (c.sig || ''));
    });
    const lista = out.sort((a, b) => b.prio - a.prio);
    lista.contexto = C;
    return lista;
  }
  const visiveis = L => L.filter(c => !c.oculto && !c.recusado);

  // ---------- regra explicada (o que acontece em cada decisão) ----------
  function prazoTxt(c){
    const R = REGRA[c.regra] || REGRA.motor;
    if(R.horas) return 'por ' + R.horas + ' horas';
    const ate = dia0() + R.dias * D;
    return R.dias === 1 ? 'até amanhã' : 'até ' + dataCurta(ate);
  }
  function explica(c){
    const R = REGRA[c.regra] || REGRA.motor;
    return { agora:'Adiar oculta o aviso ' + prazoTxt(c) + ' e volta depois' + (R.volta && !R.horas ? ' (ou ' + R.volta + ')' : R.volta ? ' ' + R.volta : '') + '.',
      recusar:'Recusar: não mostro mais esta recomendação. Ela só volta ' + R.muda + '.' };
  }

  // ---------- HTML ----------
  function resumo(lista, C){
    const n = nome();
    let t = saudacao() + (n ? ', ' + n : '') + '. ';
    const temHist = ['lift', 'run'].some(mk => ((state.modules[mk] || {}).history || []).length);
    if(!temHist) return t + 'Assim que você registrar os primeiros treinos, eu começo a acompanhar a sua evolução, a recuperação e a frequência.';
    return t + focoDoDia(C);
  }
  function cartaoHtml(c, destaque){
    const E = explica(c);
    const bts = [];
    if(c.aplicar) bts.push(`<button type="button" class="btn btn-primary" onclick="${c.aplicar.fn}">${esc(c.aplicar.rot)}</button>`);
    if(c.desfazer) bts.push(`<button type="button" class="btn btn-ghost" onclick="${c.desfazer.fn}">${esc(c.desfazer.rot)}</button>`);
    if(c.acao) bts.push(`<button type="button" class="btn ${c.aplicar || c.desfazer ? 'btn-ghost' : 'btn-primary'}" onclick="${c.acao.fn}">${esc(c.acao.rot)}</button>`);
    // RC 36.7: com uma IA conectada, cada cartão pode virar pergunta ("por que isto apareceu?")
    const iaOk = typeof window.mt367IaPronta === 'function' && window.mt367IaPronta();
    const perguntar = iaOk ? `<button type="button" class="mt36-a-agora mt367-perguntar" onclick="mt367PerguntarCartao('${js(c.id)}')">Perguntar à IA</button>` : '';
    const dec = c.fixo ? (perguntar ? `<div class="mt36-a-dec">${perguntar}</div>` : '') : `<div class="mt36-a-dec">${perguntar}
        <button type="button" class="mt36-a-agora" title="${esc(E.agora)}" onclick="${c.agora || `mt36AssistOcultar('${js(c.id)}')`}">Adiar ${esc(prazoTxt(c))}</button>
        <button type="button" class="mt36-a-agora" title="${esc(E.recusar)}" onclick="${c.recusar ? c.recusar + `;mt36AssistRecusar('${js(c.id)}',1)` : `mt36AssistRecusar('${js(c.id)}')`}">Recusar</button>
        <details class="mt36-a-regra"><summary aria-label="O que cada opção faz">?</summary><p>${esc(E.agora)}</p><p>${esc(E.recusar)}</p>${c.aplicar ? `<p>${esc(c.aplicar.rot)}: faz a mudança${c.aplicar.sub ? ' (' + esc(c.aplicar.sub) + ')' : ''}. Depois dá para desfazer aqui mesmo.</p>` : ''}</details></div>`;
    return `<div class="mt36-a-card t-${c.tipo}${destaque ? ' destaque' : ''}" data-card="${esc(c.id)}">
      <div class="mt3619-cab"><span class="mt3619-ic" aria-hidden="true">${window.mt3619Ico ? window.mt3619Ico(c) : ''}</span><b class="mt36-a-tit">${esc(c.titulo)}</b></div>
      ${c.texto ? `<p>${esc(c.texto)}</p>` : ''}
      ${c.aplicar && c.aplicar.sub ? `<p class="mt36-a-sub">${esc(c.aplicar.rot)}: ${esc(c.aplicar.sub)}.</p>` : ''}
      ${c.porque && c.porque.length ? `<details><summary>Por quê</summary><ul>${c.porque.map(m => `<li>${esc(m)}</li>`).join('')}</ul></details>` : ''}
      ${bts.length ? `<div class="mt36-a-acoes">${bts.join('')}</div>` : ''}${dec}</div>`;
  }
  function guardadosHtml(lista){
    const A = memoria();
    const g = lista.filter(c => c.oculto || c.recusado);
    if(!g.length) return '';
    return `<details class="mt36-a-guard"><summary>Ocultos e recusados (${g.length})</summary>
      ${g.map(c => `<div class="mt36-a-g"><div><b>${esc(c.titulo)}</b><small>${c.recusado ? 'Recusada. Volta ' + esc((REGRA[c.regra] || REGRA.motor).muda) + '.' : 'Oculta até ' + esc(dataCurta(c.ocultoAte)) + (A.ocultos[c.id] && A.ocultos[c.id].volta ? '; volta antes ' + esc(A.ocultos[c.id].volta) : '') + '.'}</small></div>
        <button type="button" class="mt36-link" onclick="mt36AssistRestaurar('${js(c.id)}')">Mostrar de novo</button></div>`).join('')}</details>`;
  }
  // área "Para você" (a central chama; devolve HTML)
  let ultimoAviso = '';
  window.mt36ParaVoceHtml = function(foco){
    const lista = cartoes(), vis = visiveis(lista);
    const atalhos = [['Estou cansado', 'mt353FluxoCansaco'], ['Pouco tempo hoje', 'mt353FluxoTempo'], ['Senti dor', 'mt353FluxoDor'], ['Resumo da semana', 'mt353ResumoSemana']]
      .filter(([, f]) => typeof window[f] === 'function');
    if(typeof window.mt36CheckIn === 'function') atalhos.unshift(['Check-in de hoje', 'mt36CheckIn']);
    const aviso = ultimoAviso; ultimoAviso = '';
    return `<div class="mt36-assist">
      ${(() => { const r = resumo(lista, lista.contexto), i = r.indexOf('. '); return `<div class="mt3619-oi"><svg class="mt68-marca" viewBox="0 0 80 52" fill="none" aria-hidden="true"><path d="M5 43 25 10 40 34 55 10 75 43" stroke="currentColor" stroke-linejoin="round" stroke-linecap="round" stroke-width="6"/><path d="M21 43 28 32M59 43 52 32" stroke="currentColor" stroke-opacity=".46" stroke-linecap="round" stroke-width="5"/><path class="mt68-luz" fill="currentColor" d="M40 1Q41 10 49 11Q41 12 40 21Q39 12 31 11Q39 10 40 1"/></svg><div class="mt36-a-resumo"><b>${esc(r.slice(0, i))}</b> <span>${esc(r.slice(i + 2))}</span></div></div>`; })()}
      ${aviso ? `<div class="mt36-a-aviso" role="status">${aviso}</div>` : ''}
      ${vis.length ? vis.map(c => cartaoHtml(c, foco && c.id.indexOf(foco) === 0)).join('') : `<p class="mt36-a-vazio">Nada pedindo ajuste agora. Siga o plano.</p>`}
      ${atalhos.length ? `<div class="mt36-a-sec">Contar para o assistente</div><div class="mt36-a-chips">${atalhos.map(([r, f]) => `<button type="button" class="mt36-a-chip" onclick="${f}()">${window.mt3619Ico ? window.mt3619Ico({ regra:f }) : ''}<span>${esc(r)}</span></button>`).join('')}</div>` : ''}
      ${guardadosHtml(lista)}
      <p class="mt36-nota">Nada muda no seu plano sem o seu aceite. Sugestões baseadas nos seus registros, não em avaliação profissional.</p></div>`;
  };
  // quantas recomendações importantes ainda não foram vistas (para o número do sino)
  // cobertas: as que já têm aviso curto nas notificações não contam duas vezes
  window.mt36ParaVoceNovos = function(cobertas){
    try{
      const A = memoria(), cob = cobertas || [];
      return visiveis(cartoes()).filter(c => c.prio >= 60 && c.tipo !== 'feito' && !A.vistos[c.id] && !cob.some(k => c.id.indexOf(k) === 0)).length;
    }catch(e){ return 0; }
  };
  window.mt36ParaVoceVisto = function(){
    try{
      const A = memoria(), L = visiveis(cartoes()), ids = new Set(L.map(c => c.id));
      let mudou = false;
      L.forEach(c => { if(!A.vistos[c.id]){ A.vistos[c.id] = Date.now(); mudou = true; } });
      Object.keys(A.vistos).forEach(k => { if(!ids.has(k) && A.vistos[k] < Date.now() - 30 * D){ delete A.vistos[k]; mudou = true; } });
      return { mudou, ids:[...ids] };
    }catch(e){ return { mudou:false, ids:[] }; }
  };
  window.mt36AssistCartoes = function(){ return visiveis(cartoes()); };

  // ---------- decisões ----------
  function redesenha(){ if(typeof window.mt36Central === 'function') window.mt36Central('voce', null, true); }
  window.mt36AssistDecide = function(id, acao){
    try{ if(typeof ccDecide === 'function') ccDecide(id, acao); }catch(e){}
    if(acao === 'adiar') ultimoAviso = 'Proposta oculta por 3 horas. Depois volta, se o motivo continuar.';
    try{ if(typeof window.mt36NotifAtualizar === 'function') window.mt36NotifAtualizar(); }catch(e){}
    redesenha();
  };
  window.mt36AssistOcultar = function(id, dias){
    const L = cartoes(), c = L.find(x => x.id === id);
    const R = REGRA[c && c.regra] || REGRA.motor;
    const n = dias || R.dias || 1;
    const ate = dia0() + n * D;
    memoria().ocultos[id] = { ate, volta: R.volta || '' };
    try{ saveData(); }catch(e){}
    ultimoAviso = '<b>' + esc(c ? c.titulo : 'Recomendação') + '</b> oculta até ' + esc(dataCurta(ate)) + '. ' + (R.volta ? 'Volta ' + esc(R.volta) + '. ' : '') +
      `<button type="button" class="mt36-link" onclick="mt36AssistRestaurar('${js(id)}')">Desfazer</button>`;
    redesenha();
  };
  window.mt36AssistRecusar = function(id, jaDecidido){
    const L = cartoes(), c = L.find(x => x.id === id); if(!c) return redesenha();
    memoria().recusados[c.base] = { sig: c.sig || '', em: Date.now(), titulo: c.titulo };
    if(c.base.startsWith('pausa:lift') && typeof window.rc32RecusarLeve === 'function' && c.aplicar){ try{ const m = state.modules.lift; if(m && m.setup){ m.setup.retomadaRecusadaEm = Date.now(); } }catch(e){} }
    try{ saveData(); }catch(e){}
    const R = REGRA[c.regra] || REGRA.motor;
    ultimoAviso = '<b>' + esc(c.titulo) + '</b>: recusada. Não volta enquanto a situação for a mesma; volta ' + esc(R.muda) + '. ' +
      `<button type="button" class="mt36-link" onclick="mt36AssistRestaurar('${js(id)}')">Desfazer</button>`;
    if(!jaDecidido) try{ if(typeof window.mt36NotifAtualizar === 'function') window.mt36NotifAtualizar(); }catch(e){}
    redesenha();
  };
  window.mt36AssistRestaurar = function(id){
    const A = memoria(); delete A.ocultos[id];
    const base = String(id).split('|')[0]; delete A.recusados[base];
    // proposta recusada: tira a recusa do registro da carga combinada também
    try{ if(base.startsWith('prop:') && typeof _cc === 'function'){ const c = _cc(); const pid = base.slice(5); c.decisoes = (c.decisoes || []).filter(d => !(d.id === pid && (d.acao === 'ignorou' || d.acao === 'adiou'))); } }catch(e){}
    try{ saveData(); }catch(e){}
    ultimoAviso = 'Recomendação de volta na lista.';
    redesenha();
  };
  window.mt36AssistMostrarOcultos = function(){ const A = memoria(); A.ocultos = {}; A.recusados = {}; try{ saveData(); }catch(e){} redesenha(); };
  window.mt36AssistNivel = function(m, sim){
    try{ evoResponder(m, !!sim); ultimoAviso = sim ? 'Nível novo aplicado. Se ficar pesado, dá para voltar ao anterior ajustando o plano.' : 'Combinado: o plano continua como está.'; }catch(e){ console.log('assistente (nível):', e); }
    redesenha();
  };
  // semana de retomada (volume reduzido de verdade) — aplicar e desfazer sem sair da central
  window.mt36AssistRetomada = function(ligar){
    try{
      const mod = state.modules.lift; if(!mod || typeof MT32T === 'undefined') return;
      ligar ? window.mt3643LeveAplica('retomada') : window.mt3643LeveEncerra();   // RC 36.43: mesmos exercícios, só as séries mudam
      try{ saveData(); }catch(e){}
      ultimoAviso = ligar ? 'Semana de retomada aplicada: 1 série a menos por exercício por 7 dias. Dá para desfazer aqui ou em Treinos.'
        : 'Semana de retomada desfeita: as séries voltaram ao volume normal.';
    }catch(e){ console.log('assistente (retomada):', e); }
    redesenha();
  };

  // nomes antigos: tudo que abria o assistente abre a central na área "Para você"
  window.mt36Assistente = function(){ if(typeof window.mt36Central === 'function') window.mt36Central('voce'); };
  window.openAssistant = function(){ try{ if(typeof cadastroPronto === 'function' && !cadastroPronto()) return; }catch(e){} window.mt36Assistente(); };
  ['maAsk', 'maAskText', 'vetorPergunta'].forEach(f => { window[f] = function(){ window.openAssistant(); }; });
  try{ openAssistant = window.openAssistant; }catch(e){}

  // RC 36.6: o botão próprio do assistente sai do cabeçalho (a central tem um botão só: o sino)
  function entrada(){ try{ const b = $id('mt36-assist-bt'); if(b) b.remove(); if(typeof window.mt36Sino === 'function') window.mt36Sino(); }catch(e){} }
  window.mt36AssistEntrada = entrada;
  if(typeof mtGancho === 'function') try{ mtGancho('renderHome', { depois(){ mtLogo(entrada, 60); } }); }catch(e){}

  if(!$id('mt36-assist-css')){
    const s = document.createElement('style'); s.id = 'mt36-assist-css';
    s.textContent = `
.mt36-a-resumo{font-size:14px;line-height:1.55;color:var(--text);margin:2px 0 12px}
.mt36-a-aviso{font-size:13px;line-height:1.45;color:var(--text);background:color-mix(in srgb,var(--primary) 9%,var(--surface));border:1px solid color-mix(in srgb,var(--primary) 35%,var(--border));border-radius:12px;padding:10px 12px;margin-bottom:10px}
.mt36-a-aviso .mt36-link{padding:0;font-size:13px}
.mt36-a-card{border:1px solid var(--border);border-left:3px solid var(--border-strong,var(--border));border-radius:16px;padding:12px 14px;margin-bottom:10px;background:var(--surface);transition:box-shadow .3s}
.mt36-a-card.destaque{box-shadow:0 0 0 2px color-mix(in srgb,var(--primary) 55%,transparent)}
.mt36-a-card.t-proposta,.mt36-a-card.t-retomada{border-left-color:var(--primary)}
.mt36-a-card.t-atencao,.mt36-a-card.t-faltas,.mt36-a-card.t-freq{border-left-color:var(--warn,#e0a63a)}
.mt36-a-card.t-positivo{border-left-color:var(--ok,#3fb27f)}
.mt36-a-tit{display:block;font-size:14px;color:var(--text-strong);line-height:1.35}
.mt36-a-card p{margin:5px 0 0;font-size:13px;line-height:1.5;color:var(--text-dim)}
.mt36-a-card p.mt36-a-sub{font-size:12px;color:var(--text-mute)}
.mt36-a-card details{margin-top:6px;font-size:12px;color:var(--text-dim)}
.mt36-a-card summary{cursor:pointer;color:var(--text-mute);font-weight:600}
.mt36-a-card ul{margin:6px 0 0;padding-left:18px;line-height:1.5}
.mt36-a-acoes{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-top:10px}
.mt36-a-acoes .btn{flex:1 1 auto;min-width:0;padding:9px 12px;font-size:13px}
.mt36-a-dec{display:flex;align-items:center;gap:14px;margin-top:6px;flex-wrap:wrap}
.mt36-a-agora{background:none;border:0;color:var(--text-mute);font:inherit;font-size:12px;padding:6px 0;cursor:pointer}
.mt36-a-dec details.mt36-a-regra{margin:0 0 0 auto;font-size:12px}
.mt36-a-regra summary{list-style:none;width:22px;height:22px;border-radius:50%;border:1px solid var(--border);display:flex;align-items:center;justify-content:center;font-size:12px}
.mt36-a-regra summary::-webkit-details-marker{display:none}
.mt36-a-regra[open]{flex-basis:100%;margin-left:0}
.mt36-a-regra[open] summary{margin-left:auto}
.mt36-a-regra p{margin:6px 0 0!important;font-size:12px!important}
.mt36-a-vazio{font-size:13px;color:var(--text-dim);text-align:center;padding:10px 0}
.mt36-a-sec{font-size:12px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:var(--text-mute);margin:16px 0 8px}
.mt36-a-chips{display:flex;flex-wrap:wrap;gap:8px}
.mt36-a-chip{border:1px solid var(--border);background:var(--surface);color:var(--text);border-radius:999px;padding:8px 14px;font:inherit;font-size:13px;cursor:pointer}
.mt36-a-guard{margin-top:14px;font-size:13px;color:var(--text-dim)}
.mt36-a-guard summary{cursor:pointer;font-weight:600;color:var(--text-mute)}
.mt36-a-g{display:flex;gap:10px;align-items:center;justify-content:space-between;border-top:1px solid var(--border);padding:8px 0}
.mt36-a-g b{display:block;font-size:13px;color:var(--text)}.mt36-a-g small{display:block;font-size:12px;color:var(--text-mute);line-height:1.4}
.mt36-a-g .mt36-link{flex:0 0 auto}
`;
    document.head.appendChild(s);
  }
})();
