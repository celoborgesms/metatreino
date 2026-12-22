// =====================================================================
// RC 36.21 — FOTOS: compartilhar, salvar, levar para a comunidade e antes e depois
//  • Janela Compartilhar: "Compartilhar" e "Salvar imagem" sempre à vista; "Publicar na comunidade" abre a publicação com o cartão pronto
//    (sem cargas nem volume: na comunidade isso nunca é compartilhado). Nada é publicado sem o toque em Publicar.
//  • Antes e depois: imagem nova com o cenário e a marca. O peso só aparece se o aluno ligar. As fotos continuam só no aparelho.
// =====================================================================
(function(){
  if(typeof window === 'undefined' || typeof document === 'undefined' || !document.getElementById) return;
  const $id = i => document.getElementById(i), pesoTxt = p => String(p).replace('.', ',') + ' kg';

  // ---------------- janela Compartilhar ----------------
  const PODE = ['musculacao', 'corrida', 'caminhada', 'bike', 'semana', 'conquista', 'colecao', 'desafio', 'especial'];
  const botaoCom = () => { const b = document.createElement('button'); b.type = 'button'; b.className = 'btn btn-ghost btn-block'; b.id = 'mt3621-com'; b.textContent = 'Publicar na comunidade'; b.onclick = () => window.mt3621Comunidade(b); return b; };
  let ultimo = null;
  if(typeof mtGancho === 'function') mtGancho('mtsAbrir', { depois(){
    const mi = $id('modal-inner'), ac = mi && mi.querySelector('.mts-acoes'); if(!ac) return;
    mi.appendChild(ac); if(ultimo !== MTS.d){ ultimo = MTS.d; mi.scrollTop = 0; }
    if(!PODE.includes((MTS.d || {}).tipo) || typeof MTC === 'undefined') return;
    const poe = () => { const a = document.querySelector('#modal-inner .mts-acoes'); if(a && MTC.perfil && !MTC.desativado && !$id('mt3621-com')) a.after(botaoCom()); };
    if(MTC.carregado) poe(); else if(navigator.onLine !== false && typeof socCarregar === 'function') Promise.resolve(socCarregar()).then(poe, () => {});
  } });
  window.mt3621Comunidade = async function(b){
    if(navigator.onLine === false){ toast('A comunidade precisa de internet. Você pode salvar a imagem e publicar depois.'); return; }
    if(b) b.disabled = true;
    try{
      if(!(await socFotosLigadas())){ toast('As fotos da comunidade estão desligadas no momento.'); return; }
      const cv = document.createElement('canvas'); await mtsDesenhar(cv, MTS.d, Object.assign({}, MTS, { fmt:'quadrado', cargas:'sem', vol:false }));
      const R = await socReduzFoto(cv.toDataURL('image/jpeg', .92), SOC_FOTO_LADO, SOC_FOTO_MAX, false);
      closeModal(); socUiPublicarLivre(); window.__socFoto = R.img; await socUiFotoOp();
    }catch(e){ toast('Não consegui preparar a imagem. Tente salvar e publicar pela Comunidade.'); }
    finally{ if(b) b.disabled = false; }
  };

  // ---------------- comparar: ajustes da tela ----------------
  const cmpAntes = window.openComparar;
  if(typeof cmpAntes === 'function') window.openComparar = async function(){
    const r = await cmpAntes.apply(this, arguments); const mi = $id('modal-inner'), sel = mi ? [...mi.querySelectorAll('select')] : []; if(sel.length !== 2) return r;
    mi.dataset.tela = 'mt3621-cmp'; const h = mi.querySelector('h3'); if(h) h.textContent = 'Antes e depois';
    sel.forEach((s, i) => { s.setAttribute('aria-label', i ? 'Foto de depois' : 'Foto de antes'); s.parentElement.classList.add('mt3621-sel'); [...s.options].forEach(o => { o.textContent = o.textContent.split(' · ')[0]; }); });
    return r;
  };

  // ---------------- imagem de antes e depois ----------------
  const FMT = { story:[1080, 1920, 'Stories e Status', '9:16'], feed:[1080, 1350, 'Feed', '4:5'], quadrado:[1080, 1080, 'Quadrado', '1:1'] };
  const guarda = (k, v) => { try{ localStorage.setItem('mt3621_' + k, v); }catch(e){} }, le = (k, p) => { try{ return localStorage.getItem('mt3621_' + k) || p; }catch(e){ return p; } };
  let C = null;
  async function desenha(cv, o){
    const [W, H] = FMT[o.fmt], x = cv.getContext('2d'), F = 'Archivo, system-ui, sans-serif'; cv.width = W; cv.height = H;
    try{ await window.mt3619.carrega('tema'); await document.fonts.load('800 40px Archivo'); }catch(e){}
    let P = { txt:'#fff', dim:'rgba(255,255,255,.8)', linha:'rgba(255,255,255,.2)' };
    try{ window.mt3619Fundo(x, W, H, 'tema'); P = Object.assign(P, _mtsPaleta('tema', { tipo:'semana' }, null)); }catch(e){ x.fillStyle = '#081a1e'; x.fillRect(0, 0, W, H); }
    x.textBaseline = 'alphabetic'; try{ window.mt3619Marca(x, 60, 62, 76, '#fff'); }catch(e){}
    x.fillStyle = '#fff'; x.font = `800 27px ${F}`; try{ x.letterSpacing = '5px'; }catch(e){} x.fillText('METATREINO', 156, 103); try{ x.letterSpacing = '0px'; }catch(e){}
    const M = 48, G = 20, w = (W - 2*M - G)/2, y = o.fmt === 'story' ? 510 : 168, h = o.fmt === 'story' ? 1090 : o.fmt === 'feed' ? 890 : 650;
    [[o.ia, 'ANTES', o.A], [o.ib, 'DEPOIS', o.B]].forEach(([im, rot, f], i) => {
      const px = M + i*(w + G), k = Math.max(w/im.width, h/im.height), iw = im.width*k, ih = im.height*k;
      x.save(); x.shadowColor = 'rgba(0,0,0,.45)'; x.shadowBlur = 40; x.shadowOffsetY = 14; x.fillStyle = '#10181c'; x.beginPath(); x.roundRect(px, y, w, h, 36); x.fill(); x.restore();
      x.save(); x.beginPath(); x.roundRect(px, y, w, h, 36); x.clip(); x.drawImage(im, px + (w - iw)/2, y + (h - ih)/2, iw, ih); x.restore();
      x.font = `800 26px ${F}`; const lw = x.measureText(rot).width + 44; x.fillStyle = i ? (P.acc || '#3fe3a4') : 'rgba(8,16,22,.78)'; x.beginPath(); x.roundRect(px + 20, y + 20, lw, 54, 27); x.fill();
      x.fillStyle = i ? (/^#0c7a58/i.test(P.acc || '') ? '#fff' : '#04130d') : '#fff'; x.fillText(rot, px + 42, y + 57);
      let ty = y + h + 58; x.fillStyle = P.txt;
      if(o.datas){ x.font = `800 38px ${F}`; x.fillText(fotoDataTxt(f.data, true), px + 6, ty); ty += 48; }
      if(o.peso && f.peso){ x.fillStyle = o.datas ? P.dim : P.txt; x.font = `${o.datas ? 500 : 800} ${o.datas ? 34 : 38}px ${F}`; x.fillText(pesoTxt(f.peso), px + 6, ty); }
    });
    const by = H - (o.fmt === 'story' ? 110 : 44); x.fillStyle = P.dim; x.font = `600 30px ${F}`;
    if(o.datas) x.fillText(`${o.dias} ${o.dias === 1 ? 'dia' : 'dias'} entre as fotos`, M + 6, by);
    x.textAlign = 'right'; x.font = `500 28px ${F}`; x.fillText('metatreino.app', W - M - 6, by); x.textAlign = 'left';
  }
  const arquivo = async () => { const cv = document.createElement('canvas'); await desenha(cv, C); const b = await new Promise(r => cv.toBlob(r, 'image/jpeg', .92)); if(!b) throw new Error('sem imagem'); return new File([b], `metatreino-antes-e-depois-${C.fmt}.jpg`, { type:'image/jpeg' }); };
  const previa = () => { const cv = $id('mt3621-cv'); if(cv) desenha(cv, C).catch(() => toast('Não consegui montar a prévia.')); };
  function tela(){
    const liga = (k, t, d) => `<label class="pf-toggle-row mt3621-t"><span><b>${t}</b>${d ? `<small>${d}</small>` : ''}</span><input type="checkbox" ${C[k] ? 'checked' : ''} onchange="mt3621Op('${k}',this.checked)"></label>`, temPeso = C.A.peso || C.B.peso;
    $id('modal-inner').innerHTML = `<h3>Compartilhar</h3>
      <div class="mts-prev"><canvas id="mt3621-cv" role="img" aria-label="Prévia da imagem de antes e depois"></canvas></div>
      <div class="mts-sec">Formato</div><div class="mts-chips" role="radiogroup" aria-label="Formato">${Object.entries(FMT).map(([k, v]) => `<button type="button" role="radio" aria-checked="${k === C.fmt}" class="${k === C.fmt ? 'on' : ''}" onclick="mt3621Op('fmt','${k}')">${v[2]} <small>${v[3]}</small></button>`).join('')}</div>
      <div class="mts-sec">O que aparece</div>${liga('datas', 'Datas', 'O dia de cada foto e o tempo entre elas')}${temPeso ? liga('peso', 'Peso', 'Desligado, ninguém vê o seu peso na imagem') : ''}
      <div class="mts-priv">A imagem é montada neste aparelho. Suas fotos não vão para a nuvem nem para a comunidade.</div>
      <div class="mts-acoes"><button type="button" class="btn btn-primary" id="mt3621-go" onclick="mt3621Enviar(this)">Compartilhar</button><button type="button" class="btn btn-outline" onclick="mt3621Salvar()">Salvar imagem</button></div>
      <button type="button" class="btn btn-ghost btn-block" onclick="openComparar()">Voltar</button>`;
    $id('modal-inner').dataset.tela = 'mt3621-envio'; $id('modal-back').classList.add('on'); previa();
  }
  window.mt3621Op = (k, v) => { if(!C) return; C[k] = v; if(k !== 'peso') guarda(k, v === true ? '1' : v === false ? '0' : v); if(k === 'fmt') document.querySelectorAll('#modal-inner .mts-chips button').forEach(b => { const on = b.getAttribute('onclick').includes(`'${v}'`); b.classList.toggle('on', on); b.setAttribute('aria-checked', String(on)); }); previa(); };
  window.mt3621Salvar = async () => { try{ const f = await arquivo(); _mtsBaixa(f, f.name); toast('Imagem salva (galeria ou downloads).'); }catch(e){ toast('Não foi possível salvar a imagem.'); } };
  window.mt3621Enviar = async b => { b.disabled = true; try{ const f = await arquivo(); if(navigator.canShare && navigator.canShare({ files:[f] })){ try{ await navigator.share({ files:[f], text:'Meu antes e depois no MetaTreino' }); }catch(e){ /* cancelou */ } } else { _mtsBaixa(f, f.name); toast('Este navegador não abre o compartilhamento direto: a imagem foi salva. Envie pela galeria.'); } }catch(e){ toast('Não foi possível gerar a imagem.'); } b.disabled = false; };
  window.fotoCompartilhar = async function(){
    try{
      const l = await fotoListar(), c = window.__cmp || {}, A = l.find(f => f.id === c.aId), B = l.find(f => f.id === c.bId); if(!A || !B) return;
      C = { A, B, ia:await createImageBitmap(A.blob), ib:await createImageBitmap(B.blob), dias:Math.round(Math.abs(B.data - A.data)/864e5), fmt:FMT[le('fmt')] ? le('fmt') : 'story', datas:le('datas', '1') !== '0', peso:false };
      tela(); $id('modal-inner').scrollTop = 0;
    }catch(e){ toast('Não consegui abrir essas fotos.'); }
  };
  window.mt3621Desenha = desenha;

  // ---------------- histórico: horas com vírgula ----------------
  const horas = () => { const h = $id('h-total'); if(h && /\d\.\d/.test(h.textContent)) h.textContent = h.textContent.replace('.', ','); };
  if(typeof mtGancho === 'function') try{ mtGancho('renderHistory', { depois:horas }); }catch(e){}

  const s = document.createElement('style'); s.id = 'mt3621-css'; s.textContent = `
.mt3621-sel select{min-width:0;font-size:15px!important;padding:0 32px 0 14px!important;min-height:48px;text-overflow:ellipsis}
#modal-inner .mt3621-t{padding:12px 14px;margin:0 0 8px}#modal-inner .mt3621-t input{accent-color:var(--primary);width:24px;height:24px}
.soc-foto-op #soc-foto-prev img{object-fit:contain!important}
.jan-pe .mts-acoes{margin:0!important}`;
  document.head.appendChild(s);
})();
