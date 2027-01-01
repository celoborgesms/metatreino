// =====================================================================
// RC 36.42 · Biblioteca sem exercício repetido
//  • O MESMO exercício cadastrado com dois nomes aparece uma vez só na lista e na busca. Nada é apagado:
//    o outro nome continua abrindo, no histórico, nos favoritos, nas fichas e no plano de quem já usa.
//    Fica na lista o nome em que a pessoa tem registro; sem registro, o que tem vídeo; senão, o primeiro.
//  • Variação que usa a mesma foto (pausa, só a descida, garrafas) diz na lista o que muda.
//  • Trocar exercício e montar treino não oferecem o mesmo exercício com outro nome.
// =====================================================================
(function(){
  'use strict';
  const NOVOS = [
    ['puxada-frontal-no-pulley', 'puxada-aberta-pulldown'], ['remada-na-maquina-hammer', 'remada-articulada-sentada'],
    ['cadeira-abdutora', 'cadeira-abdutora-foco-gluteo'], ['agachamento-bulgaro', 'bulgarian-split-squat'],
    ['panturrilha-unilateral-em-degrau', 'elevacao-de-panturrilha-unilateral']
  ];
  // "Última:" também vale entre os dois nomes (só leitura, ver RC 36.36)
  const PAR = window.MT_EX_PARES || (window.MT_EX_PARES = {}); NOVOS.forEach(([a, b]) => { if(!PAR[a] && !PAR[b]){ PAR[a] = b; PAR[b] = a; } });
  const iguais = (a, b) => a === b || PAR[a] === b; window.mtExIguais = iguais;
  const MUDA = { 'agachamento-sumo-com-pausa':'com pausa embaixo', 'agachamento-pausado':'com pausa embaixo', 'dips-negativo-nas-paralelas':'só a descida, lenta', 'nordic-curl-negativo':'só a descida, lenta',
    'remada-invertida-alta':'barra mais alta, mais fácil', 'australian-pull-up-remada-invertida':'barra na cintura, mais difícil', 'panturrilha-unilateral-no-degrau-com-pausa':'com pausa em cima e embaixo',
    'elevacao-lateral-com-garrafas':'com garrafas', 'rosca-martelo-com-garrafas':'com garrafas' };
  try{ const r = MT_EXI['remada-invertida-alta']; if(r && !r[1]) r[1] = 'Barra mais alta que a do desenho: quanto mais em pé o corpo, mais fácil.'; }catch(e){}

  const peso = id => { let n = 0; try{ n = (((state.progress || {})[id]) || []).length; }catch(e){} return n * 10 + (typeof videoLinks !== 'undefined' && videoLinks && videoLinks[id] ? 1 : 0); };
  const txt = (el, t) => { if(el && el.textContent !== t) el.textContent = t; };
  function arruma(){
    try{
      const lista = document.getElementById('lib-list'); if(!lista) return;
      const f = typeof libFilter === 'string' ? libFilter : 'Todos', cali = /^Calistenia/.test(f), vistos = new Map(); let fora = 0;
      if(f !== 'Favoritos') [...lista.querySelectorAll('.lx-item')].forEach(el => {
        const nm = el.querySelector('.lx-name'); if(!nm) return; const id = slug(nm.textContent.trim());
        const sub = el.querySelector('.lx-sub'); if(MUDA[id] && sub && !el.querySelector('.mt42-m')) sub.insertAdjacentHTML('afterend', `<div class="mt42-m">Muda: ${MUDA[id]}</div>`);
        const ja = [...vistos.keys()].find(k => iguais(k, id));
        if(!ja){ vistos.set(id, el); return; }
        if(cali) return;
        // nome repetido: sai o de menos registro
        const troca = ja !== id && peso(id) > peso(ja), sai = troca ? vistos.get(ja) : el; if(troca){ vistos.delete(ja); vistos.set(id, el); }
        sai.remove(); fora++;
      });
      if(!fora) return;
      lista.querySelectorAll('.lx-cat').forEach(c => { let n = 0, e = c.nextElementSibling; while(e && !e.classList.contains('lx-cat')){ if(e.classList.contains('lx-item')) n++; e = e.nextElementSibling; }
        if(!n){ c.remove(); return; } txt(c.querySelector('small'), `${n} exercício${n > 1 ? 's' : ''}`); });
      const cnt = document.getElementById('lib-count'), q = ((document.getElementById('lib-search') || {}).value || '').trim(); if(!cnt) return;
      const n = lista.querySelectorAll('.lx-item').length, t = cnt.textContent;
      if(/^Catálogo completo/.test(t)) txt(cnt, t.replace(/· (\d+) exerc/, (m, x) => `· ${x - fora} exerc`)); else if(q || /^\d+ de/.test(t)) txt(cnt, `${n} exercício${n === 1 ? '' : 's'}`);
    }catch(e){ console.log('biblioteca sem repetido:', e); }
  }
  mtGancho('renderLibrary', { depois: arruma });

  // na ficha: o outro nome do mesmo exercício, para quem procura por ele
  const nomeDe = id => { for(const c of EX_BANK) for(const x of c.items) if(slug(x.name) === id) return x.name; return (typeof CALI_EX !== 'undefined' && CALI_EX[id] && CALI_EX[id].nome) || ''; };
  mtGancho('openExerciseSheet', { depois(nome){
    try{ const id = slug(nome), o = PAR[id] && nomeDe(PAR[id]), h = document.querySelector('#modal-inner .ex-head'); if(!o || !h || document.querySelector('#modal-inner .mt42-tb')) return;
      const p = document.createElement('p'); p.className = 'mt42-tb'; p.textContent = 'Também chamado de: ' + o; h.after(p); }catch(e){}
  } });

  // Trocar: nem o próprio exercício com outro nome, nem um que já está no treino com outro nome
  const _c = window.mtCandidatosTroca;
  if(typeof _c === 'function'){
    window.mtCandidatosTroca = function(w, cur){
      const r = _c.apply(this, arguments); if(!r) return r;
      const tem = [cur.id, ...((w && w.exercises) || []).map(e => e.id)], ok = x => { const id = x && (x.id || (x.ex && slug(x.ex.name))); return !id || !tem.some(t => t !== id && iguais(t, id)); };
      Object.keys(r).forEach(k => { if(Array.isArray(r[k])) r[k] = r[k].filter(ok); }); return r;
    };
    try{ mtCandidatosTroca = window.mtCandidatosTroca; }catch(e){}
  }
  try{ TREINO_CHAVES.push({ k:'puxada-aberta', re:/puxada frontal|puxada aberta/i, max:1 }, { k:'remada-maquina', re:/remada na m[aá]quina|remada articulada/i, max:1 }, { k:'abdutora', re:/cadeira abdutora/i, max:1 }); }catch(e){}

  const s = document.createElement('style'); s.id = 'mt42-css'; s.textContent = '.mt42-m{color:var(--primary-2,var(--primary));font-weight:600;font-size:12.5px;margin-top:2px}.mt42-tb{margin:2px 0 10px;color:var(--text-dim);font-size:13px}'; document.head.appendChild(s);
})();
