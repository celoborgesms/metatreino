// =====================================================================
// RC 36.61 — SELOS REDONDOS DAS 51 CONQUISTAS. Teste: testes/ia/rc3661_selos.py
//  • Um componente só, mtSelo, para todo lugar que mostrava medalha ou cartinha: o círculo que já existia no Início ("Próxima conquista").
//    Por dentro, a MESMA arte do card aberto (cartas/c/, recortada por fonte/arte/selos/selos.py).
//  • Conquistada: arte em cor e anel de metal da raridade (o anel faz parte da imagem). Ainda não: arte em cinza escuro (cartas/c/b/),
//    cadeado e o anel mostrando quanto falta. Secreta: só o cadeado, sem entregar a arte nem o nome.
//  • Temporada (14) e metas do mês (3) continuam com a medalha própria.
// Critérios, ids, datas, XP e histórico não são tocados aqui.
// =====================================================================
(function(){
  if(typeof window === 'undefined' || typeof document === 'undefined') return;
  const C = () => window.MT_CARTAS || {}, tem = id => { try{ return (state.trophies || []).includes(id); }catch(e){ return false; } }, esc = t => typeof mtEsc === 'function' ? mtEsc(t) : String(t == null ? '' : t);
  const CAD = '<svg class="sl-cad" viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="11" width="14" height="9" rx="2.5"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>', SOME = 'onerror="this.style.visibility=\'hidden\'"';
  // o = { ok: mostrar como conquistada (padrão: se a pessoa tem), pct: 0 a 100, mudo: sem nome para o leitor de tela (quem está em volta já diz) }
  window.mtSelo = function(t, o){
    o = o || {}; const c = t && C()[t.id]; if(!c) return ''; const ok = o.ok == null ? tem(t.id) : !!o.ok, seg = !ok && t.secret && !tem(t.id), nome = seg ? 'Conquista secreta' : t.name, a = o.mudo ? 'aria-hidden="true"' : `role="img" aria-label="${esc(nome)}${ok ? '' : ', ainda não conquistada'}"`;
    if(ok) return `<span class="tbadge selo ok ${c[0]}" ${a}><img src="./cartas/c/${t.id}.webp" width="320" height="320" alt="" loading="lazy" decoding="async" ${SOME}></span>`;
    const p = seg ? 0 : Math.max(0, Math.min(100, Math.round(+o.pct || 0)));
    return `<span class="tbadge selo falta${seg ? ' seg' : ''}" ${a}>${seg ? '' : `<img src="./cartas/c/b/${t.id}.webp" width="200" height="200" alt="" loading="lazy" decoding="async" ${SOME}>`}<svg class="sl-anel" viewBox="0 0 60 60" aria-hidden="true"><circle cx="30" cy="30" r="27.7"/>${p ? `<circle class="v" cx="30" cy="30" r="27.7" pathLength="100" stroke-dasharray="${p} 100" transform="rotate(-90 30 30)"/>` : ''}</svg>${CAD}</span>`;
  };
  // progresso em %: o mesmo cálculo das telas de conquista
  window.mtSeloPct = function(id){ try{ const p = trophyProgress(id); return p && p[1] ? Math.min(99, p[0]/p[1]*100) : 0; }catch(e){ return 0; } };
  const s = document.createElement('style'); s.id = 'rc3661-selos'; s.textContent = `
html .tbadge.selo{position:relative;display:inline-block;flex:none;box-sizing:border-box;width:56px;height:auto!important;aspect-ratio:1;padding:0;margin:0;border:0;border-radius:50%;background:none;filter:none;opacity:1;overflow:visible;vertical-align:middle;animation:none}
html .tbadge.selo::before,html .tbadge.selo::after{content:none}
.selo>img{position:absolute;inset:0;display:block;width:100%;height:100%;max-width:none;border-radius:50%;margin:0;object-fit:contain}
.selo.ok{box-shadow:0 1px 5px #0005}.selo.epica,.selo.lendaria{box-shadow:0 0 0 1px #ffcf6a55,0 1px 7px #f3a22c66}.selo.secreta{box-shadow:0 1px 7px #8f6bff66}
.selo.falta>img{inset:8.4%;width:83.2%;height:83.2%}.selo.seg::before{content:''!important;position:absolute;inset:8.4%;border-radius:50%;background:radial-gradient(circle at 50% 34%,#33475a,#131f2b 72%)}
.selo>svg{position:absolute;fill:none;overflow:visible}.selo .sl-anel{inset:0;width:100%;height:100%;stroke:var(--surface-3,#8883);stroke-width:3.75}.selo .sl-anel .v{stroke:var(--cheio,var(--primary));stroke-linecap:round}
html.tema-claro .selo .sl-anel{stroke:#1b2f3f2e}html.tema-claro .selo .sl-anel .v{stroke:#e38f14}
.selo svg.sl-cad{left:50%;top:50%;width:34%;height:34%;max-width:30px;max-height:30px;transform:translate(-50%,-50%);stroke:#fff;stroke-width:2.2;stroke-linejoin:round;filter:drop-shadow(0 1px 3px #000b)}
/* tamanhos em cada lugar */
.md3-v .tbadge.selo{width:100%;max-width:84px;margin:0 auto;display:block}
#home-evo .mt3618-prox .selo{width:56px;margin:0 2px 0 -4px}
.mt357e-prox-ico .tbadge.selo{width:46px}.cq-mini .tbadge.selo{width:32px}.cq-aviso .cqa-ico .tbadge.selo{width:40px}.cel-med .tbadge.selo{width:min(168px,44vw)}
.chal-cq-rec .tbadge.selo{width:34px}.chal-cq-rec .selo+.selo{margin-left:-9px}
.cqd-med .tbadge.selo,.tr-medal .tbadge.selo,.cq-med .tbadge.selo{width:min(150px,40vw)}.cq-tile .cq-med .tbadge.selo{width:min(100%,104px)}
`;
  document.head.appendChild(s);
})();
