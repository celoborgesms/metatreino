// =====================================================================
// RC 36.7 (parte A) — IA COM A CHAVE DO ALUNO: cliente, resumo e consentimento
// RC 36.9: SEM SERVIDOR. As rotas (/ia/estado, /ia/conectar...) agora são
// atendidas dentro do aparelho por MTIALocal (9999999-rc369-a-ia-local.js), que
// guarda a chave cifrada no próprio aparelho e fala direto com o provedor.
// A chave nunca entra no estado do app (que sincroniza com o Firestore).
//
//  • MTIA.api(...)         chamada às rotas locais (login, erros em português)
//  • MTIA.estado           provedor, modelo, permissões, limites e consumo (sem a chave)
//  • mtIaContexto(cartao)  o RESUMO que o MetaTreino prepara (a IA explica, não recalcula):
//                          só os assuntos autorizados, sem e-mail, nome ou comunidade.
//  • consentimento         antes do primeiro envio e sempre que um assunto novo é
//                          autorizado, o aluno vê o que vai sair e autoriza.
// =====================================================================
(function(){
  if(typeof window === 'undefined') return;
  const DIA = 864e5;
  const ASSUNTOS = [
    ['musculacao', 'Musculação', 'Treinos, ficha, evolução de carga por exercício e séries por grupo (até 8 semanas)'],
    ['corrida', 'Corrida, caminhada e ciclismo', 'Atividades, distâncias, tempos, ritmos e velocidades, cada modalidade separada (até 8 semanas)'],
    ['recuperacao', 'Recuperação e sono', 'Nota e confiabilidade da recuperação, músculos em recuperação, sono e check-ins (até 4 semanas)'],
    ['planejamento', 'Planejamento e evolução', 'Plano da semana, frequência, objetivo, resumo da semana e o que a IA já sugeriu']
  ];
  const PROVEDORES_LOCAIS = [
    { id:'gemini', nome:'Gemini', empresa:'Google', nivelGratuito:true, tutorial:{ url:'https://aistudio.google.com/app/apikey', passos:[
      'Entre no Google AI Studio com a sua conta Google.', 'Toque em "Criar chave de API" (Create API key).', 'Escolha um projeto, novo ou existente.',
      'Copie a chave e cole aqui. O nível gratuito costuma bastar para conversar sobre os treinos.'] } },
    { id:'openai', nome:'OpenAI', empresa:'OpenAI (GPT)', nivelGratuito:false, tutorial:{ url:'https://platform.openai.com/api-keys', passos:[
      'Entre em platform.openai.com com a sua conta (não é a mesma coisa que a assinatura do ChatGPT).', 'Em Billing, adicione crédito: a API da OpenAI é paga por uso.',
      'Abra API keys e toque em "Create new secret key".', 'Copie a chave (começa com "sk-") e cole aqui. Ela só aparece uma vez lá.'] } },
    { id:'anthropic', nome:'Claude', empresa:'Anthropic', nivelGratuito:false, tutorial:{ url:'https://console.anthropic.com/settings/keys', passos:[
      'Entre em console.anthropic.com (não é a mesma coisa que a assinatura Claude Pro).', 'Em Billing, adicione crédito: a API é paga por uso.',
      'Abra API Keys e toque em "Create Key".', 'Copie a chave (começa com "sk-ant-") e cole aqui.'] } },
    { id:'deepseek', nome:'DeepSeek', empresa:'DeepSeek', nivelGratuito:false, tutorial:{ url:'https://platform.deepseek.com/api_keys', passos:[
      'Entre em platform.deepseek.com e crie a sua conta.', 'Em Top up, adicione crédito: a API é paga por uso.',
      'Abra API keys e toque em "Create new API key".', 'Copie a chave (começa com "sk-") e cole aqui.'] } }
  ];
  const MENSAGENS = {
    sem_servidor: 'Este navegador não deixa guardar a chave com segurança (modo anônimo ou navegador antigo). Use o Chrome atualizado, fora do modo anônimo.',
    offline: 'Sem internet agora. O Meta Assistente local continua funcionando normalmente.',
    sem_conexao: 'Não foi possível falar com a IA. Confira a internet e tente de novo.',
    sem_login: 'Entre na sua conta para usar a IA.',
    tempo: 'A IA demorou demais para responder. Tente de novo.'
  };

  function uid(){ try{ const u = firebase.auth().currentUser; return u ? u.uid : ''; }catch(e){ return ''; } }
  // RC 36.9: não existe mais servidor. "servidor()" só diz se este aparelho consegue guardar a chave com segurança.
  function servidor(){ try{ return window.MTIALocal && window.MTIALocal.disponivel() ? 'aparelho' : ''; }catch(e){ return ''; } }
  function erroApp(codigo, mensagem, status){ const e = new Error(mensagem || MENSAGENS[codigo] || codigo); e.codigo = codigo; e.status = status || 0; return e; }

  async function api(metodo, caminho, corpo){
    if(!servidor()) throw erroApp('sem_servidor');
    const u = uid();
    if(!u) throw erroApp('sem_login');
    try{ return await window.MTIALocal.tratar(metodo, caminho, corpo, u); }
    catch(e){ throw erroApp((e && e.codigo) || 'sem_conexao', (e && e.codigo && e.message) || MENSAGENS.sem_conexao, (e && e.status) || 0); }
  }

  // ---------- estado (memória) + "pronto" sem segredo no aparelho ----------
  const MTIA = { estado: null, carregando: false, erro: null, provedores: PROVEDORES_LOCAIS, ASSUNTOS, api, servidor };
  const chavePronto = () => 'mt_ia_pronto:' + uid();
  function guardaPronto(e){
    try{
      if(e && e.conectado) localStorage.setItem(chavePronto(), JSON.stringify({ provedor: e.provedor, modelo: e.modelo, em: Date.now() }));
      else localStorage.removeItem(chavePronto());
    }catch(x){}
  }
  function prontoLocal(){ try{ return JSON.parse(localStorage.getItem(chavePronto()) || 'null'); }catch(e){ return null; } }
  MTIA.aplicarEstado = function(e){
    // o servidor nunca manda a chave; por garantia, nada que pareça chave entra no estado do app
    const limpo = Object.assign({}, e); delete limpo.caixa; delete limpo.chave;
    MTIA.estado = limpo; MTIA.erro = null; guardaPronto(limpo);
    try{ if(typeof window.mt36Sino === 'function') window.mt36Sino(); }catch(x){}
    return limpo;
  };
  MTIA.carregar = async function(){
    if(!servidor() || !uid()) return null;
    MTIA.carregando = true;
    try{ const r = await api('GET', '/ia/estado', undefined, 20000); return MTIA.aplicarEstado(r); }
    catch(e){
      MTIA.erro = e;
      // login recusado ou conta sem chave no servidor: a aba some; sem internet: fica como estava
      if(e.codigo === 'sem_chave' || e.status === 401) guardaPronto(null);
      return null;
    }finally{ MTIA.carregando = false; }
  };
  MTIA.provedor = id => (MTIA.provedores.find(p => p.id === id) || PROVEDORES_LOCAIS.find(p => p.id === id) || null);
  MTIA.carregarCatalogo = async function(){};   // catálogo e tutoriais vêm do próprio app
  window.MTIA = MTIA;
  // a aba Conversar só existe com uma conexão válida e ativa
  window.mt367IaPronta = function(){
    if(!servidor() || !uid()) return false;
    if(MTIA.estado) return !!MTIA.estado.conectado;
    return !!prontoLocal();
  };

  // ---------- resumo que o MetaTreino prepara para a IA ----------
  const dia0 = t => { const d = new Date(t); d.setHours(0, 0, 0, 0); return d.getTime(); };
  const dataISO = t => { const d = new Date(t); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  const DSEM = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
  const num = (v, c) => (typeof MTFmt !== 'undefined' ? MTFmt.num(v, c) : String(Math.round(v)));
  const dur = m => (typeof MTFmt !== 'undefined' ? MTFmt.dur(m) : Math.round(m) + ' min');
  function hist(mk){ try{ return ((state.modules[mk] || {}).history || []).filter(h => h && h.id !== 'ma' && +h.at > 0); }catch(e){ return []; } }
  // RC 36.9: a ficha atual com os nomes exatos (a IA precisa deles para sugerir trocas que o app consiga aplicar)
  function fichaAtual(){
    try{ const pl = state.modules.lift && state.modules.lift.plan; if(pl && Array.isArray(pl.workouts) && pl.workouts.length) return pl.workouts.slice(0, 7).map((w, i) => ({ treino: w.k || String(i + 1), exercicios: (w.exercises || []).slice(0, 14).map(e => e.name + ' ' + e.sets + 'x' + e.reps) })); }catch(e){}
    return null;
  }
  const retornoTxt = (r, ex) => ({ diasSemTreinar: r.dias, ultimoTreino: dataISO(r.ultimo), treinosPorSemanaAntesDaPausa: num(r.porSemana, 1), comoVoltar: r.regra.retoma ? r.regra.frase : r.info.faixa === 'sem-base' ? 'ainda não havia rotina: começar leve' : 'mesmas cargas de antes, sem subir no primeiro treino', semanasDeVolta: r.regra.semanas || 0, exerciciosQueJaFazia: ex && ex.length ? ex : undefined });
  function musculacao(){
    const H = hist('lift'), desde = Date.now() - 28 * DIA;
    const rec = H.filter(h => +h.at >= desde);
    if(!H.length){ const f = fichaAtual(); return f ? { semRegistros: true, fichaAtual: f } : { semRegistros: true }; }
    const porEx = {};
    rec.forEach(h => (h.exercisesDone || []).forEach(x => {
      if(!x || !x.name) return;
      const o = porEx[x.name] = porEx[x.name] || { nome: x.name, grupo: x.part || '', sessoes: 0, melhores: [] };
      o.sessoes++; if(x.best) o.melhores.push(String(x.best));
    }));
    const exercicios = Object.values(porEx).sort((a, b) => b.sessoes - a.sessoes).slice(0, 12)
      .map(o => ({ nome: o.nome, grupo: o.grupo, sessoes: o.sessoes, primeiraMelhorSerie: o.melhores[0] || '', ultimaMelhorSerie: o.melhores[o.melhores.length - 1] || '' }));
    const ult = H.slice().sort((a, b) => b.at - a.at)[0];
    const out = {
      ultimas4Semanas: { sessoes: rec.length, tempoTotal: dur(rec.reduce((s, h) => s + (+h.duration || 0), 0)), esforcoMedio: rec.filter(h => h.rpe).length ? num(rec.reduce((s, h) => s + (+h.rpe || 0), 0) / rec.filter(h => h.rpe).length, 1) + '/10' : 'sem registro' },
      ultimaSessao: ult ? { data: dataISO(ult.at), treino: ult.name || ult.id, duracao: dur(+ult.duration || 0), exercicios: (ult.exercisesDone || []).slice(0, 10).map(x => x.name + (x.best ? ' (' + x.best + ')' : '')) } : null,
      exercicios
    };
    const f = fichaAtual(); if(f) out.fichaAtual = f;
    try{ const p = window.mt36Pausa && window.mt36Pausa('lift'); if(p && p.emPausa) out.pausa = { dias: p.dias, faixa: p.faixa, cargaDeReferencia: (p.pct || 100) + '%', seriesAMenosNaPrimeiraSemana: p.menosSeries ? 1 : 0 }; }catch(e){}
    try{ const r = window.MTPlan && MTPlan.retorno && MTPlan.retorno('lift'); if(r) out.retorno = retornoTxt(r, Object.values(MTPlan.conhecidos()).sort((a, b) => b.vezes - a.vezes).slice(0, 14).map(k => k.item.name)); }catch(e){}
    try{ const M = typeof mtMotor === 'function' ? mtMotor() : null; const s = M && (M.sinais || []).find(x => x.id === 'evolucao_cargas'); if(s) out.sinalCargas = String(s.titulo || '').replace(/<[^>]+>/g, ''); }catch(e){}
    // RC 36.11: análise da inteligência central (evolução, estagnação, volume por grupo, descansos, parecidos)
    try{ const I = window.mtIntel && window.mtIntel(); if(I && I.musculacao && I.musculacao.temDados){ const a = Object.assign({}, I.musculacao); delete a.temDados; delete a.ultimaSessao; out.analise = a; } }catch(e){}
    return out;
  }
  // RC 36.11: corrida, caminhada e ciclismo SEPARADOS, cada um com o seu critério (ritmo × velocidade)
  function corrida(){
    const I = window.mtIntel && window.mtIntel();
    if(I){
      const setup = (state.modules.run || {}).setup || {}, plan = (state.modules.run || {}).plan;
      const sem = o => { if(!o || !o.temDados) return o; const c = Object.assign({}, o); delete c.temDados; return c; };
      return {
        corrida: sem(I.corrida), caminhada: sem(I.caminhada), ciclismo: sem(I.ciclismo),
        retorno: (() => { try{ const r = window.MTPlan && MTPlan.retorno && MTPlan.retorno('run'); return r ? { diasSemCorrer: r.dias, ultimaCorrida: dataISO(r.ultimo), corridasPorSemanaAntesDaPausa: num(r.porSemana, 1), regra:'o plano de corrida do app já recomeça leve e com menos volume' } : undefined; }catch(e){ return undefined; } })(),
        metasSemanais: I.metasSemanais,
        planoDeCorrida: plan ? { objetivo: setup.goal || '', nivel: setup.level || '', diasPorSemana: setup.days || (plan.workouts || []).length,
          dias: (plan.workouts || []).map(w => DSEM[w.dayIdx % 7] + ': ' + String(w.name || '') + (w.duration ? ' (' + w.duration + ' min)' : '')), provaEm: setup.raceDate || '' } : 'sem plano de corrida (você pode propor um do zero)',
        caminhadaECiclismo: 'só registros, sem plano nem meta'
      };
    }
    return corridaAntiga();
  }
  function corridaAntiga(){
    const H = hist('run'), desde = Date.now() - 28 * DIA;
    const rec = H.filter(h => +h.at >= desde).sort((a, b) => b.at - a.at);
    if(!H.length){ const f = fichaAtual(); return f ? { semRegistros: true, fichaAtual: f } : { semRegistros: true }; }
    const km = rec.reduce((s, h) => s + (+h.distance || 0), 0);
    const setup = (state.modules.run || {}).setup || {};
    return {
      ultimas4Semanas: { atividades: rec.length, distancia: num(km, 1) + ' km', tempoTotal: dur(rec.reduce((s, h) => s + (+h.duration || 0), 0)) },
      recentes: rec.slice(0, 6).map(h => ({ data: dataISO(h.at), tipo: h.activity || 'corrida', treino: h.name || '', distancia: h.distance ? num(h.distance, 2) + ' km' : '', tempo: dur(+h.duration || 0), ritmo: h.pace || '', esforco: h.rpe ? h.rpe + '/10' : '' })),
      objetivo: setup.goal || '', provaEm: setup.raceDate || ''
    };
  }
  function recuperacao(){
    const out = {};
    try{
      const R = window.mt36Recuperacao && window.mt36Recuperacao();
      if(R && R.temDados){
        out.nota = R.soMusculos ? 'sem nota geral: só há treinos, sem sono nem disposição informados' : R.nota + '/100'; if(R.ind) out.indicadores = { musculos: R.ind.mus.rot, sono: R.ind.sono.rot + (R.ind.sono.origem === 'anteriores' ? ' (pelas noites anteriores)' : ''), disposicao: R.ind.disp.rot };
        try{ const En = window.mt32Energia && window.mt32Energia(); if(En && En.fase === 'dia') out.energiaPrevistaAgora = En.faixa.rotulo.toLowerCase() + (En.corrigida ? ' (corrigida pelo aluno)' : ' (previsão pelo horário, não medida)'); }catch(e){} out.faixa = R.faixa && R.faixa.rotulo; out.confianca = R.confianca;
        if(R.cobertura){ out.confiabilidade = R.cobertura.rotulo; out.baseDaAvaliacao = R.cobertura.texto; out.faltaParaCompletar = R.cobertura.falta; }
        out.recomendacaoDoApp = R.recomendacao ? R.recomendacao.titulo : '';
        out.fatores = (R.fatores || []).slice(0, 8).map(f => f.t);
        out.musculosEmRecuperacao = Object.keys(R.musculos || {}).filter(m => R.musculos[m].rec < 85)
          .map(m => (typeof MT36R !== 'undefined' && MT36R.NOME[m] || m) + ' ' + R.musculos[m].rec + '%');
      } else out.semDados = true;
    }catch(e){ out.semDados = true; }
    try{
      const C = (state.recup && state.recup.c) || {};
      const Q = ['', 'muito ruim', 'ruim', 'regular', 'boa', 'ótima'];
      out.checkins7dias = Object.keys(C).sort().slice(-7).map(k => { const c = C[k] || {}, s = c.sono || {};
        return { dia: k, sono: +s.h > 0 ? dur(+s.h * 60) : '', dormiu: s.deitou || '', acordou: s.levantou || '', tempoNaCama: s.cama ? dur(s.cama) : '', despertares: s.desp != null ? s.desp : '', acordadoNaNoite: s.acordado != null ? dur(s.acordado) : '',
          qualidadeDoSono: s.q ? Q[s.q] + (s.qAuto ? ' (estimada)' : '') : '', estresse: c.est || '', cansaco: c.can || '', dor: c.dor ? (c.dor.n + (c.dor.reg && c.dor.reg.length ? ' em ' + c.dor.reg.join(', ') : '')) : '' }; });
      try{ const I = window.mtIntel && window.mtIntel(); if(I) out.sono = I.sono; }catch(e){}
    }catch(e){}
    return out;
  }
  function planejamento(){
    const out = { semana: [] };
    ['lift', 'run'].forEach(mk => {
      const mod = state.modules[mk]; if(!mod || !mod.plan) return;
      (mod.plan.workouts || []).slice().sort((a, b) => a.dayIdx - b.dayIdx).forEach(w => out.semana.push({
        dia: DSEM[w.dayIdx % 7], modalidade: mk === 'lift' ? 'musculação' : 'corrida', treino: mk === 'lift' ? 'Treino ' + w.k + ' — ' + (w.nomeBase || w.name || '') : String(w.name || ''),
        exercicios: mk === 'lift' ? (w.exercises || []).slice(0, 10).map(x => x.name + ' ' + (x.sets || '') + '×' + (x.reps || '')) : undefined }));
      const H = hist(mk), desde = Date.now() - 28 * DIA;
      out['frequencia_' + (mk === 'lift' ? 'musculacao' : 'corrida')] = new Set(H.filter(h => +h.at >= desde).map(h => dia0(h.at))).size + ' dias com treino em 4 semanas (plano: ' + ((mod.plan.workouts || []).length * 4) + ')';
    });
    // RC 36.11: resumo da semana (local) e o que a IA já sugeriu, se foi aplicado e o que aconteceu depois
    try{ const I = window.mtIntel && window.mtIntel(); if(I){ out.resumoDaSemana = I.semana; out.sugestoesAnterioresDaIA = I.historicoIA.length ? I.historicoIA : 'nenhuma ainda'; } }catch(e){}
    try{ if(window.mtIntelPeriodos){ out.evolucao30_60_90 = window.mtIntelPeriodos(); } }catch(e){}
    try{ const rec = (state.iaRecusadas || []).slice(-8); if(rec.length) out.sugestoesRecusadas = rec.map(r => ({ em: new Date(r.em).toISOString().slice(0, 10), tipo: r.tipo, resumo: r.resumo })); }catch(e){}
    return out;
  }
  window.mtIaContexto = function(cartao, permitidos){
    const ok = new Set(permitidos || (MTIA.estado && MTIA.estado.permissoes) || []);
    const p = (state.user && state.user.profile) || {};
    const ctx = {
      perfil: { nivel: p.level || '', objetivo: p.goal || '', modalidades: ['lift', 'run'].filter(mk => state.modules && state.modules[mk] && state.modules[mk].plan).map(mk => mk === 'lift' ? 'musculação' : 'corrida') },
      hoje: { data: dataISO(Date.now()), diaDaSemana: DSEM[new Date().getDay()] },
      assuntos: {}
    };
    try{ const R = window.mt36Recuperacao && window.mt36Recuperacao(); if(R && R.temDados && !R.soMusculos && ok.has('recuperacao')) ctx.hoje.recuperacao = R.nota + '/100'; }catch(e){}
    // RC 36.12: perfil de treino completo (para a IA não perguntar o que o app já sabe)
    try{
      const L = (state.modules.lift || {}), Rn = (state.modules.run || {});
      const nomes = arr => (arr || []).map(Number).filter(d => d >= 1 && d <= 7).sort((a, b) => a - b).map(d => ['', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado', 'domingo'][d]);
      const disp = {};
      if(L.plan) disp.musculacao = { treinosPorSemana: (L.plan.workouts || []).length, dias: nomes((L.plan.workouts || []).map(w => w.dayIdx)), treinos: (L.plan.workouts || []).map(w => 'Treino ' + w.k + ' (' + ['', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb', 'dom'][w.dayIdx] + '): ' + String(w.nomeBase || w.name || '').replace(/^Treino\s+[A-Z]\s*[—-]\s*/, '').split(' — ')[0]) };
      if(Rn.plan) disp.corrida = { treinosPorSemana: (Rn.plan.workouts || []).length, dias: nomes((Rn.plan.workouts || []).map(w => w.dayIdx)), objetivo: (Rn.setup || {}).goal || '', nivel: (Rn.setup || {}).level || '' };
      ctx.perfil.disponibilidade = disp;
      // RC 36.14: só o que o aluno informou (cadastro, registros, memória ou conversa)
      const eq = MTPlan.equipForca('');
      ctx.perfil.equipamentos = { musculacao: eq.fonte === 'padrao' ? 'não informado (o app monta com peso do corpo)' : (MTPlan.NOME_EQ[eq.equip] || eq.equip) + (eq.equip === 'custom' ? ': ' + ((L.setup || {}).equipList || []).join(', ') : ''),
        esteira: (Rn.setup || {}).terrain === 'esteira' ? 'sim' : 'não informado' };
      const H = (Rn.history || []).filter(h => +h.at >= Date.now() - 56 * DIA);
      const prat = new Set(); if((L.history || []).some(h => +h.at >= Date.now() - 56 * DIA)) prat.add('musculação');
      H.forEach(h => prat.add({ corrida:'corrida', caminhada:'caminhada', bike:'ciclismo', ciclismo:'ciclismo' }[h.activity || 'corrida'] || 'outra'));
      ctx.perfil.modalidadesPraticadas = [...prat];
    }catch(e){}
    try{ if(typeof window.mt3612MemoriaParaIA === 'function'){ const m = window.mt3612MemoriaParaIA(); if(m.length) ctx.memoria = m; } }catch(e){}
    ctx.naoAutorizados = ASSUNTOS.map(([k]) => k).filter(k => !ok.has(k));
    try{ if(typeof window.mt3612DuplaParaIA === 'function'){ const d = window.mt3612DuplaParaIA(); if(d) ctx.dupla = d; } }catch(e){}
    const F = { musculacao, corrida, recuperacao, planejamento };
    ASSUNTOS.forEach(([k]) => { if(ok.has(k)) try{ ctx.assuntos[k] = F[k](); }catch(e){ ctx.assuntos[k] = { erro: 'sem dados' }; } });
    try{ if(ctx.assuntos.planejamento) ctx.assuntos.planejamento = MT32A.filtraPlanejamento(ctx.assuntos.planejamento, ok); }catch(e){ delete ctx.assuntos.planejamento; }   // RC 36.32: sono, cargas e corrida só com o assunto ligado
    if(cartao) ctx.cartao = { titulo: String(cartao.titulo || ''), texto: String(cartao.texto || ''), porque: (cartao.porque || []).slice(0, 8).map(String) };
    return ctx;
  };

  // ---------- consentimento (guardado no estado do app: só os assuntos e a data) ----------
  MTIA.precisaConsentir = function(){
    const pedidos = ((MTIA.estado && MTIA.estado.permissoes) || []).slice().sort();
    const c = state.iaConsent;
    if(!c || !Array.isArray(c.assuntos)) return true;
    return pedidos.some(a => !c.assuntos.includes(a));   // assunto novo autorizado = mostrar de novo
  };
  MTIA.consentir = function(){
    state.iaConsent = { assuntos: ((MTIA.estado && MTIA.estado.permissoes) || []).slice().sort(), em: Date.now() };
    try{ saveData(); }catch(e){}
  };
  // texto legível do resumo (o mesmo objeto que vai para a IA)
  MTIA.resumoLegivel = function(ctx){
    const linhas = [];
    const val = v => Array.isArray(v) ? (v.length ? '' : '—') : (v === '' || v == null ? '—' : String(v));
    const anda = (o, nivel) => {
      Object.keys(o || {}).forEach(k => {
        const v = o[k]; if(v === undefined) return;
        const rot = k.replace(/([A-Z])/g, ' $1').replace(/_/g, ' ').replace(/^./, c => c.toUpperCase());
        if(v && typeof v === 'object' && !Array.isArray(v)){ linhas.push({ nivel, t: rot, v: '' }); anda(v, nivel + 1); }
        else if(Array.isArray(v)){
          linhas.push({ nivel, t: rot, v: v.length ? '' : '—' });
          v.forEach(x => { if(x && typeof x === 'object') linhas.push({ nivel: nivel + 1, t: '', v: Object.keys(x).filter(z => x[z] !== '' && x[z] != null).map(z => Array.isArray(x[z]) ? x[z].join(', ') : x[z]).join(' · ') }); else linhas.push({ nivel: nivel + 1, t: '', v: String(x) }); });
        } else linhas.push({ nivel, t: rot, v: val(v) });
      });
    };
    anda(ctx, 0);
    return linhas;
  };

  // carrega o estado ao entrar (sem travar nada) e quando a internet volta
  function inicio(){ if(!servidor()) return; setTimeout(() => { MTIA.carregar(); }, 1200); }
  try{ firebase.auth().onAuthStateChanged(u => { MTIA.estado = null; if(u) inicio(); }); }catch(e){}
})();
