// =====================================================================
// RC 36.59 — SUA ÁRVORE: o tempo de treino aparece na paisagem do Início. Desenho em rc3630-a (arvores); teste em testes/ia/rc3659_arvore.py
//  Nasce com 4 semanas no ritmo e cresce com 13, 26 e 52, somadas. Cada ano completo depois disso planta mais uma, até três.
//  Nunca encolhe nem some se a pessoa parar. Decisão do Marcelo em 28/12/2026: a natureza conta TEMPO, nunca conquista;
//  conquistas ficam em Desafios e não aparecem na paisagem.
//  O total fica em state.lugar, porque o registro de semanas do aparelho é aparado. O marco zero (recomeço) recomeça isto também.
//  Nada aqui dá XP, abre janela sozinho ou vira conquista.
// =====================================================================
(function(){
  if(typeof window === 'undefined' || typeof document === 'undefined') return;
  const $i = id => document.getElementById(id), FASES = [[4, 'Muda recém-plantada'], [13, 'Árvore pequena'], [26, 'Árvore jovem'], [52, 'Árvore adulta'], [104, 'Duas árvores'], [156, 'Três árvores']];
  const marco = () => { try{ return typeof mtMarcoZero === 'function' ? mtMarcoZero() || 0 : 0; }catch(e){ return 0; } };
  let memo = null;
  function estado(){
    if(typeof state === 'undefined' || !state || !state.modules) return { k:'', arvore:0, anos:0, sem:0 };
    const z = marco(); let S = []; try{ mtRitmo(); const R = (state.ritmo || {}).s || {}; S = Object.keys(R).filter(k => R[k] === 's' && (!z || new Date(k + 'T12:00').getTime() + 6*864e5 >= z)).sort(); }catch(e){}
    const c = [S.length, S[S.length - 1] || '', z, state.lugar ? state.lugar.sem || 0 : -1].join(); if(memo && memo.c === c && memo.st === state) return memo.r;
    let L = state.lugar && typeof state.lugar === 'object' ? state.lugar : {}; if((+L.z || 0) !== z) L = { z }; const antes = JSON.stringify(L);
    // semanas somadas: o total guardado só sobe, e cada semana entra uma vez
    const novas = L.sem ? S.filter(k => k > (L.semU || '')).length : S.length; L.sem = Math.max((+L.sem || 0) + novas, S.length) || 0; if(S.length && S[S.length - 1] > (L.semU || '')) L.semU = S[S.length - 1]; if(!L.sem) delete L.sem;
    FASES.forEach(([n]) => { if((L.sem || 0) >= n && !(L.arv || {})[n]) (L.arv = L.arv || {})[n] = S.length === L.sem && S[n - 1] ? Math.min(Date.now(), new Date(S[n - 1] + 'T12:00').getTime() + 6*864e5) : Date.now(); });
    if(JSON.stringify(L) !== antes) state.lugar = L;   // não grava por conta própria: vai junto no próximo registro (gravar daqui poderia passar por cima de outra aba)
    const f = FASES.filter(x => (L.sem || 0) >= x[0]).length, r = { arvore:Math.min(f, 4), anos:f < 4 ? 0 : f - 3, sem:L.sem || 0, em:f ? L.arv[FASES[f - 1][0]] : 0, nome:f ? FASES[f - 1][1] : 'Sua árvore', prox:FASES[f] ? FASES[f][0] : 0 };
    r.k = 'arv' + f; memo = { c:[S.length, S[S.length - 1] || '', z, state.lugar ? state.lugar.sem || 0 : -1].join(), st:state, r }; return r;
  }
  const dia = t => new Date(t).toLocaleDateString('pt-BR', { day:'2-digit', month:'long', year:'numeric' }), q = n => n + (n === 1 ? ' semana' : ' semanas');
  function textos(){ const E = estado(), f = E.prox - E.sem;
    return [E.nome, `Você já somou ${q(E.sem)} no ritmo. Está assim desde ${dia(E.em)}.`, E.prox ? `${f === 1 ? 'Falta' : 'Faltam'} ${q(f)} no ritmo para ${E.arvore < 4 ? 'ela crescer' : 'plantar mais uma'}.` : 'O seu pedaço do vale está completo.']; }
  window.mtArvoreAbrir = function(){ const E = estado(); if(!E.arvore) return; const [t, a, b] = textos();
    $i('modal-inner').innerHTML = `<h3>${t}</h3><div class="arv-i" aria-hidden="true"></div><p class="arv-p">${a}</p><p class="arv-p"><b>${b}</b></p><p class="arv-p arv-n">Ela cresce com o tempo de treino. Se você parar um pouco, ela fica como está.</p><button type="button" class="btn btn-primary btn-block" style="margin-top:14px" onclick="closeModal()">Fechar</button>`;
    $i('modal-back').classList.add('on'); };
  window.MTLugar = { estado, textos };
  // a paisagem fica atrás da saudação e não recebe toque: vale só onde não há botão
  document.addEventListener('click', e => { try{
    const h = $i('scr-home'); if(!h || !h.classList.contains('active') || !h.contains(e.target) || e.target.closest('button,a,input,label,summary,[onclick],.card,.today,.tabbar') || $i('modal-back').classList.contains('on')) return;
    if([...document.querySelectorAll('#mt-cena .vl-lg')].some(x => { const r = x.getBoundingClientRect(), g = 8; return e.clientX > r.left - g && e.clientX < r.right + g && e.clientY > r.top - g && e.clientY < r.bottom + g; })) mtArvoreAbrir(); }catch(x){} });
  const st = document.createElement('style'); st.id = 'rc3659a'; st.textContent = `.arv-i{height:150px;margin:4px 0 12px;border-radius:18px;background:url('./cena/vale-arv-verde-dia.webp') 50% 12px/auto 208px no-repeat,linear-gradient(180deg,#a9d2ea,#dcecf0 62%,#7f9a45 86%,#6d8a3a)}.arv-p{margin:0 0 10px;font-size:15px;line-height:1.5;color:var(--text)}.arv-n{color:var(--text-dim);font-size:14px}`;
  document.head.appendChild(st);
})();
