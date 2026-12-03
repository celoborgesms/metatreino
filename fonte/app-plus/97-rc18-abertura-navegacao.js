// =====================================================================
// 97. RC 18 — Etapa 3: abertura, carregamentos, modalidade do dia, aniversário e frase do dia
// ---------------------------------------------------------------------
// 1) Abertura: a montanha do Início é desenhada, a bandeirinha sobe até o cume e o "M" aparece nela;
//    a cena some e o app aparece. Ajuste RC 18: animação completa de ~2,5 s, sem corte; depois, transição de
//    0,6 s se o app já está pronto, ou a cena final parada até o carregamento real terminar (máx. 9 s).
//    Só na abertura do app (não volta ao trocar de aba nem ao recarregar na mesma sessão). Não roda com
//    "reduzir movimento", com descanso do cronômetro em andamento ou com o diagnóstico de abertura na tela.
//    A bandeira do Início ganhou o mesmo "M" (CENA.bandeira, parte 28).
// 2) Carregamentos por etapas: uma etapa de cada vez (a anterior some, a próxima entra), avançando a cada etapa
//    REAL concluída (sem porcentagem inventada). Ajuste RC 18: a montagem do plano tem cena própria por modalidade
//    (musculação: barra + ficha real + grupos; corrida: percurso + corredor + semana real) — a montanha ficou só
//    na abertura e no relatório em PDF.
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
// RC 18 (ajuste): a animação inteira leva ~2,5 s e não é interrompida. Depois dela:
//  • app pronto (login resolvido: window.__mtOk e sem "restaurando") → transição suave de 0,6 s para o app;
//  • app ainda carregando → a cena final fica parada (a bandeira com o M) até o carregamento real terminar,
//    com limite de 9 s (o diagnóstico de abertura do index.html só entra aos 16 s). Um toque só sai depois que a
//    animação terminou. Nenhuma espera é acrescentada quando o app já está pronto.
const MT_ABERTURA_ANIM = 2500, MT_ABERTURA_MAX = 9000;
function _mtAppPronto(){ try{ return !!window.__mtOk && !document.documentElement.classList.contains('restaurando'); }catch(e){ return true; } }
function mtAbertura(){
  if(!mtAberturaPode()) return null;
  try{ sessionStorage.setItem('mt_abertura', '1'); }catch(e){}
  const ov = document.createElement('div'); ov.id = 'mt-abertura'; ov.setAttribute('role', 'presentation');
  ov.innerHTML = `<div class="ab-cena">${MT_ABERTURA_SVG}<div class="ab-marca">METATREINO</div></div>`;
  const t0 = Date.now(); let terminou = false;
  const sai = ()=>{ if(!ov.isConnected || ov.classList.contains('ab-sai')) return; ov.classList.add('ab-sai'); setTimeout(()=>ov.remove(), 650); };
  ov.addEventListener('pointerdown', ()=>{ if(terminou) sai(); });       // durante a animação, o toque não corta
  document.body.appendChild(ov);
  const confere = ()=>{
    if(!ov.isConnected || ov.classList.contains('ab-sai')) return;
    if(_mtAppPronto() || Date.now() - t0 >= MT_ABERTURA_MAX) return sai();
    ov.classList.add('ab-espera'); setTimeout(confere, 150);              // ainda carregando: espera o carregamento real
  };
  setTimeout(()=>{ terminou = true; confere(); }, MT_ABERTURA_ANIM);
  setTimeout(()=>{ if(ov.isConnected) ov.remove(); }, MT_ABERTURA_MAX + 1500);   // nunca fica na frente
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
// ---------- montagem do plano: cena própria de cada modalidade ----------
// RC 18 (ajuste): a montanha e a bandeira ficam só na abertura (identidade geral). A montagem ganhou uma cena por
// modalidade, alimentada SÓ pelo que é real:
//  • as etapas são as mesmas de buildingSteps (o texto real fica embaixo); o título de cada etapa vem do tipo dela
//    (o ícone que buildingSteps já usa: objetivo, exercícios, dias, padrões, séries, histórico, prova, pronto);
//  • o conteúdo da cena é o plano que acabou de ser gerado (o plano já está pronto quando a tela abre):
//    musculação → barra animada e a ficha com os treinos de verdade (letra, grupos, dia) entrando um a um e os
//    grupos musculares do plano se acendendo; corrida → percurso sendo desenhado com o corredor na ponta e a semana
//    com as sessões reais (dia e duração).
//  • o avanço é o das etapas concluídas (sem porcentagem). Nada aqui mexe no plano, nos tempos ou no fim da tela.
const MT_FASE_LIFT = { '🎯':'Definindo o objetivo do treino', '🏋️':'Selecionando os exercícios', '📅':'Organizando a rotina da semana',
  '🧠':'Distribuindo os grupos musculares', '📊':'Organizando séries e repetições', '🧩':'Analisando seu histórico de treinamento', '✅':'Preparando seu treino' };
const MT_FASE_RUN = { '🎯':'Definindo a sua meta', '🏃':'Avaliando seu nível e sua evolução', '🛣️':'Ajustando distâncias e intensidades',
  '📅':'Organizando os treinos da semana', '🏁':'Alinhando o plano com a sua prova', '🧩':'Analisando seu histórico de corrida', '✅':'Preparando seu planejamento' };
// mesma escolha de etapas da tela base (até 6, pelas prioridades) para saber o tipo de cada <li>
function _mtEtapasVisiveis(steps){
  if(!Array.isArray(steps)) return [];
  if(steps.length <= 6) return steps;
  return steps.map((x,idx)=>({ x, idx, pri:x.pri||2 })).sort((a,b)=>a.pri-b.pri || a.idx-b.idx).slice(0,6).map(o=>o.idx).sort((a,b)=>a-b).map(i=>steps[i]);
}
function _mtFaseDe(m, s){ const T = m === 'run' ? MT_FASE_RUN : MT_FASE_LIFT; const e = String((s && s.emo) || '').replace(/️/g, ''); const k = Object.keys(T).find(x=>x.replace(/️/g, '') === e); return k ? T[k] : (m === 'run' ? 'Estruturando seu plano de corrida' : 'Montando sua ficha'); }
const _MT_DIAS1 = ['','Seg','Ter','Qua','Qui','Sex','Sáb','Dom'];
function _mtCenaLift(){
  const ws = (((state.modules.lift||{}).plan||{}).workouts||[]).slice().sort((a,b)=>a.dayIdx - b.dayIdx).slice(0,6);
  const grupos = [...new Set(ws.flatMap(w=>(w.parts||[]).map(String)))].slice(0,8);
  return `<div class="ld ld-lift" aria-hidden="true">
    <svg class="ld-barra" viewBox="0 0 120 44" fill="none" stroke-linecap="round" stroke-linejoin="round">
      <g class="ld-ergue"><path class="ld-haste" d="M16 22h88"/><rect class="ld-anilha" x="18" y="9" width="7" height="26" rx="2"/><rect class="ld-anilha" x="27" y="13" width="5" height="18" rx="1.5"/>
      <rect class="ld-anilha" x="95" y="9" width="7" height="26" rx="2"/><rect class="ld-anilha" x="88" y="13" width="5" height="18" rx="1.5"/></g>
      <path class="ld-chao" d="M8 42h104"/></svg>
    <div class="ld-ficha"><div class="ld-ficha-h"><span>Sua ficha</span><small>${ws.length ? `${ws.length} ${ws.length === 1 ? 'treino' : 'treinos'}` : ''}</small></div>
      ${ws.map((w,i)=>`<div class="ld-row" data-i="${i}"><b>${mtEsc(String(w.k||'').slice(0,2))}</b><span>${mtEsc((w.parts||[]).slice(0,3).join(' · ') || w.name || '')}</span><i>${_MT_DIAS1[w.dayIdx]||''}</i></div>`).join('')}</div>
    ${grupos.length ? `<div class="ld-grupos">${grupos.map((g,i)=>`<span data-i="${i}">${mtEsc(g)}</span>`).join('')}</div>` : ''}
  </div>`;
}
function _mtCenaRun(){
  const ws = (((state.modules.run||{}).plan||{}).workouts||[]);
  const porDia = {}; ws.forEach(w=>{ porDia[w.dayIdx] = (porDia[w.dayIdx]||0) + (+w.duration || 30); });
  const max = Math.max(1, ...Object.values(porDia));
  return `<div class="ld ld-run" aria-hidden="true">
    <svg class="ld-pista" viewBox="0 0 240 96" fill="none" stroke-linecap="round" stroke-linejoin="round">
      <path class="ld-rota-base" d="M14 78C44 78 50 34 86 34s38 38 72 38 42-48 70-50"/>
      <path class="ld-rota" pathLength="100" d="M14 78C44 78 50 34 86 34s38 38 72 38 42-48 70-50"/>
      <g class="ld-km">${[18,40,62,84].map((p,i)=>`<circle data-p="${p}" r="2.6"/>`).join('')}</g>
      <g class="ld-corredor"><g class="ld-corpo"><circle cx="0" cy="-17" r="3"/><path d="M0-13.5l-1.8 7.5M-1.8-6l4.5 3.2 1.6 5.6M-1.8-6l-3.8 3.6-4.4-.6M-.6-11.6l4.4 2.6 3.6-2.2M-.8-11.4l-4 2.8-.6 4"/></g></g>
    </svg>
    <div class="ld-semana">${[1,2,3,4,5,6,7].map(d=>`<div class="ld-dia${porDia[d] ? ' tem' : ''}" data-d="${d}"><i style="--h:${porDia[d] ? Math.max(28, Math.round(porDia[d]/max*100)) : 8}%"></i><small>${_MT_DIAS1[d].charAt(0)}</small></div>`).join('')}</div>
  </div>`;
}
// coloca o corredor e as marcas de km sobre o trecho já desenhado (posição real no traçado)
function _mtRunPosiciona(box, p){
  try{
    const rota = box.querySelector('.ld-rota'), cor = box.querySelector('.ld-corredor'); if(!rota || !cor || !rota.getTotalLength) return;
    const L = rota.getTotalLength(); const pt = rota.getPointAtLength(L * Math.max(0.02, Math.min(1, p/100)));
    cor.style.transform = `translate(${pt.x.toFixed(1)}px, ${pt.y.toFixed(1)}px)`;
    box.querySelectorAll('.ld-km circle').forEach(c=>{ const q = +c.dataset.p; const k = rota.getPointAtLength(L * q/100); c.setAttribute('cx', k.x.toFixed(1)); c.setAttribute('cy', k.y.toFixed(1)); c.classList.toggle('on', p >= q); });
  }catch(e){}
}
if(typeof window.runBuildingScreen === 'function'){
  const _buildRC17 = window.runBuildingScreen;
  window.runBuildingScreen = function(m, steps, done, opts){
    const r = _buildRC17.apply(this, arguments);
    try{
      const ov = document.getElementById('building-ov'); const box = ov && ov.querySelector('.mb-box'); if(!box) return r;
      const mod = m === 'run' ? 'run' : 'lift';
      const idRun = String(Date.now()) + Math.random(); ov.dataset.mtRun = idRun;   // o limite de tempo vale só para ESTA montagem
      ov.classList.add('mt-etapas', 'mt-monta', 'mt-monta-' + mod);
      box.querySelectorAll('.et-cena, .ld').forEach(e=>e.remove());
      box.insertAdjacentHTML('afterbegin', mod === 'run' ? _mtCenaRun() : _mtCenaLift());
      const lista = box.querySelector('.mb-list'); if(lista && !box.querySelector('.ld-fase')) lista.insertAdjacentHTML('beforebegin', '<div class="ld-fase" aria-live="polite"></div>');
      const vis = _mtEtapasVisiveis(steps);
      const bar = document.getElementById('mb-bar');
      let faseAtual = '';
      const atualiza = ()=>{
        const p = Math.min(100, parseFloat(bar && bar.style.width) || 0); box.style.setProperty('--et-p', p); ov.classList.toggle('et-cume', p >= 100);
        // etapa atual (a que está "now") → título da fase, pelo tipo real da etapa
        const lis = [...box.querySelectorAll('.mb-list li')]; const i = lis.findIndex(li=>li.classList.contains('now'));
        const nT = (((state.modules[mod]||{}).plan||{}).workouts||[]).length;
        const fase = i >= 0 ? _mtFaseDe(mod, vis[i]) : (p >= 100 && nT ? (mod === 'run' ? `${nT} ${nT === 1 ? 'sessão' : 'sessões'} por semana` : `${nT} ${nT === 1 ? 'treino' : 'treinos'} na sua ficha`) : '');
        const el = box.querySelector('.ld-fase');
        if(el && fase && fase !== faseAtual){ faseAtual = fase; el.classList.remove('et-entra'); void el.offsetWidth; el.textContent = fase; el.classList.add('et-entra'); }
        // a cena avança junto com as etapas concluídas
        const feitas = lis.filter(li=>li.classList.contains('ok')).length + (i >= 0 ? 1 : 0); const fr = lis.length ? feitas/lis.length : 0;
        if(mod === 'lift'){
          const rows = [...box.querySelectorAll('.ld-row')]; rows.forEach((rw,j)=>rw.classList.toggle('on', fr >= (j+1)/(rows.length+1) || p >= 100));
          const gs = [...box.querySelectorAll('.ld-grupos span')]; gs.forEach((g,j)=>g.classList.toggle('on', fr >= 0.25 + 0.6*j/Math.max(1, gs.length) || p >= 100));
        } else {
          box.style.setProperty('--et-p-run', Math.round(fr*100)); _mtRunPosiciona(box, Math.max(4, fr*100));
          box.querySelectorAll('.ld-dia').forEach(d=>d.classList.toggle('on', fr >= 0.5 || p >= 100));
        }
      };
      if(window.MutationObserver){
        if(bar) new MutationObserver(atualiza).observe(bar, { attributes:true, attributeFilter:['style'] });
        if(lista) new MutationObserver(atualiza).observe(lista, { attributes:true, subtree:true, attributeFilter:['class'] });
      }
      atualiza();
      // nunca fica preso: some sozinha se passar muito do tempo das etapas
      const limite = (steps.length * 1300) + 6000;
      setTimeout(()=>{ if(ov.dataset.mtRun === idRun && ov.classList.contains('on') && ov.classList.contains('mt-etapas')){ ov.classList.remove('on'); setTimeout(()=>{ ov.className = ''; ov.innerHTML = ''; ov.setAttribute('style','display:none'); }, 300); } }, limite);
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
#mt-abertura{position:fixed;inset:0;z-index:100000;display:grid;place-items:center;background:var(--bg,#0b0e12);transition:opacity .6s ease}
#mt-abertura.ab-sai{opacity:0;pointer-events:none}
#mt-abertura.ab-sai .ab-cena{transform:scale(1.03);transition:transform .6s ease}
#mt-abertura.ab-espera .ab-marca{animation:abRespira 1.6s ease-in-out infinite}
#mt-abertura .ab-cena{width:min(78vw,360px);display:grid;justify-items:center;gap:14px;animation:abFundo .5s ease-out both}
#mt-abertura .ab-svg{width:100%;height:auto;overflow:visible}
.ab-serra{fill:color-mix(in srgb,var(--text,#fff) 6%,var(--bg,#0b0e12));stroke:none}
.ab-mont{fill:color-mix(in srgb,var(--text,#fff) 11%,var(--bg,#0b0e12));stroke:color-mix(in srgb,var(--text,#fff) 40%,transparent);stroke-width:1.4}
.ab-neve{fill:color-mix(in srgb,var(--text,#fff) 30%,transparent);stroke:none}
.ab-frente{fill:color-mix(in srgb,var(--text,#fff) 8%,var(--bg,#0b0e12));stroke:none}
.ab-mastro{stroke:var(--primary,#ff6a2b);stroke-width:1.6}
.ab-pano{fill:var(--primary,#ff6a2b);stroke:none}
.ab-m{stroke:var(--bg,#0b0e12);stroke-width:1.3}
#mt-abertura .ab-serra{animation:abSobe .6s .2s ease-out both}
#mt-abertura .ab-mont{stroke-dasharray:100;stroke-dashoffset:100;fill-opacity:0;animation:abDesenha .85s .3s ease-in-out forwards,abEnche .5s .95s ease-out forwards}
#mt-abertura .ab-neve,#mt-abertura .ab-frente{animation:abSobe .5s 1s ease-out both}
#mt-abertura .ab-mastro{stroke-dasharray:100;stroke-dashoffset:100;animation:abDesenha .4s 1.3s ease-out forwards}
#mt-abertura .ab-band{transform-box:fill-box;transform-origin:0 50%;animation:abBandeira .5s 1.65s cubic-bezier(.2,.8,.3,1.2) both}
#mt-abertura .ab-m{stroke-dasharray:100;stroke-dashoffset:100;animation:abDesenha .45s 2.05s ease-out forwards}
#mt-abertura .ab-marca{font:800 12px/1 Outfit,system-ui,sans-serif;letter-spacing:.32em;color:var(--text-dim,#aab);animation:abSobe .6s .9s ease-out both;padding-left:.32em}
@keyframes abFundo{from{opacity:0}to{opacity:1}}
@keyframes abSobe{from{opacity:0;transform:translateY(4px)}to{opacity:1;transform:none}}
@keyframes abDesenha{to{stroke-dashoffset:0}}
@keyframes abEnche{to{fill-opacity:1}}
@keyframes abBandeira{from{transform:scaleX(0);opacity:0}to{transform:none;opacity:1}}
@keyframes abRespira{0%,100%{opacity:1}50%{opacity:.55}}
/* montagem do plano: cena por modalidade (sem montanha) */
.mt-monta .et-cena{display:none}
.mt-monta .mb-list li.now{display:block;font-size:13px}
.mt-monta .mb-list li.now .mb-tx{font-size:13.5px;font-weight:500;color:var(--text-dim,#aab)!important}
.mt-monta .mb-list li.now .mb-tx b{color:var(--text,#eee)}
.ld-fase{min-height:24px;margin-top:12px;font-weight:800;font-size:16.5px;line-height:1.3;color:var(--text-strong,#fff)}
.ld-fase.et-entra{animation:etEntra .35s ease-out both}
.ld{width:min(80vw,300px);margin:0 auto 6px;display:grid;justify-items:center;gap:10px}
/* musculação */
.ld-barra{width:120px;height:44px;overflow:visible}
.ld-haste{stroke:color-mix(in srgb,var(--text,#fff) 55%,transparent);stroke-width:3}
.ld-anilha{fill:color-mix(in srgb,var(--primary,#ff6a2b) 85%,transparent);stroke:none}
.ld-chao{stroke:color-mix(in srgb,var(--text,#fff) 18%,transparent);stroke-width:1.5}
.ld-ergue{animation:ldErgue 1.8s ease-in-out infinite}
@keyframes ldErgue{0%,100%{transform:translateY(5px)}45%,60%{transform:translateY(-3px)}}
.ld-ficha{width:100%;text-align:left;border:1px solid var(--border,rgba(255,255,255,.12));border-radius:14px;background:var(--surface,rgba(255,255,255,.04));padding:9px 10px 6px}
.ld-ficha-h{display:flex;justify-content:space-between;align-items:baseline;font:800 11px/1 Outfit,system-ui,sans-serif;letter-spacing:.14em;text-transform:uppercase;color:var(--text-mute,#889);margin-bottom:6px}
.ld-ficha-h small{letter-spacing:0;text-transform:none;font-weight:600}
.ld-row{display:grid;grid-template-columns:26px 1fr auto;gap:8px;align-items:center;padding:5px 2px;border-top:1px solid color-mix(in srgb,var(--text,#fff) 7%,transparent);opacity:.18;transform:translateX(-6px);transition:opacity .45s ease,transform .45s ease}
.ld-row.on{opacity:1;transform:none}
.ld-row b{display:grid;place-items:center;width:24px;height:24px;border-radius:7px;background:rgba(var(--primary-rgb,255,106,43),.16);color:var(--primary-2,var(--primary));font-size:12.5px}
.ld-row span{font-size:12.5px;color:var(--text,#eee);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0}
.ld-row i{font-style:normal;font-size:11.5px;color:var(--text-mute,#889)}
.ld-grupos{display:flex;flex-wrap:wrap;justify-content:center;gap:5px}
.ld-grupos span{font-size:11px;font-weight:700;padding:4px 8px;border-radius:999px;border:1px solid var(--border,rgba(255,255,255,.12));color:var(--text-mute,#889);transition:all .4s ease}
.ld-grupos span.on{border-color:rgba(var(--primary-rgb,255,106,43),.55);color:var(--text-strong,#fff);background:rgba(var(--primary-rgb,255,106,43),.14)}
/* corrida */
.ld-pista{width:100%;height:auto;overflow:visible}
.ld-rota-base{stroke:color-mix(in srgb,var(--text,#fff) 16%,transparent);stroke-width:2;stroke-dasharray:2 6}
.ld-rota{stroke:var(--primary,#2fd4b5);stroke-width:3.2;stroke-dasharray:100;stroke-dashoffset:calc(100 - var(--et-p-run,0));transition:stroke-dashoffset .9s ease}
.ld-km circle{fill:var(--bg,#0b0e12);stroke:color-mix(in srgb,var(--text,#fff) 30%,transparent);stroke-width:1.5;transition:all .4s}
.ld-km circle.on{fill:var(--primary,#2fd4b5);stroke:var(--primary,#2fd4b5)}
.ld-corredor{transition:transform .9s ease}
.ld-corpo{fill:none;stroke:var(--text-strong,#fff);stroke-width:2;stroke-linecap:round;stroke-linejoin:round;animation:ldPassada .5s ease-in-out infinite alternate}
.ld-corpo circle{fill:var(--text-strong,#fff);stroke:none}
@keyframes ldPassada{from{transform:translateY(0)}to{transform:translateY(-1.6px)}}
.ld-semana{display:grid;grid-template-columns:repeat(7,1fr);gap:6px;width:100%;height:58px;align-items:end}
.ld-dia{display:grid;grid-template-rows:1fr auto;height:100%;align-items:end;justify-items:center;gap:3px}
.ld-dia i{display:block;width:70%;height:var(--h);max-height:100%;border-radius:4px 4px 2px 2px;background:color-mix(in srgb,var(--text,#fff) 10%,transparent);transform:scaleY(.15);transform-origin:bottom;transition:transform .6s ease,background .4s}
.ld-dia.on i{transform:none}
.ld-dia.tem.on i{background:var(--primary,#2fd4b5)}
.ld-dia:not(.tem) i{height:4px;border-radius:2px}
.ld-dia small{font-size:10.5px;color:var(--text-mute,#889);font-weight:700}
@media (prefers-reduced-motion:reduce){.ld-ergue,.ld-corpo,#mt-abertura.ab-espera .ab-marca{animation:none}.ld-row,.ld-rota,.ld-corredor,.ld-dia i{transition:none}}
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
