// ============================================================================================
// RC 29 · Etapa C — Início: a semana entra no cabeçalho, sem trocar a identidade visual.
// A cena (montanha, clima, bandeira com o M, datas especiais) e a saudação continuam as mesmas.
//  • O cartão "Semana" (mesmos dados, mesmos marcadores, mesmos toques — parte 9992) sobe para logo depois
//    da saudação e vira uma faixa integrada ao fundo do cabeçalho, com o número de cada dia. Só na ordem
//    padrão do Início: quem reordenou os blocos continua com a Semana onde a colocou (com os números).
//    Quem ocultou a Semana continua sem ela (o bloco "atividade" da personalização, seletor #home-quick).
//  • A frase da saudação perde o "(toque em … no seletor abaixo)": o cartão do dia já tem "Ver …".
//  • No modo computador nada muda de lugar.
// ============================================================================================
function rc29InicioPadrao(){ try{ return !(Array.isArray(state.inicioOrdem) && state.inicioOrdem.length); }catch(e){ return true; } }
function rc29SemanaNumeros(){
  try{
    const el = $('home-quick'); if(!el) return;
    const ini = mtSemanaIni(Date.now());
    el.querySelectorAll('.si-dias .si-dia').forEach((b, k)=>{
      if(b.querySelector('.si-d')) return;
      const d = new Date(ini + k*DIA_MS + 3*3600000).getDate();   // +3 h: imune à troca de horário de verão
      const n = b.querySelector('.si-n'); const s = document.createElement('span'); s.className = 'si-d'; s.textContent = d; s.setAttribute('aria-hidden', 'true');
      if(n) n.after(s); else b.prepend(s);
    });
    el.classList.toggle('rc29-faixa', rc29InicioPadrao());
  }catch(e){ console.log('semana (rc29):', e); }
}
(function(){
  const _sc = window.mtSemanaCartao; if(typeof _sc !== 'function') return;
  window.mtSemanaCartao = function(){ const r = _sc.apply(this, arguments); rc29SemanaNumeros(); return r; };
})();
function rc29Saudacao(){
  try{
    const g = $('home-goal'); if(!g) return;
    const t = g.innerHTML, n = t.replace(/\s*\(toque em [^)]*seletor(?:\s|&nbsp;)+abaixo\)/i, '');
    if(n !== t) g.innerHTML = n;
  }catch(e){}
}
mtGancho('renderHome', { depois(){ rc29SemanaNumeros(); rc29Saudacao(); } });
mtGancho('goTab', { depois(t){ if(t === 'home') setTimeout(()=>{ rc29SemanaNumeros(); rc29Saudacao(); }, 0); } });

(function(){ if(document.getElementById('rc29-inicio-css')) return; const s = document.createElement('style'); s.id = 'rc29-inicio-css';
s.textContent = `
.si-card .si-d{display:block;font-size:18px;font-weight:800;line-height:1.05;color:var(--text-strong,var(--text));font-variant-numeric:tabular-nums;margin-top:-2px}
.si-card .si-dia.fut .si-d{color:var(--text-dim)}
.si-card .si-dia{gap:5px}
/* faixa no cabeçalho (ordem padrão, celular) */
html:not(.mt-desk) #scr-home .wrap > #home-quick.si-card.rc29-faixa{order:11!important;background:transparent!important;border:0!important;box-shadow:none!important;backdrop-filter:none!important;-webkit-backdrop-filter:none!important;padding:2px 0 4px!important;margin:-4px 0 2px!important;border-radius:0!important}
html:not(.mt-desk) #home-quick.rc29-faixa .si-cab{margin:0 4px 6px}
html:not(.mt-desk) #home-quick.rc29-faixa .si-cab h3{font-size:12px;letter-spacing:.12em;text-transform:uppercase;color:var(--text-dim);font-weight:700}
html:not(.mt-desk) #home-quick.rc29-faixa .si-dias{gap:3px}
html:not(.mt-desk) #home-quick.rc29-faixa .si-dia{padding:8px 0 9px;border-radius:16px}
html:not(.mt-desk) #home-quick.rc29-faixa .si-dia.hoje{background:var(--tint-primary);border-color:var(--line-primary);box-shadow:0 0 0 1px var(--line-primary),0 6px 22px -10px rgba(var(--primary-rgb),.55)}
html:not(.mt-desk) #home-quick.rc29-faixa .si-dia.hoje .si-d{color:var(--primary-2,var(--primary))}
html:not(.mt-desk) #home-quick.rc29-faixa .si-lista{margin-top:8px}
html:not(.mt-desk) #home-quick.rc29-faixa .si-barra{height:4px;margin:10px 6px 0}
html:not(.mt-desk) #home-quick.rc29-faixa .si-legs{margin:8px 6px 0}
html.tema-claro:not(.mt-desk) #home-quick.rc29-faixa .si-dia.hoje .si-d{color:var(--primary-dark,var(--primary))}
@media (max-width:360px){ .si-card .si-d{font-size:16px} }
`; document.head.appendChild(s); })();

Object.assign(window, { rc29SemanaNumeros, rc29InicioPadrao });
