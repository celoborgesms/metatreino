// ============================================================================================
// RC 30 — Cartão da atividade: esconder o início e o fim do percurso + acabamento das Configurações.
// 1) Cartão (Central de compartilhamento, que já desenha o card no aparelho, com foto da galeria opcional e
//    o percurso importado de GPX/FIT/TCX): nova opção "Esconder início e fim do percurso" — 200 m por padrão,
//    500 m ou não esconder. O corte é feito na cópia usada pelo desenho; o registro guardado não muda.
//    O card continua sem mapa de verdade (fundo "mapa ilustrativo"): nenhum serviço de mapas é chamado e
//    nenhuma coordenada sai do aparelho. A foto da galeria é usada só no aparelho, nunca enviada.
// 2) Configurações: as linhas antigas vinham com dois estilos misturados (texto na cor de destaque e texto
//    normal; botões grandes ao lado de linhas; ícones de emoji que não existem no conjunto de ícones e viravam
//    um círculo vazio). Agora: mesma tipografia, mesma altura e ícones de linha em todas as linhas.
// ============================================================================================
function mtcCortaRota(tr, m){
  try{
    if(!Array.isArray(tr) || tr.length < 3 || !(m > 0)) return tr;
    const dist = (a, b)=>{ const R = 6371000, r = Math.PI/180; const dl = (b[0]-a[0])*r, dg = (b[1]-a[1])*r; const h = Math.sin(dl/2)**2 + Math.cos(a[0]*r)*Math.cos(b[0]*r)*Math.sin(dg/2)**2; return 2*R*Math.asin(Math.sqrt(h)); };
    let i0 = 0, acc = 0; while(i0 < tr.length - 1 && acc < m){ acc += dist(tr[i0], tr[i0+1]); i0++; }
    let i1 = tr.length - 1; acc = 0; while(i1 > i0 && acc < m){ acc += dist(tr[i1-1], tr[i1]); i1--; }
    const P = tr.slice(i0, i1 + 1); return P.length >= 2 ? P : tr.slice(0, 0);
  }catch(e){ return tr; }
}
function mtcCorte(){ const v = +_mtsPref('corte', '200'); return [0, 200, 500].includes(v) ? v : 200; }
(function(){
  const _p = window.mtsAplicaPrivacidade; if(typeof _p !== 'function') return;
  window.mtsAplicaPrivacidade = function(d, o){
    const c = _p.apply(this, arguments);
    try{ if(c && Array.isArray(c.rota) && c.rota.length > 1){ const m = mtcCorte(); if(m) c.rota = mtcCortaRota(c.rota, m); } }catch(e){}
    return c;
  };
})();
function mtcCorteEscolhe(m){ _mtsSalvaPref('corte', String(m)); document.querySelectorAll('#mtc-corte button').forEach(b=>{ const on = +b.dataset.m === m; b.classList.toggle('on', on); b.setAttribute('aria-checked', on); }); mtsDesenhaPrev(); }
mtGancho('mtsAbrir', { depois(d){
  try{
    const mi = $('modal-inner'); if(!mi || !d || !(d.rota && d.rota.length > 1) || $('mtc-corte')) return;
    const ref = mi.querySelector('.mts-acoes'); if(!ref) return;
    const m = mtcCorte();
    const box = document.createElement('div');
    box.innerHTML = `<div class="mts-sec">Esconder início e fim do percurso</div><div class="mts-chips" id="mtc-corte" role="radiogroup" aria-label="Esconder início e fim do percurso">${[[200,'200 m'],[500,'500 m'],[0,'Não esconder']].map(([v,l])=>`<button type="button" role="radio" data-m="${v}" aria-checked="${v===m}" class="${v===m?'on':''}" onclick="mtcCorteEscolhe(${v})">${l}</button>`).join('')}</div>
      <div class="mts-nota">Corta o desenho perto da largada e da chegada para não mostrar onde você mora ou trabalha. O card não usa mapa real e não leva coordenadas.</div>`;
    ref.before(box);
  }catch(e){ console.log('cartão (percurso):', e); }
}});

// ---------- Configurações: ícones de linha no lugar de emojis sem ícone ----------
const MTC_LINHA_ICO = {
  pessoa:'<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 3.6-6.5 8-6.5s8 2.5 8 6.5"/>',
  gente:'<path d="M16 19v-1.5a3.5 3.5 0 0 0-3.5-3.5h-5A3.5 3.5 0 0 0 4 17.5V19"/><circle cx="10" cy="8" r="3.5"/><path d="M20 19v-1.5a3.5 3.5 0 0 0-2.5-3.35M15.5 4.6a3.5 3.5 0 0 1 0 6.8"/>',
  carta:'<rect x="3.5" y="5.5" width="17" height="13" rx="2"/><path d="M4 7l8 6 8-6"/>',
  bloq:'<circle cx="12" cy="12" r="8.5"/><path d="M6 6l12 12"/>',
  lixo:'<path d="M4 7h16M9 7V4.5h6V7M6.5 7l1 13h9l1-13"/>',
  balao:'<path d="M21 11.5a8.4 8.4 0 0 1-9 8.4 8.6 8.6 0 0 1-3.9-.9L3 21l1.9-5.1A8.4 8.4 0 1 1 21 11.5z"/>',
  grafico:'<path d="M4 19h16M7 16l4-5 3 3 5-7"/>',
  doc:'<path d="M7 3.5h7l4 4V20.5H7z"/><path d="M14 3.5V8h4M9.5 12.5h5M9.5 16h5"/>',
  troca:'<path d="M4 9h13l-3-3M20 15H7l3 3"/>', sair:'<path d="M15 4h4v16h-4M10 8l-4 4 4 4M6 12h9"/>'
};
const _mtcIco = k=>`<svg class="ico cfg-ico" viewBox="0 0 24 24" aria-hidden="true">${MTC_LINHA_ICO[k]}</svg>`;
const MTC_ICO_LINHAS = [
  ['#cfg-social [onclick="mtsAbrir()"], #cfg-social [onclick="socAbrir()"]', 'gente'], ['#cfg-social [onclick="socEditarPerfil()"]', 'pessoa'],
  ['#cfg-social [onclick*="pedidos"]', 'carta'], ['#cfg-social [onclick*="pessoas"]', 'gente'], ['#cfg-social [onclick="socUiBloqueados()"]', 'bloq'],
  ['#cfg-social [onclick="socUiSairDaComunidade()"]', 'lixo'], ['#cfg-persona-row', 'balao'], ['#cfg-progresso-row', 'grafico'],
  ['#cfg-l-dados [onclick="arqRelatorio()"]', 'doc'], ['#cfg-l-dados #pf-pdf-plano', 'doc']
];
function mtcIconesCfg(){
  try{
    MTC_ICO_LINHAS.forEach(([sel, k])=>{ document.querySelectorAll(sel).forEach(r=>{
      if(r.dataset.mtcIco === k) return;
      // RC 36.6 (print real): com "Emojis coloridos" o emoji fica como TEXTO solto ("📄 <span>Relatório…</span>"),
      // então o primeiro elemento era o NOME da linha — e o nome virava ícone (linha só com ícone e seta).
      // Agora só troca um ícone de verdade (sem letras); emoji colorido solto no texto fica como está (igual às outras linhas).
      const primeiro = r.firstElementChild; if(!primeiro) return;
      const soIcone = el => !/[A-Za-zÀ-ÿ0-9]/.test(el.textContent || '');
      const tx = r.firstChild && r.firstChild.nodeType === 3 && r.firstChild.textContent.trim() ? r.firstChild : null;
      if(tx) return;   // emoji colorido escolhido pela pessoa: fica igual às outras linhas
      if((primeiro.tagName === 'SPAN' || primeiro.tagName === 'I') && soIcone(primeiro)){ primeiro.outerHTML = _mtcIco(k); r.dataset.mtcIco = k; }
    }); });
    // os botões antigos (Trocar plano, Troca rápida…) viram linhas com ícone, como as outras
    document.querySelectorAll('#cfg-l-treino > .btn').forEach(b=>b.classList.add('cfg-linha-bt'));
  }catch(e){}
}
mtGancho('renderProfile', { depois(){ mtLogo(mtcIconesCfg, 0); } });
if(typeof window.cfgRender === 'function'){ const _cr = window.cfgRender; window.cfgRender = function(){ const r = _cr.apply(this, arguments); mtLogo(mtcIconesCfg, 0); setTimeout(mtcIconesCfg, 400); return r; }; }
if(typeof window.cfgSocial === 'function'){ const _cs = window.cfgSocial; window.cfgSocial = async function(){ const r = await _cs.apply(this, arguments); mtcIconesCfg(); return r; }; }
(function(){ if(document.getElementById('rc30-cfg-css')) return; const s = document.createElement('style'); s.id = 'rc30-cfg-css';
s.textContent = `
/* cartão da modalidade (Configurações › Treino e plano): em tela estreita o nome passava por baixo do botão
   "→ Corrida". Agora, se não couber, o botão desce para a linha de baixo */
.mod-current{flex-wrap:wrap;row-gap:10px}
.mod-current > div[style*="flex"]{min-width:min-content!important}
.mod-current > .btn{margin-left:auto;flex-shrink:0}
/* uma tipografia e uma altura para todas as linhas das Configurações (tema claro e escuro) */
#cfg-vista .cfg-lista > .list-row,#cfg-vista #cfg-social > .list-row,#cfg-vista .cfg-lista .pf-av .list-row{color:var(--text)!important;font-weight:600;font-size:16px;padding:13px 16px;gap:12px;align-items:center}
#cfg-vista .cfg-lista > .list-row.danger,#cfg-vista #cfg-social > .list-row.danger,#cfg-vista .pf-av .list-row.danger{color:var(--danger-soft,#e5484d)!important}
#cfg-vista .cfg-lista .list-row > .ico,#cfg-vista .cfg-lista .list-row > svg.cfg-ico,#cfg-vista .cfg-lista .list-row > span:first-child:not(:only-child){color:var(--primary);flex:0 0 20px;width:20px;height:20px}
#cfg-vista svg.cfg-ico{fill:none;stroke:currentColor;stroke-width:1.9;stroke-linecap:round;stroke-linejoin:round}
#cfg-vista .cfg-lista > .btn.cfg-linha-bt{font-size:16px;font-weight:600;gap:12px;padding:13px 16px;min-height:52px;text-align:left;justify-content:flex-start}
#cfg-vista .cfg-lista > .btn.cfg-linha-bt:not([style*="display: none"]){display:flex!important;flex-wrap:nowrap!important;align-items:center;line-height:1.3;font-size:16px!important;color:var(--text)!important}
#cfg-vista .cfg-lista > .btn.cfg-linha-bt .ico{color:var(--primary)}
#cfg-vista .pf-toggle-row{padding:12px 16px!important;gap:12px}
#cfg-vista .pf-toggle-row b{font-size:16px}
#cfg-vista .cfg-val{font-weight:500}
#cfg-vista .cfg-lista > .card{box-shadow:none}`;
document.head.appendChild(s); })();
Object.assign(window, { mtcCortaRota, mtcCorte, mtcCorteEscolhe, mtcIconesCfg });
