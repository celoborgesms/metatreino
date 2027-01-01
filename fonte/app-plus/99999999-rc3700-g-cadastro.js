// =====================================================================
// 2027.2.5 — CADASTRO: saúde e termo mais curtos, e o tempo de treino dito com clareza.
// • Nenhuma pergunta, aviso ou item do termo saiu: as opções ficaram mais baixas e o termo rola dentro da própria caixa.
// • Quem escolhe mais tempo do que o nível pede lê, antes de criar o plano, quanto o treino vai durar e por quê.
// =====================================================================
(function(){
  if(typeof window === 'undefined' || typeof mtGancho !== 'function') return;
  const $i = id => document.getElementById(id);
  const T = document.querySelector('#q-termo .tc-itens'); if(T){ T.tabIndex = 0; T.setAttribute('role', 'region'); T.setAttribute('aria-label', 'Termo de ciência, 7 itens. Role para ler.'); }
  function tempo(){
    const r = $i('wz-resumo-lift'), h = ($i('lift-level-hint') || {}).textContent || '', m = /cerca de (\d+) (?:a|e|–|-) (\d+) min/.exec(h) || /cerca de (\d+)() min/.exec(h); if(!r || !m || r.querySelector('.cad-tempo')) return;
    const l = [...r.querySelectorAll('.wz-rl')].find(x => /^Tempo por sess/.test(x.textContent)), pediu = l && parseInt(l.lastElementChild.textContent), max = +(m[2] || m[1]); if(!pediu || pediu <= max * 1.2) return;
    l.insertAdjacentHTML('afterend', `<p class="cad-tempo">Para o seu nível, cada treino fica em torno de ${m[1]}${m[2] ? ' a ' + m[2] : ''} min, mesmo com ${pediu} min livres. É o volume de que você consegue se recuperar; ele sobe quando você muda de nível.</p>`);
  }
  mtGancho('wzIr', { depois(id){ if(id === 'scr-setup-lift') try{ tempo(); }catch(e){ console.log('tempo do treino:', e); } } });
  const s = document.createElement('style'); s.id = 'rc3700-g'; s.textContent = `
#scr-quiz .apoio{padding:10px 12px;font-size:13.5px;margin-bottom:12px}
#scr-quiz .sd-lista{gap:6px}#scr-quiz .sd-op{min-height:46px;padding:7px 12px;font-size:14.5px!important;line-height:1.3}
#q-termo .tc-itens{max-height:212px;overflow-y:auto;overscroll-behavior:contain;margin:0 0 10px;padding:8px 12px 8px 32px;border:1px solid var(--border);border-radius:14px;background:var(--surface)}
#q-termo .tc-itens li{margin:5px 0;font-size:14px;line-height:1.45}
.cad-tempo{margin:2px 0 8px;font-size:13px;line-height:1.45;color:var(--text-dim)}`;
  document.head.appendChild(s);
})();
