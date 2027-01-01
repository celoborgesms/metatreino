// ============================================================================================
// RC 32 (parte C) — TREINO ADAPTATIVO + ONBOARDING HONESTO (superfície).
//
// O núcleo puro (divisões, volume, deload/retomada, incrementos, mapeamentos) vive no app.js
// como MT32T e é usado por generatePlan/buildLiftExercises. Aqui fica só a entrada do aluno:
//   1. Setup: opção 2 dias/semana (corpo inteiro A/B), divisão alternativa 4/5 dias como
//      ESCOLHA (Superior/Inferior 2x; UL+Empurrar/Puxar/Pernas), ênfase em pernas e glúteos
//      como preferência declarada de qualquer pessoa, e os mapeamentos do questionário
//      explicados na tela (pré-selecionado ≠ reperguntado).
//   2. Questionário: para que servem sexo, altura e WhatsApp (contato, não muda treino).
//   3. Treinos/Plano: cartão de volume autorregulado (proposta com motivo, Aceitar/Recusar),
//      deload real e retomada após 10+ dias — sempre com confirmação, estado gravado no
//      setup, séries reduzidas de fato no plano e caminho de volta visível.
// Nada aqui troca plano, divisão ou volume silenciosamente. As opções injetadas usam a classe
// .rc32-opt (não .opt) para não deslocar o retrato de padrões do cadastro em etapas, que
// conta os .opt por índice; a leitura (readOpt) e o pré-preenchimento já conhecem a classe.
// ============================================================================================
(function(){
  if(typeof MT32T === 'undefined' || typeof document === 'undefined') return;
  const esc = s => (typeof mtEsc === 'function' ? mtEsc(s) : String(s == null ? '' : s));
  const DIA = 86400000;

  // ---------- estilo escopado (temas claro/escuro pelas variáveis existentes) ----------
  if(!document.getElementById('rc32-css')){
    const st = document.createElement('style'); st.id = 'rc32-css';
    st.textContent = `
.rc32-opt{padding:14px 10px;border-radius:12px;border:1px solid var(--border);background:var(--surface);text-align:center;font-size:14px;font-weight:600;transition:.15s;cursor:pointer}
.rc32-opt:hover{border-color:var(--primary)}
.rc32-opt.on{border-color:var(--primary);background:var(--tint-primary);color:var(--primary-2)}
.rc32-opt.rc32-off{opacity:.38;pointer-events:none}
.rc32-campo{margin-bottom:12px}
.rc32-campo>label{display:block;font-size:12px;color:var(--text-dim);font-weight:700;letter-spacing:.5px;margin-bottom:6px;text-transform:uppercase}
.rc32-nota{font-size:12px;color:var(--text-mute);line-height:1.5;margin-top:6px}
.rc32-card{border:1px solid var(--line-primary,var(--border));background:var(--tint-primary,var(--surface-2));border-radius:16px;padding:14px;margin:12px 0}
.rc32-card h3{margin:0 0 6px;font-size:16px}
.rc32-card p{margin:0 0 8px;font-size:13px;line-height:1.55;color:var(--text)}
.rc32-card .rc32-acoes{display:flex;gap:8px;flex-wrap:wrap;margin-top:10px}
.rc32-card .rc32-acoes .btn{flex:1;min-height:44px}
.rc32-linha{display:flex;justify-content:space-between;gap:10px;padding:8px 0;border-bottom:1px dashed var(--border);font-size:13px}
.rc32-linha:last-child{border-bottom:0}`;
    document.head.appendChild(st);
  }

  const modLift = () => (typeof state !== 'undefined' && state.modules && state.modules.lift) || null;
  const ehMusculacao = mod => !!(mod && mod.plan && mod.setup && (!mod.setup.modalidade || mod.setup.modalidade === 'musculacao'));
  const fmtData = t => new Date(t).toLocaleDateString('pt-BR', { day:'2-digit', month:'2-digit' });

  // ==========================================================================
  // SETUP — injeção das escolhas novas
  // ==========================================================================
  function optHtml(val, txt){ return `<div class="rc32-opt" data-val="${val}" role="button" tabindex="0">${txt}</div>`; }
  function injetaSetup(){
    const dias = document.getElementById('lift-days');
    if(dias && !dias.querySelector('.rc32-opt[data-val="2"]')){
      dias.insertAdjacentHTML('afterbegin', optHtml('2', '2 dias'));
      const campo = dias.closest('.field');
      if(campo && !document.getElementById('rc32-dias-nota')){
        campo.insertAdjacentHTML('beforeend', '<div class="rc32-nota" id="rc32-dias-nota"></div>');
      }
    }
    const wrapDias = document.getElementById('lift-week-days-wrap');
    if(wrapDias && !document.getElementById('lift-split')){
      wrapDias.insertAdjacentHTML('afterend', `
        <div class="rc32-campo" data-wz="2" id="rc32-split-campo">
          <label>Divisão do treino</label>
          <div class="radio-grid" id="lift-split">
            ${optHtml('padrao', 'Clássica')}
            ${optHtml('upperlower', 'Superior / Inferior (2x)')}
            ${optHtml('ulppl', 'Superior/Inferior + Empurrar/Puxar/Pernas')}
          </div>
          <div class="rc32-nota" id="rc32-split-nota"></div>
        </div>`);
    }
    const prio = document.getElementById('lift-prio');
    if(prio && !document.getElementById('lift-enfase')){
      const campo = prio.closest('.field');
      if(campo) campo.insertAdjacentHTML('afterend', `
        <div class="rc32-campo" data-wz="3" id="rc32-enfase-campo">
          <label>Ênfase em pernas e glúteos?</label>
          <div class="radio-grid" id="lift-enfase">
            ${optHtml('nao', 'Sem ênfase')}
            ${optHtml('sim', 'Sim, ênfase em pernas e glúteos')}
          </div>
          <div class="rc32-nota">Preferência sua, seja quem for: pernas e glúteos abrem o treino do dia (quando você está mais descansado) e ganham volume na semana. Sem isso, o plano distribui igual para todos os grupos.</div>
        </div>`);
      if(!document.querySelector('#lift-enfase .rc32-opt.on')){
        const nao = document.querySelector('#lift-enfase .rc32-opt[data-val="nao"]');
        if(nao) nao.classList.add('on');
      }
    }
    if(!document.querySelector('#lift-split .rc32-opt.on')){
      const pad = document.querySelector('#lift-split .rc32-opt[data-val="padrao"]');
      if(pad) pad.classList.add('on');
    }
    // explicações do pré-preenchimento (objetivo/nível vindos do questionário)
    const goal = document.getElementById('lift-goal');
    if(goal && !document.getElementById('rc32-obj-nota')){
      const campo = goal.closest('.field');
      if(campo) campo.insertAdjacentHTML('beforeend', '<div class="rc32-nota" id="rc32-obj-nota"></div>');
    }
    const level = document.getElementById('lift-level');
    if(level && !document.getElementById('rc32-nivel-nota')){
      const campo = level.closest('.field');
      if(campo) campo.insertAdjacentHTML('beforeend', '<div class="rc32-nota" id="rc32-nivel-nota"></div>');
    }
    ligaSetup();
  }

  function sincronizaSetup(){
    const diasG = document.getElementById('lift-days'); if(!diasG) return;
    const modalidade = (typeof readOpt === 'function' && readOpt('lift-modalidade')) || 'musculacao';
    const musc = modalidade === 'musculacao';
    let dias = parseInt(typeof readOpt === 'function' ? readOpt('lift-days') : 4) || 4;
    const opt2 = diasG.querySelector('.rc32-opt[data-val="2"]');
    if(opt2) opt2.classList.toggle('rc32-off', !musc);
    // calistenia/híbrido têm divisões próprias a partir de 3 dias: 2 dias é da musculação.
    // Se a modalidade mudou com 2 dias marcado, volta para 3 e avisa (nunca em silêncio).
    if(!musc && dias === 2){
      const tres = diasG.querySelector('.opt[data-val="3"]');
      if(tres) tres.click();
      dias = 3;
      if(typeof toast === 'function') toast('Calistenia e Híbrido começam em 3 dias/semana. O plano de 2 dias (corpo inteiro) é da Musculação.', 4200);
    }
    const notaDias = document.getElementById('rc32-dias-nota');
    if(notaDias){
      notaDias.textContent = !musc
        ? 'Calistenia e Híbrido: de 3 a 6 dias. O plano de 2 dias/semana (corpo inteiro A/B) fica na Musculação.'
        : dias === 2
          ? '2 dias = corpo inteiro A/B: pernas nos dois dias, empurrar num dia e puxar no outro. Pouco tempo, frequência 2x em tudo — ótimo para quem só tem dois dias.'
          : dias === 3
            ? 'Com folga entre os dias, cada grupo grande treina 2x na semana (Superior · Inferior · Corpo inteiro). Dias seguidos usam a divisão clássica, que respeita a recuperação.'
            : '';
    }
    // divisão alternativa só onde existe: 4 dias (upper/lower) e 5 dias (UL+PPL), na musculação
    const campoSplit = document.getElementById('rc32-split-campo');
    if(campoSplit){
      const mostra = musc && (dias === 4 || dias === 5);
      campoSplit.style.display = mostra ? '' : 'none';
      const ul = campoSplit.querySelector('.rc32-opt[data-val="upperlower"]');
      const ulppl = campoSplit.querySelector('.rc32-opt[data-val="ulppl"]');
      if(ul) ul.style.display = dias === 4 ? '' : 'none';
      if(ulppl) ulppl.style.display = dias === 5 ? '' : 'none';
      const sel = typeof readOpt === 'function' ? readOpt('lift-split') : 'padrao';
      if((dias === 4 && sel === 'ulppl') || (dias === 5 && sel === 'upperlower') || !mostra){
        campoSplit.querySelectorAll('.rc32-opt').forEach(o => o.classList.toggle('on', o.dataset.val === 'padrao'));
      }
      const nota = document.getElementById('rc32-split-nota');
      if(nota) nota.textContent = dias === 4
        ? 'Clássica: um grupo principal por dia, 1x na semana. Superior/Inferior: cada grupo 2x na semana, com menos exercícios por dia — costuma render mais para quem já treina há alguns meses. Você escolhe; dá para trocar depois em Meu plano.'
        : 'Clássica: um grupo principal por dia. Superior/Inferior + Empurrar/Puxar/Pernas: peito, costas e pernas treinam 2x na semana. Você escolhe; dá para trocar depois em Meu plano.';
    }
    const campoEnfase = document.getElementById('rc32-enfase-campo');
    if(campoEnfase) campoEnfase.style.display = musc ? '' : 'none';
    // mapeamentos do questionário, explicados (pré-selecionado, confirma ou troca)
    const p = (typeof state !== 'undefined' && state.user && state.user.profile) || null;
    const notaObj = document.getElementById('rc32-obj-nota');
    if(notaObj){
      const ob = p && MT32T.explicacaoObjetivo(p.goal);
      notaObj.textContent = ob ? ob.texto : '';
    }
    const notaNivel = document.getElementById('rc32-nivel-nota');
    if(notaNivel){
      const nv = p && MT32T.explicacaoNivel(p.level);
      notaNivel.textContent = nv ? nv.texto : '';
    }
  }

  function ligaSetup(){
    ['lift-days', 'lift-modalidade', 'lift-split', 'lift-enfase'].forEach(id => {
      const g = document.getElementById(id);
      if(!g || g._rc32Bound) return;
      g._rc32Bound = true;
      g.addEventListener('click', ev => {
        const o = ev.target.closest && ev.target.closest('.rc32-opt');
        if(o && !o.classList.contains('rc32-off')){
          g.querySelectorAll('.opt:not(.opt-multi), .rc32-opt').forEach(x => x.classList.remove('on'));
          o.classList.add('on');
          if(id === 'lift-days'){
            const dg = document.getElementById('lift-days');
            if(dg && dg._mtUpdate) dg._mtUpdate();
            if(typeof updateLevelHint === 'function') setTimeout(updateLevelHint, 30);
          }
        }
        setTimeout(sincronizaSetup, 30);
      });
    });
  }

  // ==========================================================================
  // QUESTIONÁRIO — para que serve cada dado
  // ==========================================================================
  function injetaQuiz(){
    const poe = (idCampo, idNota, texto) => {
      const el = document.getElementById(idCampo);
      if(!el || document.getElementById(idNota)) return;
      const campo = el.closest('.field'); if(!campo) return;
      campo.insertAdjacentHTML('beforeend', `<div class="rc32-nota" id="${idNota}">${esc(texto)}</div>`);
    };
    poe('q-sex', 'rc32-sex-nota', MT32T.PARA_QUE_SERVE.sexo);
    poe('q-height', 'rc32-altura-nota', MT32T.PARA_QUE_SERVE.altura);
    poe('q-whats', 'rc32-whats-nota', MT32T.PARA_QUE_SERVE.whatsapp);
    poe('q-goal', 'rc32-goal-nota', '');
    poe('q-level', 'rc32-qnivel-nota', '');
    const atualiza = () => {
      const g = typeof readOpt === 'function' ? readOpt('q-goal') : null;
      const ob = MT32T.explicacaoObjetivo(g);
      const elG = document.getElementById('rc32-goal-nota');
      if(elG) elG.textContent = ob
        ? `No plano de musculação, isso parte como ${ob.rotulo} — já vem pré-selecionado no setup, você só confirma ou troca.`
        : '';
      const l = typeof readOpt === 'function' ? readOpt('q-level') : null;
      const nv = MT32T.explicacaoNivel(l);
      const elL = document.getElementById('rc32-qnivel-nota');
      if(elL) elL.textContent = nv ? `No setup do treino, isso parte como ${nv.rotulo} — pré-selecionado, sem responder de novo.` : '';
    };
    ['q-goal', 'q-level'].forEach(id => {
      const g = document.getElementById(id);
      if(g && !g._rc32Bound){ g._rc32Bound = true; g.addEventListener('click', () => setTimeout(atualiza, 30)); }
    });
    atualiza();
  }

  // ==========================================================================
  // VOLUME / DELOAD / RETOMADA — proposta, aceite, recusa, volta
  // ==========================================================================
  function progressaoCargas(){
    let subiram = 0;
    try{
      Object.values(state.progress || {}).forEach(arr => {
        const logs = (arr || []).filter(x => x && x.sets && x.sets.length).sort((a, b) => a.date - b.date);
        if(logs.length < 3) return;
        const ult = logs[logs.length - 1];
        if(Date.now() - ult.date > 28 * DIA) return;
        const peso = l => Math.max(...l.sets.map(s => +s.peso || 0));
        if(peso(ult) > peso(logs[logs.length - 3]) && peso(logs[logs.length - 3]) > 0) subiram++;
      });
    }catch(e){}
    return { subiram };
  }
  function propostaAtual(mod){
    return MT32T.propostaVolume({
      history: mod.history || [], setup: mod.setup, agora: Date.now(),
      diasPlano: +mod.setup.days || 4, progressao: progressaoCargas()
    });
  }
  function reaplicaERenderiza(msg){
    const mod = modLift(); if(!mod) return;
    try{ if(typeof regenLiftExercises === 'function') regenLiftExercises(); }catch(e){ console.log('rc32 regen:', e); }
    mostra(msg);
  }
  // RC 36.43: a semana leve não remonta o treino, só muda as séries (parte rc3632-d)
  function mostra(msg){
    if(typeof saveData === 'function') saveData();
    if(msg && typeof toast === 'function') toast(msg, 4200);
    const tab = (state.ui && state.ui.tab) || 'sessions';
    if(typeof goTab === 'function') goTab(tab === 'plan' ? 'plan' : 'sessions');
  }

  window.rc32AceitarVolume = function(){
    const mod = modLift(); if(!ehMusculacao(mod)) return;
    const prop = propostaAtual(mod);
    if(!prop.delta){ if(typeof toast === 'function') toast('Sem proposta de volume no momento.'); return; }
    mod.setup = MT32T.aplicarProposta(mod.setup, prop);
    reaplicaERenderiza(prop.delta > 0
      ? `Volume aceito: +1 série por exercício em ${prop.grupos.join(' e ')}. O plano já reflete.`
      : `Volume aceito: −1 série por exercício em ${prop.grupos.join(', ')}. Recuperar também é progredir.`);
  };
  window.rc32RecusarVolume = function(){
    const mod = modLift(); if(!ehMusculacao(mod)) return;
    mod.setup = MT32T.recusarProposta(mod.setup);
    if(typeof saveData === 'function') saveData();
    if(typeof toast === 'function') toast('Tudo bem — volume mantido. Não proponho de novo por 14 dias.');
    reaplicaERenderiza(null);
  };
  window.rc32ZerarVolume = function(){
    const mod = modLift(); if(!ehMusculacao(mod)) return;
    mod.setup = MT32T.zerarVolume(mod.setup);
    reaplicaERenderiza('Ajustes de volume removidos: séries de volta ao padrão do seu nível e objetivo.');
  };
  window.rc32AtivarLeve = function(tipo){
    const mod = modLift(); if(!ehMusculacao(mod)) return;
    window.mt3643LeveAplica(tipo === 'retomada' ? 'retomada' : 'deload');
    mostra(tipo === 'retomada'
      ? 'Semana de retomada ativa: 1 série a menos por exercício por 7 dias. Dá para encerrar quando quiser, em Treinos ou Meu plano.'
      : 'Semana leve (deload) ativa: 1 série a menos por exercício por 7 dias, já no plano. Dá para encerrar quando quiser.');
  };
  window.rc32RecusarLeve = function(tipo){
    const mod = modLift(); if(!ehMusculacao(mod)) return;
    if(tipo === 'retomada') mod.setup.retomadaRecusadaEm = Date.now();
    else mod.setup.deloadRecusadaEm = Date.now();
    if(typeof saveData === 'function') saveData();
    if(typeof toast === 'function') toast('Combinado — plano mantido como está.');
    reaplicaERenderiza(null);
  };
  window.rc32EncerrarLeve = function(){
    const mod = modLift(); if(!ehMusculacao(mod)) return;
    window.mt3643LeveEncerra();
    mostra('Semana leve encerrada: séries de volta ao volume normal.');
  };
  window.rc32TrocarDivisao = function(val){
    const mod = modLift(); if(!ehMusculacao(mod)) return;
    const dias = +mod.setup.days || 4;
    const aplicar = () => {
      if(dias === 4) mod.setup.split4 = val === 'upperlower' ? 'upperlower' : undefined;
      if(dias === 5) mod.setup.split5 = val === 'ulppl' ? 'ulppl' : undefined;
      mod.plan = generatePlan('lift', mod.setup);
      reaplicaERenderiza(`Divisão trocada: ${MT32T.nomeDivisao(mod.setup)}. Histórico mantido.`);
    };
    if(typeof appConfirm === 'function'){
      appConfirm('Trocar a divisão remonta os treinos da semana (exercícios fixados manualmente podem sair). Seu histórico, cargas e volume aceito ficam. Continuar?',
        aplicar, { title:'Trocar divisão?', okLabel:'Trocar' });
    } else aplicar();
  };
  window.rc32AlternarEnfase = function(){
    const mod = modLift(); if(!ehMusculacao(mod)) return;
    const ligar = !mod.setup.enfaseInferiores;
    const aplicar = () => {
      mod.setup.enfaseInferiores = ligar ? true : undefined;
      mod.plan = generatePlan('lift', mod.setup);
      reaplicaERenderiza(ligar
        ? 'Ênfase em pernas e glúteos ligada: abrem o treino e ganham volume.'
        : 'Ênfase desligada: volume distribuído igual entre os grupos.');
    };
    if(typeof appConfirm === 'function'){
      appConfirm((ligar ? 'Ligar' : 'Desligar') + ' a ênfase remonta os treinos da semana (exercícios fixados manualmente podem sair). Histórico e cargas ficam. Continuar?',
        aplicar, { title:'Ênfase em pernas e glúteos', okLabel: ligar ? 'Ligar ênfase' : 'Desligar' });
    } else aplicar();
  };

  // cartão acionável (Treinos) — só aparece quando há decisão ou estado ativo
  function cartaoAcaoHtml(mod){
    const setup = mod.setup, agora = Date.now();
    const leve = MT32T.modoLeve(setup, agora);
    if(leve){
      const nome = leve.tipo === 'deload' ? 'Semana leve (deload) ativa' : 'Semana de retomada ativa';
      return `<div class="rc32-card"><h3>${nome}</h3>
        <p>As séries do plano estão reduzidas de verdade (1 a menos nos exercícios de 3 séries ou mais) até <b>${fmtData(leve.ate)}</b>. É parte do treino: o corpo consolida os ganhos agora.</p>
        <div class="rc32-acoes"><button type="button" class="btn btn-ghost" onclick="rc32EncerrarLeve()">Encerrar e voltar ao volume normal</button></div></div>`;
    }
    const leveVencida = Math.max(+setup.deloadAte || 0, +setup.retomadaAte || 0);
    if(leveVencida && leveVencida <= agora){
      return `<div class="rc32-card"><h3>Sua semana leve terminou</h3>
        <p>Se as séries ainda estiverem reduzidas na ficha, toque para restaurar o volume normal agora.</p>
        <div class="rc32-acoes"><button type="button" class="btn btn-primary" onclick="rc32EncerrarLeve()">Voltar ao volume normal</button></div></div>`;
    }
    // RC 36.43: a proposta segue a regra única da pausa (mt36Pausa). Antes este cartão tinha conta própria: contava 24 h corridas
    // (um dia a menos que as outras telas) e pedia menos séries com 10 dias, quando a regra só pede a partir de 14.
    const ret = typeof window.mt36Pausa === 'function' ? window.mt36Pausa('lift') : null;
    if(ret && ret.emPausa && ret.menosSeries && !(+setup.retomadaRecusadaEm > ret.inicioPausa)){
      return `<div class="rc32-card"><h3>Bem-vindo(a) de volta — ${ret.dias} dias sem musculação</h3>
        <p>Na primeira semana: ${MT36.regraDaPausa(ret).frase}. Posso aplicar a redução de séries na ficha por 7 dias; depois o plano volta sozinho ao normal. Você confirma ou recusa.</p>
        <div class="rc32-acoes">
          <button type="button" class="btn btn-primary" onclick="rc32AtivarLeve('retomada')">Aceitar semana de retomada</button>
          <button type="button" class="btn btn-ghost" onclick="rc32RecusarLeve('retomada')">Agora não</button>
        </div></div>`;
    }
    const cic = (typeof cicloAtual === 'function') ? cicloAtual() : null;
    if(cic && cic.nome === 'Deload' && !(+setup.deloadRecusadaEm && agora - setup.deloadRecusadaEm < 14 * DIA)){
      return `<div class="rc32-card"><h3>Semana de recuperação do ciclo (deload)</h3>
        <p>Você fechou 3 semanas de carga. Proponho aplicar o deload de verdade: <b>1 série a menos por exercício por 7 dias</b>, já refletido na ficha — e reversível quando quiser. Sem aceitar, nada muda.</p>
        <div class="rc32-acoes">
          <button type="button" class="btn btn-primary" onclick="rc32AtivarLeve('deload')">Aceitar semana leve</button>
          <button type="button" class="btn btn-ghost" onclick="rc32RecusarLeve('deload')">Agora não</button>
        </div></div>`;
    }
    const prop = propostaAtual(mod);
    if(prop.delta){
      return `<div class="rc32-card"><h3>${prop.delta > 0 ? 'Cabe mais volume' : 'Vale aliviar o volume'}</h3>
        <p>${esc(prop.motivo)}</p>
        <div class="rc32-acoes">
          <button type="button" class="btn btn-primary" onclick="rc32AceitarVolume()">Aceitar (${prop.delta > 0 ? '+1' : '−1'} série em ${esc(prop.grupos.join(', '))})</button>
          <button type="button" class="btn btn-ghost" onclick="rc32RecusarVolume()">Recusar</button>
        </div></div>`;
    }
    return '';
  }

  // cartão completo (Meu plano): estado atual + controles
  function cartaoPlanoHtml(mod){
    const setup = mod.setup;
    const ajustes = Object.entries(setup.volumeAjuste || {}).filter(([, v]) => v);
    const prop = propostaAtual(mod);
    const dias = +setup.days || 4;
    const alt = dias === 4 ? { val:'upperlower', rot:'Superior/Inferior (2x)', atual: setup.split4 === 'upperlower' }
      : dias === 5 ? { val:'ulppl', rot:'Superior/Inferior + Empurrar/Puxar/Pernas', atual: setup.split5 === 'ulppl' } : null;
    return `<div class="rc32-card"><h3>Divisão e volume</h3>
      <div class="rc32-linha"><span>Divisão atual</span><b>${esc(MT32T.nomeDivisao(setup))}</b></div>
      <div class="rc32-linha"><span>Ênfase em pernas e glúteos</span><b>${setup.enfaseInferiores ? 'Ligada' : 'Desligada'}</b></div>
      <div class="rc32-linha"><span>Ajuste de volume aceito</span><b>${ajustes.length ? ajustes.map(([g, v]) => `${esc(g)} ${v > 0 ? '+' : ''}${v}`).join(' · ') : 'Nenhum (padrão do nível)'}</b></div>
      ${prop.delta ? '' : `<p style="margin-top:8px">${esc(prop.motivo)}</p>`}
      <div class="rc32-acoes">
        ${alt ? `<button type="button" class="btn btn-ghost" onclick="rc32TrocarDivisao('${alt.atual ? 'padrao' : alt.val}')">${alt.atual ? 'Voltar à divisão clássica' : 'Trocar para ' + alt.rot}</button>` : ''}
        <button type="button" class="btn btn-ghost" onclick="rc32AlternarEnfase()">${setup.enfaseInferiores ? 'Desligar ênfase' : 'Ligar ênfase em pernas e glúteos'}</button>
      </div>
      <div class="rc32-acoes">
        ${ajustes.length ? '<button type="button" class="btn btn-ghost" onclick="rc32ZerarVolume()">Zerar ajuste de volume</button>' : ''}
        ${MT32T.modoLeve(setup) ? '' : '<button type="button" class="btn btn-ghost" onclick="rc32AtivarLeve(\'deload\')">Fazer semana leve (deload)</button>'}
      </div></div>`;
  }

  function poeCartao(idAncora, html, depois){
    const ancora = document.getElementById(idAncora); if(!ancora) return;
    let box = document.getElementById('rc32-cartao-' + idAncora);
    if(!box){
      box = document.createElement('div'); box.id = 'rc32-cartao-' + idAncora;
      if(depois && ancora.nextSibling) ancora.parentNode.insertBefore(box, ancora.nextSibling);
      else ancora.parentNode.insertBefore(box, ancora);
    }
    box.innerHTML = html;
  }

  // ==========================================================================
  // GANCHOS
  // ==========================================================================
  if(typeof mtGancho === 'function'){
    // injeta ANTES de abrir o setup (o pré-preenchimento do app.js já encontra as opções)
    mtGancho('openSetupScreen', { antes(m){ if(m === 'lift'){ injetaSetup(); } },
                                  depois(m){ if(m === 'lift') mtLogo(sincronizaSetup, 40); } });
    mtGancho('showScreen', { depois(id){
      if(id === 'scr-quiz') injetaQuiz();
      if(id === 'scr-setup-lift'){ injetaSetup(); mtLogo(sincronizaSetup, 40); }
    } });
    mtGancho('renderSessions', { depois(){
      const mod = modLift();
      const html = (ehMusculacao(mod) && state.active === 'lift') ? cartaoAcaoHtml(mod) : '';
      poeCartao('sess-prestart', html, true);
    } });
    mtGancho('renderPlan', { depois(){
      const mod = modLift();
      if(!ehMusculacao(mod) || state.active !== 'lift'){ poeCartao('plan-details', '', true); return; }
      poeCartao('plan-details', cartaoAcaoHtml(mod) + cartaoPlanoHtml(mod), true);
    } });
    // logout: as opções injetadas voltam ao padrão (o cadastro restaura as .opt dele)
    mtGancho('doLogout', { depois(){
      document.querySelectorAll('#lift-days .rc32-opt').forEach(o => o.classList.remove('on'));
      document.querySelectorAll('#lift-split .rc32-opt').forEach(o => o.classList.toggle('on', o.dataset.val === 'padrao'));
      document.querySelectorAll('#lift-enfase .rc32-opt').forEach(o => o.classList.toggle('on', o.dataset.val === 'nao'));
    } });
  }
  // telas já estão no DOM: injeta uma vez (os ganchos mantêm sincronizado depois)
  try{ injetaSetup(); injetaQuiz(); sincronizaSetup(); }catch(e){ console.log('rc32-c:', e); }
})();
