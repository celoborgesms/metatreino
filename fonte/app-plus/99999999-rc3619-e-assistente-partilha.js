// RC 36.19 — fim da Etapa D e Etapa E.
//  • Meta Assistente com identidade própria (os dois picos), cartões com ícone, atalhos ilustrados e conversa redesenhada.
//  • Cartão de compartilhar com os cenários do app (Noite, Entardecer, Dia, Meu tema, Natal, Ano Novo) e a marca nova.
//  • Configurações e Acesso rápido com ícones na cor do tema.
// Só aparência: regras, permissões, confirmações, Desfazer e envio para a IA continuam os mesmos.
(function(){
  if(window.mt3619) return;
  // ---------- ícones ----------
  const I = {
    subir:'<path d="M4 17l5-5 4 3 7-8"/><path d="M15 7h5v5"/>', equilibrio:'<path d="M12 4v16M7 20h10M4 8h16M4 8l-2.2 5h4.4zM20 8l-2.2 5h4.4z"/>', volume:'<path d="M5 20v-6M10 20V9M15 20v-8M20 20V5"/>',
    rec:'<path d="M3 12h4l2.5-6 4 12 2.5-6h5"/>', evo:'<path d="M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.8L12 16.8 6.8 19.6l1-5.8L3.5 9.7l5.9-.8z"/>', checkin:'<path d="M20 14.5A8.5 8.5 0 1 1 9.5 4a7 7 0 0 0 10.5 10.5z"/>',
    faltas:'<rect x="4" y="5.5" width="16" height="14.5" rx="3"/><path d="M4 10h16M8.5 3.5v4M15.5 3.5v4M10 13l4 4M14 13l-4 4"/>', freq:'<rect x="4" y="5.5" width="16" height="14.5" rx="3"/><path d="M4 10h16M8.5 3.5v4M15.5 3.5v4M8.8 15l2.2 2.2 4.4-4.4"/>',
    paradas:'<circle cx="12" cy="12" r="8.5"/><path d="M10 9v6M14 9v6"/>', pausa:'<path d="M4 12a8 8 0 1 0 2.5-5.8"/><path d="M4 4v4.5h4.5"/>', motor:'<path d="M6.5 6.5v11M17.5 6.5v11M3.5 9.5v5M20.5 9.5v5M6.5 12h11"/>', proposta:'<path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5L18 18M18 6l-2.5 2.5M8.5 15.5L6 18"/>',
    mt36CheckIn:'<path d="M20 14.5A8.5 8.5 0 1 1 9.5 4a7 7 0 0 0 10.5 10.5z"/>', mt353FluxoCansaco:'<rect x="3" y="7" width="15" height="10" rx="2.5"/><path d="M21 10.5v3M6.5 10.5v3"/>', mt353FluxoTempo:'<circle cx="12" cy="13" r="7.5"/><path d="M12 9v4l2.6 1.6M9.5 2.8h5"/>',
    mt353FluxoDor:'<path d="M12 20.5S3.5 15.5 3.5 9.3A4.7 4.7 0 0 1 12 6.6a4.7 4.7 0 0 1 8.5 2.7c0 6.2-8.5 11.2-8.5 11.2z"/><path d="M12 9v3.4M12 15.2v.1"/>', mt353ResumoSemana:'<path d="M5 20v-6M10 20V9M15 20v-8M20 20V5"/>',
    biblioteca:'<path d="M12 6.5C10 5 7 4.6 4 5v13.5c3-.4 6 0 8 1.500 2-1.500 5-1.900 8-1.500V5c-3-.4-6 0-8 1.500z"/><path d="M12 6.500V20"/>',
    plano:'<path d="M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.8L12 16.8 6.8 19.6l1-5.8L3.5 9.7l5.9-.8z"/>', notificacoes:'<path d="M18 9a6 6 0 1 0-12 0c0 6-2.5 7-2.5 7h17S18 15 18 9"/><path d="M10 20a2.2 2.2 0 0 0 4 0"/>', aparencia:'<path d="M12 3.5a8.5 8.5 0 1 0 0 17c1.4 0 2-1 1.6-2.1-.5-1.4.3-2.4 1.7-2.4h2.2a3 3 0 0 0 3-3c0-5.3-3.8-9.5-8.5-9.500z"/><path d="M8 12.500v.1M10 8.300v.1M14.8 8.300v.1"/>',
    privacidade:'<rect x="5" y="10.5" width="14" height="10" rx="2.5"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5M12 14.5v2"/>', personalizar:'<rect x="4" y="4" width="16" height="6.5" rx="2"/><rect x="4" y="13.5" width="7" height="6.5" rx="2"/><rect x="14" y="13.5" width="6" height="6.5" rx="2"/>', conta:'<circle cx="12" cy="8.5" r="4"/><path d="M4.5 20c.8-4 3.7-6 7.5-6s6.7 2 7.5 6"/>', sair:'<path d="M10 4H6.500A2.5 2.5 0 0 0 4 6.500v11A2.5 2.5 0 0 0 6.5 20H10M15 8l4 4-4 4M19 12H9.5"/>'
  };
  const svg = k => `<svg viewBox="0 0 24 24" aria-hidden="true">${I[k] || I.proposta}</svg>`;
  window.mt3619Ico = c => svg(c && I[c.regra] ? c.regra : 'proposta');

  // ---------- Perfil: ícones no Acesso rápido ----------
  function atalhos(){ document.querySelectorAll('.mt355-atalho[data-atalho]').forEach(b => { if(b.querySelector('.mt3619-at') || !I[b.dataset.atalho]) return; b.insertAdjacentHTML('afterbegin', `<i class="mt3619-at" aria-hidden="true">${svg(b.dataset.atalho)}</i>`); }); }
  if(typeof mtGancho === 'function'){ mtGancho('renderProfile', { depois(){ atalhos(); mtLogo(atalhos, 80); } }); mtGancho('goTab', { depois(t){ if(t === 'profile'){ atalhos(); mtLogo(atalhos, 120); } } }); }

  // ---------- cartão de compartilhar ----------
  const CENA = { escuro:'noite', tarde:'tarde', claro:'dia', natal:'natal', anonovo:'ano' }, DO_TEMA = { zepp:'escuro', ardosia:'tarde', areia:'claro', natal:'natal', anonovo:'anonovo' };
  const FIM = { escuro:'10,20,32', tarde:'42,26,16', claro:'247,250,249', natal:'10,20,38', anonovo:'11,18,38' };
  const real = e => e === 'tema' ? (DO_TEMA[document.documentElement.getAttribute('data-theme')] || 'escuro') : e;
  // 36.51: o fundo é montado com as peças da paisagem (estação e lua do dia). As pinturas prontas ficam de reserva para quando faltar internet
  const img = {}; const pinta = n => new Promise(r => { const i = new Image(); i.onload = () => r(i); i.onerror = () => r(null); i.src = './cena/vale-cartao2-' + n + '.webp'; });
  const LUGAR = { corrida:'c', caminhada:'cam', bike:'cic' }; let tipo = '';   // RC 36.47: corrida, caminhada e pedal têm o lugar deles
  const chaveDe = e => { const q = CENA[e] || 'noite', dia = new Date(); return (LUGAR[tipo] && ['escuro', 'tarde', 'claro'].includes(e) ? LUGAR[tipo] : 'm') + '|' + q + '|' + dia.getMonth() + '-' + dia.getDate(); };
  const pega = e => { const k = chaveDe(e); return img[k] || (img[k] = (async () => { const [v, q] = k.split('|'), festa = q === 'natal' ? 'natal' : q === 'ano' ? 'anonovo' : ''; let m = window.MT3650 && await window.MT3650.quadro(festa === 'anonovo' ? 'd' : v, festa ? 'noite' : q, festa); if(!m){ m = await pinta(q); delete img[k]; } if(m) img['_' + k] = m; return m; })()); };
  function cenario(x, W, H, est){
    const e = CENA[est] ? est : 'escuro', r = H/W, claro = e === 'claro', c = FIM[e], m = img['_' + chaveDe(e)]; x.save();
    x.fillStyle = `rgb(${c})`; x.fillRect(0, 0, W, H);
    if(m){ const L = W*(r > 1.5 ? 1.18 : 1), A = L*m.height/m.width; x.drawImage(m, (W - L)*.5, r > 1.1 ? 0 : -W*.10, L, A); }
    // o pé do cartão fica liso para os números continuarem legíveis
    const i0 = r > 1.5 ? .36 : r > 1.1 ? .20 : .10, i1 = r > 1.5 ? .60 : r > 1.1 ? .50 : .42; let g = x.createLinearGradient(0, H*i0, 0, H);
    g.addColorStop(0, `rgba(${c},0)`); g.addColorStop((i1 - i0)/(1 - i0)*.55, `rgba(${c},${claro ? .70 : .55})`); g.addColorStop((i1 - i0)/(1 - i0), `rgba(${c},${claro ? .95 : .90})`); const fimImg = m ? Math.min(1, (W*(r > 1.5 ? 1.18 : 1)*m.height/m.width - (r > 1.1 ? 0 : W*.10))/H) : 1; g.addColorStop(Math.max(.01, (fimImg - i0)/(1 - i0)), `rgba(${c},1)`); x.fillStyle = g; x.fillRect(0, H*i0, W, H);
    g = x.createLinearGradient(0, 0, 0, W*.24); g.addColorStop(0, claro ? 'rgba(10,50,90,.46)' : 'rgba(0,0,0,.40)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, W, W*.24);
    x.restore();
  }
  window.mt3619Fundo = (x, W, H, est) => { const e = real(est); if(CENA[est] || est === 'tema') cenario(x, W, H, e); };
  window.mt3619Marca = (x, px, py, l, cor) => { const e = l/30; x.save(); x.translate(px, py + (l*.8 - 24*e)/2); x.scale(e, e); x.strokeStyle = cor; x.lineWidth = 3.2; x.lineJoin = x.lineCap = 'round'; x.beginPath(); x.moveTo(2, 21); x.lineTo(10, 8); x.lineTo(15, 15); x.lineTo(20, 3); x.lineTo(28, 21); x.stroke(); x.restore(); };
  const palAntes = window._mtsPaleta;
  if(typeof palAntes === 'function') window._mtsPaleta = function(est, d, foto){
    const P = palAntes.call(this, est === 'tarde' ? 'escuro' : est, d, foto); if(foto || est === 'mapa') return P; P.cab = '#ffffff';
    if(real(est) === 'claro'){ P.txt = '#0b211b'; P.dim = 'rgba(11,33,27,.74)'; P.linha = 'rgba(11,33,27,.16)'; P.painel = 'rgba(255,255,255,.72)'; P.acc = est === 'tema' ? '#8a4d00' : _mtsEscurece((d && d.cor) || MTS_COR[d && d.tipo] || '#ff7a3d', .48); }
    else { P.txt = '#ffffff'; P.dim = 'rgba(255,255,255,.80)'; P.linha = 'rgba(255,255,255,.20)'; P.painel = 'rgba(8,16,26,.58)'; }
    return P; };
  ['_mtsFundoNatal', '_mtsFundoAnoNovo'].forEach((f, i) => { if(typeof window[f] === 'function') window[f] = (x, W, H) => cenario(x, W, H, i ? 'anonovo' : 'natal'); });
  const desAntes = window.mtsDesenhar;
  if(typeof desAntes === 'function') window.mtsDesenhar = async function(cv, d, o){ const q = o || MTS;
    tipo = d && LUGAR[d.tipo] ? d.tipo : '';
    if(!q.foto){ await pega(real(q.estilo)); tipo = d && LUGAR[d.tipo] ? d.tipo : ''; }
    return desAntes.apply(this, arguments); };

  // ---------- estilos ----------
  const PICO = "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 30 24' fill='none'%3E%3Cpath d='M2 21 10 8l5 7 5-12 8 18' stroke='%23000' stroke-width='3.2' stroke-linejoin='round' stroke-linecap='round'/%3E%3C/svg%3E\")";
  const s = document.createElement('style'); s.textContent = `
.mt3619-av,.mt36-central-cab .mt36-a-ico.mt36-a-ico{position:relative;flex:none;width:44px;height:44px;border-radius:14px;background:linear-gradient(150deg,var(--cheio,var(--primary)),var(--cheio2,var(--primary-dark,var(--primary-2))));color:var(--on-primary);display:block}
.mt36-central-cab .mt36-a-ico svg{display:none}
.mt3619-av::before,.mt36-central-cab .mt36-a-ico::before{content:'';position:absolute;inset:11px 9px;background:currentColor;-webkit-mask:${PICO} center/contain no-repeat;mask:${PICO} center/contain no-repeat}
.mt3619-av.g{width:72px;height:72px;border-radius:24px;margin:0 auto 14px}.mt3619-av.g::before{inset:18px 14px}
.jan-topo .mt36-central-cab,.mt36-central-cab{margin:0}.mt36-central-cab h3{margin:0}
.mt36-central-cab small{color:var(--text-dim)}
.mt3619-oi{position:relative;overflow:hidden;border-radius:22px;margin-bottom:12px;min-height:128px;display:flex;align-items:flex-end;padding:16px;background:#13253a url('./cena/vale-faixa-noite.webp') 100% 55%/cover no-repeat;isolation:isolate}
.mt3619-oi::after{content:'';position:absolute;inset:0;z-index:-1;background:linear-gradient(90deg,rgba(6,18,30,.86) 0,rgba(6,18,30,.6) 58%,rgba(6,18,30,.1) 100%)}
html[data-theme="ardosia"] .mt3619-oi{background-image:url('./cena/vale-faixa-tarde.webp')}html[data-theme="areia"] .mt3619-oi{background-image:url('./cena/vale-faixa-dia.webp')}html[data-theme="natal"] .mt3619-oi{background-image:url('./cena/vale-faixa-natal.webp')}
.mt3619-oi .mt36-a-resumo{margin:0;max-width:88%;color:rgba(255,255,255,.94);font-size:14px;line-height:1.45}.mt3619-oi .mt36-a-resumo b{display:block;font-size:20px;line-height:1.2;color:#fff;margin-bottom:4px}
.mt36-a-card,.mt36-a-card[class*="t-"]{border:1px solid var(--border);border-radius:20px;padding:14px 16px}
.mt3619-cab{display:flex;align-items:center;gap:12px}.mt3619-ic{flex:none;width:38px;height:38px;border-radius:12px;display:grid;place-items:center;background:var(--tint-primary);color:var(--primary)}
.mt3619-ic svg,.mt36-a-chip svg,.mt3619-at svg{width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
.t-atencao .mt3619-ic,.t-faltas .mt3619-ic,.t-freq .mt3619-ic{background:var(--tint-warn);color:var(--accent)}
.mt36-a-tit{font-size:15px}.mt36-a-card p{font-size:14px;margin-top:8px}
.mt36-a-card details:not(.mt36-a-regra)>summary{list-style:none;display:inline-flex;align-items:center;gap:7px;min-height:32px;font-size:13px;color:var(--text)}.mt36-a-card summary::-webkit-details-marker{display:none}
.mt36-a-card details:not(.mt36-a-regra)>summary::after{content:'';width:6px;height:6px;margin-top:-3px;border-right:2px solid currentColor;border-bottom:2px solid currentColor;transform:rotate(45deg)}.mt36-a-card details[open]:not(.mt36-a-regra)>summary::after{transform:rotate(225deg);margin-top:3px}
.mt36-a-card ul{font-size:13px}
.mt36-a-card~.mt36-a-card:not(.t-proposta) .mt36-a-acoes .btn-primary{background:var(--surface-2)!important;color:var(--text-strong)!important;box-shadow:none!important;border:1px solid var(--border)!important}
.mt36-a-acoes .btn{min-height:44px;font-size:14px}
.mt36-a-dec{gap:4px 16px;margin-top:4px}.mt36-a-agora{min-height:36px;font-size:13px;color:var(--text-dim)}.mt36-a-dec .mt367-perguntar{color:var(--primary);font-weight:600}
.mt36-a-regra summary{width:28px;height:28px}
.mt36-a-chips{display:grid;grid-template-columns:1fr 1fr;gap:8px}.mt36-a-chip{display:flex;align-items:center;gap:10px;min-height:48px;border-radius:16px;padding:8px 12px;font-size:13px;font-weight:600;text-align:left;line-height:1.25}.mt36-a-chip:last-child:nth-child(odd){grid-column:1/-1}.mt36-a-chip svg{flex:none;color:var(--primary)}
/* notificações */
.mt36-n{border-radius:18px}.mt36-n-ico{flex-basis:38px;width:38px;height:38px}.mt36-n.nova .mt36-n-ico{background:var(--tint-primary);color:var(--primary)}
/* conversa */
.mt367-topo>div b{line-height:1.2}
.mt367-lembrar{position:relative;gap:10px;min-height:40px;margin:0 2px 4px;cursor:pointer;flex-wrap:nowrap}.mt367-lembrar input{position:absolute;opacity:0;width:44px;height:28px;margin:0;cursor:pointer}
.mt367-lembrar i{flex:none;width:40px;height:24px;border-radius:99px;background:var(--surface-2);border:1px solid var(--border-strong,var(--border));position:relative;transition:background .2s}.mt367-lembrar i::after{content:'';position:absolute;left:3px;top:3px;width:16px;height:16px;border-radius:50%;background:var(--text-dim);transition:transform .2s,background .2s}
.mt367-lembrar input:checked+i{background:var(--cheio,var(--primary));border-color:var(--primary)}.mt367-lembrar input:checked+i::after{transform:translateX(16px);background:var(--on-primary)}.mt367-lembrar input:focus-visible+i{outline:2px solid var(--primary);outline-offset:2px}
.mt367-lembrar span{font-size:13px;color:var(--text)}.mt367-lembrar span small{display:block;font-size:12px;color:var(--text-dim)}
.mt367-b{font-size:15px;padding:12px 14px;border-radius:20px}.mt367-b.aluno{border-bottom-right-radius:6px;font-weight:500}
.mt367-b.ia,.mt367-b.local,.mt367-b.erro{border-bottom-left-radius:6px;margin-left:0}
.mt367-b.ia:not(.digitando){position:relative;padding-top:12px}
.mt367-boas{padding:18px 6px 8px}.mt367-boas>b{font-size:20px}.mt367-boas p{max-width:320px;margin-left:auto;margin-right:auto}
.mt367-prontas{display:grid!important;grid-template-columns:1fr;gap:8px}.mt367-prontas button{display:flex;align-items:center;justify-content:space-between;text-align:left;min-height:48px;padding:10px 16px;border-radius:16px;border:1px solid var(--border);background:var(--surface);color:var(--text);font-size:14px;font-weight:500}
.mt367-prontas button::after{content:'';flex:none;width:7px;height:7px;margin-left:12px;border-right:2px solid var(--primary);border-top:2px solid var(--primary);transform:rotate(45deg)}
#cfg-l-ia:has(>.mt367-caixa){background:none;border:0;border-radius:0;box-shadow:none}
.profile-head{align-items:flex-start!important}.profile-head>div:has(>#pf-name){padding-top:12px}
/* configurações e perfil: uma cor só, a do tema */
.cfg-bola{background:var(--tint-primary)!important;color:var(--primary)!important;border-radius:14px!important}.cfg-bola .pf-ic{stroke:var(--primary)!important}
.mt3619-at{display:grid;place-items:center;width:36px;height:36px;border-radius:12px;margin-bottom:8px;background:var(--tint-primary);color:var(--primary)}
.mt355-atalho.perigo .mt3619-at{background:color-mix(in srgb,var(--danger) 14%,transparent);color:var(--danger)}
`; document.head.appendChild(s);
  window.mt3619 = { cenario, atalhos, carrega: est => { tipo = ''; return pega(real(est)); } };
})();
