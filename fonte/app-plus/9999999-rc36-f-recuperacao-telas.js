// =====================================================================
// RC 36.1 (Etapa 3, parte F) — RECUPERAÇÃO: telas e ligação com o app.
//  • mt36Recuperacao(): lê histórico de musculação (séries por sessão via sid),
//    corrida/caminhada/pedal (com ou sem plano, importados ou manuais) e o
//    check-in, e devolve o resultado do núcleo MT36R (parte E). Cache curto.
//  • Início: cartão compacto no lugar da Prontidão (#home-pront, dono único):
//    nota, faixa, confiança e a recomendação do dia (nota × músculos do treino).
//  • Check-in opcional (sono relativo ao habitual, estresse, cansaço, dor
//    muscular por região). Fica em state.recup.c (60 dias). Nada é cobrado.
//  • Detalhe: mapa muscular colorido (frente/costas), músculos com %, fatores
//    com pontos, dicas e aviso de que não é avaliação médica.
//  • Progresso: bloco com a nota e os últimos 14 dias.
// =====================================================================
(function(){
  if(typeof window === 'undefined' || typeof MT36R === 'undefined') return;
  const DIA = 86400000, H = 3600000;
  const $id = id => document.getElementById(id);
  const esc = s => (typeof mtEsc === 'function' ? mtEsc(String(s == null ? '' : s)) : String(s == null ? '' : s));
  const dia0 = t => { const d = new Date(t == null ? Date.now() : t); d.setHours(0, 0, 0, 0); return d.getTime(); };
  const COR = { 'muito-boa':'#3fb27f', 'boa':'#6cbf5a', 'moderada':'#e0a63a', 'baixa':'#e07a3a', 'muito-baixa':'#d9534f' };
  const COR_M = { ok:'#3fb27f', rec:'#e0a63a', baixa:'#e0603a' };
  const CONF = { alta:'confiança alta', media:'confiança média', baixa:'confiança baixa' };
  // RC 36.11: confiabilidade separada da nota (boa / parcial / poucos dados)
  const confTxt = R => R && R.cobertura ? 'confiabilidade ' + R.cobertura.rotulo.toLowerCase() : CONF[R.confianca];
  function cobLinha(R){
    const c = R && R.cobertura; if(!c) return '';
    const semSono = c.falta.includes('sono desta noite');
    if(c.nivel === 'boa' && !semSono) return '';
    return `<p class="mt36r-cob">${esc(c.texto)}${semSono ? ' Registre o sono para complementar a avaliação.' : ''}</p>`;
  }

  // ---------- dados do app → núcleo ----------
  const muscCache = {};
  function muscDe(e){
    const k = e.id || e.name; if(muscCache[k]) return muscCache[k];
    let ex = null;
    try{ if(typeof _mmExDoBanco === 'function') ex = _mmExDoBanco(e.id); }catch(err){}
    if(!ex) ex = { part: e.part || '', name: e.name || '', sub: e.sub || '', id: e.id };
    let m = { prim:[], sec:[], est:[] };
    try{ if(typeof mmMusculosDe === 'function') m = mmMusculosDe(ex) || m; }catch(err){}
    return (muscCache[k] = m);
  }
  function seriesDaSessao(h){
    const out = {};
    if(h.sid) try{ Object.entries(state.progress || {}).forEach(([id, L]) => (L || []).forEach(p => { if(p && p.sid === h.sid && p.sets && p.sets.length) out[id] = (out[id] || 0) + p.sets.length; })); }catch(e){}
    return out;
  }
  function sessoes(){
    const S = [];
    const L = (state.modules && state.modules.lift && state.modules.lift.history) || [];
    const ini = Date.now() - 45 * DIA;
    L.filter(h => h && +h.at >= ini).forEach(h => {
      const ser = seriesDaSessao(h);
      let exs = (h.exercisesDone || []).map(e => ({ musc: muscDe(e), series: ser[e.id] || +e.sets || 0 }));
      Object.keys(ser).forEach(id => { if(!(h.exercisesDone || []).some(e => e.id === id)) exs.push({ musc: muscDe({ id }), series: ser[id] }); });
      let estimado = false;
      if(!exs.some(e => e.series) && (h.parts || []).length){ exs = h.parts.map(p => ({ musc: muscDe({ id:'parte:' + p, part:p, name:'' }), series:4 })); estimado = true; }
      if(!exs.length) return;
      S.push({ tipo:'lift', at:+h.at, rpe:+h.rpe || null, feel:h.feel, exs, estimado });
    });
    const R0 = (state.modules && state.modules.run && state.modules.run.history) || [];
    R0.filter(h => h && +h.at >= ini).forEach(h => {
      const a = h.activity || 'corrida';
      const tipo = a === 'bike' || a === 'ciclismo' ? 'bike' : a === 'caminhada' ? 'caminhada' : a === 'corrida' ? 'corrida' : null;
      if(!tipo) return;
      try{ if(typeof mtAtvInvalida === 'function' && mtAtvInvalida(h)) return; }catch(e){}
      S.push({ tipo, at:+h.at, min:+h.duration || 0, km:+h.distance || 0, rpe:+h.rpe || null, imp:!!h.imp });
    });
    return S;
  }
  function treinoHoje(){
    try{
      const di = (typeof getDayIdx === 'function') ? getDayIdx() : ((new Date().getDay()) || 7);
      if(typeof vacationActive === 'function' && vacationActive()) return { tipo:null };
      const hoje = _awPlanoSemana().filter(i=>i.w.dayIdx===di && i.st!=='desc');
      hoje.sort((a,b)=>Number(!!a.feito)-Number(!!b.feito) || Number(b.m===state.active)-Number(a.m===state.active));
      for(const {m:mk,w,feito} of hoje){
        if(mk === 'lift'){
          const ms = new Set();
          (w.exercises || []).forEach(e0 => { const e = (typeof _exPlano === 'function' ? _exPlano(e0) : e0) || e0; (muscDe(e).prim || []).forEach(m => ms.add(m)); });
          return { tipo:'lift', nome:'Treino ' + (w.k || ''), musculos:[...ms], feito:!!feito };
        }
        return { tipo:'run', nome:String(w.name || 'Corrida').split(' — ')[0], feito:!!feito };
      }
      return { tipo:null };
    }catch(e){ return { tipo:null }; }
  }
  function checkins(){ try{ return (state.recup && state.recup.c) || {}; }catch(e){ return {}; } }
  function relatos(){ try{ return (state.relatosCansaco || []).map(x => +(x && x.at || x)).filter(Boolean); }catch(e){ return []; } }
  let cache = { k:'', r:null };
  if(typeof mtGancho==='function') mtGancho('saveData',{antes(){ cache.k=''; }});
  function entrada(){ return { agora:Date.now(), sessoes:sessoes(), checkins:checkins(), relatosCansaco:relatos(), treinoHoje:treinoHoje(), pausa:pausaHoje() }; }
  // RC 36.32: volta de pausa pela mesma regra do Início (mt36Pausa); na corrida a volta é por ritmo e duração, não por carga
  function pausaHoje(){
    try{
      const th = treinoHoje(), mk = th.tipo === 'run' ? 'run' : th.tipo === 'lift' ? 'lift' : state.active === 'run' ? 'run' : 'lift';
      const p = window.mt36Pausa ? window.mt36Pausa(mk) : null;
      if(!p || !p.emPausa || p.encerrada || !['curta', 'intermediaria', 'prolongada'].includes(p.faixa)) return null;
      return { dias:p.dias, pct:p.faixa === 'curta' ? 100 : (p.pct || p.pctBase || 100), nome: mk === 'run' ? 'corrida' : 'musculação', run: mk === 'run',
        menos: mk === 'lift' && !!p.menosSeries, noPlano: mk === 'lift' && !!(window.mt36RetomadaNaFicha && window.mt36RetomadaNaFicha()) };
    }catch(e){ return null; }
  }
  window.mt36Recuperacao = function(forcar){
    try{
      const L = ((state.modules.lift || {}).history || []), Rn = ((state.modules.run || {}).history || []);
      const k = [state.user?.uid,MT36R.chaveDia(Date.now()),JSON.stringify(treinoHoje()), Math.floor(Date.now() / (10 * 60000)), L.length, Rn.length, L.length ? L[L.length - 1].at : 0, Rn.length ? Rn[Rn.length - 1].at : 0,
        JSON.stringify([0, 1, 2, 3].map(i => checkins()[MT36R.chaveDia(Date.now() - i * DIA)] || null)), state.active, (state.relatosCansaco || []).length].join('|');
      if(!forcar && cache.k === k && cache.r) return cache.r;
      const r = MT36R.calcular(entrada());
      cache = { k, r };
      return r;
    }catch(e){ console.log('recuperação:', e); return null; }
  };

  // ---------- peças visuais ----------
  function anel(nota, cor, tam){
    const t = tam || 56, r = t / 2 - 5, c = 2 * Math.PI * r, v = nota == null ? 0 : nota / 100;
    return `<svg class="mt36r-anel" width="${t}" height="${t}" viewBox="0 0 ${t} ${t}" aria-hidden="true">
      <circle cx="${t / 2}" cy="${t / 2}" r="${r}" fill="none" stroke="var(--border)" stroke-width="5"/>
      <circle cx="${t / 2}" cy="${t / 2}" r="${r}" fill="none" stroke="${cor}" stroke-width="5" stroke-linecap="round"
        stroke-dasharray="${(c * v).toFixed(1)} ${c.toFixed(1)}" transform="rotate(-90 ${t / 2} ${t / 2})"/>
      <text x="50%" y="50%" dy=".35em" text-anchor="middle" class="mt36r-anel-n">${nota == null ? '–' : nota}</text></svg>`;
  }
  function nomesBaixos(R){ return (R.recomendacao.baixos || []).map(m => MT36R.NOME[m]); }

  // ---------- RC 36.32: os três indicadores ----------
  const corInd = v => v == null ? 'var(--border)' : v >= 80 ? '#3fb27f' : v >= 60 ? '#e0a63a' : v >= 40 ? '#e07a3a' : '#d9534f';
  function indicadores(R){
    const I = R.ind; if(!I) return '';
    const um = (rot, x) => `<div class="mt32-i"><small>${rot}</small><b>${esc(x.rot)}</b><i><em style="width:${x.v == null ? 0 : x.v}%;background:${corInd(x.v)}"></em></i><span>${x.v == null ? '–' : x.v}</span></div>`;
    return `<div class="mt32-ind">${um('Músculos', I.mus)}${um('Sono', I.sono)}${um('Disposição', I.disp)}</div>`;
  }
  const semNota = '<div class="mt32-semnota" aria-hidden="true"><svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.500 10.500z"/></svg></div>';

  // ---------- cartão do Início ----------
  window.mt36RecCartao = function(){
    const R = window.mt36Recuperacao();
    if(!R) return { nivel:'boa', html:'' };
    const rc = R.recomendacao;
    const semCheck = !R.checkinHoje;
    const acoesBase = `<button type="button" class="mt36r-link" onclick="mt36RecDetalhe()">Detalhes</button>` +
      (semCheck ? `<button type="button" class="mt36r-link" onclick="mt36CheckIn()">Check-in de hoje</button>` : `<button type="button" class="mt36r-link" onclick="mt36CheckIn()">Editar check-in</button>`) +
      (['ajustar', 'leve', 'descanso', 'manter'].includes(rc.nivel) && typeof window.mt358AjustarHoje === 'function' ? `<button type="button" class="mt36r-link forte" onclick="mt358AjustarHoje('home')">Ajustar hoje</button>` : '');
    if(!R.temDados){
      return { nivel:'boa', html:`<div class="mt36r-card sem">
        <div class="mt36r-cab">${anel(null, 'var(--border)', 52)}<div class="mt36r-tit"><small>Recuperação</small><b>Ainda sem estimativa</b></div></div>
        <div class="mt36r-rec"><b>${esc(rc.titulo)}</b></div>
        <p class="mt36r-txt">${R.sessoes28 ? 'Com mais alguns treinos registrados, o app passa a estimar sua recuperação.' : 'Depois dos primeiros treinos registrados, o app passa a estimar sua recuperação.'} O check-in de hoje já ajuda.</p>
        <div class="mt36r-acoes">${acoesBase}</div></div>` };
    }
    const cor = COR[R.faixa.k];
    const chips = (rc.baixos || []).length ? `<div class="mt36r-chips">${nomesBaixos(R).map(n => `<span>${esc(n)}</span>`).join('')}</div>` : '';
    return { nivel: rc.prontidao || 'boa', html:`<div class="mt36r-card" data-faixa="${R.faixa.k}">
      <div class="mt36r-cab">${R.soMusculos ? semNota : anel(R.nota, cor, 52)}
        <div class="mt36r-tit"><small>Recuperação${R.soMusculos ? '' : `<span class="mt3618-cf" data-c="${/pouco/i.test(confTxt(R)) ? 'pouco' : 'ok'}"> · ${esc(confTxt(R))}</span>`}</small><b>${R.soMusculos ? 'Como você dormiu?' : esc(R.faixa.rotulo)}</b></div></div>
      <div class="mt36r-rec"><b>${esc(rc.titulo)}</b>${['ajustar', 'leve', 'descanso'].includes(rc.nivel) ? `<p>${esc(rc.texto)}</p>` : ''}${chips}</div>${indicadores(R)}${R.soMusculos ? '' : cobLinha(R)}
      ${typeof window.mt32EnergiaMini === 'function' ? window.mt32EnergiaMini() : ''}
      <div class="mt36r-acoes">${acoesBase}</div></div>` };
  };
  window.mtProntidaoHTML = function(){ return window.mt36RecCartao().html; };
  function redesenhaInicio(){ try{ if(typeof mtProntidaoHome === 'function') mtProntidaoHome(); }catch(e){} try{ if(typeof mtProntidaoLimpa === 'function') mtProntidaoLimpa(); }catch(e){} }

  // ---------- check-in (RC 36.6) ----------
  // Sono em horas E minutos; despertares (quantas vezes) e tempo acordado no meio da noite, separados das horas
  // dormidas; qualidade estimada pelo que foi informado, com correção manual; check-in de dias anteriores
  // (até 14 dias) com seletor de data e aviso claro do dia em edição. Tudo opcional: o que fica em branco não
  // entra na conta. Nada de segundos no sono.
  let rasc = null;
  const DSEM_C = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
  const DSEM_L = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
  function dataDe(k){ return new Date(k + 'T12:00:00'); }
  function rotDia(k, longo){
    const hoje = MT36R.chaveDia(Date.now()), ontem = MT36R.chaveDia(Date.now() - DIA), d = dataDe(k);
    const dm = String(d.getDate()).padStart(2, '0') + '/' + String(d.getMonth() + 1).padStart(2, '0');
    if(longo) return (k === hoje ? 'hoje, ' : k === ontem ? 'ontem, ' : '') + DSEM_L[d.getDay()] + ', ' + dm;
    return k === hoje ? 'Hoje' : k === ontem ? 'Ontem' : DSEM_C[d.getDay()] + ' ' + d.getDate();
  }
  function habitualSono(excluir){
    const ck = checkins();
    const v = Object.entries(ck).filter(([k, x]) => k !== excluir && x && x.sono && +x.sono.h > 0).map(([, x]) => +x.sono.h).sort((a, b) => a - b);
    return v.length >= 3 ? v[v.length >> 1] : null;
  }
  function novoRascunho(dia){
    const atual = JSON.parse(JSON.stringify(checkins()[dia] || {}));
    const s = atual.sono || {};
    const min = +s.h > 0 ? Math.round(+s.h * 60) : null;
    // RC 36.11: horários de dormir/acordar (opcionais). Registro antigo sem horários abre em "só a duração".
    const temH = !!(s.deitou && s.levantou);
    return { dia, v: atual, min, desp: s.desp != null ? +s.desp : null, acordado: s.acordado != null ? +s.acordado : null,
      qManual: s.q && !s.qAuto ? +s.q : null, antigoAcordou: !!(s.acordou && s.desp == null && s.acordado == null), existia: !!checkins()[dia],
      modo: temH ? 'horas' : 'duracao', deitou: s.deitou || null, levantou: s.levantou || null };
  }
  window.mt36CheckIn = function(dia){
    const hoje = MT36R.chaveDia(Date.now());
    dia = typeof dia === 'string' && /^\d{4}-\d\d-\d\d$/.test(dia) && dia <= hoje ? dia : hoje;
    if(!rasc || rasc.dia !== dia) rasc = novoRascunho(dia);
    desenhaCheckIn();
  };
  window.mt36CkDia = function(dia){ rasc = novoRascunho(dia); desenhaCheckIn(); const mi = $id('modal-inner'); if(mi) mi.scrollTop = 0; };
  function chipsHtml(campo, opcoes, atual, est){
    return `<div class="mt36r-opc">${opcoes.map(([v, r]) => `<button type="button" class="${atual === v ? 'on' : ''}${est === v && atual !== v ? ' est' : ''}" aria-pressed="${atual === v}" onclick="mt36CkSet('${campo}',${v})">${esc(r)}</button>`).join('')}</div>`;
  }
  function passo(id, valor, vazio, menos, mais, rotulo){
    return `<div class="mt36r-passo" role="group" aria-label="${esc(rotulo)}"><button type="button" aria-label="Diminuir ${esc(rotulo)}" onclick="${menos}">−</button>
      <span class="${vazio ? 'vazio' : ''}" id="${id}">${esc(valor)}</span><button type="button" aria-label="Aumentar ${esc(rotulo)}" onclick="${mais}">+</button></div>`;
  }
  // RC 36.8: ajuste de minuto em minuto. Tocar soma 1 min; segurar acelera (1 → 5 → 15 min); a barra arrasta rápido
  // (de 5 em 5 min); tocar no número permite digitar. Nada é redesenhado do zero: só muda o que mudou (sem piscar).
  function ajuste(campo, valor, vazio, rotulo, max, passoBarra){
    const v = valor == null ? 0 : valor;
    return `<div class="mt38-aj" data-campo="${campo}">
      <div class="mt38-aj-linha">
        <button type="button" class="mt38-aj-b" data-rep="${campo}:-1" aria-label="Menos 1 minuto de ${esc(rotulo)} (segure para ir mais rápido)">−</button>
        <button type="button" class="mt38-aj-v${vazio ? ' vazio' : ''}" id="ck-${campo}" onclick="mt38CkDigitar('${campo}')" aria-label="${esc(rotulo)}: ${vazio ? 'não informado' : esc(MTFmt.dur(v))}. Toque para digitar">${vazio ? '—' : campo === 'acordado' && v === 0 ? 'Nenhum' : esc(MTFmt.dur(v))}</button>
        <button type="button" class="mt38-aj-b" data-rep="${campo}:1" aria-label="Mais 1 minuto de ${esc(rotulo)} (segure para ir mais rápido)">+</button>
      </div>
      <input type="range" class="mt38-aj-barra${vazio ? ' vazio' : ''}" min="0" max="${max}" step="${passoBarra}" value="${v}" aria-label="Arrastar ${esc(rotulo)}" oninput="mt38CkBarra('${campo}',this.value)">
    </div>`;
  }
  // aplica o HTML novo por cima do atual, mexendo só no que mudou (atributos, textos e nós diferentes)
  function remenda(atual, novo){
    if(atual.nodeType !== novo.nodeType || atual.nodeName !== novo.nodeName){ atual.replaceWith(novo); return; }
    if(atual.nodeType === 3){ if(atual.nodeValue !== novo.nodeValue) atual.nodeValue = novo.nodeValue; return; }
    if(atual.nodeType !== 1) return;
    for(const a of Array.from(atual.attributes)) if(!novo.hasAttribute(a.name)) atual.removeAttribute(a.name);
    for(const a of Array.from(novo.attributes)) if(atual.getAttribute(a.name) !== a.value) atual.setAttribute(a.name, a.value);
    if(atual.nodeName === 'INPUT' && document.activeElement !== atual && atual.value !== novo.getAttribute('value')) atual.value = novo.getAttribute('value') || '';
    const fa = Array.from(atual.childNodes), fn = Array.from(novo.childNodes);
    fn.forEach((n, k) => { if(fa[k]) remenda(fa[k], n); else atual.appendChild(n); });
    for(let k = fn.length; k < fa.length; k++) fa[k].remove();
  }
  function estimativa(){
    const sono = { h: rasc.min != null ? rasc.min / 60 : null, desp: rasc.desp, acordado: rasc.acordado };
    return MT36R.qualidadeEstimada(sono, habitualSono(rasc.dia) || 7.5);
  }
  const QUAL = [[1, 'Muito ruim'], [2, 'Ruim'], [3, 'Regular'], [4, 'Boa'], [5, 'Ótima']];
  // RC 36.11: com os dois horários, tempo na cama e tempo dormindo são calculados (cama − acordado)
  function contaHorarios(){
    if(rasc.modo !== 'horas' || !rasc.deitou || !rasc.levantou) return null;
    return MT36R.sonoDeHorarios(rasc.deitou, rasc.levantou, rasc.acordado || 0);
  }
  const ERRO_H = { iguais:'Os dois horários estão iguais.', curto:'Menos de 1 hora entre os horários. Confira se não trocou dormir e acordar.',
    longo:'Mais de 16 horas na cama. Confira os horários.', acordado:'O tempo acordado ficou maior que o tempo na cama.', horario:'Horário inválido.' };
  function blocoHorarios(){
    const c = contaHorarios();
    if(c && c.ok) rasc.min = c.dormindo;
    const campo = (k, rot) => `<label class="mt311-hora"><span>${rot}</span>
        <input type="time" id="ck-${k}" value="${esc(rasc[k] || '')}" onchange="mt3611CkHora('${k}', this.value)" aria-label="${rot}"></label>`;
    return `<div class="mt311-horas">${campo('deitou', 'Foi dormir')}${campo('levantou', 'Acordou')}</div>
      ${c && !c.ok ? `<small class="mt311-erro" role="alert">${esc(ERRO_H[c.erro] || 'Confira os horários.')}</small>` : ''}
      ${c && c.ok ? `<div class="mt311-calc"><span><small>Tempo na cama</small><b>${esc(MTFmt.dur(c.cama))}</b></span><span><small>Tempo dormindo</small><b>${esc(MTFmt.dur(c.dormindo))}</b></span></div>
        <small class="mt36r-dica">Tempo dormindo = tempo na cama menos o tempo acordado no meio da noite${rasc.acordado == null ? ' (ainda não informado, então não foi descontado nada)' : ''}.</small>`
        : !c ? `<small class="mt36r-dica">Preencha os dois horários. Se dormiu depois da meia-noite, é só colocar a hora certa: o app entende.</small>` : ''}
      ${rasc.deitou || rasc.levantou ? '<button type="button" class="mt36r-mini" onclick="mt3611CkLimpaHoras()">Limpar horários</button>' : ''}`;
  }
  function desenhaCheckIn(){
    const mi = $id('modal-inner'), mb = $id('modal-back'); if(!mi || !mb) return;
    const sc = mi.dataset.tela === 'mt36-checkin' ? mi.scrollTop : 0;
    const v = rasc.v, dor = v.dor || {};
    const hoje = MT36R.chaveDia(Date.now()), passado = rasc.dia !== hoje;
    const hab = habitualSono(rasc.dia);
    const regs = [['pernas', 'Pernas'], ['costas', 'Costas'], ['peito', 'Peito'], ['ombros', 'Ombros'], ['bracos', 'Braços'], ['core', 'Abdômen']];
    const ck = checkins();
    const dias = Array.from({ length: 14 }, (_, i) => MT36R.chaveDia(Date.now() - i * DIA));
    const est = estimativa();
    const q = rasc.qManual || null;
    const qTxt = q ? (est && est !== q ? 'Você corrigiu para ' + QUAL[q - 1][1].toLowerCase() + ' (a estimativa era ' + QUAL[est - 1][1].toLowerCase() + '). <button type="button" class="mt36r-mini" onclick="mt36CkSet(\'q\',0)">Usar a estimativa</button>' : 'Escolhida por você.')
      : est ? 'Estimada pelo que você informou: <b>' + QUAL[est - 1][1].toLowerCase() + '</b>. Se não for isso, toque na certa.' : 'Escolha, se quiser. Com as horas ou os despertares, o app estima sozinho.';
    const html = `<div class="mt36r-ck">
      <h3>${passado ? 'Check-in de um dia anterior' : 'Check-in de hoje'}</h3>
      <p class="mt36r-sub">Tudo opcional. Responda só o que quiser; o que ficar em branco não entra na conta.</p>
      <div class="mt36r-dias" role="tablist" aria-label="Dia do check-in">${dias.map(k => `<button type="button" role="tab" aria-selected="${k === rasc.dia}" class="${k === rasc.dia ? 'on' : ''}${ck[k] ? ' tem' : ''}" onclick="mt36CkDia('${k}')">${esc(rotDia(k))}${ck[k] ? '<i aria-label="com check-in"></i>' : ''}</button>`).join('')}</div>
      ${passado ? `<div class="mt36r-editando" role="status">Editando o check-in de <b>${esc(rotDia(rasc.dia, true))}</b>. Ao salvar, a recuperação daquele dia e o histórico são recalculados.</div>` : ''}
      <div class="mt36r-sec"><b>Sono ${passado ? 'da noite anterior a ' + esc(rotDia(rasc.dia, true).replace(/^(hoje|ontem), /, '')) : 'desta noite'}</b>
        <div class="mt311-modo" role="tablist" aria-label="Como informar o sono">
          <button type="button" role="tab" aria-selected="${rasc.modo === 'horas'}" class="${rasc.modo === 'horas' ? 'on' : ''}" onclick="mt3611CkModo('horas')">Sei os horários</button>
          <button type="button" role="tab" aria-selected="${rasc.modo !== 'horas'}" class="${rasc.modo !== 'horas' ? 'on' : ''}" onclick="mt3611CkModo('duracao')">Só a duração</button></div>
        ${rasc.modo === 'horas' ? blocoHorarios() : `<span class="mt36r-rot">Tempo dormindo</span>
        ${ajuste('min', rasc.min, rasc.min == null, 'tempo de sono', 16 * 60, 5)}
        <small class="mt36r-dica">${rasc.min == null ? 'Toque em + ou arraste a barra. ' : ''}Conte só o tempo dormindo, sem o tempo acordado na cama.${hab ? ' Seu habitual: ' + esc(MT36R.fmtH(hab)) + '.' : ''}${rasc.min != null ? ' <button type="button" class="mt36r-mini" onclick="mt36CkLimpa(\'min\')">Limpar</button>' : ''}</small>`}
        <span class="mt36r-rot">Despertares</span>
        ${passo('ck-d', rasc.desp == null ? '—' : rasc.desp === 0 ? 'Nenhum' : rasc.desp + (rasc.desp === 1 ? ' vez' : ' vezes'), rasc.desp == null, "mt36CkDesp(-1)", "mt36CkDesp(1)", 'despertares')}
        <span class="mt36r-rot">Tempo acordado no meio da noite</span>
        ${ajuste('acordado', rasc.acordado, rasc.acordado == null, 'tempo acordado durante a noite', 4 * 60, 5)}
        <small class="mt36r-dica">Quantas vezes acordou e quanto tempo ficou acordado no meio da noite, somando tudo. Esse tempo não entra no tempo dormindo.${rasc.antigoAcordou ? ' Neste dia ficou registrado só "acordei várias vezes"; preencha os números se lembrar.' : ''}${rasc.acordado != null ? ' <button type="button" class="mt36r-mini" onclick="mt36CkLimpa(\'acordado\')">Limpar</button>' : ''}</small>
        <span class="mt36r-rot">Qualidade</span>
        ${chipsHtml('q', QUAL, q, est)}
        <small class="mt36r-dica" id="ck-q-txt">${qTxt}</small></div>
      <div class="mt36r-sec"><b>Estresse</b>${chipsHtml('est', [[1, 'Tranquilo'], [2, 'Leve'], [3, 'Moderado'], [4, 'Alto'], [5, 'Muito alto']], v.est)}</div>
      <div class="mt36r-sec"><b>Cansaço</b>${chipsHtml('can', [[1, 'Descansado'], [2, 'Normal'], [3, 'Um pouco'], [4, 'Cansado'], [5, 'Exausto']], v.can)}</div>
      <div class="mt36r-sec"><b>Dor muscular</b>${chipsHtml('dor', [[0, 'Nenhuma'], [1, 'Leve'], [2, 'Moderada'], [3, 'Forte']], dor.n)}
        ${+dor.n > 0 ? `<span class="mt36r-rot">Onde?</span><div class="mt36r-opc">${regs.map(([k, r]) => `<button type="button" class="${(dor.reg || []).includes(k) ? 'on' : ''}" onclick="mt36CkReg('${k}')">${r}</button>`).join('')}</div>` : ''}
        <small class="mt36r-dica">Dor nas articulações, que piora com o movimento ou não melhora em poucos dias: use "Senti dor" no Meta Assistente para adaptar o treino e procure um profissional.</small></div>
      <button type="button" class="btn btn-primary btn-block" onclick="mt36CkSalvar()">${passado ? 'Salvar check-in de ' + esc(rotDia(rasc.dia).toLowerCase()) : 'Salvar check-in'}</button>
      ${rasc.existia ? `<button type="button" class="btn btn-ghost btn-block" style="margin-top:8px" onclick="mt36CkApagar()">Apagar o check-in ${passado ? 'deste dia' : 'de hoje'}</button>` : ''}
      <button type="button" class="btn btn-ghost btn-block" style="margin-top:8px" onclick="mt36CkFechar()">Fechar sem salvar</button></div>`;
    const ja = mi.dataset.tela === 'mt36-checkin' && mi.firstElementChild && mi.firstElementChild.classList.contains('mt36r-ck') && mb.classList.contains('on');
    if(ja){
      const t = document.createElement('template'); t.innerHTML = html;
      remenda(mi.firstElementChild, t.content.firstElementChild);
    } else {
      mi.innerHTML = html;
      mi.dataset.tela = 'mt36-checkin';
      ligaRepeticao(mi);
    }
    if(!mb.classList.contains('on')) mb.classList.add('on');
    if(sc && mi.scrollTop !== sc) mi.scrollTop = sc;
  }
  // segurar − ou +: repete e acelera. Um toque = 1 min.
  function ligaRepeticao(mi){
    if(mi.__mt38rep) return; mi.__mt38rep = true;
    let timer = null, n = 0, alvo = null, ultimoToque = 0;
    const passoDe = () => n < 8 ? 1 : n < 22 ? 5 : 15;
    const um = () => { if(!alvo || !rasc) return; const [c, sinal] = alvo.dataset.rep.split(':'); mudaMin(c, +sinal * passoDe(), n >= 8); n++; };
    const para = () => { if(alvo) ultimoToque = Date.now(); clearTimeout(timer); timer = null; alvo = null; };
    mi.addEventListener('pointerdown', e => {
      const b = e.target.closest && e.target.closest('[data-rep]'); if(!b || mi.dataset.tela !== 'mt36-checkin') return;
      e.preventDefault(); alvo = b; n = 0; ultimoToque = Date.now(); um();
      const segue = () => { um(); timer = setTimeout(segue, n < 8 ? 110 : 90); };
      timer = setTimeout(segue, 420);
    });
    ['pointerup', 'pointercancel', 'pointerleave'].forEach(ev => mi.addEventListener(ev, para));
    mi.addEventListener('contextmenu', e => { if(e.target.closest && e.target.closest('[data-rep]')) e.preventDefault(); });
    // teclado e leitores de tela: Enter/Espaço disparam click sem pointerdown
    mi.addEventListener('click', e => {
      const b = e.target.closest && e.target.closest('[data-rep]'); if(!b) return;
      if(Date.now() - ultimoToque < 600) return;   // já contou no pointerdown
      const [c, sinal] = b.dataset.rep.split(':'); mudaMin(c, +sinal, false);
    });
  }
  function mudaMin(campo, d, arredonda){
    const max = campo === 'min' ? 16 * 60 : 4 * 60;
    let v = rasc[campo];
    if(v == null){ v = campo === 'min' ? Math.round((habitualSono(rasc.dia) || 7.5) * 60 / 5) * 5 : 0; if(d < 0 && campo === 'acordado'){ rasc[campo] = 0; rasc.antigoAcordou = false; return desenhaCheckIn(); } if(campo === 'min'){ rasc.min = v; return desenhaCheckIn(); } }
    v = v + d;
    if(arredonda && Math.abs(d) > 1) v = Math.round(v / Math.abs(d)) * Math.abs(d);
    rasc[campo] = Math.max(0, Math.min(max, v));
    if(campo === 'acordado') rasc.antigoAcordou = false;
    desenhaCheckIn();
  }
  window.mt38CkBarra = function(campo, val){
    if(!rasc) return;
    rasc[campo] = Math.max(0, Math.round(+val) || 0);
    if(campo === 'acordado') rasc.antigoAcordou = false;
    desenhaCheckIn();
  };
  window.mt38CkDigitar = async function(campo){
    if(!rasc) return;
    const atual = rasc[campo];
    const txt = await mtPerguntar({ titulo:campo === 'min' ? 'Quanto tempo você dormiu?' : 'Quanto tempo ficou acordado no meio da noite?', texto:campo === 'min' ? 'Exemplo: 7:20 ou 7h20' : 'Exemplo: 0:25 ou 25 min', sim:'Salvar', max:12,
      valor:atual == null ? '' : Math.floor(atual / 60) + ':' + String(atual % 60).padStart(2, '0') });
    if(txt == null || !rasc) return;
    const v = lerTempo(txt, campo);
    if(v == null){ try{ toast('Não entendi esse tempo. Use, por exemplo, 7:20.', 3000); }catch(e){} return; }
    rasc[campo] = Math.min(campo === 'min' ? 16 * 60 : 4 * 60, v);
    if(campo === 'acordado') rasc.antigoAcordou = false;
    desenhaCheckIn();
  };
  function lerTempo(t, campo){
    t = String(t).trim().toLowerCase().replace(',', '.');
    if(!t) return null;
    let m = t.match(/^(\d{1,2})\s*(?::|h)\s*(\d{1,2})?\s*(?:m|min)?$/); if(m) return +m[1] * 60 + (+m[2] || 0);
    m = t.match(/^(\d{1,3})\s*(?:m|min|minutos?)$/); if(m) return +m[1];
    m = t.match(/^(\d{1,2}(?:\.\d+)?)\s*(?:h|horas?)?$/); if(m){ const n = +m[1]; return campo === 'acordado' && !/h/.test(t) ? Math.round(n) : Math.round(n * 60); }
    return null;
  }
  window.mt38LerTempo = lerTempo;
  window.mt36CkFechar = function(){ rasc = null; try{ closeModal(); }catch(e){} };
  window.mt36CkSono = function(d){
    if(rasc.min == null){ const hab = habitualSono(rasc.dia); rasc.min = Math.round((hab || 7.5) * 60 / 5) * 5; }
    else rasc.min = Math.max(0, Math.min(16 * 60, rasc.min + d));
    desenhaCheckIn();
  };
  window.mt36CkDesp = function(d){ rasc.desp = rasc.desp == null ? (d > 0 ? 1 : 0) : Math.max(0, Math.min(20, rasc.desp + d)); rasc.antigoAcordou = false; desenhaCheckIn(); };
  window.mt36CkAcordado = function(d){ rasc.acordado = rasc.acordado == null ? (d > 0 ? 5 : 0) : Math.max(0, Math.min(8 * 60, rasc.acordado + d)); rasc.antigoAcordou = false; desenhaCheckIn(); };
  window.mt36CkLimpa = function(c){ if(c === 'min') rasc.min = null; if(c === 'acordado') rasc.acordado = null; desenhaCheckIn(); };
  // RC 36.11: modo do sono e horários
  window.mt3611CkModo = function(m){
    if(!rasc || rasc.modo === m) return;
    rasc.modo = m === 'horas' ? 'horas' : 'duracao';
    // ao voltar para "só a duração", mantém o tempo dormindo calculado (editável) e esquece os horários
    if(rasc.modo === 'duracao'){ rasc.deitou = null; rasc.levantou = null; if(rasc.min == null && rasc._minAntes != null) rasc.min = rasc._minAntes; }
    else if(!rasc.deitou && !rasc.levantou){ rasc._minAntes = rasc.min; rasc.min = null; }
    desenhaCheckIn();
  };
  window.mt3611CkHora = function(k, v){
    if(!rasc || (k !== 'deitou' && k !== 'levantou')) return;
    rasc[k] = /^\d{2}:\d{2}$/.test(String(v || '')) ? v : null;
    if(!(rasc.deitou && rasc.levantou)) rasc.min = null;
    desenhaCheckIn();
  };
  window.mt3611CkLimpaHoras = function(){ if(!rasc) return; rasc.deitou = null; rasc.levantou = null; rasc.min = null; desenhaCheckIn(); };
  window.mt36CkSet = function(campo, val){
    const v = rasc.v;
    if(campo === 'q'){ rasc.qManual = !val || rasc.qManual === val ? null : val; }
    else if(campo === 'dor'){ v.dor = v.dor || {}; if(v.dor.n === val){ delete v.dor; } else { v.dor.n = val; if(!val) v.dor.reg = []; } }
    else v[campo] = v[campo] === val ? undefined : val;
    desenhaCheckIn();
  };
  window.mt36CkReg = function(k){ const d = rasc.v.dor = rasc.v.dor || { n:1 }; d.reg = d.reg || []; d.reg = d.reg.includes(k) ? d.reg.filter(x => x !== k) : d.reg.concat([k]); desenhaCheckIn(); };
  function montaSono(){
    const sono = {};
    // RC 36.11: com horários válidos, grava os horários, o tempo na cama e o tempo dormindo calculado.
    // Sem horários válidos, nada de horário é gravado (não inventa).
    const c = contaHorarios();
    if(c && c.ok){ sono.deitou = rasc.deitou; sono.levantou = rasc.levantou; sono.cama = c.cama; rasc.min = c.dormindo; }
    else if(rasc.modo === 'horas') rasc.min = null;
    if(rasc.min != null && rasc.min > 0) sono.h = Math.round(rasc.min) / 60;
    if(rasc.desp != null) sono.desp = rasc.desp;
    if(rasc.acordado != null) sono.acordado = rasc.acordado;
    if(rasc.antigoAcordou) sono.acordou = 1;
    if(rasc.qManual) sono.q = rasc.qManual;
    else { const e = estimativa(); if(e){ sono.q = e; sono.qAuto = 1; } }
    return sono;
  }
  function gravar(dia, out){
    state.recup = state.recup && typeof state.recup === 'object' ? state.recup : {};
    state.recup.c = state.recup.c || {};
    if(out && Object.keys(out).length) state.recup.c[dia] = out; else delete state.recup.c[dia];
    const corte = MT36R.chaveDia(Date.now() - 60 * DIA);
    Object.keys(state.recup.c).forEach(k => { if(k < corte) delete state.recup.c[k]; });
    try{ saveData(); }catch(e){}
  }
  function depoisDeGravar(dia, apagou){
    const hoje = MT36R.chaveDia(Date.now());
    rasc = null;
    const R = window.mt36Recuperacao(true);
    try{ closeModal(); }catch(e){}
    redesenhaInicio();
    try{ if(typeof window.mt36RecPerf === 'function') window.mt36RecPerf(); }catch(e){}
    try{ if(typeof window.mt36NotifAtualizar === 'function') window.mt36NotifAtualizar(); }catch(e){}
    let msg;
    if(dia !== hoje) msg = (apagou ? 'Check-in de ' : 'Check-in de ') + rotDia(dia, true).replace(/^(hoje|ontem), /, '') + (apagou ? ' apagado.' : ' salvo.') + ' O histórico da recuperação foi recalculado.';
    else msg = apagou ? 'Check-in de hoje apagado.' : (R && R.temDados && !R.soMusculos ? 'Check-in salvo. Recuperação: ' + R.nota + '/100.' : 'Check-in salvo.');
    try{ if(typeof toast === 'function') toast(msg, 3600); }catch(e){}
  }
  window.mt36CkSalvar = function(){
    const v = rasc.v, out = {};
    const sono = montaSono();
    if(Object.keys(sono).length) out.sono = sono;
    if(v.est) out.est = v.est;
    if(v.can) out.can = v.can;
    if(v.dor && v.dor.n != null) out.dor = { n: v.dor.n, reg: v.dor.reg || [] };
    const dia = rasc.dia;
    gravar(dia, out);
    depoisDeGravar(dia, false);
  };
  window.mt36CkApagar = function(){ const dia = rasc.dia; gravar(dia, null); depoisDeGravar(dia, true); };

  // ---------- detalhe com mapa ----------
  let vista = 'frente';
  function quandoTxt(t){ if(!t) return ''; const d = Math.round((dia0() - dia0(t)) / DIA); return d <= 0 ? 'hoje' : d === 1 ? 'ontem' : 'há ' + d + ' dias'; }
  function mapaHtml(R){
    let svg = '';
    try{ const sexo = (state.user && state.user.profile && state.user.profile.sex) || 'n'; svg = mmCorpoSVG(vista, sexo === 'f' ? 'f' : sexo === 'm' ? 'm' : 'n'); }catch(e){ svg = ''; }
    if(!svg) return '';
    return `<div class="mt36r-mapa"><div class="mt36r-vistas" role="tablist">
        <button type="button" class="${vista === 'frente' ? 'on' : ''}" onclick="mt36RecVista('frente')">Frente</button>
        <button type="button" class="${vista === 'costas' ? 'on' : ''}" onclick="mt36RecVista('costas')">Costas</button></div>
      <div class="mt36r-corpo" id="mt36r-corpo">${svg}</div>
      <div class="mt36r-info" id="mt36r-info">Toque em um músculo para ver os detalhes.</div>
      <div class="mt36r-leg"><span><i style="background:${COR_M.ok}"></i>Recuperado</span><span><i style="background:${COR_M.rec}"></i>Em recuperação</span><span><i style="background:${COR_M.baixa}"></i>Recuperação baixa</span><span><i class="cinza"></i>Sem treino há 10 dias ou mais</span><span><i class="contorno"></i>Carga nas últimas 48 h</span></div></div>`;
  }
  function pintaMapa(R){
    const box = $id('mt36r-corpo'); if(!box) return;
    box.querySelectorAll('.mm-m[data-m]').forEach(p => {
      const k = p.getAttribute('data-m'), m = R.musculos[k]; if(!m) return;
      // RC 36.32: a cor segue a legenda e a lista. Recuperado é sempre verde (suave se o treino já tem dias); cinza é só o
      // músculo sem nenhum treino registrado nos últimos 10 dias. Antes, 100% na lista aparecia cinza no corpo.
      const neutro = m.estado === 'ok' && !m.ultima, antigo = m.ultima && Date.now() - m.ultima >= 96 * H;
      p.style.fill = neutro ? '' : COR_M[m.estado];
      p.style.fillOpacity = neutro ? '' : (m.estado === 'ok' ? (antigo ? '.4' : '.62') : '.9');
      p.style.stroke = m.carga48 ? 'var(--text-strong)' : '';
      p.style.strokeWidth = m.carga48 ? '1.6' : '';
      p.onclick = ev => { ev.stopPropagation(); mostraMusculo(R, k); };
    });
  }
  function mostraMusculo(R, k){
    const m = R.musculos[k], el = $id('mt36r-info'); if(!m || !el) return;
    const est = { ok:'recuperado', rec:'em recuperação', baixa:'recuperação baixa' }[m.estado];
    el.innerHTML = `<b>${esc(m.nome)}: ${m.rec}%</b> · ${est}${m.ultima ? ' · última carga ' + quandoTxt(m.ultima) : ' · sem carga nos últimos 10 dias'}${m.dor ? ' · com dor informada no check-in' : ''}`;
  }
  window.mt36RecVista = function(v){ vista = v; window.mt36RecDetalhe(); };
  window.mt36RecDetalhe = function(){
    const mi = $id('modal-inner'), mb = $id('modal-back'); if(!mi || !mb) return;
    const R = window.mt36Recuperacao(true); if(!R) return;
    const rc = R.recomendacao;
    const lista = Object.entries(R.musculos).filter(([, m]) => m.ultima || m.rec < 100).sort((a, b) => a[1].rec - b[1].rec);
    const cab = R.temDados && R.soMusculos ? `<div class="mt36r-dcab">${semNota}<div><small>Recuperação geral</small><b>Falta saber de você</b>
        <span class="mt36r-conf">O app só tem os seus treinos. Conte como dormiu ou como se sente para ver a nota.</span></div></div>`
      : R.temDados ? `<div class="mt36r-dcab">${anel(R.nota, COR[R.faixa.k], 76)}
        <div><small>Recuperação geral</small><b>${R.nota}/100 · ${esc(R.faixa.rotulo)}</b><span class="mt36r-conf">${esc(confTxt(R))}</span></div></div>`
      : `<div class="mt36r-dcab">${anel(null, 'var(--border)', 76)}<div><small>Recuperação geral</small><b>Ainda sem estimativa</b>
        <span class="mt36r-conf">${R.sessoes28 ? R.sessoes28 + (R.sessoes28 === 1 ? ' treino' : ' treinos') + ' nos últimos 28 dias; a estimativa começa com 3' : 'registre os primeiros treinos'}</span></div></div>`;
    // RC 36.32: os motivos ficam juntos do indicador que eles mudam (os pontos somam certo dentro de cada um)
    const grupo = (g, rot, x) => { const L = R.fatores.filter(f => f.g === g); return `<div class="mt32-g"><div class="mt32-gc"><b>${rot}</b><span>${esc(x.rot)}${x.v == null ? '' : ' · ' + x.v}</span></div>${L.length ? `<ul class="mt36r-fat">${L.map(f => `<li class="${f.tipo}"><span>${esc(f.t)}</span>${f.pts ? `<b>${f.pts}</b>` : ''}</li>`).join('')}</ul>` : ''}</div>`; };
    const soltos = R.temDados ? R.fatores.filter(f => !f.g) : [];
    const fatores = R.temDados ? `<div class="mt36r-dsec">De onde vem</div>${grupo('mus', 'Músculos', R.ind.mus)}${grupo('sono', 'Sono', R.ind.sono)}${grupo('disp', 'Disposição', R.ind.disp)}
      ${soltos.length ? `<ul class="mt36r-fat">${soltos.map(f => `<li class="${f.tipo}"><span>${esc(f.t)}</span></li>`).join('')}</ul>` : ''}
      <details class="mt32-como"><summary>Como a nota é feita</summary><p>Cada item começa em 100 e perde pontos pelos motivos acima. A nota é a média de sono, músculos e disposição, com o sono valendo um pouco mais, e o pior dos três puxa o resultado. Só entra o que você registrou. Por isso, músculo descansado não compensa uma noite ruim. Os pesos são uma escolha do app, não uma medida do corpo.</p></details>` : '';
    const dicas = R.temDados ? MT36R.dicas(R) : [];
    mi.innerHTML = `<div class="mt36r-det"><h3>Recuperação</h3>${cab}
      ${indicadores(R)}
      <div class="mt36r-rec destaque"><b>${esc(rc.titulo)}</b><p>${esc(rc.texto)}</p></div>
      ${typeof window.mt32EnergiaBloco === 'function' ? window.mt32EnergiaBloco() : ''}
      ${R.cobertura ? `<div class="mt36r-dsec">Confiabilidade da avaliação: ${esc(R.cobertura.rotulo)}</div>
        <p class="mt36r-txt">${esc(R.cobertura.texto)}${R.cobertura.falta.length ? ' Para deixar mais completa: ' + esc(R.cobertura.falta.join(', ')) + '.' : ''} A confiabilidade diz quanto o app sabe; não é a nota de recuperação.</p>` : ''}
      <div class="mt36r-dsec">Recuperação muscular</div>${mapaHtml(R)}
      ${lista.length ? `<ul class="mt36r-mus">${lista.slice(0, 10).map(([k, m]) => `<li><span>${esc(m.nome)}<small>${m.ultima ? 'carga ' + quandoTxt(m.ultima) : ''}</small></span>
        <i><em style="width:${m.rec}%;background:${COR_M[m.estado]}"></em></i><b>${m.rec}%</b></li>`).join('')}</ul>`
        : '<p class="mt36r-txt">Nenhum músculo com carga nos últimos 10 dias.</p>'}
      ${fatores}
      ${dicas.length ? `<div class="mt36r-dsec">O que ajuda</div><ul class="mt36r-dicas">${dicas.map(d => `<li>${esc(d)}</li>`).join('')}</ul>` : ''}
      <p class="mt36r-aviso">Estimativa feita com os seus registros: treinos, atividades e check-in. Não é medição fisiológica nem avaliação médica e não garante que você está apto a treinar. Com dor forte, tontura ou mal-estar, não treine e procure um profissional.</p>
      <button type="button" class="btn btn-primary btn-block" onclick="mt36CheckIn()">${R.checkinHoje ? 'Editar check-in de hoje' : 'Fazer check-in de hoje'}</button>
      <button type="button" class="btn btn-ghost btn-block" style="margin-top:8px" onclick="closeModal()">Fechar</button></div>`;
    mi.dataset.tela = 'mt36-recuperacao';
    mb.classList.add('on');
    pintaMapa(R);
  };

  // ---------- Progresso: nota e últimos 14 dias ----------
  function blocoProgresso(){
    try{
      const scr = $id('scr-perf'); if(!scr || !scr.classList.contains('active')) return;
      const R = window.mt36Recuperacao(); if(!R) return;
      let el = $id('mt36-rec-perf');
      const H14 = MT36R.historico(entrada(), 14);
      const barras = H14.map((h, i) => { const v = h.nota; const alt = v == null ? 4 : Math.max(4, v * 0.42);
        const k = MT36R.chaveDia(h.dia), ck = checkins()[k];
        return `<g class="mt36r-barra" onclick="mt36CheckIn('${k}')"><title>${esc(new Date(h.dia).toLocaleDateString('pt-BR', { weekday:'short', day:'2-digit', month:'2-digit' }))}: ${v == null ? 'sem estimativa' : h.soMusculos ? 'só treinos, sem sono' : v + '/100'}${ck ? ' · com check-in' : ''}</title><rect x="${i * 14}" y="0" width="14" height="48" fill="transparent"/><rect x="${i * 14 + 2}" y="${46 - alt}" width="10" height="${alt}" rx="2" fill="${v == null ? 'var(--border)' : h.soMusculos ? 'color-mix(in srgb,var(--text) 22%,var(--surface))' : COR[MT36R.faixaDe(v).k]}"/>${ck ? `<circle cx="${i * 14 + 7}" cy="${46 - alt - 4}" r="1.6" fill="var(--text-dim)"/>` : ''}</g>`; }).join('');
      const html = `<div class="mt36r-perf-cab"><div><small>Recuperação</small><b>${R.temDados && R.soMusculos ? 'Músculos ' + esc(R.ind.mus.rot.toLowerCase()) + ' · falta o sono' : R.temDados ? R.nota + '/100 · ' + esc(R.faixa.rotulo) : 'Ainda sem estimativa'}</b></div>
          <button type="button" class="mt36r-link forte" onclick="mt36RecDetalhe()">Detalhes ›</button></div>
        <svg class="mt36r-hist" viewBox="0 0 196 48" preserveAspectRatio="none" role="img" aria-label="Recuperação nos últimos 14 dias">${barras}</svg>
        <div class="mt36r-hist-leg"><span>14 dias atrás</span><span>hoje</span></div>
        <p class="mt36r-hist-dica">Toque em um dia para ver ou corrigir o check-in. O ponto marca os dias com check-in.</p>`;
      if(!el){
        el = document.createElement('div'); el.id = 'mt36-rec-perf'; el.className = 'card';
        const ref = $id('ev-card') || scr.querySelector('.wrap > .card, .wrap > section');
        if(ref && ref.parentNode) ref.parentNode.insertBefore(el, ref); else (scr.querySelector('.wrap') || scr).appendChild(el);
      }
      if(el.innerHTML !== html) el.innerHTML = html;
    }catch(e){ console.log('recuperação (progresso):', e); }
  }
  window.mt36RecPerf = blocoProgresso;
  if(typeof mtGancho === 'function'){
    try{ mtGancho('renderPerf', { depois(){ mtLogo(blocoProgresso, 40); } }); }catch(e){}
    try{ mtGancho('goTab', { depois(t){ if(t === 'perf') mtLogo(blocoProgresso, 120); } }); }catch(e){}
  }

  if(!$id('mt36r-css')){
    const s = document.createElement('style'); s.id = 'mt36r-css';
    s.textContent = `
#home-pront{padding:14px 16px}
.mt32-ind{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin:12px 0 2px}
.mt32-i{display:grid;grid-template-columns:1fr auto;gap:2px 4px;align-items:center;min-width:0}
.mt32-i small{grid-column:1/-1;font-size:12px;color:var(--text-mute)}
.mt32-i b{grid-column:1/-1;font-size:13px;line-height:1.25;color:var(--text-strong);align-self:end}
#home-pront .mt32-ind{margin:10px 0 0}#home-pront .mt32-semnota{grid-row:1/3}#home-pront .mt32-mini{margin-top:10px;padding-top:6px}
@media (max-width:359px){.mt32-ind{gap:10px}.mt32-i b{font-size:12px}}
.mt32-i i{height:6px;border-radius:3px;background:var(--surface-2);overflow:hidden;display:block}.mt32-i em{display:block;height:100%;border-radius:3px}
.mt32-i span{font-size:12px;font-weight:700;color:var(--text-dim);font-variant-numeric:tabular-nums}
.mt32-semnota{flex:0 0 52px;width:52px;height:52px;border-radius:50%;display:grid;place-items:center;border:2px dashed var(--border);color:var(--text-dim)}
.mt32-g{margin:0 0 12px}.mt32-gc{display:flex;justify-content:space-between;gap:10px;font-size:14px;color:var(--text-strong)}.mt32-gc span{color:var(--text-dim);font-size:13px}
.mt32-como{font-size:13px;color:var(--text-dim);line-height:1.5}.mt32-como summary{cursor:pointer;padding:10px 0;font-weight:600;color:var(--text)}.mt32-como p{margin:0 0 6px}
.mt36r-cab{display:flex;align-items:center;gap:12px}
.mt36r-anel-n{font-size:17px;font-weight:800;fill:var(--text-strong);font-family:inherit}
.mt36r-tit{min-width:0}.mt36r-tit small{display:block;font-size:12px;letter-spacing:.05em;text-transform:uppercase;color:var(--text-mute)}
.mt36r-tit b{display:block;font-size:18px;color:var(--text-strong)}
.mt36r-rec{margin-top:10px}.mt36r-rec b{display:block;font-size:14px;color:var(--text-strong);line-height:1.35}
.mt36r-rec p,.mt36r-txt{margin:3px 0 0;font-size:13px;line-height:1.45;color:var(--text-dim)}
.mt36r-chips{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}
.mt36r-chips span{font-size:12px;padding:3px 9px;border-radius:999px;background:color-mix(in srgb,#e0603a 16%,transparent);color:var(--text)}
.mt36r-acoes{display:flex;flex-wrap:wrap;gap:4px 16px;margin-top:10px}
.mt36r-link{background:none;border:0;padding:6px 0;font:inherit;font-size:13px;font-weight:600;color:var(--text-dim);cursor:pointer}
.mt36r-link.forte{color:var(--primary)}
.mt36r-ck h3,.mt36r-det h3{margin:0 0 4px;font-size:18px;color:var(--text-strong)}
.mt36r-sub{margin:0 0 10px;font-size:13px;color:var(--text-dim);line-height:1.45}
.mt36r-sec{border-top:1px solid var(--border);padding:12px 0 10px}
.mt36r-sec>b{display:block;font-size:14px;color:var(--text-strong);margin-bottom:8px}
.mt36r-rot{display:block;font-size:12px;color:var(--text-mute);margin:10px 0 6px}
.mt36r-opc{display:flex;flex-wrap:wrap;gap:6px}
.mt36r-opc button{border:1px solid var(--border);background:var(--surface);color:var(--text);border-radius:999px;padding:7px 12px;font:inherit;font-size:12px;cursor:pointer}
.mt36r-opc button.on{border-color:var(--primary);background:color-mix(in srgb,var(--primary) 18%,var(--surface));color:var(--text-strong);font-weight:700}
.mt36r-cob{font-size:12px;color:var(--text-mute);margin:6px 0 0;line-height:1.4}
.mt311-modo{display:flex;gap:6px;margin:6px 0 10px;background:var(--surface-2);border-radius:12px;padding:4px}
.mt311-modo button{flex:1;border:0;background:none;padding:9px 6px;border-radius:8px;font-weight:700;font-size:13px;color:var(--text-dim);cursor:pointer}
.mt311-modo button.on{background:var(--surface);color:var(--text-strong);box-shadow:0 0 0 1px var(--border)}
.mt311-horas{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin:4px 0}
.mt311-hora{display:flex;flex-direction:column;gap:4px;font-size:12px;color:var(--text-dim)}
.mt311-hora input{height:48px;border-radius:12px;border:1px solid var(--border);background:var(--surface);color:var(--text-strong);font-size:20px;font-weight:800;padding:0 10px;font-variant-numeric:tabular-nums;min-width:0;width:100%;box-sizing:border-box}
.mt311-calc{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin:10px 0 4px}
.mt311-calc span{background:var(--surface-2);border-radius:12px;padding:8px 10px}.mt311-calc small{display:block;font-size:12px;color:var(--text-mute)}.mt311-calc b{font-size:18px;color:var(--text-strong);font-variant-numeric:tabular-nums}
.mt311-erro{display:block;color:var(--danger,#e0603a);font-size:12px;margin:6px 0}
.mt38-aj{margin:4px 0 6px}
.mt38-aj-linha{display:flex;align-items:center;gap:8px}
.mt38-aj-b{flex:0 0 48px;height:48px;border-radius:16px;border:1px solid var(--border);background:var(--surface);color:var(--text-strong);font-size:24px;font-weight:700;cursor:pointer;touch-action:none;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none}
.mt38-aj-b:active{background:var(--tint-primary,var(--surface-2))}
.mt38-aj-v{flex:1;min-width:0;height:48px;border:1px dashed transparent;border-radius:16px;background:none;font-size:24px;font-weight:800;color:var(--text-strong);font-variant-numeric:tabular-nums;cursor:text;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.mt38-aj-v:hover,.mt38-aj-v:focus-visible{border-color:var(--border)}
.mt38-aj-v.vazio{color:var(--text-mute)}
.mt38-aj-barra{width:100%;margin:10px 0 2px;accent-color:var(--primary);height:28px;touch-action:pan-y}
.mt38-aj-barra.vazio{opacity:.45}
.mt36r-ck .mt36r-passo{margin:4px 0 8px}
.mt36r-passo{display:flex;align-items:center;gap:14px}
.mt36r-passo button{width:40px;height:40px;border-radius:12px;border:1px solid var(--border);background:var(--surface);color:var(--text-strong);font-size:20px;cursor:pointer}
.mt36r-passo span{min-width:76px;text-align:center;font-size:20px;font-weight:800;color:var(--text-strong)}
.mt36r-passo span.vazio{color:var(--text-mute)}
.mt36r-dica{display:block;margin-top:6px;font-size:12px;color:var(--text-mute);line-height:1.45}
.mt36r-dias{display:flex;gap:6px;overflow-x:auto;padding:2px 0 8px;margin:6px 0 4px;scrollbar-width:none}
.mt36r-dias::-webkit-scrollbar{display:none}
.mt36r-dias button{position:relative;flex:0 0 auto;border:1px solid var(--border);background:var(--surface);color:var(--text-dim);border-radius:999px;padding:6px 12px;font:inherit;font-size:12px;cursor:pointer;white-space:nowrap}
.mt36r-dias button.on{border-color:var(--primary);color:var(--text-strong);font-weight:700;background:color-mix(in srgb,var(--primary) 16%,var(--surface))}
.mt36r-dias button i{position:absolute;top:3px;right:5px;width:5px;height:5px;border-radius:50%;background:var(--cheio,var(--primary))}
.mt36r-editando{border:1px solid color-mix(in srgb,var(--warn,#e0a63a) 55%,var(--border));background:color-mix(in srgb,var(--warn,#e0a63a) 10%,var(--surface));color:var(--text);border-radius:12px;padding:10px 12px;font-size:13px;line-height:1.45;margin:4px 0 8px}
.mt36r-sono,.mt36r-linha2{display:grid;grid-template-columns:1fr 1fr;gap:10px 12px}
.mt36r-linha2{margin-top:12px}
.mt36r-sono .mt36r-passo,.mt36r-linha2 .mt36r-passo{gap:6px}
.mt36r-sono .mt36r-passo button,.mt36r-linha2 .mt36r-passo button{flex:0 0 36px;width:36px;height:36px}
.mt36r-sono .mt36r-passo span,.mt36r-linha2 .mt36r-passo span{flex:1;min-width:0;font-size:16px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.mt36r-opc button.est{border-style:dashed;border-color:color-mix(in srgb,var(--primary) 60%,var(--border));color:var(--text-strong)}
.mt36r-mini{background:none;border:0;padding:0 2px;color:var(--primary);font:inherit;font-weight:600;cursor:pointer;text-decoration:underline}
.mt36r-tog{display:flex;align-items:center;gap:8px;margin-top:10px;font-size:13px;color:var(--text)}
.mt36r-dcab{display:flex;align-items:center;gap:14px;margin:8px 0 4px}
.mt36r-dcab small{display:block;font-size:12px;letter-spacing:.05em;text-transform:uppercase;color:var(--text-mute)}
.mt36r-dcab b{display:block;font-size:18px;color:var(--text-strong)}
.mt36r-conf{display:block;font-size:12px;color:var(--text-dim);margin-top:2px}
.mt36r-rec.destaque{border:1px solid var(--border);border-radius:16px;padding:10px 12px;background:var(--surface)}
.mt36r-dsec{font-size:12px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:var(--text-mute);margin:16px 0 8px}
.mt36r-mapa{border:1px solid var(--border);border-radius:16px;padding:10px;background:var(--surface)}
.mt36r-vistas{display:flex;gap:6px;justify-content:center;margin-bottom:6px}
.mt36r-vistas button{border:1px solid var(--border);background:transparent;color:var(--text-dim);border-radius:999px;padding:5px 14px;font:inherit;font-size:12px;cursor:pointer}
.mt36r-vistas button.on{border-color:var(--primary);color:var(--text-strong);font-weight:700}
.mt36r-corpo{display:flex;justify-content:center;--mm-corpo:color-mix(in srgb,var(--text) 16%,var(--surface));--mm-base:color-mix(in srgb,var(--text) 28%,var(--surface));--mm-linha:color-mix(in srgb,var(--surface) 55%,#000);--mm-cabelo:color-mix(in srgb,var(--text) 12%,var(--surface));--mm-fib:rgba(0,0,0,.28)}.mt36r-corpo svg{height:300px;width:auto;max-width:100%}
.mt36r-info{font-size:12px;color:var(--text-dim);text-align:center;min-height:34px;margin-top:6px;line-height:1.4}
.mt36r-info b{color:var(--text-strong)}
.mt36r-leg{display:flex;flex-wrap:wrap;gap:6px 12px;justify-content:center;margin-top:8px;font-size:12px;color:var(--text-dim)}
.mt36r-leg i{display:inline-block;width:10px;height:10px;border-radius:3px;margin-right:5px;vertical-align:-1px}
.mt36r-leg i.cinza{background:color-mix(in srgb,var(--text) 28%,var(--surface))}
.mt36r-leg i.contorno{background:transparent;border:1.6px solid var(--text-strong)}
.mt36r-mus{list-style:none;margin:10px 0 0;padding:0}
.mt36r-mus li{display:grid;grid-template-columns:minmax(0,1.2fr) minmax(0,1fr) 40px;gap:10px;align-items:center;padding:6px 0;font-size:13px}
.mt36r-mus li span{color:var(--text);min-width:0}.mt36r-mus small{display:block;font-size:12px;color:var(--text-mute)}
.mt36r-mus li i{height:6px;border-radius:3px;background:var(--surface-2);overflow:hidden;display:block}
.mt36r-mus li em{display:block;height:100%;border-radius:3px}
.mt36r-mus li b{text-align:right;color:var(--text-strong);font-size:12px}
.mt36r-fat{list-style:none;margin:0;padding:0}
.mt36r-fat li{display:flex;justify-content:space-between;gap:12px;padding:7px 0;border-bottom:1px solid color-mix(in srgb,var(--border) 60%,transparent);font-size:13px;color:var(--text);line-height:1.4}
.mt36r-fat li b{flex:0 0 auto;color:#e07a3a}.mt36r-fat li.pos b{color:#3fb27f}
.mt36r-fat li.info span{color:var(--text-mute)}.mt36r-fat li.pos span::before{content:'✓ ';color:#3fb27f}
.mt36r-dicas{margin:0;padding-left:18px;font-size:13px;line-height:1.5;color:var(--text-dim)}
.mt36r-aviso{font-size:12px;line-height:1.5;color:var(--text-mute);margin:14px 0 12px}
#mt36-rec-perf{padding:14px 16px;order:1!important}
.mt36r-barra{cursor:pointer}
.mt36r-hist-dica{margin:6px 0 0;font-size:12px;color:var(--text-mute)}
.mt36r-perf-cab{display:flex;justify-content:space-between;align-items:flex-start;gap:12px}
.mt36r-perf-cab small{display:block;font-size:12px;letter-spacing:.05em;text-transform:uppercase;color:var(--text-mute)}
.mt36r-perf-cab b{display:block;font-size:16px;color:var(--text-strong)}
.mt36r-hist{width:100%;height:48px;margin-top:10px;display:block}
.mt36r-hist-leg{display:flex;justify-content:space-between;font-size:12px;color:var(--text-mute);margin-top:2px}
`;
    document.head.appendChild(s);
  }
})();
