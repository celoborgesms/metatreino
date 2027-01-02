// =====================================================================
// 2027.6 — HISTÓRICO ÚNICO E DATA CERTA DO TREINO (02/01/2027)
//  • Histórico mostra musculação, corrida, caminhada e bike juntos, por dia, com filtro. Não depende mais da modalidade aberta em Treinos.
//    Só muda a lista: cada registro abre o mesmo detalhe de antes, e nada é regravado.
//  • Treino do plano feito em outro dia: a aba Treinos diz quando foi feito, em vez de só marcar ✓ no dia previsto.
//  • Registrar corrida: avisa que vai para a data de hoje e de que dia do plano é o treino.
// =====================================================================
const MT_HIST = (function(){
  const tipo = (mk, x) => mk === 'lift' || (x && x.activity === 'forca') ? 'lift' : x.activity === 'caminhada' ? 'walk' : x.activity === 'bike' || x.activity === 'ciclismo' ? 'bike' : 'run';
  function junta(mods){ const L = []; ['lift', 'run'].forEach(mk => (((mods || {})[mk] || {}).history || []).forEach((x, i) => { if(x && +x.at) L.push({ mk, i, x, t:tipo(mk, x) }); })); return L.sort((a, b) => b.x.at - a.x.at); }
  const filtra = (L, f) => f === 'lift' ? L.filter(e => e.t === 'lift') : f === 'run' ? L.filter(e => e.t !== 'lift') : L;
  const km = v => (Math.round((+v || 0) * 100) / 100).toLocaleString('pt-BR', { maximumFractionDigits:2 });
  return { tipo, junta, filtra, km };
})();
if(typeof module !== 'undefined' && module.exports) module.exports = MT_HIST;

(function(){
  if(typeof window === 'undefined' || typeof document === 'undefined' || typeof mtGancho !== 'function') return;
  const $i = id => document.getElementById(id), esc = t => mtEsc(String(t == null ? '' : t)), d0 = t => new Date(t).setHours(0, 0, 0, 0), POR = 12;
  const D = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'], DL = ['', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado', 'domingo'];
  const liso = s => String(s || '').replace(/[\p{Extended_Pictographic}\uFE0F\u200D]/gu, '').replace(/\s{2,}/g, ' ').trim();
  if(typeof window.mtFmtKm === 'function') window.mtFmtKm = MT_HIST.km;   // a distância aparece igual em todo lugar (antes, 6,37 virava 6,4 em algumas telas)
  const nomeL = () => ({ calistenia:'Calistenia', hibrido:'Musculação' })[typeof modalidadeAtual === 'function' ? modalidadeAtual() : ''] || 'Musculação';
  const TIPO = { run:'Corrida', walk:'Caminhada', bike:'Bike' };
  let filtro = 'tudo', pag = 0, antes = null;

  function rotulo(t){ const n = Math.round((d0(Date.now()) - d0(t)) / 864e5), q = new Date(t), dm = q.toLocaleDateString('pt-BR', Object.assign({ day:'2-digit', month:'2-digit' }, q.getFullYear() !== new Date().getFullYear() && n > 60 ? { year:'numeric' } : {})); return n === 0 ? 'Hoje' : n === 1 ? 'Ontem, ' + dm : D[q.getDay()].replace(/^./, c => c.toUpperCase()) + ', ' + dm; }
  function cartao(e){
    const x = e.x, km = +x.distance > 0, min = +x.duration || 0, n = (x.exercisesDone || []).length, P = [min ? fmtDur(min, e.t === 'lift') : '', km ? MT_HIST.km(x.distance) + ' km' : '', e.t !== 'lift' && x.pace ? liso(x.pace).replace(/(\d)\.(\d)/, '$1,$2') : '', e.t === 'lift' && n ? n + (n === 1 ? ' exercício' : ' exercícios') : '', +x.rpe ? 'esforço ' + x.rpe + '/10' : '', x.parcial ? 'parcial' : ''].filter(Boolean);
    const nome = liso(x.name).replace(/\s*[—-]\s*[\d.,]+ ?(?:km|min|h).*$/i, '') || TIPO[e.t] || nomeL(), tp = e.t === 'lift' ? (x.cali ? 'Calistenia' : nomeL()) : TIPO[e.t];
    const ruim = e.mk === 'run' && typeof mtAtvInvalida === 'function' && mtAtvInvalida(x);
    return `<button type="button" class="hu-l ${e.t}" onclick="mtHistAbre('${e.mk}',${+x.at},${e.i})"><i class="si-m ${e.t} feito">${_siIco(e.t, !!x.cali)}</i><span>${nome === tp && !x.imp ? '' : `<small>${nome === tp ? '' : esc(tp)}${x.imp ? (nome === tp ? 'Do relógio' : ' · do relógio') : ''}</small>`}<b>${esc(nome)}</b><span>${esc(P.join(' · '))}</span>${ruim ? '<em>Confira: ritmo impossível, não conta para recordes</em>' : ''}</span><u aria-hidden="true">›</u></button>`;
  }
  function lista(){
    const box = $i('history-list'); if(!box || !state.modules) return; const T = MT_HIST.junta(state.modules), temL = T.some(e => e.t === 'lift'), temR = T.some(e => e.t !== 'lift'), dois = temL && temR; if(!dois) filtro = 'tudo';
    const L = MT_HIST.filtra(T, filtro), np = Math.max(1, Math.ceil(L.length / POR)); pag = Math.max(0, Math.min(pag, np - 1)); const V = L.slice(pag * POR, pag * POR + POR);
    let f = $i('hu-filtro'); if(dois){ if(!f){ f = document.createElement('div'); f.id = 'hu-filtro'; f.setAttribute('role', 'group'); f.setAttribute('aria-label', 'Mostrar'); } f.innerHTML = [['tudo', 'Tudo'], ['lift', nomeL()], ['run', 'Corrida e cardio']].map(([k, n]) => `<button type="button" aria-pressed="${filtro === k}" onclick="mtHistFiltro('${k}')">${esc(n)}</button>`).join(''); const g = document.querySelector('#scr-history .stat-grid'); if(g && g.previousElementSibling !== f) g.before(f); } else if(f) f.remove();
    const poe = (id, v) => { const e = $i(id); if(e && e.textContent !== v) e.textContent = v; }, h = L.reduce((s, e) => s + (+e.x.duration || 0), 0) / 60;
    poe('h-count', String(L.length)); poe('h-lbl1', L.length === 1 ? 'Treino' : 'Treinos');
    if(filtro === 'run'){ poe('h-total', L.reduce((s, e) => s + (+e.x.distance || 0), 0).toLocaleString('pt-BR', { maximumFractionDigits:1 }) + ' km'); poe('h-lbl3', 'Percorridos'); } else { poe('h-total', (h < 10 ? h.toLocaleString('pt-BR', { maximumFractionDigits:1 }) : Math.round(h)) + 'h'); poe('h-lbl3', 'Treinando'); }
    const ico = (id, k) => { const e = $i(id); if(e && e.dataset.hu !== k){ e.dataset.hu = k; e.innerHTML = _icoHtml(k); } }; ico('h-icon', filtro === 'run' ? 'run' : 'dumbbell'); ico('h-icon3', 'clock');
    const v0 = $i('history-empty'); if(v0) v0.style.display = L.length ? 'none' : '';
    const evo = $i('hist-evo'); if(evo) evo.classList.toggle('hu-fora', filtro === 'tudo' && dois);
    let ig = $i('integ-hist'); const quer = !!state.modules.run && filtro !== 'lift'; if(!quer){ if(ig) ig.remove(); } else if(!ig) box.insertAdjacentHTML('beforebegin', `<button type="button" class="card integ-hist" id="integ-hist" onclick="openIntegracoes()"><span class="ii-ico">⌚</span><span class="ii-tx"><b>Importar do relógio ou de outro app</b><small>Arquivos GPX, TCX e FIT</small></span><span class="ii-seta">›</span></button>`);
    const r0 = $i('g32-rep'), nr = quer ? MT32G.repetidas(state.modules.run.history || []).length : 0; if(r0) r0.remove(); if(nr) box.insertAdjacentHTML('beforebegin', `<button type="button" id="g32-rep" class="card g32-rep" onclick="mt32Repetida()"><span><b>${nr === 1 ? 'Uma atividade parece repetida' : nr + ' atividades parecem repetidas'}</b><small>Contam em dobro na distância e no tempo.</small></span><b>Revisar</b></button>`);
    let dia = 0, out = ''; V.forEach(e => { const d = d0(e.x.at); if(d !== dia){ out += `${dia ? '</div>' : ''}<h3 class="hu-d">${rotulo(d)}</h3><div class="hu-g">`; dia = d; } out += cartao(e); }); if(V.length) out += '</div>';
    if(np > 1) out += `<nav class="hist-pag" aria-label="Páginas do histórico"><div class="hp-linha"><button type="button" class="hp-seta" ${pag ? '' : 'disabled'} aria-label="Mais recentes" onclick="mtHistPag(${pag - 1})">‹</button>${histPaginasCompactas(pag + 1, np).map(n => n === '…' ? '<span class="hp-ret" aria-hidden="true">…</span>' : `<button type="button" class="hp-n ${n === pag + 1 ? 'on' : ''}" ${n === pag + 1 ? 'aria-current="page"' : ''} aria-label="Página ${n}" onclick="mtHistPag(${n - 1})">${n}</button>`).join('')}<button type="button" class="hp-seta" ${pag < np - 1 ? '' : 'disabled'} aria-label="Mais antigos" onclick="mtHistPag(${pag + 1})">›</button></div></nav>`;
    box.innerHTML = out;
  }
  const L = () => { try{ lista(); }catch(e){ console.log('histórico único:', e); } };
  // o gráfico (computador) e o PDF seguem a modalidade filtrada; ao sair, volta a que estava aberta em Treinos
  function usa(mk){ if(!state.modules[mk] || state.active === mk) return false; if(antes == null) antes = state.active; state.active = mk; return true; }
  window.mtHistFiltro = k => { filtro = k; pag = 0; if(k === 'tudo' || !usa(k)) L(); else renderHistory(); };
  window.mtHistPag = p => { pag = p; L(); const e = $i('hu-filtro') || $i('history-list'); if(e) scrollTo({ top:Math.max(0, e.getBoundingClientRect().top + scrollY - 12) }); };
  window.mtHistAbre = (mk, at, i) => { const H = state.modules[mk].history || []; if(!H[i] || +H[i].at !== at) i = H.findIndex(x => x && +x.at === at); if(i < 0) return L(); usa(mk); openHistoryEntry(i); };
  mtGancho('renderHistory', { depois:L });
  mtGancho('goTab', { antes(t){ if(t !== 'history'){ if(antes != null && state.modules[antes]) state.active = antes; antes = null; filtro = 'tudo'; pag = 0; } }, depois(t){ if(t === 'history') setTimeout(L, 0); } });

  // ---------- Treinos: quando o treino foi feito ----------
  const dataPrevista = (mk, w) => typeof mtDataTreino === 'function' ? mtDataTreino(mk, w) : 0;
  function fora(mk, w){ try{ const e = entradaConcluidaSemana(w, mk); return e && e.at && dataPrevista(mk, w) && d0(e.at) !== d0(dataPrevista(mk, w)) ? e : null; }catch(x){ return null; } }
  const quando = t => { const n = Math.round((d0(Date.now()) - d0(t)) / 864e5); return n === 0 ? 'hoje' : n === 1 ? 'ontem' : D[new Date(t).getDay()]; };
  function dias(){ try{
    const mk = state.active, ws = ((state.modules[mk] || {}).plan || {}).workouts || [], C = [...document.querySelectorAll('#sessions-chips .dia-chip')]; if(C.length !== ws.length) return;
    C.forEach((c, i) => { const e = fora(mk, ws[i]); let q = c.querySelector('.dc-q'); c.classList.toggle('dc-fora', !!e); if(!e){ if(q) q.remove(); return; } const t = 'feito ' + quando(e.at).slice(0, 5).replace(/^(segun|terça|quart|quint|sexta|sábad|domin)$/, m => m.slice(0, 3)); if(!q){ q = document.createElement('span'); q.className = 'dc-q'; c.appendChild(q); } if(q.textContent !== t) q.textContent = t; const a = c.title.replace(/ \(feito[^)]*\)/, '') + ` (feito ${quando(e.at)})`; c.title = a; c.setAttribute('aria-label', a); });
    const on = C.findIndex(c => c.classList.contains('on')), w = on >= 0 ? ws[on] : currentSelectedWorkout(state.modules[mk]), e = w && fora(mk, w), hero = document.querySelector('#session-detail-slot .detail-hero'); let n = $i('hu-feito'); if(!e || !hero){ if(n) n.remove(); return; }
    if(!n){ n = document.createElement('div'); n.id = 'hu-feito'; } n.innerHTML = `<b>Feito ${quando(e.at)}, ${new Date(e.at).toLocaleDateString('pt-BR', { day:'2-digit', month:'2-digit' })}</b><small>Este treino estava previsto para ${DL[w.dayIdx]}. No histórico ele fica no dia em que você fez.</small>`; if(hero.lastElementChild !== n) hero.appendChild(n);
  }catch(x){ console.log('dia em que foi feito:', x); } }
  const d2 = () => { dias(); setTimeout(dias, 60); };
  mtGancho('renderSessions', { depois:d2 }); mtGancho('selectSession', { depois:d2 }); mtGancho('goTab', { depois(t){ if(t === 'sessions') d2(); } });

  // ---------- registrar corrida: em que data vai ficar ----------
  mtGancho('openRunLog', { depois(dia){ try{
    const m = $i('modal-inner'), h = m && m.querySelector('h3'); if(!h || !$i('rl-h') || $i('hu-data')) return; const n = +dia, hj = new Date().getDay() || 7, tx = `Vai ser salvo com a data de hoje, ${D[hj % 7]}, ${new Date().toLocaleDateString('pt-BR', { day:'2-digit', month:'2-digit' })}.` + (n >= 1 && n <= 7 && n !== hj ? ` É o treino que estava previsto para ${DL[n]}.` : '');
    const p = h.nextElementSibling && h.parentNode.querySelector('.field'); (p || h).insertAdjacentHTML(p ? 'beforebegin' : 'afterend', `<p id="hu-data">${esc(tx)}</p>`);
  }catch(e){ console.log('data do registro:', e); } } });

  const st = document.createElement('style'); st.id = 'rc3704a'; st.textContent = `
#hu-filtro{display:flex;gap:8px;margin:0 0 12px}#hu-filtro button{flex:1 1 auto;min-height:44px;padding:0 12px;border:1px solid var(--border-strong);border-radius:13px;background:none;color:var(--text);font:inherit;font-size:14px;font-weight:700;cursor:pointer}#hu-filtro button[aria-pressed=true]{background:var(--cheio,var(--primary));border-color:transparent;color:var(--on-primary,#17130a)}
.hu-d{margin:18px 2px 8px;font-size:14px;font-weight:800;color:var(--text-dim)}.hu-g{border:1px solid var(--border);border-radius:18px;background:var(--surface);overflow:hidden}
.hu-l{display:flex;align-items:center;gap:12px;width:100%;min-height:68px;padding:11px 14px;border:0;background:none;color:var(--text);font:inherit;text-align:left;cursor:pointer}.hu-l+.hu-l{border-top:1px solid var(--border)}.hu-l>span{flex:1;min-width:0}.hu-l>span>*{display:block}.hu-l small{font-size:12.5px;color:var(--text-dim)}.hu-l b{font-size:15.5px;line-height:1.25;color:var(--text-strong);overflow-wrap:anywhere}.hu-l span span{margin-top:2px;font-size:13.5px;font-variant-numeric:tabular-nums}.hu-l em{font-style:normal;font-size:12.5px;color:var(--danger)}.hu-l>u{text-decoration:none;font-size:20px;color:var(--text-dim)}.hu-l>.si-m{flex:none;width:38px;height:38px}.hu-l>.si-m svg{width:21px;height:21px}
#hist-evo.hu-fora{display:none!important}
#sessions-chips .dc-q{font-size:11.5px;font-weight:700;line-height:1.1;color:var(--primary-2)}#sessions-chips .dia-chip.on .dc-q{color:var(--on-primary,#fff)}
#hu-feito{margin:14px 0 0;padding:12px 0 0;border-top:1px solid var(--border-strong)}#hu-feito b,#hu-feito small{display:block}#hu-feito b{font-size:15.5px;color:var(--text-strong)}#hu-feito small{margin-top:2px;font-size:13px;line-height:1.45;color:var(--text-dim)}
#hu-data{margin:0 0 12px;font-size:13.5px;line-height:1.45;color:var(--text)}`; document.head.appendChild(st);
})();
