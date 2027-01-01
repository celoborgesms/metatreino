// =====================================================================
// RC 36.60 — COLEÇÃO DE MEDALHAS E DESAFIOS ORGANIZADO. Teste: testes/ia/rc3660_colecao.py
//  • Medalhas de temporada e dos meses em 3D: medalhas/3/ (grande), 3/m/ (coleção) e 3/b/ (em grafite). Arte: fonte/arte/medalhas3d/. As 51 conquistas usam o selo redondo da parte rc3661-a.
//  • Conquistas: a grade mostra as cartas. Os selos redondos ficam no Início, em Próximas e na vitrine de Desafios.
//  • Desafios: desafio do mês, um bloco recolhido com missões, constância e metas, as medalhas e o que vem depois. Nada foi apagado: só mudou de lugar.
//  • Temporada e meses: todas as medalhas de temporada, com as que faltam em grafite.
// Critérios, ids, datas, XP e histórico não são tocados aqui.
// =====================================================================
(function(){
  if(typeof window === 'undefined' || typeof document === 'undefined') return;
  const $i = id => document.getElementById(id), C = () => window.MT_CARTAS || {}, esc = t => typeof mtEsc === 'function' ? mtEsc(t) : String(t == null ? '' : t).replace(/[&<>"]/g, '');
  const tem = id => Array.isArray(state.trophies) && state.trophies.includes(id), dt = id => +(state.trophyDates || {})[id] || 0;
  const img = (id, ok) => `<img class="md3" src="./medalhas/3/${ok ? 'm' : 'b'}/${id}.webp" alt="" width="176" height="176" loading="lazy" decoding="async" onerror="this.style.visibility='hidden'">`;
  const selo = (t, ok) => window.mtSelo(t, { ok:!!ok, pct:ok ? 0 : mtSeloPct(t.id), mudo:1 });   // RC 36.61: as 51 em selo redondo, com a arte da carta
  // ---------- grade: só as cartas (RC 36.61 teste 3: a troca Medalhas/Cartas saiu a pedido) ----------
  function conquistas(){
    const mi = $i('modal-inner'), f = mi && mi.querySelector('#cq-filtros'); if(!f) return; mi.classList.add('cq3660');
    const L = mi.querySelector('.cq-links'); if(L) L.innerHTML = '<button class="btn btn-ghost" onclick="closeModal();openMedals()">Medalhas de temporada e dos meses</button>';
  }
  // ---------- temporada e meses ----------
  const EV = [['anonovo', 'Ano Novo', 'janeiro'], ['carnaval', 'Carnaval', 'fevereiro ou março'], ['consistencia', 'Consistência', 'fevereiro e março'], ['equilibrio', 'Equilíbrio', 'abril'], ['evolucao', 'Evolução', 'maio'], ['arraia', 'Arraiá', 'junho'], ['inverno', 'Sem Desculpas', 'julho'], ['superacao', 'Superação', 'agosto'], ['independencia', 'Independência', 'setembro'], ['primavera', 'Primavera', 'outubro'], ['halloween', 'Noite das Bruxas', 'outubro'], ['retafinal', 'Reta Final', 'novembro'], ['natal', 'Natal', 'dezembro'], ['pascoa', 'Páscoa', '']];
  function ganhas(){ const o = {}; Object.entries(state.eventos || {}).forEach(([k, r]) => { if(!r || !r.concluidoEm) return; let e = null; try{ e = eventoPorKey(k); }catch(x){} const a = (e && e.arte) || r.arte, y = new Date((e && e.ini) || r.ini || r.concluidoEm).getFullYear(); if(a) (o[a] = o[a] || []).push({ k, y, at:+r.concluidoEm }); }); return o; }
  function temporada(){
    const mi = $i('modal-inner'); if(!mi || !mi.querySelector('.md') || $i('mt3660-temp')) return; mi.classList.add('md3660'); const h = mi.querySelector('h3'); if(h) h.textContent = 'Temporada e meses';
    const G = ganhas(), L = EV.filter(e => e[2] || G[e[0]]), n = L.filter(e => G[e[0]]).length, rol = mi.querySelector('.md [style*="overflow-y"]') || mi.querySelector('.md'); if(!rol) return;
    rol.insertAdjacentHTML('afterbegin', `<section id="mt3660-temp"><div class="mt-sec" style="margin-top:4px">Medalhas de temporada <span class="md3-n">${n} de ${L.length}</span></div><p class="md-p">Uma por desafio, só dentro do período dele. Quem conquista fica com ela para sempre.</p><div class="md3-g">${L.map(([a, nome, mes]) => { const g = (G[a] || []).sort((x, y) => y.y - x.y); return `<div class="md3-t${g.length ? ' on' : ''}">${img('ev-' + a, g.length)}<b>${nome}</b><small>${g.length ? g.map(x => x.y).join(', ') : mes}</small></div>`; }).join('')}</div><button type="button" class="btn btn-ghost btn-block" onclick="openHistoricoEventos()">Resultado dos desafios anteriores</button></section>`);
  }
  // ---------- aba Desafios ----------
  const tit = (r, t) => [...r.querySelectorAll(':scope > .chal-sec')].find(s => ((s.querySelector('.chal-h') || {}).textContent || '').trim() === t);
  function vitrine(){
    const T = TROPHIES.filter(t => C()[t.id]), G = T.filter(t => tem(t.id)).sort((a, b) => dt(b.id) - dt(a.id)), N = T.filter(t => !tem(t.id) && !t.secret).map(t => { let p = null; try{ p = trophyProgress(t.id); }catch(e){} return { t, p:p && p[1] ? Math.min(.99, p[0]/p[1]) : 0 }; }).sort((a, b) => b.p - a.p);
    const L = G.slice(0, N.length ? 5 : 8).map(t => [t, 1]); N.slice(0, 8 - L.length).forEach(x => L.push([x.t, 0]));
    return `<div class="md3-v">${L.map(([t, ok]) => `<button type="button" class="${ok ? 'on' : ''}" onclick="openTrophyDetail('${t.id}')" aria-label="${esc(t.name)}, ${ok ? 'conquistada' : 'ainda não conquistada'}">${selo(t, ok)}</button>`).join('')}</div><button type="button" class="btn btn-ghost btn-block" id="mt3660-todas" onclick="_cqFiltro='todas';openTrophies()">Ver todas as conquistas</button>`; }
  function organiza(){
    const r = $i('chal-root'); if(!r || $i('mt3660-mes')) return; const s1 = tit(r, 'Desafio atual'), s3 = tit(r, 'Conquistas'), s4 = tit(r, 'Histórico'); if(!s1 || !s3) return;
    // 1) missões, medalha, constância e metas num bloco só, recolhido
    const F = [...s1.children], i0 = F.findIndex(e => e.classList.contains('chal-sub') && /Miss/.test(e.textContent)), rec = F.filter((e, i) => e.matches('.chal-recomp,.ev-medal,.mt357e-const,.chal-linha') || (i0 >= 0 && (i === i0 || i === i0 + 1)));
    if(rec.length){ const M = [...s1.querySelectorAll('.ev-mission')], ok = M.filter(m => m.classList.contains('ok')).length, nv = s1.querySelector('.mt357e-const .mt357e-nivel'), d = document.createElement('details'); d.id = 'mt3660-mes'; d.className = 'chal-mais'; d.open = aberto;
      d.innerHTML = `<summary><span><b>Missões e metas do mês</b><small>${[M.length ? `${ok} de ${M.length} missões` : '', nv && !/curso/i.test(nv.textContent) ? 'constância ' + esc(nv.textContent.trim().toLowerCase()) : 'constância em curso'].filter(Boolean).join(' · ')}</small></span></summary>`;
      s1.insertBefore(d, rec[0]); rec.forEach(e => d.appendChild(e)); d.addEventListener('toggle', () => { aberto = d.open; }); }
    // 2) medalhas
    s1.querySelector('.chal-h').textContent = 'Este mês'; s3.querySelector('.chal-h').textContent = 'Suas conquistas'; const c = s3.querySelector('.chal-cq'), b = s3.querySelector('.chal-cq-bts'); if(b) b.remove(); const mini = s3.querySelector('.chal-cq-rec'); if(mini) mini.remove(); if(c) c.insertAdjacentHTML('beforeend', vitrine());
    // 3) histórico: avisos que ainda não foram vistos continuam à mostra; o resto vira uma linha
    if(s4){ const nov = [...s4.querySelectorAll('.chal-novo')], G = Object.keys(ganhas()).length, l = document.createElement('div'); l.className = 'card chal-lista'; nov.forEach(n => l.appendChild(n));
      l.insertAdjacentHTML('beforeend', `<button type="button" class="chal-linha" id="mt3660-lt" onclick="openMedals()"><span class="cl-tx"><b>Temporada e meses</b><small>${G ? G + (G === 1 ? ' medalha de temporada' : ' medalhas de temporada') + ' · histórico' : 'Natal, Ano Novo, Arraiá e as outras · histórico'}</small></span><span class="ii-seta">›</span></button>`); s3.appendChild(l); s4.remove(); }
  }
  let aberto = false;
  if(typeof mtGancho === 'function'){ const L = f => () => { try{ f(); }catch(e){ console.log('coleção:', e); } };
    mtGancho('openTrophies', { depois:L(conquistas) }); mtGancho('openMedals', { depois:L(temporada) });
    mtGancho('renderChallenges', { depois(){ const f = L(organiza); typeof mtLogo === 'function' ? mtLogo(f, 0) : f(); } }); }
  window.MT3660 = { organiza, vitrine };
  const st = document.createElement('style'); st.id = 'rc3660a'; st.textContent = `
html #home-avatar{width:44px!important;height:44px!important;min-width:44px;min-height:44px;flex:none}
#mt-novidades .nov-l:nth-of-type(n+4):not(:last-child){display:none}
.md3{display:block;width:100%;height:auto;aspect-ratio:1;object-fit:contain}
html .cq3660 .mt357e-filtros{display:none!important}html .cq3660 #cq-filtros{display:flex!important;flex-wrap:nowrap!important;overflow-x:auto;scrollbar-width:none;gap:7px}.cq3660 .cq-filtros::-webkit-scrollbar{display:none}html .cq3660 #cq-filtros .filter-chip{flex:none;padding-left:12px;padding-right:12px}.cq3660 .mt357e-prox-l:nth-of-type(n+3){display:none}.cq3660 .cq-links{display:block}.cq3660 .cq-links .btn{width:100%}
.chal-mais{margin:12px 0 0;border:1px solid var(--border);border-radius:20px;background:var(--surface);padding:0 12px}.chal-mais>summary{display:flex;align-items:center;justify-content:space-between;min-height:64px;padding:8px 4px;cursor:pointer;list-style:none}.chal-mais>summary::-webkit-details-marker{display:none}.chal-mais>summary b,.chal-mais>summary small{display:block}.chal-mais>summary b{font-size:15.5px;color:var(--text)}.chal-mais>summary small{font-size:13px;color:var(--text-dim);margin-top:2px}.chal-mais>summary::after{content:'';flex:none;width:9px;height:9px;margin:0 6px 4px 12px;border:solid var(--text-dim);border-width:0 2px 2px 0;transform:rotate(45deg)}.chal-mais[open]>summary::after{transform:rotate(225deg);margin-bottom:-4px}.chal-mais[open]{padding-bottom:12px}.chal-mais>*:not(summary){margin-left:0;margin-right:0}
.md3-v{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px 8px;margin:14px 0}.md3-v button{border:0;background:none;padding:0;min-width:0}
.md3-g{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:14px 8px;margin:12px 0 16px}.md3-t{text-align:center;min-width:0}.md3-t .md3{width:min(100%,100px);margin:0 auto}.md3-t b,.md3-t small{display:block}.md3-t b{font-size:12.5px;margin-top:6px;color:var(--text-dim);font-weight:600}.md3-t.on b{color:var(--text);font-weight:700}.md3-t small{font-size:11.5px;color:var(--text-dim)}.md3-n{float:right;letter-spacing:0}
.md3660 .mt357e-hist .mt357e-const,html .x3660{display:none}.md3660 .md-p{text-align:left!important;font-weight:400!important}
@media(min-width:900px){.md3-v{grid-template-columns:repeat(8,minmax(0,1fr))}.md3-g{grid-template-columns:repeat(5,minmax(0,1fr))}}`;
  document.head.appendChild(st);
})();
