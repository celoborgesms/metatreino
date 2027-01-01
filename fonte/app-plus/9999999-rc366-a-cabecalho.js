// =====================================================================
// RC 36.6 (parte A) — CABEÇALHO DO INÍCIO que cabe em qualquer tela.
// Print real da 36.5 (412 px): "METATRE..." e "32° Ensol..." cortados, porque a linha
// do topo tinha 6 peças (logo, nome, assistente, clima, sino, foto).
// Reorganização (não só fonte menor):
//  • o botão próprio do assistente saiu: a central é uma só (sino), parte C;
//  • o clima desceu para junto da saudação, completo: ícone, temperatura, descrição
//    e a dica ("☀ 32° Ensolarado · Muito quente, capriche na hidratação");
//  • a linha do topo fica com logo, METATREINO inteiro, sino e foto. O nome nunca é
//    cortado; se faltar espaço (texto do sistema muito grande), sai o subtítulo.
// Com a capa de foto do mural nada muda (lá o clima já ia na frase).
// =====================================================================
(function(){
  if(typeof window === 'undefined') return;
  const $id = id => document.getElementById(id);
  function iconeClima(){
    try{
      const c = (typeof _cenaClima === 'function' && _cenaClima()) || 'limpo', noite = typeof _cenaHora === 'function' && _cenaHora() === 'noite';
      const ico = c === 'tempestade' ? 'raio' : (c === 'chuva' || c === 'garoa') ? 'chuva' : c === 'nevoa' ? 'nevoa' : c === 'nublado' ? 'nuvem' : c === 'entrenuvens' && !noite ? 'solnuvem' : c === 'entrenuvens' ? 'nuvem' : noite ? 'lua' : 'sol';
      const curto = { tempestade:'Tempestade', chuva:'Chuva', garoa:'Garoa', neve:'Neve', nevoa:'Névoa', nublado:'Nublado', entrenuvens: noite ? 'Poucas nuvens' : 'Sol entre nuvens' }[c] || (noite ? 'Céu limpo' : 'Ensolarado');
      return { svg: ico === 'solnuvem' ? '<path d="M8.5 3.2v1.6M3.9 5.1l1.1 1.1M2 9.7h1.6M13.1 5.1 12 6.2M5.6 11.6a3.6 3.6 0 1 1 6.3-3.3"/><path d="M8.6 19.5h8.6a3.6 3.6 0 0 0 .4-7.2 5 5 0 0 0-9.5 1.2 3 3 0 0 0 .5 6z"/>' : (typeof CLIMA_ICO !== 'undefined' && CLIMA_ICO[ico]) || '', curto };
    }catch(e){ return { svg:'', curto:'' }; }
  }
  function climaNaSaudacao(){
    try{
      const velho = $id('home-clima'); if(velho) velho.remove();
      const goal = $id('home-goal'); if(!goal) return;
      goal.querySelectorAll('.mt366-clima,.mt366-clima-br,.mt366-sep').forEach(e => e.remove());
      const w = (typeof weatherData !== 'undefined') ? weatherData : null;
      const visivel = typeof _climaSeloVisivel === 'function' ? _climaSeloVisivel() : true;
      if(!w || w.temp == null || !visivel) return;
      const I = iconeClima();
      const t = Math.round(+w.temp);
      const desc = (typeof wmoDesc === 'function' ? wmoDesc(w.code) : '') || I.curto;
      const chip = document.createElement('span');
      chip.className = 'mt366-clima';
      chip.setAttribute('aria-label', 'Agora: ' + t + ' graus, ' + desc);
      chip.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${I.svg}</svg><b>${t}°</b><span>${I.curto}</span>`;
      // a linha do clima (dica) é o <span> depois do <br>; o selo entra no começo dela
      const dica = [...goal.querySelectorAll(':scope > span')].find(s => s.previousElementSibling && s.previousElementSibling.tagName === 'BR');
      if(dica){ dica.classList.add('mt366-dica'); dica.prepend(chip); chip.insertAdjacentHTML('afterend', '<i class="mt366-sep" aria-hidden="true"> · </i>'); }
      else { const br = document.createElement('br'); br.className = 'mt366-clima-br'; goal.appendChild(br); goal.appendChild(chip); }
    }catch(e){ console.log('cabeçalho (clima):', e); }
  }
  window.climaChip = climaNaSaudacao;
  try{ climaChip = climaNaSaudacao; }catch(e){}
  window.climaChipCabe = function(){};
  try{ climaChipCabe = window.climaChipCabe; }catch(e){}
  if(typeof mtGancho === 'function') try{ mtGancho('renderHome', { depois(){ climaNaSaudacao(); } }); }catch(e){}

  if(!$id('rc366-cab-css')){
    const s = document.createElement('style'); s.id = 'rc366-cab-css';
    s.textContent = `
#home-brand-row{flex-wrap:nowrap;gap:10px;min-width:0}
#home-brand-row > div:not(.brand-logo):not(.avatar):not(#home-clima){flex:1 1 auto;min-width:0}
#home-brand-row .brand-name{white-space:nowrap;overflow:visible;text-overflow:clip}
#home-brand-row .brand-tag{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#home-brand-row #mt353-sino,#home-brand-row .avatar{flex:0 0 auto}
#home-brand-row>#mt365-chat{order:3;margin-left:0}
@media(max-width:430px){
 #scr-home #home-brand-row{gap:5px}
 #scr-home #home-brand-row>.mt353-sino{width:40px;height:40px;flex:0 0 40px}
 #scr-home #home-brand-row .brand-name{font-size:clamp(12px,3.6vw,15px);letter-spacing:.06em}
}
@media(max-width:355px){#scr-home #home-brand-row .brand-logo{display:none}}
#home-clima,#mt36-assist-bt{display:none!important}
.mt366-clima{display:inline-flex;align-items:center;gap:4px;white-space:nowrap;vertical-align:-3px;color:var(--text-strong);opacity:1}
.mt366-clima svg{width:16px;height:16px;fill:none;stroke:currentColor;stroke-width:1.9;stroke-linecap:round;stroke-linejoin:round}
.mt366-clima b{font-weight:800}
.mt366-clima span{font-weight:600}
.mt366-dica{opacity:.85!important}
.mt366-sep{font-style:normal}
@media (max-width:340px){#home-brand-row .brand-name{letter-spacing:.12em}}
`;
    document.head.appendChild(s);
  }
})();
