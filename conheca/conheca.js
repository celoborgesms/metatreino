/* MetaTreino — página Conheça. Sem bibliotecas. Preços e contato vêm de config.js (e o contato, se vazio lá,
   do Painel Admin › Contato do treinador = config/contato, que já é de leitura pública nas regras do Firestore). */
(function(){
  'use strict';
  const C = window.MT_CONHECA || {};
  const $ = (s, r)=> (r || document).querySelector(s);
  const $$ = (s, r)=> Array.from((r || document).querySelectorAll(s));
  const reduz = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const brl = v=> Number(v).toLocaleString('pt-BR', { style:'currency', currency:'BRL' });

  // ---------- básicos ----------
  $$('[data-dias]').forEach(e=>{ e.textContent = String(C.diasPremium || 30); });
  if(C.comunidade) $$('[data-comunidade]').forEach(e=>{ e.hidden = false; });
  $$('[data-app]').forEach(a=>{ a.href = C.appUrl || '/'; });
  const ano = $('#ano'); if(ano) ano.textContent = new Date().getFullYear();

  // ---------- topo e menu ----------
  const topo = $('#topo'), nav = $('#nav'), mb = $('#menu-bt');
  const rolou = ()=> topo.classList.toggle('rolou', window.scrollY > 10);
  rolou(); window.addEventListener('scroll', rolou, { passive:true });
  const menu = abrir=>{ nav.classList.toggle('aberto', abrir); mb.setAttribute('aria-expanded', String(abrir)); mb.setAttribute('aria-label', abrir ? 'Fechar o menu' : 'Abrir o menu');
    mb.querySelector('use').setAttribute('href', abrir ? '#i-fechar' : '#i-menu'); };
  mb.addEventListener('click', ()=> menu(!nav.classList.contains('aberto')));
  $$('a', nav).forEach(a=> a.addEventListener('click', ()=> menu(false)));
  document.addEventListener('keydown', e=>{ if(e.key === 'Escape' && nav.classList.contains('aberto')){ menu(false); mb.focus(); } });

  // ---------- entrada suave ----------
  if('IntersectionObserver' in window && !reduz){
    const io = new IntersectionObserver(es=> es.forEach(e=>{ if(e.isIntersecting){ e.target.classList.add('visto'); io.unobserve(e.target); } }), { rootMargin:'0px 0px -8% 0px' });
    $$('.revela').forEach(el=> io.observe(el));
  } else $$('.revela').forEach(el=> el.classList.add('visto'));

  // ---------- demonstração (telas reais) ----------
  // comparação: primeiro o que muda entre os planos; o que é igual abre no toque
  const vi = $('#ver-iguais'), tb = $('#iguais'); if(vi && tb) vi.addEventListener('click', () => { const a = tb.hidden; tb.hidden = !a; vi.setAttribute('aria-expanded', a); vi.textContent = a ? 'Mostrar só as diferenças' : vi.dataset.t || vi.textContent; }); if(vi) vi.dataset.t = vi.textContent;
  const abas = $$('#demo-abas [role="tab"]'), img = $('#demo-img');
  let demoI = 0, demoAuto = !reduz, demoT = null, demoVisivel = false;
  // pré-carrega as outras telas só quando a seção chega perto
  function demoMostra(i, foco){
    demoI = (i + abas.length) % abas.length; const b = abas[demoI];
    abas.forEach((x, k)=>{ x.setAttribute('aria-selected', String(k === demoI)); x.tabIndex = k === demoI ? 0 : -1; });
    if(foco){ b.focus(); }
    b.scrollIntoView({ block:'nearest', inline:'center', behavior: reduz ? 'auto' : 'smooth' });
    const nova = 'img/' + b.dataset.img + '.webp';
    if(img.getAttribute('src') !== nova){
      img.classList.add('troca');
      setTimeout(()=>{ img.src = nova; img.alt = 'Tela ' + b.dataset.t + ' do MetaTreino'; img.onload = ()=> img.classList.remove('troca'); }, reduz ? 0 : 220);
    }
    $('#demo-t2').textContent = b.dataset.t; $('#demo-d').textContent = b.dataset.d;
  }
  abas.forEach((b, k)=>{
    b.addEventListener('click', ()=>{ demoAuto = false; demoMostra(k); });
    b.addEventListener('keydown', e=>{ if(e.key === 'ArrowRight' || e.key === 'ArrowLeft'){ e.preventDefault(); demoAuto = false; demoMostra(demoI + (e.key === 'ArrowRight' ? 1 : -1), true); } });
  });
  if('IntersectionObserver' in window){
    new IntersectionObserver(es=> es.forEach(e=>{ demoVisivel = e.isIntersecting;
      if(e.isIntersecting && !demoT){ abas.forEach(b=>{ const p = new Image(); p.src = 'img/' + b.dataset.img + '.webp'; }); demoT = setInterval(()=>{ if(demoAuto && demoVisivel && !document.hidden) demoMostra(demoI + 1); }, 5000); }
    }), { threshold:.35 }).observe($('#demo'));
  }

  // ---------- contato para assinar ----------
  const contato = { whatsapp: String((C.contato || {}).whatsapp || '').replace(/\D/g, ''), email: (C.contato || {}).email || '' };
  function linkAssinar(planoTxt){
    const msg = `Olá! Quero assinar o MetaTreino Premium${planoTxt ? ' — ' + planoTxt : ''}.`;
    if(contato.whatsapp) return { href:`https://wa.me/${contato.whatsapp}?text=${encodeURIComponent(msg)}`, canal:'WhatsApp' };
    const mail = contato.email || C.emailPadrao || '';
    return mail ? { href:`mailto:${mail}?subject=${encodeURIComponent('MetaTreino Premium')}&body=${encodeURIComponent(msg)}`, canal:'e-mail' } : null;
  }
  function aplicaContato(){
    $$('[data-assinar]').forEach(a=>{ const l = linkAssinar(a.dataset.assinar); if(l){ a.href = l.href; a.removeAttribute('aria-disabled'); a.classList.remove('desligado');
      if(/^https:/.test(l.href)){ a.target = '_blank'; a.rel = 'noopener'; } else { a.removeAttribute('target'); }
      const s = a.parentElement.querySelector('.canal'); if(s) s.textContent = `Você fala com a equipe por ${l.canal}.`; } });
    const box = $('#contato'); if(!box) return; box.innerHTML = '';
    if(contato.whatsapp){ const a = document.createElement('a'); a.href = `https://wa.me/${contato.whatsapp}`; a.target = '_blank'; a.rel = 'noopener'; a.innerHTML = '<svg class="ic"><use href="#i-whats"/></svg>WhatsApp'; box.appendChild(a); }
    const mail = contato.email || C.emailPadrao; if(mail){ const a = document.createElement('a'); a.href = 'mailto:' + mail; a.innerHTML = '<svg class="ic"><use href="#i-mail"/></svg>'; a.appendChild(document.createTextNode(mail)); box.appendChild(a); }
  }
  // o contato do Painel Admin (config/contato) — só se o config.js não trouxer um
  async function contatoDoPainel(){
    if(contato.whatsapp || contato.email) return;
    try{
      const ctl = new AbortController(); const t = setTimeout(()=> ctl.abort(), 6000);
      const r = await fetch('https://firestore.googleapis.com/v1/projects/meu-treino-inteligente/databases/(default)/documents/config/contato', { signal: ctl.signal });
      clearTimeout(t); if(!r.ok) return;
      const f = ((await r.json()) || {}).fields || {};
      const w = String((f.whatsapp || {}).stringValue || '').replace(/\D/g, ''), e = String((f.email || {}).stringValue || '').trim();
      if(w.length >= 12 && w.length <= 13) contato.whatsapp = w;
      if(/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e)) contato.email = e;
    }catch(e){}
  }

  // ---------- planos (config.js) ----------
  function planos(){
    const L = $('#planos-lista'); if(!L) return;
    const ref = +C.mensalReferencia || 0;
    const ativos = (C.planos || []).filter(p=> p && p.ativo && +p.total > 0 && +p.meses >= 1);
    ativos.forEach(p=>{
      const meses = +p.meses, total = +p.total, eq = total / meses, cheio = ref * meses, eco = cheio - total;
      const ecoPct = cheio > 0 ? Math.round(eco / cheio * 100) : 0;
      const periodo = meses === 1 ? '1 mês' : `${meses} meses`;
      const txtPlano = `plano ${p.nome} (${brl(total)}${meses > 1 ? ' por ' + periodo : ''})`;
      const el = document.createElement('article');
      el.className = 'plano plano-prem' + (p.destaque && ativos.length > 1 ? ' plano-dest' : '');
      el.innerHTML = `${p.destaque && ativos.length > 1 ? '<span class="etiqueta">Mais vantajoso</span>' : ''}
        <h3>Premium · ${p.nome}</h3>
        <p class="preco"><span class="preco-v">${brl(meses === 1 ? total : eq)}</span><span class="preco-u">/mês</span></p>
        <p class="plano-sub">${meses === 1 ? 'Pagamento mês a mês' : (eco > 0.004 ? `Economia de <b>${brl(eco)}</b> (${ecoPct}%)` : `Período de ${periodo}`)}</p>
        <div class="plano-calc">
          <span>Período contratado<b>${periodo}</b></span>
          <span>Valor total<b>${brl(total)}</b></span>
          ${meses > 1 ? `<span>Equivalente por mês<b>${brl(eq)}</b></span><span>No mensal seria<b>${brl(cheio)}</b></span>` : ''}
        </div>
        <ul class="lista-ok"><li>Tudo do Básico</li><li>Evolução completa e equilíbrio muscular</li><li>Ficha assistida e previsão das metas</li><li>Biblioteca completa, PDFs e relatório</li><li>Personalização completa das telas</li></ul>
        <a class="btn btn-pri btn-bloco desligado" aria-disabled="true" data-assinar="${txtPlano.replace(/"/g, '&quot;')}" href="#perguntas">Quero assinar</a>
        <small class="canal nota-pequena" style="margin:0"></small>`;
      L.appendChild(el);
    });
    if(!ativos.length){ const n = document.createElement('p'); n.className = 'nota-pequena'; n.textContent = 'Os valores do Premium serão informados em breve.'; L.after(n); }
  }

  // ---------- instalação: simulação ----------
  const PASSOS = {
    android: ['Abra metatreino.app no Chrome (ou outro navegador compatível).', 'Toque no menu do navegador (⋮), no canto de cima.', 'Escolha “Instalar app” ou “Adicionar à tela inicial”.', 'Confirme em “Instalar”.', 'Pronto: o MetaTreino aparece na tela inicial.'],
    ios: ['Abra metatreino.app no Safari.', 'Toque em Compartilhar (o quadrado com a seta para cima).', 'Escolha “Adicionar à Tela de Início”.', 'Toque em “Adicionar”.', 'Pronto: o MetaTreino aparece na tela de início.']
  };
  const sim = $('#inst-sim'), lista = $('#inst-passos'), ant = $('#inst-ant'), prox = $('#inst-prox');
  let so = /iphone|ipad|ipod/i.test(navigator.userAgent) ? 'ios' : 'android', passo = 0, instAuto = !reduz, instT = null, instVisivel = false;
  function dedo(){
    const d = $('.sim-dedo', sim); if(!d) return;
    let alvo = null;
    if(passo === 1) alvo = so === 'ios' ? $('.sim-share', sim) : $('.sim-mais', sim);
    else if(passo === 2) alvo = so === 'ios' ? $('.sim-folha .sim-alvo', sim) : $('.sim-menu .sim-alvo', sim);
    else if(passo === 3) alvo = $('.sim-dialogo .sim-alvo', sim);
    $$('.sim-alvo', sim).forEach(x=> x.classList.toggle('marcado', x === alvo));
    if(!alvo){ d.style.opacity = '0'; return; }
    setTimeout(()=>{ const r = alvo.getBoundingClientRect(), s = $('.sim-nav', sim).getBoundingClientRect();
      d.style.left = (r.left - s.left + r.width / 2 - 19) + 'px'; d.style.top = (r.top - s.top + r.height / 2 - 19) + 'px'; d.style.opacity = '1'; }, reduz ? 0 : 380);
  }
  function instMostra(n){
    passo = Math.max(0, Math.min(PASSOS[so].length - 1, n));
    sim.dataset.so = so; sim.dataset.passo = String(passo);
    const conf = $('.sim-dialogo .sim-alvo', sim); conf.textContent = so === 'ios' ? conf.dataset.txtIos : conf.dataset.txtAndroid;
    $$('li', lista).forEach((li, k)=>{ li.classList.toggle('ativo', k === passo); li.setAttribute('aria-current', k === passo ? 'step' : 'false'); });
    ant.disabled = passo === 0; prox.textContent = passo === PASSOS[so].length - 1 ? 'Ver de novo' : 'Próximo';
    dedo();
  }
  function instMonta(){
    lista.innerHTML = '';
    PASSOS[so].forEach((t, k)=>{ const li = document.createElement('li'); li.textContent = t; li.tabIndex = 0; li.addEventListener('click', ()=>{ instAuto = false; instMostra(k); });
      li.addEventListener('keydown', e=>{ if(e.key === 'Enter' || e.key === ' '){ e.preventDefault(); instAuto = false; instMostra(k); } }); lista.appendChild(li); });
    $('#aba-android').setAttribute('aria-selected', String(so === 'android')); $('#aba-ios').setAttribute('aria-selected', String(so === 'ios'));
    instMostra(0);
  }
  $('#aba-android').addEventListener('click', ()=>{ so = 'android'; instAuto = false; instMonta(); });
  $('#aba-ios').addEventListener('click', ()=>{ so = 'ios'; instAuto = false; instMonta(); });
  ant.addEventListener('click', ()=>{ instAuto = false; instMostra(passo - 1); });
  prox.addEventListener('click', ()=>{ instAuto = false; instMostra(passo === PASSOS[so].length - 1 ? 0 : passo + 1); });
  instMonta();
  if('IntersectionObserver' in window){
    new IntersectionObserver(es=> es.forEach(e=>{ instVisivel = e.isIntersecting;
      if(e.isIntersecting && !instT) instT = setInterval(()=>{ if(instAuto && instVisivel && !document.hidden) instMostra(passo === PASSOS[so].length - 1 ? 0 : passo + 1); }, 2600);
    }), { threshold:.4 }).observe(sim);
  }
  window.addEventListener('resize', dedo);

  // ---------- instalação de verdade (só quando o navegador oferece) ----------
  const btInst = $('#inst-agora'); let pedido = null;
  const instalado = (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true;
  window.addEventListener('beforeinstallprompt', e=>{ e.preventDefault(); pedido = e; if(!instalado) btInst.hidden = false; });
  btInst.addEventListener('click', async ()=>{ if(!pedido) return; pedido.prompt(); try{ await pedido.userChoice; }catch(e){} pedido = null; btInst.hidden = true; });
  window.addEventListener('appinstalled', ()=>{ btInst.hidden = true; });

  // ---------- início ----------
  planos();
  aplicaContato();
  contatoDoPainel().then(aplicaContato);
})();
