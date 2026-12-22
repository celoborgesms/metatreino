// =====================================================================
// 9993. RC 25 — nova coleção de avatares (ilustração vetorial com volume)
// ---------------------------------------------------------------------
// 24 avatares desenhados em SVG (nada de imagem baixada; leve, nítido em qualquer tela e em qualquer tema, porque
// cada um tem o próprio fundo). Variedade: masculino, feminino e neutro; 6 tons de pele; 13 cortes e penteados
// (inclusive crespo, black power, tranças, careca e lenço); barba cheia e por fazer; óculos, fone, faixa e boné;
// camiseta, regata e jaqueta. Luz vinda da esquerda (rosto e roupa com degradê), olhos com íris e brilho.
// Regras: ninguém perde a escolha — os 18 avatares antigos continuam valendo e aparecem em "Clássicos" na
// mesma tela; a foto continua como antes; a escolha fica em profile.avatar (vai para a nuvem como já ia).
// =====================================================================
const AVN_PELE = [['#f7dcc8','#e3b89d'],['#eec4a4','#d6a07c'],['#dba57f','#bf855f'],['#bd8159','#9b6340'],['#8f5c3d','#72452b'],['#603b27','#47291a']];
const AVN_CAB = { preto:'#1f1a17', castanho:'#4a2f22', ruivo:'#a24b25', loiro:'#d5ad68', grisalho:'#a9a6a2', mel:'#7a5230' };
const AVN_FUNDO = { verde:['#2f7d5b','#163f2e'], ouro:['#d8b46e','#8f6a2c'], azul:['#4d7fb3','#22415f'], vinho:['#a0475a','#55212d'], areia:['#e2cfae','#a88f68'], grafite:['#5d6670','#2b3036'], lilas:['#8f78c0','#463469'], coral:['#e48a6c','#8e4130'] };
// id, g (m/f/n), p (pele), h (cabelo), c (cor), b (barba: cheia/curta), a (acessório), r (roupa), rc (cor da roupa), f (fundo)
const AVATARES_NOVOS = [
  { id:'v01', g:'m', p:1, h:'curto',    c:'castanho', b:'curta', r:'cam', rc:'#2f6f52', f:'ouro' },
  { id:'v02', g:'f', p:0, h:'rabo',     c:'loiro',    a:'faixa', r:'reg', rc:'#c9566b', f:'verde' },
  { id:'v03', g:'m', p:4, h:'raspado',  c:'preto',    b:'cheia', r:'jaq', rc:'#26313b', f:'ouro' },
  { id:'v04', g:'f', p:5, h:'afro',     c:'preto',    r:'cam', rc:'#d8b46e', f:'verde' },
  { id:'v05', g:'m', p:2, h:'topete',   c:'preto',    r:'cam', rc:'#3a5d8f', f:'areia' },
  { id:'v06', g:'f', p:2, h:'longo',    c:'castanho', r:'jaq', rc:'#2f6f52', f:'coral' },
  { id:'v07', g:'m', p:0, h:'careca',   c:'castanho', b:'cheia', a:'oculos', r:'cam', rc:'#1e2a24', f:'azul' },
  { id:'v08', g:'f', p:3, h:'trancas',  c:'preto',    a:'fone', r:'reg', rc:'#2b3a55', f:'ouro' },
  { id:'v09', g:'n', p:1, h:'chanel',   c:'ruivo',    a:'oculos', r:'cam', rc:'#3d4a43', f:'verde' },
  { id:'v10', g:'m', p:5, h:'crespo',   c:'preto',    b:'curta', a:'fone', r:'reg', rc:'#c9a45c', f:'grafite' },
  { id:'v11', g:'f', p:1, h:'coque',    c:'mel',      r:'reg', rc:'#2f6f52', f:'lilas' },
  { id:'v12', g:'m', p:3, h:'bone',     c:'preto',    b:'curta', a:'bone', r:'cam', rc:'#b8473c', f:'verde' },
  { id:'v13', g:'f', p:4, h:'lenco',    c:'#2f6f52',  r:'jaq', rc:'#1f2d27', f:'areia' },
  { id:'v14', g:'m', p:2, h:'cacheado', c:'castanho', r:'cam', rc:'#4f6fa0', f:'coral' },
  { id:'v15', g:'f', p:0, h:'chanel',   c:'preto',    r:'jaq', rc:'#8f3b4f', f:'azul' },
  { id:'v16', g:'m', p:1, h:'curto',    c:'grisalho', b:'cheia', r:'jaq', rc:'#2a3440', f:'ouro' },
  { id:'v17', g:'f', p:2, h:'cacheado', c:'preto',    a:'faixa', r:'reg', rc:'#2f6f52', f:'vinho' },
  { id:'v18', g:'n', p:3, h:'raspado',  c:'mel',      a:'fone', r:'jaq', rc:'#3b4651', f:'verde' },
  { id:'v19', g:'f', p:4, h:'rabo',     c:'preto',    r:'cam', rc:'#c9a45c', f:'grafite' },
  { id:'v20', g:'m', p:0, h:'topete',   c:'ruivo',    b:'curta', r:'reg', rc:'#2f4f7a', f:'areia' },
  { id:'v21', g:'f', p:5, h:'coque',    c:'preto',    a:'oculos', r:'jaq', rc:'#2f6f52', f:'ouro' },
  { id:'v22', g:'m', p:4, h:'curto',    c:'preto',    r:'cam', rc:'#e0e4e1', f:'vinho' },
  { id:'v23', g:'f', p:1, h:'longo',    c:'loiro',    a:'fone', r:'cam', rc:'#26313b', f:'verde' },
  { id:'v24', g:'n', p:2, h:'careca',   c:'preto',    a:'oculos', r:'jaq', rc:'#5a4636', f:'lilas' }
];
const AVN_POR_ID = {}; AVATARES_NOVOS.forEach(a=>AVN_POR_ID[a.id] = a);
const AVN_NOME_CAB = { curto:'cabelo curto', topete:'topete', raspado:'cabelo raspado', careca:'careca', afro:'black power', crespo:'cabelo crespo curto', cacheado:'cabelo cacheado', longo:'cabelo longo', rabo:'rabo de cavalo', coque:'coque', trancas:'tranças', chanel:'cabelo chanel', lenco:'lenço', bone:'boné' };
const AVN_NOME_ACE = { oculos:'óculos', fone:'fone de ouvido', faixa:'faixa', bone:'boné' };
function mtAvatarNovoRotulo(a){
  const g = a.g === 'f' ? 'Mulher' : a.g === 'm' ? 'Homem' : 'Pessoa';
  return [g, AVN_NOME_CAB[a.h], a.b === 'cheia' ? 'barba' : a.b === 'curta' ? 'barba por fazer' : '', a.a && a.a !== a.h ? AVN_NOME_ACE[a.a] : ''].filter(Boolean).join(', ');
}
let _avnSeq = 0;
function _escurece(hex, f){ const n = parseInt(hex.slice(1), 16); const c = s=>Math.max(0, Math.min(255, Math.round(((n >> s) & 255) * f))); return '#' + [16, 8, 0].map(s=>c(s).toString(16).padStart(2, '0')).join(''); }
function mtAvatarNovoSvg(id){
  const a = AVN_POR_ID[id]; if(!a) return '';
  const u = 'avn' + (++_avnSeq) + id; const [pele, sombra] = AVN_PELE[a.p] || AVN_PELE[0];
  const cab = AVN_CAB[a.c] || a.c, cabL = _escurece(cab, 1.35), cabD = _escurece(cab, .72);
  const [f1, f2] = AVN_FUNDO[a.f] || AVN_FUNDO.verde; const rc = a.rc, rcD = _escurece(rc, .7);
  const defs = `<defs>
    <radialGradient id="${u}b" cx=".35" cy=".3" r=".85"><stop offset="0" stop-color="${f1}"/><stop offset="1" stop-color="${f2}"/></radialGradient>
    <radialGradient id="${u}r" cx=".38" cy=".36" r=".72"><stop offset=".55" stop-color="${pele}"/><stop offset="1" stop-color="${sombra}"/></radialGradient>
    <linearGradient id="${u}c" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${_escurece(rc, 1.12)}"/><stop offset="1" stop-color="${rcD}"/></linearGradient>
    <linearGradient id="${u}h" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${cabL}"/><stop offset=".55" stop-color="${cab}"/><stop offset="1" stop-color="${cabD}"/></linearGradient>
    <clipPath id="${u}k"><circle cx="32" cy="32" r="32"/></clipPath></defs>`;
  const H = `url(#${u}h)`;
  let atras = '', frente = '', topo = '';
  switch(a.h){
    case 'curto': frente = `<path d="M21.3 27C20.5 16 26 13 32 13c7 0 11.6 3.8 10.7 14-.9-4.5-2.7-7-5.7-7.8-4 1.8-10 1.8-13.5 1.3-1.2 1.5-1.9 4-2.2 6.5z" fill="${H}"/>`; break;
    case 'topete': frente = `<path d="M21.3 26.5C20.5 15.5 26 11.5 33 11.5c7 0 11 4.5 9.7 15-1.2-4.5-3.2-6.5-6.7-7.2-5 1-10 .7-13 .2-1 2-1.5 4.5-1.7 7z" fill="${H}"/><path d="M24 16.5c3-6.5 13-7.5 17-2-4-1.4-10-1-17 2z" fill="${cabL}" opacity=".75"/>`; break;
    case 'raspado': frente = `<path d="M21.4 26C21 17 26 13.8 32 13.8S43 17 42.6 26c-2.6-4.5-6.1-6.4-10.6-6.4S24 21.5 21.4 26z" fill="${cab}" opacity=".82"/>`; break;
    case 'careca': topo = `<ellipse cx="27.5" cy="18.5" rx="4" ry="2" fill="#fff" opacity=".22" transform="rotate(-20 27.5 18.5)"/>`; break;
    case 'afro': atras = `<circle cx="32" cy="22" r="16" fill="${H}"/><circle cx="18.5" cy="27" r="5" fill="${cab}"/><circle cx="45.5" cy="27" r="5" fill="${cabD}"/>`;
      frente = `<path d="M21.5 25.5c.5-6 4.5-8 10.5-8s10 2 10.5 8c-2.5-4-6.5-5-10.5-5s-8 1-10.5 5z" fill="${cab}"/>`; break;
    case 'crespo': frente = `<path d="M20.8 26.5c-.8-9.5 4.2-14.3 11.2-14.3s12 4.8 11.2 14.3c-1.5-4.2-4-6.4-6.4-6.9-3.2 1.1-6.4 1.1-9.6 0-2.4.5-4.9 2.7-6.4 6.9z" fill="${H}"/><path d="M22 18c2-4 6-5.8 10-5.8s8 1.8 10 5.8" stroke="${cabL}" stroke-width=".8" stroke-dasharray=".1 1.6" stroke-linecap="round" fill="none" opacity=".7"/>`; break;
    case 'cacheado': atras = [[19.5,22,5],[22,15.5,5],[28,11.5,5.2],[35,11,5.2],[41.5,14.5,5],[44.5,21,5],[19,29,4.4],[45,28.5,4.4],[19.8,35,3.8],[44.4,35,3.8]].map(([x,y,r],i)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${i%2 ? cab : H}"/>`).join('');
      frente = [[24,19.5,3.4],[29,17.5,3.4],[35,17.5,3.4],[40,19.5,3.4]].map(([x,y,r])=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${H}"/>`).join(''); break;
    case 'longo': atras = `<path d="M19.5 27c0-12 5.5-15.5 12.5-15.5S44.5 15 44.5 27l.6 19c-3 2-6 1.5-7.1.5V30H26v16.5c-1 1-4 1.5-7.1-.5z" fill="${H}"/>`;
      frente = `<path d="M21.3 27c-.3-10 4.7-14.5 11.2-14.5S43.3 17 42.7 27c-1.7-6-5.7-8.5-11.7-8.8-3 2.3-6.5 5.3-9.7 8.8z" fill="${H}"/>`; break;
    case 'rabo': atras = `<path d="M40.5 17.5c8 0 9.5 12.5 5 23.5-1-7.5-2.3-14.5-5.5-18.5z" fill="${H}"/>`;
      frente = `<path d="M21.3 26.5C21 16.5 26 13 32 13s11 3.5 10.7 13.5c-2.2-6-6.2-7.9-10.7-7.9s-8.5 1.9-10.7 7.9z" fill="${H}"/><circle cx="41.8" cy="18.6" r="1.6" fill="${rc}"/>`; break;
    case 'coque': atras = `<circle cx="32" cy="10" r="5.8" fill="${H}"/>`;
      frente = `<path d="M21.3 26.5C21 16.5 26 13 32 13s11 3.5 10.7 13.5c-2.2-6-6.2-7.9-10.7-7.9s-8.5 1.9-10.7 7.9z" fill="${H}"/><path d="M27.5 13.6h9" stroke="${rc}" stroke-width="1.6" stroke-linecap="round"/>`; break;
    case 'trancas': atras = `<path d="M19.8 27c0-12 5.2-15.5 12.2-15.5S44.2 15 44.2 27v20.5H39V30H25v17.5h-5.2z" fill="${H}"/><path d="M21.2 31v15M23.4 31v15M40.6 31v15M42.8 31v15" stroke="${cabL}" stroke-width=".7" stroke-dasharray="1.2 1.2" opacity=".6"/>`;
      frente = `<path d="M21.3 26.5C21 17 26 12.8 32 12.8s11 4.2 10.7 13.7c-2.2-5.6-5.9-8-10.7-8s-8.5 2.4-10.7 8z" fill="${H}"/>`; break;
    case 'chanel': atras = `<path d="M19.5 27c0-12 5.5-15.5 12.5-15.5S44.5 15 44.5 27v11c-2.5 1.5-4.5 1-5.5 0v-8H25v8c-1 1-3 1.5-5.5 0z" fill="${H}"/>`;
      frente = `<path d="M21.3 25.5C21 16.3 26 12.6 32 12.6s11 3.7 10.7 12.9c-2.7-2-6.7-2.5-10.7-2.5s-8 .5-10.7 2.5z" fill="${H}"/>`; break;
    case 'lenco': atras = `<path d="M17.5 30c0-14 6.5-19.5 14.5-19.5S46.5 16 46.5 30v14c0 4-4.5 7-14.5 7s-14.5-3-14.5-7z" fill="${H}"/>`;
      topo = `<path d="M21.2 24.5c3-6.5 7-8.6 10.8-8.6s7.8 2.1 10.8 8.6" stroke="${cabD}" stroke-width="1.1" fill="none" opacity=".6"/>`; break;
    case 'bone': frente = `<path d="M21.3 27c-.4-3 .1-5 1-6.5h19.4c.9 1.5 1.4 3.5 1 6.5-1-2.6-2.4-4-4-4.5H25.3c-1.6.5-3 1.9-4 4.5z" fill="${cab}"/>`; break;
  }
  // acessórios por cima (boné, faixa, fone, óculos)
  let ace = '';
  if(a.a === 'bone') ace = `<path d="M20.6 23.5c0-8.5 5.2-11.8 11.4-11.8s11.4 3.3 11.4 11.8z" fill="${rc}"/><path d="M20.6 23.5c0-8.5 5.2-11.8 11.4-11.8" stroke="#fff" stroke-opacity=".18" stroke-width="1.2" fill="none"/><path d="M19.3 23.6Q32 29.5 44.7 23.6q-12.7 1.9-25.4 0z" fill="${rcD}"/><circle cx="32" cy="12" r="1" fill="${rcD}"/>`;
  if(a.a === 'faixa') ace = `<path d="M21.1 22.8c3.8-3 18-3 21.8 0l-.2 2.6c-3.6-2.7-17.8-2.7-21.4 0z" fill="${rc === '#e0e4e1' ? '#c9a45c' : '#f1f1ee'}"/><path d="M21.1 22.8c3.8-3 18-3 21.8 0" stroke="${rc}" stroke-width=".9" fill="none"/>`;
  if(a.a === 'fone') ace = `<path d="M20.3 28C19.8 14 44.2 14 43.7 28" stroke="#1c1f22" stroke-width="2.2" fill="none"/><rect x="17.9" y="24.8" width="4.8" height="8.6" rx="2.2" fill="#1c1f22"/><rect x="41.3" y="24.8" width="4.8" height="8.6" rx="2.2" fill="#1c1f22"/><rect x="18.7" y="26" width="1.3" height="6" rx=".6" fill="#c9a45c"/>`;
  if(a.a === 'oculos') ace = `<g fill="#fff" fill-opacity=".14" stroke="#16181a" stroke-width="1.05"><rect x="24.2" y="26.6" width="6.4" height="4.6" rx="1.8"/><rect x="33.4" y="26.6" width="6.4" height="4.6" rx="1.8"/></g><path d="M30.6 28.2q1.4-.9 2.8 0M24.2 28h-2.6M39.8 28h2.6" stroke="#16181a" stroke-width="1" fill="none"/>`;
  // corpo: camiseta, regata ou jaqueta
  let corpo = `<path d="M8 64c0-12.5 10-19 24-19s24 6.5 24 19z" fill="url(#${u}c)"/>`;
  if(a.r === 'cam') corpo += `<path d="M26.3 45.4q5.7 5.4 11.4 0" fill="${sombra}"/><path d="M26.3 45.4q5.7 5.4 11.4 0" stroke="${rcD}" stroke-width="1.2" fill="none"/>`;
  if(a.r === 'reg') corpo = `<path d="M8 64c0-12.5 10-19 24-19s24 6.5 24 19z" fill="${sombra}"/><path d="M15.5 64c1-8 4.5-13.5 9-16.5 2.5 4 4.5 5.5 7.5 5.5s5-1.5 7.5-5.5c4.5 3 8 8.5 9 16.5z" fill="url(#${u}c)"/>`;
  if(a.r === 'jaq') corpo += `<path d="M27 45.3l5 6.2 5-6.2" fill="${_escurece(rc, 1.35)}"/><path d="M32 51.5V64" stroke="#fff" stroke-opacity=".35" stroke-width=".9"/><path d="M27 45.3l5 6.2 5-6.2" stroke="${rcD}" stroke-width="1.1" fill="none"/><path d="M14 56l3 8M50 56l-3 8" stroke="${rcD}" stroke-width="1" opacity=".7"/>`;
  const pescoco = `<path d="M27.6 35.5h8.8V45c-2.4 2.4-6.4 2.4-8.8 0z" fill="${sombra}"/><path d="M27.6 38.5c2.6 1.8 6.2 1.8 8.8 0" stroke="${_escurece(sombra, .85)}" stroke-width="1" fill="none" opacity=".55"/>`;
  const orelhas = a.h === 'lenco' ? '' : `<ellipse cx="21.3" cy="29" rx="2.1" ry="3.1" fill="${sombra}"/><ellipse cx="42.7" cy="29" rx="2.1" ry="3.1" fill="${sombra}"/>`;
  const rosto = a.h === 'lenco' ? `<ellipse cx="32" cy="28.6" rx="9.6" ry="11.2" fill="url(#${u}r)"/>` : `<ellipse cx="32" cy="27.8" rx="10.7" ry="12.6" fill="url(#${u}r)"/>`;
  const barba = a.b === 'cheia' ? `<path d="M21.5 28.5c.3 9.5 4.5 15 10.5 15s10.2-5.5 10.5-15c-1 2.5-2 4.5-3.5 5.5-2 2.6-4.5 3-7 3s-5-.4-7-3c-1.5-1-2.5-3-3.5-5.5z" fill="${H}"/><path d="M28 34.6c2-1.3 6-1.3 8 0-2 .6-6 .6-8 0z" fill="${cab}"/>`
    : a.b === 'curta' ? `<path d="M21.6 29c.4 9 4.6 14 10.4 14s10-5 10.4-14c-1.4 3-3 5.3-5 6.4-1.6 1-3.4 1.3-5.4 1.3s-3.8-.3-5.4-1.3c-2-1.1-3.6-3.4-5-6.4z" fill="${cab}" opacity=".32"/>` : '';
  const sob = a.h === 'careca' || a.h === 'bone' && !a.a ? .9 : 1;
  const olho = x=>`<ellipse cx="${x}" cy="29" rx="1.75" ry="1.2" fill="#fff" opacity=".92"/><circle cx="${x + .1}" cy="29.05" r="1" fill="#3a2a20"/><circle cx="${x + .45}" cy="28.6" r=".32" fill="#fff"/>`;
  const sobr = `<path d="M25.6 25.9q2-1.3 4.2-.4M38.4 25.9q-2-1.3-4.2-.4" stroke="${a.h === 'careca' ? _escurece(sombra, .7) : cabD}" stroke-width="${a.g === 'f' ? .95 : 1.25}" stroke-linecap="round" fill="none" opacity="${sob}"/>`;
  const nariz = `<path d="M32.4 29.8c-.5 1.8-1.4 3.2-1.6 3.9.6.5 1.6.5 2.4.2" stroke="${_escurece(sombra, .85)}" stroke-width=".95" stroke-linecap="round" fill="none"/>`;
  const boca = `<path d="M28.9 35.4q3.1 2.3 6.2 0" stroke="${a.g === 'f' ? '#a9584f' : '#7b4136'}" stroke-width="${a.g === 'f' ? 1.35 : 1.1}" stroke-linecap="round" fill="none"/>`;
  const bochecha = a.g === 'm' || a.p >= 3 ? '' : `<circle cx="25.8" cy="33" r="2" fill="#e88" opacity=".13"/><circle cx="38.2" cy="33" r="2" fill="#e88" opacity=".13"/>`;
  return `<svg class="mt-av mt-av2" viewBox="0 0 64 64" role="img" aria-label="Avatar: ${mtAvatarNovoRotulo(a)}" xmlns="http://www.w3.org/2000/svg">${defs}<g clip-path="url(#${u}k)">`
    + `<circle cx="32" cy="32" r="32" fill="url(#${u}b)"/><circle cx="32" cy="32" r="31.4" fill="none" stroke="#fff" stroke-opacity=".10"/>`
    + atras + corpo + pescoco + orelhas + rosto + topo + bochecha + barba + frente + sobr + olho(27.6) + olho(36.4) + nariz + boca + ace + '</g></svg>';
}
// registra: os novos aparecem primeiro; os antigos continuam válidos (Clássicos)
try{
  const antigos = AVATARES.map(a=>a.id);
  AVATARES_NOVOS.slice().reverse().forEach(a=>{ if(!AV_POR_ID[a.id]){ AVATARES.unshift(a); AV_POR_ID[a.id] = a; } });
  window.MT_AV_CLASSICOS = antigos;
}catch(e){ console.log('avatares RC25:', e); }
if(typeof window.mtAvatarSvg === 'function'){
  const _avSvgRC25 = window.mtAvatarSvg;
  window.mtAvatarSvg = function(id){ return AVN_POR_ID[id] ? mtAvatarNovoSvg(id) : _avSvgRC25.apply(this, arguments); };
}
// a tela de escolha: títulos "Coleção MetaTreino" e "Clássicos"; quem usa um clássico continua vendo-o marcado
mtGancho('mtImagemPerfil', { depois(){
  try{
    const g = document.querySelector('#modal-inner .ip-grade'); if(!g || g.dataset.rc25) return; g.dataset.rc25 = '1';
    const t = (txt)=>{ const p = document.createElement('p'); p.className = 'ip-grp'; p.textContent = txt; return p; };
    g.prepend(t('Coleção MetaTreino'));
    const prim = g.querySelector(`[data-av="${(window.MT_AV_CLASSICOS || [])[0]}"]`); if(prim) prim.before(t('Clássicos'));
  }catch(e){}
} });
(function(){ if(document.getElementById('rc25-av-css')) return; const s = document.createElement('style'); s.id = 'rc25-av-css';
s.textContent = `.ip-grade .ip-grp{grid-column:1/-1;margin:6px 2px 0;font-size:12px;font-weight:800;letter-spacing:.06em;text-transform:uppercase;color:var(--text-mute)}
.ip-grade .ip-grp:first-child{margin-top:0}
.mt-av2{display:block;width:100%;height:100%;border-radius:50%}`;
document.head.appendChild(s); })();
Object.assign(window, { AVATARES_NOVOS, mtAvatarNovoSvg, mtAvatarNovoRotulo });
