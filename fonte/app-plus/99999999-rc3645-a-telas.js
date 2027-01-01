// =====================================================================
// RC 36.45 — ajustes de tela
// • Medalhas do mês: 🥉🥈🥇 do nome viram o disco de bronze, prata ou ouro do app. Só na tela: o nome guardado não muda.
// • Painel: os números começam em "…" e não em "0" enquanto carregam; se a carga falhar, ficam em "—".
// • Contato: o app não tem treinador; quem responde é o suporte.
// • Áreas de toque dos sons do cronômetro e do mapa muscular.
// =====================================================================
(function(){
  if(typeof window === 'undefined' || typeof document === 'undefined') return;
  const $id = i => document.getElementById(i);
  // ---------- medalhas do mês ----------
  const NIVEL = { '🥉':'bronze', '🥈':'prata', '🥇':'ouro' }, RE = /[🥉🥈🥇]/u;
  function discos(raiz){
    if(!raiz || !RE.test(raiz.textContent)) return;
    const w = document.createTreeWalker(raiz, NodeFilter.SHOW_TEXT), L = []; let n;
    while((n = w.nextNode())) if(RE.test(n.data) && !/^(SCRIPT|STYLE|TEXTAREA)$/.test(n.parentElement.tagName)) L.push(n);
    L.forEach(t => {
      const f = document.createDocumentFragment();
      t.data.split(/([🥉🥈🥇])/u).forEach(p => {
        if(!NIVEL[p]){ if(p) f.append(p); return; }
        const i = document.createElement('i'); i.className = 'mt3618-disco mt3645-disco ' + NIVEL[p]; i.setAttribute('role', 'img'); i.setAttribute('aria-label', NIVEL[p]); f.append(i);
      });
      t.replaceWith(f);
    });
  }
  const passa = () => { discos($id('modal-inner')); discos($id('scr-challenges')); };
  ['openMedals', 'openMonthly', 'openTrophies', 'cqVerNova', 'renderChallenges', 'mtDesafiosNovidades', 'mt36Central', 'mt36MarcarTodas', 'mt36NotifApagar'].forEach(f => { try{ mtGancho(f, { depois(){ passa(); mtLogo(passa, 0); } }); }catch(e){} });

  // ---------- painel ----------
  const NUM = ['adm-active', 'adm-exp', 'adm-total', 'adm-vencidos'], poe = v => NUM.concat('adm-list-count').forEach(i => { const e = $id(i); if(e) e.textContent = v; });
  try{ mtGancho('goAdmin', {
    antes(){ if(!admLoaded){ poe('…'); const k = $id('adm-kpis'); if(k) k.replaceChildren(); } },
  }); }catch(e){}
  try{ mtGancho('loadAdminData', { depois(){ if(!admLoaded) window.__mt3645Falha = true; else window.__mt3645Falha = false; } });
    mtGancho('renderAdminStats', { depois(){ if(!admLoaded) poe(window.__mt3645Falha ? '—' : '…'); } });
    mtGancho('renderAdminList', { depois(){ if(!admLoaded){ const e = $id('adm-list-count'); if(e) e.textContent = window.__mt3645Falha ? '—' : '…'; } } });
    mtGancho('renderAdminKpis', { depois(){ if(!admLoaded){ const k = $id('adm-kpis'); if(k) k.replaceChildren(); } } }); }catch(e){}

  const s = document.createElement('style'); s.id = 'rc3645-css'; s.textContent = `
.mt3618-disco.mt3645-disco{display:inline-grid;width:16px;height:16px;margin-left:5px;vertical-align:-2px}
.evo-como-l li>.mt3618-disco{flex:0 0 auto}
.cq-vazio .btn{margin-top:10px;min-height:44px}
#modal-inner .list-row>[onclick^="setSomFim"]{min-height:44px;margin-block:-11px}
.mm-fx-mapa{min-height:40px;display:inline-flex;align-items:center}
`; document.head.appendChild(s);
})();
