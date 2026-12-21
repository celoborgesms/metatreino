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
      L.innerHTML = `<div class="mt367-caixa">${intro()}<div class="mt367-status neutro">${svg('brilho', 'mt367-ic-g')}<div><b>Este navegador não permite guardar a chave com segurança</b><small>Abra o MetaTreino no Chrome atualizado, fora do modo anônimo. O Meta Assistente local continua completo, gratuito e funcionando sem internet.</small></div></div></div>`;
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
      ${conectada ? permissoesHtml(e) + limitesHtml(e) + consumoHtml(e) : ''}
      <p class="mt367-rodape">${svg('escudo')}A chave fica guardada cifrada só neste aparelho e vai direto do aparelho para o provedor. Ela não vai para o MetaTreino, o Firebase ou qualquer outro lugar, e não é mostrada de novo: aqui aparecem só os 4 últimos caracteres. Em outro celular, cole a chave de novo.</p>
    </div>`;
  }
  function intro(){
    return `<div class="mt367-intro"><b>Opcional.</b> Sem chave, o Meta Assistente continua completo e funciona sem internet. Com a sua chave, ele ganha a aba <b>Conversar</b> para perguntas livres sobre os seus treinos.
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
  function limitesHtml(e){
    const l = e.limites || {};
    const passo = (campo, v, min, max, rot, uni) => `<div class="mt367-passo"><span><b>${rot}</b></span><div><button type="button" aria-label="Diminuir ${rot}" ${ocupado ? 'disabled' : ''} onclick="mt367IaLimite('${campo}', ${Math.max(min, v - (campo === 'porDia' ? 10 : 1))})">−</button><output>${v} ${uni}</output><button type="button" aria-label="Aumentar ${rot}" ${ocupado ? 'disabled' : ''} onclick="mt367IaLimite('${campo}', ${Math.min(max, v + (campo === 'porDia' ? 10 : 1))})">+</button></div></div>`;
    return `<div class="mt367-bloco"><div class="mt367-tit">Limites de uso</div>
      ${passo('porMinuto', +l.porMinuto || 5, 1, 20, 'Por minuto', 'msg')}
      ${passo('porDia', +l.porDia || 50, 10, 500, 'Por dia', 'msg')}
      <div class="mt367-passo"><span><b>Orçamento do mês</b><small>Para travar gastos de verdade, defina um limite de gasto ou de crédito no site do provedor. O app não sabe o preço que ele cobra.</small></span>
        </div>
      <small class="mt367-nota">Os limites são contados neste aparelho. Ao chegar neles, a conversa pausa e o resto do app continua igual.</small></div>`;
  }
  function consumoHtml(e){
    const u = e.consumo || {};
    const custo = u.custo != null ? 'US$ ' + (typeof MTFmt !== 'undefined' ? MTFmt.num(u.custo, 4) : u.custo) + ' (estimado)' : 'sem estimativa de custo';
    const mes = new Date().toLocaleDateString('pt-BR', { month:'long' });
    return `<div class="mt367-bloco"><div class="mt367-tit">Consumo em ${esc(mes)}</div>
      <div class="mt367-grade">
        <div><b>${milhar(u.req)}</b><small>mensagens</small></div>
        <div><b>${milhar(u.entrada)}</b><small>tokens enviados</small></div>
        <div><b>${milhar(u.saida)}</b><small>tokens recebidos</small></div>
        <div><b>${milhar(u.erros)}</b><small>erros</small></div></div>
      <p class="mt367-nota">Último uso: ${esc(quando(e.ultimoUso))} · Custo: ${esc(custo)}. O valor real é o da fatura do provedor.</p></div>`;
  }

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
    folha(`<h3>Excluir a chave?</h3><p>A chave cifrada e o consumo são apagados deste aparelho e a aba Conversar some. As conversas guardadas neste aparelho continuam aqui até você apagá-las.</p>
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
    else desenhar();
  }
  window.mt367IaTela = abriu;
  if(typeof mtGancho === 'function') try{ mtGancho('cfgIr', { depois(k){ if(k === 'ia') setTimeout(abriu, 0); } }); }catch(e){}
  window.addEventListener('popstate', () => setTimeout(() => { try{ const s = $id('cfg-s-ia'); if(s && !s.hidden) abriu(); }catch(e){} }, 0));

  if(!$id('rc367-ia-css')){
    const s = document.createElement('style'); s.id = 'rc367-ia-css';
    s.textContent = `
.mt367-caixa{display:flex;flex-direction:column;gap:12px}
.mt367-intro{font-size:14px;line-height:1.5;color:var(--text);padding:2px 2px 0}
.mt367-intro small{display:block;margin-top:6px;font-size:12.5px;color:var(--text-dim);line-height:1.45}
.mt367-ic{width:20px;height:20px;flex:0 0 20px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round;color:var(--primary)}
.mt367-ic-g{width:24px;height:24px;flex:0 0 24px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linejoin:round;color:var(--primary)}
.mt367-seta{width:18px;height:18px;flex:0 0 18px;fill:none;stroke:var(--text-mute);stroke-width:2;stroke-linecap:round;stroke-linejoin:round;margin-left:auto}
.mt367-status{display:flex;align-items:center;gap:12px;border:1px solid var(--border);border-radius:16px;padding:14px;background:var(--surface)}
.mt367-status b{display:block;font-size:15px;color:var(--text-strong)}.mt367-status small{display:block;font-size:12.5px;color:var(--text-dim);margin-top:2px;line-height:1.4}
.mt367-status>div{flex:1;min-width:0}
.mt367-ponto{width:12px;height:12px;border-radius:50%;background:var(--warn,#e0a63a);flex:0 0 12px}.mt367-ponto.ok{background:var(--ok,#3fb27f)}
.mt367-bloco{border:1px solid var(--border);border-radius:16px;padding:12px 14px;background:var(--surface);display:flex;flex-direction:column;gap:10px}
.mt367-tit{font-size:12px;font-weight:800;letter-spacing:.06em;text-transform:uppercase;color:var(--text-mute)}
.mt367-linha{display:flex;align-items:center;gap:12px;width:100%;background:none;border:0;padding:6px 0;color:var(--text);font:inherit;text-align:left;cursor:pointer}
.mt367-linha.estatica{cursor:default}
.mt367-linha>span{flex:1;min-width:0;display:flex;flex-direction:column}
.mt367-linha small{font-size:12px;color:var(--text-mute)}.mt367-linha b{font-size:15.5px;color:var(--text-strong);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.mt367-linha i{font-style:normal;font-size:12.5px;color:var(--text-dim)}
.mt367-mascara{letter-spacing:.08em;font-variant-numeric:tabular-nums}
.mt367-campo{display:flex;align-items:center;gap:8px;border:1px solid var(--border);border-radius:14px;padding:6px 6px 6px 12px;background:var(--bg)}
.mt367-campo input{flex:1;min-width:0;border:0;background:transparent;color:var(--text);font:inherit;font-size:16px;padding:8px 0;outline:none}
.mt367-mini{display:inline-flex;align-items:center;gap:4px;border:0;background:none;color:var(--text-dim);font:inherit;font-size:13px;padding:8px;cursor:pointer;border-radius:10px}
.mt367-colar{background:color-mix(in srgb,var(--primary) 14%,transparent);color:var(--primary);font-weight:700}
.mt367-link{display:inline-flex;align-items:center;gap:6px;background:none;border:0;padding:2px 0;color:var(--primary);font:inherit;font-size:14px;font-weight:600;cursor:pointer;text-align:left}
.mt367-nota{font-size:12.5px;color:var(--text-mute);line-height:1.45;margin:0}
.mt367-acoes{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.mt367-acoes .btn{padding:10px 8px;font-size:13.5px;display:inline-flex;align-items:center;justify-content:center;gap:6px}
.mt367-perigo{color:var(--danger,#e5484d)!important}.mt367-perigo .mt367-ic{color:var(--danger,#e5484d)}
.mt367-perigo-cheio{background:var(--danger,#e5484d)!important;border-color:var(--danger,#e5484d)!important;color:#fff!important}
.mt367-aviso{border-radius:12px;padding:10px 12px;font-size:13.5px;line-height:1.45}
.mt367-aviso.ok{background:color-mix(in srgb,var(--ok,#3fb27f) 14%,var(--surface));border:1px solid color-mix(in srgb,var(--ok,#3fb27f) 45%,var(--border))}
.mt367-aviso.erro{background:color-mix(in srgb,var(--danger,#e5484d) 12%,var(--surface));border:1px solid color-mix(in srgb,var(--danger,#e5484d) 45%,var(--border))}
.mt367-perm{display:flex;align-items:center;gap:12px;padding:4px 0;cursor:pointer}
.mt367-perm>span{flex:1;min-width:0}.mt367-perm b{display:block;font-size:14.5px;color:var(--text)}.mt367-perm small{display:block;font-size:12px;color:var(--text-mute);line-height:1.4}
.mt367-perm.desligado{opacity:.55;cursor:default}
.mt367-sw{appearance:none;-webkit-appearance:none;width:44px;height:26px;flex:0 0 44px;border-radius:13px;background:var(--border-strong,var(--border));position:relative;cursor:pointer;transition:background .2s}
.mt367-sw::after{content:'';position:absolute;top:3px;left:3px;width:20px;height:20px;border-radius:50%;background:#fff;transition:transform .2s}
.mt367-sw:checked{background:var(--primary)}.mt367-sw:checked::after{transform:translateX(18px)}
.mt367-sw:disabled{cursor:default}
.mt367-passo{display:flex;align-items:center;gap:10px;justify-content:space-between}
.mt367-passo>span{flex:1;min-width:0}.mt367-passo b{display:block;font-size:14.5px;color:var(--text)}.mt367-passo small{display:block;font-size:12px;color:var(--text-mute);line-height:1.4}
.mt367-passo>div{display:flex;align-items:center;gap:6px;flex:0 0 auto}
.mt367-passo button{width:36px;height:36px;border-radius:50%;border:1px solid var(--border);background:var(--bg);color:var(--text);font-size:18px;cursor:pointer}
.mt367-passo output{min-width:64px;text-align:center;font-weight:700;font-size:14px;white-space:nowrap}
.mt367-orc{width:104px;border:1px solid var(--border);border-radius:10px;background:var(--bg);color:var(--text);font:inherit;font-size:16px;padding:8px}
.mt367-grade{display:grid;grid-template-columns:repeat(2,1fr);gap:8px}
.mt367-grade>div{border:1px solid var(--border);border-radius:12px;padding:10px}.mt367-grade b{display:block;font-size:18px;color:var(--text-strong)}.mt367-grade small{font-size:12px;color:var(--text-mute)}
.mt367-rodape{display:flex;gap:8px;align-items:flex-start;font-size:12.5px;color:var(--text-mute);line-height:1.45;margin:2px 2px 8px}
.mt367-carregando{font-size:13.5px;color:var(--text-dim)}
.mt367-folha h3{margin:0 0 6px}
.mt367-opc{display:flex;align-items:center;gap:10px;width:100%;border:1px solid var(--border);background:var(--surface);color:var(--text);border-radius:14px;padding:12px 14px;margin:0 0 8px;font:inherit;text-align:left;cursor:pointer}
.mt367-opc.on{border-color:var(--primary);box-shadow:0 0 0 1px var(--primary)}
.mt367-opc span{flex:1;min-width:0}.mt367-opc b{display:block;font-size:15px}.mt367-opc small{display:block;font-size:12px;color:var(--text-mute);overflow:hidden;text-overflow:ellipsis}
.mt367-opc i{font-style:normal;color:var(--primary);font-weight:800}
.mt367-grupo{font-size:12px;font-weight:800;letter-spacing:.05em;text-transform:uppercase;color:var(--text-mute);margin:12px 0 6px}.mt367-grupo small{text-transform:none;letter-spacing:0;font-weight:500}
.mt367-passos{margin:10px 0 12px;padding-left:22px;line-height:1.55;font-size:14.5px;color:var(--text)}.mt367-passos li{margin-bottom:6px}
.mt367-previa{max-height:44vh;overflow:auto;border:1px solid var(--border);border-radius:12px;padding:10px;background:var(--bg);font-size:12.5px;line-height:1.5;color:var(--text-dim);margin:8px 0}
.mt367-previa b{color:var(--text)}
`;
    document.head.appendChild(s);
  }
})();
