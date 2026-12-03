// =====================================================================
// 97. RC 18 — Etapa 3: abertura, carregamentos, modalidade do dia, aniversário e frase do dia
// ---------------------------------------------------------------------
// 1) Abertura: a montanha do Início é desenhada, a bandeirinha sobe até o cume e o "M" aparece nela;
//    a cena some e o app aparece. ~1,6 s, só na abertura do app (não volta ao trocar de aba nem ao
//    recarregar na mesma sessão). Não roda com "reduzir movimento", com descanso do cronômetro em andamento
//    ou com o diagnóstico de abertura na tela. Um toque pula. Não espera nada: o app carrega por baixo.
//    A bandeira do Início ganhou o mesmo "M" (CENA.bandeira, parte 28).
// 2) Carregamentos por etapas: uma etapa de cada vez (a anterior some, a próxima entra), com o desenho da
//    montanha avançando a cada etapa REAL concluída (sem porcentagem inventada).
//    • montagem do plano (runBuildingScreen): mesmas etapas reais de buildingSteps e o mesmo tempo de leitura
//      (parte 43); só a apresentação muda — antes era a lista inteira empilhada;
//    • relatório em PDF (arqGerarPDF): as etapas são as mensagens reais do gerador (arquivo anual, gráficos);
//      erro vira mensagem com "Fechar"; nunca fica preso (prazo de 40 s).
//    • mtEtapasAbrir(titulo) → { passo(txt), fim(txt), erro(txt) } para outras operações demoradas.
//    O cardápio é montado em milissegundos: não ganhou tela de espera (seria espera inventada).
// 3) Modalidade do dia na abertura: só musculação hoje → musculação; só corrida → corrida; as duas → musculação;
//    nenhuma → a última escolha do aluno. Uma vez por dia por aparelho; não mexe se houver treino em
//    andamento/descanso, nem depois de o aluno trocar à mão no dia. A troca manual vira a preferência
//    (state.prefs.modManual) usada nos dias sem treino. Dá para desligar: Perfil › "Abrir na modalidade do dia".
// 4) Aniversário: cartão compacto, nome em destaque, desenho fino nas cores do tema, brilho discreto.
// 5) Frase do dia mais alta no Início por padrão (logo abaixo da saudação, antes dos cartões), mais compacta. Quem já organizou o
//    Início continua com a própria ordem.
// =====================================================================

// ---------- 1. abertura ----------
const MT_ABERTURA_SVG = `<svg viewBox="150 0 240 108" class="ab-svg" aria-hidden="true" fill="none" stroke-linecap="round" stroke-linejoin="round">
  <path class="ab-serra" d="M150 100V86c26-6 48-4 72-12s40-16 64-14 36 10 56 6 32-10 48-8v42z"/>
  <path class="ab-mont" pathLength="100" d="M236 100l46-36 14 10 40-44 54 56v14z"/>
  <path class="ab-neve" d="M326 41l10-11 10 11-5-2-5 4-5-4z"/>
  <path class="ab-frente" d="M196 100c22-8 44-9 66-6s46 3 70-4 40-7 58-3v13z"/>
  <path class="ab-mastro" pathLength="100" d="M336 30V10"/>
  <g class="ab-band"><path class="ab-pano" d="M336 10h17l-5 5 5 5h-17z"/><path class="ab-m" pathLength="100" d="M339.2 17.6v-5.2l2.9 3.4 2.9-3.4v5.2"/></g>
</svg>`;
function mtAberturaPode(){
  try{
    if(sessionStorage.getItem('mt_abertura') === '1') return false;
    if(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return false;
    const r = JSON.parse(localStorage.getItem('mt_descanso') || 'null'); if(r && r.fim && r.fim > Date.now()) return false;
    if(document.getElementById('mt-diag')) return false;
    return true;
  }catch(e){ return false; }
}
function mtAbertura(){
  if(!mtAberturaPode()) return null;
  try{ sessionStorage.setItem('mt_abertura', '1'); }catch(e){}
  const ov = document.createElement('div'); ov.id = 'mt-abertura'; ov.setAttribute('role', 'presentation');
  ov.innerHTML = `<div class="ab-cena">${MT_ABERTURA_SVG}<div class="ab-marca">METATREINO</div></div>`;
  const sai = ()=>{ if(!ov.isConnected || ov.classList.contains('ab-sai')) return; ov.classList.add('ab-sai'); setTimeout(()=>ov.remove(), 380); };
  ov.addEventListener('pointerdown', sai);
  document.body.appendChild(ov);
  setTimeout(sai, 1650);
  setTimeout(()=>{ if(ov.isConnected) ov.remove(); }, 4000);   // nunca fica na frente
  return ov;
}
// a bandeira do Início ganha o mesmo "M"
try{ if(typeof CENA === 'object' && CENA.bandeira && !/c-bandm/.test(CENA.bandeira)) CENA.bandeira += '<path class="c-bandm" d="M339.2 17.6v-5.2l2.9 3.4 2.9-3.4v5.2" stroke-width="1.3"/>'; }catch(e){}
mtAbertura();

// ---------- 2. carregamentos por etapas ----------
const MT_ETAPAS_CENA = `<svg viewBox="150 0 240 108" class="et-svg" aria-hidden="true" fill="none" stroke-linecap="round" stroke-linejoin="round">
  <path class="ab-serra" d="M150 100V86c26-6 48-4 72-12s40-16 64-14 36 10 56 6 32-10 48-8v42z"/>
  <path class="ab-mont et-mont" d="M236 100l46-36 14 10 40-44 54 56v14z"/>
  <path class="ab-frente" d="M196 100c22-8 44-9 66-6s46 3 70-4 40-7 58-3v13z"/>
  <path class="et-trilha" d="M286 100c10-6 18-12 24-20s12-16 18-24 6-14 8-24"/>
  <path class="et-trilha-feita" pathLength="100" d="M286 100c10-6 18-12 24-20s12-16 18-24 6-14 8-24"/>
  <path class="ab-mastro" d="M336 30V10"/><g class="et-band"><path class="ab-pano" d="M336 10h17l-5 5 5 5h-17z"/><path class="ab-m" d="M339.2 17.6v-5.2l2.9 3.4 2.9-3.4v5.2"/></g>
</svg>`;
// montagem do plano: a mesma tela (mesmas etapas e tempos), uma etapa por vez e a cena acompanhando
if(typeof window.runBuildingScreen === 'function'){
  const _buildRC17 = window.runBuildingScreen;
  window.runBuildingScreen = function(m, steps, done, opts){
    const r = _buildRC17.apply(this, arguments);
    try{
      const ov = document.getElementById('building-ov'); const box = ov && ov.querySelector('.mb-box'); if(!box) return r;
      ov.classList.add('mt-etapas');
      if(!box.querySelector('.et-svg')) box.insertAdjacentHTML('afterbegin', `<div class="et-cena">${MT_ETAPAS_CENA}</div>`);
      const bar = document.getElementById('mb-bar');
      const atualiza = ()=>{ const p = Math.min(100, parseFloat(bar && bar.style.width) || 0); box.style.setProperty('--et-p', p); ov.classList.toggle('et-cume', p >= 100); };
      if(bar && window.MutationObserver) new MutationObserver(atualiza).observe(bar, { attributes:true, attributeFilter:['style'] });
      atualiza();
      // nunca fica preso: some sozinha se passar muito do tempo das etapas
      const limite = (steps.length * 1300) + 6000;
      setTimeout(()=>{ if(ov.classList.contains('on') && ov.classList.contains('mt-etapas')){ ov.classList.remove('on'); setTimeout(()=>{ ov.className = ''; ov.innerHTML = ''; ov.setAttribute('style','display:none'); }, 300); } }, limite);
    }catch(e){ console.log('montagem (etapas):', e); }
    return r;
  };
}
// operações demoradas em geral: etapas reais informadas por quem chama
function mtEtapasAbrir(titulo, op){
  op = op || {};
  let ov = document.getElementById('mt-etapas-ov'); if(ov) ov.remove();
  ov = document.createElement('div'); ov.id = 'mt-etapas-ov'; ov.className = 'mt-etapas mt-build'; ov.setAttribute('role', 'status'); ov.setAttribute('aria-live', 'polite');
  ov.innerHTML = `<div class="mb-box"><div class="et-cena">${MT_ETAPAS_CENA}</div><div class="mb-marca">METATREINO</div><div class="mb-t">${mtEsc(titulo)}</div>
    <div class="et-linha"><span class="et-tx"></span></div><div class="et-acoes" hidden><button type="button" class="btn btn-outline">Fechar</button></div></div>`;
  document.body.appendChild(ov); requestAnimationFrame(()=>ov.classList.add('on'));
  const tx = ()=>ov.querySelector('.et-tx'); const box = ov.querySelector('.mb-box');
  let n = 0, total = op.total || 0, fechado = false;
  const fecha = (atraso)=>setTimeout(()=>{ if(fechado) return; fechado = true; ov.classList.remove('on'); setTimeout(()=>ov.remove(), 280); }, atraso || 0);
  const troca = (t)=>{ const el = tx(); if(!el) return; el.classList.remove('et-entra'); void el.offsetWidth; el.textContent = t; el.classList.add('et-entra'); };
  const ctl = {
    passo(t){ if(fechado) return; n++; troca(t); const p = total ? Math.min(95, n/(total+1)*100) : Math.min(90, n*25); box.style.setProperty('--et-p', p); },
    fim(t){ if(fechado) return; box.style.setProperty('--et-p', 100); ov.classList.add('et-cume'); if(t) troca(t); fecha(t ? 700 : 150); },
    erro(t){ if(fechado) return; ov.classList.add('et-erro'); troca(t || 'Não foi possível concluir.'); const a = ov.querySelector('.et-acoes'); a.hidden = false; a.querySelector('button').onclick = ()=>fecha(0); clearTimeout(prazo); },
    fechar(){ fecha(0); }
  };
  const prazo = setTimeout(()=>ctl.erro('Isso está demorando mais que o normal. Confira a internet e tente de novo.'), op.prazo || 40000);
  const _fim = ctl.fim, _fechar = ctl.fechar; ctl.fim = t=>{ clearTimeout(prazo); _fim(t); }; ctl.fechar = ()=>{ clearTimeout(prazo); _fechar(); };
  if(op.primeiro) ctl.passo(op.primeiro);
  return ctl;
}
// relatório em PDF: as mesmas mensagens do gerador viram as etapas
if(typeof window.arqGerarPDF === 'function'){
  const _pdfRC17 = window.arqGerarPDF;
  window.arqGerarPDF = async function(){
    const st = document.getElementById('pdf-status');
    const lift = document.getElementById('pdf-lift'), run = document.getElementById('pdf-run');
    if(!(lift && lift.checked) && !(run && run.checked)) return _pdfRC17.apply(this, arguments);   // validação de sempre, sem tela de espera
    const E = mtEtapasAbrir('Preparando seu relatório', { total:3, primeiro:'Reunindo seus treinos do período' });
    let obs = null;
    if(st && window.MutationObserver){ obs = new MutationObserver(()=>{ const t = (st.textContent||'').trim(); if(!t) return; if(/não foi possível/i.test(t)) E.erro(t.replace(/^⚠️\s*/, '')); else E.passo(t.replace(/\.\.\.$/, '')); }); obs.observe(st, { childList:true, characterData:true, subtree:true }); }
    try{ const r = await _pdfRC17.apply(this, arguments); if(!document.querySelector('#mt-etapas-ov.et-erro')) E.fim('Relatório pronto'); return r; }
    catch(e){ E.erro('Não foi possível gerar o PDF.'); }
    finally{ if(obs) obs.disconnect(); }
  };
}

// ---------- 3. modalidade do dia na abertura ----------
function mtModalidadeDoDia(){
  const L = typeof mtHojeModalidade === 'function' ? mtHojeModalidade('lift') : null;
  const R = typeof mtHojeModalidade === 'function' ? mtHojeModalidade('run') : null;
  const tem = o=>!!(o && o.w && (o.st === 'hoje' || o.st === 'feito'));
  const l = tem(L), r = tem(R);
  if(l) return 'lift';            // só musculação, ou as duas: musculação primeiro
  if(r) return 'run';
  return null;                    // dia sem treino de nenhuma: não é "descanso geral" inventado, só não sugere
}
function mtModalidadeAbertura(){
  try{
    if(!state || !state.modules || !(state.modules.lift && state.modules.lift.plan) || !(state.modules.run && state.modules.run.plan)) return;
    state.prefs = state.prefs || {};
    if(state.prefs.modAuto === false) return;
    const hoje = chaveDia(new Date());
    if(mtLS('mt_mod_sugerida') === hoje) return;
    mtLS('mt_mod_sugerida', hoje);
    if(state.prefs.modManualEm === hoje) return;                       // trocou à mão hoje
    if(typeof restTimerInt !== 'undefined' && restTimerInt != null) return;
    if(((state.modules.lift.plan.workouts)||[]).some(w=>(w.exercises||[]).some(ex=>typeof mtTemSeriesAbertasHoje === 'function' && mtTemSeriesAbertasHoje(ex.id)))) return;   // treino em andamento
    const alvo = mtModalidadeDoDia() || (['lift','run'].includes(state.prefs.modManual) ? state.prefs.modManual : null);
    if(alvo && alvo !== state.active && state.modules[alvo] && state.modules[alvo].plan){ state.active = alvo; window.__mtModSugerida = alvo; }
  }catch(e){ console.log('modalidade do dia:', e); }
}
mtGancho('bootAfterAuth', { antes(){ mtModalidadeAbertura(); } });
// o login pode terminar antes do app-plus.js acabar de carregar (RC 9): nesse caso a abertura já passou — aplica agora
try{ if(window.__mtOk && state && state.user && state.user.profile && state.user.profile.quiz_done){ const antes = state.active; mtModalidadeAbertura(); if(state.active !== antes){ const t = (state.ui && state.ui.tab) || 'home'; if(t === 'home' && !document.querySelector('#modal-back.on')) (typeof goTabSemSalvar === 'function' ? goTabSemSalvar('home') : goTab('home')); } } }catch(e){ console.log('modalidade do dia (tardia):', e); }
mtGancho('switchModule', { depois(to){ try{ state.prefs = state.prefs || {}; state.prefs.modManual = to; state.prefs.modManualEm = chaveDia(new Date()); saveData(); }catch(e){} } });
function mtModAutoLigar(on){ state.prefs = state.prefs || {}; state.prefs.modAuto = !!on; saveData(); toast(on ? 'O app abre na modalidade que você tem hoje.' : 'O app abre na última modalidade que você escolheu.'); }
mtGancho('renderProfile', { depois(){
  try{
    if(document.getElementById('pf-modauto-row')) return;
    if(!(state.modules.lift && state.modules.lift.plan && state.modules.run && state.modules.run.plan)) return;
    const ref = document.getElementById('pf-cargaextra-row') || document.querySelector('#scr-profile .list-row'); if(!ref) return;
    const on = !(state.prefs && state.prefs.modAuto === false);
    const el = document.createElement('label'); el.id = 'pf-modauto-row'; el.className = 'pf-toggle-row';
    el.innerHTML = `<span><b>Abrir na modalidade do dia</b><small>Corrida nos dias de corrida; musculação nos dias de musculação (ou quando há as duas).</small></span><input type="checkbox" ${on?'checked':''} onchange="mtModAutoLigar(this.checked)">`;
    ref.after(el);
  }catch(e){}
}});

// ---------- 4. aniversário ----------
const BDAY2_COM = [
  n=>`${n} no MetaTreino. Que o novo ciclo venha com saúde e boas conquistas.`,
  n=>`Um ano novo começa hoje — e você chega nele com ${n}.`,
  n=>`${n} até aqui. Hoje o melhor treino é comemorar.`,
  n=>`Mais um ano, ${n} e muita estrada pela frente.`,
  n=>`Parabéns pelos ${n}. Que este ano seja leve e forte.`
];
const BDAY2_SEM = [
  ()=>'Que o novo ciclo venha com saúde e disposição.',
  ()=>'Um ano novo começa hoje. Bom momento para cuidar de você.',
  ()=>'Hoje o melhor treino é comemorar.',
  ()=>'Que este ano seja leve, saudável e cheio de conquistas.',
  ()=>'Feliz novo ciclo. O seu plano está pronto quando você quiser.'
];
const BDAY2_ARTE = `<svg viewBox="0 0 64 64" class="bd2-arte" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">
  <circle cx="32" cy="32" r="27" class="bd2-anel"/>
  <path d="M20 46h24M22 46V36a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v10"/><path d="M22 40c2 1.5 4 1.5 6.7 0s4.6-1.5 6.6 0 4.6 1.5 6.7 0"/>
  <path d="M32 34v-5"/><path class="bd2-chama" d="M32 26.4c-1.3-1.1-1.3-2.6 0-4.3 1.3 1.7 1.3 3.2 0 4.3z"/>
  <path class="bd2-brilho b1" d="M16 18l1 2.2 2.2 1-2.2 1L16 24.4l-1-2.2-2.2-1 2.2-1z"/><path class="bd2-brilho b2" d="M48 14l.8 1.7 1.7.8-1.7.8-.8 1.7-.8-1.7-1.7-.8 1.7-.8z"/><path class="bd2-brilho b3" d="M50 40l.7 1.4 1.4.7-1.4.7-.7 1.4-.7-1.4-1.4-.7 1.4-.7z"/>
</svg>`;
window.mtAniversarioDesenha = function(){
  try{
    const card = $('card-birthday'); if(!card || card.classList.contains('hidden')) return;
    const prof = state.user && state.user.profile;
    const nome = String((prof && prof.nickname) || (state.user && state.user.name) || '').trim().split(/\s+/)[0] || 'atleta';
    const total = mtHist().length;
    const i = new Date().getFullYear() % 5;
    const n = `${total} ${total === 1 ? 'treino registrado' : 'treinos registrados'}`;
    const msg = total > 0 ? BDAY2_COM[i](n) : BDAY2_SEM[i]();
    const chave = nome + '|' + msg;
    if(card.dataset.bd2 === chave) return;
    card.dataset.bd2 = chave; card.className = 'card bd2-card'; card.removeAttribute('style');
    card.innerHTML = `${BDAY2_ARTE}<div class="bd2-tx"><small>Hoje é o seu dia</small><b>Feliz aniversário, <span>${mtEsc(nome)}</span></b><p id="bday-msg">${mtEsc(msg.charAt(0).toUpperCase() + msg.slice(1))}</p></div>`;
  }catch(e){ console.log('aniversário (RC 18):', e); }
};

// ---------- 5. frase do dia mais alta (padrão) ----------
try{ if(Array.isArray(INICIO_ORDEM_PADRAO) && INICIO_ORDEM_PADRAO[0] !== 'frase'){ const i = INICIO_ORDEM_PADRAO.indexOf('frase'); if(i > 0){ INICIO_ORDEM_PADRAO.splice(i, 1); INICIO_ORDEM_PADRAO.unshift('frase'); } } }catch(e){}

// ---------- CSS ----------
(function(){ if(document.getElementById('rc18-e3-css')) return; const s = document.createElement('style'); s.id = 'rc18-e3-css';
s.textContent = `
/* abertura */
#mt-abertura{position:fixed;inset:0;z-index:100000;display:grid;place-items:center;background:var(--bg,#0b0e12);transition:opacity .36s ease}
#mt-abertura.ab-sai{opacity:0;pointer-events:none}
#mt-abertura .ab-cena{width:min(78vw,360px);display:grid;justify-items:center;gap:14px;animation:abFundo .35s ease-out both}
#mt-abertura .ab-svg{width:100%;height:auto;overflow:visible}
.ab-serra{fill:color-mix(in srgb,var(--text,#fff) 6%,var(--bg,#0b0e12));stroke:none}
.ab-mont{fill:color-mix(in srgb,var(--text,#fff) 11%,var(--bg,#0b0e12));stroke:color-mix(in srgb,var(--text,#fff) 40%,transparent);stroke-width:1.4}
.ab-neve{fill:color-mix(in srgb,var(--text,#fff) 30%,transparent);stroke:none}
.ab-frente{fill:color-mix(in srgb,var(--text,#fff) 8%,var(--bg,#0b0e12));stroke:none}
.ab-mastro{stroke:var(--primary,#ff6a2b);stroke-width:1.6}
.ab-pano{fill:var(--primary,#ff6a2b);stroke:none}
.ab-m{stroke:var(--bg,#0b0e12);stroke-width:1.3}
#mt-abertura .ab-serra{animation:abSobe .45s .1s ease-out both}
#mt-abertura .ab-mont{stroke-dasharray:100;stroke-dashoffset:100;fill-opacity:0;animation:abDesenha .55s .15s ease-out forwards,abEnche .35s .55s ease-out forwards}
#mt-abertura .ab-neve,#mt-abertura .ab-frente{animation:abSobe .4s .5s ease-out both}
#mt-abertura .ab-mastro{stroke-dasharray:100;stroke-dashoffset:100;animation:abDesenha .3s .72s ease-out forwards}
#mt-abertura .ab-band{transform-box:fill-box;transform-origin:0 50%;animation:abBandeira .38s .95s cubic-bezier(.2,.8,.3,1.2) both}
#mt-abertura .ab-m{stroke-dasharray:100;stroke-dashoffset:100;animation:abDesenha .3s 1.22s ease-out forwards}
#mt-abertura .ab-marca{font:800 12px/1 Outfit,system-ui,sans-serif;letter-spacing:.32em;color:var(--text-dim,#aab);animation:abSobe .45s .6s ease-out both;padding-left:.32em}
@keyframes abFundo{from{opacity:0}to{opacity:1}}
@keyframes abSobe{from{opacity:0;transform:translateY(4px)}to{opacity:1;transform:none}}
@keyframes abDesenha{to{stroke-dashoffset:0}}
@keyframes abEnche{to{fill-opacity:1}}
@keyframes abBandeira{from{transform:scaleX(0);opacity:0}to{transform:none;opacity:1}}
/* bandeira do Início com M */
#app-deco .c-bandm,.c-bandm{stroke:var(--bg,#0b0e12);fill:none}
/* carregamento por etapas */
.mt-etapas .mb-list li{display:none}
.mt-etapas .mb-list li.now{display:flex;animation:etEntra .35s ease-out both}
.mt-etapas .mb-list{min-height:46px;margin:10px 0 0}
.mt-etapas .mb-list li.now{opacity:1!important;color:var(--text-strong,#fff)!important;justify-content:center;text-align:center}
.mt-etapas .mb-list li.now .mb-tx{font-size:15px;line-height:1.35;color:var(--text-strong,#fff);opacity:1}
.mt-etapas .mb-list li.now .mb-ck{display:none}
.mt-etapas .mb-anel,.mt-etapas .mb-spin{display:none}
.mt-etapas .mb-s{display:none}
.mt-etapas .et-cena{width:min(64vw,260px);margin:0 auto 6px}
.mt-etapas .et-svg{width:100%;height:auto;overflow:visible}
.et-trilha{stroke:color-mix(in srgb,var(--text,#fff) 25%,transparent);stroke-width:1.6;stroke-dasharray:1.5 5}
.et-trilha-feita{stroke:var(--primary,#ff6a2b);stroke-width:2.2;stroke-dasharray:100;stroke-dashoffset:calc(100 - var(--et-p,0));transition:stroke-dashoffset .6s ease}
.mt-etapas .et-band{transform-box:fill-box;transform-origin:0 50%;transform:scaleX(0);opacity:0;transition:transform .4s cubic-bezier(.2,.8,.3,1.2),opacity .3s}
.mt-etapas.et-cume .et-band,.mt-etapas.mb-pronto .et-band{transform:none;opacity:1}
#mt-etapas-ov{position:fixed;inset:0;z-index:9500;display:grid;place-items:center;background:color-mix(in srgb,var(--bg,#0b0e12) 94%,transparent);opacity:0;transition:opacity .25s}
#mt-etapas-ov.on{opacity:1}
#mt-etapas-ov .mb-box{width:min(88vw,360px);text-align:center;padding:22px 18px}
#mt-etapas-ov .mb-marca{font:800 11px/1 Outfit,system-ui,sans-serif;letter-spacing:.3em;color:var(--text-mute);margin:6px 0 10px}
#mt-etapas-ov .mb-t{font-weight:800;font-size:18px;color:var(--text-strong)}
.et-linha{min-height:44px;margin-top:10px;color:var(--text-dim);font-size:15px;line-height:1.35}
.et-tx.et-entra{display:inline-block;animation:etEntra .35s ease-out both}
.et-erro .et-linha{color:var(--danger-soft,#f87171)}
.et-acoes{margin-top:12px}
@keyframes etEntra{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}
/* aniversário */
.bd2-card{display:flex;align-items:center;gap:14px;padding:12px 14px;border:1px solid rgba(var(--primary-rgb),.35);background:linear-gradient(110deg,rgba(var(--primary-rgb),.12),transparent 70%)}
.bd2-arte{flex:0 0 auto;width:52px;height:52px;color:var(--primary-2,var(--primary))}
.bd2-anel{stroke-opacity:.35}
.bd2-chama{fill:currentColor;stroke:none}
.bd2-brilho{fill:currentColor;stroke:none;opacity:.8;transform-box:fill-box;transform-origin:center;animation:bdBrilho 1.6s ease-in-out 3 both}
.bd2-brilho.b2{animation-delay:.4s}.bd2-brilho.b3{animation-delay:.8s}
.bd2-tx{min-width:0}
.bd2-tx small{display:block;font-size:11px;font-weight:700;letter-spacing:.12em;text-transform:uppercase;color:var(--text-mute)}
.bd2-tx b{display:block;font-size:16px;line-height:1.25;color:var(--text-strong);margin-top:2px}
.bd2-tx b span{color:var(--primary-2,var(--primary))}
.bd2-tx p{margin:3px 0 0;font-size:13px;line-height:1.4;color:var(--text-dim)}
@keyframes bdBrilho{0%,100%{opacity:.25;transform:scale(.75)}50%{opacity:1;transform:scale(1)}}
/* frase do dia: mais alta e compacta (quem organizou o Início mantém a própria ordem: regra com !important da parte 28) */
#scr-home .wrap > .quote{order:10;padding:10px 14px;margin-bottom:10px}
#scr-home .quote .quote-txt{font-size:14px;line-height:1.4;margin-top:3px}
#scr-home .quote .quote-label{font-size:10px}
.pf-toggle-row{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:12px 14px;border-radius:14px;background:var(--surface);border:1px solid var(--border);margin:8px 0}
.pf-toggle-row small{display:block;color:var(--text-mute);font-size:12px;line-height:1.35;margin-top:2px}
.pf-toggle-row input{flex:0 0 auto;width:20px;height:20px}
@media (prefers-reduced-motion:reduce){.mt-etapas .mb-list li.now,.et-tx.et-entra,.bd2-brilho{animation:none}.et-trilha-feita,.mt-etapas .et-band{transition:none}}
`; document.head.appendChild(s); })();
Object.assign(window, { mtAbertura, mtEtapasAbrir, mtModalidadeDoDia, mtModalidadeAbertura, mtModAutoLigar });
