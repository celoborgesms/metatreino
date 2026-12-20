// =====================================================================
// RC 36 (parte C) — META ASSISTENTE de volta, em cartões guiados (sem chat).
// Na 35.3 o assistente foi desligado e openAssistant() passou a abrir o sino;
// na 35.9 virou "Notificações". A inteligência local continuava no código
// (motor de sinais, propostas de carga, retomada, faltas, cargas paradas,
// evolução, equilíbrio, fluxos de cansaço/tempo/dor com desfazer), mas sem tela.
// Aqui ela volta como área própria, separada do sino:
//  • cada cartão diz o que foi visto, por quê (com os números) e o que fazer;
//  • ações: aplicar / manter como está / desfazer; "agora não" oculta por 7 dias
//    e pode ser revertido em "Mostrar ocultos";
//  • nada muda no plano sem aceite; tudo local, sem API paga;
//  • uma voz só: direta, em segunda pessoa, sem emojis.
// Exposto: openAssistant (e os nomes antigos maAsk/maAskText/vetorPergunta),
// mt36Assistente, mt36AssistCartoes (para testes e para o Início).
// =====================================================================
(function(){
  if(typeof window === 'undefined') return;
  const D = 86400000;
  const $id = id => document.getElementById(id);
  const esc = s => (typeof mtEsc === 'function' ? mtEsc(String(s == null ? '' : s)) : String(s == null ? '' : s));
  const js = s => String(s == null ? '' : s).replace(/\\/g, '\\\\').replace(/'/g, "\\'");
  const tira = h => String(h || '').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
  const dia0 = t => { const d = new Date(t == null ? Date.now() : t); d.setHours(0, 0, 0, 0); return d.getTime(); };

  function memoria(){
    state.assist = state.assist && typeof state.assist === 'object' ? state.assist : {};
    state.assist.ocultos = state.assist.ocultos || {};
    const agora = Date.now();
    Object.keys(state.assist.ocultos).forEach(k => { if(state.assist.ocultos[k] < agora) delete state.assist.ocultos[k]; });
    return state.assist;
  }
  function nome(){ try{ return ((state.user && state.user.profile && state.user.profile.nickname) || '').split(' ')[0]; }catch(e){ return ''; } }
  function saudacao(){ const h = new Date().getHours(); return h < 12 ? 'Bom dia' : h < 18 ? 'Boa tarde' : 'Boa noite'; }
  const nomeMod = mk => mk === 'run' ? 'corrida' : 'musculação';

  // ---------- cartões ----------
  function cartoes(){
    const out = [];
    const add = c => { if(c && c.id && !out.some(x => x.id === c.id)) out.push(c); };
    const ativo = state.active === 'run' ? 'run' : 'lift';

    // 1) proposta de ajuste para hoje (motor de carga combinada)
    try{
      if(typeof ccPropostas === 'function') ccPropostas().forEach(p => {
        const est = typeof ccVisivel === 'function' ? ccVisivel(p) : 'proposta';
        if(est === 'proposta') add({ id:'prop:' + p.id, prio:90, tipo:'proposta',
          titulo:'Ajuste sugerido para hoje', texto:(p.texto ? tira(p.texto) + ' ' : '') + (p.para ? 'Proposta: ' + tira(p.para) + '.' : ''),
          porque:(p.motivos || []).map(tira).concat(p.estimado ? ['parte dos dados é estimada'] : []),
          acoes:[{ rot:'Aplicar só hoje', fn:`mt36AssistDecide('${js(p.id)}','aplicar')`, prim:true },
                 { rot:'Manter como está', fn:`mt36AssistDecide('${js(p.id)}','ignorar')` }] });
        else if(est === 'aplicado') add({ id:'feito:' + p.id, prio:40, tipo:'feito', fixo:true,
          titulo:'Ajuste aplicado hoje', texto:p.para ? 'Hoje: ' + tira(p.para) + '.' : 'O treino de hoje foi ajustado.',
          porque:[], acoes:[{ rot:'Desfazer ajuste', fn:`mt36AssistDecide('${js(p.id)}','desfazer')` }] });
      });
    }catch(e){}

    // 1b) recuperação do dia (RC 36.1): só quando pede ajuste no treino de hoje
    try{
      const REC = typeof window.mt36Recuperacao === 'function' ? window.mt36Recuperacao() : null;
      const rc = REC && REC.temDados && REC.recomendacao;
      if(rc && ['ajustar', 'leve', 'descanso'].includes(rc.nivel)) add({ id:'rec:' + rc.nivel + ':' + dia0(), prio:80, tipo:'atencao',
        titulo:rc.titulo, texto:rc.texto + ' Recuperação ' + REC.nota + '/100.',
        porque:REC.fatores.filter(f => f.tipo === 'neg').map(f => f.t).concat((rc.baixos || []).map(m => (typeof MT36R !== 'undefined' ? MT36R.NOME[m] : m) + ': ' + REC.musculos[m].rec + '% recuperado')),
        acoes:[{ rot:'Ver recuperação', fn:'mt36RecDetalhe()', prim:true }].concat(typeof window.mt358AjustarHoje === 'function' ? [{ rot:'Ajustar hoje', fn:"closeModal();mt358AjustarHoje('home')" }] : []) });
    }catch(e){}

    // 2) pausa e retomada (mesma regra do Início e das notificações)
    try{
      ['lift', 'run'].forEach(mk => {
        if(!state.modules[mk] || typeof window.mt36Pausa !== 'function') return;
        const i = window.mt36Pausa(mk); if(!i || i.encerrada) return;
        if(!['curta', 'intermediaria', 'prolongada'].includes(i.faixa)) return;
        if(i.faixa === 'curta' && !i.emPausa) return;
        const H = window.mt36PausaHome && mk === ativo ? window.mt36PausaHome() : null;
        add({ id:'pausa:' + mk + ':' + i.inicioPausa, prio:85, tipo:'retomada',
          titulo: H ? H.titulo : i.dias + ' dias sem ' + (mk === 'run' ? 'correr' : 'treinar'),
          texto: H ? H.texto : 'Há um plano de retomada pronto para ' + nomeMod(mk) + '.',
          porque:['último treino há ' + i.dias + ' dias (o seu intervalo normal é de até ' + i.esperado + ')',
                  i.base + ' dias de treino nas 6 semanas antes da pausa'].concat(i.pct < 100 ? ['referência de carga: ' + i.pct + '%'] : []),
          acoes:[{ rot:'Ver plano de retomada', fn:`closeModal();mt36PlanoRetomada('${mk}')`, prim:true }] });
      });
    }catch(e){}

    // 3) treinos desta semana que ficaram para trás (sem cobrar: o plano segue)
    try{
      ['lift', 'run'].forEach(mk => {
        const mod = state.modules[mk]; if(!mod || !mod.plan || typeof missedWorkoutsThisWeek !== 'function') return;
        const f = missedWorkoutsThisWeek(mod); if(!f.length) return;
        const DN = ['', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado', 'domingo'];
        add({ id:'faltas:' + mk + ':' + dia0() + ':' + f.map(w => w.k).join(''), prio:60, tipo:'faltas',
          titulo: f.length === 1 ? 'Um treino ficou para trás' : f.length + ' treinos ficaram para trás',
          texto:'Não precisa repor. Se tiver tempo, dá para encaixar um deles hoje; se não, siga o plano a partir daqui.',
          porque: f.map(w => (mk === 'lift' ? 'Treino ' + w.k : tira(w.name).split(' — ')[0]) + ' estava marcado para ' + DN[w.dayIdx] + ' e não foi registrado'),
          acoes:[{ rot:'Ver os pendentes', fn:`closeModal();switchModule&&state.active!=='${mk}'&&switchModule('${mk}');setTimeout(()=>listaPendentes(missedWorkoutsThisWeek(state.modules['${mk}'])),150)` },
                 { rot:'Seguir o plano', fn:`mt36AssistOcultar('faltas:${mk}:${dia0()}:${f.map(w => w.k).join('')}', 7)`, prim:true }] });
      });
    }catch(e){}

    // 4) sinais do motor de recuperação/progressão
    try{
      if(typeof mtMotor === 'function'){
        const M = mtMotor();
        (M.sinais || []).forEach(s => {
          if(s.id === 'evolucao_cargas') add({ id:'motor:' + s.id + ':' + dia0(), prio:55, tipo:'positivo',
            titulo:tira(s.titulo), texto:tira(s.texto), porque:(s.motivos || []).map(tira),
            acoes:[{ rot:'Ver progressão das cargas', fn:'closeModal();openProgressaoCargas()', prim:true }] });
          else if(s.nivel === 'atencao') add({ id:'motor:' + s.id + ':' + dia0(), prio:s.hoje ? 75 : 50, tipo:'atencao',
            titulo:tira(s.titulo), texto:tira(s.texto),
            porque:(s.motivos || []).map(tira).concat(s.estimado ? ['parte dos dados é estimada'] : []),
            acoes:[{ rot:'Abrir treino de hoje', fn:"closeModal();goTab('sessions')", prim:true }] });
        });
      }
    }catch(e){}

    // 5) cargas paradas
    try{
      if(typeof mtMaCargasParadas === 'function'){
        const P = mtMaCargasParadas().slice(0, 3);
        if(P.length) add({ id:'paradas:' + P.map(p => p.id).join(',') + ':' + Math.floor(Date.now() / (7 * D)), prio:45, tipo:'paradas',
          titulo: P.length === 1 ? P[0].nome + ' parado há ' + P[0].n + ' treinos' : P.length + ' exercícios sem evoluir',
          texto:'A melhor série se repete há algumas semanas. Vale variar a faixa de repetições, a cadência ou trocar por uma variação.',
          porque: P.map(p => p.nome + ': ' + p.best + ' nas últimas ' + p.n + ' sessões'),
          acoes:[{ rot:'Ver progressão das cargas', fn:'closeModal();openProgressaoCargas()', prim:true }] });
      }
    }catch(e){}

    // 6) frequência abaixo do plano nas últimas 2 semanas
    try{
      ['lift', 'run'].forEach(mk => {
        const mod = state.modules[mk]; if(!mod || !mod.plan) return;
        const ws = mod.plan.workouts || []; if(ws.length < 2) return;
        const p = window.mt36Pausa ? window.mt36Pausa(mk) : null; if(p && p.emPausa) return;
        const iniPlano = (typeof planStartTs === 'function' ? planStartTs(mod) : 0) || mod.createdAt || 0;
        const ini = (typeof MT36 !== 'undefined' ? MT36.inicioSemana(Date.now()) : dia0()) - 14 * D;
        if(iniPlano > ini) return;
        const dias = new Set((mod.history || []).filter(h => h && +h.at >= ini && +h.at < ini + 14 * D && h.id !== 'ma').map(h => dia0(h.at))).size;
        const plan = ws.length * 2;
        if(dias / plan <= 0.5) add({ id:'freq:' + mk + ':' + ini, prio:50, tipo:'freq',
          titulo:'Sua rotina de ' + nomeMod(mk) + ' está abaixo do plano',
          texto:'Nas últimas 2 semanas foram ' + dias + ' de ' + plan + ' treinos. Um plano com menos dias, que caiba na sua semana, costuma render mais do que um plano cheio pela metade.',
          porque:['semana passada e a anterior: ' + dias + ' dias com treino', 'plano atual: ' + ws.length + ' dias por semana'],
          acoes:[{ rot:'Rever o plano', fn:"closeModal();goTab('plan')", prim:true },
                 { rot:'Manter assim', fn:`mt36AssistOcultar('freq:${mk}:${ini}', 14)` }] });
      });
    }catch(e){}

    // 7) equilíbrio entre grupos (só com volume suficiente)
    try{
      if(typeof mtEquilibrio === 'function' && state.modules.lift){
        const E = mtEquilibrio() || []; const g = n => (E.find(x => x.grupo === n) || {}).porSemana || 0;
        const peito = g('Peito'), costas = g('Costas');
        if(peito >= 8 && costas > 0 && costas < peito * 0.6) add({ id:'equilibrio:costas:' + Math.floor(Date.now() / (14 * D)), prio:35, tipo:'info',
          titulo:'Costas com menos volume que o peito',
          texto:'Equilibrar empurrar e puxar ajuda a postura e os ombros. Acrescentar 2 a 4 séries de remada ou puxada por semana já aproxima.',
          porque:['peito: ' + peito + ' séries por semana', 'costas: ' + costas + ' séries por semana (últimas 4 semanas)'],
          acoes:[{ rot:'Abrir a ficha', fn:"closeModal();goTab('plan')", prim:true }] });
      }
    }catch(e){}

    // 8) evolução (reconhecimento, uma vez a cada 2 semanas)
    try{
      if(typeof mtEvolucaoExercicios === 'function'){
        const E = mtEvolucaoExercicios().filter(x => x.pct >= 5 && x.conf === 'boa').sort((a, b) => b.pct - a.pct);
        if(E.length) add({ id:'evo:' + E[0].id + ':' + Math.floor(Date.now() / (14 * D)), prio:25, tipo:'positivo',
          titulo:E[0].nome + ': +' + E[0].pct + '% de força estimada',
          texto:'Em ' + E[0].dias + ' dias e ' + E[0].sessoes + ' sessões. A constância está aparecendo nos números.',
          porque:['força estimada pela melhor série (fórmula de Epley), comparando o começo com as últimas sessões'],
          acoes:[{ rot:'Ver sua evolução', fn:'closeModal();mtEvolucaoAbrir()', prim:true }] });
      }
    }catch(e){}

    const ocultos = memoria().ocultos;
    return out.filter(c => c.fixo || !ocultos[c.id]).sort((a, b) => b.prio - a.prio);
  }

  // ---------- resumo do topo ----------
  function resumo(lista){
    const n = nome();
    const acao = lista.filter(c => c.prio >= 60 && c.tipo !== 'feito').length;
    let t = saudacao() + (n ? ', ' + n : '') + '. ';
    if(!lista.length){
      const temHist = ['lift', 'run'].some(mk => ((state.modules[mk] || {}).history || []).length);
      t += temHist ? 'Olhei seus registros recentes e não há nada pedindo ajuste. Siga o plano.' :
        'Assim que você registrar os primeiros treinos, eu começo a acompanhar a sua evolução, a recuperação e a frequência.';
    } else if(acao) t += acao === 1 ? 'Tem uma coisa que vale a sua atenção hoje.' : 'Tem ' + acao + ' coisas que valem a sua atenção.';
    else t += 'Nada urgente. Separei o que vi nos seus registros.';
    return t;
  }
  function cartaoHtml(c){
    return `<div class="mt36-a-card t-${c.tipo}">
      <b class="mt36-a-tit">${esc(c.titulo)}</b>
      ${c.texto ? `<p>${esc(c.texto)}</p>` : ''}
      ${c.porque && c.porque.length ? `<details><summary>Por quê</summary><ul>${c.porque.map(m => `<li>${esc(m)}</li>`).join('')}</ul></details>` : ''}
      <div class="mt36-a-acoes">${(c.acoes || []).map(a => `<button type="button" class="btn ${a.prim ? 'btn-primary' : 'btn-ghost'}" onclick="${a.fn}">${esc(a.rot)}</button>`).join('')}
        ${c.fixo || c.tipo === 'proposta' || /mt36AssistOcultar/.test((c.acoes || []).map(a => a.fn).join('')) ? '' : `<button type="button" class="mt36-a-agora" onclick="mt36AssistOcultar('${js(c.id)}', 7)">Agora não</button>`}
      </div></div>`;
  }
  window.mt36AssistCartoes = cartoes;
  window.mt36Assistente = function(){
    const mi = $id('modal-inner'), mb = $id('modal-back'); if(!mi || !mb) return;
    const lista = cartoes();
    const nOcultos = Object.keys(memoria().ocultos).length;
    const atalhos = [['Estou cansado', 'mt353FluxoCansaco'], ['Pouco tempo hoje', 'mt353FluxoTempo'], ['Senti dor', 'mt353FluxoDor'], ['Resumo da semana', 'mt353ResumoSemana']]
      .filter(([, f]) => typeof window[f] === 'function');
    mi.innerHTML = `<div class="mt36-assist">
      <div class="mt36-a-cab"><span class="mt36-a-ico" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M12 3l1.8 4.6L18 9l-4.2 1.4L12 15l-1.8-4.6L6 9l4.2-1.4z"/><path d="M18 15l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8z"/></svg></span>
        <div><h3>Meta Assistente</h3><small>lê os seus registros, no seu aparelho</small></div></div>
      <p class="mt36-a-resumo">${esc(resumo(lista))}</p>
      ${lista.map(cartaoHtml).join('')}
      ${atalhos.length ? `<div class="mt36-a-sec">Contar para o assistente</div><div class="mt36-a-chips">${atalhos.map(([r, f]) => `<button type="button" class="mt36-a-chip" onclick="${f}()">${esc(r)}</button>`).join('')}</div>` : ''}
      ${nOcultos ? `<button type="button" class="mt36-link" onclick="mt36AssistMostrarOcultos()">Mostrar ocultos (${nOcultos})</button>` : ''}
      <p class="mt36-nota">Nada muda no seu plano sem o seu aceite. Sugestões baseadas nos seus registros, não em avaliação profissional.</p>
      <button type="button" class="btn btn-ghost btn-block" onclick="closeModal()">Fechar</button></div>`;
    mi.dataset.tela = 'mt36-assistente';
    mb.classList.add('on');
  };
  window.mt36AssistDecide = function(id, acao){
    try{ if(typeof ccDecide === 'function') ccDecide(id, acao); }catch(e){}
    try{ if(typeof window.mt36NotifAtualizar === 'function') window.mt36NotifAtualizar(); }catch(e){}
    window.mt36Assistente();
  };
  window.mt36AssistOcultar = function(id, dias){
    memoria().ocultos[id] = Date.now() + (dias || 7) * D;
    try{ saveData(); }catch(e){}
    window.mt36Assistente();
    try{ if(typeof toast === 'function') toast('Ocultado. Dá para mostrar de novo no fim da lista.'); }catch(e){}
  };
  window.mt36AssistMostrarOcultos = function(){ memoria().ocultos = {}; try{ saveData(); }catch(e){} window.mt36Assistente(); };

  // nomes antigos: tudo que abria o assistente (ou o sino no lugar dele) abre a tela nova
  window.openAssistant = function(){ try{ if(typeof cadastroPronto === 'function' && !cadastroPronto()) return; }catch(e){} window.mt36Assistente(); };
  ['maAsk', 'maAskText', 'vetorPergunta'].forEach(f => { window[f] = function(){ window.openAssistant(); }; });
  try{ openAssistant = window.openAssistant; }catch(e){}

  // ---------- entrada discreta no cabeçalho do Início, ao lado do sino ----------
  function entrada(){
    try{
      const brand = $id('home-brand-row'); if(!brand) return;
      let b = $id('mt36-assist-bt');
      if(!b){
        b = document.createElement('button');
        b.type = 'button'; b.id = 'mt36-assist-bt'; b.className = 'mt353-sino mt36-assist-bt';
        b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l1.8 4.6L18 9l-4.2 1.4L12 15l-1.8-4.6L6 9l4.2-1.4z"/><path d="M18 15l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8z"/></svg><i hidden></i>';
        b.onclick = () => window.openAssistant();
        const sino = $id('mt353-sino');
        if(sino && sino.parentNode === brand) brand.insertBefore(b, sino); else brand.appendChild(b);
      }
      const n = cartoes().filter(c => c.prio >= 60 && c.tipo !== 'feito').length;
      const i = b.querySelector('i'); if(i && i.hidden !== !n) i.hidden = !n;
      const aria = n ? 'Meta Assistente: ' + n + (n === 1 ? ' análise' : ' análises') + ' para ver' : 'Meta Assistente';
      if(b.getAttribute('aria-label') !== aria){ b.setAttribute('aria-label', aria); b.title = 'Meta Assistente'; }
    }catch(e){}
  }
  window.mt36AssistEntrada = entrada;
  if(typeof mtGancho === 'function') try{ mtGancho('renderHome', { depois(){ setTimeout(entrada, 60); } }); }catch(e){}
  if(window.__mtOk) setTimeout(entrada, 1300);

  if(!$id('mt36-assist-css')){
    const s = document.createElement('style'); s.id = 'mt36-assist-css';
    s.textContent = `
#mt36-assist-bt{order:3}
.mt36-assist-bt i{width:8px!important;min-width:8px!important;height:8px!important;padding:0!important;font-size:0!important}
.mt36-a-cab{display:flex;gap:12px;align-items:center;margin-bottom:8px}
.mt36-a-cab h3{margin:0;font-size:18px;color:var(--text-strong)}
.mt36-a-cab small{color:var(--text-mute);font-size:12px}
.mt36-a-ico{flex:0 0 40px;width:40px;height:40px;border-radius:12px;display:flex;align-items:center;justify-content:center;background:color-mix(in srgb,var(--primary) 14%,transparent);color:var(--primary)}
.mt36-a-ico svg{width:22px;height:22px;fill:none;stroke:currentColor;stroke-width:1.7;stroke-linejoin:round}
.mt36-a-resumo{font-size:14px;line-height:1.55;color:var(--text);margin:0 0 12px}
.mt36-a-card{border:1px solid var(--border);border-left:3px solid var(--border-strong,var(--border));border-radius:14px;padding:12px 14px;margin-bottom:10px;background:var(--surface)}
.mt36-a-card.t-proposta,.mt36-a-card.t-retomada{border-left-color:var(--primary)}
.mt36-a-card.t-atencao,.mt36-a-card.t-faltas,.mt36-a-card.t-freq{border-left-color:var(--warn,#e0a63a)}
.mt36-a-card.t-positivo{border-left-color:var(--ok,#3fb27f)}
.mt36-a-tit{display:block;font-size:14.5px;color:var(--text-strong);line-height:1.35}
.mt36-a-card p{margin:5px 0 0;font-size:13px;line-height:1.5;color:var(--text-dim)}
.mt36-a-card details{margin-top:6px;font-size:12.5px;color:var(--text-dim)}
.mt36-a-card summary{cursor:pointer;color:var(--text-mute);font-weight:600}
.mt36-a-card ul{margin:6px 0 0;padding-left:18px;line-height:1.5}
.mt36-a-acoes{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-top:10px}
.mt36-a-acoes .btn{flex:1 1 auto;min-width:0;padding:9px 12px;font-size:13px}
.mt36-a-agora{background:none;border:0;color:var(--text-mute);font:inherit;font-size:12.5px;padding:6px 2px;cursor:pointer}
.mt36-a-sec{font-size:11.5px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:var(--text-mute);margin:16px 0 8px}
.mt36-a-chips{display:flex;flex-wrap:wrap;gap:8px}
.mt36-a-chip{border:1px solid var(--border);background:var(--surface);color:var(--text);border-radius:999px;padding:8px 14px;font:inherit;font-size:13px;cursor:pointer}
.mt36-assist .mt36-link{display:block;margin:12px auto 0}
`;
    document.head.appendChild(s);
  }
})();
