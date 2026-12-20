// =====================================================================
// RC 36 (parte B) — CENTRAL DE NOTIFICAÇÕES de verdade.
// Antes (35.9): a lista era recalculada a cada abertura, só com 4 fontes (proposta,
// remarcado, comunidade, conquistas). Treino perdido, pausa e frequência nunca
// entravam; não havia histórico nem lida/não lida; três camadas escreviam o selo.
// Agora:
//  • fatos reais (MT36.fatosDe): treino planejado não registrado, pausa, semana
//    completa ou abaixo do plano, conquista, comunidade, proposta do assistente;
//  • registro em state.notif (até 60 itens, 45 dias), sincronizado com a conta;
//  • mesma chave = mesmo fato: nunca repete; fato que deixou de valer vira lido;
//  • ÚNICO dono do selo do sino (mt36Sino). As camadas 35.3/35.4/35.9 só pedem
//    redesenho.
// O Meta Assistente NÃO mora aqui (parte C): o sino só avisa que há proposta.
// =====================================================================
(function(){
  if(typeof window === 'undefined' || typeof MT36 === 'undefined') return;
  const D = MT36.DIA;
  const $id = id => document.getElementById(id);
  const esc = s => (typeof mtEsc === 'function' ? mtEsc(String(s == null ? '' : s)) : String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' })[c]));
  const js = s => String(s == null ? '' : s).replace(/\\/g, '\\\\').replace(/'/g, "\\'");
  const ls = (k, v) => { try{ if(v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); }catch(e){ return null; } };

  function cfg(){
    try{
      const bruto = JSON.parse(ls('mt359_notif_cfg') || 'null');
      return typeof mt359NormalizarConfig === 'function' ? mt359NormalizarConfig(bruto, {}) :
        Object.assign({ treinos:true, conquistas:true, comunidade:true, assistente:true }, bruto || {});
    }catch(e){ return { treinos:true, conquistas:true, comunidade:true, assistente:true }; }
  }
  function registro(){
    try{ if(typeof state === 'undefined' || !state) return { v:1, itens:[] }; }catch(e){ return { v:1, itens:[] }; }
    if(!state.notif || !Array.isArray(state.notif.itens)) state.notif = { v:1, itens:[] };
    return state.notif;
  }
  function contaPronta(){
    try{ return typeof state !== 'undefined' && state && state.user && state.user.profile && state.user.profile.quiz_done &&
      (state.modules && (state.modules.lift || state.modules.run)); }catch(e){ return false; }
  }
  function nomeTreino(mk, w){
    if(mk === 'lift') return 'Treino ' + (w.k || '') + (w.parts && w.parts.length ? ' (' + w.parts.slice(0, 3).join(', ') + ')' : '');
    return String(w.name || 'Treino de corrida').split(' — ')[0];
  }
  function ferias(){ try{ return typeof vacationActive === 'function' && vacationActive(); }catch(e){ return false; } }

  // ---------- coleta dos fatos ----------
  function semanasDo(mk, mod, agora){
    const out = [];
    try{
      const ws = (mod.plan && mod.plan.workouts) || []; if(!ws.length) return out;
      const ini = MT36.inicioSemana(agora);
      const inicioPlano = (typeof planStartTs === 'function' ? planStartTs(mod) : 0) || mod.createdAt || 0;
      const conta = (a, b) => {
        const H = (mod.history || []).filter(h => h && +h.at >= a && +h.at < b && h.id !== 'ma');
        const ks = new Set(H.map(h => String(h.id)));
        const dias = new Set(H.map(h => MT36.dia0(h.at)));
        return Math.min(ws.length, Math.max(ws.filter(w => ks.has(String(w.k))).length, dias.size));
      };
      // semana atual completa
      const feitosAgora = conta(ini, ini + 7 * D);
      if(inicioPlano <= ini && feitosAgora >= ws.length) out.push({ mod:mk, ini, feitos:feitosAgora, planejados:ws.length });
      // semana passada (a partir de segunda), só se o plano já existia nela inteira
      const ant = ini - 7 * D;
      if(inicioPlano <= ant){
        out.push({ mod:mk, ini:ant, feitos:conta(ant, ini), planejados:ws.length, passada:true });
      }
    }catch(e){}
    return out;
  }
  function coletar(agora){
    const c = cfg();
    const dados = { agora, faltas:[], pausas:[], semanas:[], conquistas:[], propostas:[] };
    const L = state.modules || {};
    ['lift', 'run'].forEach(mk => {
      const mod = L[mk]; if(!mod || !mod.plan) return;
      let pausa = null;
      try{ if(typeof window.mt36Pausa === 'function') pausa = window.mt36Pausa(mk); }catch(e){}
      if(c.treinos && !ferias()){
        try{
          const ini = MT36.inicioSemana(agora);
          (typeof missedWorkoutsThisWeek === 'function' ? missedWorkoutsThisWeek(mod) : []).forEach(w => {
            dados.faltas.push({ mod:mk, k:w.k, nome:nomeTreino(mk, w), dia: ini + (w.dayIdx - 1) * D });
          });
        }catch(e){}
        if(pausa) dados.pausas.push({ mod:mk, info:pausa });
        // frequência só fora de pausa (a pausa já avisa) e com rotina de verdade
        if(!(pausa && pausa.emPausa)) semanasDo(mk, mod, agora).forEach(s => dados.semanas.push(s));
      }
    });
    if(c.conquistas){
      try{
        ((state.conqPend) || []).forEach(q => dados.conquistas.push({ k:q.k, nome:q.nome || q.desc || 'Conquista nova', em:q.at }));
        ((state.desafiosEncerrados) || []).filter(x => x && !x.visto).forEach(x =>
          dados.conquistas.push({ k:'mes:' + x.key, nome:'Desafio do mês encerrado: veja o resultado', em:x.encerradoEm }));
      }catch(e){}
    }
    if(c.comunidade){
      try{
        const total = (typeof MTC !== 'undefined' && +MTC._notifN) || 0;
        let visto = +ls('mt359_com_visto') || 0;
        if(total < visto){ visto = total; ls('mt359_com_visto', String(total)); }
        if(total - visto > 0) dados.comunidade = { novas: total - visto, total };
      }catch(e){}
    }
    if(c.assistente){
      try{
        if(typeof ccPropostas === 'function') ccPropostas().forEach(p => {
          if((typeof ccVisivel === 'function' ? ccVisivel(p) : 'proposta') !== 'proposta') return;
          dados.propostas.push({ id:p.id, titulo:'Proposta do Meta Assistente', texto:p.para || p.titulo || '' });
        });
      }catch(e){}
    }
    if(c.treinos) dados.remarcado = !!$id('rc32-remarcado');
    return dados;
  }
  function resolvidos(reg, agora){
    const out = [];
    const pend = new Set(((state.conqPend) || []).map(q => 'cq:' + q.k)
      .concat(((state.desafiosEncerrados) || []).filter(x => x && !x.visto).map(x => 'cq:mes:' + x.key)));
    (reg.itens || []).forEach(x => {
      if(x.lida) return;
      try{
        if(x.c.startsWith('falta:')){
          const mod = state.modules[x.m && x.m.mod];
          if(MT36.faltaResolvida(x, mod && mod.history)) out.push(x.c);
        } else if(x.c.startsWith('cq:')){ if(!pend.has(x.c)) out.push(x.c); }
        else if(x.c.startsWith('prop:')){
          const id = x.c.slice(5);
          const p = typeof ccPropostas === 'function' ? ccPropostas().find(q => q.id === id) : null;
          if(!p || (typeof ccVisivel === 'function' && ccVisivel(p) !== 'proposta')) out.push(x.c);
        } else if(x.c.startsWith('pausa:')){
          const info = typeof window.mt36Pausa === 'function' ? window.mt36Pausa(x.m && x.m.mod) : null;
          if(!info || !info.emPausa) out.push(x.c);
        } else if(x.c.startsWith('com:')){
          const total = (typeof MTC !== 'undefined' && +MTC._notifN) || 0;
          if((+ls('mt359_com_visto') || 0) >= +x.c.slice(4) && total) out.push(x.c);
        } else if(x.c.startsWith('remarcado:')){ if(+x.c.slice(10) < MT36.dia0(agora)) out.push(x.c); }
      }catch(e){}
    });
    return out;
  }

  // ---------- atualização (com trava contra reentrada e gravação só quando muda) ----------
  let dentro = false, timer = null;
  function atualizar(){
    if(dentro || !contaPronta()) { window.mt36Sino(); return; }
    dentro = true;
    try{
      const agora = Date.now();
      const reg = registro();
      const antes = JSON.stringify(reg.itens);
      const r = MT36.mesclar(reg, MT36.fatosDe(coletar(agora)), agora, resolvidos(reg, agora));
      if(JSON.stringify(r.reg.itens) !== antes){
        state.notif = r.reg;
        try{ if(typeof saveData === 'function') saveData(); }catch(e){}
      }
    }catch(e){ console.log('notificações RC36:', e); }
    finally{ dentro = false; }
    window.mt36Sino();
  }
  function agendar(ms){ clearTimeout(timer); timer = setTimeout(atualizar, ms == null ? 400 : ms); }
  window.mt36NotifAtualizar = atualizar;

  // ---------- selo: dono único ----------
  window.mt36Sino = function(){
    const sino = $id('mt353-sino'); if(!sino) return;
    sino.onclick = function(){ window.mt36Central(); };
    const n = MT36.naoLidas(registro());
    const badge = sino.querySelector('i');
    if(badge){
      const txt = n > 9 ? '9+' : String(n);
      if(badge.textContent !== txt) badge.textContent = txt;
      if(badge.hidden !== !n) badge.hidden = !n;
    }
    const aria = n ? 'Notificações: ' + n + (n === 1 ? ' não lida' : ' não lidas') : 'Notificações';
    if(sino.getAttribute('aria-label') !== aria) sino.setAttribute('aria-label', aria);
  };

  // ---------- tela ----------
  function quando(t){
    const hoje = MT36.dia0(), d = MT36.dia0(t);
    if(d === hoje) return 'hoje';
    if(d === hoje - D) return 'ontem';
    const x = new Date(t);
    return ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'][x.getDay()] + ', ' +
      String(x.getDate()).padStart(2, '0') + '/' + String(x.getMonth() + 1).padStart(2, '0');
  }
  const ICO = {
    treino:'<path d="M6 7v10M18 7v10M3 9v6M21 9v6M6 12h12"/>',
    conquista:'<path d="M8 4h8v5a4 4 0 0 1-8 0V4zM12 13v4M8 20h8M16 6h3a2 2 0 0 1-2 4M8 6H5a2 2 0 0 0 2 4"/>',
    comunidade:'<circle cx="9" cy="8" r="3"/><path d="M3 19a6 6 0 0 1 12 0M16 11a3 3 0 1 0-1-5.8M21 19a6 6 0 0 0-4-5.6"/>',
    assistente:'<path d="M12 3l1.8 4.6L18 9l-4.2 1.4L12 15l-1.8-4.6L6 9l4.2-1.4z"/><path d="M18 15l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8z"/>'
  };
  function itemHtml(x){
    const ico = ICO[x.tp] || ICO.treino;
    return `<div class="mt36-n${x.lida ? '' : ' nova'}">
      <span class="mt36-n-ico" aria-hidden="true"><svg viewBox="0 0 24 24">${ico}</svg></span>
      <div class="mt36-n-txt"><div class="mt36-n-cab"><b>${esc(x.ti)}</b><small>${esc(quando(x.em))}</small></div>
        <p>${esc(x.tx)}</p>
        ${x.d ? `<button type="button" class="mt36-n-acao" onclick="mt36Abrir('${js(x.c)}')">${esc(x.rot || 'Abrir')} ›</button>` : ''}
      </div>${x.lida ? '' : '<i class="mt36-n-ponto" aria-label="não lida"></i>'}</div>`;
  }
  window.mt36Central = function(){
    atualizar();
    const mi = $id('modal-inner'), mb = $id('modal-back');
    if(!mi || !mb) return;
    const g = MT36.agrupar(registro(), Date.now());
    const bloco = (t, l) => l.length ? `<div class="mt36-n-grupo">${t}</div>` + l.map(itemHtml).join('') : '';
    const total = g.naoLidas.length + g.hoje.length + g.semana.length + g.antes.length;
    mi.innerHTML = `<div class="mt36-central">
      <div class="mt36-central-cab"><h3>Notificações</h3>
        ${g.naoLidas.length ? '<button type="button" class="mt36-link" onclick="mt36MarcarTodas()">Marcar todas como lidas</button>' : ''}</div>
      ${total ? bloco('Não lidas', g.naoLidas) + bloco('Hoje', g.hoje) + bloco('Últimos 7 dias', g.semana) + bloco('Anteriores', g.antes)
        : `<div class="mt36-vazio"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M18 9a6 6 0 1 0-12 0c0 6-2.5 7-2.5 7h17S18 15 18 9"/><path d="M10 20a2.2 2.2 0 0 0 4 0"/></svg>
          <b>Nenhuma notificação ainda</b>
          <p>O sino avisa quando um treino planejado não é registrado, quando você fica alguns dias sem treinar, quando a semana fecha, quando ganha uma conquista, quando alguém interage com você na comunidade e quando o Meta Assistente tem uma proposta.</p></div>`}
      <p class="mt36-nota">O histórico guarda os últimos 45 dias.</p>
      <button type="button" class="btn btn-ghost btn-block" onclick="mt359ConfigNotificacoes()">Configurar notificações</button>
      <button type="button" class="btn btn-ghost btn-block" style="margin-top:8px" onclick="closeModal()">Fechar</button></div>`;
    mi.dataset.tela = 'mt36-central';
    mb.classList.add('on');
  };
  window.mt36MarcarTodas = function(){
    state.notif = MT36.marcarLida(registro(), null);
    try{ ls('mt359_com_visto', String((typeof MTC !== 'undefined' && +MTC._notifN) || 0)); }catch(e){}
    try{ if(typeof saveData === 'function') saveData(); }catch(e){}
    window.mt36Sino(); window.mt36Central();
  };
  window.mt36Abrir = function(chave){
    const x = (registro().itens || []).find(i => i.c === chave);
    state.notif = MT36.marcarLida(registro(), chave);
    if(x && x.c.startsWith('com:')) ls('mt359_com_visto', x.c.slice(4));
    try{ if(typeof saveData === 'function') saveData(); }catch(e){}
    window.mt36Sino();
    const d = x && x.d;
    if(d === 'proposta' || (d === 'assistente' && x.c.startsWith('prop:'))){ try{ closeModal(); }catch(e){} return setTimeout(() => window.openAssistant && window.openAssistant(), 60); }
    if(typeof window.mt359AbrirDestino === 'function') window.mt359AbrirDestino(d || 'home');
  };
  // nomes antigos: quem ainda chama a central da 35.3/35.9 cai aqui
  window.mt353Avisos = window.mt36Central;
  window.mt359Central = window.mt36Central;

  // ---------- quando recalcular ----------
  if(typeof mtGancho === 'function'){
    ['renderHome', 'renderSessions', 'renderProfile', 'renderChallenges'].forEach(fn => {
      try{ mtGancho(fn, { depois(){ agendar(); } }); }catch(e){}
    });
  }
  document.addEventListener('visibilitychange', () => { if(document.visibilityState === 'visible') agendar(800); });
  setInterval(() => { if(document.visibilityState === 'visible') agendar(0); }, 5 * 60000);
  if(window.__mtOk) agendar(1200);

  // ---------- visual ----------
  if(!$id('mt36-notif-css')){
    const s = document.createElement('style'); s.id = 'mt36-notif-css';
    s.textContent = `
.mt36-central h3{margin:0;font-size:18px;color:var(--text-strong)}
.mt36-central-cab{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:6px}
.mt36-link{background:none;border:0;color:var(--primary);font:inherit;font-size:13px;font-weight:600;padding:6px 0;cursor:pointer}
.mt36-n-grupo{font-size:11.5px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:var(--text-mute);margin:14px 0 6px}
.mt36-n{position:relative;display:flex;gap:12px;padding:12px;border-radius:14px;border:1px solid var(--border);background:var(--surface);margin-bottom:8px}
.mt36-n.nova{border-color:color-mix(in srgb,var(--primary) 45%,var(--border));background:color-mix(in srgb,var(--primary) 7%,var(--surface))}
.mt36-n-ico{flex:0 0 32px;width:32px;height:32px;border-radius:10px;display:flex;align-items:center;justify-content:center;background:var(--surface-2);color:var(--text-dim)}
.mt36-n-ico svg,.mt36-vazio svg{width:18px;height:18px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
.mt36-n-txt{flex:1;min-width:0}
.mt36-n-cab{display:flex;justify-content:space-between;gap:8px;align-items:baseline}
.mt36-n-cab b{font-size:14px;color:var(--text-strong);min-width:0}
.mt36-n-cab small{flex:0 0 auto;font-size:11.5px;color:var(--text-mute)}
.mt36-n p{margin:3px 0 0;font-size:13px;line-height:1.45;color:var(--text-dim)}
.mt36-n-acao{margin-top:6px;background:none;border:0;padding:4px 0;color:var(--primary);font:inherit;font-size:13px;font-weight:600;cursor:pointer}
.mt36-n-ponto{position:absolute;top:14px;right:12px;width:8px;height:8px;border-radius:50%;background:var(--primary)}
.mt36-n.nova .mt36-n-cab{padding-right:14px}
.mt36-vazio{text-align:center;padding:22px 8px 8px;color:var(--text-dim)}
.mt36-vazio svg{width:34px;height:34px;color:var(--text-mute)}
.mt36-vazio b{display:block;margin:8px 0 4px;color:var(--text-strong);font-size:15px}
.mt36-vazio p{margin:0;font-size:13px;line-height:1.5}
.mt36-nota{font-size:12px;color:var(--text-mute);margin:12px 0 10px;text-align:center}
`;
    document.head.appendChild(s);
  }
})();
