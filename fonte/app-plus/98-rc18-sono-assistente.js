// =====================================================================
// 98. RC 18 — Etapa 4: sono de dias anteriores, personalidades e integração do Meta Assistente
// ---------------------------------------------------------------------
// 1) Sono: "Registrar outra noite" no histórico do sono (noites sem registro dos últimos 14 dias + qualquer data
//    até 180 dias atrás). A noite é guardada no dia em que a pessoa ACORDOU (o mesmo critério de sempre, parte 76),
//    e o formulário diz "noite de domingo (29/11) para segunda (30/11)". Usa o mesmo formulário e a mesma gravação
//    (sonoRegistrar/sonoRegSalva, parte 81): não duplica noite, não mexe em outros dias, entra na junção entre
//    aparelhos pelo campo "em" e atualiza médias, gráficos e o motor do assistente na hora. Data futura é recusada.
// 2) Personalidade do Meta Assistente (state.prefs.maPersona, na conta): Parceiro e motivador (padrão, o jeito de
//    sempre), Direto e exigente, Calmo e equilibrado, Analítico e técnico. Muda SÓ a redação, num ponto único
//    (maReply e o balão): abertura, fecho, emojis, frases de incentivo e, conforme o estilo, uma linha com os dados
//    reais (analítico) ou a cobrança do plano da semana (direto). Frases de segurança (dor, médico, profissional,
//    diagnóstico, gestação…) e números nunca são removidos nem alterados; cálculos e regras são os mesmos.
// 3) Integração: novas regras no motor (parte 86), todas só com dados registrados e dizendo o que é estimativa:
//    sono ruim + corrida forte hoje · pernas hoje + corrida de qualidade amanhã · cargas prontas para subir com
//    recuperação ruim (segura a progressão) · constância em várias frentes · água abaixo da meta nos dias anotados.
//    Pergunta nova "Visão geral": sono, alimentação/água, musculação, corrida e recuperação, cada item marcado como
//    registrado, estimado ou sem registro. A abertura do assistente não chama mais de "dia de descanso" o dia em que
//    só a outra modalidade descansa.
// 4) Avisos importantes (orientação de recuperação "atenção" de hoje e atividade com dados inconsistentes) vão para o
//    Meta Assistente — balão e primeira mensagem ao abrir — em vez de um cartão a mais no Início. O resto segue igual.
// 5) Frases do dia revisadas: sem culpa, sem "preguiça", menos clichê; alternam motivação, reflexão e constância
//    (lista intercalada: dias seguidos trocam o tipo) e só repetem depois de passar por todas.
// =====================================================================

// ---------- 1. sono de dias anteriores ----------
const _MT_DIAS_SEM = ['domingo','segunda','terça','quarta','quinta','sexta','sábado'];
function _sonoDkValida(dk){ if(!/^\d{4}-\d{2}-\d{2}$/.test(String(dk||''))) return false; const hoje = _sonoHoje(); const lim = chaveDia(new Date(Date.now() - 180*86400000)); return dk <= hoje && dk >= lim; }
function sonoNoiteTxt(dk){
  const fim = new Date(dk + 'T12:00:00'), ini = new Date(fim.getTime() - 86400000);
  const f = d=>d.toLocaleDateString('pt-BR', { day:'2-digit', month:'2-digit' });
  return `noite de ${_MT_DIAS_SEM[ini.getDay()]} (${f(ini)}) para ${_MT_DIAS_SEM[fim.getDay()]} (${f(fim)})`;
}
if(typeof window.sonoRegistrar === 'function'){
  const _sonoRegRC17 = window.sonoRegistrar;
  window.sonoRegistrar = function(dk){
    if(dk && !_sonoDkValida(dk)){ toast(dk > _sonoHoje() ? 'Essa noite ainda não aconteceu.' : 'Dá para registrar noites dos últimos 180 dias.'); return; }
    const r = _sonoRegRC17.apply(this, arguments);
    try{ const d = dk || _sonoHoje(); const p = document.querySelector('#sono-reg > p.mt-muted'); if(p) p.innerHTML = `${d === _sonoHoje() ? 'Última noite' : 'Registro de uma noite anterior'}: <b>${sonoNoiteTxt(d)}</b>. Preencha só o que quiser.`; }catch(e){}
    return r;
  };
}
function sonoOutraNoite(v){ if(!v) return; window.__sonoDaLista = true; sonoRegistrar(v); }
mtGancho('openSono', { depois(){
  try{
    const tela = $('sono-tela'); if(!tela || tela.querySelector('#sono-outra')) return;
    const bt = [...tela.querySelectorAll('button.btn-primary')].find(b=>/sonoRegistrar\(\)/.test(b.getAttribute('onclick')||'')); if(!bt) return;
    const falta = []; for(let i=1;i<=14;i++){ const dk = chaveDia(new Date(Date.now() - i*86400000)); if(!sonoNoite(dk)) falta.push(dk); }
    const hoje = _sonoHoje(), min = chaveDia(new Date(Date.now() - 180*86400000));
    const box = document.createElement('div'); box.id = 'sono-outra';
    box.innerHTML = `<details class="integ-sec sono-outra"${falta.length ? ' open' : ''}><summary>Registrar ou corrigir outra noite</summary>
      ${falta.length ? `<p class="integ-mini">Noites sem registro nos últimos 14 dias (a noite fica no dia em que você acordou):</p><div class="sono-faltam">${falta.slice(0,8).map(dk=>{ const d = new Date(dk+'T12:00:00'); return `<button type="button" onclick="sonoOutraNoite('${dk}')">${d.toLocaleDateString('pt-BR',{ weekday:'short', day:'2-digit', month:'2-digit' })}</button>`; }).join('')}</div>` : '<p class="integ-mini">Todas as noites dos últimos 14 dias estão registradas. Toque numa noite da lista para corrigir.</p>'}
      <label class="sono-data">Outra data (dia em que acordou)<input class="input mono" type="date" id="sono-outra-dt" min="${min}" max="${hoje}"></label>
      <button type="button" class="btn btn-outline btn-block" style="margin-top:8px" onclick="sonoOutraNoite(document.getElementById('sono-outra-dt').value)">Abrir esta noite</button></details>`;
    bt.after(box);
    tela.querySelectorAll('.integ-item').forEach(b=>{ if(/sonoRegistrar\('/.test(b.getAttribute('onclick')||'')) b.addEventListener('click', ()=>{ window.__sonoDaLista = true; }, true); });
  }catch(e){ console.log('sono (outra noite):', e); }
}});
mtGancho('sonoRegSalva', { depois(){ try{ if(window.__sonoDaLista && !document.querySelector('#modal-back.on')){ window.__sonoDaLista = false; setTimeout(()=>{ try{ openSono(); }catch(e){} }, 60); } }catch(e){} } });

// ---------- 2. personalidades ----------
const MA_PERSONAS = {
  parceiro: { nome:'Parceiro e motivador', desc:'Próximo e amigável. Incentiva a continuidade e reconhece as pequenas evoluções.', ex:'Mais uma semana registrada — é assim que o hábito se firma. Tô acompanhando com você.' },
  direto: { nome:'Direto e exigente', desc:'Firme e objetivo. Cobra o plano com os seus números, sem elogio à toa e sem humilhar.', ex:'Plano da semana: 2 de 3 treinos feitos. Falta 1. Próximo: amanhã.' },
  calmo: { nome:'Calmo e equilibrado', desc:'Tom tranquilo. Prioriza orientação e recuperação e lembra que dias difíceis acontecem.', ex:'Se hoje não for um bom dia, tudo bem. O que conta é o conjunto das semanas.' },
  analitico: { nome:'Analítico e técnico', desc:'Explica o porquê com os seus dados. Sem frases motivacionais desnecessárias.', ex:'Base: 3 de 3 treinos do plano · sono médio 7 h 05 (5 noites registradas).' }
};
function mtPersona(){ const p = state && state.prefs && state.prefs.maPersona; return MA_PERSONAS[p] ? p : 'parceiro'; }
const MT_SEGURANCA = /profissional|m[ée]dic|\bdor\b|dores|les[ãa]o|procure|diagn[óo]stic|n[ãa]o substitui|pare\b|interromp|emerg|peito|tontura|falta de ar|nutricionista|pediatra|gesta|amament|desmai|sangr/i;
const MT_ENFEITE = /(continue assim|continue firme|bora\b|vamos nessa|arrasou|mandou bem|isso a[ií]|baita|\bshow\b|incr[ií]vel|m[áa]quina de|orgulho|voc[êe] consegue|hist[óo]ria sendo constru|cada uma construiu|o corpo agradece|segura a m[ãa]o|vai com tudo|voc[êe] [ée] fera)/i;
const MT_EMOJI = /(?:[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{1F000}-\u{1F2FF}](?:\u{FE0F})?(?:\u{200D}[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}](?:\u{FE0F})?)*)/gu;
function _mtSemEmoji(t){ return t.replace(MT_EMOJI, m=>/⚠/.test(m) ? m : '').replace(/^\s+/, '').replace(/\s{2,}/g, ' '); }
// sem lookbehind (iOS antigo não entende): marca o fim de frase e corta
function _mtFrases(bloco){ return String(bloco).replace(/([.!?…])\s+(?=(?:<[^>]+>)*[A-ZÁÉÍÓÚÂÊÔÃÕÇ0-9\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}])/gu, '$1\u0001').split('\u0001'); }
function _mtTxt(h){ return String(h).replace(/<[^>]+>/g, ''); }
// dados reais da semana (para o analítico e o direto); cada número diz de onde vem
function mtPlanoSemana(){
  const out = { feitos:0, previstos:0, faltam:[] }; const hj = getDayIdx(); const ini = mtSemanaIni(Date.now());
  ['lift','run'].forEach(m=>{ const mod = state.modules[m]; if(!mod || !mod.plan) return; const st = (typeof planStartTs === 'function' && planStartTs(mod)) || 0;
    (mod.plan.workouts||[]).forEach(w=>{ if(w.dayIdx > hj) return; const dia = ini + (w.dayIdx-1)*86400000; if(st && dia < mtDia0(st)) return;
      out.previstos++; let ok = false; try{ ok = !!entradaConcluidaSemana(w, m); }catch(e){}
      const pul = (state.skips||[]).some(s=>s.module === m && mtDia0(s.at) === dia);
      if(ok) out.feitos++; else if(pul) out.previstos--; else out.faltam.push(m === 'lift' ? 'Treino ' + w.k : String(w.name||'corrida').split('(')[0].trim()); }); });
  return out;
}
function mtPersonaDados(){
  const L = [];
  try{ const P = mtPlanoSemana(); if(P.previstos) L.push(`${P.feitos} de ${P.previstos} treinos do plano até hoje nesta semana`); }catch(e){}
  try{ const n = _sonoUltimas(7).filter(o=>o.x && sonoMinDe(o.x) != null); L.push(n.length ? `sono médio ${sonoFmtMin(n.reduce((s,o)=>s + sonoMinDe(o.x), 0)/n.length)} (${n.length} de 7 noites registradas)` : 'sono: sem registro nos últimos 7 dias'); }catch(e){}
  try{ const a = (state.agua||{})[chaveDia(new Date())]; if(a) L.push(`água hoje ${fmtL(a)} L de ${fmtL(aguaMeta())} L (meta estimada)`); }catch(e){}
  return L;
}
function mtPersonaRedige(html, ctx){
  const p = mtPersona(); if(p === 'parceiro' || !html) return html;
  const t = String(html);
  if(/<button|<input|<select|onclick=/.test(t) && !/<br>\s*<br>/.test(t)) return p === 'analitico' || p === 'direto' ? _mtSemEmoji(t) : t;
  const blocos = t.split(/<br>\s*<br>/);
  const novo = blocos.map(b=>{
    if(/<button|<input|<select/.test(b)) return (p === 'analitico' || p === 'direto') ? _mtSemEmoji(b) : b;
    let fr = _mtFrases(b);
    fr = fr.map(f=>{
      const txt = _mtTxt(f); const seg = MT_SEGURANCA.test(txt);
      if(seg) return f;
      if((p === 'analitico' || p === 'direto') && MT_ENFEITE.test(txt) && !/\d/.test(txt) && fr.length > 1) return '';
      let g = f;
      if(p === 'analitico' || p === 'direto'){ g = _mtSemEmoji(g).replace(/!+/g, '.').replace(/\.\s*\./g, '.'); }
      if(p === 'calmo'){ g = g.replace(/[🔥💪⚡🚀😤🥵]️?/gu, '').replace(/!+/g, '.').replace(/Não quebre a corrente hoje\.?/i, 'Se der, mantenha o ritmo hoje.').replace(/\s{2,}/g, ' ').trim(); }
      return g;
    }).filter(Boolean);
    return fr.join(' ');
  }).filter(x=>x.trim());
  let out = novo.join('<br><br>');
  const plano = _mtTxt(out);
  const alerta = /⚠|aten[çc][ãa]o|cuidado|dor\b|recupera/i.test(plano);
  if(p === 'analitico' && !(ctx && ctx.curto)){
    const D = mtPersonaDados(); if(D.length) out += `<br><br><span style="font-size:12px;opacity:.85">Base: ${D.map(mtEsc).join(' · ')}.</span>`;
  }
  const umaVez = k=>{ const d = String(mtDia0()); if(mtLS('mt_pers_' + k) === d) return false; mtLS('mt_pers_' + k, d); return true; };
  if(p === 'direto' && !alerta && !(ctx && ctx.curto) && umaVez('direto')){
    try{ const P = mtPlanoSemana(); if(P.previstos && P.feitos < P.previstos) out += `<br><br><b>Plano da semana: ${P.feitos} de ${P.previstos} feitos até hoje.</b> Falta: ${P.faltam.slice(0,3).map(mtEsc).join(', ')}. Recupere no próximo dia livre ou siga o plano a partir de agora — sem compensar tudo de uma vez.`;
      else if(P.previstos && P.feitos >= P.previstos) out += `<br><br>Plano da semana em dia (${P.feitos} de ${P.previstos}). Mantenha.`; }catch(e){}
  }
  if(p === 'calmo' && (alerta || /cansad|n[ãa]o vou treinar|faltou|perdeu|semana dif[íi]cil|noite ruim|dormiu mal/i.test(plano)) && !(ctx && ctx.curto) && umaVez('calmo')){
    out += '<br><br>Dias difíceis fazem parte. O que conta é o conjunto das semanas, não um dia.';
  }
  return out;
}
if(typeof window.maReply === 'function'){
  const _maReplyRC17 = window.maReply;
  window.maReply = function(txt, work){ try{ txt = mtPersonaRedige(txt); }catch(e){ console.log('personalidade:', e); } return _maReplyRC17.call(this, txt, work); };
}
if(typeof window.maNudge === 'function'){
  const _maNudgePers = window.maNudge;
  window.maNudge = function(){
    window.__mtCanalAssistente = true;
    let n; try{ n = _maNudgePers.apply(this, arguments); } finally { window.__mtCanalAssistente = false; }
    try{ if(n && n.text) n = Object.assign({}, n, { text: mtPersonaRedige(n.text, { curto:true }) }); }catch(e){}
    return n;
  };
}
function mtPersonaEscolher(k){
  if(!MA_PERSONAS[k]) return; state.prefs = state.prefs || {}; state.prefs.maPersona = k; saveData();
  toast('Meta Assistente: ' + MA_PERSONAS[k].nome);
  try{ openAssistant(); setTimeout(()=>maReply(`Combinado. A partir de agora eu falo no estilo <b>${MA_PERSONAS[k].nome.toLowerCase()}</b>. As orientações, os cálculos e os cuidados de segurança continuam os mesmos.`), 300); }catch(e){}
}
function mtPersonaTela(){
  const atual = mtPersona(); const mi = $('modal-inner');
  mi.innerHTML = `<div id="ma-persona"><h3>Personalidade do Meta Assistente</h3>
    <p class="integ-mini">Muda só o jeito de falar. Cálculos, segurança, limites de treino e recomendações técnicas são os mesmos em todas.</p>
    ${Object.entries(MA_PERSONAS).map(([k,v])=>`<button type="button" class="ma-pers ${k===atual?'on':''}" aria-pressed="${k===atual}" onclick="mtPersonaEscolher('${k}')"><b>${v.nome}${k==='parceiro'?' <small>padrão</small>':''}</b><span>${v.desc}</span><i>“${v.ex}”</i></button>`).join('')}
    <button class="btn btn-ghost btn-block" style="margin-top:10px" onclick="openAssistant()">‹ Voltar ao assistente</button></div>`;
  $('modal-back').classList.add('on');
}
mtGancho('openAssistant', { depois(){
  try{
    const mi = $('modal-inner'); if(!mi || mi.querySelector('#ma-pers-bt')) return;
    const cab = mi.querySelector('div[style*="border-bottom"]'); if(!cab) return;
    const b = document.createElement('button'); b.type = 'button'; b.id = 'ma-pers-bt'; b.className = 'ma-pers-bt'; b.setAttribute('aria-label', 'Personalidade do assistente');
    b.innerHTML = `<span>${MA_PERSONAS[mtPersona()].nome.split(' e ')[0]}</span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h10M18 7h2M4 17h4M12 17h8"/><circle cx="16" cy="7" r="2"/><circle cx="10" cy="17" r="2"/></svg>`;
    b.onclick = mtPersonaTela; cab.appendChild(b);
  }catch(e){}
}});

// ---------- 3. integração: regras novas do motor ----------
function _mtRelatouCansaco(dias){ try{ const lim = Date.now() - dias*86400000; return (state.relatosCansaco||[]).some(r=>(+r.at || +r || 0) >= lim); }catch(e){ return false; } }
function _mtRunAmanha(){ const d = (getDayIdx() % 7) + 1; const mod = state.modules.run; const w = mod && mod.plan ? (mod.plan.workouts||[]).find(x=>x.dayIdx === d) : null; return w && MOT_CORRIDA_FORTE.test(String(w.name||'') + ' ' + String((w.motor||{}).tipo||'')) ? w : null; }
if(typeof window._mtMotorCalc === 'function'){
  const _motCalcRC17 = window._mtMotorCalc;
  window._mtMotorCalc = function(){
    const R = _motCalcRC17.apply(this, arguments);
    try{
      const S = R.sinais; const C = mtContextoHoje(); const tem = id=>S.find(s=>s.id === id);
      const sono = typeof sonoSinal === 'function' ? sonoSinal() : null;
      const noites = (typeof _sonoUltimas === 'function' ? _sonoUltimas(3) : []).filter(o=>o.x && sonoRuim(o.x));
      // sono ruim (registrado) + corrida forte hoje
      if(C.runHoje && C.runForte && noites.length >= 2 && !tem('sono_corrida')){
        S.push({ id:'sono_corrida', nivel:'atencao', mod:'run', hoje:true, titulo:'Noites ruins e corrida forte hoje',
          texto:'Comece leve. Se depois de 15 minutos ainda estiver pesado, faça o treino todo em ritmo confortável — a sessão forte rende mais com sono em dia.',
          motivos: noites.map(o=>`${sonoNoiteTxt(o.dk)}: ${sonoMinDe(o.x) != null ? sonoFmtMin(sonoMinDe(o.x)) : 'sem duração'}${o.x.qs ? ' (qualidade estimada)' : ''}`).concat([`hoje no plano: ${C.runW.name}`]), estimado: noites.some(o=>o.x.qs) });
      }
      // pernas hoje + corrida de qualidade amanhã
      const amanha = _mtRunAmanha();
      if(C.liftHoje && amanha && (C.gruposLiftHoje||[]).some(g=>MT_GRUPO_PERNA.test(g)) && !tem('pernas_amanha')){
        S.push({ id:'pernas_amanha', nivel:'info', mod:'lift', hoje:true, titulo:'Pernas hoje e corrida de qualidade amanhã',
          texto:'Faça as pernas com boa técnica e sem ir até a falha; mantenha as cargas (sem tentar subir hoje). Assim a corrida de amanhã não começa cansada.',
          motivos:[`hoje: musculação com ${(C.gruposLiftHoje||[]).filter(g=>MT_GRUPO_PERNA.test(g)).map(g=>g.toLowerCase()).join(' e ')}`, `amanhã: ${amanha.name}`], estimado:false });
      }
      // progressão de carga × recuperação ruim: não recomenda subir automaticamente
      const ev = tem('evolucao_cargas');
      const recRuim = noites.length >= 2 || !!tem('esforco_seguido') || _mtRelatouCansaco(3);
      if(ev && recRuim){
        ev.nivel = 'info'; ev.titulo = ev.titulo.replace('prontos para subir', 'prontos para subir — mas segure por enquanto').replace('pronto para subir', 'pronto para subir — mas segure por enquanto');
        ev.texto = 'Você fechou o topo da faixa nesses exercícios, mas a recuperação dos últimos dias está abaixo do normal. Mantenha a carga atual e suba quando sono e disposição voltarem ao seu normal.';
        ev.motivos = ev.motivos.concat([noites.length >= 2 ? `${noites.length} das últimas 3 noites registradas foram ruins` : tem('esforco_seguido') ? 'vários dias seguidos com esforço alto' : 'cansaço relatado nos últimos 3 dias']);
      }
      // constância em várias frentes (só com dados registrados)
      const P = mtPlanoSemana();
      const sono7 = (typeof _sonoUltimas === 'function' ? _sonoUltimas(7) : []).filter(o=>o.x).length;
      let alim7 = 0; for(let i=0;i<7;i++){ const dk = chaveDia(new Date(Date.now() - i*86400000)); const ag = (state.agua||{})[dk]; const nl = (state.nutriLog||{})[dk]; if(ag || (nl && Object.values(nl).some(x=>x === true || (x && x.ok)))) alim7++; }
      if(P.previstos >= 2 && P.feitos >= P.previstos && sono7 >= 5 && alim7 >= 4 && !tem('constancia')){
        S.push({ id:'constancia', nivel:'positivo', mod:null, hoje:false, titulo:'Constância em várias frentes',
          texto:'Treinos do plano em dia, sono registrado e alimentação acompanhada na mesma semana. É essa combinação que sustenta a evolução.',
          motivos:[`plano: ${P.feitos} de ${P.previstos} até hoje`, `sono: ${sono7} de 7 noites registradas`, `alimentação/água anotadas em ${alim7} de 7 dias`], estimado:false });
      }
      // água abaixo da meta nos dias anotados (dia sem anotação não conta como "não bebeu")
      try{ const meta = aguaMeta(); const dias = []; for(let i=1;i<=7;i++){ const v = (state.agua||{})[chaveDia(new Date(Date.now() - i*86400000))]; if(v) dias.push(v); }
        if(dias.length >= 4 && dias.filter(v=>v < meta*0.5).length >= 4 && !tem('agua_baixa'))
          S.push({ id:'agua_baixa', nivel:'info', mod:null, hoje:false, titulo:'Água abaixo da meta nos dias anotados',
            texto:'Nos dias em que você anotou a água, ficou abaixo da metade da meta. Deixe uma garrafa à vista nos dias de treino; a meta é uma estimativa pelo seu peso.',
            motivos:[`${dias.filter(v=>v < meta*0.5).length} de ${dias.length} dias anotados abaixo de ${fmtL(meta*0.5)} L`], estimado:true }); }catch(e){}
      const ordem = { atencao:0, info:1, positivo:2 };
      S.sort((a,b)=>(ordem[a.nivel] - ordem[b.nivel]) || ((b.hoje?1:0) - (a.hoje?1:0)));
    }catch(e){ console.log('motor (RC 18):', e); }
    return R;
  };
}
// visão geral (pergunta nova): cada área com a origem do dado
function mtVisaoGeralHTML(){
  const L = []; const lin = (tit, txt, origem)=>L.push(`<b>${tit}</b> · ${txt} <span style="font-size:11.5px;opacity:.75">(${origem})</span>`);
  try{ const n = _sonoUltimas(7).filter(o=>o.x); const m = n.filter(o=>sonoMinDe(o.x) != null);
    if(!n.length) lin('Sono', 'nenhuma noite registrada nos últimos 7 dias', 'sem registro');
    else lin('Sono', `${n.length} de 7 noites registradas${m.length ? `, média de ${sonoFmtMin(m.reduce((s,o)=>s+sonoMinDe(o.x),0)/m.length)}` : ''}${n.filter(o=>sonoRuim(o.x)).length ? `, ${n.filter(o=>sonoRuim(o.x)).length} ruim(ns)` : ''}`, n.some(o=>o.x.qs) ? 'registrado; algumas qualidades estimadas' : 'registrado'); }catch(e){}
  try{ let dias = 0, ref = 0; for(let i=0;i<7;i++){ const dk = chaveDia(new Date(Date.now() - i*86400000)); const nl = (state.nutriLog||{})[dk]; const k = nl ? Object.values(nl).filter(x=>x === true || (x && x.ok)).length : 0; if(k){ dias++; ref += k; } }
    const ag = []; for(let i=0;i<7;i++){ const v = (state.agua||{})[chaveDia(new Date(Date.now() - i*86400000))]; if(v) ag.push(v); }
    lin('Alimentação', dias || ag.length ? `${ref} refeição(ões) marcada(s) em ${dias} dia(s)${ag.length ? `; água anotada em ${ag.length} dia(s), média ${fmtL(ag.reduce((a,b)=>a+b,0)/ag.length)} L (meta estimada ${fmtL(aguaMeta())} L)` : ''}` : 'nada anotado nos últimos 7 dias — não marcar não quer dizer que não comeu', dias || ag.length ? 'registrado' : 'sem registro'); }catch(e){}
  const ini = Date.now() - 7*86400000; const H = mtHist().filter(x=>x.at >= ini);
  const lf = H.filter(x=>x._t === 'musculacao'); const grupos = [...new Set(lf.flatMap(x=>x.parts||[]))];
  lin('Musculação', lf.length ? `${lf.length} treino(s) em 7 dias${grupos.length ? `: ${grupos.slice(0,5).join(', ').toLowerCase()}` : ''}` : 'nenhum treino em 7 dias', lf.length ? 'registrado' : 'sem registro');
  const rn = H.filter(x=>x._t === 'corrida'); const km = rn.reduce((s,x)=>s + (+x.distance||0), 0);
  if(state.modules.run || rn.length) lin('Corrida', rn.length ? `${rn.length} corrida(s), ${mtFmtKm(km)} km em 7 dias` : 'nenhuma corrida em 7 dias', rn.length ? 'registrado' : 'sem registro');
  try{ const M = mtMotor(); const at = M.sinais.filter(s=>s.nivel === 'atencao');
    lin('Recuperação', at.length ? at.map(s=>s.titulo.toLowerCase()).join('; ') : 'nada nos registros pede ajuste agora', M.dados.estimadas14 ? `esforço de ${M.dados.estimadas14} atividade(s) estimado` : 'registrado'); }catch(e){}
  try{ const P = mtPlanoSemana(); if(P.previstos) lin('Plano da semana', `${P.feitos} de ${P.previstos} treinos feitos até hoje`, 'registrado'); }catch(e){}
  return `<b>Visão geral dos últimos 7 dias</b><br>${L.join('<br>')}<br><br><span style="font-size:12px;opacity:.8">Só uso o que você registrou. Onde não há registro, eu não suponho nada. Não é avaliação médica.</span>`;
}
try{
  MA_ANSWERS.visao = mtVisaoGeralHTML;
  if(!MA_SUGGESTIONS.some(s=>s.key === 'visao')) MA_SUGGESTIONS.splice(1, 0, { lbl:'🧭 Visão geral', key:'visao' });
  if(!MA_SUGGESTIONS.some(s=>s.key === 'persona')) MA_SUGGESTIONS.push({ lbl:'🎛️ Personalidade', key:'persona' });
  MA_ANSWERS.persona = ()=>`Hoje eu falo no estilo <b>${MA_PERSONAS[mtPersona()].nome.toLowerCase()}</b>. Dá para trocar quando quiser — muda só o jeito de falar.<br><br><button class="btn btn-primary" style="padding:9px 16px;font-size:13px" onclick="mtPersonaTela()">Escolher personalidade</button>`;
}catch(e){}
if(typeof maInterpret === 'function'){
  const _maInterpretRC18 = maInterpret;
  maInterpret = function(txt){
    const t = mtNorm(txt); const has = (...w)=>w.some(x=>t.includes(x));
    if(has('visao geral','como estou','resumo geral','como eu estou','meu resumo')) return 'visao';
    if(has('personalidade','seu jeito de falar','mude o tom','tom do assistente')) return 'persona';
    return _maInterpretRC18(txt);
  };
}
// abertura do assistente: descanso de UMA modalidade não é "dia de descanso"
if(typeof window.maOpeningSummary === 'function'){
  const _maAberturaRC17 = window.maOpeningSummary;
  window.maOpeningSummary = function(){
    let t = _maAberturaRC17.apply(this, arguments);
    try{
      if(typeof t !== 'string' || !/dia de descanso/.test(t)) return t;
      const C = mtContextoHoje(); const outra = state.active === 'lift' ? (C.runHoje || C.runFeito ? C.runW : null) : (C.liftHoje || C.liftFeito ? C.liftW : null);
      if(outra) t = t.replace(/😴 Hoje é seu dia de descanso\./, `😴 Hoje a ${state.active === 'lift' ? 'musculação' : 'corrida'} descansa, mas tem ${state.active === 'lift' ? 'corrida' : 'musculação'} no plano: <b>${mtEsc(state.active === 'lift' ? outra.name : 'Treino ' + outra.k + ' — ' + outra.name)}</b>.`);
      else if(C.extrasHoje.length) t = t.replace(/😴 Hoje é seu dia de descanso\./, '😴 Hoje não há treino no plano (você já registrou atividade extra).');
    }catch(e){}
    return t;
  };
}

// ---------- 4. avisos importantes pelo Meta Assistente ----------
function mtAvisoImportante(){
  try{
    const M = mtMotor(); const s = M.sinais.find(x=>x.hoje && x.nivel === 'atencao'); if(s) return { id:'mot_' + s.id, titulo:s.titulo, html: mtMotorHTML(x=>x === s) };
    const inv = mtHist().filter(x=>x.at >= Date.now() - 3*86400000).find(x=>typeof mtAtvInvalida === 'function' && mtAtvInvalida(x));
    if(inv) return { id:'inv_' + inv.at, titulo:'Atividade com dados inconsistentes', html:`⚠️ <b>Atividade com dados inconsistentes</b><br>${mtEsc(_mtsSemEmoji(inv.name||'Atividade'))} (${new Date(inv.at).toLocaleDateString('pt-BR')}) tem velocidade ou GPS fora do possível. Ela continua no histórico, mas não conta para recordes e conquistas. Confira a distância e o tempo no Histórico.` };
  }catch(e){}
  return null;
}
// no Início, a orientação de recuperação de hoje não vira cartão: o canal é o assistente (balão e primeira mensagem)
if(typeof window.mtMotorHojeHome === 'function'){
  const _motHomeRC17 = window.mtMotorHojeHome;
  window.mtMotorHojeHome = function(){ return window.__mtCanalAssistente ? _motHomeRC17.apply(this, arguments) : null; };
}
mtGancho('openAssistant', { depois(){
  try{
    const A = mtAvisoImportante(); if(!A) return;
    const k = 'mt_aviso_ma_' + A.id; if(mtLS(k) === String(mtDia0())) return;
    mtLS(k, String(mtDia0()));
    setTimeout(()=>{ try{ maReply(A.html); }catch(e){} }, 1200);
  }catch(e){}
}});

// ---------- 5. frases do dia ----------
const MT_FRASES = {
  motivacao: [
    'Treino feito num dia comum vale mais do que o treino perfeito que ficou para depois.',
    'Você não precisa de um dia perfeito. Precisa de um começo.',
    'O próximo treino é a única coisa que precisa caber no seu dia.',
    'Seu ritmo é o certo quando dá para repetir na semana que vem.',
    'Dez minutos também contam. Aparecer é o que mantém o caminho aberto.',
    'O progresso aparece primeiro nos registros, depois no espelho.',
    'Hoje é mais um tijolo. A obra é feita de dias assim.',
    'Força também é voltar depois de uma semana bagunçada.',
    'Cada série bem feita ensina o corpo a fazer a próxima.',
    'Comece pelo aquecimento. O resto costuma vir junto.',
    'Não é sobre compensar ontem. É sobre fazer o de hoje.',
    'Um treino de cada vez já é um plano.'
  ],
  reflexao: [
    'Descanso bem feito também é parte do plano.',
    'O corpo se adapta no intervalo entre os treinos, não só durante eles.',
    'Comparar-se com quem você era há três meses é a única comparação justa.',
    'Dormir bem é o treino que acontece de olhos fechados.',
    'Ouvir o corpo não é desistir: é ajustar a rota.',
    'Evoluir devagar ainda é evoluir.',
    'Dias difíceis acontecem. O que define a jornada é o conjunto das semanas.',
    'Técnica antes de carga: é assim que a carga chega para ficar.',
    'Às vezes o melhor treino é o mais leve que você consegue fazer bem.',
    'O corpo lembra de cada semana que você não desistiu.',
    'Respeitar a recuperação também é ter disciplina.',
    'O objetivo é chegar bem — não chegar exausto.'
  ],
  constancia: [
    'Constância não é nunca falhar. É sempre voltar.',
    'Três treinos por semana durante um ano mudam mais do que um mês de exagero.',
    'Hábito se constrói repetindo o simples.',
    'A semana não precisa ser perfeita para ser boa.',
    'O que você repete toda semana vira parte de quem você é.',
    'Ritmo sustentável vence pressa.',
    'Registrar o treino é conversar com o seu eu do futuro.',
    'Metas pequenas cumpridas valem mais que metas grandes adiadas.',
    'A regularidade transforma o difícil em rotina.',
    'Faça hoje o que dá para manter amanhã.',
    'Sequência boa é a que cabe na sua vida.',
    'Mais uma semana registrada é mais uma prova de que dá.'
  ]
};
(function(){
  try{
    if(typeof QUOTES === 'undefined' || !Array.isArray(QUOTES)) return;
    const n = Math.max(MT_FRASES.motivacao.length, MT_FRASES.reflexao.length, MT_FRASES.constancia.length);
    const lista = []; for(let i=0;i<n;i++) ['motivacao','reflexao','constancia'].forEach(k=>{ if(MT_FRASES[k][i]) lista.push(MT_FRASES[k][i]); });
    QUOTES.length = 0; lista.forEach(f=>QUOTES.push(f));
  }catch(e){ console.log('frases:', e); }
})();
// frases de contexto (sequência, retomada, registros) sem cobrança e sem emoji pesado
if(typeof window.contextualQuote === 'function'){
  const _ctxQuoteRC17 = window.contextualQuote;
  window.contextualQuote = function(){
    const q = _ctxQuoteRC17.apply(this, arguments); if(!q) return q;
    return String(q).replace(/^\S+\s/, '').replace('Que saudade! Vamos retomar hoje — o corpo agradece e a mente também.', 'Faz alguns dias desde o último treino. Retomar com um treino leve já conta.')
      .replace('Não quebre a corrente hoje!', 'Se der, mantenha o ritmo hoje.').replace('Você virou uma máquina de constância.', 'Constância de verdade.');
  };
}

(function(){ if(document.getElementById('rc18-e4-css')) return; const s = document.createElement('style'); s.id = 'rc18-e4-css';
s.textContent = `
.sono-outra summary{font-weight:700}
.sono-faltam{display:flex;flex-wrap:wrap;gap:6px;margin:6px 0 8px}
.sono-faltam button{min-height:38px;padding:8px 12px;border-radius:12px;border:1px dashed var(--border-strong,var(--border));background:var(--surface);color:var(--text);font:600 13px/1.2 inherit;cursor:pointer;text-transform:capitalize}
.sono-data{display:block;margin-top:6px;font-size:12.5px;color:var(--text-dim)}
.sono-data input{width:100%;margin-top:4px}
.ma-pers-bt{margin-left:auto;display:inline-flex;align-items:center;gap:6px;min-height:34px;padding:6px 10px;border-radius:999px;border:1px solid var(--border);background:var(--surface-2);color:var(--text-dim);font:700 12px/1 inherit;cursor:pointer}
.ma-pers-bt svg{width:16px;height:16px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round}
.ma-pers{display:block;width:100%;text-align:left;margin:8px 0 0;padding:12px 14px;border-radius:14px;border:1px solid var(--border);background:var(--surface);color:var(--text);cursor:pointer;font:inherit}
.ma-pers.on{border-color:var(--primary);background:rgba(var(--primary-rgb),.10)}
.ma-pers b{display:block;font-size:14.5px;color:var(--text-strong)}
.ma-pers b small{font-size:11px;font-weight:700;color:var(--text-mute);margin-left:6px}
.ma-pers span{display:block;font-size:12.5px;line-height:1.4;color:var(--text-dim);margin-top:3px}
.ma-pers i{display:block;font-size:12.5px;line-height:1.4;color:var(--text);margin-top:6px;font-style:italic;opacity:.85}
`; document.head.appendChild(s); })();
Object.assign(window, { sonoNoiteTxt, sonoOutraNoite, MA_PERSONAS, mtPersona, mtPersonaRedige, mtPersonaEscolher, mtPersonaTela, mtPlanoSemana, mtVisaoGeralHTML, mtAvisoImportante, MT_FRASES });
