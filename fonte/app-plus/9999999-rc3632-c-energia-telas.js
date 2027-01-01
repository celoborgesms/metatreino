// =====================================================================
// RC 36.32 — ENERGIA AO LONGO DO DIA: telas. Cálculo em MT36E (parte b).
//  • Início: uma linha com a curva, dentro do cartão de recuperação. Detalhe: curva com horas, "Como você está agora?"
//    e os horários da pessoa. Sem horários, só um convite; nada é suposto.
//  • RC 36.38: uma pergunta por dia no Início até somar 7 respostas; depois, uma por semana. Cochilo em um botão, sem nada preenchido.
//  • Dados em state.recup: rotina { a, d } · en { t, v } (última resposta) · ap { 'AAAA-MM-DD': { t, v, p, x, q } } (respostas, para
//    aprender) · coc [{ t, m }] · enOff (desligada). O antigo 'rel' (número do relógio) não é mais lido nem apagado.
// =====================================================================
(function(){
  if(typeof window === 'undefined' || typeof MT36E === 'undefined' || typeof MT36R === 'undefined') return;
  const COR = { alta:'#3fb27f', boa:'#6cbf5a', media:'#e0a63a', baixa:'#e07a3a' };
  const rec = () => (state.recup = state.recup && typeof state.recup === 'object' ? state.recup : {});
  const hora = t => { const d = new Date(t); return MT36E.hhmm(d.getHours() * 60 + d.getMinutes()); };
  function rot(){ const r = (state && state.recup) || {}; return MT36E.rotina(r.c || {}, r.rotina, Date.now(), MT36R.chaveDia); }
  function sessoesHoje(){
    const out = [], ini = Date.now() - 86400000;
    ['lift', 'run'].forEach(m => ((((state.modules || {})[m] || {}).history) || []).forEach(h => { if(h && +h.at >= ini && +h.at <= Date.now()) out.push({ at:+h.at, min:+h.duration || 0, rpe:+h.rpe || null, series:(h.exercisesDone || []).reduce((t, e) => t + (+(e && e.sets) || 0), 0) }); }));
    return out;
  }
  window.mt32Energia = function(){
    try{
      const r = (state && state.recup) || {}; if(r.enOff) return null;
      const R = window.mt36Recuperacao ? window.mt36Recuperacao() : null, I = (R && R.ind) || {};
      const E = MT36E.dia({ agora:Date.now(), rotina:rot(), sono:I.sono ? I.sono.v : null, disp:I.disp ? I.disp.v : null, mus:I.mus ? I.mus.v : null, sessoes:sessoesHoje(), sente:r.en, cochilos:r.coc, respostas:Object.values(r.ap || {}) });
      // o sono pode ser registrado depois da resposta: o que a conta previa naquela hora é refeito com ele
      const e = E && (r.ap || {})[MT36R.chaveDia(E.W)]; if(e && e.v) Object.assign(e, E.registro(Math.min(e.t, E.B)));
      return E;
    }catch(e){ console.log('energia:', e); return null; }
  };
  function svg(E, w, h, eixo){
    const X = t => 4 + (w - 8) * (t - E.W) / (E.B - E.W), Y = v => 5 + (h - 10) * (1 - v / 100), ag = Math.min(Date.now(), E.B);
    const ant = E.curva.filter(p => p.t <= ag).concat([{ t:ag, v:E.em(ag) }]), dep = [{ t:ag, v:E.em(ag) }].concat(E.curva.filter(p => p.t > ag));
    const d = L => L.map((p, i) => (i ? 'L' : 'M') + X(p.t).toFixed(1) + ' ' + Y(p.v).toFixed(1)).join('');
    const c = COR[E.faixa.k];
    return `<svg class="mt32-cv" viewBox="0 0 ${w} ${h}" ${eixo ? '' : 'preserveAspectRatio="none"'} role="img" aria-label="Previsão de energia: agora ${E.faixa.rotulo.toLowerCase()}, caindo até a hora de dormir"><path d="${d(ant)}L${X(ag).toFixed(1)} ${h - 3}L${X(E.W)} ${h - 3}Z" fill="${c}" fill-opacity=".16"/>
      <path d="${d(dep)}" fill="none" stroke="var(--text-mute)" stroke-width="1.8" stroke-dasharray="3 4" stroke-linecap="round" vector-effect="non-scaling-stroke"/><path d="${d(ant)}" fill="none" stroke="${c}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" vector-effect="non-scaling-stroke"/>${eixo ? `<circle cx="${X(ag).toFixed(1)}" cy="${Y(E.em(ag)).toFixed(1)}" r="5" fill="${c}" stroke="var(--surface)" stroke-width="2"/>` : ''}</svg>`;
  }
  function frase(E){
    if(E.fase === 'noite') return 'Passou da sua hora de dormir. O descanso de agora é a energia de amanhã.';
    if(E.v < 24) return 'Fim do seu dia: a tendência é só cair até a hora de dormir.';
    const q = (Date.now() - E.W) / (E.B - E.W);
    return q < 0.4 ? 'A primeira metade do seu dia costuma ser a de mais energia.' : q < 0.58 ? 'É comum cair nesta hora e melhorar um pouco no fim da tarde.' : 'A energia diminui aos poucos até a hora de dormir.';
  }
  const opcoes = st => `<div class="mt36r-opc">${[[3, 'Com energia'], [2, 'Mais ou menos'], [1, 'Sem energia']].map(([n, t]) => `<button type="button" class="${st === n ? 'on' : ''}" aria-pressed="${st === n}" onclick="mt32Sente(${n})">${t}</button>`).join('')}</div>`;
  // pergunta no Início: todo dia até ter 7 respostas; depois, uma por semana
  const perguntar = E => E.fase !== 'noite' && !E.corrigida && Date.now() - E.W > 1800000 && (!E.ap.pronto || Date.now() - E.ap.ultima > 6.5 * 86400000);
  const bolas = n => `<i class="mt38-b" aria-hidden="true">${[0, 1, 2, 3, 4, 5, 6].map(i => `<u class="${i < n ? 'on' : ''}"></u>`).join('')}</i>`;
  window.mt32EnergiaMini = function(){
    const r = (state && state.recup) || {}; if(r.enOff) return '';
    const E = window.mt32Energia(); if(!E) return '';   // sem horários: nada no Início (o convite fica no detalhe)
    return `<button type="button" class="mt32-mini" onclick="mt36RecDetalhe()"><span><small>Energia agora · ${E.ap.pronto ? 'ajustada a você' : 'previsão'}</small><b>${E.fase === 'noite' ? 'Hora de descansar' : `<em class="mt32-n">${E.v}</em>/100 · ${E.faixa.rotulo}`}</b></span>${E.fase === 'noite' ? '' : svg(E, 150, 40, false)}</button>${perguntar(E) ? `<div class="mt32-rap"><b>Como está sua energia agora?</b>${opcoes(0)}${E.ap.pronto ? '' : `<small>${bolas(E.ap.n)}Aprendendo com você: ${E.ap.n} de 7 dias</small>`}</div>` : ''}`;
  };
  // o que entrou na conta de hoje, em palavras e pontos
  function conta(E){
    const p = E.partes, s = ((((state.recup || {}).c || {})[MT36R.chaveDia(E.W)]) || {}).sono || {}, h = +s.h > 0 ? `${Math.floor(s.h)} h${Math.round(s.h % 1 * 60) ? ' ' + Math.round(s.h % 1 * 60) + ' min' : ''}` : '', sinal = n => (n > 0 ? '+' : '−') + Math.abs(n);
    const L = [['Sono', h || (E.semSono ? 'sem registro, uso um nível comum' : 'pelas últimas noites')]];
    if(E.treinos) L.push([E.treinos > 1 ? 'Treinos de hoje' : 'Treino de hoje', sinal(p.treinoHoje)]);
    if(p.treinosAntes) L.push(['Treinos dos últimos dias', sinal(p.treinosAntes)]);
    if(p.cochilo > 0) L.push(['Cochilo', sinal(p.cochilo)]);
    if(E.ap.pronto && p.pessoal) L.push(['Ajuste aprendido com você', sinal(p.pessoal)]);
    return `<dl class="mt38-c">${L.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl>`;
  }
  function aprendeu(E){
    const a = E.ap; if(!a.pronto) return `<p class="mt38-a">${bolas(a.n)}<span><b>Aprendendo com você: ${a.n} de 7 dias.</b> Responda uma vez por dia, em horas diferentes se puder. Não precisam ser dias seguidos.</span></p>`;
    return `<p class="mt38-a"><span><b>A conta já está ajustada a você.</b> Nas últimas ${a.de} respostas, ela combinou com o que você sentiu em ${a.depois}${a.depois > a.antes ? ` (sem o ajuste seriam ${a.antes})` : ''}. Suas respostas continuam ensinando.</span></p>`;
  }
  // cochilo: um botão; só ao tocar aparecem as duas perguntas, sem nada preenchido
  let coA = null;
  function cochilo(E){
    const L = cocHoje(E), feito = L.map(c => `<p class="mt32-cl"><span>Cochilo de ${c.m >= 75 ? '1 h ou mais' : c.m + ' min'}, acordou às ${hora(c.t)}</span><button type="button" class="mt36r-mini" onclick="mt32CochiloTira(${c.t})">Tirar</button></p>`).join('');
    if(!coA) return feito + (L.length < 3 ? `<button type="button" class="mt38-bt" onclick="mt32CochiloAbre(1)">${L.length ? 'Cochilei de novo' : 'Cochilei'}</button>` : '');
    return feito + `<div class="mt38-co" id="mt38-co"><span class="mt36r-rot">Quanto tempo você cochilou?</span><div class="mt36r-opc">${[[20, '20 min'], [40, '40 min'], [75, '1 h ou mais']].map(([n, t]) => `<button type="button" class="${coA.m === n ? 'on' : ''}" aria-pressed="${coA.m === n}" onclick="mt32CochiloMin(${n})">${t}</button>`).join('')}</div>
      <label class="mt36r-rot" for="mt32-ch">A que horas acordou do cochilo?</label><div class="mt32-rl"><input type="time" id="mt32-ch" aria-label="Acordei do cochilo às" data-inicio="${hora(Math.floor(Date.now() / 300000) * 300000)}" value="${coA.h || ''}" onchange="mt32CochiloHora(this.value)"><button type="button" class="mt36r-mini" onclick="mt32CochiloHora('agora')">Agora</button></div>
      <div class="mt38-pe"><button type="button" class="btn btn-ghost" onclick="mt32CochiloAbre(0)">Cancelar</button><button type="button" class="btn btn-primary" ${coA.m && coA.h ? '' : 'disabled'} onclick="mt32Cochilo()">Salvar cochilo</button></div></div>`;
  }
  window.mt32EnergiaBloco = function(){
    const r = (state && state.recup) || {};
    if(r.enOff) return '<button type="button" class="mt36r-mini mt32-lig" onclick="mt32EnergiaLiga(1)">Mostrar a energia ao longo do dia</button>';
    const R0 = rot(), E = window.mt32Energia(), h = (r.rotina || {}), v = k => h[k] || (R0 ? MT36E.hhmm(k === 'a' ? R0.acorda : R0.dorme) : '');
    const horas = `<div class="mt311-horas"><label class="mt311-hora"><span>Costumo acordar</span><input type="time" id="mt32-a" value="${v('a')}"></label><label class="mt311-hora"><span>Costumo dormir</span><input type="time" id="mt32-d" value="${v('d')}"></label></div><button type="button" class="btn btn-ghost btn-block" onclick="mt32Rotina()">Salvar horários</button>`;
    if(!E) return `<div class="mt36r-dsec">Energia ao longo do dia</div><div class="mt32-en"><p>Diga seus horários e o app mostra como a sua energia tende a cair ao longo do dia.</p>${horas}</div>`;
    const st = E.corrigida ? r.en.v : 0;
    return `<div class="mt36r-dsec">Energia ao longo do dia</div><div class="mt32-en" id="mt32-en">
      <div class="mt32-enc"><b>${E.fase === 'noite' ? 'Hora de descansar' : E.faixa.rotulo}</b><span>${E.fase === 'noite' ? '' : 'cerca de ' + E.v + ' de 100 · '}${E.ap.pronto ? 'ajustada a você' : 'previsão, não medição'}</span></div>
      ${svg(E, 320, 110, true)}<div class="mt32-eixo"><span>${hora(E.W)}<small>acordou</small></span><span>${hora((E.W + E.B) / 2)}</span><span>${hora(E.B)}<small>dormir</small></span></div>
      <p>${frase(E)}</p>
      ${conta(E)}
      ${E.fase === 'noite' ? '' : `<span class="mt36r-rot">Como está sua energia agora?</span>${opcoes(st)}`}
      ${aprendeu(E)}${E.fase === 'noite' ? '' : cochilo(E)}
      <details class="mt32-como"><summary>Meus horários e como funciona</summary>${horas}<p><b>Energia não é a nota de recuperação.</b> A recuperação é uma nota do dia, com músculos, sono e disposição. A energia é de agora e cai até a hora de dormir.</p><p>A curva usa a hora em que você acorda e dorme${E.origem === 'costume' ? ' (pelo costume das suas últimas noites)' : ''}, o sono, o que você contou no check-in e os treinos de hoje e dos últimos dias. Na musculação, conta a duração e o esforço que você marcou; sem a duração, conta pelas séries. É uma tendência comum das pessoas, não um sensor: o app não mede a sua energia, e ela não entra na nota de recuperação.</p><p>Com 7 respostas suas, o app compara o que calculou com o que você sentiu e ajusta três coisas: o nível do seu dia, a velocidade da queda e quanto o treino pesa em você.</p>
      <button type="button" class="mt36r-mini" onclick="mt32EnergiaLiga(0)">Não mostrar a energia</button></details></div>`;
  };
  function refaz(){ try{ saveData(); }catch(e){} try{ if(typeof mtProntidaoHome === 'function') mtProntidaoHome(); }catch(e){} tela(); }
  function tela(){ const mi = document.getElementById('modal-inner'); if(mi && mi.dataset.tela === 'mt36-recuperacao'){ const y = mi.scrollTop; window.mt36RecDetalhe(); mi.scrollTop = y; } }
  window.mt32Sente = function(v){
    const r = rec(), E = window.mt32Energia(); if(!E) return; const k = MT36R.chaveDia(E.W), tira = E.corrigida && r.en.v === v, t = Date.now(), antes = E.ap.pronto;
    r.en = tira ? { t:0, v:0 } : { t, v };
    const A = Object.assign({}, r.ap || {}); A[k] = tira ? { t, v:0 } : Object.assign({ t, v }, E.registro(Math.min(t, E.B)));
    Object.keys(A).sort().slice(0, -45).forEach(x => delete A[x]); r.ap = A; refaz();
    if(!tira) try{ const n = window.mt32Energia().ap; toast(n.pronto && !antes ? 'Pronto: a partir de agora a conta está ajustada a você.' : n.pronto ? 'Anotado. Isso continua ajustando a conta.' : `Anotado: ${n.n} de 7 dias.`, 2800); }catch(e){}
  };
  const cocHoje = E => ((state.recup || {}).coc || []).filter(c => c && c.t > E.W && c.t <= Date.now());
  window.mt32CochiloAbre = function(l){ coA = l ? { m:0, h:'' } : null; tela(); if(l){ const e = document.getElementById('mt38-co'); if(e) e.scrollIntoView({ block:'nearest' }); } };
  window.mt32CochiloMin = function(n){ if(coA){ coA.m = n; tela(); } };
  window.mt32CochiloHora = function(h){ if(coA){ coA.h = h === 'agora' ? hora(Date.now()) : MT36E.minuto(h) == null ? '' : h; tela(); } };
  window.mt32CochiloTira = function(t){ rec().coc = (rec().coc || []).filter(c => c.t !== t); refaz(); };
  window.mt32Cochilo = function(){
    const E = window.mt32Energia(); if(!E || !coA || !coA.m) return; const x = MT36E.minuto(coA.h); if(x == null) return;
    const d = new Date(); d.setHours(Math.floor(x / 60), x % 60, 0, 0); let t = +d; if(t > Date.now()) t -= 86400000;
    if(t <= E.W){ try{ toast('Confira a hora: ela precisa ser depois de você acordar e antes de agora.', 3800); }catch(e){} return; }
    rec().coc = cocHoje(E).filter(c => Math.abs(c.t - t) > 600000).slice(-2).concat([{ t, m:coA.m }]).sort((a, b) => a.t - b.t); coA = null; try{ toast('Cochilo na conta da energia.', 2200); }catch(e){} refaz();
  };
  window.mt32Rotina = function(){
    const a = (document.getElementById('mt32-a') || {}).value, d = (document.getElementById('mt32-d') || {}).value, x = MT36E.minuto(a), y = MT36E.minuto(d);
    const vig = x == null || y == null ? 0 : ((y - x) % 1440 + 1440) % 1440;
    if(vig < 480 || vig > 1320){ try{ toast('Confira os horários: entre acordar e dormir precisa haver de 8 a 22 horas.', 4200); }catch(e){} return; }
    rec().rotina = { a, d }; try{ toast('Horários salvos.', 2200); }catch(e){} refaz();
  };
  window.mt32EnergiaLiga = function(l){ const r = rec(); if(l) delete r.enOff; else r.enOff = 1; refaz(); };
  if(!document.getElementById('mt32-en-css')){
    const s = document.createElement('style'); s.id = 'mt32-en-css'; s.textContent = `
.mt32-mini{display:flex;align-items:center;justify-content:space-between;gap:12px;width:100%;margin-top:12px;padding:10px 0 2px;border:0;border-top:1px solid var(--border);background:none;text-align:left;font:inherit;color:var(--text);cursor:pointer;min-height:48px}
.mt32-mini small{display:block;font-size:12px;color:var(--text-mute)}.mt32-mini b{font-size:15px;color:var(--text-strong)}.mt32-mini .mt32-cv{flex:0 1 150px;height:40px;min-width:0}
.mt32-en{border:1px solid var(--border);border-radius:16px;padding:12px;background:var(--surface)}.mt32-en p{margin:8px 0;font-size:13px;line-height:1.45;color:var(--text-dim)}
.mt32-enc{display:flex;align-items:baseline;justify-content:space-between;gap:10px;flex-wrap:wrap}.mt32-enc b{font-size:18px;color:var(--text-strong)}.mt32-enc span{font-size:12px;color:var(--text-dim)}
.mt32-cv{display:block;width:100%;height:auto;overflow:visible}.mt32-eixo{display:flex;justify-content:space-between;font-size:12px;color:var(--text-dim);font-variant-numeric:tabular-nums}.mt32-eixo small{display:block;color:var(--text-mute)}.mt32-eixo span:last-child{text-align:right}
.mt32-n{font-style:normal;font-size:22px;font-weight:800;font-variant-numeric:tabular-nums}.mt32-en .mt36r-opc{margin-bottom:12px}.mt32-rl{display:flex;gap:8px;margin:6px 0 10px}.mt32-rl input{flex:1 1 auto;min-width:0;min-height:46px;font-size:16px;margin:0}.mt32-rl button{flex:none;min-height:46px;margin:0;width:auto}
.mt32-en .mt36r-opc button{min-height:44px}.mt32-co{flex-wrap:wrap}.mt32-co input{flex:1 0 100%}.mt32-co button{flex:1 1 0}.mt32-cl{display:flex;align-items:center;gap:8px;flex-wrap:wrap}.mt32-rap{padding:6px 0 2px}.mt32-rap small{display:block;font-size:12.5px;color:var(--text-dim);margin-bottom:6px}.mt32-rl input{background:var(--bg)!important;color:var(--text-strong)!important;border:1px solid var(--border)!important;border-radius:12px!important;padding:0 14px!important;width:auto}.mt32-rl input::placeholder{color:var(--text-mute)}
.mt32-rl button{border:1px solid var(--border)!important;border-radius:12px!important;background:var(--surface-2,transparent)!important;color:var(--text-strong)!important;text-decoration:none!important;font-size:14px!important;font-weight:600;padding:0 14px!important}
.mt32-en .mt36r-opc,.mt32-rap .mt36r-opc{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.12fr) minmax(0,1fr);gap:6px}.mt32-en .mt36r-opc button,.mt32-rap .mt36r-opc button{padding:0 2px;font-size:13px;letter-spacing:-.01em;white-space:nowrap;min-height:44px}.mt32-lig{margin:14px 0;min-height:44px}
.mt32-rap b{display:block;font-size:14px;color:var(--text-strong);margin-bottom:8px}.mt32-rap small{margin:8px 0 0!important;display:flex!important;align-items:center;gap:8px}
.mt38-b{display:inline-flex;gap:4px;flex:none}.mt38-b u{width:8px;height:8px;border-radius:50%;border:1.5px solid var(--text-mute);text-decoration:none}.mt38-b u.on{background:var(--accent,#f3a22c);border-color:var(--accent,#f3a22c)}
.mt38-c{margin:10px 0 14px;border-top:1px solid var(--border)}.mt38-c div{display:flex;justify-content:space-between;gap:12px;padding:8px 0;border-bottom:1px solid var(--border);font-size:13.5px}.mt38-c dt{color:var(--text-dim)}.mt38-c dd{margin:0;color:var(--text-strong);font-weight:600;text-align:right;font-variant-numeric:tabular-nums}
.mt32-en p.mt38-a{display:flex;align-items:flex-start;gap:10px}.mt38-a .mt38-b{margin-top:5px}.mt38-a b{color:var(--text-strong)}.mt32-en .mt32-cl{justify-content:space-between;flex-wrap:nowrap}
.mt38-bt{display:block;width:100%;min-height:46px;margin:4px 0 12px;border:1px solid var(--border);border-radius:12px;background:none;color:var(--text-strong);font:inherit;font-size:14px;font-weight:600}
.mt38-co{border:1px solid var(--border);border-radius:14px;padding:12px;margin:4px 0 12px}.mt38-pe{display:grid;grid-template-columns:1fr 1.4fr;gap:8px}.mt38-pe .btn{margin:0;min-height:46px;width:100%}.mt38-pe .btn:disabled{opacity:.45}`;
    document.head.appendChild(s);
  }
})();
