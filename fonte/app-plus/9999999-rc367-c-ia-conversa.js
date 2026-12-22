// =====================================================================
// RC 36.7 (parte C) — aba "Conversar" da central e "Perguntar à IA" nos cartões
// • Aparece só com uma IA conectada e ativa (sem chave: nada de campo de texto).
// • Tela cheia no celular, acompanhando o teclado (visualViewport): o campo de
//   texto e o botão Enviar ficam sempre visíveis acima do teclado.
// • Histórico SÓ neste aparelho (decisão do aluno): localStorage por conta,
//   até 30 conversas. Nova conversa, abrir anteriores, excluir uma ou todas.
// • A IA não recebe o histórico guardado. Por padrão vai só a pergunta
//   atual + o resumo autorizado. "Lembrar desta conversa" (desligado) manda
//   também as últimas mensagens da conversa aberta, só para aquela resposta.
// • A IA não muda nada: sugestões de mudança aparecem como cartão informativo;
//   aplicar é sempre ação do aluno (Etapa D liga esses cartões ao app).
// =====================================================================
(function(){
  if(typeof window === 'undefined') return;
  const $id = id => document.getElementById(id);
  const esc = s => (typeof mtEsc === 'function' ? mtEsc(String(s == null ? '' : s)) : String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' })[c]));
  const M = () => window.MTIA;
  const MAX_CONVERSAS = 30, MAX_MSGS = 60, MAX_TEXTO = 4000, LEMBRAR = 10;   // RC 36.12: 10 mensagens (continua o raciocínio)
  const PRONTAS_BASE = ['Como foi minha semana?', 'Estou evoluindo na musculação?', 'Como está minha recuperação?', 'O que devo melhorar na próxima semana?', 'Monte uma ficha de 3 dias para mim'];
  // RC 36.11: sugestões que mudam com os dados do aluno (só cita o que existe)
  function prontas(){
    try{
      const I = window.mtIntel && window.mtIntel(); if(!I) return PRONTAS_BASE;
      const L = ['Como foi minha semana?'];
      const M = I.musculacao, C = I.corrida;
      if(M.temDados){ L.push('Estou evoluindo na musculação?'); if(M.estagnados && M.estagnados.length) L.push('Por que não evoluo no ' + M.estagnados[0] + '?'); }
      if(C.temDados){
        const r = C.recentes && C.recentes[0];
        L.push(r && r.km ? 'Como foi minha corrida de ' + r.data + ' (' + String(r.km).replace('.', ',') + ' km)?' : 'Como está minha corrida?');
        L.push('Estou evoluindo ou correndo no mesmo ritmo?');
      }
      if(I.caminhada.temDados) L.push('Como estão minhas caminhadas?');
      if(I.ciclismo.temDados) L.push('Como está meu ciclismo?');
      L.push('Estou treinando demais?', 'Como está minha recuperação?', 'O que devo melhorar na próxima semana?');
      if(state.modules && state.modules.lift && state.modules.lift.plan) L.push('Monte uma ficha de 3 dias para mim');
      return [...new Set(L)].slice(0, 8);
    }catch(e){ return PRONTAS_BASE; }
  }

  // ---------- armazenamento local (por conta) ----------
  function uid(){ try{ const u = firebase.auth().currentUser; return u ? u.uid : ''; }catch(e){ return ''; } }
  const chave = () => 'mt_ia_conversas:' + uid();
  function ler(){
    try{ const j = JSON.parse(localStorage.getItem(chave()) || 'null'); if(j && j.v === 1 && Array.isArray(j.lista)) return j; }catch(e){}
    return { v:1, lista:[], lembrar:true };   // RC 36.12: ligado por padrão (dá para desligar)
  }
  function gravar(d){
    d.lista = d.lista.sort((a, b) => b.atualizada - a.atualizada).slice(0, MAX_CONVERSAS);
    d.lista.forEach(c => { c.msgs = c.msgs.slice(-MAX_MSGS); });
    for(let i = 0; i < 6; i++){
      try{ localStorage.setItem(chave(), JSON.stringify(d)); return true; }
      catch(e){ if(d.lista.length > 1) d.lista.pop(); else { d.lista.forEach(c => { c.msgs = c.msgs.slice(-10); }); } }
    }
    return false;
  }
  let atualId = null, vista = 'chat', enviando = false;
  function atual(d){ return (d || ler()).lista.find(c => c.id === atualId) || null; }

  // ---------- tela cheia acompanhando o teclado ----------
  let vvLigado = false;
  function ajustaAltura(){
    const mb = $id('modal-back'); if(!mb || !mb.classList.contains('mt367-tela-chat')) return;
    const vv = window.visualViewport;
    const h = vv ? vv.height : window.innerHeight, top = vv ? vv.offsetTop : 0;
    mb.style.setProperty('--mt367-h', Math.round(h) + 'px');
    mb.style.setProperty('--mt367-top', Math.round(top) + 'px');
    // teclado aberto (pouca altura): esconde abas e a explicação para sobrar espaço para a conversa
    mb.classList.toggle('mt367-teclado', h < 560);
  }
  function ligaTeclado(){
    if(vvLigado) return; vvLigado = true;
    const vv = window.visualViewport;
    const f = () => { ajustaAltura(); const l = $id('mt367-msgs'); if(l && document.activeElement && document.activeElement.id === 'mt367-entrada') l.scrollTop = l.scrollHeight; };
    if(vv){ vv.addEventListener('resize', f); vv.addEventListener('scroll', f); }
    window.addEventListener('resize', f);
  }
  // fechar a central desfaz a tela cheia (as próximas janelas voltam ao normal)
  try{
    const _fecha = window.closeModal;
    if(typeof _fecha === 'function' && !_fecha.__mt367){
      window.closeModal = function(){ const mb = $id('modal-back'); if(mb){ mb.classList.remove('mt367-tela-chat', 'mt367-teclado'); mb.style.removeProperty('--mt367-h'); mb.style.removeProperty('--mt367-top'); } return _fecha.apply(this, arguments); };
      window.closeModal.__mt367 = true;
      try{ closeModal = window.closeModal; }catch(e){}
    }
  }catch(e){}

  // RC 36.14: o que o aluno escreveu (da mais nova para a mais antiga). Só para saber o que ele JÁ informou (equipamento, tempo).
  window.mt367FalasAluno = function(){
    const out = []; try{ ler().lista.slice().sort((a, b) => (b.atualizada || 0) - (a.atualizada || 0)).slice(0, 6).forEach(c => { for(let i = c.msgs.length - 1; i >= 0 && out.length < 60; i--) if(c.msgs[i].papel === 'aluno') out.push(String(c.msgs[i].texto || '')); }); }catch(e){}
    return out;
  };
  // situação de cada cartão, para a IA continuar o raciocínio (o texto dela não leva o cartão junto)
  function cartoesTxt(m){
    const L = (m.propostas || []).filter(p => !['pedir_permissao', 'lembrar'].includes(p.tipo)).map(p => tituloProposta(p) + ': ' + (p.recusada ? 'recusado pelo aluno' : p.aplicada && window.mt369Aplicada && window.mt369Aplicada(p.aplicada) ? 'aplicado' : 'aguardando o aluno confirmar'));
    return L.length ? '\n(Cartão mostrado: ' + L.join('; ') + ')' : '';
  }
  // ---------- desenho ----------
  function rotProv(){
    const e = M().estado || {}, pr = (M().provedor(e.provedor) || {}).nome || 'IA';
    const m = (e.modelos || []).find(x => x.id === e.modelo);
    const perfil = m ? ({ rapido:'Rápido', equilibrado:'Equilibrado', caprichado:'Caprichado' })[m.perfil] || '' : '';
    return pr + (perfil ? ' · ' + perfil : '');
  }
  function bolha(m, i){
    if(m.papel === 'aluno') return `<div class="mt367-b aluno"><p>${esc(m.texto)}</p></div>`;
    // RC 36.12: aviso do Meta Assistente LOCAL (sem IA): falta permissão para o que foi pedido
    if(m.papel === 'local') return `<div class="mt367-b local" role="note"><small class="mt367-b-aviso">Meta Assistente local</small>
      <p>${esc(m.texto)}</p>${m.pendente ? `<div class="mt367-prop-b"><button type="button" class="btn btn-primary" onclick="mt3612Permitir(${i}, true)">Ligar e enviar</button>
      <button type="button" class="btn btn-ghost" onclick="mt3612Permitir(${i}, false)">Enviar sem ligar</button></div>` : ''}</div>`;
    if(m.erro) return `<div class="mt367-b erro" role="alert"><p>${esc(m.texto)}</p>${m.acao === 'config' ? `<button type="button" class="mt367-link" onclick="closeModal();goTab('profile');cfgIr('ia')">Abrir Inteligência Artificial</button>` : `<button type="button" class="mt367-link" onclick="mt367Reenviar(${i})">Tentar de novo</button>`}</div>`;
    const props = (m.propostas || []).map((p, j) => propHtml(p, i, j)).join('');
    return `<div class="mt367-b ia">${m.aviso ? `<small class="mt367-b-aviso">${esc(m.aviso)}</small>` : ''}${formata(m.texto)}${props}<small class="mt367-b-rod">IA externa · ${esc(m.prov || '')}${m.repetida ? ' · resposta repetida, sem nova cobrança' : ''}</small>${m.alerta ? `<small class="mt367-b-alerta" role="status">${esc(m.alerta)}</small>` : ''}</div>`;
  }
  // RC 36.9 · Etapa D: Aplicar (com confirmação "antes → depois") e Desfazer
  let confirmando = '';
  function propHtml(p, i, j){
    const cab = `<b>${esc(tituloProposta(p))}</b>${p.motivo ? `<small>Por quê: ${esc(p.motivo)}</small>` : ''}`;
    if(p.tipo === 'pedir_permissao'){
      const ok = ((M().estado && M().estado.permissoes) || []).includes(p.assunto);
      return `<div class="mt367-prop"><b>Preciso ver: ${esc(NOME_ASSUNTO[p.assunto] || p.assunto)}</b>${p.motivo ? `<small>Por quê: ${esc(p.motivo)}</small>` : ''}
        ${ok ? '<small class="mt367-prop-n">Permissão ligada.</small>' : `<div class="mt367-prop-b"><button type="button" class="btn btn-primary" onclick="mt3612PermitirIA('${esc(p.assunto)}')">Ligar e continuar</button></div>`}</div>`;
    }
    if(p.tipo === 'lembrar') return window.mt3612MemoriaPropHtml ? window.mt3612MemoriaPropHtml(p, i, j) : '';
    const aplicada = p.aplicada && typeof window.mt369Aplicada === 'function' && window.mt369Aplicada(p.aplicada);
    const dupla = p.tipo === 'plano_dupla' && typeof window.mt3612DuplaPodeEnviar === 'function' && window.mt3612DuplaPodeEnviar();
    if(aplicada) return `<div class="mt367-prop ok">${cab}<small class="mt367-prop-n">Aplicado no seu plano.${p.enviada ? ' Sugestão enviada para a sua dupla.' : ''}</small>
      <div class="mt367-prop-b"><button type="button" class="btn btn-ghost" onclick="mt369Prop(${i},${j},'desfazer')">Desfazer</button>${dupla && !p.enviada ? `<button type="button" class="btn btn-ghost" onclick="mt369Prop(${i},${j},'enviar')">Enviar sugestão à dupla</button>` : ''}</div></div>`;
    if(p.recusada) return `<div class="mt367-prop">${cab}<small class="mt367-prop-n">Recusada. A IA leva isso em conta nas próximas sugestões.</small></div>`;
    const an = typeof window.mt369Analisar === 'function' ? window.mt369Analisar(p) : { ok:false, porque:'' };
    const bike = an.pedirBike ? `<div class="mt367-prop-b"><button type="button" class="btn btn-ghost" onclick="mt3614Bike(true)">Tenho bicicleta</button><button type="button" class="btn btn-ghost" onclick="mt3614Bike(false)">Não tenho</button></div>` : '';
    if(!an.ok) return `<div class="mt367-prop">${cab}<small class="mt367-prop-n">${esc(an.porque || 'Sugestão da IA, só para você decidir.')}</small>${(state.equipCardio || {}).bike === false ? '' : bike}</div>`;
    if(an.semana) return semanaHtml(an, cab, i, j, (state.equipCardio || {}).bike === false ? '' : bike);
    if(confirmando === i + ':' + j) return `<div class="mt367-prop conf">${cab}
      <div class="mt367-prop-ad"><span><small>Antes</small>${esc(an.antes)}</span><span><small>Depois</small>${esc(an.depois)}</span></div>
      ${an.detalhes && an.detalhes.length ? `<ul class="mt367-prop-lista">${an.detalhes.map(d => `<li><b>${esc(d.t)}</b>${d.v ? ': ' + esc(d.v) : ''}</li>`).join('')}</ul>` : ''}
      ${an.nota ? `<small class="mt367-prop-n">${esc(an.nota)}</small>` : ''}
      <div class="mt367-prop-b"><button type="button" class="btn btn-primary" onclick="mt369Prop(${i},${j},'confirmar')">Confirmar</button><button type="button" class="btn btn-ghost" onclick="mt369Prop(${i},${j},'cancelar')">Cancelar</button></div></div>`;
    return `<div class="mt367-prop">${cab}<small class="mt367-prop-n">Sugestão da IA. Nada muda no seu plano sem você aplicar.</small>
      <div class="mt367-prop-b"><button type="button" class="btn btn-ghost" onclick="mt369Prop(${i},${j},'aplicar')">Aplicar…</button><button type="button" class="btn btn-ghost mt367-recusar" onclick="mt369Prop(${i},${j},'recusar')">Recusar</button></div></div>`;
  }
  // RC 36.14: a prévia completa já aparece no cartão (semana, treinos e avisos); Confirmar aplica exatamente o que está nela
  function semanaHtml(an, cab, i, j, bike){
    const li = x => { const muda = x.antes !== x.depois; return `<li class="${muda ? 'muda' : ''}"><b>${esc(x.t.slice(0, 3))}</b><span>${esc(x.depois === 'livre' ? 'Livre' : x.depois)}${muda ? `<del>${esc(x.antes === 'livre' ? 'Livre' : x.antes)}</del>` : ''}</span></li>`; };
    return `<div class="mt367-prop conf">${cab}<small class="mt367-prop-tot">${esc(an.totais)}</small>
      <ul class="mt3614-sem" aria-label="Semana nova; riscado é como está hoje">${an.semana.map(li).join('')}</ul>
      ${an.avisos.length ? `<div class="mt367-prop-av" role="note">${an.avisos.map(a => `<p>${esc(a)}</p>`).join('')}</div>` : ''}
      ${an.secoes.map(s => `<details><summary>${esc(s.tit)}</summary><ul class="mt367-prop-lista">${s.itens.map(d => `<li><b>${esc(d.t)}</b>${d.v ? ': ' + esc(d.v) : ''}</li>`).join('')}</ul></details>`).join('')}
      <small class="mt367-prop-n">${esc(an.nota)} Riscado: como está hoje.</small>${bike}
      <div class="mt367-prop-b"><button type="button" class="btn btn-primary" onclick="mt369Prop(${i},${j},'confirmar')">Confirmar</button><button type="button" class="btn btn-ghost" onclick="mt3614Ajuste()">Pedir ajuste</button><button type="button" class="btn btn-ghost mt367-recusar" onclick="mt369Prop(${i},${j},'recusar')">Recusar</button></div></div>`;
  }
  window.mt3614Ajuste = function(){ const t = $id('mt367-entrada'); if(!t) return; t.value = 'Ajuste este plano: '; window.mt367Cresce(t); t.focus(); try{ t.setSelectionRange(t.value.length, t.value.length); }catch(e){} };
  window.mt3614Bike = function(tem){ const cx0 = $id('mt367-msgs'), sc = cx0 ? cx0.scrollTop : 0; MTPlan.marcaBike(tem); desenha(); const cx = $id('mt367-msgs'); if(cx) cx.scrollTop = sc; };
  window.mt367MudaProposta = function(i, j, fn){
    const caixa = $id('mt367-msgs'), sc = caixa ? caixa.scrollTop : 0;
    const d = ler(), c = atual(d); const p = c && c.msgs[i] && (c.msgs[i].propostas || [])[j]; if(!p) return;
    fn(p); gravar(d); desenha(); const cx = $id('mt367-msgs'); if(cx) cx.scrollTop = sc;
  };
  window.mt369Prop = function(i, j, acao){
    const caixa = $id('mt367-msgs'), sc = caixa ? caixa.scrollTop : 0;
    const d = ler(), c = atual(d); const m = c && c.msgs[i]; const p = m && (m.propostas || [])[j];
    if(!p) return;
    if(acao === 'aplicar') confirmando = i + ':' + j;
    else if(acao === 'cancelar') confirmando = '';
    else if(acao === 'confirmar'){
      confirmando = '';
      const r = window.mt369Aplicar(p);
      if(r.ok){ p.aplicada = r.id; gravar(d); const avisa = () => { try{ toast('Aplicado: ' + r.resumo + '. Dá para desfazer aqui.', 3600); }catch(e){} }; if(!(window.mt3622Mostra && window.mt3622Mostra(p, avisa))) avisa(); }
      else { try{ toast(r.porque, 4200); }catch(e){} }
    } else if(acao === 'recusar'){
      p.recusada = true; gravar(d);
      try{ state.iaRecusadas = (Array.isArray(state.iaRecusadas) ? state.iaRecusadas : []).concat([{ em: Date.now(), tipo: p.tipo, resumo: tituloProposta(p) + (p.motivo ? ' (' + String(p.motivo).slice(0, 80) + ')' : '') }]).slice(-20); saveData(); }catch(e){}
    } else if(acao === 'enviar'){
      const r = typeof window.mt3612DuplaEnviar === 'function' ? window.mt3612DuplaEnviar(p) : { ok:false, porque:'Treino em dupla indisponível.' };
      if(r.ok){ p.enviada = Date.now(); gravar(d); try{ toast('Sugestão enviada. Sua dupla decide no aparelho dela.', 3200); }catch(e){} }
      else { try{ toast(r.porque, 4000); }catch(e){} }
    } else if(acao === 'desfazer'){
      const r = window.mt369Desfazer(p.aplicada);
      if(r.ok){ delete p.aplicada; gravar(d); try{ toast('Mudança desfeita. O plano voltou como estava.', 3000); }catch(e){} }
      else { try{ toast(r.porque, 4200); }catch(e){} }
    }
    desenha();
    const cx = $id('mt367-msgs'); if(cx) cx.scrollTop = sc;
  };
  function tituloProposta(p){
    if(p.tipo === 'trocar_exercicio') return 'Trocar ' + p.de + ' por ' + p.para;
    if(p.tipo === 'ajustar_series') return p.exercicio + ': ' + p.series + ' séries de ' + p.repeticoes;
    if(p.tipo === 'descanso') return 'Descanso: ' + p.dias + (String(p.dias) === '1' ? ' dia' : ' dias');
    if(p.tipo === 'ficha') return 'Ficha sugerida: ' + (p.nome || '') + ' (' + (p.dias || []).length + ' dias)';
    if(p.tipo === 'ajustar_descanso') return p.exercicio + ': descanso de ' + p.descanso;
    if(p.tipo === 'ajustar_corrida') return 'Ajustar plano de corrida' + (p.dias && p.dias.length ? ': ' + p.dias.join(', ') : '') + (p.volume_pct ? ' (volume ' + (p.volume_pct > 0 ? '+' : '') + p.volume_pct + '%)' : '');
    if(p.tipo === 'plano_semanal'){ const n = x => ((x.sessoes || x.treinos || x.dias || []).length || x.vezes || 0);
      const L = [['musculacao', 'musculação'], ['corrida', 'corrida'], ['caminhada', 'caminhada'], ['ciclismo', 'ciclismo']].filter(([k]) => p[k]).map(([k, r]) => p[k].remover ? 'sem ' + r : r + (n(p[k]) ? ' ' + n(p[k]) + 'x' : ''));
      return 'Plano da semana: ' + L.join(', '); }
    if(p.tipo === 'plano_dupla') return p.modo === 'mesmo_treino' ? 'Dupla: mesma ficha, cargas individuais' : 'Dupla: organizar os dias dos dois';
    if(p.tipo === 'meta_semanal') return 'Meta semanal de ' + p.modalidade + ': ' + [p.minutos ? p.minutos + ' min' : '', p.vezes ? p.vezes + 'x' : ''].filter(Boolean).join(' · ');
    return 'Sugestão';
  }
  // texto da IA: parágrafos e listas simples, sem HTML vindo de fora
  function formata(t){
    const linhas = String(t || '').split(/\n/);
    let html = '', lista = false;
    linhas.forEach(l => {
      const item = /^\s*([-*•]|\d+[.)])\s+(.*)$/.exec(l);
      const neg = s => esc(s).replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>');
      if(item){ if(!lista){ html += '<ul>'; lista = true; } html += '<li>' + neg(item[2]) + '</li>'; }
      else { if(lista){ html += '</ul>'; lista = false; } if(l.trim()) html += '<p>' + neg(l.trim().replace(/^#+\s*/, '')) + '</p>'; }
    });
    if(lista) html += '</ul>';
    return html;
  }
  function desenha(foco){
    const mi = $id('modal-inner'), mb = $id('modal-back'); if(!mi || !mb) return;
    const d = ler(), c = atual(d);
    const abas = typeof window.mt36AbasHtml === 'function' ? window.mt36AbasHtml('ia') : '';
    let corpo;
    if(vista === 'lista'){
      corpo = `<div class="mt367-msgs" id="mt367-msgs"><div class="mt367-lista-cab"><b>Conversas neste aparelho</b><button type="button" class="mt367-link" onclick="mt367Nova()">+ Nova conversa</button></div>
        ${d.lista.length ? d.lista.map(x => `<div class="mt367-conv ${x.id === atualId ? 'on' : ''}"><button type="button" class="mt367-conv-abre" onclick="mt367Abrir('${esc(x.id)}')"><b>${esc(x.titulo)}</b><small>${esc(new Date(x.atualizada).toLocaleDateString('pt-BR', { day:'2-digit', month:'2-digit' }))} · ${x.msgs.length} mensagens</small></button>
          <button type="button" class="mt367-mini" aria-label="Excluir a conversa ${esc(x.titulo)}" onclick="mt367Excluir('${esc(x.id)}')"><svg class="mt367-ic" viewBox="0 0 24 24"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/></svg></button></div>`).join('')
          : '<p class="mt367-vazio">Nenhuma conversa guardada.</p>'}
        ${d.lista.length ? `<button type="button" class="btn btn-ghost btn-block mt367-perigo" onclick="mt367ExcluirTodas()">Apagar todas as conversas</button>` : ''}
        <p class="mt367-nota">As conversas ficam só neste aparelho. Limpar os dados do app ou trocar de celular apaga o histórico.</p></div>`;
    } else {
      const msgs = c ? c.msgs : [];
      const sobre = (c && c.cartao) || (!c && cartaoPendente);
      corpo = `<div class="mt367-msgs" id="mt367-msgs" aria-live="polite">
        ${sobre ? `<div class="mt367-sobre">Sobre o cartão: <b>${esc(sobre.titulo)}</b></div>` : ''}
        ${msgs.length ? msgs.map(bolha).join('') : sobre ? '' : `<div class="mt367-boas"><span class="mt3619-av g" aria-hidden="true"></span><b>Pergunte sobre os seus treinos</b><p>Monto ou refaço sua semana, troco exercícios e ajusto séries, com o resumo que você autorizou. Nada muda sem você confirmar, e tudo pode ser desfeito.</p>
          <div class="mt367-prontas">${prontas().map(p => `<button type="button" onclick="mt367Pronta(this)">${esc(p)}</button>`).join('')}</div></div>`}
        ${enviando ? '<div class="mt367-b ia digitando" role="status"><span></span><span></span><span></span><small class="mt367-sr">A IA está respondendo</small></div>' : ''}
      </div>
      <form class="mt367-barra" onsubmit="event.preventDefault();mt367Enviar()">
        <textarea id="mt367-entrada" rows="1" maxlength="${MAX_TEXTO}" placeholder="Pergunte sobre o seu treino…" aria-label="Mensagem para a IA" enterkeyhint="send"
          oninput="mt367Cresce(this)" onkeydown="if(event.key==='Enter'&&!event.shiftKey&&!event.isComposing&&window.matchMedia('(pointer:fine)').matches){event.preventDefault();mt367Enviar()}">${esc(foco && foco.texto || '')}</textarea>
        <button type="submit" class="mt367-enviar" ${enviando ? 'disabled' : ''} aria-label="Enviar"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12l16-8-6 16-2.5-6.5z"/></svg></button></form>`;
    }
    mi.innerHTML = `<div class="mt36-central mt367-chat">
      <div class="mt367-topo"><button type="button" class="mt367-mini" onclick="closeModal()" aria-label="Fechar">✕</button><div><b>Conversar</b><small>${esc(rotProv())}</small></div>
        <button type="button" class="mt367-mini" onclick="mt367Vista('${vista === 'lista' ? 'chat' : 'lista'}')">${vista === 'lista' ? 'Voltar' : 'Conversas'}</button>
        <button type="button" class="mt367-mini" onclick="mt367Nova()" aria-label="Nova conversa">+ Nova</button></div>
      ${abas}
      ${vista === 'chat' ? `<label class="mt367-lembrar" title="Manda as últimas mensagens desta conversa junto para a IA"><input type="checkbox" ${d.lembrar ? 'checked' : ''} onchange="mt367Lembrar(this.checked)"><i aria-hidden="true"></i><span>Lembrar desta conversa <small>envia junto as últimas mensagens</small></span></label>` : ''}
      ${corpo}</div>`;
    mi.dataset.tela = 'mt36-central';
    mb.classList.add('on', 'mt367-tela-chat');
    ligaTeclado(); ajustaAltura();
    const l = $id('mt367-msgs'); if(l) l.scrollTop = l.querySelector('.mt367-boas') ? 0 : l.scrollHeight;
    const t = $id('mt367-entrada'); if(t){ window.mt367Cresce(t); if(foco && foco.focar) setTimeout(() => t.focus(), 60); }
  }

  // ---------- ações ----------
  window.mt367Conversa = function(opc){ desenha(opc && typeof opc === 'object' ? opc : null); if(M() && !M().carregando) M().carregar().then(() => { if(!window.mt367IaPronta()) { try{ window.mt36Central('voce', null, true); }catch(e){} } }); };
  window.mt367Vista = function(v){ vista = v; desenha(); };
  window.mt367Lembrar = function(on){ const d = ler(); d.lembrar = !!on; gravar(d); };
  window.mt367Cresce = function(t){ t.style.height = 'auto'; t.style.height = Math.min(140, t.scrollHeight) + 'px'; };
  window.mt367Pronta = function(b){ const t = $id('mt367-entrada'); if(t){ t.value = b.textContent; window.mt367Enviar(); } };
  window.mt367Nova = function(){ atualId = null; vista = 'chat'; confirmando = ''; desenha({ focar:true }); };
  window.mt367Abrir = function(id){ atualId = id; vista = 'chat'; confirmando = ''; desenha(); };
  window.mt367Excluir = async function(id){
    if(!await mtPerguntar({ titulo:'Excluir esta conversa?', texto:'Ela sai deste aparelho e não volta.', sim:'Excluir', perigo:true })) return;
    const d = ler(); d.lista = d.lista.filter(c => c.id !== id); if(atualId === id) atualId = null; gravar(d); desenha();
  };
  window.mt367ExcluirTodas = async function(){
    if(!await mtPerguntar({ titulo:'Apagar todas as conversas?', texto:'Saem as guardadas neste aparelho e não voltam.', sim:'Apagar', perigo:true })) return;
    const d = ler(); d.lista = []; atualId = null; gravar(d); try{ localStorage.removeItem(chave()); }catch(e){} desenha();
  };
  window.mt367Reenviar = function(i){
    const d = ler(), c = atual(d); if(!c) return;
    let j = i - 1; while(j >= 0 && c.msgs[j].papel !== 'aluno') j--;
    const ant = j >= 0 ? c.msgs[j] : null;
    c.msgs.splice(i, 1); if(ant) c.msgs.splice(j, 1);
    gravar(d);
    desenha({ texto: ant ? ant.texto : '' });
    if(ant) window.mt367Enviar();
  };
  function erroBolha(e){
    const cod = e && e.codigo;
    if(cod === 'chave_invalida') return { texto:'O provedor recusou a sua chave (ela pode ter sido apagada ou revogada). Conecte uma chave nova em Inteligência Artificial.', acao:'config' };
    if(cod === 'sem_credito') return { texto:'A conta no provedor está sem crédito. Adicione crédito na página do provedor ou troque de provedor.', acao:'config' };
    if(cod === 'desconectado' || cod === 'sem_chave') return { texto:'A IA está desconectada. Reconecte em Inteligência Artificial.', acao:'config' };
    if(cod === 'modelo_inexistente') return { texto:'O modelo escolhido não está mais disponível para a sua chave. Escolha outro em Inteligência Artificial.', acao:'config' };
    if(cod === 'limite_dia' || cod === 'limite_mes' || cod === 'limite_orcamento') return { texto: e.message + ' Dá para mudar o limite em Inteligência Artificial.', acao:'config' };
    return { texto: (e && e.message) || 'Não deu certo agora.' };
  }
  let cartaoPendente = null;
  window.mt367Enviar = function(cartaoArg){
    if(enviando) return;
    const cartao0 = (cartaoArg && cartaoArg.titulo) ? cartaoArg : cartaoPendente;
    const t = $id('mt367-entrada'); const texto = t ? t.value.trim().slice(0, MAX_TEXTO) : '';
    if(!texto) return;
    if(M().precisaConsentir()){ window.mt367IaPrevia({ paraEnviar:true, cartao: cartao0, depois: () => { window.mt36Central('ia', null, true); desenha({ texto }); window.mt367Enviar(cartao0); } }); return; }
    const forcar = forcarEnvio; forcarEnvio = false;
    confirmando = '';   // um cartão em confirmação não continua aberto depois de uma pergunta nova
    cartaoPendente = null;
    const d = ler();
    let c = atual(d);
    // RC 36.12: o pedido depende de um assunto não autorizado? O assistente local avisa ANTES de gastar a chamada.
    const falta = forcar ? [] : faltaPermissao(texto);
    if(falta.length){
      if(!c){ c = { id: 'c' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), titulo: texto.slice(0, 60), criada: Date.now(), atualizada: Date.now(), msgs: [], cartao: null }; d.lista.unshift(c); atualId = c.id; }
      c.msgs.push({ papel:'aluno', texto, em: Date.now() });
      c.msgs.push({ papel:'local', pendente:true, falta, pedido: texto, em: Date.now(),
        texto: 'Para responder isso eu preciso ver ' + falta.map(a => '"' + NOME_ASSUNTO[a] + '"').join(' e ') + ', que está desligado em O que a IA pode ver. Quer ligar e enviar? Dá para desligar depois.' });
      c.atualizada = Date.now(); gravar(d); if(t) t.value = ''; vista = 'chat'; desenha(); return;
    }
    if(!c){ c = { id: 'c' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), titulo: (cartao0 ? 'Sobre: ' + cartao0.titulo : texto).slice(0, 60), criada: Date.now(), atualizada: Date.now(), msgs: [], cartao: cartao0 || undefined }; d.lista.unshift(c); atualId = c.id; }
    const cartao = c.cartao || null;   // conversa aberta a partir de um cartão continua sobre ele
    // o que vai à IA: a pergunta (e, se pedido, as últimas mensagens DESTA conversa). Nunca o histórico guardado.
    const anteriores = d.lembrar ? c.msgs.filter(m => !m.erro && m.papel !== 'local').slice(-LEMBRAR).map(m => ({ papel: m.papel, texto: m.texto + (m.papel === 'ia' ? cartoesTxt(m) : '') })) : [];
    c.msgs.push({ papel:'aluno', texto, em: Date.now() }); c.atualizada = Date.now();
    gravar(d);
    enviando = true; vista = 'chat'; desenha();
    const persona = (typeof mtPersona === 'function' ? mtPersona() : 'parceiro');
    M().api('POST', '/ia/conversar', { mensagens: anteriores.concat([{ papel:'aluno', texto }]), contexto: window.mtIaContexto(cartao || null), persona }, 90000)
      .then(r => { const d2 = ler(), c2 = d2.lista.find(x => x.id === c.id); if(c2){ c2.msgs.push({ papel:'ia', texto: r.texto, propostas: r.propostas || [], prov: ((M().provedor(r.provedor) || {}).nome || 'IA') + (r.perfil ? ' · ' + r.perfil : ''), repetida: !!r.repetida,
          aviso: r.trocouModelo ? 'O modelo ' + r.trocouModelo.de + ' não respondeu com a sua chave; passei a usar o ' + r.trocouModelo.para + '.'
            : r.montadoPeloApp ? 'A IA respondeu sem montar o plano; este cartão foi montado pelo próprio MetaTreino.'
            : r.socorro ? 'O ' + r.socorro.de + ' estava sobrecarregado; esta resposta veio do ' + r.socorro.para + '.' : '',
          // RC 36.13: aviso de consumo interno (70/85/100% do limite mensal do MetaTreino)
          alerta: r.alertaMes ? (r.alertaMes.pct >= 100
            ? 'Você usou as ' + r.alertaMes.limite + ' mensagens do seu limite mensal no MetaTreino. A conversa pausa até o mês que vem; o resto do app continua igual. Dá para aumentar o limite em Inteligência Artificial.'
            : 'Você já usou ' + r.alertaMes.pct + '% do seu limite mensal no MetaTreino (' + r.alertaMes.usadas + ' de ' + r.alertaMes.limite + ' mensagens). Este é um controle do app; o gasto real fica no painel do provedor.') : '', em: Date.now() }); c2.atualizada = Date.now(); gravar(d2); }
        try{ M().carregar(); }catch(e){} })
      .catch(e => { const d2 = ler(), c2 = d2.lista.find(x => x.id === c.id); if(c2){ c2.msgs.push(Object.assign({ papel:'ia', erro:true, em: Date.now() }, erroBolha(e))); gravar(d2); }
        if(e && (e.codigo === 'chave_invalida' || e.codigo === 'sem_chave')) try{ M().carregar(); }catch(x){} })
      .finally(() => { enviando = false; const mi = $id('modal-inner'); if(mi && mi.querySelector('.mt367-chat')) desenha(); });
  };

  // ---------- RC 36.12: permissões no meio da conversa ----------
  let forcarEnvio = false;
  const NOME_ASSUNTO = { musculacao:'Musculação', corrida:'Corrida, caminhada e ciclismo', recuperacao:'Recuperação e sono', planejamento:'Planejamento e evolução' };
  const PISTAS = {
    corrida: /\b(corr(i|e|o|er|ida|idas|endo)|pace|ritmo|caminh\w*|pedal\w*|bike|bicicleta|cicl\w*|km|quil[oô]metro|maratona|prova)\b/i,
    recuperacao: /\b(sono|dorm\w*|recupera\w*|cansa\w*|fadiga|descans\w*|acord\w*)\b/i,
    planejamento: /\b(plano|planej\w*|semana|rotina|organiz\w*|frequ[eê]ncia|evolu\w*|dupla|parceir\w*)\b/i,
    musculacao: /\b(muscula\w*|ficha|exerc[ií]cio\w*|s[ée]ries?|carga|supino|agachamento|treino de (peito|costas|perna)\w*|academia)\b/i
  };
  function faltaPermissao(texto){
    const ok = new Set((M().estado && M().estado.permissoes) || []);
    return Object.keys(PISTAS).filter(a => !ok.has(a) && PISTAS[a].test(String(texto || '')));
  }
  window.mt3612FaltaPermissao = faltaPermissao;
  // ligar (ou não) e enviar o pedido que ficou parado, sem o aluno digitar de novo
  window.mt3612Permitir = async function(i, ligar){
    const d = ler(), c = atual(d); const m = c && c.msgs[i]; if(!m || !m.pendente) return;
    const pedido = m.pedido, falta = m.falta || [];
    if(ligar){
      try{
        const atuais = new Set((M().estado && M().estado.permissoes) || []); falta.forEach(a => atuais.add(a));
        const r = await M().api('POST', '/ia/permissoes', { assuntos: [...atuais] }); M().aplicarEstado(r);
        M().consentir();   // o toque em "Ligar e enviar" é a autorização para estes assuntos
      }catch(e){ try{ toast('Não foi possível ligar a permissão agora.', 3000); }catch(x){} return; }
    }
    // tira o aviso e a pergunta repetida; o envio normal coloca a pergunta de novo
    c.msgs.splice(i - 1, 2); gravar(d);
    forcarEnvio = true;
    const t = $id('mt367-entrada'); if(t) t.value = pedido;
    window.mt367Enviar();
  };
  // a IA também pode pedir uma permissão (proposta "pedir_permissao") → mesmo caminho
  window.mt3612PermitirIA = async function(assunto){
    try{
      const atuais = new Set((M().estado && M().estado.permissoes) || []); atuais.add(assunto);
      const r = await M().api('POST', '/ia/permissoes', { assuntos: [...atuais] }); M().aplicarEstado(r); M().consentir();
    }catch(e){ try{ toast('Não foi possível ligar a permissão agora.', 3000); }catch(x){} return; }
    forcarEnvio = true;
    const t = $id('mt367-entrada'); if(t) t.value = 'Liguei "' + (NOME_ASSUNTO[assunto] || assunto) + '". Pode continuar o que eu pedi.';
    window.mt367Enviar();
  };

  // "Perguntar à IA" num cartão de "Para você": conversa nova já sobre ele, com o porquê
  window.mt367PerguntarCartao = function(id){
    const c = (typeof window.mt36AssistCartoes === 'function' ? window.mt36AssistCartoes() : []).find(x => x.id === id);
    if(!c) return;
    atualId = null; vista = 'chat';
    window.mt36Central('ia', null, true);
    cartaoPendente = { titulo: c.titulo, texto: c.texto, porque: c.porque || [] };
    desenha({ texto: 'Por que isso apareceu e o que você recomenda?', focar:true });
  };

  if(!$id('rc367-chat-css')){
    const s = document.createElement('style'); s.id = 'rc367-chat-css';
    s.textContent = `
.modal-back.mt367-tela-chat{padding:0;align-items:stretch;justify-content:stretch}
.modal-back.mt367-tela-chat .modal{position:fixed;left:0;right:0;top:var(--mt367-top,0px);height:var(--mt367-h,100dvh);max-height:none;max-width:none;width:100%;border-radius:0;border:0;padding:0;display:flex;flex-direction:column;overflow:hidden}
.mt367-chat{display:flex;flex-direction:column;height:100%;min-height:0;padding:calc(env(safe-area-inset-top) + 8px) 12px 0}
.mt367-chat .mt36-abas{margin-bottom:8px;position:static}
.mt367-topo{display:flex;align-items:center;gap:6px;margin-bottom:8px}
.mt367-topo>div{flex:1;min-width:0}.mt367-topo b{display:block;font-size:18px;color:var(--text-strong)}.mt367-topo small{font-size:12px;color:var(--text-mute)}
.mt367-lembrar{display:flex;align-items:center;gap:8px;font-size:12px;color:var(--text-dim);margin:0 2px 6px;flex-wrap:wrap}
.modal-back.mt367-teclado .mt367-chat .mt36-abas,.modal-back.mt367-teclado .mt367-lembrar small,.modal-back.mt367-teclado .mt367-topo small{display:none}
.modal-back.mt367-teclado .mt367-topo{margin-bottom:4px}
.mt367-lembrar small{color:var(--text-mute);font-size:12px}
.mt367-msgs{flex:1;min-height:0;overflow-y:auto;-webkit-overflow-scrolling:touch;overscroll-behavior:contain;padding:4px 2px 10px;display:flex;flex-direction:column;gap:10px}
.mt367-b{max-width:88%;border-radius:16px;padding:10px 12px;font-size:14px;line-height:1.5;word-wrap:break-word;overflow-wrap:anywhere}
.mt367-b p{margin:0 0 6px;color:inherit;font-size:inherit}.mt367-b p:last-of-type{margin-bottom:0}
.mt367-b ul{margin:4px 0 6px;padding-left:18px}
.mt367-b.aluno{align-self:flex-end;background:var(--primary);color:var(--on-primary,#fff);border-bottom-right-radius:6px}
.mt367-b.aluno p{color:inherit}
.mt367-b.ia{align-self:flex-start;background:var(--surface);border:1px solid var(--border);color:var(--text);border-bottom-left-radius:6px}
.mt367-b.erro{align-self:flex-start;background:color-mix(in srgb,var(--danger,#e5484d) 10%,var(--surface));border:1px solid color-mix(in srgb,var(--danger,#e5484d) 40%,var(--border));color:var(--text)}
.mt367-b-rod{display:block;margin-top:6px;font-size:12px;color:var(--text-mute)}
.mt367-prop{margin-top:8px;border:1px dashed color-mix(in srgb,var(--primary) 55%,var(--border));border-radius:12px;padding:8px 10px}
.mt367-prop b{display:block;font-size:13px}.mt367-prop small{display:block;font-size:12px;color:var(--text-dim)}.mt367-prop-n{color:var(--text-mute)!important;margin-top:4px}
.mt367-prop.ok{border-style:solid;border-color:color-mix(in srgb,var(--success,#3a9) 60%,var(--border))}
.mt367-prop.conf{border-style:solid}
.mt367-b.local{align-self:flex-start;max-width:92%;border:1px dashed var(--border);background:var(--surface);border-radius:16px;padding:10px 12px}.mt367-b.local p{margin:0;font-size:14px}
.mt367-b-aviso{display:block;font-size:12px;color:var(--text-mute);margin-bottom:6px}
.mt367-b-alerta{display:block;margin-top:8px;padding:8px 10px;border-radius:12px;font-size:12px;line-height:1.4;background:rgba(229,184,92,.12);border:1px solid rgba(229,184,92,.35);color:var(--text)}
.mt367-prop-lista{margin:6px 0 0;padding-left:18px;font-size:12px;color:var(--text-dim)}.mt367-prop-lista li{margin:2px 0}.mt367-prop-lista b{display:inline;font-size:12px}
.mt367-prop-b{display:flex;gap:8px;margin-top:8px;flex-wrap:wrap}.mt367-prop-b .btn{flex:1;min-width:110px;padding:8px 10px;font-size:13px}
.mt367-prop-ad{display:grid;gap:6px;margin-top:8px}.mt367-prop-ad span{display:block;font-size:13px;color:var(--text-strong);background:var(--surface-2);border-radius:12px;padding:6px 8px}
.mt367-prop-ad small{font-size:12px;text-transform:uppercase;letter-spacing:.04em;color:var(--text-mute)!important}
.mt367-b.digitando{display:flex;gap:4px;padding:14px}
.mt367-b.digitando span{width:7px;height:7px;border-radius:50%;background:var(--text-mute);animation:mt367pulo 1s infinite}
.mt367-b.digitando span:nth-child(2){animation-delay:.15s}.mt367-b.digitando span:nth-child(3){animation-delay:.3s}
@keyframes mt367pulo{0%,60%,100%{opacity:.3;transform:none}30%{opacity:1;transform:translateY(-3px)}}
@media (prefers-reduced-motion:reduce){.mt367-b.digitando span{animation:none}}
.mt367-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)}
.mt367-barra{display:flex;align-items:flex-end;gap:8px;padding:8px 0 calc(env(safe-area-inset-bottom) + 10px);border-top:1px solid var(--border);background:var(--bg-2)}
.mt367-barra textarea{flex:1;min-width:0;resize:none;border:1px solid var(--border);border-radius:20px;background:var(--surface);color:var(--text);font:inherit;font-size:16px;line-height:1.35;padding:10px 14px;max-height:140px;outline:none}
.mt367-enviar{flex:0 0 44px;width:44px;height:44px;border-radius:50%;border:0;background:var(--primary);color:#fff;display:flex;align-items:center;justify-content:center;cursor:pointer}
.mt367-enviar svg{width:20px;height:20px;fill:currentColor}.mt367-enviar:disabled{opacity:.5}
.mt367-boas{text-align:center;padding:16px 6px;color:var(--text-dim)}
.mt367-boas b{display:block;font-size:16px;color:var(--text-strong);margin-bottom:4px}.mt367-boas p{font-size:13px;margin:0 0 12px}
.mt367-prontas{display:flex;flex-direction:column;gap:8px;align-items:center}
.mt367-prontas button{border:0;border-radius:999px;background:var(--surface);border:1px solid var(--border);color:var(--primary);font:inherit;font-size:14px;font-weight:600;padding:10px 16px;cursor:pointer;max-width:100%}
.mt367-lista-cab{display:flex;align-items:center;justify-content:space-between;gap:8px}
.mt367-conv{display:flex;align-items:center;gap:6px;border:1px solid var(--border);border-radius:16px;padding:4px 4px 4px 12px;background:var(--surface)}
.mt367-conv.on{border-color:var(--primary)}
.mt367-conv-abre{flex:1;min-width:0;background:none;border:0;text-align:left;color:var(--text);font:inherit;padding:6px 0;cursor:pointer}
.mt367-conv-abre b{display:block;font-size:14px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.mt367-conv-abre small{font-size:12px;color:var(--text-mute)}
.mt367-vazio{text-align:center;color:var(--text-mute);font-size:13px}
.mt367-sobre{align-self:center;font-size:12px;color:var(--text-dim);background:var(--surface);border:1px solid var(--border);border-radius:999px;padding:5px 12px;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.mt367-perguntar{color:var(--primary)!important;font-weight:600}
`;
    document.head.appendChild(s);
  }
})();
