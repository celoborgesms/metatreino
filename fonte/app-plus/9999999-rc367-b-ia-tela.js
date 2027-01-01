// =====================================================================
// RC 36.7 (parte B) — Configurações › Inteligência Artificial
// Provedor, chave (campo protegido; RC 36.9: fica cifrada NESTE aparelho e vai só ao provedor),
// tutorial por provedor, modelos que o próprio provedor liberou, testar conexão,
// trocar/desconectar/excluir, permissões, prévia do que é enviado, limites e
// consumo (sem inventar preço: sem tabela, mostra só mensagens e tokens).
// =====================================================================
(function(){
  if(typeof window === 'undefined') return;
  const $id = id => document.getElementById(id);
  const esc = s => (typeof mtEsc === 'function' ? mtEsc(String(s == null ? '' : s)) : String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' })[c]));
  const M = () => window.MTIA;
  const PERFIS = { rapido:['Rápido', 'Responde mais rápido e gasta menos'], equilibrado:['Equilibrado', 'Bom para a maioria das perguntas'], caprichado:['Caprichado', 'Mais detalhado; mais lento e gasta mais'] };
  const ICO = {
    seta:'<path d="M9 6l6 6-6 6"/>', chave:'<circle cx="8" cy="15" r="4"/><path d="M11 12l9-9M17 6l3 3M15 8l2 2"/>',
    olho:'<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
    escudo:'<path d="M12 3l7.5 3v5.5c0 4.5-3.2 8.2-7.5 9.5-4.3-1.3-7.5-5-7.5-9.5V6L12 3z"/><path d="M9 12l2 2 4-4"/>',
    brilho:'<path d="M12 3l1.7 4.5L18 9l-4.3 1.5L12 15l-1.7-4.5L6 9l4.3-1.5z"/>', ajuda:'<circle cx="12" cy="12" r="9"/><path d="M9.6 9.3a2.5 2.5 0 0 1 4.8 1c0 1.7-2.4 2.2-2.4 3.7M12 17.2h.01"/>',
    lixo:'<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>', colar:'<rect x="6" y="4" width="12" height="17" rx="2"/><path d="M9 4h6v3H9z"/>'
  };
  const svg = (k, c) => `<svg class="${c || 'mt367-ic'}" viewBox="0 0 24 24" aria-hidden="true">${ICO[k] || ''}</svg>`;
  const quando = t => { if(!t) return '—'; const d = new Date(t); return String(d.getDate()).padStart(2, '0') + '/' + String(d.getMonth() + 1).padStart(2, '0') + ' às ' + String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); };
  const milhar = n => (typeof MTFmt !== 'undefined' ? MTFmt.num(+n || 0) : String(n || 0));

  let escolhido = 'gemini';        // provedor escolhido antes de conectar
  let trocando = false;            // mostrando o campo para substituir a chave
  let aviso = null;                // { tipo:'ok'|'erro', txt }
  let ocupado = '';                // ação em andamento (trava os botões)

  function lista(){ return $id('cfg-l-ia'); }
  function nomeProv(id){ const p = M().provedor(id); return p ? p.nome : id; }
  function modeloAtual(e){ return (e.modelos || []).find(m => m.id === e.modelo) || { id: e.modelo, nome: e.modelo, perfil:'equilibrado' }; }

  // ---------------- tela ----------------
  function desenhar(){
    const L = lista(); if(!L || !M()) return;
    const mt = M(), e = mt.estado;
    if(!mt.servidor()){
      L.innerHTML = `<div class="mt367-caixa">${intro()}<div class="mt367-status neutro">${svg('brilho', 'mt367-ic-g')}<div><b>Este navegador não permite guardar a chave com segurança</b><small>Abra o MetaTreino no Chrome atualizado, fora do modo anônimo. O Meta Assistente continua montando e reorganizando treinos neste aparelho, sem internet.</small></div></div></div>`;
      return;
    }
    if(!e && mt.carregando){ L.innerHTML = `<div class="mt367-caixa">${intro()}<p class="mt367-carregando" role="status">Conferindo a conexão…</p></div>`; return; }
    if(!e){
      const off = mt.erro && (mt.erro.codigo === 'offline' || mt.erro.codigo === 'sem_conexao' || mt.erro.codigo === 'tempo');
      if(off){ L.innerHTML = `<div class="mt367-caixa">${intro()}${avisoHtml({ tipo:'erro', txt: mt.erro.message })}<button type="button" class="btn btn-ghost btn-block" onclick="mt367IaRecarregar()">Tentar de novo</button></div>`; return; }
    }
    const conectada = e && e.salvo;
    L.innerHTML = `<div class="mt367-caixa">
      ${intro()}
      ${avisoHtml(aviso)}
      ${conectada ? statusHtml(e) : ''}
      ${!conectada || trocando ? conectarHtml(e) : modeloChaveHtml(e)}
      ${conectada ? permissoesHtml(e) + (typeof window.mt3625Secao === 'function' ? window.mt3625Secao() : '') + (typeof window.mt3612SecoesIA === 'function' ? window.mt3612SecoesIA() : '') + limitesHtml(e) + consumoHtml(e) : ''}
      <p class="mt367-rodape">${svg('escudo')}A chave fica guardada cifrada só neste aparelho e vai direto do aparelho para o provedor. Ela não vai para o MetaTreino, o Firebase ou qualquer outro lugar, e não é mostrada de novo: aqui aparecem só os 4 últimos caracteres. Em outro celular, cole a chave de novo.</p>
    </div>`;
  }
  function intro(){
    return `<div class="mt367-intro"><b>Opcional.</b> Sem chave, o Meta Assistente monta e reorganiza a semana a partir do que você escreve, sem internet. Com a sua chave, ele também responde perguntas livres sobre os seus treinos.
      <small>Você usa a sua própria conta no provedor e paga direto a ele pelo uso. Assinaturas como ChatGPT Plus, Claude Pro ou Gemini Advanced <b>não</b> incluem crédito de API.</small></div>`;
  }
  function avisoHtml(a){ return a ? `<div class="mt367-aviso ${a.tipo}" role="${a.tipo === 'erro' ? 'alert' : 'status'}">${esc(a.txt)}</div>` : ''; }
  function statusHtml(e){
    const m = modeloAtual(e);
    const ativo = e.conectado;
    return `<div class="mt367-status ${ativo ? 'ok' : 'pausa'}">${svg('brilho', 'mt367-ic-g')}
      <div><b>${ativo ? 'IA ativa com ' + esc(nomeProv(e.provedor)) : 'IA desconectada (' + esc(nomeProv(e.provedor)) + ')'}</b>
      <small>${ativo ? 'Conexão validada em ' + esc(quando(e.validadoEm)) + ' · ' + esc((PERFIS[m.perfil] || PERFIS.equilibrado)[0]) : 'A chave continua guardada cifrada, mas nada é enviado até você reconectar.'}</small></div>
      <span class="mt367-ponto ${ativo ? 'ok' : ''}" aria-hidden="true"></span></div>`;
  }
  function conectarHtml(e){
    const p = M().provedor(escolhido) || M().provedores[0];
    return `<div class="mt367-bloco">
      <div class="mt367-tit">${trocando ? 'Substituir a chave' : 'Conectar uma IA'}</div>
      <button type="button" class="mt367-linha" onclick="mt367IaEscolherProvedor()">${svg('brilho')}<span><small>Provedor</small><b>${esc(p.nome)}</b><i>${esc(p.empresa)} · ${p.nivelGratuito ? 'tem nível gratuito' : 'exige créditos na conta'}${window.MTIALocal && !MTIALocal.DIRETO_CONFIRMADO[p.id] ? ' · em teste: pode não aceitar conexão direta do app' : ''}</i></span>${svg('seta', 'mt367-seta')}</button>
      <label class="mt367-campo" for="mt367-chave">${svg('chave')}
        <input id="mt367-chave" type="password" inputmode="text" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" data-lpignore="true" data-1p-ignore="true" data-form-type="other"
          placeholder="Cole a chave do ${esc(p.nome)} aqui" aria-label="Chave de API do ${esc(p.nome)}" oninput="mt367IaCampo()" onkeydown="if(event.key==='Enter'){event.preventDefault();mt367IaConectar()}">
        <button type="button" class="mt367-mini" onclick="mt367IaVer()" aria-label="Mostrar ou esconder a chave">${svg('olho')}</button>
        <button type="button" class="mt367-mini mt367-colar" onclick="mt367IaColar()">${svg('colar')}Colar</button></label>
      <button type="button" class="mt367-link" onclick="mt367IaTutorial('${esc(p.id)}')">${svg('ajuda')}Como obter a chave do ${esc(p.nome)}?</button>
      <button type="button" class="btn btn-primary btn-block" id="mt367-conectar" disabled onclick="mt367IaConectar()">${ocupado === 'conectar' ? 'Testando a chave…' : 'Testar e conectar'}</button>
      <small class="mt367-nota">A chave é testada direto com o provedor antes de ser salva. Se ele recusar, nada é guardado. Confira as regras do provedor: contas de API costumam exigir 18 anos ou mais e, no plano gratuito, o provedor pode usar as conversas para melhorar os produtos dele.</small>
      ${trocando ? `<button type="button" class="btn btn-ghost btn-block" onclick="mt367IaTrocar(false)">Cancelar</button>` : ''}
    </div>`;
  }
  function modeloChaveHtml(e){
    const m = modeloAtual(e), P = PERFIS[m.perfil] || PERFIS.equilibrado;
    return `<div class="mt367-bloco">
      <button type="button" class="mt367-linha" onclick="mt367IaModelos()">${svg('brilho')}<span><small>Modelo</small><b>${esc(m.nome || m.id)}</b><i>${esc(P[0])} · ${esc(P[1])}</i></span>${svg('seta', 'mt367-seta')}</button>
      <div class="mt367-linha estatica">${svg('chave')}<span><small>Chave</small><b class="mt367-mascara">•••• •••• ${esc(e.final || '····')}</b><i>${esc(nomeProv(e.provedor))} · guardada cifrada neste aparelho</i></span></div>
      <div class="mt367-acoes">
        <button type="button" class="btn btn-ghost" ${ocupado ? 'disabled' : ''} onclick="mt367IaTestar()">${ocupado === 'testar' ? 'Testando…' : 'Testar conexão'}</button>
        <button type="button" class="btn btn-ghost" ${ocupado ? 'disabled' : ''} onclick="mt367IaTrocar(true)">Substituir chave</button>
      </div>
      <div class="mt367-acoes">
        <button type="button" class="btn btn-ghost" ${ocupado ? 'disabled' : ''} onclick="mt367IaAtivar(${e.conectado ? 'false' : 'true'})">${e.conectado ? 'Desconectar' : 'Reconectar'}</button>
        <button type="button" class="btn btn-ghost mt367-perigo" ${ocupado ? 'disabled' : ''} onclick="mt367IaExcluirConfirma()">${svg('lixo')}Excluir chave</button>
      </div>
      <small class="mt367-nota">Desconectar pausa o envio e mantém a chave guardada. Excluir apaga a chave e o consumo deste aparelho.</small>
    </div>`;
  }
  function permissoesHtml(e){
    const on = new Set(e.permissoes || []);
    return `<div class="mt367-bloco"><div class="mt367-tit">O que a IA pode ver</div>
      <p class="mt367-nota">Vai só um resumo preparado pelo MetaTreino, de cada assunto ligado. Nunca vão o seu e-mail, o seu nome, fotos, a comunidade ou dados de outras pessoas.</p>
      ${M().ASSUNTOS.map(([k, t, d]) => `<label class="mt367-perm"><span><b>${esc(t)}</b><small>${esc(d)}</small></span>
        <input type="checkbox" class="mt367-sw" ${on.has(k) ? 'checked' : ''} ${ocupado ? 'disabled' : ''} onchange="mt367IaPermissao('${k}', this.checked)" aria-label="${esc(t)}"></label>`).join('')}
      <button type="button" class="btn btn-ghost btn-block" onclick="mt367IaPrevia()">Ver o que vai ser enviado</button></div>`;
  }
  // ---------------- RC 36.13: orçamento interno × consumo no provedor ----------------
  // Endereços e orientações de cada provedor. Só páginas oficiais; o app não lê nada delas.
  const PAINEL = {
    gemini: { consumo:'https://aistudio.google.com/', limite:'https://aistudio.google.com/', auto:false, semAuto:'O Gemini não oferece uma consulta oficial de gasto ou saldo com a chave do aluno. Por isso o app não mostra valores do provedor.',
      onde:[
        ['Consumo', 'No Google AI Studio, entre na conta da chave e abra Dashboard › Usage.'],
        ['Créditos ou saldo', 'Na página Billing do AI Studio. No plano pré-pago, o uso é descontado dos créditos quase em tempo real.'],
        ['Gastos', 'Aba Spend do AI Studio (o detalhe da fatura fica na conta de faturamento do Google Cloud).'],
        ['Limite de gasto', 'Aba Spend › Monthly spend cap: define um teto mensal em dólares por projeto. O Google avisa que o teto pode levar cerca de 10 minutos para valer.'],
        ['Plano gratuito', 'Sem faturamento ligado, não há cobrança: quando a cota gratuita acaba, o Gemini só para de responder até a cota renovar.']] },
    openai: { consumo:'https://platform.openai.com/usage', limite:'https://platform.openai.com/settings/organization/limits', auto:false, semAuto:'O OpenAI só libera uso e gastos por API com uma chave administrativa da organização, que o MetaTreino não pede nem guarda. Por isso o app não mostra valores do provedor.',
      onde:[
        ['Consumo', 'platform.openai.com › Usage: tokens e pedidos por dia, por modelo e por chave.'],
        ['Créditos ou saldo', 'Settings › Billing: saldo pré-pago e recarga automática.'],
        ['Gastos', 'Na mesma página de Usage aparece o gasto em dólares do período.'],
        ['Limite de gasto', 'Settings › Organization › Limits › Spend: limite mensal e, se quiser, "Enforce a hard limit" para a API parar de responder ao chegar nele.'],
        ['Atenção', 'Assinatura do ChatGPT não inclui crédito de API: a cobrança da API é separada.']] },
    anthropic: { consumo:'https://platform.claude.com/spending', limite:'https://platform.claude.com/settings/spend-limits', auto:false, semAuto:'O Claude só libera uso e gastos por API com uma chave administrativa (Admin API), que o MetaTreino não pede nem guarda. Por isso o app não mostra valores do provedor.',
      onde:[
        ['Consumo', 'Claude Console › Spending & usage › API usage: tokens por dia e por modelo.'],
        ['Créditos ou saldo', 'Spending & usage › Billing: créditos comprados e recarga automática.'],
        ['Gastos', 'Spending & usage › Overview e Cost: quanto foi gasto no mês.'],
        ['Limite de gasto', 'Spending & usage › Spend limits: limite mensal da organização e avisos por e-mail.'],
        ['Atenção', 'Assinatura Claude Pro/Max não inclui crédito de API: a API é cobrada à parte, no Console.']] },
    deepseek: { consumo:'https://platform.deepseek.com/', limite:'https://platform.deepseek.com/top_up', auto:true,
      onde:[
        ['Consumo', 'platform.deepseek.com › Usage: tokens e gasto por dia.'],
        ['Créditos ou saldo', 'O saldo aparece no topo do painel. Neste app dá para consultar com o botão "Consultar saldo agora" (consulta oficial do DeepSeek).'],
        ['Gastos', 'Billing: recargas e lançamentos. O saldo concedido (bônus) pode expirar; o recarregado não expira.'],
        ['Limite de gasto', 'O DeepSeek é pré-pago e não tem limite mensal: o gasto máximo é o que você recarregar em Top up. Quando o saldo acaba, a API para.']] }
  };
  const dec = v => String(v).replace('.', ',');
  let saldo = null;        // { provedor, ... } lido do provedor a pedido; nunca gravado
  function limitesHtml(e){
    const l = e.limites || {}, u = e.consumo || {};
    const usadas = +u.req || 0, lim = l.porMes == null ? null : +l.porMes;
    const pct = lim ? Math.min(100, Math.round(usadas / lim * 100)) : 0;
    const nivel = !lim ? '' : pct >= 100 ? 'cheio' : pct >= 85 ? 'alto' : pct >= 70 ? 'medio' : '';
    const al = new Set(Array.isArray(l.alertas) ? l.alertas : [70, 85, 100]);
    const passo = (campo, v, min, max, rot, uni, d) => `<div class="mt367-passo"><span><b>${rot}</b></span><div><button type="button" aria-label="Diminuir ${rot}" ${ocupado ? 'disabled' : ''} onclick="mt367IaLimite('${campo}', ${Math.max(min, v - d)})">−</button><output>${v} ${uni}</output><button type="button" aria-label="Aumentar ${rot}" ${ocupado ? 'disabled' : ''} onclick="mt367IaLimite('${campo}', ${Math.min(max, v + d)})">+</button></div></div>`;
    const passoMes = lim ? (lim < 100 ? 10 : lim < 1000 ? 50 : 500) : 50;
    return `<div class="mt367-bloco mt313-int"><div class="mt367-tit">Orçamento interno do MetaTreino</div>
      <p class="mt367-nota">Controle deste app, contado neste aparelho em mensagens respondidas. Não é dinheiro e não limita o gasto na conta do provedor.</p>
      ${lim ? `<div class="mt313-num"><div><b>${milhar(usadas)}</b><small>usadas no mês</small></div><div><b>${milhar(Math.max(0, lim - usadas))}</b><small>restantes</small></div><div><b>${milhar(lim)}</b><small>limite mensal</small></div></div>
      <div class="mt313-barra ${nivel}" role="progressbar" aria-label="Limite mensal usado" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pct}"><i style="width:${pct}%"></i></div>
      <small class="mt367-nota">${pct}% do limite mensal${pct >= 100 ? ' · conversa pausada até o mês que vem; o resto do app continua igual' : ''}</small>`
      : `<div class="mt313-num"><div><b>${milhar(usadas)}</b><small>usadas no mês</small></div><div><b>—</b><small>sem limite mensal</small></div></div>`}
      ${lim ? passo('porMes', lim, 10, 10000, 'Limite mensal', 'msg', passoMes) : ''}
      <button type="button" class="mt367-link" ${ocupado ? 'disabled' : ''} onclick="mt367IaLimite('porMes', ${lim ? 'null' : 300})">${lim ? 'Tirar o limite mensal' : 'Definir limite mensal (300 mensagens)'}</button>
      ${lim ? `<div class="mt313-sub">Avisar quando chegar em</div>
      <div class="mt313-alertas">${[70, 85, 100].map(a => `<label><input type="checkbox" ${al.has(a) ? 'checked' : ''} ${ocupado ? 'disabled' : ''} onchange="mt367IaAlerta(${a}, this.checked)"> ${a}%</label>`).join('')}</div>` : ''}
      <div class="mt313-sub">Ritmo</div>
      ${passo('porMinuto', +l.porMinuto || 5, 1, 20, 'Por minuto', 'msg', 1)}
      ${passo('porDia', +l.porDia || 50, 10, 500, 'Por dia', 'msg', 10)}
      <small class="mt367-nota">Ao chegar em um limite, só a conversa com a IA pausa. Os avisos são do MetaTreino e não garantem limite de gasto no provedor.</small></div>`;
  }
  // RC 36.43: por que a IA falhou (antes só aparecia o total, e o motivo se perdia)
  const MOTIVO = { limite_provedor:'Limite por minuto do provedor', cota_diaria:'Cota diária do modelo acabou', modelo_sem_cota:'Modelo sem cota para a sua chave', sem_credito:'Conta sem crédito no provedor',
    provedor_indisponivel:'Provedor sobrecarregado ou fora do ar', tempo:'Provedor demorou demais', offline:'Sem internet', bloqueado_navegador:'Conexão com o provedor falhou', chave_invalida:'Chave recusada',
    modelo_inexistente:'Modelo indisponível', resposta_vazia:'Resposta sem texto', resposta_cortada:'Resposta interrompida no meio', bloqueado_pelo_provedor:'Bloqueada pelas regras do provedor', regiao:'Provedor não atende a região', pedido_recusado:'Pedido recusado pelo provedor' };
  window.MT_IA_MOTIVO = MOTIVO;
  function motivosHtml(u){
    const L = o => Object.entries(o || {}).filter(x => x[1] > 0).sort((a, b) => b[1] - a[1]), M = L(u.motivos), C = L(u.contornadas);
    const semMotivo = Math.max(0, (+u.erros || 0) - M.reduce((s, x) => s + x[1], 0)), nome = c => esc(MOTIVO[c] || 'Outro (' + c + ')');
    if(!M.length && !C.length && !semMotivo) return '';
    const li = (x, y) => `<div class="mt313-prov"><span>${x}</span><b>${milhar(y)}</b></div>`, ue = u.ultimoErro;
    return `<details class="mt313-onde" id="mt3643-motivos"><summary>Por que falhou</summary>
      ${M.map(([c, n]) => li(nome(c), n)).join('')}${semMotivo ? li('Sem motivo registrado (antes da RC 36.43)', semMotivo) : ''}
      ${ue && ue.em ? `<small class="mt367-nota">Última falha: ${esc(quando(ue.em))} · ${nome(ue.codigo)}${ue.http ? ' (código ' + (+ue.http) + (ue.detalhe ? ', ' + esc(ue.detalhe) : '') + ')' : ''}.</small>` : ''}
      ${C.length ? `<div class="mt313-sub">Respondidas depois de uma falha</div>${C.map(([c, n]) => li(nome(c), n)).join('')}<small class="mt367-nota">Nestas, o app tentou de novo ou usou outro modelo e conseguiu responder.</small>` : ''}</details>`;
  }
  function consumoHtml(e){
    const u = e.consumo || {};
    const mes = new Date().toLocaleDateString('pt-BR', { month:'long' });
    const pv = e.provedor, P = PAINEL[pv], nome = nomeProv(pv);
    const sd = saldo && saldo.provedor === pv ? saldo : null;
    let saldoHtml = '';
    if(P && P.auto){
      saldoHtml = sd && sd.erro ? `<div class="mt367-aviso erro" role="alert">${esc(sd.erro)}</div>`
        : sd && sd.automatico ? `<div class="mt313-saldo" role="status"><b>${sd.saldos.length ? sd.saldos.map(b => esc(dec(b.total) + ' ' + b.moeda)).join(' · ') : (sd.disponivel ? 'Com saldo' : 'Sem saldo')}</b>
            <small>Saldo informado pelo ${esc(nome)} em ${esc(quando(sd.em))}${sd.saldos.length ? ' · recarregado ' + esc(sd.saldos.map(b => dec(b.recarregado) + ' ' + b.moeda).join(', ')) + ' · bônus ' + esc(sd.saldos.map(b => dec(b.concedido) + ' ' + b.moeda).join(', ')) : ''}. ${sd.disponivel ? 'A conta pode fazer chamadas.' : 'A conta está sem saldo para chamadas.'} Saldo não é o gasto do mês: o gasto fica no painel.</small></div>`
        : '';
      saldoHtml += `<button type="button" class="btn btn-ghost btn-block" ${ocupado ? 'disabled' : ''} onclick="mt367IaSaldo()">${ocupado === 'saldo' ? 'Consultando…' : 'Consultar saldo agora'}</button>
        <small class="mt367-nota">Consulta oficial do ${esc(nome)} feita com a sua chave, direto deste aparelho. O resultado não é guardado.</small>`;
    } else {
      saldoHtml = `<p class="mt313-sem">Consulte seu consumo diretamente na plataforma do provedor.</p>
        <small class="mt367-nota">${esc((P && P.semAuto) || 'Este provedor não oferece uma consulta oficial de gasto com a chave do aluno.')}</small>`;
    }
    return `<div class="mt367-bloco"><div class="mt367-tit">Uso contado pelo MetaTreino em ${esc(mes)}</div>
      <div class="mt367-grade">
        <div><b>${milhar(u.req)}</b><small>mensagens</small></div>
        <div><b>${milhar(u.entrada)}</b><small>tokens enviados</small></div>
        <div><b>${milhar(u.saida)}</b><small>tokens recebidos</small></div>
        <div><b>${milhar(u.erros)}</b><small>erros</small></div></div>
      ${motivosHtml(u)}
      <p class="mt367-nota">Último uso: ${esc(quando(e.ultimoUso))}. Contagem deste aparelho, informada pelo provedor em cada resposta. O app não calcula valor em dinheiro.</p></div>
    <div class="mt367-bloco"><div class="mt367-tit">Consumo real no provedor</div>
      <div class="mt313-prov"><span>Provedor</span><b>${esc(nome)}</b></div>
      ${saldoHtml}
      ${P ? `<button type="button" class="btn btn-primary btn-block" onclick="mt367IaPainel('consumo')">Consultar consumo no provedor</button>
      <button type="button" class="btn btn-ghost btn-block" onclick="mt367IaPainel('limite')">${pv === 'deepseek' ? 'Recarregar créditos (controla o gasto)' : 'Configurar limite de cobrança'}</button>
      <details class="mt313-onde"><summary>Onde encontrar no ${esc(nome)}</summary>
        <dl>${P.onde.map(([t, d]) => `<dt>${esc(t)}</dt><dd>${esc(d)}</dd>`).join('')}</dl></details>
      <small class="mt367-nota">Créditos são o dinheiro já colocado na conta; faturamento é o que o provedor cobra pelo uso. Os valores que contam são sempre os do painel do provedor.</small>` : ''}</div>`;
  }
  window.mt367IaPainel = function(tipo){
    const e = M().estado, P = e && PAINEL[e.provedor]; if(!P) return;
    const url = tipo === 'limite' ? P.limite : P.consumo;
    try{ window.open(url, '_blank', 'noopener'); }catch(x){ location.href = url; }
  };
  window.mt367IaSaldo = async function(){
    const e = M().estado; if(!e) return;
    ocupado = 'saldo'; desenhar();
    try{ saldo = await M().api('GET', '/ia/saldo', null, 25000); }
    catch(err){ saldo = { provedor: e.provedor, erro: (err && err.codigo === 'bloqueado_navegador')
      ? 'O ' + nomeProv(e.provedor) + ' não permitiu a consulta direto do app. Veja o saldo no painel do provedor.' : ((err && err.message) || 'Não foi possível consultar o saldo agora.') + ' Veja o saldo no painel do provedor.' }; }
    ocupado = ''; desenhar();
  };
  window.mt367IaAlerta = function(pct, on){
    const l = ((M().estado || {}).limites || {});
    const atual = new Set(Array.isArray(l.alertas) ? l.alertas : [70, 85, 100]);
    on ? atual.add(pct) : atual.delete(pct);
    return chamar('lim', () => M().api('POST', '/ia/limites', { alertas: [...atual] }), 'Avisos salvos.');
  };
  window.mt367PainelProvedor = id => PAINEL[id] || null;

  // ---------------- ações ----------------
  async function chamar(rotulo, fn, msgOk){
    ocupado = rotulo; aviso = null; desenhar();
    try{ const r = await fn(); M().aplicarEstado(r); if(msgOk) aviso = { tipo:'ok', txt: typeof msgOk === 'function' ? msgOk(r) : msgOk }; return r; }
    catch(err){ aviso = { tipo:'erro', txt: err.message || 'Não deu certo.' }; return null; }
    finally{ ocupado = ''; desenhar(); }
  }
  window.mt367IaRecarregar = async function(){ desenhar(); await M().carregar(); desenhar(); };
  window.mt367IaCampo = function(){ const i = $id('mt367-chave'), b = $id('mt367-conectar'); if(b) b.disabled = !i || i.value.trim().length < 20 || !!ocupado; };
  window.mt367IaVer = function(){ const i = $id('mt367-chave'); if(i) i.type = i.type === 'password' ? 'text' : 'password'; };
  window.mt367IaColar = async function(){
    const i = $id('mt367-chave'); if(!i) return;
    try{ const t = await navigator.clipboard.readText(); i.value = String(t || '').trim(); window.mt367IaCampo(); }
    catch(e){ i.focus(); try{ toast('Toque no campo e use "Colar" do teclado.'); }catch(x){} }
  };
  window.mt367IaConectar = async function(){
    const i = $id('mt367-chave'); if(!i) return;
    const chave = i.value.trim();
    if(chave.length < 20){ aviso = { tipo:'erro', txt:'Isso não parece uma chave de API. Copie a chave inteira.' }; return desenhar(); }
    ocupado = 'conectar'; aviso = null;
    const b = $id('mt367-conectar'); if(b){ b.disabled = true; b.textContent = 'Testando a chave…'; }
    i.disabled = true;
    let r = null, erro = null;
    try{ r = await M().api('POST', '/ia/conectar', { provedor: escolhido, chave }, 45000); }
    catch(e){ erro = e; }
    // a chave sai da tela e da memória da página em qualquer caso de sucesso
    if(r){
      i.value = '';
      const antes = new Set(((M().estado && M().estado.permissoes) || []));
      M().aplicarEstado(r); trocando = false;
      // primeira conexão: os quatro assuntos começam ligados, e a prévia aparece antes do primeiro envio
      if(!(r.permissoes || []).length && !antes.size){ try{ M().aplicarEstado(await M().api('POST', '/ia/permissoes', { assuntos: M().ASSUNTOS.map(a => a[0]) })); }catch(e){} }
      aviso = { tipo:'ok', txt:'Conectado com ' + nomeProv(r.provedor) + '. A aba Conversar já está na central.' };
    } else { aviso = { tipo:'erro', txt: erro.message }; }
    ocupado = ''; desenhar();
    if(!r){ const n = $id('mt367-chave'); if(n) n.value = chave; window.mt367IaCampo(); }   // deixa corrigir sem redigitar
    try{ if(typeof window.mt36Sino === 'function') window.mt36Sino(); }catch(e){}
  };
  window.mt367IaTestar = () => chamar('testar', () => M().api('POST', '/ia/modelos', {}), r => r && r.trocouModelo
    ? 'Conexão funcionando. O modelo ' + nomeModelo(r, r.trocouModelo.de) + ' não respondeu com a sua chave, então passei a usar o ' + nomeModelo(r, r.trocouModelo.para) + '.'
    : 'Conexão funcionando: o modelo respondeu de verdade.');
  function nomeModelo(e, id){ return ((e.modelos || []).find(m => m.id === id) || {}).nome || id; }
  window.mt367IaTrocar = function(on){ trocando = !!on; aviso = null; if(on) escolhido = (M().estado && M().estado.provedor) || escolhido; desenhar(); if(on) setTimeout(() => { const i = $id('mt367-chave'); if(i) i.focus(); }, 50); };
  window.mt367IaAtivar = ativo => chamar('ativar', () => M().api('POST', '/ia/ativar', { ativo }), ativo ? 'IA reconectada.' : 'IA desconectada. A aba Conversar saiu da central até você reconectar.');
  window.mt367IaExcluirConfirma = function(){
    folha(`<h3>Excluir a chave?</h3><p>A chave cifrada, o consumo e o acompanhamento automático são apagados deste aparelho e a aba Conversar some. As conversas guardadas neste aparelho continuam aqui até você apagá-las.</p>
      <button type="button" class="btn btn-primary btn-block mt367-perigo-cheio" onclick="mt367IaExcluir()">Excluir chave</button>
      <button type="button" class="btn btn-ghost btn-block" style="margin-top:8px" onclick="closeModal()">Cancelar</button>`);
  };
  window.mt367IaExcluir = async function(){
    try{ closeModal(); }catch(e){}
    ocupado = 'excluir'; aviso = null; desenhar();
    try{ await M().api('DELETE', '/ia/chave'); M().aplicarEstado({ conectado:false, salvo:false }); M().estado = null; trocando = false; aviso = { tipo:'ok', txt:'Chave excluída. O Meta Assistente segue no modo local.' }; }
    catch(e){ aviso = { tipo:'erro', txt: e.message }; }
    ocupado = ''; await M().carregar(); desenhar();
  };
  window.mt367IaPermissao = async function(k, on){
    const atual = new Set((M().estado && M().estado.permissoes) || []);
    on ? atual.add(k) : atual.delete(k);
    const r = await chamar('perm', () => M().api('POST', '/ia/permissoes', { assuntos: [...atual] }));
    // desligar tira o assunto da autorização: ligar de novo mostra a prévia outra vez
    if(r && !on && state.iaConsent && Array.isArray(state.iaConsent.assuntos)){ state.iaConsent.assuntos = state.iaConsent.assuntos.filter(a => a !== k); try{ saveData(); }catch(e){} }
    // mudança relevante: assunto novo ligado → mostra o que passa a ser enviado
    if(r && on && M().precisaConsentir()) window.mt367IaPrevia();
  };
  window.mt367IaLimite = function(campo, v){ const b = {}; b[campo] = v; return chamar('lim', () => M().api('POST', '/ia/limites', b), 'Limite salvo.'); };

  // ---------------- folhas (provedor, tutorial, modelos, prévia) ----------------
  function folha(html, cls){
    const mi = $id('modal-inner'), mb = $id('modal-back'); if(!mi || !mb) return;
    mi.innerHTML = `<div class="mt367-folha ${cls || ''}">${html}</div>`;
    mi.dataset.tela = 'mt367-folha'; mb.classList.add('on'); mi.scrollTop = 0;
  }
  window.mt367IaEscolherProvedor = function(){
    folha(`<h3>Provedor</h3><p>Escolha onde está (ou vai estar) a sua conta de API.</p>
      ${M().provedores.map(p => `<button type="button" class="mt367-opc ${p.id === escolhido ? 'on' : ''}" onclick="mt367IaProvedor('${esc(p.id)}')"><span><b>${esc(p.nome)}</b><small>${esc(p.empresa)} · ${p.nivelGratuito ? 'tem nível gratuito' : 'exige créditos na conta'}</small></span>${p.id === escolhido ? '<i aria-label="escolhido">✓</i>' : ''}</button>`).join('')}
      <button type="button" class="btn btn-ghost btn-block" onclick="closeModal()">Fechar</button>`);
  };
  window.mt367IaProvedor = function(id){ escolhido = id; aviso = null; try{ closeModal(); }catch(e){} desenhar(); };
  window.mt367IaTutorial = function(id){
    const p = M().provedor(id); if(!p) return;
    folha(`<h3>Como obter a chave do ${esc(p.nome)}</h3><p>${p.nivelGratuito ? 'Leva uns 2 minutos e o nível gratuito costuma bastar.' : 'Leva uns 5 minutos. Esta API é paga por uso: é preciso adicionar crédito na conta.'}</p>
      <ol class="mt367-passos">${(p.tutorial.passos || []).map(t => `<li>${esc(t)}</li>`).join('')}</ol>
      <p class="mt367-nota">Nunca mande a chave por mensagem para ninguém, nem para o suporte. Se ela vazar, apague-a na página do provedor e gere outra.</p>
      <button type="button" class="btn btn-primary btn-block" onclick="window.open('${esc(p.tutorial.url)}','_blank','noopener')">Abrir a página do ${esc(p.nome)}</button>
      <button type="button" class="btn btn-ghost btn-block" style="margin-top:8px" onclick="closeModal()">Voltar</button>`);
  };
  window.mt367IaModelos = function(){
    const e = M().estado; if(!e) return;
    const grupos = ['rapido', 'equilibrado', 'caprichado'].map(g => [g, (e.modelos || []).filter(m => (m.perfil || 'equilibrado') === g)]).filter(([, l]) => l.length);
    folha(`<h3>Modelo do ${esc(nomeProv(e.provedor))}</h3><p>A lista vem do próprio provedor. Ao escolher, o app testa o modelo com a sua chave antes de trocar. Modelos maiores gastam mais.</p>
      ${grupos.map(([g, l]) => `<div class="mt367-grupo">${esc(PERFIS[g][0])} <small>${esc(PERFIS[g][1])}</small></div>` + l.map(m => `<button type="button" class="mt367-opc ${m.id === e.modelo ? 'on' : ''}" onclick="mt367IaModelo('${esc(m.id)}')"><span><b>${esc(m.nome || m.id)}</b><small>${esc(m.id)}${e.ruins && e.ruins[m.id] ? ' · não respondeu com a sua chave' : ''}</small></span>${m.id === e.modelo ? '<i aria-label="escolhido">✓</i>' : ''}</button>`).join('')).join('')}
      <button type="button" class="btn btn-ghost btn-block" onclick="closeModal();mt367IaTestar()">Atualizar a lista com o provedor</button>
      <button type="button" class="btn btn-ghost btn-block" style="margin-top:8px" onclick="closeModal()">Fechar</button>`);
  };
  window.mt367IaModelo = function(id){ try{ closeModal(); }catch(e){} return chamar('modelo', () => M().api('POST', '/ia/modelo', { modelo: id }), 'Modelo trocado e testado: ele respondeu com a sua chave.'); };

  // prévia: exatamente o resumo que sai do aparelho (o mesmo objeto do envio)
  window.mt367IaPrevia = function(opc){
    const o = opc || {};
    const ctx = window.mtIaContexto(o.cartao || null);
    const linhas = M().resumoLegivel(ctx);
    const assuntos = ((M().estado && M().estado.permissoes) || []).map(k => (M().ASSUNTOS.find(a => a[0] === k) || [k, k])[1]);
    const precisa = M().precisaConsentir();
    folha(`<h3>O que vai ser enviado</h3>
      <p>Junto com cada pergunta vai este resumo, preparado pelo MetaTreino. ${assuntos.length ? 'Assuntos ligados: <b>' + esc(assuntos.join(', ')) + '</b>.' : 'Nenhum assunto ligado: só a pergunta e o perfil básico.'}</p>
      <div class="mt367-previa" tabindex="0" aria-label="Resumo enviado">${linhas.map(l => `<div style="padding-left:${l.nivel * 12}px">${l.t ? '<b>' + esc(l.t) + '</b>' + (l.v ? ': ' : '') : '· '}${esc(l.v)}</div>`).join('')}</div>
      <p class="mt367-nota">Não vão: e-mail, nome, foto, peso, comunidade, conversas guardadas neste aparelho ou dados de outras pessoas. A IA não muda nada no app: qualquer sugestão de mudança passa pela sua confirmação.</p>
      ${precisa || o.paraEnviar ? `<button type="button" class="btn btn-primary btn-block" onclick="mt367IaConsentir()">Autorizar o envio</button><button type="button" class="btn btn-ghost btn-block" style="margin-top:8px" onclick="closeModal()">Agora não</button>`
        : `<button type="button" class="btn btn-ghost btn-block" onclick="closeModal()">Fechar</button>`}`);
    window.__mt367AposConsentir = o.depois || null;
  };
  window.mt367IaConsentir = function(){
    M().consentir();
    const depois = window.__mt367AposConsentir; window.__mt367AposConsentir = null;
    try{ closeModal(); }catch(e){}
    if(typeof depois === 'function') setTimeout(depois, 30); else try{ toast('Envio autorizado.'); }catch(e){}
  };

  // a seção abre → desenha e confere o que está guardado no aparelho
  function abriu(){
    if(!lista()) return;
    if(!M().estado || Date.now() - (M().__visto || 0) > 30000){ M().__visto = Date.now(); desenhar(); M().carregar().then(desenhar); M().carregarCatalogo().then(desenhar); }
    else { desenhar(); M().carregar().then(desenhar); }   // RC 36.13: o consumo é lido do aparelho (sem rede) e sempre aparece atualizado
  }
  window.mt367IaTela = abriu;
  if(typeof mtGancho === 'function') try{ mtGancho('cfgIr', { depois(k){ if(k === 'ia') abriu(); } }); mtGancho('pfVista', { depois(v){ if(v === 'cfg' && !M().estado) try{ M().carregar(); }catch(e){} } }); }catch(e){}
  window.addEventListener('popstate', () => setTimeout(() => { try{ const s = $id('cfg-s-ia'); if(s && !s.hidden) abriu(); }catch(e){} }, 0));

  if(!$id('rc367-ia-css')){
    const s = document.createElement('style'); s.id = 'rc367-ia-css';
    s.textContent = `
.mt367-caixa{display:flex;flex-direction:column;gap:12px}
.mt313-num{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin:6px 0 8px}.mt313-num div{background:var(--surface-2,rgba(255,255,255,.04));border:1px solid var(--border);border-radius:12px;padding:10px}.mt313-num b{display:block;font-size:20px}.mt313-num small{color:var(--text-mute);font-size:12px}
.mt313-barra{height:10px;border-radius:99px;background:var(--surface-2,rgba(255,255,255,.06));overflow:hidden;margin:2px 0 6px}.mt313-barra i{display:block;height:100%;background:var(--accent,#d9b86c);border-radius:99px;transition:width .3s}.mt313-barra.medio i{background:#e5b85c}.mt313-barra.alto i{background:#e8904f}.mt313-barra.cheio i{background:#e06b5f}
.mt313-sub{font-size:12px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:var(--text-mute);margin:12px 0 4px}
.mt313-alertas{display:flex;gap:16px;flex-wrap:wrap}.mt313-alertas label{display:flex;align-items:center;gap:6px;font-size:16px;min-height:40px}.mt313-alertas input{width:20px;height:20px;accent-color:var(--accent,#d9b86c)}
.mt313-prov{display:flex;justify-content:space-between;align-items:center;padding:6px 0 10px;border-bottom:1px solid var(--border);margin-bottom:10px}.mt313-prov span{color:var(--text-mute)}
.mt313-sem{font-weight:600;margin:4px 0 2px}
.mt313-saldo{border:1px solid var(--border);border-radius:12px;padding:10px 12px;margin-bottom:8px}.mt313-saldo b{display:block;font-size:20px}.mt313-saldo small{color:var(--text-dim);font-size:12px;line-height:1.45}
.mt313-onde{margin-top:10px;border:1px solid var(--border);border-radius:12px;padding:8px 12px}.mt313-onde summary{cursor:pointer;font-weight:600;min-height:32px;display:flex;align-items:center}.mt313-onde dl{margin:6px 0 2px}.mt313-onde dt{font-weight:600;margin-top:8px}.mt313-onde dd{margin:2px 0 0;color:var(--text-dim);font-size:13px;line-height:1.45}
.mt367-bloco .btn+.btn{margin-top:8px}
.mt367-intro{font-size:14px;line-height:1.5;color:var(--text);padding:2px 2px 0}
.mt367-intro small{display:block;margin-top:6px;font-size:12px;color:var(--text-dim);line-height:1.45}
.mt367-ic{width:20px;height:20px;flex:0 0 20px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round;color:var(--primary)}
.mt367-ic-g{width:24px;height:24px;flex:0 0 24px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linejoin:round;color:var(--primary)}
.mt367-seta{width:18px;height:18px;flex:0 0 18px;fill:none;stroke:var(--text-mute);stroke-width:2;stroke-linecap:round;stroke-linejoin:round;margin-left:auto}
.mt367-status{display:flex;align-items:center;gap:12px;border:1px solid var(--border);border-radius:16px;padding:14px;background:var(--surface)}
.mt367-status b{display:block;font-size:16px;color:var(--text-strong)}.mt367-status small{display:block;font-size:12px;color:var(--text-dim);margin-top:2px;line-height:1.4}
.mt367-status>div{flex:1;min-width:0}
.mt367-ponto{width:12px;height:12px;border-radius:50%;background:var(--warn,#e0a63a);flex:0 0 12px}.mt367-ponto.ok{background:var(--ok,#3fb27f)}
.mt367-bloco{border:1px solid var(--border);border-radius:16px;padding:12px 14px;background:var(--surface);display:flex;flex-direction:column;gap:10px}
.mt367-tit{font-size:12px;font-weight:800;letter-spacing:.06em;text-transform:uppercase;color:var(--text-mute)}
.mt367-linha{display:flex;align-items:center;gap:12px;width:100%;background:none;border:0;padding:6px 0;color:var(--text);font:inherit;text-align:left;cursor:pointer}
.mt367-linha.estatica{cursor:default}
.mt367-linha>span{flex:1;min-width:0;display:flex;flex-direction:column}
.mt367-linha small{font-size:12px;color:var(--text-mute)}.mt367-linha b{font-size:16px;color:var(--text-strong);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.mt367-linha i{font-style:normal;font-size:12px;color:var(--text-dim)}
.mt367-mascara{letter-spacing:.08em;font-variant-numeric:tabular-nums}
.mt367-campo{display:flex;align-items:center;gap:8px;border:1px solid var(--border);border-radius:16px;padding:6px 6px 6px 12px;background:var(--bg)}
.mt367-campo input{flex:1;min-width:0;border:0;background:transparent;color:var(--text);font:inherit;font-size:16px;padding:8px 0;outline:none}
.mt367-mini{display:inline-flex;align-items:center;gap:4px;border:0;background:none;color:var(--text-dim);font:inherit;font-size:13px;padding:8px;cursor:pointer;border-radius:12px}
.mt367-colar{background:color-mix(in srgb,var(--primary) 14%,transparent);color:var(--primary);font-weight:700}
.mt367-link{display:inline-flex;align-items:center;gap:6px;background:none;border:0;padding:2px 0;color:var(--primary);font:inherit;font-size:14px;font-weight:600;cursor:pointer;text-align:left}
.mt367-nota{font-size:12px;color:var(--text-mute);line-height:1.45;margin:0}
.mt367-acoes{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.mt367-acoes .btn{padding:10px 8px;font-size:13px;display:inline-flex;align-items:center;justify-content:center;gap:6px}
.mt367-perigo{color:var(--danger,#e5484d)!important}.mt367-perigo .mt367-ic{color:var(--danger,#e5484d)}
.mt367-perigo-cheio{background:var(--danger,#e5484d)!important;border-color:var(--danger,#e5484d)!important;color:#fff!important}
.mt367-aviso{border-radius:12px;padding:10px 12px;font-size:13px;line-height:1.45}
.mt367-aviso.ok{background:color-mix(in srgb,var(--ok,#3fb27f) 14%,var(--surface));border:1px solid color-mix(in srgb,var(--ok,#3fb27f) 45%,var(--border))}
.mt367-aviso.erro{background:color-mix(in srgb,var(--danger,#e5484d) 12%,var(--surface));border:1px solid color-mix(in srgb,var(--danger,#e5484d) 45%,var(--border))}
.mt367-perm{display:flex;align-items:center;gap:12px;padding:4px 0;cursor:pointer}
.mt367-perm>span{flex:1;min-width:0}.mt367-perm b{display:block;font-size:14px;color:var(--text)}.mt367-perm small{display:block;font-size:12px;color:var(--text-mute);line-height:1.4}
.mt367-perm.desligado{opacity:.55;cursor:default}
.mt367-sw{appearance:none;-webkit-appearance:none;width:44px;height:26px;flex:0 0 44px;border-radius:12px;background:var(--border-strong,var(--border));position:relative;cursor:pointer;transition:background .2s}
.mt367-sw::after{content:'';position:absolute;top:3px;left:3px;width:20px;height:20px;border-radius:50%;background:#fff;transition:transform .2s}
.mt367-sw:checked{background:var(--cheio,var(--primary))}.mt367-sw:checked::after{transform:translateX(18px)}
.mt367-sw:disabled{cursor:default}
.mt367-passo{display:flex;align-items:center;gap:10px;justify-content:space-between}
.mt367-passo>span{flex:1;min-width:0}.mt367-passo b{display:block;font-size:14px;color:var(--text)}.mt367-passo small{display:block;font-size:12px;color:var(--text-mute);line-height:1.4}
.mt367-passo>div{display:flex;align-items:center;gap:6px;flex:0 0 auto}
.mt367-passo button{width:36px;height:36px;border-radius:50%;border:1px solid var(--border);background:var(--bg);color:var(--text);font-size:18px;cursor:pointer}
.mt367-passo output{min-width:64px;text-align:center;font-weight:700;font-size:14px;white-space:nowrap}
.mt367-orc{width:104px;border:1px solid var(--border);border-radius:12px;background:var(--bg);color:var(--text);font:inherit;font-size:16px;padding:8px}
.mt367-grade{display:grid;grid-template-columns:repeat(2,1fr);gap:8px}
.mt367-grade>div{border:1px solid var(--border);border-radius:12px;padding:10px}.mt367-grade b{display:block;font-size:18px;color:var(--text-strong)}.mt367-grade small{font-size:12px;color:var(--text-mute)}
.mt367-rodape{display:flex;gap:8px;align-items:flex-start;font-size:12px;color:var(--text-mute);line-height:1.45;margin:2px 2px 8px}
.mt367-carregando{font-size:13px;color:var(--text-dim)}
.mt367-folha h3{margin:0 0 6px}
.mt367-opc{display:flex;align-items:center;gap:10px;width:100%;border:1px solid var(--border);background:var(--surface);color:var(--text);border-radius:16px;padding:12px 14px;margin:0 0 8px;font:inherit;text-align:left;cursor:pointer}
.mt367-opc.on{border-color:var(--primary);box-shadow:0 0 0 1px var(--primary)}
.mt367-opc span{flex:1;min-width:0}.mt367-opc b{display:block;font-size:16px}.mt367-opc small{display:block;font-size:12px;color:var(--text-mute);overflow:hidden;text-overflow:ellipsis}
.mt367-opc i{font-style:normal;color:var(--primary);font-weight:800}
.mt367-grupo{font-size:12px;font-weight:800;letter-spacing:.05em;text-transform:uppercase;color:var(--text-mute);margin:12px 0 6px}.mt367-grupo small{text-transform:none;letter-spacing:0;font-weight:500}
.mt367-passos{margin:10px 0 12px;padding-left:22px;line-height:1.55;font-size:14px;color:var(--text)}.mt367-passos li{margin-bottom:6px}
.mt367-previa{max-height:44vh;overflow:auto;border:1px solid var(--border);border-radius:12px;padding:10px;background:var(--bg);font-size:12px;line-height:1.5;color:var(--text-dim);margin:8px 0}
.mt367-previa b{color:var(--text)}
`;
    document.head.appendChild(s);
  }
})();
