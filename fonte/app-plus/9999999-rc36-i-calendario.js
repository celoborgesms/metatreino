// =====================================================================
// RC 36.3 (Etapa 5, parte I) — CALENDÁRIO do Progresso refeito.
// Antes: um ponto por modalidade nos dias treinados; a camada da Beta 55
// escondia a outra modalidade apagando o histórico dela durante o desenho;
// tocar num dia abria só a anotação. Agora (substitui renderCalendar inteiro;
// as camadas B18 e B55 saíram das fontes):
//  • realizado: ponto cheio na cor da modalidade (musculação, corrida, outras);
//    importado do relógio tem miolo claro; fora do plano é "extra";
//  • planejado: anel vazio, só nos dias que vêm (pelo plano atual) e nesta semana;
//    dia desta semana que passou sem registro: anel tracejado "não registrado".
//    Semanas passadas não ganham "planejado" porque o plano pode ter mudado;
//  • filtros: Todas, Musculação, Corrida, Outras atividades;
//  • tocar no dia mostra o detalhe embaixo: o que foi feito (registrado ou
//    importado), o que estava planejado e a anotação do dia.
// =====================================================================
const MT36C = (function(){
  const DIA = 86400000;
  function dia0(t){ const d = new Date(t); d.setHours(0, 0, 0, 0); return d.getTime(); }
  function diaIdx(t){ const d = new Date(t).getDay(); return d === 0 ? 7 : d; }
  function inicioSemana(t){ const d = dia0(t); return d - (diaIdx(d) - 1) * DIA; }
  function categoria(mk, h){ if(mk === 'lift') return 'lift'; const a = h.activity || 'corrida'; return a === 'corrida' ? 'run' : 'outras'; }
  // o = { ano, mes, agora, lift:{history, workouts, inicio}, run:{...}, skips:[{at,module,k}] , filtro }
  function mes(o){
    const agora = o.agora || Date.now(), hoje = dia0(agora), semIni = inicioSemana(agora);
    const dias = {};
    const pega = t => (dias[t] = dias[t] || { t, feitos:[], planejados:[] });
    ['lift', 'run'].forEach(mk => {
      const M = o[mk]; if(!M) return;
      (M.history || []).forEach((h, idx) => {
        if(!h || !h.at) return;
        const d = new Date(h.at); if(d.getFullYear() !== o.ano || d.getMonth() !== o.mes) return;
        const cat = categoria(mk, h);
        const ws = M.workouts || [];
        const doPlano = ws.some(w => String(w.k) === String(h.id)) && h.id !== 'ma' && !h.adicional;
        pega(dia0(h.at)).feitos.push({ mk, idx, cat, nome: h.name || h.title || '', min: +h.duration || 0, km: +h.distance || 0,
          imp: !!h.imp, extra: !doPlano, k: h.id, at: h.activity || '' });
      });
      const ws = M.workouts || [];
      const ini = M.inicio ? dia0(M.inicio) : 0;
      const ultimo = new Date(o.ano, o.mes + 1, 0).getDate();
      for(let n = 1; n <= ultimo; n++){
        const t = new Date(o.ano, o.mes, n).getTime();
        if(t < ini || t < semIni) continue;              // semanas passadas: sem "planejado" (o plano pode ter mudado)
        const w = ws.find(x => x.dayIdx === diaIdx(t)); if(!w) continue;
        const D = pega(t);
        const feito = D.feitos.some(f => f.mk === mk && !f.extra && String(f.k) === String(w.k)) ||
          (t < hoje && D.feitos.some(f => f.mk === mk));
        const pulado = (o.skips || []).some(s => s && dia0(s.at) === t && s.module === mk);
        D.planejados.push({ mk, cat: mk === 'lift' ? 'lift' : 'run', k: w.k, nome: w.name || ('Treino ' + w.k),
          estado: feito ? 'feito' : pulado ? 'pulado' : t > hoje ? 'previsto' : t === hoje ? 'hoje' : 'nao-registrado' });
      }
    });
    // RC 36.14: caminhada e ciclismo planejados (o.cardio = { caminhada:{sessoes, desde}, ciclismo:{...} })
    Object.entries(o.cardio || {}).forEach(([mod, P]) => {
      if(!P || !P.sessoes) return; const ultimo = new Date(o.ano, o.mes + 1, 0).getDate(), at = mod === 'ciclismo' ? 'bike' : 'caminhada';
      for(let n = 1; n <= ultimo; n++){
        const t = new Date(o.ano, o.mes, n).getTime(); if(t < semIni || t < dia0(P.desde || 0)) continue;
        const s = P.sessoes.find(x => x.dia === diaIdx(t)); if(!s) continue;
        const D = pega(t), feito = D.feitos.some(f => f.at === at);
        D.planejados.push({ mk:'run', cat:'outras', nome: (mod === 'ciclismo' ? 'Ciclismo' : 'Caminhada') + ' ' + s.min + ' min', estado: feito ? 'feito' : t > hoje ? 'previsto' : t === hoje ? 'hoje' : 'nao-registrado' });
      }
    });
    const f = o.filtro || 'todas';
    Object.values(dias).forEach(D => {
      D.feitos = D.feitos.filter(x => f === 'todas' || x.cat === f);
      D.planejados = D.planejados.filter(x => f === 'todas' || x.cat === f);
    });
    return dias;
  }
  return { mes, dia0, diaIdx, inicioSemana, categoria };
})();
if(typeof module !== 'undefined' && module.exports) module.exports = MT36C;
if(typeof window !== 'undefined') (function(){
  window.MT36C = MT36C;
  const $id = id => document.getElementById(id);
  const esc = s => (typeof mtEsc === 'function' ? mtEsc(String(s == null ? '' : s)) : String(s == null ? '' : s));
  const MESES = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];
  const DSEM = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
  const COR = { lift:'var(--lift)', run:'var(--run)', outras:'var(--text-mute)' };
  const NOME = { lift:'Musculação', run:'Corrida', outras:'Outras atividades' };
  let filtro = 'todas', sel = null;
  function dados(){
    const base = new Date(); base.setDate(1); base.setMonth(base.getMonth() + (typeof calOffset === 'number' ? calOffset : 0));
    const mod = mk => { const M = state.modules && state.modules[mk]; if(!M) return null;
      return { history: M.history || [], workouts: (M.plan && M.plan.workouts) || [], inicio: (typeof planStartTs === 'function' ? planStartTs(M) : 0) || M.createdAt || 0 }; };
    return { ano: base.getFullYear(), mes: base.getMonth(), dias: MT36C.mes({ ano: base.getFullYear(), mes: base.getMonth(), agora: Date.now(),
      lift: mod('lift'), run: mod('run'), skips: state.skips || [], cardio: state.planosCardio || {}, filtro }) };
  }
  function marcas(D){
    let h = '';
    const cats = [...new Set(D.feitos.map(f => f.cat))];
    cats.forEach(c => { const imp = D.feitos.some(f => f.cat === c && f.imp); h += `<i class="c36-f${imp ? ' imp' : ''}" style="--c:${COR[c]}"></i>`; });
    D.planejados.filter(p => p.estado !== 'feito').forEach(p => { h += `<i class="c36-p ${p.estado}" style="--c:${COR[p.cat]}"></i>`; });
    return h;
  }
  window.renderCalendar = function(){
    try{
      if(!state || !state.user) return;
      const box = $id('calendar'); if(!box) return;
      const { ano, mes, dias } = dados();
      const t = $id('cal-title'); if(t) t.textContent = MESES[mes] + ' ' + ano;
      const hoje = MT36C.dia0(Date.now());
      const primeiro = new Date(ano, mes, 1), n = new Date(ano, mes + 1, 0).getDate(), col = (primeiro.getDay() + 6) % 7;
      const temRun = !!(state.modules && state.modules.run), temLift = !!(state.modules && state.modules.lift);
      const filtros = [['todas', 'Todas']].concat(temLift ? [['lift', 'Musculação']] : []).concat(temRun ? [['run', 'Corrida']] : []).concat([['outras', 'Outras']]);
      let html = `<div class="c36-filtros">${filtros.map(([k, r]) => `<button type="button" class="${filtro === k ? 'on' : ''}" onclick="mt36CalFiltro('${k}')">${r}</button>`).join('')}</div>`;
      html += '<div class="c36-grade">' + ['SEG', 'TER', 'QUA', 'QUI', 'SEX', 'SÁB', 'DOM'].map(d => `<div class="c36-wd">${d}</div>`).join('');
      for(let i = 0; i < col; i++) html += '<div class="c36-d vazio"></div>';
      let ativos = 0, minutos = 0;
      for(let d = 1; d <= n; d++){
        const ts = new Date(ano, mes, d).getTime(); const D = dias[ts] || { feitos:[], planejados:[] };
        if(D.feitos.length){ ativos++; minutos += D.feitos.reduce((s, f) => s + f.min, 0); }
        const cls = ['c36-d']; if(ts === hoje) cls.push('hoje'); if(ts > hoje) cls.push('futuro'); if(sel === ts) cls.push('sel'); if(D.feitos.length) cls.push('feito');
        // anotação escrita: ponto; destaque automático do dia (recorde, conquista…): ✦ (como na Beta 18)
        let auto = false;
        if(!(state.dayNotes || {})[ts] && D.feitos.length) try{ auto = typeof dayAutoNotes === 'function' && dayAutoNotes(ts).some(x => !x.oculta); }catch(e){}
        const nota = (state.dayNotes || {})[ts] ? '<em class="c36-nota" aria-hidden="true"></em>' : auto ? '<em class="c36-auto" aria-hidden="true">✦</em>' : '';
        const aria = `${d} de ${MESES[mes].toLowerCase()}: ${D.feitos.length ? D.feitos.length + (D.feitos.length === 1 ? ' atividade' : ' atividades') : 'sem atividade'}${D.planejados.length ? ', ' + D.planejados.map(p => ({ feito:'treino do plano feito', previsto:'treino previsto', hoje:'treino de hoje', 'nao-registrado':'treino não registrado', pulado:'treino pulado' })[p.estado]).join(', ') : ''}`;
        html += `<button type="button" class="${cls.join(' ')}" aria-label="${esc(aria)}" onclick="mt36CalDia(${ts})"><span>${d}</span><span class="c36-m">${marcas(D)}</span>${nota}</button>`;
      }
      html += '</div>';
      html += `<div class="c36-resumo">${ativos ? `${ativos} ${ativos === 1 ? 'dia' : 'dias'} com atividade · ${minutos >= 1 ? MTFmt.dur(minutos) : 'sem tempo registrado'}` : 'Nenhuma atividade neste mês' + (filtro !== 'todas' ? ' com este filtro' : '')}</div>`;
      html += `<div class="c36-leg"><span><i class="c36-f" style="--c:var(--lift)"></i>Musculação</span>${temRun ? '<span><i class="c36-f" style="--c:var(--run)"></i>Corrida</span>' : ''}<span><i class="c36-f" style="--c:var(--text-mute)"></i>Outras</span><span><i class="c36-f imp" style="--c:var(--text-dim)"></i>Importada</span><span><i class="c36-p previsto" style="--c:var(--text-dim)"></i>Planejado</span><span><i class="c36-p nao-registrado" style="--c:var(--text-dim)"></i>Não registrado</span></div>`;
      html += `<div id="c36-detalhe">${sel && new Date(sel).getMonth() === mes ? detalhe(sel, dias[sel]) : '<p class="c36-dica">Toque em um dia para ver o que foi feito e o que estava planejado.</p>'}</div>`;
      box.innerHTML = html;
      cabecalho(box);
      const leg = box.nextElementSibling; if(leg && !leg.id && /Musculação/.test(leg.textContent)) leg.style.display = 'none';
    }catch(e){ console.log('calendário RC36:', e); }
  };
  // RC 36.6: setas do mês discretas, alinhadas e iguais (antes: botões de texto ‹ › com tamanhos diferentes)
  const SETA = d => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d < 0 ? 'M14.5 6l-6 6 6 6' : 'M9.5 6l6 6-6 6'}"/></svg>`;
  function cabecalho(box){
    const cab = box.previousElementSibling; if(!cab || cab.dataset.c36) return;
    const bts = [...cab.querySelectorAll('button')].filter(b => /calMove/.test(b.getAttribute('onclick') || ''));
    if(bts.length !== 2) return;
    cab.dataset.c36 = '1'; cab.classList.add('c36-cab'); cab.removeAttribute('style');
    bts.forEach(b => { const d = /-1/.test(b.getAttribute('onclick')) ? -1 : 1;
      b.className = 'c36-seta'; b.removeAttribute('style'); b.type = 'button';
      b.setAttribute('aria-label', d < 0 ? 'Mês anterior' : 'Próximo mês'); b.innerHTML = SETA(d); });
    const t = $id('cal-title'); if(t) t.classList.add('c36-titulo');
  }
  function detalhe(ts, D){
    D = D || { feitos:[], planejados:[] };
    const d = new Date(ts);
    const tit = DSEM[d.getDay()].replace(/^./, c => c.toUpperCase()) + ', ' + d.getDate() + ' de ' + MESES[d.getMonth()].toLowerCase();
    const est = { feito:'feito', previsto:'previsto', hoje:'hoje', 'nao-registrado':'não registrado', pulado:'pulado' };
    const feitos = D.feitos.map(f => `<button type="button" class="c36-it" onclick="mt36CalAbrir('${f.mk}',${f.idx})">
        <i class="c36-f${f.imp ? ' imp' : ''}" style="--c:${COR[f.cat]}"></i><span><b>${esc(f.nome || NOME[f.cat])}</b>
        <small>${[f.min >= 1 ? MTFmt.dur(f.min) : '', f.km ? MTFmt.km(f.km) : '', f.imp ? 'importada do relógio' : 'registrada', f.extra ? 'fora do plano' : 'do plano'].filter(Boolean).join(' · ')}</small></span><em>›</em></button>`).join('');
    const plan = D.planejados.map(p => `<div class="c36-it pl"><i class="c36-p ${p.estado}" style="--c:${COR[p.cat]}"></i><span><b>${esc(p.mk === 'lift' ? 'Treino ' + p.k : String(p.nome).split(' — ')[0])}</b><small>${NOME[p.cat]} · ${est[p.estado]}</small></span></div>`).join('');
    const nota = (state.dayNotes || {})[ts];
    return `<div class="c36-det"><b class="c36-det-t">${esc(tit)}</b>
      ${feitos ? '<div class="c36-sec">Feito</div>' + feitos : '<p class="c36-dica">Nenhuma atividade registrada neste dia.</p>'}
      ${plan ? '<div class="c36-sec">No plano</div>' + plan : ''}
      ${nota ? `<div class="c36-sec">Anotação</div><p class="c36-dica">${esc(nota)}</p>` : ''}
      <button type="button" class="c36-link" onclick="openDayDetail(${ts})">${nota ? 'Editar anotação' : 'Escrever anotação'}</button></div>`;
  }
  window.mt36CalFiltro = function(f){ filtro = f; window.renderCalendar(); };
  window.mt36CalDia = function(ts){ sel = sel === ts ? null : ts; window.renderCalendar(); if(sel) setTimeout(() => { const el = $id('c36-detalhe'); if(el) el.scrollIntoView({ block:'nearest', behavior:'smooth' }); }, 30); };
  window.mt36CalAbrir = function(mk, idx){
    try{ if(state.active !== mk && typeof switchModule === 'function') switchModule(mk); }catch(e){}
    setTimeout(() => { try{ openHistoryEntry(idx); }catch(e){ console.log('calendário (abrir):', e); } }, 60);
  };
  try{ renderCalendar = window.renderCalendar; }catch(e){}

  // ---------- Treinos: dia do mês junto do dia da semana (SEG 21) ----------
  function numerosDosDias(){
    try{
      const box = $id('sessions-chips'); if(!box) return;
      const ini = MT36C.inicioSemana(Date.now());
      const ws = ((state.modules[state.active] || {}).plan || {}).workouts || [];
      [...box.querySelectorAll('.dia-chip')].forEach((c, i) => {
        const w = ws[i]; const d = c.querySelector('.dc-dia'); if(!w || !d || d.querySelector('.dc-n')) return;
        const n = new Date(ini + (w.dayIdx - 1) * 86400000).getDate();
        d.insertAdjacentHTML('beforeend', ` <span class="dc-n">${n}</span>`);
      });
    }catch(e){}
  }
  if(typeof mtGancho === 'function') try{ mtGancho('renderSessions', { depois(){ numerosDosDias(); } }); }catch(e){}

  if(!$id('c36-css')){
    const s = document.createElement('style'); s.id = 'c36-css';
    s.textContent = `
.c36-cab{display:flex;align-items:center;justify-content:center;gap:6px;margin-bottom:12px}
.c36-cab .c36-titulo{flex:0 1 auto;min-width:9.5em;text-align:center;margin:0!important}
.c36-seta{flex:0 0 32px;width:32px;height:32px;display:inline-flex;align-items:center;justify-content:center;border-radius:50%;border:1px solid var(--border);background:transparent;color:var(--text-dim);cursor:pointer;padding:0}
.c36-seta svg{width:16px;height:16px;fill:none;stroke:currentColor;stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round}
.c36-seta:active{background:var(--surface-2)}
.c36-cab > :not(.c36-seta):not(.c36-titulo){margin-left:auto}
.c36-filtros{display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px}
.c36-filtros button{border:1px solid var(--border);background:transparent;color:var(--text-dim);border-radius:999px;padding:5px 12px;font:inherit;font-size:12px;cursor:pointer}
.c36-filtros button.on{border-color:var(--primary);color:var(--text-strong);font-weight:700;background:color-mix(in srgb,var(--primary) 12%,transparent)}
.c36-grade{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:4px}
.c36-wd{text-align:center;font-size:12px;font-weight:800;letter-spacing:.06em;color:var(--text-mute);padding:2px 0 4px}
.c36-d{position:relative;display:flex;flex-direction:column;align-items:center;justify-content:flex-start;gap:3px;min-width:0;height:46px;padding:5px 0 0;border:1px solid transparent;border-radius:12px;background:transparent;color:var(--text);font:inherit;font-size:13px;cursor:pointer}
.c36-d.vazio{cursor:default}
.c36-d.feito{background:var(--surface-2)}
.c36-d.futuro>span:first-child{color:var(--text-mute)}
.c36-d.hoje{border-color:var(--primary)}
.c36-d.hoje>span:first-child{font-weight:800;color:var(--text-strong)}
.c36-d.sel{background:color-mix(in srgb,var(--primary) 18%,var(--surface));border-color:var(--primary)}
.c36-m{display:flex;gap:3px;align-items:center;justify-content:center;min-height:8px;flex-wrap:wrap;max-width:100%}
.c36-f,.c36-p{display:inline-block;width:7px;height:7px;border-radius:50%;flex:0 0 auto}
.c36-f{background:var(--c)}
.c36-f.imp{box-shadow:inset 0 0 0 2px var(--c);background:color-mix(in srgb,var(--c) 30%,#fff)}
.c36-p{border:1.5px solid var(--c);background:transparent}
.c36-p.nao-registrado{border-style:dashed;opacity:.85}
.c36-p.pulado{opacity:.45}
.c36-p.hoje{border-width:2px}
.c36-nota{position:absolute;top:4px;right:5px;width:4px;height:4px;border-radius:50%;background:var(--primary)}
.c36-auto{position:absolute;top:1px;right:4px;font-size:12px;font-style:normal;color:var(--primary)}
.c36-resumo{font-size:12px;color:var(--text-dim);margin-top:10px}
.c36-leg{display:flex;flex-wrap:wrap;gap:6px 12px;margin-top:8px;font-size:12px;color:var(--text-mute)}
.c36-leg span{display:inline-flex;align-items:center;gap:5px}
.c36-det{margin-top:12px;padding-top:10px;border-top:1px solid var(--border)}
.c36-det-t{display:block;font-size:14px;color:var(--text-strong);margin-bottom:4px}
.c36-sec{font-size:12px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:var(--text-mute);margin:10px 0 4px}
.c36-it{display:flex;align-items:center;gap:10px;width:100%;padding:8px 0;border:0;border-bottom:1px solid color-mix(in srgb,var(--border) 60%,transparent);background:transparent;color:var(--text);font:inherit;text-align:left;cursor:pointer}
.c36-it.pl{cursor:default}
.c36-it span{flex:1;min-width:0}.c36-it b{display:block;font-size:13px;color:var(--text-strong);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.c36-it small{display:block;font-size:12px;color:var(--text-dim)}
.c36-it em{font-style:normal;color:var(--text-mute)}
.c36-dica{font-size:12px;color:var(--text-dim);margin:6px 0 0;line-height:1.45}
.c36-link{background:none;border:0;padding:8px 0 0;color:var(--primary);font:inherit;font-size:13px;font-weight:600;cursor:pointer}
#sessions-chips .dc-n{font-weight:600;letter-spacing:0;opacity:.85}
`;
    document.head.appendChild(s);
  }
})();
