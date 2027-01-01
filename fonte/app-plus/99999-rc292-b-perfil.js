// ============================================================================================
// RC 29.2 — Perfil reorganizado, Configurações em um lugar só e o peso em Progresso.
// Antes, o Perfil tinha 2.200 px: identidade, nível, plano Premium, peso/IMC/fotos, módulo, plano, 4 grupos
// de opções, ajuda e versão. Algumas coisas estavam em dois lugares (conquistas no Perfil e em Desafios;
// "Personalizar início" no Perfil e no rodapé do Início; o peso no Perfil e no gráfico do Progresso).
// Agora:
//   PERFIL          foto, nome, comunidade (publicações · seguidores · seguindo), nível e atributos.
//   CONFIGURAÇÕES   (engrenagem no canto superior direito) tudo o que ajusta o app, por categoria.
//   PROGRESSO       peso, IMC, pesagens, meta de peso e fotos de evolução (bloco "Peso e corpo").
//   DESAFIOS        conquistas e medalhas (o atalho "Minhas conquistas" do Perfil saiu).
// As opções NÃO foram reescritas: são as mesmas linhas, com as mesmas funções e ids, só mudaram de lugar.
// Configurações e Comunidade são "vistas" dentro da própria tela do Perfil (os ganchos antigos que procuram
// "#scr-profile ..." continuam achando tudo). O Voltar do Android fecha a vista e volta para o Perfil.
// ============================================================================================
const PF_ICO = {
  voltar:'<path d="M15 18l-6-6 6-6"/>', seta:'<path d="M9 6l6 6-6 6"/>',
  conta:'<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 3.6-6.5 8-6.5s8 2.5 8 6.5"/>',
  treino:'<path d="M6.5 6.5v11M17.5 6.5v11M3.5 9v6M20.5 9v6M6.5 12h11"/>',
  aparencia:'<circle cx="12" cy="12" r="9"/><path d="M12 3v18"/><path d="M12 3a9 9 0 0 1 0 18" fill="currentColor" stroke="none"/>',
  sons:'<path d="M4 9.5v5h3.5L12 19V5L7.5 9.5H4z"/><path d="M16 8.5a5 5 0 0 1 0 7M18.8 6a8.5 8.5 0 0 1 0 12"/>',
  assistente:'<path d="M21 11.5a8.4 8.4 0 0 1-9 8.4 8.6 8.6 0 0 1-3.9-.9L3 21l1.9-5.1A8.4 8.4 0 1 1 21 11.5z"/><path d="M8.5 11.5h.01M12 11.5h.01M15.5 11.5h.01"/>',
  privacidade:'<rect x="4.5" y="10.5" width="15" height="10" rx="2"/><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3"/>',
  dados:'<ellipse cx="12" cy="6" rx="7.5" ry="3"/><path d="M4.5 6v12c0 1.7 3.4 3 7.5 3s7.5-1.3 7.5-3V6M4.5 12c0 1.7 3.4 3 7.5 3s7.5-1.3 7.5-3"/>',
  ajuda:'<circle cx="12" cy="12" r="9"/><path d="M9.6 9.3a2.5 2.5 0 0 1 4.8 1c0 1.7-2.4 2.2-2.4 3.7M12 17.2h.01"/>',
  adm:'<path d="M12 3l7.5 3v5.5c0 4.5-3.2 8.2-7.5 9.5-4.3-1.3-7.5-5-7.5-9.5V6L12 3z"/>',
  // RC 36.7: Inteligência Artificial (a própria chave do aluno)
  ia:'<path d="M12 3l1.7 4.5L18 9l-4.3 1.5L12 15l-1.7-4.5L6 9l4.3-1.5z"/><path d="M18.5 14.5l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8z"/>'
};
const _pfSvg = (k, c)=>`<svg class="${c||'pf-ic'}" viewBox="0 0 24 24" aria-hidden="true">${PF_ICO[k] || (typeof MTC_ICO !== 'undefined' ? MTC_ICO[k] : '')}</svg>`;
const CFG_SECOES = [
  { k:'conta',       t:'Conta',                       d:'dados pessoais, senha e sair da conta',          g:1, cor:'#4f46e5' },
  { k:'treino',      t:'Treino e plano',              d:'modalidade, plano, dor, férias e rotina',       g:2, cor:'#16a34a' },
  { k:'aparencia',   t:'Aparência',                   d:'tema, fundo, ícones e animação das cartas',          g:2, cor:'#9333ea' },
  { k:'sons',        t:'Notificações e som',         d:'avisos, cronômetro, música e vibração',                 g:2, cor:'#ea580c' },
  { k:'assistente',  t:'Meta Assistente',             d:'personalidade e iniciativa',                    g:2, cor:'#0284c7' },
  { k:'ia',          t:'Inteligência Artificial',     d:'opcional: conecte a sua própria IA',            g:2, cor:'#7c3aed' },
  { k:'privacidade', t:'Privacidade e comunidade',    d:'perfil, quem vê, bloqueios',                    g:3, cor:'#0d9488' },
  { k:'dados',       t:'Seus dados',                  d:'relatórios, backup, sincronização e exclusão',  g:3, cor:'#475569' },
  { k:'ajuda',       t:'Ajuda e sobre',               d:'fale com a gente, privacidade, termos e versão', g:4, cor:'#b45309' },
  { k:'adm',         t:'Administração',               d:'só para quem administra', adm:true,             g:5, cor:'#dc2626' }
];
// RC 30.2: a primeira tela das Configurações é só a lista de categorias, em grupos (como as Configurações do
// Android); cada categoria abre a própria tela. O conteúdo de cada categoria é o mesmo de antes.
function cfgBusca68(valor){
  const normal = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
  const termos = normal(valor).split(/\s+/).filter(Boolean);
  const extras = {conta:'email e-mail nome sair da conta logout acesso', treino:'equipamentos terreno exercícios',
    sons:'notificações sino sons vibrar descanso vídeos áudio alerta', ia:'IA assistente chave API',
    dados:'exportar pdf excel json excluir apagar conta', aparencia:'claro escuro paisagem cores temas cartas conquistas animação animações abertura efeitos movimento',
    privacidade:'social bloquear público', ajuda:'suporte contato'};
  return CFG_SECOES.filter(s => s.k !== 'assistente' && termos.every(p => p === 'ia' ? s.k === 'ia' :
    normal([s.t,s.d,extras[s.k]].join(' ')).includes(p))).map(s=>s.k);
}
function cfgFiltrar68(){
  const menu = $('cfg-menu'), campo = $('cfg-busca68');
  if(!menu || !campo) return;
  const chaves = cfgBusca68(campo.value || '');
  let total = 0;
  menu.querySelectorAll('.cfg-grupo').forEach(g=>{
    let n = 0;
    g.querySelectorAll('.cfg-item').forEach(item=>{
      const ok = chaves.includes(item.dataset.k);
      item.classList.toggle('cfg-fora68', !ok);
      if(ok && !item.hidden && item.style.display !== 'none') n++;
    });
    g.classList.toggle('cfg-fora68', !n);
    total += n;
  });
  const vazio = $('cfg-vazio68');
  if(vazio) vazio.hidden = total > 0 || !campo.value;
}
function _cfgMenuHTML(){
  const grupos = [...new Set(CFG_SECOES.map(s=>s.g))];
  return grupos.map(g=>`<div class="cfg-grupo" data-g="${g}">${CFG_SECOES.filter(s=>s.g === g).map(s=>`<button type="button" class="cfg-item" data-k="${s.k}" ${s.adm ? 'hidden' : ''} onclick="cfgIr('${s.k}')"><span class="cfg-bola" style="background:${s.cor}">${_pfSvg(s.k)}</span><span class="cfg-txt"><b>${s.t}</b><small>${s.d}</small></span>${_pfSvg('seta', 'pf-ic cfg-seta')}</button>`).join('')}</div>`).join('');
}
// linhas que já existiam (mesmos ids e funções) → seção nova. A ordem aqui é a ordem na tela.
const CFG_MAPA = {
  conta:      [()=>{ const t = $('pf-trial'); return t && t.closest('.card'); }, '[onclick*="edit-profile"]', '#formas-row', '#pf-pass-row', '#pf-sair'],
  treino:     ['#pf-mod', '#pf-plan-lbl', '#pf-plan-card', '[onclick*="goTab(\'plan\')"]', '#pf-modalidade-row', '#pf-quick-equip', '#pf-quick-terrain', '[onclick="regenPlan()"]', '#pf-cancel-run',
               '#pf-pain-row', '[onclick="toggleVacation()"]', '#pf-sentado-row', '#pf-casa-row', '#pf-cargaextra-row', '#pf-modauto-row'],
  aparencia:  ['#theme-row', '#theme-grid', '#icones-row', '#inicio-row', '#cfg-progresso-row'],
  sons:       ['[onclick="openSomFim()"]', '#cfg-vibrar-row', '#audio-row'],
  assistente: ['#cfg-persona-row', '#cfg-iniciativa-row'],
  privacidade:['#cfg-social'],
  dados:      ['[onclick="arqRelatorio()"]', '#pf-pdf-plano', '[onclick="arqSeusDados()"]', '[onclick="openSincronizacao()"]', '[onclick*="\'backup\'"]', '.pf-av'],
  ajuda:      ['.pf-ajuda', ()=>{ const v = $('pf-version'); return v && v.parentNode && v.parentNode.id !== 'cfg-l-ajuda' ? v.parentNode : (v && v.closest('#cfg-l-ajuda > div')); }],
  adm:        ['#pf-admin-btn']
};
// atalhos que repetiam outra aba: somem do Perfil (o recurso continua onde mora de verdade)
const PF_FORA = ['[onclick="openMedals()"]', '[onclick="openWeekSummary()"]', '[onclick="goTab(\'library\')"]'];

// nunca pega elementos da vista do Perfil nem da Comunidade (ex.: o botão "Editar perfil" do topo)
function _pfEl(sel, raiz){ if(typeof sel === 'function') return sel(); return [...(raiz || $('scr-profile')).querySelectorAll(sel)].find(e=>!e.closest('#pf-vista, #com-vista')) || null; }
function pfEstrutura(){
  const scr = $('scr-profile'); if(!scr) return null; const wrap = scr.querySelector('.wrap'); if(!wrap) return null;
  let pv = $('pf-vista');
  if(!pv){
    pv = document.createElement('div'); pv.id = 'pf-vista';
    const brand = wrap.querySelector('.brand');
    (brand || wrap.firstChild) ? (brand ? brand.after(pv) : wrap.prepend(pv)) : wrap.appendChild(pv);
    const head = wrap.querySelector('.profile-head'); if(head) pv.appendChild(head);
    const soc = document.createElement('div'); soc.id = 'pf-social'; pv.appendChild(soc);
    const evo = $('evo-perfil'); if(evo) soc.after(evo);
    // botões do topo: comunidade e engrenagem (círculos, como nos apps de referência)
    if(brand && !$('pf-topo-ac')){
      const ac = document.createElement('div'); ac.id = 'pf-topo-ac'; ac.className = 'pf-topo-ac';
      ac.innerHTML = `<button type="button" class="pf-circ" id="pf-bt-com" aria-label="Comunidade" onclick="socAbrir()">${_pfSvg('gente')}<i class="pf-badge" id="pf-bt-com-n" hidden></i></button><button type="button" class="pf-circ" id="pf-bt-cfg" aria-label="Configurações" onclick="pfVista('cfg')">${_pfSvg('gear')}</button>`;
      brand.appendChild(ac);
    }
  }
  if(!$('cfg-vista')){
    const cv = document.createElement('div'); cv.id = 'cfg-vista'; cv.hidden = true;
    cv.innerHTML = `<div class="pf-vcab"><button type="button" class="pf-circ" id="cfg-voltar" aria-label="Voltar" onclick="cfgVoltar()">${_pfSvg('voltar')}</button><h2 id="cfg-titulo">Configurações</h2></div>
      <nav class="cfg-menu" id="cfg-menu" aria-label="Categorias">
        <input id="cfg-busca68" type="search" autocomplete="off" aria-label="Buscar nas configurações" placeholder="Buscar nas configurações" oninput="cfgFiltrar68()">
        <div id="cfg-vazio68" role="status" hidden>Nenhuma categoria encontrada. Tente “senha”, “vibração” ou “tema”.</div>
        ${_cfgMenuHTML()}</nav>
      ${CFG_SECOES.map(s=>`<section class="cfg-sec" id="cfg-s-${s.k}" hidden><h3 class="cfg-t">${_pfSvg(s.k)}<span>${s.t}</span></h3><div class="cfg-lista" id="cfg-l-${s.k}"></div></section>`).join('')}`;
    wrap.appendChild(cv);
  }
  if(!$('com-vista')){
    const cm = document.createElement('div'); cm.id = 'com-vista'; cm.hidden = true;
    cm.innerHTML = `<div class="pf-vcab"><button type="button" class="pf-circ" aria-label="Voltar ao perfil" onclick="pfVista('pf')">${_pfSvg('voltar')}</button><h2>Comunidade</h2></div><div id="com-corpo"></div>`;
    wrap.appendChild(cm);
  }
  return wrap;
}
// linhas novas das Configurações (opções que existiam escondidas em outros lugares)
function mtModoCarta69(){
  try{ const v = localStorage.getItem('mt_cartas_mov'); if(['sempre','parada'].includes(v)) return v; }catch(e){}
  return 'primeira';
}
function mtAnimaCarta69(){
  return mtMovimentoOk() && !document.documentElement.hasAttribute('data-foco') && mtModoCarta69() !== 'parada';
}
function cartaAtual74(b){
  const m = document.getElementById('modal-back');
  return !!(b && b.isConnected && m && m.classList.contains('on') &&
    document.querySelector('#modal-inner .ct-vira') === b && mtAnimaCarta69());
}
function escalaCarta74(w,h,d){
  return Math.min(2, d || 1, Math.sqrt(1500000 / Math.max(1,w*h)));
}
function mtAbertura69(vista,setas){
  return vista !== '*' && (!vista || (!setas && mtModoCarta69() === 'sempre'));
}
function cfgLinhasNovas(){
  const L = $('cfg-l-aparencia');
  if(L && !$('cfg-cartas69')){
    L.insertAdjacentHTML('beforeend', `<label id="cfg-cartas69"><b>Animação das cartas</b>
      <select aria-label="Animação das cartas"><option value="primeira">Primeira vez por carta</option><option value="sempre">Sempre ao abrir</option><option value="parada">Sem animações</option></select>
      <small>Você pode rever a abertura na carta conquistada. O tema Foco e a opção de reduzir movimento do aparelho desativam os efeitos.</small></label>`);
    const sel = L.querySelector('#cfg-cartas69 select');
    sel.value = mtModoCarta69();
    sel.onchange = () => { try{ localStorage.setItem('mt_cartas_mov',sel.value); }catch(e){ sel.value = mtModoCarta69(); toast('Não foi possível salvar neste aparelho.'); } };
  }
  if(L && !$('cfg-progresso-row')) L.insertAdjacentHTML('beforeend', `<div class="list-row" id="cfg-progresso-row" onclick="openPersonalizarProgresso()"><span>📈</span> <span>Personalizar progresso</span><span id="cfg-progresso-val" class="cfg-val">ordem e blocos ›</span></div>`);
  const S = $('cfg-l-sons');
  if(S && !$('cfg-vibrar-row')) S.insertAdjacentHTML('beforeend', `<label class="pf-toggle-row" id="cfg-vibrar-row"><span><b>Vibrar no fim do descanso</b><small>O celular vibra quando o descanso entre as séries acaba.</small></span><input type="checkbox" onchange="setRestVibrar(this.checked)"></label>`);
  const A = $('cfg-l-assistente');
  if(A && !$('cfg-persona-row')) A.insertAdjacentHTML('beforeend', `<div class="list-row" id="cfg-persona-row" onclick="mtPersonaTela()"><span>💬</span> <span>Personalidade e iniciativa</span><span id="cfg-persona-val" class="cfg-val">›</span></div>
    <p class="cfg-nota" id="cfg-iniciativa-row">As quatro personalidades têm a mesma inteligência: muda só o jeito de falar. Em “Iniciativa” você escolhe sobre o que o assistente pode puxar assunto. O assistente abre pelo botão redondo no canto da tela.</p>`);
  const P = $('cfg-l-privacidade');
  if(P && !$('cfg-social')) P.insertAdjacentHTML('beforeend', `<div id="cfg-social"></div>`);
}
function cfgOrganiza(){
  const wrap = pfEstrutura(); if(!wrap) return;
  cfgLinhasNovas();
  Object.keys(CFG_MAPA).forEach(k=>{
    const lista = $('cfg-l-' + k); if(!lista) return;
    CFG_MAPA[k].forEach(sel=>{ const el = _pfEl(sel); if(el) lista.appendChild(el); });
  });
  PF_FORA.forEach(sel=>{ $('scr-profile').querySelectorAll(sel).forEach(el=>el.classList.add('pf-fora')); });
  // o que sobrar fora das vistas (grupos antigos vazios, rótulos) fica escondido, mas não é apagado
  { const evo = $('evo-perfil'), soc = $('pf-social'); if(evo && soc && evo.previousElementSibling !== soc) soc.after(evo); }
  [...wrap.children].forEach(el=>{ if(['pf-vista','cfg-vista','com-vista'].includes(el.id) || el.classList.contains('brand') || el.id === 'photo-input') return;
    if(el.id === 'pf-body-card' || el.id === 'pf-corpo-sec') return;
    const temAlgo = el.matches('details.pf-grp') ? [...el.querySelectorAll('.list-row,.btn,label')].some(x=>!x.classList.contains('pf-fora')) : !el.matches('.section-lbl,#pf-admin-lbl') && el.textContent.trim();
    if(temAlgo && !el.matches('details.pf-grp')){ $('cfg-l-ajuda').before(el); return; }   // nada some: o que não foi mapeado vai para as Configurações
    el.classList.add('pf-velho');
  });
  // o "Avançado" (começar do zero / excluir) abre direto dentro de Seus dados
  const av = $('cfg-l-dados') && $('cfg-l-dados').querySelector('.pf-av'); if(av) av.classList.add('cfg-av');
  // administração só para quem é
  const adm = !!(state && state.user && state.user.isAdmin);
  const ia = document.querySelector('#cfg-menu [data-k="adm"]'); if(ia) ia.hidden = !adm;
  if(_cfgSec === 'adm' && !adm) _cfgSec = null;
  cfgAplica();
  try{ const t = $('theme-row'); const sp = t && t.querySelectorAll('span')[1]; if(sp && sp.textContent !== 'Tema e cores') sp.textContent = 'Tema e cores'; }catch(e){}
  cfgValores();
}
function cfgValores(){
  try{ const v = $('cfg-vibrar-row'); if(v) v.querySelector('input').checked = typeof restVibrarLigado === 'function' ? restVibrarLigado() : true; }catch(e){}
  try{ const p = $('cfg-persona-val'); if(p && typeof MA_PERSONAS !== 'undefined') p.textContent = MA_PERSONAS[mtPersona()].nome.split(' e ')[0] + ' ›'; }catch(e){}
  try{ const p = $('cfg-progresso-val'); if(p && typeof perfOcultos === 'function'){ const n = perfOcultos().length; p.textContent = n ? `${n} ${n === 1 ? 'bloco oculto' : 'blocos ocultos'} ›` : 'ordem e blocos ›'; } }catch(e){}
}
async function cfgSocial(){
  const box = $('cfg-social'); if(!box) return;
  if(typeof socCarregar !== 'function'){ box.innerHTML = ''; return; }
  await socCarregar();
  if(MTC.desativado){ box.innerHTML = `<p class="cfg-nota">${socFaltaEmail() ? 'Confirme seu e-mail para usar a Comunidade.' : 'A Comunidade não abriu para esta conta agora.'} Nada seu é compartilhado.</p>`; return; }
  if(!MTC.perfil){ box.innerHTML = `<div class="list-row" onclick="socAbrir()"><span>👥</span> <span>Criar perfil na comunidade</span><span class="cfg-val">opcional ›</span></div><p class="cfg-nota">Sem perfil, ninguém encontra você e nada é compartilhado.</p>`; return; }
  box.innerHTML = `<div class="list-row" onclick="socEditarPerfil()"><span>👤</span> <span>Perfil na comunidade</span><span class="cfg-val">@${mtEsc(MTC.perfil.usuario)} ›</span></div>
    <label class="pf-toggle-row"><span><b>Perfil privado</b><small>${MTC.perfil.privado ? 'Só seguidores aprovados por você veem suas publicações.' : 'Qualquer pessoa do app pode ver o que você compartilhar e te seguir sem pedir.'}</small></span><input type="checkbox" id="cfg-privado" ${MTC.perfil.privado ? 'checked' : ''} onchange="socUiPrivado(this)"></label>
    <div class="list-row" onclick="socAbrir('pedidos')"><span>📨</span> <span>Solicitações para seguir</span><span class="cfg-val">›</span></div>
    <div class="list-row" onclick="socAbrir('pessoas')"><span>👥</span> <span>Seguidores e seguindo</span><span class="cfg-val">remover, deixar de seguir ›</span></div>
    <div class="list-row" onclick="socUiBloqueados()"><span>🚫</span> <span>Pessoas bloqueadas</span><span class="cfg-val">›</span></div>
    <p class="cfg-nota">Nada é compartilhado sozinho: só as atividades que você escolher, com o resumo (tempo, séries, km e ritmo). Peso, medidas, fotos, cargas e metas nunca saem do seu aparelho.</p>
    <div class="list-row danger" onclick="socUiSairDaComunidade()"><span>🗑️</span> <span>Apagar meu perfil da comunidade</span></div>`;
}
function cfgRender(){ cfgOrganiza(); cfgSocial(); }
let _cfgSec = null;   // categoria aberta (null = lista de categorias)
// RC 36: de onde a categoria foi aberta. 'pf' = atalho do Perfil (Acesso rápido): o voltar
// leva de volta ao Perfil, não ao menu da engrenagem (antes ia sempre para a engrenagem).
let _cfgOrigem = null;
function cfgAplica(){
  const menu = $('cfg-menu'); if(!menu) return;
  menu.hidden = !!_cfgSec;
  if(!menu.hidden) cfgFiltrar68();
  CFG_SECOES.forEach(s=>{ const el = $('cfg-s-' + s.k); if(el) el.hidden = _cfgSec !== s.k; });
  const sec = CFG_SECOES.find(s=>s.k === _cfgSec);
  const t = $('cfg-titulo'); if(t) t.textContent = sec ? sec.t : 'Configurações';
  const v = $('cfg-voltar'); if(v) v.setAttribute('aria-label', sec && _cfgOrigem !== 'pf' ? 'Voltar às configurações' : 'Voltar ao perfil');
  const cv = $('cfg-vista'); if(cv) cv.dataset.sec = _cfgSec || '';
}
function _cfgTopo(){ try{ window.scrollTo({ top:0, behavior:'instant' }); }catch(e){ window.scrollTo(0, 0); } }
// abre uma categoria (com registro no histórico: o voltar do Android volta para a lista)
function cfgIr(k, semHistorico, origem){
  if(!CFG_SECOES.some(s=>s.k === k)) return;
  _cfgOrigem = origem === 'pf' ? 'pf' : null;
  if(_pfVistaAtual !== 'cfg') pfVista('cfg');
  _cfgSec = k; cfgAplica(); _cfgTopo();
  if(!semHistorico) try{ if(history.state && history.state.cfgSec) history.replaceState({ mtPfVista:'cfg', cfgSec:k }, ''); else history.pushState({ mtPfVista:'cfg', cfgSec:k }, ''); }catch(e){}
}
function cfgMenu(){ _cfgSec = null; cfgAplica(); _cfgTopo(); }
// seta do topo: dentro de uma categoria volta para a lista; na lista volta para o Perfil
function cfgVoltar(){
  if(_cfgSec && _cfgOrigem === 'pf'){ _cfgOrigem = null; pfVista('pf'); return; }
  if(_cfgSec){ if(history.state && history.state.cfgSec) history.back(); else cfgMenu(); return; }
  pfVista('pf');
}
window.addEventListener('popstate', ()=>{
  if(_pfVistaAtual !== 'cfg') return;
  const back = $('modal-back'); if(back && back.classList.contains('on')) return;     // janela aberta: a janela fecha primeiro
  const st = history.state || {};
  if(st.mtPfVista === 'cfg' && st.cfgSec){ if(st.cfgSec !== _cfgSec){ _cfgSec = st.cfgSec; cfgAplica(); _cfgTopo(); } }
  else if(_cfgSec && _cfgOrigem === 'pf'){ _cfgOrigem = null; pfVista('pf'); }   // RC 36: veio do Perfil, volta ao Perfil
  else if(_cfgSec){ cfgMenu(); }
});

// ---------------- vistas ----------------
let _pfVistaAtual = 'pf';
function pfVista(v){
  pfEstrutura();
  const scr = $('scr-profile'); if(!scr) return;
  if((state.ui||{}).tab !== 'profile'){ window.__pfVistaPendente = v; goTab('profile'); window.__pfVistaPendente = null; }
  const antes = _pfVistaAtual; _pfVistaAtual = v;
  scr.dataset.vista = v;
  $('pf-vista').hidden = v !== 'pf'; $('cfg-vista').hidden = v !== 'cfg'; $('com-vista').hidden = v !== 'com';
  document.documentElement.classList.toggle('pf-subvista', v !== 'pf');
  if(v === 'cfg'){ if(antes !== 'cfg'){ _cfgSec = null; const busca = $('cfg-busca68'); if(busca) busca.value = ''; } cfgRender(); cfgAplica(); }
  if(v === 'pf') try{ pfRenderSocial(); }catch(e){}
  try{ window.scrollTo({ top:0, behavior:'instant' }); }catch(e){ window.scrollTo(0, 0); }
  // Voltar do Android: um registro no histórico para cada vista aberta
  try{ if(v !== 'pf' && !(history.state && history.state.mtPfVista)) history.pushState({ mtPfVista:v }, ''); else if(v !== 'pf') history.replaceState({ mtPfVista:v }, ''); else if(antes !== 'pf' && history.state && history.state.mtPfVista && !window.__pfVoltando) history.go(history.state.cfgSec ? -2 : -1); }catch(e){}
}
window.addEventListener('popstate', ()=>{
  if(_pfVistaAtual === 'pf') return;
  const back = $('modal-back'); if(back && back.classList.contains('on')) return;     // janela aberta: a janela fecha primeiro
  if(history.state && history.state.mtPfVista) return;                               // ainda dentro de uma vista
  window.__pfVoltando = true; try{ pfVista('pf'); } finally { window.__pfVoltando = false; }
});
// tocar na aba Perfil sempre leva ao Perfil (não à última vista aberta)
document.addEventListener('click', e=>{
  const t = e.target.closest && e.target.closest('.tab[data-tab="profile"]'); if(!t) return;
  if(_pfVistaAtual !== 'pf') setTimeout(()=>pfVista('pf'), 0);
}, true);
mtGancho('goTab', { depois(t){
  if(t !== 'profile' && _pfVistaAtual !== 'pf'){ _pfVistaAtual = 'pf'; const scr = $('scr-profile'); if(scr) scr.dataset.vista = 'pf'; ['cfg-vista','com-vista'].forEach(id=>{ const e = $(id); if(e) e.hidden = true; }); const pv = $('pf-vista'); if(pv) pv.hidden = false; document.documentElement.classList.remove('pf-subvista'); }
}});

// ---------------- Perfil: comunidade em números ----------------
async function pfRenderSocial(forcar){
  const box = $('pf-social'); if(!box) return;
  const btBadge = $('pf-bt-com-n');
  if(typeof socCarregar !== 'function'){ box.innerHTML = ''; return; }
  const pr = await socCarregar(forcar);
  const num = (n, l, aba)=>`<button type="button" class="pf-num" onclick="socAbrir('${aba}')"><b>${n}</b><small>${l}</small></button>`;
  const botoes = `<div class="pf-bts"><button type="button" class="btn btn-ghost" onclick="openModal('edit-profile')">Editar perfil</button><button type="button" class="btn btn-ghost" onclick="socAbrir('feed')">Comunidade</button></div>`;
  if(MTC.desativado || !pr){
    box.innerHTML = `<button type="button" class="pf-convite" onclick="socAbrir('feed')">${_pfSvg('gente')}<span><b>Comunidade</b><small>${MTC.desativado ? 'ainda não ativada no servidor' : 'siga família e amigos · você escolhe o que compartilhar'}</small></span>${_pfSvg('seta')}</button>
      <div class="pf-bts pf-bts-1"><button type="button" class="btn btn-ghost" onclick="openModal('edit-profile')">Editar perfil</button></div>`;
    if(btBadge) btBadge.hidden = true; return;
  }
  let L = MTC._listas; try{ L = await socListas(forcar); }catch(e){}
  L = L || { meus:0, seguidores:[], seguindo:[], pend:[] };
  box.innerHTML = `<div class="pf-nums">${num(L.meus, L.meus === 1 ? 'publicação' : 'publicações', 'feed')}${num(L.seguidores.length, L.seguidores.length === 1 ? 'seguidor' : 'seguidores', 'pessoas')}${num(L.seguindo.length, 'seguindo', 'pessoas')}</div>
    <div class="pf-arroba">@${mtEsc(pr.usuario)}${pr.privado ? ` · ${_pfSvg('privacidade', 'pf-ic pf-ic-s')} privado` : ''}</div>${botoes}`;
  if(btBadge){ btBadge.hidden = !L.pend.length; btBadge.textContent = L.pend.length || ''; }
}
mtGancho('renderProfile', { depois(){
  try{ cfgOrganiza(); }catch(e){ console.log('configurações (organizar):', e); }
  // a comunidade só é consultada com o Perfil na tela (o Progresso também redesenha o cartão do peso pelo renderProfile)
  try{ if((state.ui||{}).tab === 'profile'){ if(_pfVistaAtual === 'pf') pfRenderSocial(); if(_pfVistaAtual === 'cfg') cfgSocial(); } }catch(e){}
  try{ pfCorpoMove(); }catch(e){}
}});

// ---------------- Progresso: bloco "Peso e corpo" ----------------
// O cartão é o MESMO (#pf-body-card, preenchido pelo renderProfile de sempre); só mora em Progresso agora.
function pfCorpoMove(){
  const wrap = document.querySelector('#scr-perf .wrap'); const card = $('pf-body-card'); if(!wrap || !card) return;
  let sec = $('pf-corpo-sec');
  if(!sec){ sec = document.createElement('section'); sec.id = 'pf-corpo-sec'; sec.innerHTML = `<div class="section-lbl pf-corpo-t">Peso e corpo</div>`; wrap.appendChild(sec); }
  if(card.parentNode !== sec) sec.appendChild(card);
  if(!$('pf-corpo-pesagens')){ const f = [...card.querySelectorAll('button')].find(b=>/Fotos de evolução/.test(b.textContent)); const b = document.createElement('button'); b.type = 'button'; b.id = 'pf-corpo-pesagens'; b.className = 'btn btn-ghost btn-block'; b.style.marginTop = '8px'; b.setAttribute('onclick', 'openWeightHistory()'); b.textContent = 'Ver todas as pesagens'; (f ? f.before(b) : card.appendChild(b)); }
  // meta de peso: o mesmo cartão (#meta-peso) logo depois de "Registrar peso hoje"
  try{
    const bt = [...card.querySelectorAll('button')].find(b=>/Registrar peso hoje/.test(b.textContent));
    if(bt && typeof mtMetaPesoHTML === 'function'){ let el = $('meta-peso'); if(!el){ el = document.createElement('div'); el.id = 'meta-peso'; } el.innerHTML = mtMetaPesoHTML(); if(el.previousElementSibling !== bt) bt.after(el); }
  }catch(e){ console.log('meta de peso (progresso):', e); }
}
function pfCorpoAtualiza(){ try{ renderProfile(); }catch(e){} try{ pfCorpoMove(); }catch(e){} }
function pfIrCorpo(){ goTab('perf'); setTimeout(()=>{ pfCorpoAtualiza(); const s = $('pf-corpo-sec'); if(s) s.scrollIntoView({ behavior:'smooth', block:'start' }); }, 120); }
try{
  if(typeof PERF_BLOCOS !== 'undefined' && !PERF_BLOCOS.some(b=>b.k === 'corpo')){
    const i = PERF_BLOCOS.findIndex(b=>b.k === 'evolucao');
    PERF_BLOCOS.splice(i >= 0 ? i + 1 : PERF_BLOCOS.length, 0, { k:'corpo', nome:'Peso e corpo', desc:'peso, IMC, meta de peso, pesagens e fotos', sel:['#pf-corpo-sec'] });
    if(typeof PERF_PADRAO !== 'undefined') PERF_PADRAO.splice(0, PERF_PADRAO.length, ...PERF_BLOCOS.map(b=>b.k));
  }
}catch(e){}
if(typeof window.renderPerf === 'function') mtGancho('renderPerf', { depois(){ mtLogo(pfCorpoAtualiza, 0); } });
mtGancho('goTab', { depois(t){ if(t === 'perf') mtLogo(pfCorpoAtualiza, 30); } });
mtGancho('closeModal', { depois(){ if((state.ui||{}).tab === 'perf') mtLogo(pfCorpoAtualiza, 30); } });
// registrar o peso a partir do Progresso continua no Progresso (antes ia para o Perfil)
(function(){ const _sw = window.saveWeight; if(typeof _sw !== 'function') return;
  window.saveWeight = function(){ const aba = (state.ui||{}).tab; const r = _sw.apply(this, arguments); if(aba === 'perf' || aba === 'home'){ try{ goTab(aba); }catch(e){} } return r; };
})();
// "Suas metas" (Progresso) lista as metas de desempenho; a de peso fica no bloco "Peso e corpo", logo abaixo
(function(){ const _c = window.mdCartaoHTML; if(typeof _c !== 'function') return;
  window.mdCartaoHTML = function(){ const o = window.mdItens; window.mdItens = function(){ return o.apply(this, arguments).filter(x=>!x.peso); }; try{ return _c.apply(this, arguments); } finally { window.mdItens = o; } };
})();
// atalhos de peso do Início levam ao bloco no Progresso (antes: Perfil)
mtGancho('renderHome', { depois(){ try{ document.querySelectorAll('#scr-home [onclick="goTab(\'profile\')"]').forEach(b=>{ if(/peso|meta/i.test(b.textContent)) b.setAttribute('onclick', 'pfIrCorpo()'); }); }catch(e){} } });
(function(){ const _l = window._mdLinha; if(typeof _l !== 'function') return; window._mdLinha = function(){ return String(_l.apply(this, arguments)).replace(`onclick="goTab('profile')"`, 'onclick="pfIrCorpo()"'); }; })();

(function(){ if(document.getElementById('rc292-pf-css')) return; const s = document.createElement('style'); s.id = 'rc292-pf-css';
s.textContent = `
.pf-ic{width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:1.9;stroke-linecap:round;stroke-linejoin:round;flex:0 0 auto}
.pf-ic-s{width:13px;height:13px;vertical-align:-2px}
#scr-profile .brand{position:relative}
.pf-topo-ac{margin-left:auto;display:flex;gap:8px}
.pf-circ{position:relative;width:42px;height:42px;border-radius:50%;border:1px solid var(--border);background:var(--surface);color:var(--text);display:grid;place-items:center;cursor:pointer;flex:0 0 auto}
.pf-circ:active{transform:scale(.94)}
.pf-badge{position:absolute;top:-3px;right:-3px;min-width:18px;height:18px;padding:0 4px;border-radius:99px;background:var(--danger);color:#fff;font-size:12px;font-style:normal;font-weight:800;line-height:18px;text-align:center;box-sizing:border-box}
#scr-profile .pf-velho,#scr-profile .pf-fora,#scr-profile [hidden]{display:none!important}
#scr-profile .wrap > .card-info{display:none}
html.pf-subvista #scr-profile .wrap > .brand{display:none}
.pf-vcab{display:flex;align-items:center;gap:12px;margin:0 0 14px}.pf-vcab h2{margin:0;font-size:24px}
#pf-social{margin:2px 0 12px}
.pf-nums{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin:10px 0 6px}
.pf-num{background:none;border:0;color:var(--text);display:flex;flex-direction:column;align-items:center;padding:6px 0;cursor:pointer;font:inherit}
.pf-num b{font-size:20px;font-weight:800;font-variant-numeric:tabular-nums}.pf-num small{font-size:12px;color:var(--text-dim)}
.pf-arroba{text-align:center;font-size:12px;color:var(--text-dim);margin:-2px 0 6px}
.pf-bts{display:grid;grid-template-columns:1fr 1fr;gap:8px}.pf-bts-1{grid-template-columns:1fr}
.pf-convite{display:flex;align-items:center;gap:12px;width:100%;margin:8px 0 10px;padding:12px 14px;border-radius:16px;border:1px solid var(--border);background:var(--surface);color:var(--text);font:inherit;text-align:left;cursor:pointer}
.pf-convite>span{flex:1;display:flex;flex-direction:column}.pf-convite small{color:var(--text-dim);font-size:12px}.pf-convite>.pf-ic:first-child{color:var(--primary)}
html.pf-subvista #ma-fab,html.pf-subvista #fab-bubble{display:none!important}
#scr-profile #cfg-vista,#scr-profile #com-vista{padding-bottom:40px}.pf-bts .btn{padding:10px 8px;font-size:13px;width:100%}
/* RC 30.2: lista de categorias em grupos (estilo das Configurações do Android) */
.cfg-menu{display:flex;flex-direction:column;gap:14px;margin:0 0 8px}
.cfg-grupo{display:flex;flex-direction:column;gap:2px}
.cfg-item{display:flex;align-items:center;gap:14px;width:100%;padding:14px 14px 14px 12px;border:0;border-radius:6px;background:var(--surface);color:var(--text);font:inherit;text-align:left;cursor:pointer;min-height:64px;box-sizing:border-box}
.cfg-grupo > .cfg-item:not([hidden]):first-child,.cfg-grupo > .cfg-item:first-of-type{border-top-left-radius:22px;border-top-right-radius:22px}
.cfg-grupo > .cfg-item:last-child{border-bottom-left-radius:22px;border-bottom-right-radius:22px}
.cfg-item:active{filter:brightness(.94)}
[data-theme="amoled"] .cfg-item{background:#141414}
.cfg-item:focus-visible{outline:2px solid var(--primary);outline-offset:2px}
.cfg-bola{width:40px;height:40px;border-radius:50%;display:grid;place-items:center;flex:0 0 auto;color:#fff}
.cfg-bola .pf-ic{width:21px;height:21px;stroke:#fff}
.cfg-txt{flex:1;min-width:0;display:flex;flex-direction:column;gap:2px}
.cfg-txt b{font-size:16px;font-weight:600;line-height:1.25}
.cfg-txt small{font-size:13px;color:var(--text-dim);line-height:1.35}
.cfg-seta{width:18px;height:18px;color:var(--text-mute);flex:0 0 auto}
.cfg-grupo:not(:has(.cfg-item:not([hidden]))){display:none}
#cfg-vista[data-sec] .cfg-sec > .cfg-t{display:none}
#cfg-vista .cfg-sec{margin-top:2px}
.cfg-sec{margin:0 0 16px;scroll-margin-top:12px}
.cfg-t{display:flex;align-items:center;gap:8px;margin:0 0 8px 4px;font-size:13px;letter-spacing:.06em;text-transform:uppercase;color:var(--primary);font-weight:800}
.cfg-t .pf-ic{width:17px;height:17px}
.cfg-lista{border:1px solid var(--border);background:var(--surface);border-radius:16px;overflow:hidden}
.cfg-lista:empty{display:none}
.cfg-lista > .list-row,.cfg-lista > .pf-toggle-row,.cfg-lista > label,.cfg-lista #cfg-social > .list-row,.cfg-lista #cfg-social > label{margin:0!important;border:0!important;border-radius:0!important;border-bottom:1px solid var(--border)!important;background:transparent!important;min-height:52px;box-sizing:border-box}
.cfg-lista > .btn{display:flex;width:100%;margin:0!important;border:0!important;border-radius:0!important;border-bottom:1px solid var(--border)!important;background:transparent!important;justify-content:flex-start;text-align:left;padding:14px 16px;min-height:52px;color:var(--text)!important;font-weight:600}
.cfg-lista > :last-child,.cfg-lista #cfg-social > :last-child{border-bottom:0!important}
.cfg-lista > .card,.cfg-lista > .mod-current{margin:10px!important;border-radius:16px}
.cfg-lista > .section-lbl{margin:12px 16px 4px!important}
.cfg-val{margin-left:auto;color:var(--text-mute);font-size:12px;text-align:right}
.cfg-nota{margin:0;padding:10px 16px 12px;font-size:12px;color:var(--text-dim);line-height:1.5;border-bottom:1px solid var(--border)}
.cfg-lista .pf-av.cfg-av{padding:0;margin:0;border:0}
.cfg-lista .pf-av.cfg-av > summary{padding:14px 16px;cursor:pointer}
.cfg-lista .pf-ajuda{padding:12px 16px;margin:0;border-bottom:1px solid var(--border)}
#cfg-l-ajuda > div:last-child{border-bottom:0;padding:12px 16px;margin:0!important;text-align:left!important}
#pf-corpo-sec #pf-weight-chart-slot,#pf-corpo-sec .tapdica{display:none}
#pf-corpo-sec .pf-corpo-t{margin-top:18px}
#home-personalizar,#perf-personalizar{display:none!important}
html.mt-desk #scr-profile .wrap{column-count:1!important;max-width:780px}
@media (max-width:370px){ .cfg-item{gap:12px;padding:12px 10px} .cfg-bola{width:36px;height:36px} .cfg-txt b{font-size:16px} .cfg-txt small{font-size:12px} }`;
document.head.appendChild(s); })();
Object.assign(window, { pfVista, pfEstrutura, cfgOrganiza, cfgRender, cfgIr, cfgMenu, cfgVoltar, cfgAplica, cfgSocial, pfRenderSocial, pfCorpoMove, pfCorpoAtualiza, pfIrCorpo });
