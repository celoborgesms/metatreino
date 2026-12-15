// ============================================================================================
// RC 33 — CORREÇÕES DO MARCELO (relato com capturas do aparelho, 2026-12-15):
//  1. Voz removida (botão Ouvir + configuração) — feito na fonte (rc32-b/rc322).
//  2. Espaçamento inferior: reserva de 56px do assistente removida (9994) e
//     paddings enxugados (index.html). O botão flutuante pode sobrepor o cartão.
//  3. Personagem consistente no chat (app.js maAvatar + rc322 sem duplicar).
//  4. Cartão do assistente duplicando a prontidão removido da Home (rc32-d);
//     aqui entra só um botão "Conversar" dentro do cartão de prontidão.
//  5. Personalização: "Tudo" e "Padrão" eram a mesma coisa (Premium: os dois
//     gravavam ocultos=[]; Básico: Padrão escondia blocos que nem existem mais,
//     e a Home enxuta da RC32 escondia o resto por cima). Agora são distintos.
//  6. Vibração: o resultado do teste ("não senti") NÃO desliga mais nada; quem
//     governa é o interruptor. Teste síncrono forte com retorno visível,
//     priming no toque que inicia o descanso e diagnóstico honesto.
//  7. Mapa muscular sem flash de outras cores ao clicar + visual.
//  8. Nome: Meta Assistente (varredura na fonte; chaves internas "vetor" ficam).
//  9. Polimento: chat, vídeo do exercício, treino e configurações.
// Núcleo puro (MT33) testável em Node: testes/rc33-correcoes.test.js.
// ============================================================================================

// ---------- núcleo puro ----------
// Blocos que o Padrão (enxuto) esconde. Só chaves que existem em INICIO_BLOCOS
// hoje (agua/semana/sono saíram em versões anteriores e não entram mais).
const MT33_PADRAO_OCULTOS = ['frase', 'plano', 'sugestao', 'calistenia', 'acesso', 'ajuste', 'evolucao'];
function mt33OcultosDoPreset(preset, chavesExistentes){
  const existentes = Array.isArray(chavesExistentes) ? chavesExistentes : null;
  const filtra = lista => existentes ? lista.filter(k => existentes.includes(k)) : lista.slice();
  if(preset === 'padrao') return filtra(MT33_PADRAO_OCULTOS);
  if(preset === 'tudo') return [];
  return null; // personalizado: quem manda é a lista salva do aluno
}
// Qual preset está valendo, a partir do estado salvo (inclui estados antigos).
function mt33PresetDeEstado(st, chavesExistentes){
  if(!st) return 'personalizado';
  if(st.inicioPreset === 'padrao' || st.inicioPreset === 'tudo' || st.inicioPreset === 'personalizado')
    return st.inicioPreset;
  if(st.inicioBasico === 'padrao' || st.inicioBasico === 'essencial') return 'padrao';
  if(st.inicioBasico === 'completo') return 'tudo';
  const oc = Array.isArray(st.inicioOcultos) ? st.inicioOcultos : null;
  if(oc && oc.length === 0 && !st.inicioOrdem && !st.inicioOrdemInd) return 'tudo';
  const padrao = mt33OcultosDoPreset('padrao', chavesExistentes);
  if(oc && padrao && oc.length === padrao.length && padrao.every(k => oc.includes(k))) return 'padrao';
  return 'personalizado';
}
// Vibração: quem governa é a preferência do interruptor. O resultado do teste
// (mt_vib_ok) é só diagnóstico — nunca trava (era a armadilha até a RC32.2).
function mt33VibrarLigado(prefSalva){ return prefSalva !== '0'; }
const MT33_PADRAO_TESTE = [500, 150, 500, 150, 700];   // forte e inconfundível
const MT33_PADRAO_FIM = [400, 150, 400, 150, 600];
function mt33DiagResumo(d){
  d = d || {};
  return {
    api: !!d.api,
    ligado: mt33VibrarLigado(d.pref),
    permissao: d.permissao || 'default',
    instalado: !!d.instalado,
    ultimo: d.ultimo || null,   // {ret, em, sentiu} | null
  };
}
const MT33 = { PADRAO_OCULTOS: MT33_PADRAO_OCULTOS, ocultosDoPreset: mt33OcultosDoPreset,
  presetAtual: mt33PresetDeEstado, vibrarLigado: mt33VibrarLigado,
  PADRAO_TESTE: MT33_PADRAO_TESTE, PADRAO_FIM: MT33_PADRAO_FIM, diagResumo: mt33DiagResumo };
if(typeof window !== 'undefined') window.MT33 = MT33;
if(typeof module !== 'undefined' && module.exports) module.exports = MT33;

// ---------- interface (só no navegador) ----------
if(typeof document !== 'undefined' && typeof window !== 'undefined') (function(){
  const ls = (k, v)=>{ try{ if(v === undefined) return localStorage.getItem(k); if(v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); }catch(e){ return null; } };
  const esc = s => String(s == null ? '' : s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
  const avisa = t=>{ try{ if(typeof toast === 'function') toast(t); }catch(e){} };
  function uid(){ try{ return (typeof uidDados === 'function' && uidDados()) || ''; }catch(e){ return ''; } }

  // ==========================================================================
  // 5. PERSONALIZAÇÃO: Padrão (enxuto) × Tudo (todos) × Personalizado
  // ==========================================================================
  function chavesBlocos(){
    try{ return (typeof INICIO_BLOCOS !== 'undefined' ? INICIO_BLOCOS : []).map(b => b.k); }catch(e){ return []; }
  }
  function presetAtualLocal(){ return mt33PresetDeEstado(typeof state !== 'undefined' ? state : null, chavesBlocos()); }
  function aplicarPreset(preset){
    if(preset !== 'padrao' && preset !== 'tudo') return false;
    state.inicioPreset = preset;
    state.inicioBasico = preset === 'padrao' ? 'padrao' : 'completo';
    state.inicioOcultos = mt33OcultosDoPreset(preset, chavesBlocos());
    if(typeof saveData === 'function') saveData();
    // a Home enxuta da RC32 não pode esconder por cima do preset escolhido
    ls('mt_home_expandido_' + uid(), '1');
    if(typeof aplicaInicio === 'function') aplicaInicio();
    if(typeof rc32HomeEnxutaAplica === 'function') rc32HomeEnxutaAplica();
    document.querySelectorAll('#modal-inner .pi-sw').forEach(i=>{
      i.checked = !state.inicioOcultos.includes(i.dataset.k);
    });
    desenhaPresets();
    avisa(preset === 'padrao'
      ? 'Tela inicial no Padrão: só o essencial do dia a dia.'
      : 'Tela inicial com Tudo: todos os cartões visíveis.');
    return true;
  }
  function marcarPersonalizado(){
    if(!state || state.inicioPreset === 'personalizado') { desenhaPresets(); return; }
    state.inicioPreset = 'personalizado';
    if(typeof saveData === 'function') saveData();
    desenhaPresets();
  }
  // Home enxuta só para quem nunca escolheu preset nem personalizou
  try{
    if(typeof MT32_VETOR !== 'undefined' && MT32_VETOR.homeEnxuta){
      const _enxuta = MT32_VETOR.homeEnxuta;
      MT32_VETOR.homeEnxuta = function(st){
        if(st && st.inicioPreset) return false;
        return _enxuta(st);
      };
    }
  }catch(e){}
  // Básico: o preset manda na lista de ocultos (antes: Padrão escondia
  // agua/frase/plano — agua nem existe mais — e "Tudo" caía no mesmo visual).
  try{
    const _oc = window.inicioOcultos;
    if(typeof _oc === 'function') window.inicioOcultos = function(){
      try{
        const gratis = typeof _planoConhecido === 'function' && _planoConhecido() &&
          typeof mtTem === 'function' && !mtTem('inicioCompleto');
        if(gratis && state){
          const preset = presetAtualLocal();
          if(preset === 'padrao' || preset === 'tudo'){
            let oc = mt33OcultosDoPreset(preset, chavesBlocos());
            if(!mtTem('alimentacao') && !oc.includes('alimentacao')) oc = oc.concat('alimentacao');
            return oc;
          }
        }
      }catch(e){}
      return _oc.apply(this, arguments);
    };
  }catch(e){}
  // botões antigos passam a aplicar os presets novos
  window.piPreset = function(p){ aplicarPreset(p === 'essencial' || p === 'padrao' ? 'padrao' : 'tudo'); };
  window.piBasico = function(k){ aplicarPreset(k === 'essencial' || k === 'padrao' ? 'padrao' : 'tudo'); };
  window.piBasicoPadrao = function(){ aplicarPreset('padrao'); };
  window.inicioVoltarPadrao = function(){ aplicarPreset('padrao'); };
  window.mt33AplicarPreset = aplicarPreset;
  // mexer num interruptor = personalizado
  try{
    const _piAlterar = window.piAlterar;
    if(typeof _piAlterar === 'function') window.piAlterar = function(el){
      const r = _piAlterar.apply(this, arguments);
      marcarPersonalizado();
      return r;
    };
  }catch(e){}
  function desenhaPresets(){
    try{
      const mi = document.getElementById('modal-inner'); if(!mi) return;
      const atual = presetAtualLocal();
      const btn = (preset, titulo, desc) =>
        `<button type="button" class="pl-op mt33-preset ${atual === preset ? 'on' : ''}" data-preset="${preset}"
           aria-pressed="${atual === preset}" onclick="mt33AplicarPreset('${preset}')">
           <b>${titulo}</b><small>${desc}</small></button>`;
      const html = btn('padrao', 'Padrão', 'enxuto: prontidão, treino de hoje, semana, seus treinos e desafio')
        + btn('tudo', 'Tudo', 'todos os cartões da tela inicial')
        + (atual === 'personalizado'
            ? '<div class="pl-op mt33-preset on" aria-current="true"><b>Personalizado</b><small>do seu jeito — você mexeu nos blocos ou na ordem</small></div>'
            : '<div class="pl-op mt33-preset mt33-preset-dica"><b>Personalizado</b><small>ligue/desligue blocos abaixo (Premium) e vira personalizado</small></div>');
      let box = mi.querySelector('.mt33-presets');
      if(!box){
        const alvo = mi.querySelector('.pi-presets') || mi.querySelector('.pl-opcoes');
        if(!alvo) return;
        box = document.createElement('div');
        box.className = 'pl-opcoes mt33-presets';
        alvo.replaceWith(box);
      }
      box.innerHTML = html;
      const voltar = mi.querySelector('#pi-padrao');
      if(voltar) voltar.remove();   // o preset Padrão acima já faz isso, sem duplicar
    }catch(e){}
  }
  if(typeof mtGancho === 'function') mtGancho('openPersonalizarInicio', { depois(){
    desenhaPresets();
    // arrastar para mudar a ordem também vira personalizado
    try{
      const mi = document.getElementById('modal-inner'); if(!mi || mi._mt33Ordem) return;
      mi._mt33Ordem = true;
      let antes = '';
      mi.addEventListener('pointerdown', ()=>{ antes = JSON.stringify([state.inicioOrdem, state.inicioOrdemInd]); }, true);
      mi.addEventListener('pointerup', ()=>{
        setTimeout(()=>{
          if(JSON.stringify([state.inicioOrdem, state.inicioOrdemInd]) !== antes) marcarPersonalizado();
        }, 350);
      }, true);
    }catch(e){}
  }});

  // ==========================================================================
  // 4. Home: botão de conversar dentro do cartão de prontidão (sem duplicar)
  // ==========================================================================
  function botaoProntidao(){
    try{
      const card = document.getElementById('home-pront'); if(!card) return;
      if(card.querySelector('.mt33-pront-btn')) return;
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'btn btn-ghost mt33-pront-btn';
      b.textContent = 'Conversar com o Meta Assistente';
      b.onclick = ()=>{ if(typeof openAssistant === 'function') openAssistant(); };
      card.appendChild(b);
    }catch(e){}
  }
  if(typeof mtGancho === 'function') mtGancho('renderHome', { depois(){ setTimeout(botaoProntidao, 60); } });

  // ==========================================================================
  // 6. VIBRAÇÃO: interruptor governa; teste forte síncrono; diagnóstico
  // ==========================================================================
  window.restVibrarLigado = function(){ return mt33VibrarLigado(ls('mt_descanso_vibrar')); };
  window.mtVibOferecer = function(){ return 'vibrate' in navigator; };
  function sincronizaInterruptor(){
    try{
      const row = document.getElementById('cfg-vibrar-row');
      if(row){ const i = row.querySelector('input'); if(i) i.checked = window.restVibrarLigado(); }
    }catch(e){}
  }
  window.setRestVibrar = function(on){
    ls('mt_descanso_vibrar', on ? '1' : '0');
    if(on){ try{ navigator.vibrate && navigator.vibrate([200, 80, 200]); }catch(e){} }
    sincronizaInterruptor();
    try{ if(typeof restDesenha === 'function' && typeof restTimerInt !== 'undefined' && restTimerInt) restDesenha(); }catch(e){}
    try{ if(typeof openSomFim === 'function' && document.getElementById('mt32-som-extra')) openSomFim(); }catch(e){}
  };
  function statusTeste(html){
    ['mt32-vib-status', 'mt-vib-status'].forEach(id=>{
      const s = document.getElementById(id); if(s) s.innerHTML = html;
    });
  }
  window.mtTestarVibracao = function(){
    if(!('vibrate' in navigator)){
      statusTeste('Este navegador <b>não oferece vibração</b> (iPhone no navegador e alguns outros). O fim do descanso avisa pelo som, pela tela e — se você permitir — por notificação.');
      return 'sem-api';
    }
    // síncrono, dentro do toque: é o caminho que o Chrome Android aceita
    let ret = false;
    try{ ret = !!navigator.vibrate(MT33_PADRAO_TESTE); }catch(e){ ret = false; }
    const ativo = navigator.userActivation ? !!navigator.userActivation.hasBeenActive : true;
    ls('mt_vib_ultimo', JSON.stringify({ ret, em: Date.now(), ativo, vis: document.visibilityState }));
    statusTeste(ret
      ? `Enviei três pulsos fortes agora (o navegador <b>aceitou</b> o pedido). <b>Sentiu o celular vibrar?</b>
         <span style="gap:8px;margin-top:8px;display:flex">
           <button type="button" class="btn btn-ghost btn-block" onclick="mtVibResposta(true)">Sim, vibrou</button>
           <button type="button" class="btn btn-ghost btn-block" onclick="mtVibResposta(false)">Não senti</button>
         </span>
         <span style="display:block;margin-top:6px">Se não sentiu mesmo com o pedido aceito, quem segurou foi o aparelho/sistema — confira o diagnóstico aqui embaixo.</span>`
      : `<b>O navegador recusou a vibração</b> (a chamada voltou negada${ativo ? '' : '; ainda não houve toque liberando'}). Toque em qualquer lugar do app, saia do modo silencioso e teste de novo.`);
    desenhaDiagnostico();
    return ret ? 'enviado' : 'recusado';
  };
  window.mtVibResposta = function(sentiu){
    ls('mt_vib_ok', sentiu ? '1' : '0');
    ls('mt_vib_ok_em', String(Date.now()));
    if(sentiu) ls('mt_descanso_vibrar', '1');
    // "não senti" NÃO desliga o interruptor (era a trava até a RC32.2)
    sincronizaInterruptor();
    avisa(sentiu
      ? 'Vibração confirmada neste aparelho e ligada no fim do descanso.'
      : 'Registrado. A vibração continua ligada — confira o diagnóstico (silencioso, intensidade do sistema, bateria).');
    try{ if(typeof openSomFim === 'function') openSomFim(); }catch(e){}
  };
  window.mtVibTestarDeNovo = function(){
    try{ if(typeof openSomFim === 'function' && !document.getElementById('mt32-vib-status')) openSomFim(); }catch(e){}
    return window.mtTestarVibracao();
  };
  // priming: pulso curto no toque que inicia o descanso (confirma e "acorda" o motor)
  if(typeof mtGancho === 'function') mtGancho('startRestTimer', { depois(){
    try{ if(window.restVibrarLigado() && navigator.vibrate) navigator.vibrate(30); }catch(e){}
  }});
  // fim do descanso: padrão forte + alerta visual (som e notificação já existem)
  if(typeof mtGancho === 'function') mtGancho('restTermina', { depois(){
    try{
      if(window.restVibrarLigado() && navigator.vibrate) navigator.vibrate(MT33_PADRAO_FIM);
      const flash = document.createElement('div');
      flash.className = 'mt33-fim-flash'; flash.setAttribute('aria-hidden', 'true');
      document.body.appendChild(flash);
      setTimeout(()=>flash.remove(), 1600);
    }catch(e){}
  }});
  function dadosDiag(){
    let ultimo = null;
    try{ ultimo = JSON.parse(ls('mt_vib_ultimo') || 'null'); }catch(e){}
    const sentiu = ls('mt_vib_ok');
    if(ultimo) ultimo.sentiu = sentiu === '1' ? true : sentiu === '0' ? false : null;
    return mt33DiagResumo({
      api: 'vibrate' in navigator,
      pref: ls('mt_descanso_vibrar'),
      permissao: ('Notification' in window && 'serviceWorker' in navigator)
        ? (Notification.permission || 'default') : 'sem-suporte',
      instalado: (window.matchMedia && matchMedia('(display-mode: standalone)').matches) ||
        navigator.standalone === true,
      ultimo,
    });
  }
  function fmtQuando(ts){
    try{ return new Date(ts).toLocaleString('pt-BR', { day:'2-digit', month:'2-digit', hour:'2-digit', minute:'2-digit' }); }
    catch(e){ return ''; }
  }
  function diagnosticoHTML(){
    const d = dadosDiag();
    const linha = (rotulo, valor) =>
      `<div class="mt33-diag-linha"><span>${rotulo}</span><b>${valor}</b></div>`;
    const permTxt = { granted:'permitida', denied:'bloqueada', default:'ainda não pedida', 'sem-suporte':'sem suporte neste navegador' }[d.permissao] || d.permissao;
    const ultimoTxt = d.ultimo
      ? `${fmtQuando(d.ultimo.em)} — navegador ${d.ultimo.ret ? 'aceitou' : 'recusou'}${d.ultimo.sentiu === true ? '; você sentiu' : d.ultimo.sentiu === false ? '; você não sentiu' : ''}`
      : 'ainda não testado nesta versão';
    return `<div id="mt33-diag">
      <div class="section-lbl" style="margin:16px 0 6px">Diagnóstico de vibração</div>
      ${linha('Vibração no navegador', d.api ? 'disponível' : 'não disponível')}
      ${linha('Interruptor', d.ligado ? 'ligado' : 'desligado')}
      ${linha('Último teste', esc(ultimoTxt))}
      ${linha('Notificação do sistema', permTxt)}
      ${linha('Como o app está aberto', d.instalado ? 'app instalado (atalho)' : 'navegador')}
      <p class="mt-muted" style="font-size:12px;line-height:1.55;margin:8px 0 0">
        O navegador aceita o pedido mas <b>não confirma se o motor girou</b> — por isso o teste pergunta se você sentiu.
        Se aceitou e não vibrou: saia do <b>silencioso/Não Perturbe</b>; no <b>Motorola</b>, Configurações › Som e vibração ›
        intensidade da vibração acima do mínimo; no <b>Xiaomi</b>, Configurações › Apps › Chrome/MetaTreino › Notificações
        (permitir vibração) e tire o Chrome da economia de bateria agressiva; confira também a <b>economia de bateria</b>
        e a permissão de notificações do site (cadeado ao lado do endereço).</p>
    </div>`;
  }
  function desenhaDiagnostico(){
    try{
      const mi = document.getElementById('modal-inner'); if(!mi) return;
      const velho = document.getElementById('mt33-diag');
      if(velho){ velho.outerHTML = diagnosticoHTML(); return; }
      const extra = document.getElementById('mt32-som-extra');
      if(extra) extra.insertAdjacentHTML('beforeend', diagnosticoHTML());
    }catch(e){}
  }
  if(typeof mtGancho === 'function') mtGancho('openSomFim', { depois(){
    setTimeout(desenhaDiagnostico, 30);
    sincronizaInterruptor();
  }});

  // ==========================================================================
  // 7. MAPA MUSCULAR: sem flash, seleção clara
  // ==========================================================================
  // mmSel redesenhava o SVG inteiro a cada toque; com transition de fill e a
  // pintura em duas camadas (cor por músculo → escala), outras cores piscavam.
  // Agora: sem redesenho quando a vista não muda e sem transition de fill (CSS).
  try{
    if(typeof window.mmSel === 'function') window.mmSel = function(k){
      try{
        const vistaAntes = _mm.vista;
        _mm.sel = (k && _mm.sel !== k) ? k : null;
        if(_mm.sel && typeof MM_INFO !== 'undefined' && MM_INFO[_mm.sel] &&
           MM_INFO[_mm.sel].vista !== _mm.vista &&
           !document.querySelector(`#mm-palco [data-m="${_mm.sel}"]`))
          _mm.vista = MM_INFO[_mm.sel].vista;
        mmPintar(_mm.vista !== vistaAntes);
      }catch(e){ /* mapa fechado */ }
    };
    if(typeof window.mmToque === 'function') window.mmToque = function(ev){
      let el = ev.target.closest && ev.target.closest('.mm-m');
      if(!el && document.elementsFromPoint){
        for(const r of [6, 12, 18, 24]){
          for(let a = 0; a < 8 && !el; a++){
            const x = ev.clientX + r * Math.cos(a * Math.PI / 4);
            const y = ev.clientY + r * Math.sin(a * Math.PI / 4);
            el = document.elementsFromPoint(x, y)
              .find(n => n.classList && n.classList.contains('mm-m')) || null;
          }
          if(el) break;
        }
      }
      if(el) window.mmSel(el.dataset.m);
    };
  }catch(e){}
  // Explorar: só o selecionado fica colorido (antes os outros guardavam a cor)
  if(typeof mtGancho === 'function') mtGancho('mmPintar', { depois(){
    try{
      const palco = document.getElementById('mm-palco'); if(!palco) return;
      if(typeof _mm !== 'undefined' && _mm.modo === 'livre'){
        palco.querySelectorAll('.mm-m').forEach(el=>{
          if(el.dataset.m !== _mm.sel){ el.style.fill = ''; el.style.fillOpacity = ''; el.style.stroke = ''; }
        });
      }
    }catch(e){}
  }});

  // ==========================================================================
  // 9. POLIMENTO (CSS escopado, temas via variáveis)
  // ==========================================================================
  const css = document.createElement('style'); css.id = 'rc33-css';
  css.textContent = `
/* presets da tela inicial */
.mt33-presets{display:flex;flex-direction:column;gap:8px;margin:0 0 10px}
.mt33-preset{text-align:left}
.mt33-preset-dica{opacity:.75}
/* botão conversar no cartão de prontidão */
.mt33-pront-btn{margin-top:10px;padding:8px 14px;font-size:12.5px;min-height:38px;border-color:var(--primary)}
/* diagnóstico de vibração */
.mt33-diag-linha{display:flex;justify-content:space-between;gap:12px;padding:7px 2px;
  border-bottom:1px solid var(--border);font-size:13px}
.mt33-diag-linha span{color:var(--text-dim)}
.mt33-diag-linha b{text-align:right;color:var(--text)}
/* alerta visual do fim do descanso */
.mt33-fim-flash{position:fixed;inset:0;pointer-events:none;z-index:400;
  box-shadow:inset 0 0 0 4px var(--primary);animation:mt33flash 1.6s ease-out forwards}
@keyframes mt33flash{0%{opacity:0}12%{opacity:1}35%{opacity:.25}55%{opacity:1}100%{opacity:0}}
@media (prefers-reduced-motion:reduce){.mt33-fim-flash{animation:none;opacity:0}}
/* chat: chips com respiro no fim da rolagem lateral, sem scrollbar */
#ma-sugs{mask-image:linear-gradient(90deg,#000 92%,transparent);-webkit-mask-image:linear-gradient(90deg,#000 92%,transparent)}
#ma-sugs button{min-height:36px}
#ma-thread{scrollbar-width:thin}
/* mapa muscular: sem transition de fill (era o flash), seleção evidente */
.mm-svg .mm-m{transition:opacity .15s!important}
.mm-palco{background:radial-gradient(ellipse at 50% 38%,var(--surface-2),transparent 72%);
  border-radius:18px;padding:8px 0 2px}
.mm-palco.tem-sel .mm-m:not(.sel){opacity:.45}
.mm-svg .mm-m.sel{stroke:var(--primary)!important;stroke-width:2.4!important;
  filter:drop-shadow(0 0 5px rgba(var(--primary-rgb),.65))}
.mm-chip{min-height:38px}
.mm-chip.sel{border-color:var(--primary)!important;background:var(--tint-primary)}
.mm-vistas button{min-height:36px;padding:6px 22px}
.mm-modos button{min-height:38px}
.mm-x{width:40px;height:40px}
/* vídeo do exercício: palco e ferramentas com alvo de toque confortável */
.ex-stage{border-radius:0 0 4px 4px}
.ex-tools .btn{min-height:40px;padding:9px 14px}
.ex-x{width:42px;height:42px}
.ex-head h3{font-size:20px;letter-spacing:-.2px}
/* configurações: linhas com alvo maior e respiro consistente */
.pf-toggle-row{min-height:52px}
.list-row{min-height:48px}`;
  document.head.appendChild(css);

  Object.assign(window, { mt33PresetAtual: presetAtualLocal, mt33Diagnostico: dadosDiag });
})();
