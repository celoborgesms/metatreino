
// ============================================================================================
// RC 32 (parte A) — VIBRAÇÃO + NOTIFICAÇÃO LOCAL + diagnóstico honesto.
//
// O que estava quebrado (auditoria RC31): responder "Não senti" no teste gravava
// mt_vib_ok='0' PARA SEMPRE. Os controles de vibração sumiam, o interruptor do Perfil
// continuava visível sem efeito real e não havia caminho visível de volta — a armadilha
// que deixou a vibração morta no aparelho do Marcelo e no da esposa.
//
// O que esta parte faz, sem editar o legado gigante (embrulha as funções existentes):
//  1. "Não senti" passa a valer por 30 dias (mt_vib_ok continua '0'/'1' — leitura antiga
//     intacta — e o instante do teste vai em mt_vib_ok_em). Registro antigo SEM instante
//     (quem já estava preso) é tratado como vencido: o reteste volta a ser oferecido já.
//     O botão de testar fica sempre visível na tela de som e o interruptor do Perfil
//     reflete o estado real (oferecer && preferência), nunca um controle enganoso.
//  2. Fim do descanso: notificação do sistema via service worker (showNotification,
//     tag 'mt-descanso') quando há permissão — pedida só num gesto, na tela de som.
//     Respeita "Sem vibrar" (mt_descanso_vibrar='0' desliga vibração E notificação).
//     Voltou ao app até 60 s depois do fim e ainda não foi avisado de verdade (página
//     escondida/suspensa): vibra/notifica uma vez, em vez de suprimir tudo como antes
//     (o núcleo só avisa se o atraso for < 15 s). Sem promessa de push: com o app
//     totalmente fechado não há garantia — o texto da tela diz isso.
//  3. Notificações internas da comunidade (RC31) espelhadas como notificação do sistema
//     com o app vivo e permissão concedida. Ponto de ligação: soc31NotifBadge() é
//     chamada de dentro do IIFE da parte C (fechamento), então embrulhar a versão
//     exportada em window NÃO intercepta a chamada interna. O observador seguro é
//     gancho em socRender (global, roda em toda renderização da comunidade) +
//     visibilitychange + uma checagem ao abrir o app, com freio de tempo e dedupe
//     persistente por id (tag 'mt-comunidade-<id>'). Só não lidas, nunca as próprias.
//  4. Diagnóstico na tela de som: permissão, último teste e orientações por aparelho.
//
// Núcleo puro (MT32VIB) testável em Node: testes/rc32-vibracao.test.js.
// ============================================================================================
const MT32VIB_VALIDADE_MS = 30 * 86400000;   // "não senti" vale 30 dias, não para sempre
const MT32VIB_JANELA_VOLTA_MS = 60000;       // voltou até 60 s depois do fim: ainda avisa
const MT32VIB_RECENTE_MS = 15000;            // janela em que o núcleo já vibra sozinho

// estado a partir do registro guardado. registro: '0' | '1' | null; em: ms do teste | null.
// -> 'sem-api' | 'ok' | 'nao-sentiu' | 'nao-testado'
// '0' sem instante = registro antigo (pré-RC32, sem validade): vencido, reteste oferecido.
function mt32VibEstado(temApi, registro, em, agora){
  if(!temApi) return 'sem-api';
  if(registro === '1') return 'ok';
  if(registro === '0'){
    const t = +em || 0;
    if(!t) return 'nao-testado';                       // preso no registro antigo: desarma já
    return ((agora == null ? Date.now() : agora) - t < MT32VIB_VALIDADE_MS) ? 'nao-sentiu' : 'nao-testado';
  }
  return 'nao-testado';
}
// o "não senti" guardado já venceu (ou é do formato antigo, sem instante)?
function mt32VibExpirado(registro, em, agora){
  if(registro !== '0') return false;
  const t = +em || 0;
  if(!t) return true;
  return ((agora == null ? Date.now() : agora) - t >= MT32VIB_VALIDADE_MS);
}
function mt32VibOferecer(estado){ return estado === 'ok' || estado === 'nao-testado'; }

// decisão do fim do descanso. atrasoMs = agora - horário em que o descanso acabou.
// O núcleo (restTermina) já vibra/toca se atraso < 15 s; aqui decidimos o resto sem duplicar:
//  - vibrarAgora: só na janela 15–60 s com a página visível (o núcleo suprimiu);
//  - notificar: sempre que há permissão e a vibração está ligada (tag substitui a anterior);
//  - notifVibrar: padrão de vibração NA notificação só quando a página está escondida
//    (visível, quem vibra é o navigator.vibrate — sem buzz duplicado);
//  - guardarPendente: escondido e sem permissão = ninguém avisou de verdade; ao voltar
//    (até 60 s do fim) vibra uma vez.
function mt32DecisaoFim(o){
  const nao = { vibrarAgora:false, notificar:false, notifVibrar:false, guardarPendente:false, motivo:'' };
  if(!o || !o.ligado) return Object.assign(nao, { motivo:'vibracao-desligada' });
  const atraso = +o.atrasoMs;
  if(!(atraso >= 0)) return Object.assign(nao, { motivo:'ainda-nao-acabou' });
  if(atraso >= MT32VIB_JANELA_VOLTA_MS) return Object.assign(nao, { motivo:'tarde-demais' });
  const perm = o.permissao === 'granted';
  if(atraso < MT32VIB_RECENTE_MS){
    return { vibrarAgora:false, notificar:perm, notifVibrar:!o.visivel,
             guardarPendente:!o.visivel && !perm, motivo:'recente' };
  }
  return { vibrarAgora:!!o.visivel, notificar:perm, notifVibrar:!o.visivel,
           guardarPendente:!o.visivel && !perm, motivo:'janela-de-volta' };
}
// ao voltar ao app com um fim pendente: avisa uma vez só, e só dentro da janela.
function mt32DeveAvisarAoVoltar(fimEm, agora, jaAvisadoFimEm, ligado){
  if(!ligado || !fimEm) return false;
  if(+jaAvisadoFimEm === +fimEm) return false;         // já avisado: nunca de novo
  const atraso = (agora == null ? Date.now() : agora) - fimEm;
  return atraso >= 0 && atraso < MT32VIB_JANELA_VOLTA_MS;
}

// comunidade: quais notificações internas viram notificação do sistema.
// Só não lidas, com id, que não são minhas, ainda não espelhadas e recentes (a publicação
// expira em 48 h; espelhar coisa velha é spam). No máximo `teto` por checagem.
function mt32SelecionarNovas(lista, vistas, meuUid, agora, teto){
  const v = new Set(vistas || []);
  const t = agora == null ? Date.now() : agora;
  return (lista || [])
    .filter(n => n && n.id && !n.lida && !v.has(n.id))
    .filter(n => !meuUid || !n.de || n.de !== meuUid)
    .filter(n => { const em = +n.emMs || 0; return !em || (t - em >= 0 && t - em < 48 * 3600e3); })
    .sort((a, b) => (+b.emMs || 0) - (+a.emMs || 0))
    .slice(0, teto == null ? 3 : teto);
}
function mt32TagComunidade(id){ return 'mt-comunidade-' + String(id || ''); }
// lista de ids já espelhados/vistos: sem duplicar, com teto (os mais recentes ficam).
function mt32RegistrarVistas(vistas, ids, teto){
  const out = [];
  const vistos = new Set();
  [...(vistas || []), ...(ids || [])].forEach(id => {
    if(id && !vistos.has(id)){ vistos.add(id); out.push(id); }
  });
  return out.slice(-(teto == null ? 100 : teto));
}

const MT32VIB = { VALIDADE_MS: MT32VIB_VALIDADE_MS, JANELA_VOLTA_MS: MT32VIB_JANELA_VOLTA_MS,
  RECENTE_MS: MT32VIB_RECENTE_MS, estado: mt32VibEstado, expirado: mt32VibExpirado,
  oferecer: mt32VibOferecer, decisaoFim: mt32DecisaoFim, deveAvisarAoVoltar: mt32DeveAvisarAoVoltar,
  selecionarNovas: mt32SelecionarNovas, tagComunidade: mt32TagComunidade,
  registrarVistas: mt32RegistrarVistas };
if(typeof window !== 'undefined') window.MT32VIB = MT32VIB;
if(typeof module !== 'undefined' && module.exports) module.exports = MT32VIB;

// ============================================================================================
// Ligação com o app (só no navegador). Em Node, nada abaixo roda.
// ============================================================================================
if(typeof window !== 'undefined' && typeof document !== 'undefined') (function(){
  const ls = (k, v)=>{ try{ if(v === undefined) return localStorage.getItem(k); if(v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); }catch(e){ return null; } };
  const esc = s=> (typeof mtEsc === 'function') ? mtEsc(s) : String(s == null ? '' : s);
  const avisa = t=>{ try{ if(typeof toast === 'function') toast(t); }catch(e){} };
  const el = id=> document.getElementById(id);

  // ---------- estado real da vibração (substitui o do legado, com validade) ----------
  function registro(){ return { v: ls('mt_vib_ok'), em: +ls('mt_vib_ok_em') || 0 }; }
  function estado(){ const r = registro(); return mt32VibEstado('vibrate' in navigator, r.v, r.em); }
  function expirado(){ const r = registro(); return mt32VibExpirado(r.v, r.em); }
  // o legado chama mtVibEstado/mtVibOferecer pelo nome global: trocar aqui vale para todos
  // (inclusive o embrulho de restVibrarLigado e o desenho do cronômetro).
  window.mtVibEstado = estado;
  window.mtVibOferecer = ()=> mt32VibOferecer(estado());

  // ---------- permissão de notificação ----------
  function permissao(){
    if(!('Notification' in window) || !('serviceWorker' in navigator)) return 'sem-suporte';
    return Notification.permission || 'default';        // 'granted' | 'denied' | 'default'
  }
  function icone(){ try{ return new URL('./icon-512.png', document.baseURI).href; }catch(e){ return 'icon-512.png'; } }
  async function mostrarNotificacao(titulo, opcoes){
    if(permissao() !== 'granted') return false;
    try{
      const reg = await Promise.race([
        navigator.serviceWorker.ready,
        new Promise((_, rej)=> setTimeout(()=> rej(new Error('sw-timeout')), 3000))
      ]);
      await reg.showNotification(titulo, Object.assign({ icon: icone(), badge: icone(),
        data: { url: './' } }, opcoes || {}));
      return true;
    }catch(e){ return false; }
  }

  // ---------- interruptor do Perfil em sincronia com o estado real ----------
  function sincronizaPerfil(){
    try{
      const row = el('cfg-vibrar-row'); if(!row) return;
      const input = row.querySelector('input'); if(!input) return;
      const ligado = (typeof restVibrarLigado === 'function') ? !!restVibrarLigado() : false;
      input.checked = ligado;
      const small = row.querySelector('small');
      if(small){
        const est = estado();
        small.textContent = est === 'nao-sentiu'
          ? 'No teste, este aparelho não vibrou pelo navegador. Toque para testar de novo.'
          : est === 'sem-api'
            ? 'Este navegador não oferece vibração. O fim do descanso avisa pelo som e pela tela.'
            : 'O celular vibra quando o descanso entre as séries acaba.';
      }
    }catch(e){}
  }
  if(typeof mtGancho === 'function') mtGancho('renderProfile', { depois(){ setTimeout(sincronizaPerfil, 0); } });

  // ligar a vibração (Perfil, tela de som ou cronômetro): se o estado real impede,
  // diz o motivo e oferece o reteste na tela de som que o próprio setRestVibrar abre.
  const _setRestVibrar = window.setRestVibrar;
  if(typeof _setRestVibrar === 'function'){
    window.setRestVibrar = function(on){
      const est = estado(), exp = expirado();
      const r = _setRestVibrar.apply(this, arguments);
      sincronizaPerfil();
      if(on && est === 'nao-sentiu')
        avisa('No último teste este aparelho não vibrou. Teste de novo aqui embaixo — se vibrar, ela volta a valer.');
      else if(on && exp)
        avisa('O teste antigo de vibração venceu. Faça o teste de novo aqui embaixo para confirmar.');
      else if(on && est === 'sem-api')
        avisa('Este navegador não oferece vibração. O fim do descanso avisa pelo som e pela tela.');
      return r;
    };
  }

  // ---------- teste de vibração: sempre acessível, resposta com validade ----------
  function statusTeste(html){
    ['mt32-vib-status', 'mt-vib-status'].forEach(id=>{ const s = el(id); if(s) s.innerHTML = html; });
  }
  window.mtTestarVibracao = function(){
    if(estado() === 'sem-api'){
      statusTeste('Este navegador não oferece vibração (iPhone no navegador e alguns outros). O fim do descanso avisa pelo som, pela tela e — se você permitir — por notificação.');
      return 'sem-api';
    }
    const ativo = navigator.userActivation ? navigator.userActivation.hasBeenActive : true;
    let ret = false; try{ ret = !!navigator.vibrate([400, 150, 400]); }catch(e){ ret = false; }
    if(!ret){
      statusTeste(ativo
        ? '<b>O navegador recusou a vibração</b> (a chamada voltou negada). Abra o MetaTreino pelo Chrome atualizado, fora do modo silencioso, e tente de novo.'
        : '<b>O navegador ainda não liberou a vibração</b>: toque em qualquer lugar do app e tente de novo.');
      return 'recusado';
    }
    statusTeste(`Enviei dois pulsos fortes. <b>Sentiu o celular vibrar?</b>
      <span style="gap:8px;margin-top:8px;display:flex">
        <button type="button" class="btn btn-ghost btn-block" onclick="mtVibResposta(true)">Sim, vibrou</button>
        <button type="button" class="btn btn-ghost btn-block" onclick="mtVibResposta(false)">Não senti</button>
      </span>`);
    return 'enviado';
  };
  window.mtVibResposta = function(sentiu){
    ls('mt_vib_ok', sentiu ? '1' : '0');
    ls('mt_vib_ok_em', String(Date.now()));              // validade: '0' dura 30 dias, não para sempre
    ls('mt_descanso_vibrar', sentiu ? '1' : '0');       // confirmou vibrando: já fica ligada
    try{ if(typeof restDesenha === 'function' && typeof restTimerInt !== 'undefined' && restTimerInt) restDesenha(); }catch(e){}
    sincronizaPerfil();
    avisa(sentiu ? 'Vibração confirmada neste aparelho e ligada no fim do descanso.'
                 : 'Entendido: por enquanto o fim do descanso avisa pelo som e pela tela. Você pode testar de novo quando quiser — e o app oferece de novo em 30 dias.');
    try{ if(typeof openSomFim === 'function') openSomFim(); }catch(e){}
  };
  // "Testar de novo" não apaga mais o registro: testa na hora, com o estado à vista.
  window.mtVibTestarDeNovo = function(){
    try{ if(typeof openSomFim === 'function' && !el('mt32-vib-status')) openSomFim(); }catch(e){}
    return window.mtTestarVibracao();
  };

  // ---------- pedir permissão: só num gesto, com explicação e teste na hora ----------
  window.mt32PedirPermissao = async function(){
    const p = permissao();
    if(p === 'sem-suporte'){ avisa('Este navegador não oferece notificações do sistema para o MetaTreino.'); return p; }
    if(p === 'denied'){ avisa('As notificações estão bloqueadas para o MetaTreino. Libere nas configurações do navegador (cadeado ao lado do endereço › Notificações) e volte aqui.'); return p; }
    let r = p;
    try{ r = await Notification.requestPermission(); }catch(e){ r = permissao(); }
    if(r === 'granted'){
      await mostrarNotificacao('Notificações ativadas', {
        body: 'É assim que o MetaTreino avisa o fim do descanso e as novidades da comunidade, com o app aberto ou em segundo plano.',
        tag: 'mt-teste', vibrate: [200, 100, 200] });
      avisa('Notificações permitidas. Enviei uma de teste para você ver como chega.');
      comunidadeChecar('permissao');
    } else if(r === 'denied'){
      avisa('Notificações bloqueadas. O fim do descanso continua avisando pelo som, pela vibração e pela tela.');
    }
    try{ if(typeof openSomFim === 'function') openSomFim(); }catch(e){}
    return r;
  };
  window.mt32TestarNotificacao = async function(){
    const ok = await mostrarNotificacao('Descanso acabou', {
      body: 'Notificação de teste do MetaTreino — é assim que o fim do descanso chega.',
      tag: 'mt-descanso', vibrate: [300, 120, 300] });
    avisa(ok ? 'Notificação de teste enviada.' : 'Não consegui enviar. Confira a permissão de notificações do MetaTreino.');
    return ok;
  };

  // ---------- tela de som/vibração: reteste sempre visível + permissão + diagnóstico ----------
  function fmtData(ts){ try{ return new Date(ts).toLocaleDateString('pt-BR'); }catch(e){ return ''; } }
  function blocoExtraHTML(){
    const est = estado(), r = registro(), perm = permissao();
    const ultimo = r.em
      ? (r.v === '1' ? `Último teste em ${fmtData(r.em)}: você sentiu a vibração.`
         : r.v === '0' ? `Último teste em ${fmtData(r.em)}: você não sentiu. ${est === 'nao-sentiu' ? 'O app oferece o reteste de novo em até 30 dias — ou agora, no botão acima.' : 'Esse resultado já venceu: vale testar de novo.'}` : '')
      : (r.v === '0' ? 'Havia um teste antigo sem data registrado como "não senti" — ele não bloqueia mais nada. Faça o teste para confirmar como está hoje.' : 'Você ainda não fez o teste de vibração neste aparelho.');
    const permTxt = {
      'granted': '<b>Notificações permitidas.</b> O fim do descanso e as novidades da comunidade chegam como notificação do sistema, com o app aberto ou em segundo plano.',
      'denied': '<b>Notificações bloqueadas</b> para o MetaTreino neste navegador. Para liberar: toque no cadeado ao lado do endereço (ou em Configurações do site) › Notificações › Permitir. Sem isso, o aviso fica no som, na vibração e na tela.',
      'default': 'Com a sua permissão, o fim do descanso vira <b>notificação do sistema</b> (vibra e aparece na tela de bloqueio) e as novidades da comunidade também. Você pode desligar depois nas configurações do navegador.',
      'sem-suporte': 'Este navegador não oferece notificações do sistema para o MetaTreino (no iPhone, elas só existem com o app adicionado à Tela de Início, no iOS atualizado). O aviso fica no som, na vibração e na tela.'
    }[perm];
    const permBotao = perm === 'default'
      ? '<button type="button" class="btn btn-ghost btn-block" style="margin-top:8px" onclick="mt32PedirPermissao()">Permitir notificações e testar</button>'
      : perm === 'granted'
        ? '<button type="button" class="btn btn-ghost btn-block" style="margin-top:8px" onclick="mt32TestarNotificacao()">Enviar notificação de teste</button>'
        : '';
    const testarBotao = est === 'sem-api'
      ? '<button type="button" class="btn btn-ghost btn-block" disabled aria-disabled="true">Testar vibração (indisponível neste navegador)</button>'
      : `<button type="button" class="btn btn-ghost btn-block" onclick="mtTestarVibracao()">${est === 'nao-sentiu' || expirado() ? 'Testar vibração de novo' : 'Testar vibração'}</button>`;
    return `<div id="mt32-som-extra" style="margin:12px 0 4px">
      <div class="section-lbl" style="margin:0 0 6px">Vibração neste aparelho</div>
      ${testarBotao}
      <p id="mt32-vib-status" class="mt-muted" style="font-size:12.5px;line-height:1.5;margin:8px 0 0"></p>
      <p class="mt-muted" style="font-size:12.5px;line-height:1.5;margin:6px 0 0">${esc(ultimo)}</p>
      <div class="section-lbl" style="margin:14px 0 6px">Notificação do sistema</div>
      <p class="mt-muted" style="font-size:12.5px;line-height:1.5;margin:0">${permTxt}</p>
      ${permBotao}
      <p class="mt-muted" style="font-size:12px;line-height:1.5;margin:8px 0 0">Limite real: com o app <b>totalmente fechado</b> (removido dos recentes ou celular reiniciado), o navegador pode não entregar o aviso — o MetaTreino não usa servidor de push. Com o app aberto ou em segundo plano, o aviso chega. Se você desligar "Vibrar" acima, a notificação do descanso também desliga.</p>
      <details style="margin-top:12px;font-size:12.5px;line-height:1.55">
        <summary><b>Não vibrou? Confira isto</b></summary>
        <ul style="padding-left:18px;margin:8px 0 0;display:flex;flex-direction:column;gap:6px">
          <li><b>Silencioso / Não Perturbe:</b> no modo silencioso, alguns Android ignoram a vibração de sites e o som pode não tocar. Saia do silencioso e teste de novo.</li>
          <li><b>Motorola:</b> Configurações › Som e vibração › intensidade da vibração — deixe o toque/notificação acima do mínimo e a vibração ativada.</li>
          <li><b>Xiaomi / HyperOS:</b> Configurações › Apps › Chrome (ou MetaTreino) › Notificações — permita notificações e vibração; em Bateria, tire o Chrome da economia agressiva.</li>
          <li><b>Economia de bateria:</b> com ela ligada, o sistema pode segurar vibração, som e notificações em segundo plano.</li>
          <li><b>Permissão do site:</b> no Chrome, cadeado ao lado do endereço › Permissões — notificações permitidas para metatreino.app.</li>
        </ul>
      </details>
    </div>`;
  }
  if(typeof mtGancho === 'function') mtGancho('openSomFim', { depois(){
    try{
      const mi = el('modal-inner'); if(!mi || el('mt32-som-extra')) return;
      // o bloco do legado duplicava o botão de teste; o daqui é o único (sempre visível)
      const legado = el('mt-vib-teste');
      if(legado) legado.querySelectorAll('button').forEach(b=> b.remove());
      const fechar = [...mi.querySelectorAll('button')].find(b=> /^\s*Fechar\s*$/.test(b.textContent));
      if(fechar) fechar.insertAdjacentHTML('beforebegin', blocoExtraHTML());
      else mi.insertAdjacentHTML('beforeend', blocoExtraHTML());
      sincronizaPerfil();
    }catch(e){ console.log('rc32 som:', e); }
  }});

  // ---------- fim do descanso: notificação + janela de volta ----------
  let captura = null;   // { fimEm, atrasoMs, ligado, nome } lido ANTES de restTermina limpar
  if(typeof mtGancho === 'function') mtGancho('restTermina', {
    antes(){
      try{
        captura = { fimEm: (typeof restFimEm !== 'undefined') ? +restFimEm || 0 : 0,
          ligado: (typeof restVibrarLigado === 'function') ? !!restVibrarLigado() : false,
          nome: (typeof restNomeEx !== 'undefined') ? String(restNomeEx || '') : '' };
        captura.atrasoMs = captura.fimEm ? Date.now() - captura.fimEm : -1;
      }catch(e){ captura = null; }
    },
    depois(){
      try{
        if(!captura) return;
        const c = captura; captura = null;
        const d = mt32DecisaoFim({ atrasoMs: c.atrasoMs, ligado: c.ligado,
          permissao: permissao(), visivel: document.visibilityState === 'visible' });
        if(d.vibrarAgora){ try{ navigator.vibrate && navigator.vibrate([300, 120, 300, 120, 300]); }catch(e){} }
        if(d.notificar){
          mostrarNotificacao('Descanso acabou', {
            body: c.nome ? `Hora da próxima série de ${c.nome}.` : 'Hora da próxima série.',
            tag: 'mt-descanso', renotify: true,
            vibrate: d.notifVibrar ? [300, 120, 300] : undefined,
            silent: !d.notifVibrar }).then(ok=>{
              if(ok) ls('mt32_descanso_avisado', String(c.fimEm));
              else if(document.visibilityState !== 'visible')
                ls('mt32_descanso_pendente', JSON.stringify({ fimEm: c.fimEm, nome: c.nome }));
            });
        }
        if(d.guardarPendente) ls('mt32_descanso_pendente', JSON.stringify({ fimEm: c.fimEm, nome: c.nome }));
        else if(c.fimEm) ls('mt32_descanso_pendente', null);
      }catch(e){ console.log('rc32 descanso:', e); }
    }
  });
  // voltou ao app (ou reabriu) com um fim que ninguém avisou de verdade: avisa uma vez.
  function avisarPendente(){
    try{
      const bruto = ls('mt32_descanso_pendente'); if(!bruto) return;
      const p = JSON.parse(bruto);
      const ligado = (typeof restVibrarLigado === 'function') ? !!restVibrarLigado() : false;
      if(!mt32DeveAvisarAoVoltar(+p.fimEm, Date.now(), +ls('mt32_descanso_avisado') || 0, ligado)){
        if(Date.now() - (+p.fimEm || 0) >= MT32VIB_JANELA_VOLTA_MS || !ligado) ls('mt32_descanso_pendente', null);
        return;
      }
      ls('mt32_descanso_pendente', null);
      ls('mt32_descanso_avisado', String(p.fimEm));
      try{ navigator.vibrate && navigator.vibrate([300, 120, 300, 120, 300]); }catch(e){}
      avisa('Descanso acabou — próxima série!');
      if(permissao() === 'granted') mostrarNotificacao('Descanso acabou', {
        body: p.nome ? `Hora da próxima série de ${p.nome}.` : 'Hora da próxima série.',
        tag: 'mt-descanso', renotify: true, silent: true });
    }catch(e){}
  }

  // ---------- comunidade: espelhar notificações internas (app vivo + permissão) ----------
  let comUltima = 0, comRodando = false;
  function vistas(){ try{ return JSON.parse(ls('mt32_notif_vistas') || '[]'); }catch(e){ return []; } }
  function gravaVistas(ids){ ls('mt32_notif_vistas', JSON.stringify(mt32RegistrarVistas(vistas(), ids))); }
  async function comunidadeChecar(motivo){
    try{
      if(permissao() !== 'granted' || comRodando) return;
      if(typeof soc31Notificacoes !== 'function') return;
      const agora = Date.now();
      if(agora - comUltima < 15000) return;            // freio: renderizações repetidas não viram leitura repetida
      comUltima = agora; comRodando = true;
      const lista = await soc31Notificacoes();
      const meuUid = (typeof socUid === 'function') ? socUid() : null;
      const novas = mt32SelecionarNovas(lista, vistas(), meuUid, agora, 3);
      // tudo que já foi visto nesta leitura não espelha depois (sem spam de backlog)
      gravaVistas((lista || []).filter(n=> n && n.id && !n.lida).map(n=> n.id));
      const vendoLista = !!document.querySelector('#modal-inner .soc-notifs');
      if(vendoLista) return;                            // já está olhando as notificações
      for(const n of novas){
        const texto = (typeof MT31 !== 'undefined' && MT31.notifTexto) ? MT31.notifTexto(n) : 'Novidade na comunidade';
        await mostrarNotificacao('Comunidade MetaTreino', {
          body: n.trecho ? `${texto}: “${String(n.trecho).slice(0, 80)}”` : texto,
          tag: mt32TagComunidade(n.id), vibrate: [200, 100, 200] });
      }
    }catch(e){ /* regras RC31 não publicadas/sem login: o sino interno continua valendo */ }
    finally{ comRodando = false; }
  }
  window.mt32ComunidadeChecar = comunidadeChecar;
  if(typeof mtGancho === 'function'){
    mtGancho('socRender', { depois(){ comunidadeChecar('render'); } });
    // abriu a lista do sino: o que está lá foi visto, não vira notificação do sistema depois
    mtGancho('socUiNotificacoes', { depois(){
      if(typeof soc31Notificacoes === 'function')
        soc31Notificacoes().then(L=> gravaVistas((L || []).map(n=> n && n.id).filter(Boolean))).catch(()=>{});
    }});
  }

  document.addEventListener('visibilitychange', ()=>{
    if(document.visibilityState !== 'visible') return;
    avisarPendente();
    comunidadeChecar('voltou');
  });
  setTimeout(()=>{ avisarPendente(); comunidadeChecar('abriu'); }, 4000);
  sincronizaPerfil();
})();
