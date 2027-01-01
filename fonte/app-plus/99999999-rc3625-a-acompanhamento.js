// =====================================================================
// RC 36.25 — ACOMPANHAMENTO AUTOMÁTICO DO META ASSISTENTE
// O aluno liga uma vez; de tempos em tempos (semanal, quinzenal ou mensal) a IA dele olha o resumo
// autorizado e deixa a análise pronta em "Para você". Sem servidor e sem custo para o MetaTreino:
// roda no aparelho, com a chave do aluno.
//  • Android, iPhone e computador: roda ao abrir o app, quando o período venceu.
//  • Chrome/Edge com o app instalado: o navegador PODE rodar com o app fechado (service worker). Sem garantia.
//  • Só chama a IA se houver atividade nova e registros suficientes. Senão, não gasta nada.
//  • Uma análise por período, mesmo com duas abas ou dois aparelhos (state.iaAuto guarda só a data).
//  • A análise vira uma conversa: mudança de plano só com Confirmar, e com Desfazer.
//  • Dor registrada: sugestão que aumente carga, séries ou volume é retirada aqui, além da instrução à IA.
// A configuração e o histórico ficam no cofre da chave (IndexedDB): excluir a chave apaga tudo.
// =====================================================================
(function(){
  if(typeof window === 'undefined') return;
  const $id = id => document.getElementById(id), M = () => window.MTIA;
  const esc = s => (typeof mtEsc === 'function' ? mtEsc(String(s == null ? '' : s)) : String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' })[c]));
  const DIA = 86400000, TAG = 'mt-acompanhamento', MIN_ATIVIDADES = 3;
  const FREQ = { 7:['Semanal', 'da semana'], 14:['Quinzenal', 'da quinzena'], 30:['Mensal', 'do mês'] };
  const d0 = t => { const d = new Date(t); d.setHours(0, 0, 0, 0); return d.getTime(); };
  const br = t => { const d = new Date(t); return String(d.getDate()).padStart(2, '0') + '/' + String(d.getMonth() + 1).padStart(2, '0'); };
  let C = null, dono = '', rodando = false, segundoPlano = false, falta = '';
  const uid = () => { try{ const u = firebase.auth().currentUser; return u ? u.uid : ''; }catch(e){ return ''; } };
  const api = (m, r, b) => M().api(m, r, b, 90000);
  const est = () => (M() && M().estado) || {};
  const aviso = (t, ms) => { try{ toast(t, ms || 3600); }catch(e){} };

  // ---------- configuração ----------
  async function carregar(){
    const u = uid(); if(!u || !M() || !M().servidor()) { C = null; return null; }
    const r = await api('GET', '/ia/auto'); if(uid() !== u) return null;
    dono = u; C = r.cfg; return r;
  }
  const guardar = () => api('POST', '/ia/auto', { cfg: C });
  const ligado = () => !!(C && C.ligado && dono === uid() && est().conectado);
  function atividades(){
    const out = [];
    ['lift', 'run'].forEach(k => { try{ ((state.modules[k] || {}).history || []).forEach(h => { if(h && h.id !== 'ma' && +h.at > 0) out.push(+h.at); }); }catch(e){} });
    return out;
  }
  const ultima = () => Math.max((C && C.ultima) || 0, (state.iaAuto && +state.iaAuto.em) || 0);
  const vence = () => ultima() ? d0(ultima()) + C.freq * DIA : 0;
  // por que não rodar agora ('' = pode). Nenhuma destas checagens usa a chave nem a internet.
  function impede(agora, manual){
    if(!ligado()) return 'desligado';
    if(C.pausa && !manual) return 'pausa';
    if(C.provedor !== est().provedor) return 'provedor';
    if(!(est().permissoes || []).length) return 'permissao';
    if(M().precisaConsentir()) return 'consentir';
    if(!manual && agora < vence()) return 'cedo';
    const A = atividades();
    if(A.filter(t => t >= agora - 28 * DIA).length < MIN_ATIVIDADES) return 'poucos';
    if(!manual && ultima() && !(A.length > (C.base || 0) || A.some(t => t > ultima()))) return 'nada-novo';
    return '';
  }
  const TXT = {
    poucos: 'Faltam registros: a análise começa com pelo menos ' + MIN_ATIVIDADES + ' atividades nos últimos 28 dias. Sua chave não foi usada.',
    'nada-novo': 'Nenhuma atividade nova desde a última análise. Sua chave só volta a ser usada quando houver novidade.',
    provedor: 'Você trocou de provedor. Desligue e ligue de novo para autorizar o novo.',
    permissao: 'Ligue ao menos um assunto em "O que a IA pode ver".',
    consentir: 'Há um assunto novo ligado. Confira o que vai ser enviado para continuar.'
  };

  // ---------- dor: nada de aumento automático ----------
  function dorRecente(){
    try{ if(state.user && Array.isArray(state.user.pain) && state.user.pain.length) return true; }catch(e){}
    try{ const c = (state.recup || {}).c || {}, lim = Date.now() - 8 * DIA; return Object.keys(c).some(k => new Date(k + 'T12:00').getTime() >= lim && c[k] && c[k].dor && +c[k].dor.n >= 2); }catch(e){ return false; }
  }
  function semAumento(ps){
    return ps.filter(p => {
      if(p.tipo === 'trocar_exercicio' || p.tipo === 'descanso' || p.tipo === 'ajustar_descanso') return true;
      if(p.tipo === 'ajustar_corrida') return +p.volume_pct < 0 && !(p.dias && p.dias.length) && !p.dias_por_semana;
      if(p.tipo === 'ajustar_series'){ try{
        const ex = [].concat(...state.modules.lift.plan.workouts.map(w => w.exercises || [])).find(x => x.name === p.exercicio); const n = s => Math.max(...(String(s).match(/\d+/g) || [0]).map(Number));
        return !!ex && +p.series <= +ex.sets && n(p.repeticoes) <= n(ex.reps); }catch(e){ return false; } }
      return false;
    });
  }

  // RC 36.32: na conversa quem pediu foi o aluno, então a sugestão não some; mas ele vê o aviso antes de confirmar
  const _an = window.mt369Analisar;
  if(typeof _an === 'function') window.mt369Analisar = function(p){
    const r = _an.apply(this, arguments); if(!r || !r.ok) return r;
    try{
      const ex = r.alvos && r.alvos[0] && r.alvos[0].ex, av = [];
      if(dorRecente() && MT32A.aumentaEsforco(p, ex)) av.push('Você informou dor ou limitação. Confirme só se ela permitir e, se piorar, pare e procure um profissional.');
      if(p.tipo === 'ajustar_series' && ex && +p.series >= +ex.sets + 3) av.push('São ' + (+p.series - +ex.sets) + ' séries a mais de uma vez. Subir uma por semana costuma ser mais fácil de recuperar.');
      return av.length ? Object.assign({}, r, { nota: [r.nota].concat(av).filter(Boolean).join(' ') }) : r;
    }catch(e){ return r; }
  };

  // ---------- a análise ----------
  const pedido = () => 'Acompanhamento automático: analise ' + (ultima() ? 'o que mudou desde ' + br(ultima()) : 'as últimas 4 semanas') + ' e diga se vale mudar algo.';
  async function receber(r, longe){
    let ps = (r.propostas || []).filter(p => p.tipo !== 'pedir_permissao' && p.tipo !== 'lembrar').slice(0, 2), nota = 'Análise automática de ' + br(r.em || Date.now()) + (longe ? ', feita com o app fechado' : '') + '.';
    if(dorRecente()){ const n = ps.length; ps = semAumento(ps); if(ps.length < n) nota += ' Você registrou dor: retirei a sugestão que aumentaria o esforço.'; }
    if(window.mt3644Nota){ const n = window.mt3644Nota(r); if(n) nota += ' ' + n; }
    const em = r.em || Date.now(), prov = ((M().provedor(r.provedor) || {}).nome || 'IA') + (r.perfil ? ' · ' + r.perfil : '');
    const id = window.mt367Inserir('Análise ' + FREQ[C.freq][1] + ' · ' + br(em), [{ papel:'aluno', texto: pedido(), em }, { papel:'ia', texto: r.texto, propostas: ps, prov, aviso: nota, em }]);
    if(!id) throw Object.assign(new Error('Sem espaço neste aparelho para guardar a análise.'), { codigo:'sem_espaco' });
    let limpo = String(r.texto).replace(/\*\*/g, '').replace(/^#+\s*/gm, '').replace(/^\s*O que percebi\s*[:.\-–—]?\s*/i, '').split(/\n\s*(?:Dados que mostram|Por que recomendo|O que mudaria|O que esperar|Continue assim)/i)[0].replace(/\s+/g, ' ').trim() || 'Análise pronta.';
    limpo = limpo.charAt(0).toUpperCase() + limpo.slice(1);
    const res = limpo.length > 150 ? limpo.slice(0, 150).replace(/\s+\S*$/, '') + '…' : limpo;
    C.ultima = em; C.base = atividades().length; C.falhas = 0; C.pausa = ''; C.prox = 0;
    C.nova = { id, em, res, n: ps.length, visto:false };
    C.hist = [{ em, id, res, n: ps.length, tk: (r.uso && r.uso.entrada + r.uso.saida) || 0, longe: !!longe }].concat(C.hist || []).slice(0, 12);
    await guardar();
    try{ state.iaAuto = { em }; saveData(); }catch(e){}
    try{ M().carregar(); }catch(e){}
    pinta(); try{ window.mt36Sino(); }catch(e){}
  }
  async function analisar(manual){
    if(rodando) return false;
    rodando = true; falta = ''; pinta();
    let pegou = false;
    try{
      const x = await api('POST', '/ia/auto-trava', {}); pegou = x.pegou;
      if(!pegou){ if(manual) aviso('Já há uma análise em andamento.'); return false; }
      const r = await api('POST', '/ia/conversar', { mensagens:[{ papel:'aluno', texto: pedido() }], contexto: window.mtIaContexto(null), persona: typeof mtPersona === 'function' ? mtPersona() : 'parceiro', auto:true });
      if(!C || !C.ligado) return false;   // desligou enquanto esperava
      await receber(r, false);
      if(manual) window.mt3625Abrir(C.nova.id); else aviso('A análise ' + FREQ[C.freq][1] + ' está pronta em Para você.');
      return true;
    }catch(e){
      const cod = (e && e.codigo) || '';
      if(C && C.ligado){
        C.falhas = (C.falhas || 0) + 1; C.prox = Date.now() + (C.falhas >= 3 ? 24 : 2) * 3600000;   // nunca insiste em seguida
        if(['chave_invalida', 'sem_credito', 'cofre_ilegivel', 'regiao'].includes(cod)) C.pausa = e.message;   // só volta quando o aluno resolver
        try{ await guardar(); }catch(x){}
      }
      if(manual) aviso((e && e.message) || 'Não deu certo agora.', 4600);
      return false;
    }finally{ if(pegou) try{ await api('POST', '/ia/auto-trava', { soltar:true }); }catch(x){} rodando = false; pinta(); }
  }

  // ---------- quando rodar ----------
  function ocupadoAgora(){
    try{ if(typeof mtSessao === 'function' && mtSessao()) return true; }catch(e){}
    try{ if(typeof restTimerInt !== 'undefined' && restTimerInt) return true; }catch(e){}
    return document.visibilityState === 'hidden';
  }
  function contaPronta(){ try{ return !!(state && state.user && state.user.profile && state.user.profile.quiz_done && state.modules && (state.modules.lift || state.modules.run)); }catch(e){ return false; } }
  let vendo = false;
  async function conferir(){
    if(vendo || rodando || !uid() || !contaPronta() || !M() || !M().servidor()) return;
    vendo = true;
    try{
      if(!M().estado) await M().carregar();
      const r = await carregar(); if(!C || !C.ligado) return;
      if(r.chegou){   // o service worker já fez, com o app fechado
        rodando = true;
        try{ await receber(await api('POST', '/ia/auto-importar', {}), true); }catch(e){} finally{ rodando = false; }
        return;
      }
      if(navigator.onLine === false || ocupadoAgora() || (C.prox || 0) > Date.now()) return;
      falta = impede(Date.now()); pinta();
      if(!falta) await analisar(false);
    }catch(e){} finally{ vendo = false; }
  }
  window.mt3625Conferir = conferir;
  let t = 0; const agenda = ms => { clearTimeout(t); t = setTimeout(conferir, ms); };
  try{ firebase.auth().onAuthStateChanged(u => {
    C = null; dono = ''; falta = '';
    if(u) agenda(9000);
    else { try{ registrar(false); window.MTIALocal.tratar('POST', '/ia/auto-pacote', { limpar:true }, 'saiu'); }catch(e){} }   // saiu da conta: nada roda em segundo plano
  }); }catch(e){}
  window.addEventListener('online', () => agenda(5000));
  document.addEventListener('visibilitychange', () => { if(document.visibilityState === 'visible') agenda(4000); else preparar(); });
  setInterval(() => { if(document.visibilityState === 'visible') conferir(); }, 1800000);

  // ---------- app fechado (Chrome/Edge com o app instalado) ----------
  const iOS = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const instalado = () => { try{ return matchMedia('(display-mode: standalone)').matches || navigator.standalone === true; }catch(e){ return false; } };
  async function verSegundoPlano(){
    try{
      if(!('serviceWorker' in navigator) || !window.ServiceWorkerRegistration || !('periodicSync' in ServiceWorkerRegistration.prototype)) return segundoPlano = false;
      const p = await navigator.permissions.query({ name:'periodic-background-sync' }); segundoPlano = p.state === 'granted';
    }catch(e){ segundoPlano = false; }
    return segundoPlano;
  }
  async function registrar(on){
    try{ if(!await verSegundoPlano()) return; const reg = await navigator.serviceWorker.ready;
      if(on) await reg.periodicSync.register(TAG, { minInterval: DIA / 2 }); else await reg.periodicSync.unregister(TAG);
    }catch(e){ segundoPlano = false; }
  }
  // ao sair do app, deixa o pedido pronto (sem a chave) para o caso de o navegador acordar o service worker
  let preparando = false;
  async function preparar(){
    if(preparando || rodando || !segundoPlano || !ligado()) return;
    preparando = true;
    try{
      const quando = Math.max(vence(), Date.now() + 3600000, C.prox || 0);
      if(impede(quando) || C.pausa){ await api('POST', '/ia/auto-pacote', { limpar:true }); return; }
      await api('POST', '/ia/auto-pacote', { mensagens:[{ papel:'aluno', texto: pedido() }], contexto: window.mtIaContexto(null), persona: typeof mtPersona === 'function' ? mtPersona() : 'parceiro', vence: quando, avisar: podeAvisar() });
    }catch(e){} finally{ preparando = false; }
  }
  window.mt3625Preparar = preparar;
  function podeAvisar(){ try{ return !!('Notification' in window && Notification.permission === 'granted') && (JSON.parse(localStorage.getItem('mt359_notif_cfg') || 'null') || {}).assistente !== false; }catch(e){ return false; } }

  // ---------- ligar, desligar, histórico ----------
  let freqNova = 7;
  window.mt3625Ligar = function(){
    if(!(est().permissoes || []).length){ aviso(TXT.permissao); pinta(); return; }
    if(M().precisaConsentir()){ pinta(); window.mt367IaPrevia({ depois: folhaLigar }); return; }
    folhaLigar();
  };
  function folhaLigar(){
    const mi = $id('modal-inner'), mb = $id('modal-back'); if(!mi || !mb) return;
    const nomes = (est().permissoes || []).map(k => (M().ASSUNTOS.find(a => a[0] === k) || [k, k])[1]).join(', ');
    const nome = (M().provedor(est().provedor) || {}).nome || 'provedor';
    mi.innerHTML = `<div class="mt367-folha"><h3>Acompanhamento automático</h3>
      <p>De tempos em tempos, a IA olha os seus registros sem você pedir e deixa a análise pronta em Para você.</p>
      <div class="mt25-freq" role="group" aria-label="Frequência">${freqHtml(freqNova, 'mt3625FreqNova')}</div>
      <ul class="mt25-l">
        <li><b>O que vai:</b> só o resumo de ${esc(nomes)}, direto deste aparelho para o ${esc(nome)}.</li>
        <li><b>Gasto:</b> cada análise usa a sua chave como uma mensagem grande (em geral, de 8 a 15 mil tokens). Quem cobra, se cobrar, é o ${esc(nome)}, conforme o modelo e o seu plano. Conta no limite mensal do app.</li>
        <li><b>Economia:</b> sem atividade nova, a chave não é usada.</li>
        <li><b>Mudanças:</b> nada muda no plano sem você confirmar, e dá para desfazer.</li>
        <li><b>Quando:</b> ${esc(ondeTxt())}</li></ul>
      <p class="mt367-nota">${est().provedor === 'gemini' ? 'No plano gratuito do Gemini, o Google pode usar o conteúdo enviado para melhorar os produtos dele. ' : ''}Não é avaliação médica. Você desliga quando quiser.</p>
      <button type="button" class="btn btn-primary btn-block" onclick="mt3625Autorizar()">Autorizar e ligar</button>
      <button type="button" class="btn btn-ghost btn-block" style="margin-top:8px" onclick="closeModal();mt3625Pinta()">Agora não</button></div>`;
    mi.dataset.tela = 'mt367-folha'; mb.classList.add('on'); mi.scrollTop = 0;
  }
  const freqHtml = (v, fn) => Object.keys(FREQ).map(k => `<button type="button" class="${+k === v ? 'on' : ''}" aria-pressed="${+k === v}" onclick="${fn}(${k})">${FREQ[k][0]}</button>`).join('');
  function ondeTxt(){
    if(segundoPlano) return 'ao abrir o app. Neste aparelho, o navegador também pode fazer com o app fechado, quando ele decidir; não é garantido.';
    if(iOS()) return 'ao abrir o app. O iPhone não permite rodar com o app fechado.';
    if(!instalado() && 'ServiceWorkerRegistration' in window && 'periodicSync' in ServiceWorkerRegistration.prototype) return 'ao abrir o app. Com o MetaTreino instalado na tela inicial, o Chrome também pode fazer com o app fechado, sem garantia.';
    return 'ao abrir o app.';
  }
  window.mt3625FreqNova = k => { freqNova = +k; folhaLigar(); };
  window.mt3625Autorizar = async function(){
    try{ closeModal(); }catch(e){}
    try{ if(segundoPlano && 'Notification' in window && Notification.permission === 'default') Notification.requestPermission(); }catch(e){}
    C = { v:1, ligado:true, freq: freqNova, desde: Date.now(), provedor: est().provedor, ultima: (C && C.ultima) || 0, base: (C && C.base) || 0, hist: (C && C.hist) || [], falhas:0, pausa:'', prox:0 }; dono = uid();
    try{ await guardar(); }catch(e){ C = null; aviso('Não foi possível salvar neste aparelho.'); pinta(); return; }
    registrar(true); falta = impede(Date.now()); pinta();
    aviso('Acompanhamento automático ligado.');
    if(!falta && navigator.onLine !== false) analisar(false);
  };
  window.mt3625Desligar = async function(){
    if(!C) return; C.ligado = false; falta = '';
    try{ await guardar(); await api('POST', '/ia/auto-pacote', { limpar:true }); }catch(e){}
    registrar(false); pinta(); aviso('Desligado. Nenhuma análise roda sozinha.');
  };
  window.mt3625Freq = async k => { if(!C) return; C.freq = +k; try{ await guardar(); }catch(e){} falta = impede(Date.now()); pinta(); };
  window.mt3625Agora = async function(){
    C.pausa = ''; const f = impede(Date.now(), true);
    if(f === 'consentir'){ window.mt367IaPrevia({ depois: () => { try{ closeModal(); }catch(e){} window.mt3625Agora(); } }); return; }
    if(f){ falta = f; pinta(); aviso(TXT[f] || 'Não dá para analisar agora.', 4600); return; }
    if(navigator.onLine === false){ aviso('Sem internet agora. A análise roda quando a conexão voltar.'); return; }
    await analisar(true);
  };
  window.mt3625Abrir = async function(id){
    if(C && C.nova && C.nova.id === id && !C.nova.lida){ C.nova.lida = C.nova.visto = true; try{ await guardar(); }catch(e){} }
    if(!window.mt367Tem(id)){ aviso('Esta conversa foi apagada deste aparelho.'); return; }
    window.mt36Central('ia', null, true); window.mt367Abrir(id);
  };
  window.mt3625Historico = function(){
    const mi = $id('modal-inner'), mb = $id('modal-back'); if(!mi || !mb) return; const H = (C && C.hist) || [];
    mi.innerHTML = `<div class="mt367-folha"><h3>Análises feitas</h3><p>As últimas 12 ficam só neste aparelho.</p>
      ${H.length ? H.map(h => `<button type="button" class="mt367-opc" onclick="mt3625Abrir('${esc(h.id)}')"><span><b>${esc(br(h.em))} · ${h.n ? h.n + (h.n > 1 ? ' sugestões' : ' sugestão') : 'sem mudança'}</b><small class="mt25-res">${esc(h.res)}</small><small>${h.tk ? esc(typeof MTFmt !== 'undefined' ? MTFmt.num(h.tk) : h.tk) + ' tokens' : ''}${h.longe ? ' · com o app fechado' : ''}</small></span></button>`).join('') : '<p>Nenhuma análise ainda.</p>'}
      ${H.length ? '<button type="button" class="btn btn-ghost btn-block mt367-perigo" onclick="mt3625Limpar()">Apagar histórico</button>' : ''}
      <button type="button" class="btn btn-ghost btn-block" style="margin-top:8px" onclick="closeModal()">Fechar</button></div>`;
    mi.dataset.tela = 'mt367-folha'; mb.classList.add('on'); mi.scrollTop = 0;
  };
  window.mt3625Limpar = async function(){
    if(!await mtPerguntar({ titulo:'Apagar o histórico de análises?', texto:'A lista sai deste aparelho. As conversas continuam em Conversas até você apagá-las.', sim:'Apagar', perigo:true })) return;
    C.hist = []; delete C.nova; try{ await guardar(); }catch(e){} try{ closeModal(); }catch(e){} pinta(); try{ window.mt36Sino(); }catch(e){}
  };

  // ---------- tela em Configurações › Inteligência Artificial ----------
  function secao(){
    const on = ligado(), H = (C && C.hist) || [];
    let sit = '';
    if(on){
      sit = rodando ? 'Analisando seus registros…' : C.pausa ? 'Em pausa: ' + C.pausa + ' Depois, toque em Analisar agora.' : TXT[falta] ? TXT[falta]
        : (C.prox || 0) > Date.now() ? 'A última tentativa não deu certo. O app tenta de novo sozinho, mais tarde.'
        : ultima() ? 'Última: ' + br(ultima()) + '. Próxima: ' + (vence() <= Date.now() ? 'na próxima vez que abrir o app' : 'a partir de ' + br(vence())) + ', se houver atividade nova.' : 'A primeira análise roda em instantes.';
    }
    return `<div class="mt367-tit">Acompanhamento automático</div>
      <label class="mt367-perm"><span><b>Analisar sem eu pedir</b><small>A IA olha seus registros de tempos em tempos e deixa a análise em Para você.</small></span>
        <input type="checkbox" class="mt367-sw" ${on ? 'checked' : ''} ${rodando || !est().conectado ? 'disabled' : ''} onchange="this.checked?mt3625Ligar():mt3625Desligar()" aria-label="Acompanhamento automático"></label>
      ${on ? `<div class="mt25-freq" role="group" aria-label="Frequência">${freqHtml(C.freq, 'mt3625Freq')}</div>
      <p class="mt25-sit" role="status">${esc(sit)}</p>
      <div class="mt367-acoes"><button type="button" class="btn btn-ghost" ${rodando ? 'disabled' : ''} onclick="mt3625Agora()">${rodando ? 'Analisando…' : 'Analisar agora'}</button>
        <button type="button" class="btn btn-ghost" onclick="mt3625Historico()">Análises feitas${H.length ? ' (' + H.length + ')' : ''}</button></div>
      <small class="mt367-nota">Roda ${esc(ondeTxt())}</small>` : H.length ? '<button type="button" class="mt367-link" onclick="mt3625Historico()">Ver análises feitas</button>' : ''}`;
  }
  window.mt3625Secao = () => `<div class="mt367-bloco" id="mt25-sec">${secao()}</div>`;
  function pinta(){ const b = $id('mt25-sec'); if(b) b.innerHTML = secao(); }
  window.mt3625Pinta = pinta;
  if(typeof mtGancho === 'function') try{ mtGancho('cfgIr', { depois(k){ if(k === 'ia') verSegundoPlano().then(() => carregar()).then(() => { if(C && C.ligado && !rodando) falta = impede(Date.now()); pinta(); }).catch(() => {}); } }); }catch(e){}
  verSegundoPlano();

  // ---------- "Para você" e sino ----------
  const nova = () => (ligado() || (C && dono === uid())) && C.nova && !C.nova.lida && Date.now() - C.nova.em < 21 * DIA ? C.nova : null;
  if(typeof window.mt36ParaVoceHtml === 'function'){
    const orig = window.mt36ParaVoceHtml;
    window.mt36ParaVoceHtml = function(){
      let h = orig.apply(this, arguments); const n = nova();
      if(n) h = h.replace('<div class="mt36-assist">', () => `<div class="mt36-assist"><button type="button" class="mt311-sem-atalho mt25-card" onclick="mt3625Abrir('${esc(n.id)}')"><b>Análise ${FREQ[C.freq][1]} pronta</b><span>${esc(n.res)}</span><em>${n.n ? (n.n > 1 ? n.n + ' sugestões para você decidir' : '1 sugestão para você decidir') : 'Ver análise'}</em></button>`);
      return h;
    };
    const novos = window.mt36ParaVoceNovos, visto = window.mt36ParaVoceVisto;
    window.mt36ParaVoceNovos = function(){ const n = nova(); return (novos ? novos.apply(this, arguments) : 0) + (n && !n.visto ? 1 : 0); };
    window.mt36ParaVoceVisto = function(){ const n = nova(); if(n && !n.visto){ n.visto = true; guardar().catch(() => {}); } return visto ? visto.apply(this, arguments) : { mudou:false, ids:[] }; };

  }
  if(!$id('mt25-css')){
    const s = document.createElement('style'); s.id = 'mt25-css';
    s.textContent = `.mt25-freq{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin:2px 0}.mt25-freq button{min-height:44px;border-radius:12px;border:1px solid var(--border);background:var(--bg);color:var(--text);font:inherit;font-size:14px;font-weight:600;cursor:pointer}
.mt25-freq button.on{border-color:var(--primary);box-shadow:inset 0 0 0 1px var(--primary);color:var(--text-strong)}
.mt367-bloco .mt367-acoes .btn+.btn{margin-top:0}.mt25-sit{margin:0;font-size:13px;line-height:1.5;color:var(--text)}
.mt25-l{margin:14px 0;padding:0;list-style:none;display:flex;flex-direction:column;gap:9px;font-size:14px;line-height:1.5;color:var(--text)}
.mt25-card{border-color:var(--primary)}.mt25-card b{font-size:15px}.mt25-card span{font-size:13px;line-height:1.45;margin-top:3px}.mt25-card em{font-style:normal;font-weight:700;font-size:13px;color:var(--primary);margin-top:7px}
.mt367-opc .mt25-res{white-space:normal;line-height:1.4;margin:2px 0}`;
    document.head.appendChild(s);
  }
})();
