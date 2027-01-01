// ============================================================================================
// RC 29.2 — Conquistas mostram o XP (e as bloqueadas também abrem).
// Cada conquista na aba Desafios › Conquistas agora mostra: nome, descrição (a condição), XP que vale, estado
// (ganha / em curso / bloqueada), data em que foi ganha e quanto falta. Antes:
//  • o XP de cada conquista só aparecia no histórico da Evolução;
//  • tocar numa conquista bloqueada não fazia nada, e abrir a tela de detalhe de uma bloqueada (pelo código)
//    mostrava "Conquistado em: antes do app registrar datas" e os botões de compartilhar — errado.
// O XP de conquista continua separado do XP de treino (ver 99998, EVO_XP.trofeu).
// ============================================================================================
function cqXpDe(t){ try{ const nv = medalNivel(t) || 'comum'; return (EVO_XP.trofeu || {})[nv] || 40; }catch(e){ return 40; } }
const _CQ_NV_NOME = { comum:'Comum', rara:'Rara', especial:'Especial' };
(function(){
  const _tile = window.cqTile; if(typeof _tile !== 'function') return;
  window.cqTile = function(t, i){
    let h = _tile.apply(this, arguments);
    try{
      if(t.secret && !(state.trophies||[]).includes(t.id)) return h;   // segredo continua segredo (nem o XP aparece)
      const ok = (state.trophies||[]).includes(t.id);
      const chip = `<div class="cq-xp${ok ? ' cq-xp-ok' : ''}">${ok ? '+' : ''}${cqXpDe(t)} XP</div>`;
      h = h.replace(/<\/div>\s*$/, chip + '</div>');
      if(!ok && !/onclick=/.test(h.slice(0, h.indexOf('>')))){
        h = h.replace(/^<div class="cq-tile/, `<div role="button" tabindex="0" onclick="openTrophyDetail('${t.id}')" onkeydown="if(event.key==='Enter')openTrophyDetail('${t.id}')" class="cq-tile`);
      }
    }catch(e){}
    return h;
  };
})();
(function(){
  const _det = window.openTrophyDetail; if(typeof _det !== 'function') return;
  window.openTrophyDetail = function(id){
    const t = (typeof TROPHIES !== 'undefined' ? TROPHIES : []).find(x=>x.id === id); if(!t) return;
    const ok = (state.trophies||[]).includes(id);
    if(!ok){
      if(t.secret) return;
      try{ window._trophyScroll = (document.getElementById('modal-inner')||{}).scrollTop || 0; }catch(e){}
      const nv = medalNivel(t) || 'comum'; const pr = (typeof trophyProgress === 'function') ? trophyProgress(id) : null;
      const pct = pr && pr[1] ? Math.min(99, Math.round(pr[0] / pr[1] * 100)) : null;
      const falta = pr && pr[1] ? Math.max(0, Math.ceil(pr[1] - pr[0])) : null;
      $('modal-inner').innerHTML = `<div class="cqd">
        <div class="cq-topo"><h3>Conquista</h3><button class="cq-x" onclick="closeModal();openTrophiesKeepScroll()" aria-label="Voltar às conquistas">✕</button></div>
        <div class="cqd-med"><div class="cq-med">${trophyIco(t, true)}</div></div>
        <h3 class="cqd-nome">${mtEsc(t.name)}</h3>
        <span class="cqd-rar nv-${nv}">${_CQ_NV_NOME[nv]}</span>
        <div class="card cqd-tab">
          <div><span>Estado</span><b>${pct ? 'Em curso' : 'Bloqueada'}</b></div>
          <div><span>Como conseguir</span><b>${mtEsc(t.desc)}</b></div>
          ${pr && pr[1] ? `<div><span>Progresso</span><b>${Math.min(Math.floor(pr[0]), pr[1])} de ${pr[1]}${falta ? ` · faltam ${falta}` : ' · libera no próximo registro'}</b></div><div class="cqd-barra" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pct}"><i style="width:${pct}%"></i></div>` : ''}
          <div><span>Vale</span><b>+${cqXpDe(t)} XP ao desbloquear</b></div>
        </div>
        <button class="btn btn-ghost btn-block" style="margin-top:12px" onclick="closeModal();openTrophiesKeepScroll()">← Voltar às conquistas</button></div>`;
      $('modal-back').classList.add('on');
      return;
    }
    const r = _det.apply(this, arguments);
    try{
      const card = [...document.querySelectorAll('#modal-inner .card')].find(c=>/Conquistado em/.test(c.textContent));
      if(card && !card.querySelector('.cqd-xp')) card.insertAdjacentHTML('beforeend', `<div class="cqd-xp" style="display:flex;justify-content:space-between;padding:6px 0;border-top:1px dashed var(--border)"><span style="color:var(--text-dim);font-size:13px">XP recebido</span><b style="font-size:13px;color:var(--primary)">+${cqXpDe(t)} XP · ${_CQ_NV_NOME[medalNivel(t) || 'comum']}</b></div>`);
    }catch(e){}
    return r;
  };
})();
(function(){ if(document.getElementById('rc292-cq-css')) return; const s = document.createElement('style'); s.id = 'rc292-cq-css';
s.textContent = `
.cq-tile .cq-xp{margin-top:6px;font-size:12px;font-weight:800;letter-spacing:.02em;color:var(--text-mute)}
.cq-tile .cq-xp-ok{color:var(--primary)}
.cqd{text-align:center}.cqd .cq-topo{text-align:left}
.cqd-med{display:flex;justify-content:center;align-items:center;height:118px;margin:4px 0 6px}.cqd-med .cq-med{transform:scale(1.55);transform-origin:center}
.cqd-nome{margin:6px 0 6px}
.cqd-rar{display:inline-block;font-size:12px;font-weight:800;letter-spacing:.08em;text-transform:uppercase;padding:3px 10px;border-radius:99px;border:1px solid var(--border-strong);color:var(--text-dim)}
.cqd-tab{margin-top:14px;padding:12px 14px;text-align:left}
.cqd-tab>div{display:flex;justify-content:space-between;gap:12px;padding:7px 0;border-top:1px dashed var(--border);font-size:13px}
.cqd-tab>div:first-child{border-top:0}.cqd-tab span{color:var(--text-dim);flex:0 0 auto}.cqd-tab b{text-align:right}
.cqd-tab .cqd-barra{display:block;height:6px;border-radius:99px;background:var(--surface-2);overflow:hidden;padding:0;border:0;margin:2px 0 6px}
.cqd-tab .cqd-barra i{display:block;height:100%;background:var(--cheio,var(--primary))}`;
document.head.appendChild(s); })();
Object.assign(window, { cqXpDe });
