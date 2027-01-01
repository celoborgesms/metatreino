// ============================================================================================
// RC 29 · Etapa B — experiência durante o treino (aprovada pelo Marcelo em 10/12).
//  1. Contagem final do descanso: um bip curto por segundo nos últimos 10 s (3-2-1 um tom acima).
//     Os bipes são AGENDADOS NO RELÓGIO DO ÁUDIO junto com o som do fim, na mesma lista (restSomAgendado.nodes).
//     Por isso: o redesenho da tela não toca nada (sem repetição); pausar, encerrar, pular e desligar o som
//     cancelam tudo pelo restCancelaSom de sempre; ±15 s e continuar reagendam pelo restAgendaSom de sempre.
//     O fim do descanso (som escolhido, vibração, aviso) não muda. Som desligado = nenhum bipe.
//  2. Preparação dos exercícios por tempo: 5 s antes do cronômetro oficial ("Prepare-se" → "Já!").
//     O tempo oficial começa no fim da preparação: ela nunca entra no tempo registrado. Sair do registro
//     (fechar, outra janela por cima, app em segundo plano) PAUSA a preparação guardando o que falta;
//     ao voltar ao exercício: Retomar ou Cancelar. Só para exercícios medidos em tempo (exUsaTempo).
//  3. Correções: toque repetido no cronômetro da série zerava a contagem; contagem continuava escondida
//     quando outra janela cobria o registro; o botão de vibração do descanso abria a tela de som por cima
//     do registro; "Reiniciar descanso" aparecia junto com o descanso rodando; descanso ficava abaixo da dobra.
//  4. Cartão de descanso do Início: botão "Registrar corrida…" caía na 1ª coluna da grade e espremia o título.
// Nada muda em progressão, cargas, recomendações, periodização ou histórico.
// ============================================================================================

// ---------- preferências (no aparelho, como as outras do som) ----------
function rc29ContagemLigada(){ try{ return localStorage.getItem('mt_descanso_contagem') !== '0'; }catch(e){ return true; } }
function rc29ContagemVibrar(){ try{ return localStorage.getItem('mt_contagem_vibrar') === '1'; }catch(e){ return false; } }
function rc29PrepLigada(){ try{ return localStorage.getItem('mt_cron_preparo') !== '0'; }catch(e){ return true; } }
const RC29_CONTAGEM_S = 10, RC29_PREP_MS = 5000;

// ---------- sons curtos (senoide, ataque suave; nada de onda quadrada) ----------
function rc29Tique(c, t, agudo){
  const o = c.createOscillator(), g = c.createGain();
  let vol = 1; try{ vol = somCfg().vol; }catch(e){}
  o.type = 'sine'; o.frequency.value = agudo ? 1320 : 990;
  const pico = Math.min(0.5, 0.26 * vol);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(pico, t + 0.006);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.07);
  o.connect(g); g.connect(c.destination); o.start(t); o.stop(t + 0.09);
  return o;
}
function rc29Ja(c, t){   // "Já!" e alvo atingido: dois tons curtos, ascendentes
  let vol = 1; try{ vol = somCfg().vol; }catch(e){}
  return [[1175, 0], [1568, 0.09]].map(([f, d])=>{
    const o = c.createOscillator(), g = c.createGain(); o.type = 'sine'; o.frequency.value = f;
    const t0 = t + d, pico = Math.min(0.55, 0.3 * vol);
    g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(pico, t0 + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.16);
    o.connect(g); g.connect(c.destination); o.start(t0); o.stop(t0 + 0.18); return o;
  });
}
function rc29Para(nodes){ (nodes || []).forEach(o=>{ try{ o.stop(0); }catch(e){} try{ o.disconnect(); }catch(e){} }); }
function rc29Audio(){ try{ return (restAudioCtx && restAudioCtx.state === 'running') ? restAudioCtx : null; }catch(e){ return null; } }

// ---------- 1. contagem final do descanso ----------
function rc29AgendaContagem(){
  if(!rc29ContagemLigada() || restMuted || restPausaRestante != null || !restTimerInt) return 0;
  const c = rc29Audio(); if(!c) return 0;
  const seg = (restFimEm - Date.now()) / 1000; if(seg <= 0.3) return 0;
  if(!restSomAgendado) restSomAgendado = { nodes:[], fim:restFimEm };
  let n = 0;
  for(let k = RC29_CONTAGEM_S; k >= 1; k--){
    const dt = seg - k; if(dt < 0.05) continue;
    restSomAgendado.nodes.push(rc29Tique(c, c.currentTime + dt, k <= 3)); n++;
  }
  return n;
}
(function(){
  const _ag = window.restAgendaSom; if(typeof _ag !== 'function') return;
  window.restAgendaSom = function(){ const r = _ag.apply(this, arguments); try{ rc29AgendaContagem(); }catch(e){ console.log('contagem final:', e); } return r; };
})();
// vibração opcional no 3-2-1 (o navegador não agenda vibração: só com o app aberto)
let _rc29UltVib = null;
(function(){
  const _d = window.restDesenha; if(typeof _d !== 'function') return;
  window.restDesenha = function(){
    const r = _d.apply(this, arguments);
    try{
      if(restTimerInt && restPausaRestante == null && rc29ContagemVibrar() && (typeof mtVibOferecer !== 'function' || mtVibOferecer())){
        const left = restRestante();
        if(left >= 1 && left <= 3 && left !== _rc29UltVib){ _rc29UltVib = left; try{ navigator.vibrate && navigator.vibrate(120); }catch(e){} }
        else if(left > 3) _rc29UltVib = null;
      }
    }catch(e){}
    return r;
  };
})();
// descanso retomado depois de reabrir o app: o áudio só destrava num toque. O primeiro toque reagenda.
document.addEventListener('pointerdown', ()=>{
  try{ if(restTimerInt && !restMuted && !rc29Audio()){ unlockRestAudio(); setTimeout(()=>{ try{ restAgendaSom(); }catch(e){} }, 80); } }catch(e){}
}, { capture:true, passive:true });

// botão de vibração do cronômetro: só alterna (antes abria a tela "Som do cronômetro" por cima do registro)
window.rtVibrar = function(){
  try{
    const on = !restVibrarLigado();
    localStorage.setItem('mt_descanso_vibrar', on ? '1' : '0');
    if(on) try{ navigator.vibrate && navigator.vibrate(120); }catch(e){}
    toast(on ? 'Vibração do descanso ligada' : 'Vibração do descanso desligada');
  }catch(e){}
  restDesenha();
};

// configurações na tela "Som do cronômetro"
function rc29SetContagem(on){ try{ localStorage.setItem('mt_descanso_contagem', on ? '1' : '0'); }catch(e){}
  if(on){ unlockRestAudio(); setTimeout(()=>{ const c = rc29Audio(); if(c){ const t = c.currentTime + 0.05; [0, 1, 2].forEach(k=>rc29Tique(c, t + k, k === 2)); } }, 60); }
  try{ if(restTimerInt) restAgendaSom(); }catch(e){} openSomFim(); }
function rc29SetContagemVibrar(on){ try{ localStorage.setItem('mt_contagem_vibrar', on ? '1' : '0'); }catch(e){} if(on) try{ navigator.vibrate && navigator.vibrate([120, 300, 120, 300, 120]); }catch(e){} openSomFim(); }
function rc29SetPrep(on){ try{ localStorage.setItem('mt_cron_preparo', on ? '1' : '0'); }catch(e){} openSomFim(); }
mtGancho('openSomFim', { depois(){
  try{
    const mi = $('modal-inner'); if(!mi || mi.querySelector('#rc29-som')) return;
    const fechar = [...mi.querySelectorAll('button')].reverse().find(b=>/closeModal/.test(b.getAttribute('onclick') || ''));
    const seg = (a, b, onA, onB, selA)=>`<div class="mod-toggle" style="margin:6px 0 0"><button class="seg ${selA ? 'on' : ''}" style="font-size:12px;padding:10px 4px" onclick="${onA}">${a}</button><button class="seg ${selA ? '' : 'on'}" style="font-size:12px;padding:10px 4px" onclick="${onB}">${b}</button></div>`;
    const vib = typeof mtVibOferecer !== 'function' || mtVibOferecer();
    const h = `<div id="rc29-som">
      <div class="section-lbl" style="margin:14px 0 0">Contagem final (últimos ${RC29_CONTAGEM_S} s)</div>
      ${seg('Bipes ligados', 'Sem bipes', 'rc29SetContagem(true)', 'rc29SetContagem(false)', rc29ContagemLigada())}
      ${vib ? seg('Vibrar no 3-2-1', 'Sem vibrar', 'rc29SetContagemVibrar(true)', 'rc29SetContagemVibrar(false)', rc29ContagemVibrar()) : ''}
      <div class="section-lbl" style="margin:14px 0 0">Exercícios por tempo (prancha, isometria)</div>
      ${seg('Preparar 5 s antes', 'Começar na hora', 'rc29SetPrep(true)', 'rc29SetPrep(false)', rc29PrepLigada())}
      <p style="color:var(--text-mute);font-size:12px;line-height:1.5;margin-top:8px">Os bipes seguem o botão "Tocar som / Sem som". Com o app fechado ou em segundo plano o navegador pode não tocar.</p>
    </div>`;
    if(fechar) fechar.insertAdjacentHTML('beforebegin', h); else mi.insertAdjacentHTML('beforeend', h);
  }catch(e){ console.log('som (rc29):', e); }
}});

// ---------- 2. preparação + 3. cronômetro dos exercícios por tempo ----------
let MT_PREP = { exId:null, i:-1, fim:0, resta:null, nodes:[], t:null };
let _rc29CronNodes = [];
function rc29PrepAtiva(){ return !!MT_PREP.exId; }
function rc29PrepSons(){
  rc29Para(MT_PREP.nodes); MT_PREP.nodes = [];
  if(!rc29PrepAtiva() || MT_PREP.resta != null || restMuted) return;
  const c = rc29Audio(); if(!c) return;
  const seg = (MT_PREP.fim - Date.now()) / 1000;
  for(let k = 5; k >= 1; k--){ const dt = seg - k; if(dt > -0.2) MT_PREP.nodes.push(rc29Tique(c, c.currentTime + Math.max(0.01, dt), k <= 3)); }
  if(seg > 0.03) MT_PREP.nodes.push(...rc29Ja(c, c.currentTime + seg));
}
function rc29CronSons(){
  rc29Para(_rc29CronNodes); _rc29CronNodes = [];
  try{
    if(!MT_CRON.exId || !MT_CRON.rodando || !MT_CRON.alvo || restMuted) return;
    const c = rc29Audio(); if(!c) return;
    const feito = (MT_CRON.acum + Date.now() - MT_CRON.ini) / 1000;
    for(let k = 3; k >= 1; k--){ const dt = MT_CRON.alvo - k - feito; if(dt > 0.05) _rc29CronNodes.push(rc29Tique(c, c.currentTime + dt, false)); }
    const dt = MT_CRON.alvo - feito; if(dt > 0.05) _rc29CronNodes.push(...rc29Ja(c, c.currentTime + dt));
  }catch(e){}
}
function _rc29PrepNaTela(){
  return !!(curLog && curLog.exId === MT_PREP.exId && document.visibilityState === 'visible'
    && document.querySelector('#modal-back.on #modal-inner .rc29-prep'));
}
function rc29PrepTick(){
  if(!rc29PrepAtiva() || MT_PREP.resta != null) return;
  if(!_rc29PrepNaTela()){ rc29PrepPausar(true); return; }
  const ms = MT_PREP.fim - Date.now();
  if(ms <= 0){ rc29PrepFim(); return; }
  const n = document.getElementById('rc29-prep-n'); const txt = String(Math.ceil(ms / 1000));
  if(n && n.textContent !== txt) n.textContent = txt;
  const bar = document.getElementById('rc29-prep-bar'); if(bar) bar.style.width = Math.max(0, Math.min(100, 100 - ms / RC29_PREP_MS * 100)) + '%';
}
function rc29PrepIniciar(i){
  rc29PrepCancelar(true);
  MT_PREP = { exId:curLog.exId, i, fim:Date.now() + RC29_PREP_MS, resta:null, nodes:[], t:null };
  try{ unlockRestAudio(); }catch(e){}
  setTimeout(rc29PrepSons, 60);
  try{ telaLigadaPedir('preparo'); }catch(e){}
  MT_PREP.t = setInterval(rc29PrepTick, 100);
  renderSetLogModal();
}
function rc29PrepPausar(auto){
  if(!rc29PrepAtiva() || MT_PREP.resta != null) return;
  MT_PREP.resta = Math.max(0, MT_PREP.fim - Date.now());
  clearInterval(MT_PREP.t); MT_PREP.t = null; rc29Para(MT_PREP.nodes); MT_PREP.nodes = [];
  try{ telaLigadaSoltar('preparo'); }catch(e){}
  if(auto) toast(`Preparação pausada (faltam ${Math.max(1, Math.ceil(MT_PREP.resta / 1000))} s). Volte ao exercício para retomar.`);
  if(curLog && curLog.exId === MT_PREP.exId && document.querySelector('#modal-back.on #modal-inner .rc29-prep')) renderSetLogModal();
}
function rc29PrepRetomar(){
  if(!rc29PrepAtiva() || MT_PREP.resta == null || !curLog || curLog.exId !== MT_PREP.exId) return;
  MT_PREP.fim = Date.now() + Math.max(300, MT_PREP.resta); MT_PREP.resta = null;
  try{ unlockRestAudio(); }catch(e){}
  setTimeout(rc29PrepSons, 60);
  try{ telaLigadaPedir('preparo'); }catch(e){}
  clearInterval(MT_PREP.t); MT_PREP.t = setInterval(rc29PrepTick, 100);
  renderSetLogModal();
}
function rc29PrepCancelar(silencio){
  const ativa = rc29PrepAtiva();
  clearInterval(MT_PREP.t); rc29Para(MT_PREP.nodes);
  MT_PREP = { exId:null, i:-1, fim:0, resta:null, nodes:[], t:null };
  try{ telaLigadaSoltar('preparo'); }catch(e){}
  if(ativa && !silencio){ toast('Preparação cancelada — nada foi registrado.'); if(curLog) renderSetLogModal(); }
}
function rc29PrepJa(){   // "Começar já": pula o resto da preparação
  if(!rc29PrepAtiva() || !curLog || curLog.exId !== MT_PREP.exId) return;
  rc29Para(MT_PREP.nodes); MT_PREP.nodes = [];
  if(!restMuted){ try{ unlockRestAudio(); }catch(e){} const c = rc29Audio(); if(c) rc29Ja(c, c.currentTime + 0.02); }
  MT_PREP.fim = Date.now(); MT_PREP.resta = null;
  rc29PrepFim();
}
const _rc29CronIni = window.mtCronIniciar;
function rc29PrepFim(){
  const i = MT_PREP.i, fim = MT_PREP.fim, ex = MT_PREP.exId;
  clearInterval(MT_PREP.t);
  MT_PREP = { exId:null, i:-1, fim:0, resta:null, nodes:[], t:null };   // o "Já!" já agendado toca até o fim
  try{ telaLigadaSoltar('preparo'); }catch(e){}
  if(!curLog || curLog.exId !== ex) return;
  _rc29CronIni(i);
  // o tempo oficial começa exatamente no "Já!", nunca no toque
  if(MT_CRON.exId === ex && MT_CRON.i === i){ MT_CRON.ini = Math.min(Date.now(), fim); MT_CRON.acum = 0; try{ _cronTick(); }catch(e){} }
  rc29CronSons();
}
if(typeof _rc29CronIni === 'function'){
  window.mtCronIniciar = function(i){
    if(!curLog) return;
    if(MT_CRON.exId === curLog.exId && MT_CRON.i === i) return;                 // já contando esta série: o toque repetido não zera
    if(MT_PREP.exId === curLog.exId && MT_PREP.i === i){ if(MT_PREP.resta != null) rc29PrepRetomar(); return; }   // já preparando
    if(MT_CRON.exId) mtCronDescartar(true);                                     // outra série em contagem: mesma regra de antes
    if(!rc29PrepLigada()){ rc29PrepCancelar(true); const r = _rc29CronIni.apply(this, arguments); rc29CronSons(); return r; }
    rc29PrepIniciar(i);
  };
}
mtGancho('mtCronPausar', { depois(){ rc29Para(_rc29CronNodes); _rc29CronNodes = []; } });
mtGancho('mtCronRetomar', { depois(){ try{ telaLigadaPedir('cronometro'); }catch(e){} rc29CronSons(); } });
mtGancho('_cronFim', { depois(){ rc29Para(_rc29CronNodes); _rc29CronNodes = []; } });
// fechar o registro durante a preparação: pausa (a contagem oficial continua com a regra de antes)
mtGancho('closeSetLog', { antes(){ if(rc29PrepAtiva() && MT_PREP.resta == null){ MT_PREP.resta = Math.max(0, MT_PREP.fim - Date.now()); clearInterval(MT_PREP.t); MT_PREP.t = null; rc29Para(MT_PREP.nodes); MT_PREP.nodes = []; try{ telaLigadaSoltar('preparo'); }catch(e){} toast(`Preparação pausada (faltam ${Math.max(1, Math.ceil(MT_PREP.resta / 1000))} s). Volte ao exercício para retomar.`); } } });
document.addEventListener('visibilitychange', ()=>{ if(document.visibilityState !== 'visible' && rc29PrepAtiva() && MT_PREP.resta == null) rc29PrepPausar(false); });
// contagem oficial sem tela (outra janela cobriu o registro): pausa guardando o tempo, em vez de seguir escondida
setInterval(()=>{
  try{
    if(document.visibilityState !== 'visible' || !MT_CRON.exId || !MT_CRON.rodando) return;
    if(document.getElementById('cron-seg')) return;
    MT_CRON.acum += Date.now() - MT_CRON.ini; MT_CRON.rodando = false;
    rc29Para(_rc29CronNodes); _rc29CronNodes = [];
    try{ telaLigadaSoltar('cronometro'); }catch(e){}
    toast(`Contagem da série pausada em ${fmtTempo(_cronSeg())}. Volte ao exercício para retomar ou concluir.`, 4500);
  }catch(e){}
}, 400);

// painel da preparação, série atual destacada, descanso no topo
mtGancho('renderSetLogModal', { depois(){
  try{
    const mi = $('modal-inner'); if(!mi || !curLog) return;
    // descanso no topo do registro, fixo ao rolar (antes ficava abaixo da dobra)
    const dock = document.getElementById('rt-dock'), tit = mi.querySelector('h3');
    if(dock && tit){ const p = tit.nextElementSibling && tit.nextElementSibling.tagName === 'P' ? tit.nextElementSibling : tit; if(p.nextElementSibling !== dock) p.after(dock); dock.classList.add('rc29-topo'); }
    // "Reiniciar descanso" não aparece junto com o descanso rodando (o CSS esconde enquanto houver descanso)
    mi.querySelectorAll('button').forEach(b=>{ if(/startRestFor\(/.test(b.getAttribute('onclick') || '')) b.classList.add('rc29-reiniciar'); });
    // a próxima série a fazer ganha destaque
    const linhas = [...mi.querySelectorAll('.set-row')].filter(r=>r.querySelector('.set-ok'));
    const prox = linhas.find(r=>!r.classList.contains('feita')); if(prox) prox.classList.add('rc29-prox');
    // preparação do exercício por tempo
    if(!rc29PrepAtiva() || MT_PREP.exId !== curLog.exId) return;
    const dica = mi.querySelector('.cron-dica'); if(dica) dica.remove();
    const btn = linhas[MT_PREP.i] && linhas[MT_PREP.i].querySelector('.set-cron'); if(btn) btn.classList.add('on');
    const pausada = MT_PREP.resta != null;
    const falta = Math.max(1, Math.ceil((pausada ? MT_PREP.resta : MT_PREP.fim - Date.now()) / 1000));
    const pct = Math.max(0, Math.min(100, 100 - (pausada ? MT_PREP.resta : MT_PREP.fim - Date.now()) / RC29_PREP_MS * 100));
    const painel = `<div class="cron-ex rc29-prep${pausada ? ' pausada' : ''}" role="timer" aria-live="polite">
      <div class="cron-top"><span>${pausada ? 'Preparação pausada' : 'Prepare-se'}</span><span>Série ${MT_PREP.i + 1}</span></div>
      <div class="rc29-prep-n mono" id="rc29-prep-n" aria-label="Segundos para começar">${falta}</div>
      <div class="cron-trilho"><i id="rc29-prep-bar" style="width:${pct}%"></i></div><p class="rc29-prep-tx">${pausada ? 'Toque em Retomar quando estiver em posição.' : 'O tempo da série só começa no “Já!”.'}</p>
      <div class="cron-bts">${pausada
        ? `<button type="button" class="btn btn-ghost" onclick="rc29PrepCancelar()">Cancelar</button><button type="button" class="btn btn-primary" onclick="rc29PrepRetomar()">Retomar</button>`
        : `<button type="button" class="btn btn-ghost" onclick="rc29PrepCancelar()">Cancelar</button><button type="button" class="btn btn-primary" onclick="rc29PrepJa()">Começar já</button>`}</div>
    </div>`;
    const ref = linhas[0] ? linhas[0].parentNode : null;
    if(ref) ref.insertAdjacentHTML('afterend', painel);
  }catch(e){ console.log('registro (rc29):', e); }
}});

(function(){ if(document.getElementById('rc29-treino-css')) return; const s = document.createElement('style'); s.id = 'rc29-treino-css';
s.textContent = `
/* descanso no topo do registro de séries: compacto e fixo ao rolar */
#rt-dock.rc29-topo{position:sticky;top:0;z-index:6;margin:10px -6px 6px;padding-top:2px;background:var(--t-modal,var(--bg-2))}
#rt-dock.rc29-topo .rt2.doca{margin:0}
#rt-dock.rc29-topo .rt2.doca .rt2-topo{margin-bottom:4px}
#rt-dock.rc29-topo .rt2.doca .rt2-corpo{flex-direction:row;gap:12px;align-items:center}
#rt-dock.rc29-topo .rt2.doca .rt2-anel{width:92px;height:92px}
#rt-dock.rc29-topo .rt2.doca .rt-tempo{font-size:28px}
#rt-dock.rc29-topo .rt2.doca .rt-sub{font-size:12px;margin-top:2px}
#rt-dock.rc29-topo .rt2.doca .rt2-prox{text-align:left}
#rt-dock.rc29-topo .rt2.doca .rt2-botoes{grid-template-columns:1fr 1fr}
#rt-dock.rc29-topo .rt2.doca .rt2-linha{justify-content:flex-start}
@media (max-width:360px){ #rt-dock.rc29-topo .rt2.doca .rt2-anel{width:78px;height:78px} #rt-dock.rc29-topo .rt2.doca .rt-tempo{font-size:24px} }
body:has(#rest-timer-banner) #modal-inner .rc29-reiniciar{display:none}
/* próxima série: destaque discreto e ✓ na cor principal */
#modal-inner .set-row.rc29-prox{background:var(--tint-primary);box-shadow:inset 0 0 0 1.5px var(--line-primary);border-radius:16px;border-bottom-color:transparent;padding-left:4px;padding-right:4px}
#modal-inner .set-row.rc29-prox .set-ok{background:var(--cheio,var(--primary));border-color:var(--primary);color:var(--on-primary);height:42px}
#modal-inner .set-row.feita .set-in{opacity:.72}
#modal-inner .set-row .set-in{font-size:18px;font-weight:700}
/* preparação */
.rc29-prep{border-color:var(--line-prep,var(--line-primary));background:var(--tint-prep,var(--tint-primary))}
.rc29-prep .cron-trilho i{background:var(--prep,var(--primary))}
.rc29-prep-n{font-size:64px;font-weight:900;text-align:center;line-height:1;margin:6px 0 8px;color:var(--text-strong,var(--text))}
.rc29-prep.pausada .rc29-prep-n{color:var(--text-dim)}
.rc29-prep-tx{margin:-4px 0 10px;font-size:12px;color:var(--text-dim);text-align:center}
/* Início: cartão de descanso — todo filho que não é ícone/título/subtítulo ocupa a linha inteira */
html .rest-card > :not(.rest-emoji):not(.rest-title):not(.rest-sub){grid-column:1/-1}
`; document.head.appendChild(s); })();

Object.assign(window, { rc29ContagemLigada, rc29PrepLigada, rc29AgendaContagem, rc29SetContagem, rc29SetContagemVibrar, rc29SetPrep,
  rc29PrepCancelar, rc29PrepRetomar, rc29PrepJa, rc29PrepPausar, MT_PREP_get: ()=>MT_PREP });
